"""Inviti: un link che crea un account del pannello con i permessi scelti dall'amministratore."""
import hashlib
import json
import os
import secrets
import time

import auth
import store

FILE = "invites.json"


def _path():
    return os.path.join(store.DATA, FILE)


def _load():
    try:
        with open(_path(), encoding="utf-8") as f:
            return json.load(f)
    except (OSError, ValueError):
        return {}


def _save(d):
    tmp = _path() + ".tmp"
    with open(tmp, "w", encoding="utf-8") as f:
        json.dump(d, f)
    os.chmod(tmp, 0o600)
    os.replace(tmp, _path())


def _key(token):
    return hashlib.sha256(token.encode()).hexdigest()


def _clean(d):
    now = time.time()
    return {k: v for k, v in d.items() if v["expires"] > now and v["uses"] > 0}


def create(by, servers, days=7, uses=1, note=""):
    days = max(1, min(int(days), 30))
    uses = max(1, min(int(uses), 20))
    clean = {sid: [p for p in ps if p in auth.PERMS] for sid, ps in (servers or {}).items()}
    if not clean:
        raise ValueError("Scegli almeno un server")
    token = secrets.token_urlsafe(18)
    with store.LOCK:
        d = _clean(_load())
        iid = secrets.token_hex(4)
        d[_key(token)] = {"id": iid, "by": by, "servers": clean, "expires": int(time.time() + days * 86400),
                          "uses": uses, "note": str(note)[:60], "created": int(time.time()), "used_by": []}
        _save(d)
    auth.audit(by, "", "invite:create", iid)
    return token


def listing():
    out = []
    for v in _clean(_load()).values():
        out.append({k: v[k] for k in ("id", "by", "servers", "expires", "uses", "note", "created", "used_by")})
    return sorted(out, key=lambda x: -x["created"])


def revoke(iid, by):
    with store.LOCK:
        d = _load()
        d = {k: v for k, v in d.items() if v["id"] != iid}
        _save(_clean(d))
    auth.audit(by, "", "invite:revoke", iid)


def info(token):
    v = _clean(_load()).get(_key(str(token)))
    if not v:
        raise ValueError("Invito scaduto o non valido")
    import servers
    names = []
    for sid in v["servers"]:
        try:
            names.append(servers.get(sid)["name"])
        except Exception:  # noqa: BLE001
            pass
    return {"servers": names, "expires": v["expires"], "by": v["by"], "note": v["note"]}


def accept(token, name, password, ip):
    name = str(name).strip()
    with store.LOCK:
        d = _clean(_load())
        k = _key(str(token))
        v = d.get(k)
        if not v:
            raise ValueError("Invito scaduto o non valido")
        if name.lower() in {n.lower() for n in auth.users()}:
            raise ValueError("Questo nome è già usato: scegline un altro")
        auth.set_user(name, password=str(password), admin=False, servers=v["servers"])
        v["uses"] -= 1
        v["used_by"].append(name)
        _save(_clean(d) if v["uses"] <= 0 else d)
    auth.audit(name, "", "invite:accept", f"{v['id']} da {ip}")
    return auth.make_token(name)
