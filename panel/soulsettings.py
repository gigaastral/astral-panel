"""Accesso completo ai comandi di configurazione nativi Soulshale.

Delega validazione, descrizioni, profili e applicazione al server stesso: in
questo modo il pannello resta compatibile con le nuove chiavi delle release.
"""
import os
import re
import time

import servers

KEY_RE = re.compile(r"^[A-Za-z0-9_.:-]{1,180}$")
SEARCH_RE = re.compile(r"^[\w .:-]{1,80}$", re.UNICODE)


def _running(s):
    return servers.st(s["id"])["active"] == "active"


def _capture(s, cmd):
    # Do not mirror the command into Astral's console log: config values may be
    # credentials, and Soulshale intentionally redacts secrets in its reply.
    try:
        pos = os.path.getsize(servers.log_path(s))
    except OSError:
        pos = 0
    servers.RUNNER.send(s, cmd)
    end, last = time.time() + 3, -1
    while time.time() < end:
        time.sleep(0.25)
        try:
            size = os.path.getsize(servers.log_path(s))
        except OSError:
            break
        if size == last and size > pos:
            break
        last = size
    rows = servers.console_read(s, pos, raw=True)["text"].splitlines()
    return "\n".join(re.sub(r"^\[[^\]]*\] \[[^\]]*\]: ", "", row) for row in rows if not row.startswith("> ")).strip()


def query(s, search="", key=""):
    if s.get("type") != "soulshale":
        raise ValueError("Questa pagina è riservata ai server Soulshale")
    if not _running(s):
        return {"running": False, "text": "Accendi Soulshale per cercare e modificare tutte le impostazioni dal pannello. Da spento puoi comunque aprire soulshale.toml nel gestore file.", "key": key}
    if key:
        if not KEY_RE.fullmatch(key):
            raise ValueError("Nome impostazione non valido")
        cmd = "soul config get " + key
    elif search:
        if not SEARCH_RE.fullmatch(search):
            raise ValueError("Ricerca non valida")
        cmd = "soul config search " + search.strip()
    else:
        cmd = "soul config"
    return {"running": True, "text": _capture(s, cmd), "key": key}


def change(s, action, key, value=""):
    if s.get("type") != "soulshale" or not _running(s):
        raise ValueError("Accendi Soulshale per applicare le sue impostazioni")
    if not KEY_RE.fullmatch(str(key)):
        raise ValueError("Nome impostazione non valido")
    if action == "reset":
        cmd = "soul config reset " + key
    elif action == "set":
        value = str(value)
        if not value or len(value) > 1024 or any(ord(c) < 32 for c in value):
            raise ValueError("Valore vuoto, troppo lungo o con caratteri di controllo")
        cmd = "soul config set " + key + " " + value
    else:
        raise ValueError("Azione non valida")
    out = _capture(s, cmd)
    return {"text": out, "key": key}
