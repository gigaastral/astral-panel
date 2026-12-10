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
            "config/paper-global.yml": "_version: 29\nchunk-loading-basic:\n  player-max-chunk-load-rate: 100.0\n",
            "logs/latest.log": "[12:00:01] [Server thread/INFO]: Done!\n", "world/level.dat": "x" * 3000,
            "server.jar": "x" * 50000,
        }
        for f, c in files.items():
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
            for sub, ext, body in (("stats", ".json", json.dumps(stats)), ("playerdata", ".dat", "x")):
                fp = os.path.join(d, "world", sub, u + ext)
                with open(fp, "w") as fh:
                    fh.write(body)
                t = time.time() - r.randint(0, 20 * 86400)
                os.utime(fp, (t, t))
        with open(os.path.join(d, "usercache.json"), "w") as fh:
            json.dump(cache, fh)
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
