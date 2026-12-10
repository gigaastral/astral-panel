"""Backup fuori dalla macchina, con rclone: Google Drive, Dropbox, un PC di casa (SFTP o cartella condivisa) e altro."""
import json
import os
import re
import shutil
import subprocess
import time

import store

REMOTE = "astral"
TYPES = {"drive": "Google Drive", "dropbox": "Dropbox", "sftp": "PC o server via SFTP",
         "smb": "Cartella condivisa di Windows (SMB)", "custom": "Configurazione rclone (avanzata)"}
DEFAULTS = {"enabled": False, "type": "", "folder": "astral-backups", "keep": 14, "last": None, "label": ""}


def conf_path():
    return store.path("rclone.conf")


def settings():
    c = dict(DEFAULTS)
    c.update(store.config().get("offsite") or {})
    return c


def save_settings(c):
    cfg = store.config()
    cfg["offsite"] = {k: c.get(k, v) for k, v in DEFAULTS.items()}
    store.save_config(cfg)


def rclone():
    return shutil.which("rclone")


def _run(*args, timeout=600, check=True):
    if store.DEMO:
        time.sleep(0.4)
        return ""
    if not rclone():
        raise RuntimeError("rclone non è installato")
    r = subprocess.run([rclone(), "--config", conf_path(), *args], capture_output=True, text=True, timeout=timeout)
    if check and r.returncode:
        raise RuntimeError((r.stderr or r.stdout).strip().splitlines()[-1][:300] if (r.stderr or r.stdout).strip()
                           else f"rclone ha risposto con l'errore {r.returncode}")
    return r.stdout


def _clean_folder(f):
    f = re.sub(r"[^\w./ -]", "", str(f or "")).strip("/ ")
    if ".." in f or not f:
        raise ValueError("Cartella non valida")
    return f[:120]


def configure(form):
    """Scrive la configurazione di rclone dal modulo del pannello."""
    kind = form.get("type")
    if kind not in TYPES:
        raise ValueError("Tipo non valido")
    folder = _clean_folder(form.get("folder") or "astral-backups")
    keep = max(1, min(365, int(form.get("keep") or 14)))
    if not store.DEMO:
        if os.path.exists(conf_path()):
            os.remove(conf_path())
        if kind in ("drive", "dropbox"):
            tok = str(form.get("token", "")).strip()
            m = re.search(r"\{.*\}", tok, re.S)
            if not m:
                raise ValueError("Incolla il codice che stampa «rclone authorize» (inizia con { e finisce con })")
            json.loads(m.group(0))
            extra = ["scope", "drive.file"] if kind == "drive" else []
            _run("config", "create", REMOTE, kind, "token", m.group(0), *extra, "--non-interactive")
        elif kind in ("sftp", "smb"):
            host, user, pw = str(form.get("host", "")).strip(), str(form.get("user", "")).strip(), str(form.get("password", ""))
            if not re.fullmatch(r"[\w.-]{1,253}", host) or not user:
                raise ValueError("Serve l'indirizzo del computer e il nome utente")
            obscured = _run("obscure", pw).strip() if pw else ""
            args = ["host", host, "user", user] + (["pass", obscured] if obscured else [])
            if kind == "sftp" and form.get("port"):
                args += ["port", str(int(form["port"]))]
            _run("config", "create", REMOTE, kind, *args, "--non-interactive")
        else:
            text = str(form.get("conf", ""))
            if not re.search(r"^\[[^\]]+\]\s*$", text, re.M) or "type" not in text:
                raise ValueError("Incolla una sezione di rclone.conf, che inizia con [nome] e contiene type = …")
            text = re.sub(r"^\[[^\]]+\]", f"[{REMOTE}]", text.strip(), count=1, flags=re.M)
            with open(conf_path(), "w", encoding="utf-8") as f:
                f.write(text + "\n")
            os.chmod(conf_path(), 0o600)
    c = settings()
    c.update(enabled=True, type=kind, folder=folder, keep=keep,
             label=TYPES[kind] + (f" · {form.get('host')}" if kind in ("sftp", "smb") else ""))
    save_settings(c)
    return test()


def test():
    c = settings()
    if not c["enabled"]:
        raise ValueError("I backup esterni non sono configurati")
    _run("mkdir", f"{REMOTE}:{c['folder']}", timeout=60)
    _run("lsf", f"{REMOTE}:{c['folder']}", "--max-depth", "1", timeout=60)
    return {"ok": True}


def disable():
    c = settings()
    c["enabled"] = False
    save_settings(c)
    if os.path.exists(conf_path()) and not store.DEMO:
        os.remove(conf_path())


def upload(job, sid, local):
    """Copia un backup appena fatto e tiene solo gli ultimi N."""
    c = settings()
    if not c["enabled"]:
        return None
    dest = f"{REMOTE}:{c['folder']}/{sid}"
    name = os.path.basename(local)
    job.step(96, "Copio il backup fuori dalla macchina…")
    try:
        _run("copyto", local, f"{dest}/{name}", timeout=6 * 3600)
        if not store.DEMO:
            names = sorted(n for n in _run("lsf", dest, "--files-only", timeout=120).splitlines() if n.endswith(".zip"))
            for old in names[:-c["keep"]]:
                _run("deletefile", f"{dest}/{old}", timeout=120, check=False)
        c["last"] = {"t": int(time.time()), "ok": True, "server": sid, "name": name}
        save_settings(c)
        return True
    except Exception as e:  # noqa: BLE001 - il backup locale resta comunque
        c["last"] = {"t": int(time.time()), "ok": False, "server": sid, "name": name, "error": str(e)[:300]}
        save_settings(c)
        return str(e)


def remote_list(sid):
    c = settings()
    if not c["enabled"]:
        return []
    if store.DEMO:
        return [{"name": time.strftime("%Y-%m-%d_04-00-00_auto.zip", time.localtime(time.time() - 86400 * i)),
                 "size": 1_400_000_000} for i in range(3)]
    out = _run("lsjson", f"{REMOTE}:{c['folder']}/{sid}", "--files-only", timeout=120, check=False)
    try:
        return sorted(({"name": e["Name"], "size": e["Size"]} for e in json.loads(out or "[]")
                       if e["Name"].endswith(".zip")), key=lambda e: e["name"], reverse=True)
    except ValueError:
        return []


def download(job, sid, name, local_dir):
    if not re.fullmatch(r"[\w.-]+\.zip", name):
        raise ValueError("Nome non valido")
    c = settings()
    job.step(10, "Scarico il backup…")
    _run("copyto", f"{REMOTE}:{c['folder']}/{sid}/{name}", os.path.join(local_dir, name), timeout=6 * 3600)
    job.step(100, "Backup riportato sulla macchina: ora puoi ripristinarlo")


def install_rclone(job):
    job.step(10, "Installo rclone…")
    if store.DEMO:
        time.sleep(1)
        return job.step(100, "rclone installato")
    cmd = (["pacman", "-S", "--needed", "--noconfirm", "rclone"] if shutil.which("pacman")
           else ["apt-get", "install", "-y", "rclone"])
    r = subprocess.run(cmd, capture_output=True, text=True, timeout=900,
                       env={**os.environ, "DEBIAN_FRONTEND": "noninteractive"})
    if r.returncode or not rclone():
        raise RuntimeError("Installazione non riuscita: " + (r.stderr or r.stdout).strip()[-300:])
    job.step(100, "rclone installato")
