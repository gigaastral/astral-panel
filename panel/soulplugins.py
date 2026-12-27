"""Gestione dei file plugin Soulshale (native, WASM e Open Bukkit Layer)."""
import os
import re

import servers

ROOT_FILES = (".soul", ".wasm", ".jar")


def _toml_meta(path):
    try:
        import tomllib
        with open(path, "rb") as f:
            d = tomllib.load(f)
        return {k: str(d[k])[:160] for k in ("id", "name", "version", "api") if k in d}
    except (OSError, ValueError, ImportError):
        return {}


def _items(s):
    root = os.path.realpath(os.path.join(s["dir"], "plugins"))
    out = []
    try:
        names = os.listdir(root)
    except OSError:
        return out
    for name in sorted(names, key=str.casefold):
        if name in ("openbukkit", "wasm", ".cache"):
            continue
        path = os.path.join(root, name)
        rel = name
        if os.path.isdir(path):
            manifest = os.path.join(path, "plugin.toml")
            if os.path.isfile(manifest):
                out.append({"file": rel, "kind": "native", "enabled": not name.startswith("."),
                            "meta": _toml_meta(manifest), "size": _size(path)})
            continue
        if not name.lower().endswith(".soul"):
            continue
        enabled = not name.startswith(".")
        meta = {}
        try:
            import zipfile
            with zipfile.ZipFile(path) as z:
                meta = _toml_bytes(z.read("plugin.toml"))
        except (OSError, KeyError, ValueError, zipfile.BadZipFile):
            pass
        out.append({"file": rel, "kind": "native", "enabled": enabled, "meta": meta,
                    "size": os.path.getsize(path)})
    wasm = os.path.join(root, "wasm")
    try:
        for name in sorted(os.listdir(wasm), key=str.casefold):
            if not name.lower().endswith(".wasm"):
                continue
            p = os.path.join(wasm, name)
            if os.path.isfile(p):
                out.append({"file": "wasm/" + name, "kind": "wasm", "enabled": not name.startswith("."),
                            "meta": {}, "size": os.path.getsize(p)})
    except OSError:
        pass
    return out


def _toml_bytes(raw):
    try:
        import tomllib
        d = tomllib.loads(raw.decode("utf-8"))
        return {k: str(d[k])[:160] for k in ("id", "name", "version", "api") if k in d}
    except (ValueError, UnicodeError, ImportError):
        return {}


def _size(path):
    if os.path.isfile(path):
        return os.path.getsize(path)
    total = 0
    for root, _, files in os.walk(path):
        for n in files:
            try:
                total += os.path.getsize(os.path.join(root, n))
            except OSError:
                pass
    return total


def listing(s):
    if s.get("type") != "soulshale":
        raise ValueError("Questa pagina è riservata ai server Soulshale")
    return {"plugins": _items(s), "running": servers.st(s["id"])["active"] == "active",
            "permissions": os.path.isfile(os.path.join(s["dir"], "plugins", "wasm", "permissions.toml"))}


def toggle(s, name):
    name = str(name)
    if not re.fullmatch(r"(?:[A-Za-z0-9_.-]{1,120}|wasm/[A-Za-z0-9_.-]{1,120})", name):
        raise ValueError("Nome plugin non valido")
    root = os.path.realpath(os.path.join(s["dir"], "plugins"))
    path = os.path.realpath(os.path.join(root, name))
    if not path.startswith(root + os.sep) or not os.path.lexists(path):
        raise FileNotFoundError("Plugin non trovato")
    if not (os.path.isdir(path) and os.path.isfile(os.path.join(path, "plugin.toml"))
            or os.path.isfile(path) and (path.lower().endswith(".soul") or path.lower().endswith(".wasm"))):
        raise ValueError("Il file non è un plugin Soulshale gestibile")
    if servers.st(s["id"])["active"] == "active":
        raise ValueError("Spegni il server prima di attivare o disattivare un plugin Soulshale")
    parent, base = os.path.split(path)
    new = os.path.join(parent, base[1:]) if base.startswith(".") else os.path.join(parent, "." + base)
    os.replace(path, new)
    return os.path.relpath(new, root).replace(os.sep, "/")
