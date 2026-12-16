"""Speedtest della connessione del server: download, upload e ping verso Cloudflare, con lo storico."""
import random
import socket
import ssl
import threading
import time
import urllib.request

import store

HOST = "speed.cloudflare.com"
CHUNK = 25_000_000          # Cloudflare rifiuta i file troppo grandi: tanti pezzi da 25 MB
KEEP = 60


def history():
    return store.load("speedtest.json", [])


def _ping(n=5):
    """Tempo di una connessione TCP (come un ping, ma senza bisogno dei permessi di root)."""
    out = []
    for _ in range(n):
        t = time.perf_counter()
        try:
            with socket.create_connection((HOST, 443), timeout=5):
                out.append((time.perf_counter() - t) * 1000)
        except OSError:
            pass
        time.sleep(0.2)
    if not out:
        raise RuntimeError("Non riesco a raggiungere Internet")
    out.sort()
    return round(out[len(out) // 2], 1), round(max(out) - min(out), 1)


def _parallel(n, fn):
    got, errs = [0] * n, []

    def run(i):
        try:
            got[i] = fn()
        except Exception as e:  # noqa: BLE001
            errs.append(e)
    th = [threading.Thread(target=run, args=(i,), daemon=True) for i in range(n)]
    t = time.perf_counter()
    for x in th:
        x.start()
    for x in th:
        x.join(120)
    dt = time.perf_counter() - t
    if errs and not any(got):
        raise RuntimeError(f"Test non riuscito: {errs[0]}")
    return sum(got) * 8 / dt / 1e6


def _down():
    req = urllib.request.Request(f"https://{HOST}/__down?bytes={CHUNK}", headers={"User-Agent": store.USER_AGENT})
    n = 0
    with urllib.request.urlopen(req, timeout=60, context=ssl.create_default_context()) as r:
        while True:
            b = r.read(1 << 20)
            if not b:
                return n
            n += len(b)


_BLOB = None


def _up():
    global _BLOB
    if _BLOB is None:
        _BLOB = bytes(CHUNK)
    req = urllib.request.Request(f"https://{HOST}/__up", data=_BLOB, method="POST",
                                 headers={"User-Agent": store.USER_AGENT, "Content-Type": "application/octet-stream"})
    with urllib.request.urlopen(req, timeout=120, context=ssl.create_default_context()) as r:
        r.read()
    return CHUNK


def run(job):
    if store.DEMO:
        for i, m in enumerate(("Misuro il ping…", "Misuro il download…", "Misuro l'upload…")):
            job.step(10 + i * 30, m)
            time.sleep(1.2)
        r = {"t": int(time.time()), "ping": round(random.uniform(9, 24), 1), "jitter": round(random.uniform(0.1, 3), 1),
             "down": round(random.uniform(600, 900)), "up": round(random.uniform(400, 650))}
    else:
        job.step(5, "Misuro il ping…")
        ping, jitter = _ping()
        job.step(25, "Misuro il download (8 flussi da 25 MB)…")
        down = _parallel(8, _down)
        job.step(65, "Misuro l'upload (4 flussi da 25 MB)…")
        up = _parallel(4, _up)
        r = {"t": int(time.time()), "ping": ping, "jitter": jitter, "down": round(down), "up": round(up)}
    h = (history() + [r])[-KEEP:]
    store.save("speedtest.json", h)
    job.step(100, f"Download {r['down']} Mbps · upload {r['up']} Mbps · ping {r['ping']} ms")
    job["result"] = r
