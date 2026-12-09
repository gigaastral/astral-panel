"""Gestione file dentro la cartella di un server, senza mai uscirne."""
import os
import shutil
import subprocess
import zipfile

import store

TEXT_MAX = 2 * 1024 * 1024


def safe(s, rel, must_exist=True):
    base = os.path.realpath(s["dir"])
    p = os.path.realpath(os.path.join(base, (rel or "").lstrip("/\\")))
    if p != base and not p.startswith(base + os.sep):
        raise PermissionError("Percorso fuori dalla cartella del server")
    if must_exist and not os.path.exists(p):
        raise FileNotFoundError("File non trovato")
    return p


def rel(s, p):
    r = os.path.relpath(p, os.path.realpath(s["dir"])).replace("\\", "/")
    return "" if r == "." else r


def own(s, p):
    if store.DEMO:
        return
    subprocess.run(["chown", "-R", f"{s['user']}:{s['user']}", p], capture_output=True)


def listdir(s, path):
    p = safe(s, path)
    if not os.path.isdir(p):
        raise NotADirectoryError("Non è una cartella")
    out = []
    for e in os.scandir(p):
        try:
            st = e.stat()
            out.append({"name": e.name, "dir": e.is_dir(), "size": 0 if e.is_dir() else st.st_size,
                        "mtime": int(st.st_mtime)})
        except OSError:
            continue
    out.sort(key=lambda x: (not x["dir"], x["name"].lower()))
    return {"path": rel(s, p), "entries": out}


def read_text(s, path):
    p = safe(s, path)
    if os.path.getsize(p) > TEXT_MAX:
        raise ValueError("File troppo grande da aprire qui: scaricalo")
    with open(p, "rb") as f:
        data = f.read()
    if b"\x00" in data[:8000]:
        raise ValueError("Questo file non è di testo: puoi solo scaricarlo")
    return data.decode("utf-8", "replace")


def write_text(s, path, content):
    p = safe(s, path, must_exist=False)
    if os.path.isdir(p):
        raise IsADirectoryError("È una cartella")
    if len(content) > TEXT_MAX:
        raise ValueError("Contenuto troppo grande")
    new = not os.path.exists(p)
    with open(p, "w", encoding="utf-8", newline="") as f:
        f.write(content)
    if new:
        own(s, p)


def mkdir(s, path):
    p = safe(s, path, must_exist=False)
    os.makedirs(p, exist_ok=True)
    own(s, p)


def rename(s, src, dst):
    a, b = safe(s, src), safe(s, dst, must_exist=False)
    if os.path.exists(b):
        raise FileExistsError("Esiste già un file con quel nome")
    os.rename(a, b)


def delete(s, paths):
    base = os.path.realpath(s["dir"])
    for path in paths:
        p = safe(s, path)
        if p == base:
            raise PermissionError("Non puoi cancellare la cartella del server")
        if os.path.isdir(p) and not os.path.islink(p):
            shutil.rmtree(p)
        else:
            os.remove(p)


def upload(s, dirpath, name, stream, length):
    if not name or "/" in name or "\\" in name or name in (".", ".."):
        raise ValueError("Nome file non valido")
    p = safe(s, os.path.join(dirpath or "", name), must_exist=False)
    left = length
    with open(p + ".part", "wb") as f:
        while left > 0:
            chunk = stream.read(min(1024 * 1024, left))
            if not chunk:
                break
            f.write(chunk)
            left -= len(chunk)
    if left:
        os.remove(p + ".part")
        raise IOError("Caricamento interrotto")
    os.replace(p + ".part", p)
    own(s, p)


def unzip(s, path):
    p = safe(s, path)
    dest = os.path.splitext(p)[0]
    base = os.path.realpath(s["dir"])
    with zipfile.ZipFile(p) as z:
        for m in z.infolist():
            t = os.path.realpath(os.path.join(dest, m.filename))
            if t.startswith(base + os.sep):
                z.extract(m, dest)
    own(s, dest)
    return rel(s, dest)
