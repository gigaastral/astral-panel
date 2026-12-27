"""Giocatori visti, statistiche e classifiche (lette dal mondo), chat e liste (whitelist, op, ban) a server spento."""
import hashlib
import json
import os
import re
import time
import urllib.request
import uuid

import mc
import store

STAT_KEYS = {   # chiave -> (titolo, unità)
    "play": ("Ore di gioco", "h"), "mined": ("Blocchi minati", ""), "kills": ("Mob uccisi", ""),
    "deaths": ("Morti", ""), "distance": ("Distanza percorsa", "km"), "players": ("Giocatori uccisi", ""),
}
_CACHE = {}


def level_dir(s):
    name = mc.read_props(s["dir"]).get("level-name") or "world"
    return os.path.join(s["dir"], name if "/" not in name and ".." not in name else "world")


def playerdata_dir(s):
    """Soulshale keeps the same Vanilla NBT under world/players/data instead of playerdata/."""
    lv = level_dir(s)
    return os.path.join(lv, "players", "data") if s.get("type") == "soulshale" else os.path.join(lv, "playerdata")


def stats_dir(s):
    lv = level_dir(s)
    return os.path.join(lv, "players", "stats") if s.get("type") == "soulshale" else os.path.join(lv, "stats")


def offline_uuid(name):
    """L'UUID che Minecraft dà a un giocatore in offline mode (come fa AstralOfflineUUID)."""
    h = bytearray(hashlib.md5(("OfflinePlayer:" + name).encode()).digest())
    h[6] = (h[6] & 0x0F) | 0x30
    h[8] = (h[8] & 0x3F) | 0x80
    return str(uuid.UUID(bytes=bytes(h)))


def online_mode(s):
    return mc.read_props(s["dir"]).get("online-mode", "true").strip() != "false"


def _json(p, default):
    try:
        with open(p, encoding="utf-8") as f:
            return json.load(f)
    except (OSError, ValueError):
        return default


def usercache(s):
    out = {}
    for e in _json(os.path.join(s["dir"], "usercache.json"), []):
        if isinstance(e, dict) and e.get("uuid") and e.get("name"):
            out[e["uuid"]] = e["name"]
    return out


def _stats_of(p):
    d = _json(p, {}).get("stats", {})
    cu = d.get("minecraft:custom", {})
    ticks = cu.get("minecraft:play_time", cu.get("minecraft:play_one_minute", 0))
    cm = sum(v for k, v in cu.items() if k.endswith("_one_cm"))
    return {"play": round(ticks / 72000, 1), "mined": sum(d.get("minecraft:mined", {}).values()),
            "kills": cu.get("minecraft:mob_kills", 0), "deaths": cu.get("minecraft:deaths", 0),
            "distance": round(cm / 100000, 1), "players": cu.get("minecraft:player_kills", 0)}


def known_players(s):
    """Tutti i giocatori che sono entrati almeno una volta, con ultimo accesso e statistiche."""
    lv = level_dir(s)
    names = usercache(s)
    sdir, pdir = stats_dir(s), playerdata_dir(s)
    key = (s["id"], _mtime(sdir), _mtime(pdir), _mtime(os.path.join(s["dir"], "usercache.json")))
    if _CACHE.get(s["id"], (None,))[0] == key:
        return _CACHE[s["id"]][1]
    out = {}
    for d, ext in ((pdir, ".dat"), (sdir, ".json")):
        try:
            for f in os.listdir(d):
                if not f.endswith(ext) or f.endswith("_old" + ext):
                    continue
                u = f[:-len(ext)]
                p = out.setdefault(u, {"uuid": u, "name": names.get(u, ""), "seen": 0, "stats": None})
                fp = os.path.join(d, f)
                if ext == ".dat":
                    p["seen"] = int(os.path.getmtime(fp))
                else:
                    p["stats"] = _stats_of(fp)
                    p["seen"] = max(p["seen"], int(os.path.getmtime(fp)))
        except OSError:
            pass
    lst = sorted((p for p in out.values() if p["name"]), key=lambda p: -p["seen"])
    _CACHE[s["id"]] = (key, lst)
    return lst


def _mtime(p):
    try:
        return os.path.getmtime(p)
    except OSError:
        return 0


def leaderboards(s, top=10):
    ps = [p for p in known_players(s) if p["stats"]]
    return {k: {"title": t, "unit": u,
                "rows": [{"name": p["name"], "value": p["stats"][k]}
                         for p in sorted(ps, key=lambda p: -p["stats"][k]) if p["stats"][k]][:top]}
            for k, (t, u) in STAT_KEYS.items()}


# ---------- liste a server spento ----------
LISTS = {"wl_add": ("whitelist.json", True), "wl_remove": ("whitelist.json", False),
         "op": ("ops.json", True), "deop": ("ops.json", False),
         "ban": ("banned-players.json", True), "pardon": ("banned-players.json", False)}


def player_uuid(s, name):
    if not online_mode(s):
        return offline_uuid(name)
    for u, n in usercache(s).items():
        if n.lower() == name.lower():
            return u
    if store.DEMO:
        return offline_uuid(name)
    req = urllib.request.Request("https://api.mojang.com/users/profiles/minecraft/" + name,
                                 headers={"User-Agent": store.USER_AGENT})
    try:
        with urllib.request.urlopen(req, timeout=10) as r:
            raw = json.loads(r.read().decode())["id"]
    except Exception as e:  # noqa: BLE001
        raise ValueError(f"Non trovo l'account originale «{name}»") from e
    return str(uuid.UUID(raw))


def edit_list(s, action, name):
    """Cambia whitelist, op o ban direttamente nei file (quando il server è spento)."""
    fname, add = LISTS[action]
    p = os.path.join(s["dir"], fname)
    lst = [e for e in _json(p, []) if isinstance(e, dict)]
    lst = [e for e in lst if e.get("name", "").lower() != name.lower()]
    if add:
        e = {"uuid": player_uuid(s, name), "name": name}
        if fname == "ops.json":
            e.update(level=4, bypassesPlayerLimit=False)
        elif fname == "banned-players.json":
            e.update(created=time.strftime("%Y-%m-%d %H:%M:%S +0000", time.gmtime()), source="Astral Panel",
                     expires="forever", reason="Bannato dal pannello")
        lst.append(e)
    with open(p, "w", encoding="utf-8") as f:
        json.dump(lst, f, indent=2)
    if not store.DEMO:
        import create
        create.chown_tree(p, s["user"])
    return ("Aggiunto: " if add else "Tolto: ") + name


# ---------- chat ----------
CHAT_RE = re.compile(r"^\[(\d\d:\d\d:\d\d)[^\]]*\](?: \[[^\]]*\])?: (?:\[Not Secure\] )?<([^>]{1,40})> (.*)$")
SAY_RE = re.compile(r"^\[(\d\d:\d\d:\d\d)[^\]]*\](?: \[[^\]]*\])?: \[(Server|Rcon)\] (.*)$")
JOIN_RE = re.compile(r"^\[(\d\d:\d\d:\d\d)[^\]]*\](?: \[[^\]]*\])?: (\w{1,16}) (joined|left) the game$")
PANEL_RE = re.compile(r"^\[(\d\d:\d\d:\d\d)\] \[Astral Panel/CHAT\]: <([^>]{1,60})> (.*)$")
DISCORD_RE = re.compile(r"^\[(\d\d:\d\d:\d\d)\] \[Discord/CHAT\]: <([^>]{1,60})> (.*)$")


def parse_chat(text):
    out = []
    for line in text.splitlines():
        m = DISCORD_RE.match(line)
        if m:
            out.append({"t": m.group(1), "kind": "discord", "name": m.group(2), "text": m.group(3)})
            continue
        m = PANEL_RE.match(line)
        if m:
            out.append({"t": m.group(1), "kind": "panel", "name": m.group(2), "text": m.group(3)})
            continue
        m = CHAT_RE.match(line)
        if m:
            out.append({"t": m.group(1), "kind": "chat", "name": m.group(2), "text": m.group(3)})
            continue
        m = SAY_RE.match(line)
        if m:
            out.append({"t": m.group(1), "kind": "server", "name": "Server", "text": m.group(3)})
            continue
        m = JOIN_RE.match(line)
        if m:
            out.append({"t": m.group(1), "kind": m.group(3), "name": m.group(2), "text": ""})
    return out


def tellraw(user, text):
    comp = [{"text": "[" + user + "] ", "color": "#ff6a5c"}, {"text": text, "color": "white"}]
    return "tellraw @a " + json.dumps(comp, ensure_ascii=False)
