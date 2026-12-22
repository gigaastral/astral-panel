"""Soulshale: server Minecraft scritto in Rust (https://github.com/hthoene/soulshale).

Un solo programma nativo, senza Java: usa molta meno RAM e CPU di Paper. Qui: elenco delle release
di GitHub, download con controllo SHA-256, installazione dei file nella cartella del server.
"""
import hashlib
import os
import platform
import re
import subprocess
import tarfile
import urllib.request

import store

REPO = "hthoene/soulshale"
API = f"https://api.github.com/repos/{REPO}/releases?per_page=30"
TAG_RE = re.compile(r"^v?(?P<ver>\d[^+]*)\+mc(?P<mc>[\w.\-]+)$")   # v0.1.0-beta.33+mc26.4
BINARY = "soulshale"


def arch():
    m = platform.machine().lower()
    a = {"x86_64": "x86_64", "amd64": "x86_64", "aarch64": "aarch64", "arm64": "aarch64"}.get(m)
    if not a:
        raise RuntimeError(f"Soulshale non c'è per l'architettura {m} (solo x86_64 e aarch64)")
    return a


def split_tag(tag):
    """'0.1.0-beta.33+mc26.4' -> ('0.1.0-beta.33', '26.4'); None se non è un tag di Soulshale."""
    m = TAG_RE.match(tag or "")
    return (m.group("ver"), m.group("mc")) if m else None


def releases():
    """Release utilizzabili su questa macchina, dalla più nuova: [{tag, version, mc, url, sums}]."""
    import create
    want = re.compile(rf"^soulshale-.+-linux-{arch()}\.tar\.xz$")
    out = []
    try:
        data = create.get_json(API, 900)
    except Exception:  # noqa: BLE001
        if not store.DEMO:
            raise
        data = [{"tag_name": f"v0.1.0-beta.{n}+mc26.4", "assets": [
            {"name": f"soulshale-0.1.0-beta.{n}-mc26.4-linux-{arch()}.tar.xz", "browser_download_url": "https://example.invalid/x"},
            {"name": "SHA256SUMS", "browser_download_url": "https://example.invalid/s"}]} for n in (33, 32, 31)]
    for r in data:
        if r.get("draft"):
            continue
        parts = split_tag(r.get("tag_name", ""))
        if not parts:
            continue
        assets = {a["name"]: a["browser_download_url"] for a in r.get("assets", [])}
        name = next((n for n in assets if want.match(n)), None)
        if name and "SHA256SUMS" in assets:
            out.append({"tag": r["tag_name"], "version": parts[0], "mc": parts[1], "file": name,
                        "url": assets[name], "sums": assets["SHA256SUMS"]})
    return out


def versions():
    """Per il menu «Versione»: una voce per release, con la versione di Minecraft che supporta."""
    return [f"{r['version']}+mc{r['mc']}" for r in releases()]


def find(label):
    """La release di una voce del menu (o di un tag)."""
    v = label.lstrip("v")
    for r in releases():
        if v in (f"{r['version']}+mc{r['mc']}", r["version"]):
            return r
    raise ValueError("Release di Soulshale non trovata: " + label)


def _target(r):
    return {"version": r["mc"], "build": r["version"], "checks": {}, "url": r["url"], "release": r,
            "label": f"Soulshale {r['version']} (Minecraft {r['mc']})"}


def newest(s, jump=False):
    """Aggiornamento disponibile: la release più nuova per la stessa versione di Minecraft
    (jump=True: la più nuova in assoluto, anche per un Minecraft più nuovo)."""
    rels = releases()
    if not jump:
        rels = [r for r in rels if r["mc"] == s["version"]]
    return _target(rels[0]) if rels else None


def _sha_of(path):
    h = hashlib.sha256()
    with open(path, "rb") as f:
        for chunk in iter(lambda: f.read(1 << 20), b""):
            h.update(chunk)
    return h.hexdigest()


def fetch(job, release, dest_dir, p0=5, p1=85):
    """Scarica la release, controlla l'SHA-256 e mette il programma (e i suoi file «soulshale-*»,
    come soulshale-gnu per i plugin) in dest_dir. Ritorna i nomi dei file."""
    import create
    os.makedirs(dest_dir, exist_ok=True)
    req = urllib.request.Request(release["sums"], headers={"User-Agent": store.USER_AGENT})
    with urllib.request.urlopen(req, timeout=30) as r:
        sums = r.read().decode("utf-8", "replace")
    want = next((ln.split()[0] for ln in sums.splitlines()
                 if len(ln.split()) == 2 and ln.split()[1].lstrip("*") == release["file"]), None)
    if not want:
        raise RuntimeError(f"{release['file']} non è in SHA256SUMS: non lo installo")
    tmp = os.path.join(dest_dir, ".download.tar.xz")
    try:
        create.download(release["url"], tmp, job, p0, p1)
        if _sha_of(tmp) != want.lower():
            raise RuntimeError("L'SHA-256 del file scaricato non coincide: download rovinato o cambiato")
        job.step(p1 + 3, "Estraggo Soulshale…")
        names = []
        with tarfile.open(tmp, "r:xz") as t:
            for m in t.getmembers():
                base = os.path.basename(m.name)
                # solo file normali del programma; niente percorsi, link o file di licenza/readme
                if (not m.isfile() or not base.startswith("soulshale") or m.name.startswith("/")
                        or ".." in m.name.split("/") or m.name.count("/") > 1):
                    continue
                src = t.extractfile(m)
                path = os.path.join(dest_dir, base)
                with open(path + ".part", "wb") as f:
                    while True:
                        chunk = src.read(1 << 20)
                        if not chunk:
                            break
                        f.write(chunk)
                os.chmod(path + ".part", 0o755)
                os.replace(path + ".part", path)
                names.append(base)
    finally:
        if os.path.exists(tmp):
            os.remove(tmp)
    if BINARY not in names:
        raise RuntimeError("L'archivio non contiene il programma soulshale")
    if not store.DEMO:
        try:
            subprocess.run([os.path.join(dest_dir, BINARY), "--version"], capture_output=True, timeout=30, check=True, cwd="/tmp")
        except (OSError, subprocess.SubprocessError) as e:
            raise RuntimeError("Il programma scaricato non parte su questa macchina: " + str(e)) from e
    return names


# Le impostazioni di partenza: mondi in formato Anvil, così funzionano anche inventari, backup e
# strumenti del pannello che leggono i file del mondo (il formato di Soulshale si può scegliere dopo).
INITIAL_TOML = """# Creato da Astral Panel. Documentazione: https://docs.soulshale.org
[storage]
world-format = "anvil"
"""
