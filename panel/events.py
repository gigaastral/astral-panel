"""Registro degli eventi (crash, accensioni, giocatori, salute…): lo legge l'app per le notifiche sul telefono."""
import threading
import time

import store

_LOCK = threading.Lock()
_FEED = None
KEEP = 300


def _feed():
    global _FEED
    if _FEED is None:
        _FEED = store.load("events.json", [])
    return _FEED


def add(sid, kind, text, title=""):
    with _LOCK:
        f = _feed()
        e = {"id": (f[-1]["id"] + 1) if f else 1, "t": int(time.time()), "server": sid, "kind": kind,
             "title": title, "text": text}
        f.append(e)
        del f[:-KEEP]
        try:
            store.save("events.json", f)
        except OSError:
            pass
        return e


def since(last, visible):
    with _LOCK:
        f = list(_feed())
    return {"events": [e for e in f if e["id"] > last and visible(e)][-50:], "last": f[-1]["id"] if f else 0}
