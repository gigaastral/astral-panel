"""Avviso quando esce una nuova versione di Astral Panel (dalle release su GitHub)."""
import hashlib
import json
import os
import re
import time
import urllib.request
import uuid

import store

RELEASES = "https://api.github.com/repos/gigaastral/astral-panel/releases/latest"
INSTALL = "curl -fsSL https://raw.githubusercontent.com/gigaastral/astral-panel/main/install.sh | sudo bash"
CHECK_EVERY = 6 * 3600
LATEST = {"version": None, "url": "", "checked": 0}
_TOLD = set()       # (server, giocatore) già avvisati da quando il server si è acceso


def _num(v):
    m = re.match(r"^v?(\d+)", str(v or ""))
    return int(m.group(1)) if m else 0


def check():
    fake = os.environ.get("ASTRAL_TEST_LATEST") if store.DEMO else None   # per provare l'avviso nella demo
    if fake:
        LATEST.update(version=fake, url="https://github.com/gigaastral/astral-panel/releases", checked=time.time())
        return
    req = urllib.request.Request(RELEASES, headers={"User-Agent": store.USER_AGENT, "Accept": "application/vnd.github+json"})
    with urllib.request.urlopen(req, timeout=20) as r:
        d = json.loads(r.read().decode())
    LATEST.update(version=str(d["tag_name"]).lstrip("v"), url=d.get("html_url", ""), checked=time.time())


def available():
    """La nuova versione, se ce n'è una più nuova di quella installata."""
    v = LATEST["version"]
    if v and _num(v) > _num(store.VERSION):
        return {"version": v, "current": store.VERSION, "url": LATEST["url"], "command": INSTALL}
    return None


def loop():
    while True:
        try:
            check()
        except Exception as e:  # noqa: BLE001 - senza rete si riprova più tardi
            print("Controllo aggiornamenti del pannello:", e, flush=True)
        time.sleep(CHECK_EVERY)


# ---------- avviso in chat di Minecraft agli operatori ----------
def offline_uuid(name):
    h = bytearray(hashlib.md5(("OfflinePlayer:" + name).encode()).digest())
    h[6] = (h[6] & 0x0F) | 0x30
    h[8] = (h[8] & 0x3F) | 0x80
    return str(uuid.UUID(bytes=bytes(h)))


def is_op(s, name):
    try:
        with open(os.path.join(s["dir"], "ops.json"), encoding="utf-8") as f:
            ops = [e for e in json.load(f) if isinstance(e, dict)]
    except (OSError, ValueError):
        return False
    low = name.lower()
    off = offline_uuid(name)
    return any((e.get("name") or "").lower() == low or e.get("uuid") == off for e in ops)


def tell_ops(s, x, names):
    """Chiamata quando entrano dei giocatori: avvisa gli operatori una volta per ogni avvio del server."""
    up = available()
    if not up:
        return
    import servers
    for n in names:
        key = (s["id"], n)
        if key in _TOLD or not re.match(r"^\w{1,16}$", n) or not is_op(s, n):
            continue
        _TOLD.add(key)
        text = (f"[Astral Panel] È uscita la versione {up['version']} del pannello (hai la {up['current']}). "
                "Aggiornalo rilanciando l'installer: trovi il comando nel pannello.")
        try:
            servers.send(s, "tellraw " + n + " " + json.dumps({"text": text, "color": "gold"}, ensure_ascii=False))
        except Exception:  # noqa: BLE001
            pass


def console_notice(s):
    """All'accensione del server: una riga nella console del pannello (e si ricomincia ad avvisare in chat)."""
    for k in [k for k in _TOLD if k[0] == s["id"]]:
        _TOLD.discard(k)
    up = available()
    if up:
        import servers
        servers.console_note(s, f"[Astral Panel] È disponibile la versione {up['version']} del pannello "
                                f"(installata: {up['current']}). Per aggiornare: {INSTALL}")
