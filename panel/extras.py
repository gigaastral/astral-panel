"""Icona del server, pagina pubblica di stato e mappa del mondo (BlueMap)."""
import base64
import os
import re
import struct
import urllib.error
import urllib.request

import mc
import servers
import store

# ---------- icona ----------
def icon_path(s):
    return os.path.join(s["dir"], "server-icon.png")


def has_icon(s):
    return os.path.isfile(icon_path(s))


def save_icon(s, data_b64):
    raw = base64.b64decode(str(data_b64).split(",")[-1], validate=False)
    if len(raw) > 200_000 or raw[:8] != b"\x89PNG\r\n\x1a\n" or raw[12:16] != b"IHDR":
        raise ValueError("Serve un'immagine PNG")
    w, h = struct.unpack(">II", raw[16:24])
    if (w, h) != (64, 64):
        raise ValueError("L'icona deve essere 64×64 pixel")
    with open(icon_path(s), "wb") as f:
        f.write(raw)
    if not store.DEMO:
        import create
        create.chown_tree(icon_path(s), s["user"])


def remove_icon(s):
    if has_icon(s):
        os.remove(icon_path(s))


# ---------- pagina pubblica ----------
def public_servers():
    import world
    out = []
    for s in servers.all_servers():
        if not s.get("public"):
            continue
        x = servers.st(s["id"])
        p = x["ping"] or {}
        d = {"id": s["id"], "name": s["name"], "state": servers.state_of(s), "address": s.get("public_address") or "",
             "version": p.get("version") or s["version"], "motd": p.get("motd") or mc.strip_codes(mc.read_props(s["dir"]).get("motd", "")),
             "players": p.get("players", 0), "max": p.get("max", 0), "names": list(p.get("sample") or []),
             "icon": has_icon(s), "boards": None,
             "map": bool(s.get("public_map")) and map_supported(s) and map_info(s)["ready"]}
        if s.get("public_stats"):
            try:
                d["boards"] = world.leaderboards(s, top=5)
            except Exception:  # noqa: BLE001
                d["boards"] = None
        out.append(d)
    return {"title": store.config()["title"], "servers": out}


# ---------- mappa (BlueMap) ----------
def _bm_dir(s):
    return os.path.join(s["dir"], "plugins", "BlueMap")


def map_supported(s):
    if s["type"] in ("paper", "purpur"):
        return True
    if s["type"] != "soulshale":
        return False
    import mc
    import soulcfg
    level = mc.read_props(s["dir"]).get("level-name") or "world"
    world = os.path.join(s["dir"], level)
    # Existing worlds keep their format even if the setting for future worlds changed.
    if os.path.isfile(os.path.join(world, "soulshale", "format")):
        return False
    if os.path.isdir(os.path.join(world, "region")):
        return True
    _, cfg = soulcfg.read(s)
    return soulcfg.get(cfg, "world-format", "storage", "soulshale") == "anvil"


def map_info(s):
    pdir = os.path.join(s["dir"], "plugins")
    try:
        jar = next((f for f in os.listdir(pdir) if re.match(r"(?i)bluemap.*\.jar$", f)), None)
    except OSError:
        jar = None
    core = _read(os.path.join(_bm_dir(s), "core.conf"))
    web = _read(os.path.join(_bm_dir(s), "webserver.conf"))
    m = re.search(r"^\s*port\s*:\s*(\d+)", web, re.M)
    port = int(m.group(1)) if m else 8100
    accepted = bool(re.search(r"^\s*accept-download\s*:\s*true", core, re.M))
    running = servers.st(s["id"])["active"] == "active"
    return {"installed": bool(jar), "jar": jar, "configured": bool(core), "accepted": accepted, "port": port,
            "ready": bool(jar) and accepted and running and (store.DEMO or _alive(port))}


def _read(p):
    try:
        with open(p, encoding="utf-8", errors="replace") as f:
            return f.read()
    except OSError:
        return ""


def _alive(port):
    try:
        with urllib.request.urlopen(f"http://127.0.0.1:{port}/", timeout=1.5):
            return True
    except urllib.error.HTTPError:
        return True
    except Exception:  # noqa: BLE001
        return False


def map_accept(s):
    """Accetta il download delle risorse di Minecraft e usa un solo thread per disegnare (la CPU è poca)."""
    p = os.path.join(_bm_dir(s), "core.conf")
    text = _read(p)
    if not text:
        raise ValueError("Accendi il server una volta con BlueMap installato, poi riprova")
    text = re.sub(r"^(\s*accept-download\s*:\s*)false", r"\1true", text, flags=re.M)
    text = re.sub(r"^(\s*render-thread-count\s*:\s*)-?\d+", r"\g<1>1", text, flags=re.M)
    with open(p, "w", encoding="utf-8") as f:
        f.write(text)
    if servers.st(s["id"])["active"] == "active":
        try:
            servers.send(s, "bluemap reload")
        except Exception:  # noqa: BLE001
            pass


HOP = {"connection", "keep-alive", "transfer-encoding", "content-length", "server", "date"}


def proxy(handler, s, sub, query):
    """Inoltra /map/<server>/… al web server di BlueMap, così la mappa passa dal pannello (e dal suo login)."""
    port = map_info(s)["port"]
    url = f"http://127.0.0.1:{port}/{sub}" + (f"?{query}" if query else "")
    req = urllib.request.Request(url, headers={"Accept-Encoding": handler.headers.get("Accept-Encoding", "")})
    try:
        r = urllib.request.urlopen(req, timeout=20)
        code = r.status
    except urllib.error.HTTPError as e:
        r, code = e, e.code
    except Exception:  # noqa: BLE001
        body = "La mappa non risponde: il server è acceso e BlueMap è attivo?".encode()
        handler.send_response(502)
        handler.send_header("Content-Type", "text/plain; charset=utf-8")
        handler.send_header("Content-Length", str(len(body)))
        handler.end_headers()
        handler.wfile.write(body)
        return
    data = r.read()
    handler.send_response(code)
    for k, v in r.headers.items():
        if k.lower() not in HOP:
            handler.send_header(k, v)
    handler.send_header("Content-Length", str(len(data)))
    handler.send_header("X-Content-Type-Options", "nosniff")
    handler.end_headers()
    handler.wfile.write(data)
