"""Mondi multipli: elenco, cambio del mondo attivo, mondo nuovo, caricamento di una mappa da zip, download."""
import os
import re
import shutil
import time
import zipfile

import mc
import servers
import soulcfg

NAME_RE = re.compile(r"^[\w.-]{1,40}$")
SUFFIXES = ("_nether", "_the_end")


def _size(d):
    t = 0
    for root, _, names in os.walk(d):
        for n in names:
            try:
                t += os.path.getsize(os.path.join(root, n))
            except OSError:
                pass
    return t


def listing(s):
    cur = mc.read_props(s["dir"]).get("level-name") or "world"
    out = []
    for n in sorted(os.listdir(s["dir"])):
        p = os.path.join(s["dir"], n)
        if not os.path.isdir(p) or n.endswith(SUFFIXES) or not os.path.isfile(os.path.join(p, "level.dat")):
            continue
        extra = [x for x in (n + "_nether", n + "_the_end") if os.path.isdir(os.path.join(s["dir"], x))]
        out.append({"name": n, "current": n == cur, "size": _size(p) + sum(_size(os.path.join(s["dir"], x)) for x in extra),
                    "mtime": int(os.path.getmtime(os.path.join(p, "level.dat"))), "dims": extra})
    if s.get("type") == "soulshale":
        _, cfg = soulcfg.read(s)
        seen = set()
        for m in re.finditer(r"(?m)^\[extra-worlds\.([A-Za-z0-9_-]+)\]\s*(?:#.*)?$", cfg):
            name = m.group(1)
            if name in seen:
                continue
            seen.add(name)
            path = os.path.join(s["dir"], cur, "dimensions", "minecraft", name)
            out.append({"name": name, "current": False, "extra": True,
                        "size": _size(path) if os.path.isdir(path) else 0,
                        "mtime": int(os.path.getmtime(os.path.join(path, "level.dat")))
                        if os.path.isfile(os.path.join(path, "level.dat")) else 0,
                        "path": os.path.relpath(path, s["dir"]), "dims": [],
                        "generator": soulcfg.get(cfg, "generator", "extra-worlds." + name, "normal"),
                        "environment": soulcfg.get(cfg, "environment", "extra-worlds." + name, "normal")})
    if not any(w["current"] for w in out):
        out.insert(0, {"name": cur, "current": True, "size": 0, "mtime": 0, "dims": [], "missing": True})
    return {"worlds": out, "current": cur, "running": servers.st(s["id"])["active"] == "active"}


def add_extra(s, name, environment="normal", generator="normal", seed="", structures=True):
    if s.get("type") != "soulshale":
        raise ValueError("I mondi extra nativi sono una funzione Soulshale")
    name = _check_name(name)
    if not re.fullmatch(r"[A-Za-z0-9_-]{1,40}", name):
        raise ValueError("Per un mondo extra usa solo lettere, numeri, trattini e trattini bassi")
    if environment not in ("normal", "nether", "the_end"):
        raise ValueError("Ambiente non valido")
    if generator not in ("normal", "flat", "void", "amplified", "large_biomes"):
        raise ValueError("Generatore non valido")
    _, cfg = soulcfg.read(s)
    section = "extra-worlds." + name
    if re.search(rf"(?m)^\[{re.escape(section)}\]\s*(?:#.*)?$", cfg):
        raise ValueError("Esiste già un mondo extra con questo nome")
    soulcfg.write(s, {section: {"environment": environment, "generator": generator,
                               "seed": str(seed).strip()[:60], "generate-structures": bool(structures)}})
    return name


def _check_name(n):
    n = str(n).strip()
    if not NAME_RE.match(n) or n.startswith(".") or n.endswith(SUFFIXES):
        raise ValueError("Nome del mondo non valido: lettere, numeri, - e _ (es. mondo_creativo)")
    return n


def switch(s, name, seed=None):
    """Cambia il mondo attivo. Se non esiste, Minecraft lo crea nuovo al prossimo avvio."""
    name = _check_name(name)
    props = {"level-name": name}
    if seed is not None:
        props["level-seed"] = str(seed).strip()[:60]
    mc.write_props(s["dir"], props)
    return name


def delete(s, name):
    name = _check_name(name)
    if s.get("type") == "soulshale":
        _, cfg = soulcfg.read(s)
        section = "extra-worlds." + name
        if re.search(rf"(?m)^\[{re.escape(section)}\]\s*(?:#.*)?$", cfg):
            if servers.st(s["id"])["active"] == "active":
                raise ValueError("Spegni Soulshale prima di rimuovere un mondo extra")
            cur = mc.read_props(s["dir"]).get("level-name") or "world"
            path = os.path.join(s["dir"], cur, "dimensions", "minecraft", name)
            root = os.path.realpath(s["dir"])
            if os.path.isdir(path) and os.path.realpath(path).startswith(root + os.sep):
                shutil.rmtree(path)
            soulcfg.remove_section(s, section)
            return
    if name == (mc.read_props(s["dir"]).get("level-name") or "world"):
        raise ValueError("Non puoi eliminare il mondo attivo: prima passa a un altro")
    for n in (name, name + "_nether", name + "_the_end"):
        p = os.path.join(s["dir"], n)
        if os.path.isdir(p) and os.path.realpath(p).startswith(os.path.realpath(s["dir"]) + os.sep):
            shutil.rmtree(p)


def import_zip(job, s, zip_rel, name):
    """Estrae una mappa scaricata (zip) come nuovo mondo. Trova da solo la cartella con level.dat."""
    import files
    name = _check_name(name)
    src = files.safe(s, zip_rel)
    dest = os.path.join(s["dir"], name)
    if os.path.exists(dest):
        raise ValueError("Esiste già un mondo con questo nome")
    with zipfile.ZipFile(src) as z:
        lv = [i.filename for i in z.infolist() if i.filename.endswith("level.dat") and "__MACOSX" not in i.filename]
        if not lv:
            raise ValueError("Nello zip non c'è un mondo di Minecraft (manca level.dat)")
        base = min(lv, key=len)[:-len("level.dat")]
        items = [i for i in z.infolist() if i.filename.startswith(base) and not i.is_dir()]
        tmp = dest + ".astral-part"
        root = os.path.realpath(tmp)
        for k, i in enumerate(items):
            out = os.path.realpath(os.path.join(tmp, i.filename[len(base):]))
            if not out.startswith(root + os.sep):
                continue
            os.makedirs(os.path.dirname(out), exist_ok=True)
            with z.open(i) as a, open(out, "wb") as b:
                shutil.copyfileobj(a, b)
            if k % 20 == 0:
                job.step(5 + 90 * k / max(1, len(items)), f"Estraggo… {k} di {len(items)} file")
    os.replace(tmp, dest)
    import create
    create.chown_tree(dest, s["user"])
    job.step(100, f"Mondo «{name}» pronto: sceglilo come mondo attivo per usarlo")
    job["result"] = name


def export_zip(job, s, name):
    name = _check_name(name)
    out_dir = os.path.join(servers.meta_dir(s), "export")
    shutil.rmtree(out_dir, ignore_errors=True)
    os.makedirs(out_dir, exist_ok=True)
    dest = os.path.join(out_dir, f"{name}_{time.strftime('%Y-%m-%d')}.zip")
    info = next((w for w in listing(s)["worlds"] if w["name"] == name), None)
    if info and info.get("extra"):
        rel = info["path"]
        dirs = [rel] if os.path.isdir(os.path.join(s["dir"], rel)) else []
    else:
        dirs = [n for n in (name, name + "_nether", name + "_the_end") if os.path.isdir(os.path.join(s["dir"], n))]
    if not dirs:
        raise FileNotFoundError("Mondo non trovato")
    running = servers.st(s["id"])["active"] == "active"
    if running and (info and info.get("extra") or name == (mc.read_props(s["dir"]).get("level-name") or "world")):
        try:
            servers.capture(s, "save-all flush", 3)
        except Exception:  # noqa: BLE001
            pass
    allf = [os.path.join(r, n) for d in dirs for r, _, ns in os.walk(os.path.join(s["dir"], d)) for n in ns if n != "session.lock"]
    with zipfile.ZipFile(dest, "w", zipfile.ZIP_DEFLATED, compresslevel=5) as z:
        for k, f in enumerate(allf):
            try:
                z.write(f, os.path.relpath(f, s["dir"]))
            except OSError:
                pass
            if k % 50 == 0:
                job.step(5 + 90 * k / max(1, len(allf)), f"Comprimo… {k} di {len(allf)} file")
    job.step(100, "Zip pronto da scaricare")
    job["result"] = os.path.basename(dest)


def export_path(s, fname):
    if "/" in fname or "\\" in fname or not fname.endswith(".zip"):
        raise ValueError("Nome non valido")
    p = os.path.join(servers.meta_dir(s), "export", fname)
    if not os.path.isfile(p):
        raise FileNotFoundError("Lo zip non c'è più: rifallo")
    return p

