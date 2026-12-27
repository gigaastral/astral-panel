"""Punti di ripristino: prima di ogni aggiornamento salvo plugin, configurazioni e file del server.
Se dopo l'aggiornamento il server non riparte, un tasto torna com'era (il mondo non si tocca)."""
import fnmatch
import json
import os
import re
import shutil
import time
import zipfile

import servers

KEEP = 6
ROOT_FILES = ("*.yml", "*.yaml", "*.toml", "*.properties", "*.json", "*.txt", "*.jar")
NAME_RE = re.compile(r"^[\w.-]+\.zip$")
MAX_CFG = 2 * 1048576       # i file di configurazione grandi (es. dati dei plugin) restano fuori


def folder(s):
    return os.path.join(servers.meta_dir(s), "snapshots")


def _plugdir(s):
    return "mods" if s["type"] == "fabric" else "plugins"


def _files(s):
    d, pd = s["dir"], _plugdir(s)
    out = []
    for n in os.listdir(d):
        p = os.path.join(d, n)
        if os.path.isfile(p) and any(fnmatch.fnmatch(n, g) for g in ROOT_FILES):
            out.append(n)
        # A Soulshale release is a native executable plus optional companion binaries,
        # not a .jar. Keep them in snapshots so a rollback really restores the old build.
        elif s.get("type") == "soulshale" and os.path.isfile(p) and (n == "soulshale" or n.startswith("soulshale-")):
            out.append(n)
    for sub in ("config", pd):
        base = os.path.join(d, sub)
        if not os.path.isdir(base):
            continue
        for root, dirs, names in os.walk(base):
            rel = os.path.relpath(root, d)
            depth = rel.count(os.sep)
            native_soul = sub == pd and s.get("type") == "soulshale"
            if native_soul and rel.replace("\\", "/").startswith("plugins/openbukkit"):
                dirs[:] = []
                continue
            if sub == pd and (depth >= 1 if not native_soul else depth >= 2):
                dirs[:] = []
            if sub == pd and depth >= 2 and not native_soul:
                continue
            for n in names:
                p = os.path.join(root, n)
                big = os.path.getsize(p) > MAX_CFG
                if sub == pd and depth == 0 and n.endswith((".jar", ".jar.disabled")):
                    out.append(os.path.join(rel, n))
                elif native_soul and n.endswith((".jar", ".jar.disabled", ".soul", ".wasm", ".so", ".dll", ".dylib", "plugin.toml", "config.toml")):
                    if not big:
                        out.append(os.path.join(rel, n))
                elif not big and n.endswith((".yml", ".yaml", ".toml", ".json", ".properties", ".conf", ".txt")):
                    out.append(os.path.join(rel, n))
    return out


def make(s, reason):
    """Crea un punto di ripristino (al massimo uno ogni 2 minuti per server)."""
    os.makedirs(folder(s), exist_ok=True)
    last = listing(s)
    if last and time.time() - last[0]["t"] < 120:
        return last[0]["name"]
    name = time.strftime("%Y-%m-%d_%H-%M-%S") + ".zip"
    dest = os.path.join(folder(s), name)
    pd = _plugdir(s)
    files = _files(s)
    meta = {"t": int(time.time()), "reason": reason[:120], "version": s["version"], "build": s.get("jar_build", ""),
            "jar": s["jar"], "plugins": sorted(f for f in files if f.startswith(pd + os.sep) and f.count(os.sep) == 1)}
    with zipfile.ZipFile(dest + ".part", "w", zipfile.ZIP_DEFLATED, compresslevel=5) as z:
        for f in files:
            try:
                z.write(os.path.join(s["dir"], f), f)
            except OSError:
                pass
        z.writestr(".astral-snapshot.json", json.dumps(meta))
    os.replace(dest + ".part", dest)
    for old in listing(s)[KEEP:]:
        try:
            os.remove(os.path.join(folder(s), old["name"]))
        except OSError:
            pass
    return name


def listing(s):
    out = []
    try:
        names = os.listdir(folder(s))
    except OSError:
        return out
    for n in names:
        if not NAME_RE.match(n):
            continue
        p = os.path.join(folder(s), n)
        try:
            with zipfile.ZipFile(p) as z:
                meta = json.loads(z.read(".astral-snapshot.json"))
        except (OSError, KeyError, ValueError, zipfile.BadZipFile):
            continue
        out.append(dict(meta, name=n, size=os.path.getsize(p), files=len(meta.get("plugins", []))))
    return sorted(out, key=lambda x: -x["t"])


def restore(job, s, name):
    if not NAME_RE.match(name):
        raise ValueError("Punto di ripristino non valido")
    p = os.path.join(folder(s), name)
    if not os.path.isfile(p):
        raise FileNotFoundError("Punto di ripristino non trovato")
    if servers.st(s["id"])["active"] == "active":
        raise ValueError("Spegni il server prima di tornare indietro")
    root = os.path.realpath(s["dir"])
    pd = _plugdir(s)
    aside = os.path.join(s["dir"], ".astral-update", "old", "prima-del-ripristino-" + time.strftime("%Y-%m-%d_%H-%M-%S"))
    with zipfile.ZipFile(p) as z:
        meta = json.loads(z.read(".astral-snapshot.json"))
        keep = set(meta.get("plugins", []))
        job.step(10, "Metto da parte i plugin aggiunti dopo…")
        plug = os.path.join(s["dir"], pd)
        for n in (os.listdir(plug) if os.path.isdir(plug) else []):
            rel = os.path.join(pd, n)
            if n.endswith((".jar", ".jar.disabled")) and rel not in keep:
                os.makedirs(os.path.join(aside, pd), exist_ok=True)
                shutil.move(os.path.join(plug, n), os.path.join(aside, pd, n))
        pending = os.path.join(s["dir"], ".astral-update")
        for sub in ("server", "plugins", "mods"):             # niente aggiornamenti in attesa da rimettere
            shutil.rmtree(os.path.join(pending, sub), ignore_errors=True)
        items = [i for i in z.infolist() if i.filename != ".astral-snapshot.json" and not i.is_dir()]
        for k, i in enumerate(items):
            dest = os.path.realpath(os.path.join(root, i.filename))
            if not dest.startswith(root + os.sep):
                continue
            os.makedirs(os.path.dirname(dest), exist_ok=True)
            with z.open(i) as src, open(dest + ".astral-tmp", "wb") as out:
                shutil.copyfileobj(src, out)
            os.replace(dest + ".astral-tmp", dest)
            job.step(20 + 75 * k / max(1, len(items)), f"Rimetto i file… {k + 1} di {len(items)}")
    servers.update(s["id"], version=meta.get("version") or s["version"], jar_build=meta.get("build", ""),
                   update_pending=None)
    import create
    create.chown_tree(s["dir"], s["user"])
    job.step(100, f"Tornato com'era il {time.strftime('%d/%m %H:%M', time.localtime(meta['t']))}. "
                  "I plugin più nuovi sono in .astral-update/old")
