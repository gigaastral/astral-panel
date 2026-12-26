"""Backup .zip dei server: crea, elenca, ripristina, elimina."""
import os
import re
import shutil
import time
import zipfile

import servers
import store

NAME_RE = re.compile(r"^[\w.-]+\.zip$")
SKIP_DIRS = {"cache", ".paper-remapped", "libraries", "versions", "bundler"}


def folder(sid):
    d = store.path("backups", sid)
    os.makedirs(d, exist_ok=True)
    return d


def listing(sid):
    d = folder(sid)
    out = []
    for n in os.listdir(d):
        if n.endswith(".zip"):
            st = os.stat(os.path.join(d, n))
            out.append({"name": n, "size": st.st_size, "time": int(st.st_mtime)})
    return sorted(out, key=lambda b: -b["time"])


def path_of(sid, name):
    if not NAME_RE.match(name):
        raise ValueError("Nome del backup non valido")
    p = os.path.join(folder(sid), name)
    if not os.path.isfile(p):
        raise FileNotFoundError("Backup non trovato")
    return p


def _wait_saved(s, pos, timeout=30):
    end = time.time() + timeout
    while time.time() < end:
        time.sleep(0.5)
        text = servers.console_read(s, pos)["text"]
        if "Saved the game" in text or "saved" in text.lower():
            return
    # Nessun messaggio: si procede comunque, il mondo è comunque in pausa di salvataggio.


def create(job, sid, label="manuale"):
    s = servers.get(sid)
    running = servers.st(sid)["active"] == "active"
    name = time.strftime("%Y-%m-%d_%H-%M-%S") + "_" + re.sub(r"[^\w-]", "", label)[:20] + ".zip"
    dest = os.path.join(folder(sid), name)
    if running:
        job.step(2, "Salvo il mondo…")
        try:
            pos = os.path.getsize(servers.log_path(s))
            servers.send(s, "save-off")
            servers.send(s, "save-all flush")
            _wait_saved(s, pos)
        except Exception:  # noqa: BLE001
            running = False
    try:
        files = []
        for root, dirs, names in os.walk(s["dir"]):
            dirs[:] = [x for x in dirs if not (root == s["dir"] and x in SKIP_DIRS)]
            files += [os.path.join(root, n) for n in names if not n.endswith(".lock")]
        total = max(1, sum(os.path.getsize(f) for f in files if os.path.isfile(f)))
        done = 0
        with zipfile.ZipFile(dest + ".part", "w", zipfile.ZIP_DEFLATED, compresslevel=5, strict_timestamps=False) as z:   # file con data prima del 1980: 1/1/1980
            for f in files:
                try:
                    z.write(f, os.path.relpath(f, s["dir"]))
                    done += os.path.getsize(f)
                except OSError:
                    continue
                job.step(5 + 90 * done / total, f"Comprimo… {done // 1048576} di {total // 1048576} MB")
        os.replace(dest + ".part", dest)
    finally:
        if running:
            try:
                servers.send(s, "save-on")
            except Exception:  # noqa: BLE001
                pass
        if os.path.exists(dest + ".part"):
            os.remove(dest + ".part")
    prune(sid, s["backups_keep"])
    import offsite
    up = offsite.upload(job, sid, dest)
    size = os.path.getsize(dest) // 1048576
    if up is True:
        job.step(100, f"Backup creato ({size} MB) e copiato fuori dalla macchina")
    elif up:
        job.step(100, f"Backup creato ({size} MB), ma la copia esterna non è riuscita: {up}")
    else:
        job.step(100, f"Backup creato ({size} MB)")
    job["result"] = name


def prune(sid, keep):
    keep = max(1, int(keep or 7))
    for b in listing(sid)[keep:]:
        try:
            os.remove(os.path.join(folder(sid), b["name"]))
        except OSError:
            pass


def restore(job, sid, name, user):
    s = servers.get(sid)
    src = path_of(sid, name)
    x = servers.st(sid)
    if x["active"] == "active":
        job.step(3, "Fermo il server…")
        servers.power(s, "stop", user=user)
        for _ in range(150):
            time.sleep(1)
            if servers.RUNNER.status(s)["active"] != "active":
                break
        else:
            raise RuntimeError("Il server non si è fermato: riprova")
    d = os.path.realpath(s["dir"])
    tmp, old = d + ".astral-restore", d + ".astral-old"
    shutil.rmtree(tmp, ignore_errors=True)
    with zipfile.ZipFile(src) as z:
        members = z.infolist()
        for i, m in enumerate(members):
            target = os.path.realpath(os.path.join(tmp, m.filename))
            if not target.startswith(os.path.realpath(tmp) + os.sep):
                continue
            z.extract(m, tmp)
            if i % 50 == 0:
                job.step(10 + 80 * i / max(1, len(members)), f"Estraggo… {i} di {len(members)} file")
    job.step(92, "Sostituisco i file…")
    shutil.rmtree(old, ignore_errors=True)
    os.rename(d, old)
    os.rename(tmp, d)
    shutil.rmtree(old, ignore_errors=True)
    if not store.DEMO:
        import subprocess
        subprocess.run(["chown", "-R", f"{s['user']}:{s['user']}", d], capture_output=True)
    job.step(100, "Ripristino completato: ora puoi riaccendere il server")
