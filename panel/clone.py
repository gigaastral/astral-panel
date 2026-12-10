"""Server di prova: una copia completa di un server, per provare plugin e aggiornamenti senza rischi."""
import os
import shutil
import time

import create
import mc
import servers
import store

SKIP = {"logs", "crash-reports", ".astral-update", "cache"}


def clone(job, sid, user, backup=None):
    """Copia di prova del server; con `backup` il mondo viene da quel backup invece che da adesso."""
    s = servers.get(sid)
    root = store.config()["servers_root"]
    name = (s["name"] + (" (backup)" if backup else " (prova)"))[:40]
    nid = servers.new_id(s["name"] + " prova")
    dest = os.path.join(root, nid)
    if os.path.exists(dest):
        raise RuntimeError("La cartella esiste già")
    files = []
    for r, dirs, names in os.walk(s["dir"]):
        dirs[:] = [d for d in dirs if not (r == s["dir"] and d in SKIP)]
        files += [os.path.join(r, n) for n in names if not n.endswith(".lock")]
    total = max(1, sum(os.path.getsize(f) for f in files if os.path.isfile(f)))
    if servers.st(sid)["active"] == "active":
        job.step(2, "Salvo il mondo…")
        try:
            servers.send(s, "save-all flush")
            time.sleep(4)
        except Exception:  # noqa: BLE001
            pass
    done = 0
    for f in files:
        rel = os.path.relpath(f, s["dir"])
        out = os.path.join(dest, rel)
        os.makedirs(os.path.dirname(out), exist_ok=True)
        try:
            shutil.copy2(f, out)
            done += os.path.getsize(f)
        except OSError:
            continue
        job.step(5 + 85 * done / total, f"Copio… {done // 1048576} di {total // 1048576} MB")
    if backup:
        import zipfile
        import backups
        src = backups.path_of(sid, backup)
        job.step(90, "Metto il mondo del backup…")
        with zipfile.ZipFile(src) as z:
            names = z.namelist()
            worlds = {n.split("/")[0] for n in names if n.count("/") == 1 and n.endswith("/level.dat")}
            for w in worlds:                       # via il mondo di adesso, poi quello del backup
                shutil.rmtree(os.path.join(dest, w), ignore_errors=True)
            for n in names:
                if n.split("/")[0] in worlds and not n.endswith("/"):
                    out = os.path.normpath(os.path.join(dest, n))
                    if not out.startswith(os.path.normpath(dest) + os.sep):
                        continue
                    os.makedirs(os.path.dirname(out), exist_ok=True)
                    with z.open(n) as fi, open(out, "wb") as fo:
                        shutil.copyfileobj(fi, fo)
    port = servers.free_port()
    mc.write_props(dest, {"server-port": port, "motd": ("Backup " + backup[:16] + " di " if backup else "Copia di prova di ") + s["name"]})
    for p in ("plugins/BlueMap/webserver.conf",):     # due mappe sulla stessa porta non si possono
        fp = os.path.join(dest, p)
        if os.path.exists(fp):
            os.remove(fp)
    if not store.DEMO:
        create.chown_tree(dest, s["user"])
    keep = {k: s[k] for k in ("user", "type", "version", "java", "mem", "min_mem", "jvm_args", "launch", "jar",
                              "script", "jar_build", "backups_keep")}
    rec = servers.add(dict(keep, id=nid, name=name, dir=dest, port=port, autostart=False, restart_on_crash=False,
                           tasks=[], discord_webhook="", auto_update="off", auto_plugins=False, public=False,
                           pause_idle=0, paused=False, created=int(time.time()), clone_of=sid))
    job["result"] = rec["id"]
    job.step(100, f"Copia pronta: «{name}» sulla porta {port}")
