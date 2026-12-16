"""Inventari dei giocatori letti dal mondo: inventario, ender chest, armatura, posizione e salute.
Si possono svuotare (anche a server acceso) o rimettere com'erano in un backup."""
import json
import os
import re
import shutil
import time
import zipfile

import backups
import nbt
import servers
import store
import world

UUID_RE = re.compile(r"^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$")
GAMEMODES = {0: "Sopravvivenza", 1: "Creativa", 2: "Avventura", 3: "Spettatore"}
EQUIP = {"head": 103, "chest": 102, "legs": 101, "feet": 100, "offhand": -106}


def _path(s, u):
    if not UUID_RE.match(u):
        raise ValueError("Giocatore non valido")
    return os.path.join(world.level_dir(s), "playerdata", u + ".dat")


def _name(s, u):
    return next((p["name"] for p in world.known_players(s) if p["uuid"] == u), "")


def _online(s, name):
    x = servers.st(s["id"])
    return x["active"] == "active" and name in ((x["ping"] or {}).get("sample") or [])


def _text(v):
    if isinstance(v, dict):
        return v.get("text", "") + "".join(_text(e) for e in v.get("extra", []))
    if isinstance(v, str):
        try:
            return _text(json.loads(v)) if v[:1] in "{[\"" else v
        except ValueError:
            return v
    if isinstance(v, list):
        return "".join(_text(e) for e in v)
    return ""


def _item(it):
    comp = it.get("components") or {}
    tag = it.get("tag") or {}
    ench = comp.get("minecraft:enchantments") or {}
    levels = ench.get("levels", ench) if isinstance(ench, dict) else {}
    if not levels and tag.get("Enchantments"):
        levels = {e.get("id"): e.get("lvl") for e in tag["Enchantments"] if isinstance(e, dict)}
    name = _text(comp.get("minecraft:custom_name")) or _text((tag.get("display") or {}).get("Name"))
    return {"id": str(it.get("id", "?")).replace("minecraft:", ""), "count": int(it.get("count", it.get("Count", 1)) or 1),
            "name": name[:60], "ench": {str(k).replace("minecraft:", ""): v for k, v in levels.items()},
            "damage": comp.get("minecraft:damage", tag.get("Damage", 0))}


def read(s, u):
    name = _name(s, u)
    if _online(s, name):
        try:                                   # i dati dei giocatori online si salvano con save-all
            servers.capture(s, "save-all", 2.0)
        except Exception:  # noqa: BLE001
            pass
    p = _path(s, u)
    if not os.path.isfile(p):
        raise FileNotFoundError("Questo giocatore non ha ancora dati salvati")
    with open(p, "rb") as f:
        d = nbt.plain(nbt.load(f.read()))
    slots = {}
    for it in d.get("Inventory", []):
        slots[int(it.get("Slot", 0))] = _item(it)
    for k, slot in EQUIP.items():
        it = (d.get("equipment") or {}).get(k)
        if it:
            slots[slot] = _item(it)
    ender = {int(it.get("Slot", 0)): _item(it) for it in d.get("EnderItems", [])}
    pos = d.get("Pos") or [0, 0, 0]
    dim = d.get("Dimension", 0)
    dim = {0: "overworld", -1: "the_nether", 1: "the_end"}.get(dim, dim) if isinstance(dim, int) else str(dim)
    return {"uuid": u, "name": name, "online": _online(s, name), "slots": slots, "ender": ender,
            "pos": [round(float(x), 1) for x in pos[:3]], "dim": str(dim).replace("minecraft:", ""),
            "health": round(float(d.get("Health", 20)), 1), "food": d.get("foodLevel", 20), "xp": d.get("XpLevel", 0),
            "mode": GAMEMODES.get(d.get("playerGameType", 0), "?"), "selected": d.get("SelectedItemSlot", 0),
            "saved": int(os.path.getmtime(p))}


def clear(s, u, what, user):
    name = _name(s, u)
    if what not in ("inventory", "ender"):
        raise ValueError("Cosa vuoi svuotare?")
    if _online(s, name):
        if what == "inventory":
            servers.send(s, f"clear {name}", user)
        else:
            for i in range(27):
                servers.RUNNER.send(s, f"item replace entity {name} enderchest.{i} with air")
        return "Svuotato (il giocatore è online)"
    p = _path(s, u)
    with open(p, "rb") as f:
        root = nbt.load(f.read())
    if what == "inventory":
        root.v["Inventory"] = nbt.Tag(9, [], 10)
        if "equipment" in root.v:
            root.v["equipment"] = nbt.Tag(10, {})
    else:
        root.v["EnderItems"] = nbt.Tag(9, [], 10)
    _write(s, p, nbt.dump(root))
    return "Svuotato"


def _write(s, p, data):
    shutil.copy2(p, p + ".astral-prima")
    with open(p + ".astral-tmp", "wb") as f:
        f.write(data)
    shutil.copymode(p, p + ".astral-tmp")
    os.replace(p + ".astral-tmp", p)
    if not store.DEMO:
        import create
        create.chown_tree(os.path.dirname(p), s["user"])


def restore(s, u, backup_name):
    name = _name(s, u)
    if _online(s, name):
        raise ValueError(f"{name} è online: fallo uscire (o spegni il server) prima di rimettere l'inventario")
    src = backups.path_of(s["id"], backup_name)
    rel = os.path.relpath(_path(s, u), s["dir"]).replace(os.sep, "/")
    with zipfile.ZipFile(src) as z:
        try:
            data = z.read(rel)
        except KeyError:
            raise FileNotFoundError("In quel backup questo giocatore non c'era ancora") from None
    nbt.load(data)          # controlla che sia un file valido
    p = _path(s, u)
    if os.path.isfile(p):
        _write(s, p, data)
    else:
        os.makedirs(os.path.dirname(p), exist_ok=True)
        with open(p, "wb") as f:
            f.write(data)
    return f"Inventario e posizione di {name} rimessi com'erano il {time.strftime('%d/%m %H:%M', time.localtime(os.path.getmtime(src)))}"
