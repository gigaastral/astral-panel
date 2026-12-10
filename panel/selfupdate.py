"""Avviso quando esce una nuova versione di Astral Panel (dalle release su GitHub)."""
import hashlib
import json
import os
import re
import shutil
import subprocess
import threading
import time
import urllib.request
import uuid

import store

RELEASES = "https://api.github.com/repos/gigaastral/astral-panel/releases/latest"
INSTALL_URL = "https://raw.githubusercontent.com/gigaastral/astral-panel/main/install.sh"
INSTALL = f"curl -fsSL {INSTALL_URL} | sudo bash"
CHECK_EVERY = 3600          # controllo in sottofondo ogni ora
CHECK_ON_OPEN = 300         # e quando un amministratore apre il pannello, se l'ultimo è più vecchio di 5 minuti
_LOCK = threading.Lock()
LATEST = {"version": None, "url": "", "apk": "", "checked": 0}
RUN = {"state": "idle", "started": 0, "target": None}   # aggiornamento in loco: idle / running / error
_TOLD = set()       # (server, giocatore) già avvisati da quando il server si è acceso


def _num(v):
    m = re.match(r"^v?(\d+)", str(v or ""))
    return int(m.group(1)) if m else 0


def check():
    fake = os.environ.get("ASTRAL_TEST_LATEST") if store.DEMO else None   # per provare l'avviso nella demo
    if fake:
        LATEST.update(version=fake, url="https://github.com/gigaastral/astral-panel/releases",
                      apk="https://github.com/gigaastral/astral-panel/releases/latest/download/AstralPanel.apk",
                      checked=time.time())
        return
    req = urllib.request.Request(RELEASES, headers={"User-Agent": store.USER_AGENT, "Accept": "application/vnd.github+json"})
    with urllib.request.urlopen(req, timeout=20) as r:
        d = json.loads(r.read().decode())
    apk = next((a["browser_download_url"] for a in d.get("assets", []) if a.get("name", "").endswith(".apk")), "")
    LATEST.update(version=str(d["tag_name"]).lstrip("v"), url=d.get("html_url", ""), apk=apk, checked=time.time())


def check_soon(wait=5):
    """Chiamata all'apertura del pannello: ricontrolla se l'ultimo controllo è vecchio.
    Aspetta fino a `wait` secondi, così l'avviso compare già in questa apertura."""
    if time.time() - LATEST["checked"] < CHECK_ON_OPEN or not _LOCK.acquire(blocking=False):
        return
    def run():
        try:
            check()
        except Exception:  # noqa: BLE001
            LATEST["checked"] = time.time()   # senza rete: non riprovare a ogni richiesta
        finally:
            _LOCK.release()
    t = threading.Thread(target=run, daemon=True)
    t.start()
    t.join(wait)


def available():
    """La nuova versione, se ce n'è una più nuova di quella installata."""
    v = LATEST["version"]
    if v and _num(v) > _num(store.VERSION):
        return {"version": v, "current": store.VERSION, "url": LATEST["url"], "apk": LATEST["apk"],
                "command": INSTALL, "can_install": can_install(), "running": RUN["state"] == "running"}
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
                "Aggiornalo dal pannello con il tasto «Aggiorna ora».")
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
                                f"(installata: {up['current']}). Aggiornala dal pannello con «Aggiorna ora», oppure: {INSTALL}")


# ---------- aggiornamento in loco (tasto «Aggiorna ora») ----------
def log_path():
    return store.path("panel-update.log")


def can_install():
    """Il pannello gira come root con systemd: può lanciare l'installer da solo."""
    if store.DEMO:
        return True
    return os.name == "posix" and os.geteuid() == 0 and bool(shutil.which("systemd-run")) and bool(shutil.which("curl"))


def start_install():
    """Lancia l'installer in un'unità systemd separata, così sopravvive al riavvio del pannello.
    I server Minecraft restano accesi: l'installer in modalità aggiornamento non li tocca."""
    if RUN["state"] == "running" and time.time() - RUN["started"] < 900:
        return
    up = available()
    if not up:
        raise ValueError("Il pannello è già aggiornato")
    if not can_install():
        raise ValueError("Questo pannello non può aggiornarsi da solo: lancia il comando a mano")
    RUN.update(state="running", started=time.time(), target=up["version"])
    with open(log_path(), "w", encoding="utf-8") as f:
        f.write(f"Aggiornamento alla v{up['version']} avviato\n")
    if store.DEMO:
        def fake():
            time.sleep(4)
            store.VERSION = up["version"]
            RUN.update(state="idle")
        threading.Thread(target=fake, daemon=True).start()
        return
    script = (f"set -o pipefail; curl -fsSL {INSTALL_URL} | ASTRAL_DATA={store.DATA} bash "
              f">> {log_path()} 2>&1 || echo 'ERRORE: aggiornamento non riuscito' >> {log_path()}")
    r = subprocess.run(["systemd-run", f"--unit=astral-panel-update-{int(time.time())}", "--collect",
                        "--setenv=DEBIAN_FRONTEND=noninteractive", "/bin/bash", "-c", script],
                       capture_output=True, text=True, timeout=30)
    if r.returncode != 0:
        RUN.update(state="error")
        raise ValueError("Non sono riuscito ad avviare l'aggiornamento: " + (r.stderr or r.stdout).strip()[:200])


def install_status():
    try:
        with open(log_path(), encoding="utf-8", errors="replace") as f:
            tail = f.read()[-3000:]
    except OSError:
        tail = ""
    state = RUN["state"]
    if "ERRORE: aggiornamento non riuscito" in tail:
        state = "error"
    return {"state": state, "version": store.VERSION, "target": RUN["target"], "log": tail}
