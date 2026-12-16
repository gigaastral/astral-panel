"""Modalità demo: server finti che si accendono, parlano in console e hanno giocatori.
Serve per provare l'interfaccia su qualsiasi computer:  python3 panel/astral.py --demo"""
import json
import os
import random
import shutil
import threading
import time

import auth
import servers
import store

NAMES = ["Rosalba_", "StarCreeper", "Andre_mc", "LunaBlock", "Fragolina", "xXSteveXx"]


def line(s, text, lvl="INFO"):
    servers.console_note(s, f"[{time.strftime('%H:%M:%S')}] [Server thread/{lvl}]: {text}")


class DemoRunner:
    def __init__(self):
        self.st = {}

    def _x(self, s):
        return self.st.setdefault(s["id"], {"active": "inactive", "since": 0, "cpu": 0, "players": []})

    def write(self, s):
        os.makedirs(servers.meta_dir(s), exist_ok=True)

    def start(self, s):
        x = self._x(s)
        if x["active"] != "inactive":
            return
        import updates
        updates.apply_pending(servers.get(s["id"]))   # come fa run.sh sui server veri
        x["active"], x["since"] = "activating", time.monotonic()
        open(servers.log_path(s), "w").close()

        def boot():
            for t in ["Starting minecraft server version " + (s["version"] or "1.21.4"),
                      "Loading properties", "Default game type: SURVIVAL", "Preparing level \"world\"",
                      "Preparing spawn area: 0%", "Preparing spawn area: 52%", "Preparing spawn area: 100%",
                      "Done (6.183s)! For help, type \"help\""]:
                time.sleep(0.7)
                line(s, t)
            x["active"] = "active"
            x["players"] = random.sample(NAMES, random.randint(0, 3))
            for p in x["players"]:
                time.sleep(1.5)
                line(s, f"{p} joined the game")
            chats = ["ciao a tutti!", "qualcuno ha del ferro?", "ho trovato un villaggio a nord", "gg", "torno alla base"]
            while x["active"] == "active":
                time.sleep(random.uniform(8, 20))
                if x["active"] == "active" and x["players"]:
                    line(s, f"<{random.choice(x['players'])}> {random.choice(chats)}")
        threading.Thread(target=boot, daemon=True).start()

    def stop(self, s):
        x = self._x(s)
        if x["active"] == "active":
            self.send(s, "stop")
            time.sleep(2.5)

    def kill(self, s):
        self._x(s)["active"] = "inactive"

    def remove(self, s):
        self.st.pop(s["id"], None)

    def status(self, s):
        x = self._x(s)
        on = x["active"] == "active"
        x["cpu"] += int((random.uniform(0.05, 0.25) if on else 0.4 if x["active"] == "activating" else 0) * 5e9)
        mem = int(random.uniform(1.4, 1.9) * 1073741824) if on else (6e8 if x["active"] == "activating" else 0)
        return {"active": x["active"], "result": "", "mem": int(mem), "cpu_ns": x["cpu"],
                "uptime": int(time.monotonic() - x["since"]) if x["since"] else 0}

    def ping(self, s):
        x = self._x(s)
        if x["active"] != "active":
            return None
        return {"latency": random.randint(1, 4), "version": ("Paper " if s["type"] == "paper" else "") + (s["version"] or "1.21.4"),
                "motd": "Benvenuti su " + s["name"], "players": len(x["players"]), "max": 20, "sample": list(x["players"])}

    def send(self, s, cmd):
        x = self._x(s)
        if x["active"] != "active":
            raise RuntimeError("Il server è spento")
        w = cmd.split()

        def respond():
            time.sleep(0.3)
            if w[0] == "list":
                line(s, f"There are {len(x['players'])} of a max of 20 players online: " + ", ".join(x["players"]))
            elif w[0] == "stop":
                line(s, "Stopping the server")
                line(s, "Saving players")
                line(s, "Saving worlds")
                time.sleep(1.5)
                line(s, "ThreadedAnvilChunkStorage: All dimensions are saved")
                x["active"], x["players"] = "inactive", []
            elif w[0] in ("kick", "ban") and len(w) > 1:
                if w[1] in x["players"]:
                    x["players"].remove(w[1])
                line(s, f"{'Kicked' if w[0] == 'kick' else 'Banned'} {w[1]}: by an operator")
            elif w[0] == "tps":
                t = round(random.uniform(18.6, 20.0), 1)
                line(s, f"TPS from last 1m, 5m, 15m: {t}, {min(20.0, t + 0.3)}, 20.0")
            elif w[0] == "mspt":
                a = round(random.uniform(18, 46), 1)
                line(s, "Server tick times (avg/min/max) from last 5s, 10s, 1m:")
                line(s, f"◴ {a}/{a / 2:.1f}/{a * 2:.1f}, {a}/{a / 2:.1f}/{a * 2:.1f}, {a}/{a / 2:.1f}/{a * 2.5:.1f}")
            elif w[0] in ("tellraw", "bluemap"):
                pass
            elif w[0] == "save-all":
                line(s, "Saving the game (this may take a moment!)")
                line(s, "Saved the game")
            elif w[0] == "say":
                line(s, "[Server] " + cmd[4:])
            elif w[0] == "_chat":
                line(s, f"<{w[1]}> " + " ".join(w[2:]), "INFO")
            elif w[0] in ("save-off", "save-on"):
                line(s, "Automatic saving is now " + ("disabled" if w[0] == "save-off" else "enabled"))
            elif w[0] == "time":
                line(s, "Set the time to 1000")
            elif w[0] == "weather":
                line(s, "Set the weather to clear")
            elif w[0] in ("op", "deop", "whitelist", "gamemode", "pardon"):
                line(s, "Made " + w[-1] + " " + {"op": "a server operator", "deop": "no longer a server operator"}.get(w[0], "updated"))
            else:
                line(s, f"Unknown or incomplete command, see below for error", "WARN")
        threading.Thread(target=respond, daemon=True).start()


def _player_nbt(r):
    import nbt
    T = nbt.Tag
    items = [("diamond_sword", 1), ("bread", r.randint(3, 40)), ("torch", 64), ("oak_log", r.randint(1, 64)),
             ("iron_pickaxe", 1), ("cobblestone", 64), ("cooked_beef", 12), ("ender_pearl", r.randint(1, 16)),
             ("diamond", r.randint(1, 9)), ("redstone", 30), ("netherite_ingot", 2)]
    inv = [T(10, {"Slot": T(1, slot), "id": T(8, "minecraft:" + i), "count": T(3, c)})
           for slot, (i, c) in zip([0, 1, 2, 3, 4, 9, 10, 14, 20, 27, 35], items)]
    eq = {"head": T(10, {"id": T(8, "minecraft:diamond_helmet"), "count": T(3, 1)}),
          "chest": T(10, {"id": T(8, "minecraft:iron_chestplate"), "count": T(3, 1)}),
          "offhand": T(10, {"id": T(8, "minecraft:shield"), "count": T(3, 1)})}
    ender = [T(10, {"Slot": T(1, i), "id": T(8, "minecraft:" + n), "count": T(3, c)})
             for i, (n, c) in enumerate([("emerald", 23), ("golden_apple", 4), ("shulker_box", 1)])]
    root = T(10, {"Inventory": T(9, inv, 10), "EnderItems": T(9, ender, 10), "equipment": T(10, eq),
                  "Pos": T(9, [T(6, r.uniform(-500, 500)), T(6, 64.0), T(6, r.uniform(-500, 500))], 6),
                  "Dimension": T(8, "minecraft:overworld"), "Health": T(5, float(r.randint(6, 20))),
                  "foodLevel": T(3, r.randint(8, 20)), "XpLevel": T(3, r.randint(0, 40)), "playerGameType": T(3, 0),
                  "SelectedItemSlot": T(3, 0)})
    return nbt.dump(root)


def seed():
    if os.path.exists(store.path("servers.json")):
        return
    os.makedirs(store.DATA, exist_ok=True)
    auth.save_users({
        "admin": {"hash": auth.hash_pw("demo"), "admin": True, "servers": {}, "gen": 0},
        "amico": {"hash": auth.hash_pw("demo"), "admin": False, "gen": 0,
                  "servers": {"survival-demo": ["power", "console", "players"]}},
    })
    root = store.config()["servers_root"]
    for sid, name, kind, ver, port in [("survival-demo", "Survival", "paper", "1.21.4", 25565),
                                       ("creativa-demo", "Creativa", "vanilla", "1.21.1", 25566)]:
        d = os.path.join(root, sid)
        shutil.rmtree(d, ignore_errors=True)
        for sub in ["world/region", "world/playerdata", "plugins/EssentialsX", "logs", "config"]:
            os.makedirs(os.path.join(d, sub), exist_ok=True)
        files = {
            "server.properties": f"#Minecraft server properties\nmotd=Benvenuti su {name}\nserver-port={port}\n"
                                 "max-players=20\ndifficulty=normal\ngamemode=survival\npvp=true\nwhite-list=false\n"
                                 "online-mode=true\nview-distance=10\nsimulation-distance=10\nspawn-protection=16\n",
            "eula.txt": "eula=true\n", "ops.json": json.dumps([{"uuid": "x", "name": "Rosalba_", "level": 4}]),
            "whitelist.json": json.dumps([{"uuid": "x", "name": n} for n in ("Rosalba_", "StarCreeper")]),
            "banned-players.json": json.dumps([{"uuid": "x", "name": "Griefer99"}]),
            "plugins/EssentialsX/config.yml": "# Configurazione di esempio\nnickname-prefix: '~'\nmax-homes: 3\n",
            "config/paper-global.yml": "_version: 29\nchunk-loading-basic:\n  player-max-chunk-load-rate: 100.0\n"
                                       "proxies:\n  bungee-cord:\n    online-mode: true\n  velocity:\n    enabled: false\n"
                                       "    online-mode: true\n    secret: ''\n",
            "config/paper-world-defaults.yml": "_version: 31\nchunks:\n  entity-per-chunk-save-limit:\n    arrow: -1\n"
                                               "    experience_orb: -1\n    snowball: -1\n  prevent-moving-into-unloaded-chunks: false\n"
                                               "collisions:\n  max-entity-collisions: 8\nenvironment:\n  optimize-explosions: false\n"
                                               "misc:\n  redstone-implementation: VANILLA\n  update-pathfinding-on-block-update: true\n"
                                               "tick-rates:\n  grass-spread: 1\n  mob-spawner: 1\n",
            "spigot.yml": "world-settings:\n  default:\n    merge-radius:\n      item: 0.5\n      exp: -1.0\n"
                          "    entity-activation-range:\n      animals: 32\n      monsters: 32\n    tick-inactive-villagers: true\n"
                          "    entity-tracking-range:\n      animals: 96\n      monsters: 96\n      misc: 96\n",
            "world_creativo/level.dat": "x" * 2000,
            "logs/latest.log": "[12:00:01] [Server thread/INFO]: Done!\n", "world/level.dat": "x" * 3000,
            "server.jar": "x" * 50000,
        }
        for f, c in files.items():
            os.makedirs(os.path.dirname(os.path.join(d, f)), exist_ok=True)
            with open(os.path.join(d, f), "w") as fh:
                fh.write(c)
        import world
        os.makedirs(os.path.join(d, "world", "stats"), exist_ok=True)
        cache = []
        for i, n in enumerate(NAMES + ["Griefer99"]):
            u = world.offline_uuid(n)
            cache.append({"name": n, "uuid": u, "expiresOn": "2027-01-01 00:00:00 +0000"})
            r = random.Random(n)
            stats = {"stats": {"minecraft:custom": {"minecraft:play_time": r.randint(20, 400) * 72000,
                                                    "minecraft:deaths": r.randint(0, 60), "minecraft:mob_kills": r.randint(10, 2500),
                                                    "minecraft:walk_one_cm": r.randint(10**6, 9 * 10**7),
                                                    "minecraft:fly_one_cm": r.randint(0, 5 * 10**7)},
                               "minecraft:mined": {"minecraft:stone": r.randint(100, 40000), "minecraft:dirt": r.randint(50, 9000)}}}
            for sub, ext, body in (("stats", ".json", json.dumps(stats).encode()), ("playerdata", ".dat", _player_nbt(r))):
                fp = os.path.join(d, "world", sub, u + ext)
                with open(fp, "wb") as fh:
                    fh.write(body)
                t = time.time() - r.randint(0, 20 * 86400)
                os.utime(fp, (t, t))
        with open(os.path.join(d, "usercache.json"), "w") as fh:
            json.dump(cache, fh)
        import gzip
        for k in range(1, 4):
            day = time.strftime("%Y-%m-%d", time.localtime(time.time() - k * 86400))
            body = "".join(f"[1{h}:0{h % 6}:1{h % 6}] [Server thread/INFO]: " + random.Random(k * 31 + h).choice(
                [f"<{n}> " + m for n in NAMES for m in ("ciao!", "chi viene in miniera?", "ho trovato i diamanti", "gg")]
                + [f"{n} joined the game" for n in NAMES] + [f"{n} left the game" for n in NAMES]
                + ["Can't keep up! Is the server overloaded?"]) + "\n" for h in range(40))
            with gzip.open(os.path.join(d, "logs", f"{day}-1.log.gz"), "wt") as fh:
                fh.write(body)
        tasks = [{"id": "t1", "action": "backup", "command": "", "every": "day", "time": "04:00",
                  "days": list(range(7)), "hours": 6, "warn": True, "enabled": True, "last": 0},
                 {"id": "t2", "action": "restart", "command": "", "every": "day", "time": "05:00",
                  "days": [0, 3], "hours": 6, "warn": True, "enabled": True, "last": 0}] if sid == "survival-demo" else []
        servers.add({"id": sid, "name": name, "dir": d, "type": kind, "version": ver, "port": port, "mem": "4G",
                     "jar": "server.jar", "tasks": tasks, "created": int(time.time()) - 86400 * 20})


def install():
    servers.RUNNER = DemoRunner()
    seed()
    now = int(time.time())
    for s in servers.all_servers():
        x = servers.st(s["id"])
        base = 3 if s["id"] == "survival-demo" else 1
        x["hist"] = [[now - 60 * (600 - i), round(6 + 5 * abs(((i / 37) % 2) - 1), 1),
                      1500 + (i * 13) % 300, max(0, base + int(2 * abs(((i / 90) % 2) - 1) * base) - (i % 17 == 0))]
                     for i in range(600)]
    servers.MACHINE["hist"] = [[now - 60 * (600 - i), round(10 + 6 * abs(((i / 41) % 2) - 1), 1)] for i in range(600)]
    survival = servers.get("survival-demo") if any(s["id"] == "survival-demo" for s in servers.all_servers()) else None
    if survival:
        servers.RUNNER.start(survival)
