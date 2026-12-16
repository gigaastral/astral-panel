"""Utenti, password, sessioni e permessi."""
import base64
import hashlib
import hmac
import json
import re
import secrets
import time

import store

PERMS = ["power", "console", "players", "files", "backups", "schedules", "settings"]
PERM_LABELS = {"power": "Accendere e spegnere", "console": "Console", "players": "Giocatori",
               "files": "File", "backups": "Backup", "schedules": "Pianificazioni", "settings": "Impostazioni"}
NAME_RE = re.compile(r"^[A-Za-z0-9_.-]{2,32}$")
FAILS = {}


def hash_pw(pw, salt=None, it=200_000):
    salt = salt or secrets.token_hex(16)
    dk = hashlib.pbkdf2_hmac("sha256", pw.encode(), salt.encode(), it).hex()
    return f"pbkdf2${it}${salt}${dk}"


def verify_hash(pw, h):
    try:
        _, it, salt, _ = h.split("$")
    except (ValueError, AttributeError):
        return False
    return hmac.compare_digest(hash_pw(pw, salt, int(it)), h)


def users():
    return store.load("users.json", {})


def save_users(u):
    store.save("users.json", u)


def secret():
    c = store.config()
    if not c["secret"]:
        c["secret"] = secrets.token_hex(32)
        store.save_config(c)
    return c["secret"]


def _sig(payload, gen):
    return hmac.new(secret().encode(), f"{payload}.{gen}".encode(), "sha256").hexdigest()


def make_token(name, days=30):
    u = users()[name]
    payload = base64.urlsafe_b64encode(name.encode()).decode().rstrip("=") + "." + str(int(time.time()) + days * 86400)
    return payload + "." + _sig(payload, u.get("gen", 0))


def user_from_token(tok):
    try:
        b, exp, sig = tok.split(".")
        name = base64.urlsafe_b64decode(b + "=" * (-len(b) % 4)).decode()
        u = users().get(name)
        if not u or int(exp) < time.time():
            return None
        return name if hmac.compare_digest(sig, _sig(b + "." + exp, u.get("gen", 0))) else None
    except (ValueError, AttributeError, UnicodeDecodeError):
        return None


class NeedCode(PermissionError):
    """Password giusta, ma serve anche il codice a 6 cifre."""


# ---------- accesso a due fattori (TOTP, come Google Authenticator) ----------
def totp_new_secret():
    return base64.b32encode(secrets.token_bytes(20)).decode().rstrip("=")


def totp_code(secret, counter):
    key = base64.b32decode(secret + "=" * (-len(secret) % 8))
    h = hmac.new(key, counter.to_bytes(8, "big"), "sha1").digest()
    o = h[-1] & 15
    return f"{(int.from_bytes(h[o:o + 4], 'big') & 0x7FFFFFFF) % 1000000:06d}"


def totp_check(secret, code, last=0):
    """Ritorna il contatore usato (per non accettare due volte lo stesso codice), o 0."""
    code = re.sub(r"\s", "", str(code or ""))
    if not re.fullmatch(r"\d{6}", code):
        return 0
    now = int(time.time()) // 30
    for c in (now - 1, now, now + 1):
        if c > last and hmac.compare_digest(totp_code(secret, c), code):
            return c
    return 0


def totp_uri(name, secret):
    import urllib.parse
    issuer = store.config()["title"] or "Astral Panel"
    return (f"otpauth://totp/{urllib.parse.quote(issuer)}:{urllib.parse.quote(name)}?secret={secret}"
            f"&issuer={urllib.parse.quote(issuer)}&digits=6&period=30")


def totp_setup(name):
    with store.LOCK:
        us = users()
        sec = totp_new_secret()
        us[name]["totp_pending"] = sec
        save_users(us)
    return {"secret": sec, "uri": totp_uri(name, sec)}


def totp_enable(name, code):
    with store.LOCK:
        us = users()
        u = us[name]
        sec = u.get("totp_pending")
        c = sec and totp_check(sec, code)
        if not c:
            raise ValueError("Codice sbagliato: controlla l'ora del telefono e riprova")
        u.update(totp=sec, totp_last=c)
        u.pop("totp_pending", None)
        u["gen"] = u.get("gen", 0) + 1      # esce dagli altri dispositivi
        save_users(us)


def totp_disable(name):
    with store.LOCK:
        us = users()
        for k in ("totp", "totp_last", "totp_pending"):
            us[name].pop(k, None)
        save_users(us)


def login(name, pw, ip, code=None):
    now = time.time()
    cnt, until = FAILS.get(ip, [0, 0])
    if until > now:
        raise PermissionError(f"Troppi tentativi, riprova tra {int(until - now) // 60 + 1} min")
    u = users().get(name)
    if u and verify_hash(pw, u["hash"]):
        if u.get("totp"):
            if not code:
                raise NeedCode("Serve il codice dell'app di autenticazione")
            c = totp_check(u["totp"], code, u.get("totp_last", 0))
            if not c:
                cnt += 1
                FAILS[ip] = [cnt, now + 300 if cnt >= 5 else 0]
                time.sleep(1)
                raise NeedCode("Codice sbagliato")
            with store.LOCK:
                us = users()
                us[name]["totp_last"] = c
                save_users(us)
        FAILS.pop(ip, None)
        return make_token(name)
    cnt += 1
    FAILS[ip] = [cnt, now + 300 if cnt >= 5 else 0]
    time.sleep(1)
    raise PermissionError("Nome utente o password sbagliati")


def is_admin(name):
    return bool(users().get(name, {}).get("admin"))


def can(name, sid, perm="view"):
    u = users().get(name)
    if not u:
        return False
    if u.get("admin"):
        return True
    if sid not in u.get("servers", {}):
        return False
    return perm == "view" or perm in u["servers"][sid]


def perms_of(name, sid):
    u = users().get(name, {})
    if u.get("admin"):
        return PERMS[:]
    return list(u.get("servers", {}).get(sid, []))


def set_user(name, password=None, admin=None, servers=None):
    if not NAME_RE.match(name):
        raise ValueError("Nome utente: 2-32 caratteri tra lettere, numeri, _ . -")
    with store.LOCK:
        us = users()
        u = us.get(name, {"hash": "", "admin": False, "servers": {}, "gen": 0})
        if password is not None:
            if len(password) < 8:
                raise ValueError("La password deve avere almeno 8 caratteri")
            u["hash"] = hash_pw(password)
            u["gen"] = u.get("gen", 0) + 1
        if not u["hash"]:
            raise ValueError("Serve una password")
        if admin is not None:
            u["admin"] = bool(admin)
        if servers is not None:
            u["servers"] = {sid: [p for p in ps if p in PERMS] for sid, ps in servers.items()}
        us[name] = u
        if not any(x.get("admin") for x in us.values()):
            raise ValueError("Deve restare almeno un amministratore")
        save_users(us)


def delete_user(name):
    with store.LOCK:
        us = users()
        us.pop(name, None)
        if not any(x.get("admin") for x in us.values()):
            raise ValueError("Deve restare almeno un amministratore")
        save_users(us)


def logout_all(name):
    with store.LOCK:
        us = users()
        if name in us:
            us[name]["gen"] = us[name].get("gen", 0) + 1
            save_users(us)


def public_users():
    return [{"name": n, "admin": bool(u.get("admin")), "servers": u.get("servers", {}), "totp": bool(u.get("totp"))}
            for n, u in sorted(users().items())]


def audit(user, sid, action, detail=""):
    try:
        with store.LOCK, open(store.path("audit.log"), "a", encoding="utf-8") as f:
            f.write(json.dumps({"t": int(time.time()), "user": user, "server": sid,
                                "action": action, "detail": str(detail)[:300]}) + "\n")
    except OSError:
        pass


def audit_tail(n=300, user="", server="", q="", kind="", before=0):
    """Le ultime voci del registro, filtrate per utente, server, tipo di azione e testo."""
    try:
        with open(store.path("audit.log"), encoding="utf-8") as f:
            lines = f.readlines()[-20000:]
    except OSError:
        return []
    out, q = [], q.lower()
    for x in reversed(lines):
        try:
            e = json.loads(x)
        except ValueError:
            continue
        if (user and e.get("user") != user) or (server and e.get("server") != server) or (before and e.get("t", 0) >= before):
            continue
        if kind and not str(e.get("action", "")).startswith(kind):
            continue
        if q and q not in (str(e.get("action", "")) + " " + str(e.get("detail", "")) + " " + str(e.get("user", ""))).lower():
            continue
        out.append(e)
        if len(out) >= n:
            break
    return out


def audit_users():
    try:
        with open(store.path("audit.log"), encoding="utf-8") as f:
            return sorted({json.loads(x).get("user", "") for x in f.readlines()[-20000:] if x.strip()} - {""})
    except (OSError, ValueError):
        return []
