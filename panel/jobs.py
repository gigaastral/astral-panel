"""Lavori lunghi in sottofondo (download, backup, ripristini) con avanzamento."""
import secrets
import threading
import time
import traceback

JOBS = {}
ON_DONE = []        # funzioni chiamate quando un lavoro finisce (es. notifiche)


class Job(dict):
    def step(self, progress=None, msg=None):
        if progress is not None:
            self["progress"] = max(0, min(100, int(progress)))
        if msg is not None:
            self["msg"] = msg


def start(kind, sid, user, fn, label):
    j = Job(id=secrets.token_hex(6), kind=kind, server=sid, user=user, label=label,
            status="running", progress=0, msg="Inizio…", started=int(time.time()), ended=0)
    JOBS[j["id"]] = j

    def run():
        try:
            fn(j)
            j.update(status="done", progress=100)
            if j["msg"] == "Inizio…":
                j["msg"] = "Fatto"
        except Exception as e:  # noqa: BLE001 - l'errore si vede nell'app
            j.update(status="error", msg=str(e) or e.__class__.__name__)
            traceback.print_exc()
        j["ended"] = int(time.time())
        for cb in ON_DONE:
            try:
                cb(j)
            except Exception:  # noqa: BLE001
                traceback.print_exc()
    threading.Thread(target=run, daemon=True).start()
    return j


def busy(sid, kinds=None):
    return any(j["server"] == sid and j["status"] == "running" and (not kinds or j["kind"] in kinds)
               for j in JOBS.values())


def visible(filter_fn):
    now = time.time()
    for k in [k for k, j in JOBS.items() if j["ended"] and j["ended"] < now - 3600]:
        JOBS.pop(k, None)
    # "age": da quanti secondi è finito, misurato dal server (l'orologio del telefono può essere diverso)
    return sorted((dict(j, age=int(now - j["ended"]) if j["ended"] else 0) for j in JOBS.values() if filter_fn(j)),
                  key=lambda j: -j["started"])
