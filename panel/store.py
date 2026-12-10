"""Percorsi, file JSON e impostazioni condivise."""
import json
import os
import sys
import threading

VERSION = "12"
DEMO = "--demo" in sys.argv
CODE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
WEB = os.path.join(CODE, "web")
DATA = os.environ.get("ASTRAL_DATA") or (os.path.join(CODE, "demo-data") if DEMO else "/var/lib/astral")
LOCK = threading.RLock()
USER_AGENT = "AstralPanel/" + VERSION + " (+https://github.com/gigaastral/astral-panel)"


def path(*parts):
    return os.path.join(DATA, *parts)


def load(name, default):
    try:
        with open(path(name), encoding="utf-8") as f:
            return json.load(f)
    except (FileNotFoundError, ValueError):
        return default


def save(name, obj):
    os.makedirs(DATA, exist_ok=True)
    p = path(name)
    tmp = p + ".tmp"
    with open(tmp, "w", encoding="utf-8") as f:
        json.dump(obj, f, indent=2)
    os.replace(tmp, p)
    try:
        os.chmod(p, 0o600)
    except OSError:
        pass


CONFIG_DEFAULTS = {
    "title": "Astral Panel", "bind": "127.0.0.1", "port": 8765, "behind_proxy": False, "secret": "",
    "servers_root": "", "service_user": "astral", "public_domain": "",
}


def config():
    c = dict(CONFIG_DEFAULTS)
    c.update(load("config.json", {}))
    if not c["servers_root"]:
        c["servers_root"] = path("servers")
    return c


def save_config(c):
    save("config.json", c)
