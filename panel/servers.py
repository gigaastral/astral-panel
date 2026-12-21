"""Server Minecraft: elenco, servizi systemd, console dal vivo, statistiche."""
import errno
import json
import os
import re
import secrets
import shlex
import shutil
import subprocess
import threading
import time

import mc
import notify
import store
import updates

DEFAULTS = {
    "name": "", "dir": "", "user": "astral", "type": "custom", "version": "", "java": "java",
    "mem": "2G", "min_mem": "1G", "jvm_args": "", "launch": "jar", "jar": "server.jar", "script": "run.sh",
    "port": 25565, "autostart": True, "restart_on_crash": True, "backups_keep": 7, "tasks": [], "created": 0,
    "auto_update": "off", "update_mode": "safe", "auto_plugins": False, "update_restart": True,
    "update_pending": None, "jar_build": "", "discord_webhook": "", "crash_dismissed": 0,
    "discord_events": ["online", "stopped", "crash", "backup", "update"],
    "public": False, "public_address": "", "public_stats": True, "public_map": False,
    "pause_idle": 0, "paused": False, "clone_of": "", "migrated_from": "",
    "quick": [], "welcome": "", "welcome_first": True, "modpack": None,
    "bridge_enabled": False, "bridge_channel": "", "net_backends": [], "net_online": False,
}
UPDATE_MODES = ("off", "build", "version")
MEM_RE = re.compile(r"^\d{1,6}[MG]$")
STATE = {}          # id -> stato in memoria
MACHINE = {"cpu": 0.0, "hist": []}


# ---------- elenco ----------
def all_servers():
    return [dict(DEFAULTS, **s) for s in store.load("servers.json", [])]


def get(sid):
    for s in all_servers():
        if s["id"] == sid:
            return s
    raise KeyError("Server non trovato")


def _save_all(lst):
    store.save("servers.json", lst)


def update(sid, **changes):
    with store.LOCK:
        lst = all_servers()
        for s in lst:
            if s["id"] == sid:
                s.update(changes)
                _save_all(lst)
                return s
    raise KeyError("Server non trovato")


def new_id(name):
    slug = re.sub(r"[^a-z0-9]+", "-", name.lower()).strip("-")[:20] or "server"
    return f"{slug}-{secrets.token_hex(2)}"


def add(rec):
    s = dict(DEFAULTS, **rec)
    s.setdefault("id", new_id(s["name"]))
    s["created"] = s["created"] or int(time.time())
    with store.LOCK:
        lst = all_servers()
        lst.append(s)
        _save_all(lst)
    RUNNER.write(s)
    return s


def remove(sid, delete_files=False):
    s = get(sid)
    import pause
    pause.release(s)
    RUNNER.remove(s)
    with store.LOCK:
        _save_all([x for x in all_servers() if x["id"] != sid])
    if delete_files:
        root = os.path.realpath(store.config()["servers_root"])
        d = os.path.realpath(s["dir"])
        if d.startswith(root + os.sep):
            shutil.rmtree(d, ignore_errors=True)
    shutil.rmtree(meta_dir(s), ignore_errors=True)
    STATE.pop(sid, None)


def used_ports(exclude=None):
    return {int(s["port"]) for s in all_servers() if s["id"] != exclude}


def free_port():
    used, p = used_ports(), 25565
    while p in used:
        p += 1
    return p


def meta_dir(s):
    return store.path("meta", s["id"])


def log_path(s):
    return os.path.join(meta_dir(s), "console.log")


def fifo_path(s):
    return os.path.join(meta_dir(s), "console.in")


def validate(s):
    if not MEM_RE.match(str(s["mem"])) or not MEM_RE.match(str(s["min_mem"])):
        raise ValueError("Memoria non valida: usa per esempio 2G o 1536M")
    for tok in shlex.split(s["jvm_args"] or ""):
        if not tok.startswith("-"):
            raise ValueError("Gli argomenti Java devono iniziare con un trattino, es. -XX:+UseG1GC")
    for key in ("jar", "script"):
        if "/" in s[key] or s[key].startswith(".") or not s[key]:
            raise ValueError("Il file di avvio deve essere un nome nella cartella del server")
    if not (1 <= int(s["port"]) <= 65535):
        raise ValueError("Porta non valida")
    if s["auto_update"] not in UPDATE_MODES or s["update_mode"] not in ("safe", "latest"):
        raise ValueError("Impostazione degli aggiornamenti non valida")
    import notify
    if not notify.valid(s["discord_webhook"]):
        raise ValueError("Questo non sembra un webhook di Discord (https://discord.com/api/webhooks/…)")


def launch_cmd(s):
    if s["launch"] == "script":
        # gli script di Forge/NeoForge chiamano «java»: metto prima nel PATH quella scelta nel pannello
        java_dir = os.path.dirname(s["java"]) if os.path.isabs(s["java"]) else ""
        env = f"env PATH={shlex.quote(java_dir)}:/usr/local/bin:/usr/bin:/bin " if java_dir else ""
        return env + "/bin/bash ./" + shlex.quote(s["script"]) + " nogui"
    if s["type"] == "soulshale":    # programma nativo: niente Java, la memoria la gestisce lui
        return f"./{shlex.quote(s['jar'])} run --dir ."
    args = " ".join(shlex.quote(a) for a in shlex.split(s["jvm_args"] or ""))
    return (f"{shlex.quote(s['java'])} -Xms{s['min_mem']} -Xmx{s['mem']} {args} "
            f"-jar {shlex.quote(s['jar'])}" + ("" if s["type"] == "velocity" else " nogui")).replace("  ", " ")


# ---------- systemd ----------
def _sh(*cmd, check=False):
    r = subprocess.run(cmd, capture_output=True, text=True, timeout=120)
    if check and r.returncode:
        raise RuntimeError((r.stderr or r.stdout).strip()[-300:] or "comando fallito")
    return r


class SystemdRunner:
    @staticmethod
    def unit(s):
        return f"astral-srv-{s['id']}.service"

    def write(self, s):
        validate(s)
        m = meta_dir(s)
        os.makedirs(m, exist_ok=True)
        log, fifo = log_path(s), fifo_path(s)
        with open(os.path.join(m, "run.sh"), "w") as f:
            f.write("#!/bin/bash\n# Creato da Astral Panel: le modifiche verranno sovrascritte.\n"
                    f"cd {shlex.quote(s['dir'])} || exit 1\n"
                    + updates.shell_apply(s) +
                    f"exec 3<>{shlex.quote(fifo)}\n"
                    f"exec {launch_cmd(s)} <&3\n")
        prep = f"test -p {fifo} || mkfifo -m 600 {fifo}; chown {s['user']} {fifo}; : > {log}"
        unit = f"""[Unit]
Description=Astral Panel: {s['name']}
After=network-online.target
Wants=network-online.target

[Service]
User={s['user']}
WorkingDirectory={s['dir']}
ExecStartPre=+/bin/sh -c '{prep}'
ExecStart=/bin/bash {m}/run.sh
StandardInput=null
StandardOutput=append:{log}
StandardError=append:{log}
SuccessExitStatus=0 1 130 143
TimeoutStopSec=120
Restart={'on-failure' if s['restart_on_crash'] else 'no'}
RestartSec=15
CPUAccounting=yes
MemoryAccounting=yes

[Install]
WantedBy=multi-user.target
"""
        with open(f"/etc/systemd/system/{self.unit(s)}", "w") as f:
            f.write(unit)
        _sh("systemctl", "daemon-reload")
        _sh("systemctl", "enable" if s["autostart"] else "disable", self.unit(s))

    def start(self, s):
        _sh("systemctl", "start", "--no-block", self.unit(s), check=True)

    def stop(self, s):
        _sh("systemctl", "stop", self.unit(s), check=True)

    def kill(self, s):
        _sh("systemctl", "kill", "-s", "KILL", self.unit(s))
        _sh("systemctl", "stop", self.unit(s))

    def remove(self, s):
        _sh("systemctl", "disable", "--now", self.unit(s))
        try:
            os.remove(f"/etc/systemd/system/{self.unit(s)}")
        except OSError:
            pass
        _sh("systemctl", "daemon-reload")

    def status(self, s):
        r = _sh("systemctl", "show", self.unit(s), "-p", "ActiveState", "-p", "MainPID", "-p", "MemoryCurrent",
                "-p", "CPUUsageNSec", "-p", "ActiveEnterTimestampMonotonic", "-p", "Result", "-p", "ExecMainStatus")
        d = dict(line.split("=", 1) for line in r.stdout.splitlines() if "=" in line)
        num = lambda k: int(d[k]) if d.get(k, "").isdigit() else 0  # noqa: E731
        since = num("ActiveEnterTimestampMonotonic") / 1e6
        return {"active": d.get("ActiveState", "inactive"), "result": d.get("Result", ""), "status": num("ExecMainStatus"),
                "mem": num("MemoryCurrent"), "cpu_ns": num("CPUUsageNSec"),
                "uptime": int(time.monotonic() - since) if since else 0}

    def send(self, s, line):
        try:
            fd = os.open(fifo_path(s), os.O_WRONLY | os.O_NONBLOCK)
        except OSError as e:
            if e.errno in (errno.ENXIO, errno.ENOENT):
                raise RuntimeError("Il server è spento") from e
            raise
        try:
            os.write(fd, (line + "\n").encode())
        finally:
            os.close(fd)


# ---------- console ----------
ANSI = re.compile(rb"\x1b\[[0-9;?]*[A-Za-z]|\r")


def console_read(s, offset, raw=False):
    p = log_path(s)
    try:
        size = os.path.getsize(p)
    except OSError:
        return {"offset": 0, "text": "", "reset": offset != 0}
    reset = offset < 0 or offset > size
    start = max(0, size - 48_000) if reset else offset
    with open(p, "rb") as f:
        f.seek(start)
        data = f.read(min(size - start, 256_000))
    if reset and start:
        nl = data.find(b"\n")
        data, start = data[nl + 1:], start + nl + 1
    cut = data.rfind(b"\n") + 1
    data = data[:cut]
    text = ANSI.sub(b"", data).decode("utf-8", "replace")
    if not raw:
        import health
        text = "".join(x for x in text.splitlines(True) if not health.hidden(x))
    return {"offset": start + cut, "text": text, "reset": reset}


def console_note(s, text):
    try:
        os.makedirs(meta_dir(s), exist_ok=True)
        with open(log_path(s), "a", encoding="utf-8") as f:
            f.write(text + "\n")
    except OSError:
        pass


def announce_cmd(text, target="@a", color="gold", prefix="📢 "):
    """Un messaggio colorato in chat (tellraw), con & per i colori come nel MOTD."""
    import json as _j
    text = str(text).replace("\n", " ")[:250]
    return f"tellraw {target} " + _j.dumps({"text": prefix + text.replace("&", "§"), "color": color}, ensure_ascii=False)


def welcome(s, name):
    """Messaggio di benvenuto a chi entra (solo la prima volta, se scelto)."""
    msg = (s.get("welcome") or "").strip()
    if not msg or not re.match(r"^[A-Za-z0-9_.]{1,16}$", name):
        return
    p = os.path.join(meta_dir(s), "seen.json")
    try:
        with open(p, encoding="utf-8") as f:
            seen = set(json.load(f))
    except (OSError, ValueError):
        seen = set()
    first = name.lower() not in seen
    if first:
        seen.add(name.lower())
        os.makedirs(meta_dir(s), exist_ok=True)
        with open(p, "w", encoding="utf-8") as f:
            json.dump(sorted(seen), f)
    if s.get("welcome_first", True) and not first:
        return

    def later():
        try:
            RUNNER.send(s, announce_cmd(msg.replace("{nome}", name).replace("{name}", name), name, "aqua", "👋 "))
        except Exception:  # noqa: BLE001
            pass
    threading.Timer(4, later).start()


def history(s):
    try:
        with open(os.path.join(meta_dir(s), "commands.json"), encoding="utf-8") as f:
            return json.load(f)[:30]
    except (OSError, ValueError):
        return []


def remember(s, cmd):
    """Gli ultimi comandi scritti a mano in console (per tutti gli utenti del server)."""
    cmd = cmd.strip().lstrip("/")
    if not cmd:
        return
    h = [cmd] + [c for c in history(s) if c != cmd]
    os.makedirs(meta_dir(s), exist_ok=True)
    p = os.path.join(meta_dir(s), "commands.json")
    with open(p + ".tmp", "w", encoding="utf-8") as f:
        json.dump(h[:30], f)
    os.replace(p + ".tmp", p)


def send(s, cmd, user=None):
    cmd = cmd.strip().lstrip("/")
    if not cmd or "\n" in cmd or len(cmd) > 1000:
        raise ValueError("Comando non valido")
    RUNNER.send(s, cmd)
    console_note(s, f"> {cmd}" + (f"   ({user})" if user else ""))


def capture(s, cmd, wait=1.5, user=None):
    """Invia un comando e ritorna le righe che il server scrive subito dopo."""
    try:
        pos = os.path.getsize(log_path(s))
    except OSError:
        pos = 0
    send(s, cmd, user)
    end, last = time.time() + wait, -1
    while time.time() < end:
        time.sleep(0.25)
        try:
            size = os.path.getsize(log_path(s))
        except OSError:
            break
        if size == last and size > pos:
            break
        last = size
    out = console_read(s, pos)["text"].splitlines()
    out = [x for x in out if not x.startswith("> ")]
    return "\n".join(re.sub(r"^\[[^\]]*\] \[[^\]]*\]: ", "", x) for x in out).strip()


# ---------- stato e statistiche ----------
def st(sid):
    return STATE.setdefault(sid, {"active": "inactive", "ping": None, "cpu": 0.0, "mem": 0, "uptime": 0,
                                  "hist": [], "action": None, "msg": "", "_cpu": None, "_ping_t": 0})


def state_of(s):
    x = st(s["id"])
    act = x["action"]
    if act and time.time() - act[1] < 180:
        if act[0] == "stop" and x["active"] == "active":
            return "stopping"
        if act[0] in ("start", "restart") and not x["ping"]:
            return "starting"
    a = x["active"]
    if s.get("paused") and a not in ("active", "activating"):
        return "paused"
    if a == "active":
        return "online" if x["ping"] else "starting"
    if a == "activating":
        return "starting"
    if a == "deactivating":
        return "stopping"
    if a == "failed":
        return "crashed"
    return "offline"


def summary(s):
    x = st(s["id"])
    return {"id": s["id"], "name": s["name"], "type": s["type"], "version": s["version"], "port": s["port"],
            "state": state_of(s), "ping": x["ping"], "cpu": x["cpu"], "mem": x["mem"], "mem_max": s["mem"],
            "uptime": x["uptime"] if x["active"] == "active" else 0, "msg": x["msg"], "tps": x.get("tps")}


def read_machine():
    info = {"cpu": MACHINE["cpu"], "mem_used": 0, "mem_total": 0, "disk_used": 0, "disk_total": 0,
            "uptime": 0, "load": 0, "cores": os.cpu_count() or 1}
    try:
        m = {}
        with open("/proc/meminfo") as f:
            for line in f:
                k, v = line.split(":")
                m[k] = int(v.split()[0]) * 1024
        info["mem_total"] = m["MemTotal"]
        info["mem_used"] = m["MemTotal"] - m.get("MemAvailable", m["MemFree"])
        with open("/proc/uptime") as f:
            info["uptime"] = int(float(f.read().split()[0]))
        info["load"] = os.getloadavg()[0]
    except (OSError, KeyError, AttributeError):
        pass
    try:
        du = shutil.disk_usage(store.DATA if os.path.isdir(store.DATA) else "/")
        info["disk_used"], info["disk_total"] = du.used, du.total
    except OSError:
        pass
    return info


def _proc_cpu():
    with open("/proc/stat") as f:
        v = [int(x) for x in f.readline().split()[1:]]
    return sum(v), v[3] + (v[4] if len(v) > 4 else 0)


def sample_once(now, prev_machine):
    try:
        cur = _proc_cpu()
        if prev_machine and cur[0] > prev_machine[0]:
            MACHINE["cpu"] = round(100 * (1 - (cur[1] - prev_machine[1]) / (cur[0] - prev_machine[0])), 1)
        prev_machine = cur
    except OSError:
        pass
    cores = os.cpu_count() or 1
    for s in all_servers():
        x = st(s["id"])
        try:
            r = RUNNER.status(s)
        except Exception:  # noqa: BLE001
            continue
        prev_active = x.get("_seen")
        prev_names = set(x["ping"].get("sample") or []) if x["ping"] else None
        x.update(active=r["active"], mem=r["mem"], uptime=r["uptime"], result=r.get("result", ""))
        if r["active"] == "active" and x["_cpu"] and r["cpu_ns"] >= x["_cpu"][0]:
            x["cpu"] = round(100 * (r["cpu_ns"] - x["_cpu"][0]) / 1e9 / max(0.1, now - x["_cpu"][1]) / cores, 1)
        elif r["active"] != "active":
            x["cpu"] = 0.0
        x["_cpu"] = (r["cpu_ns"], now)
        if r["active"] == "active":
            if now - x["_ping_t"] >= 8 or not x["ping"]:
                x["_ping_t"] = now
                x["ping"] = RUNNER.ping(s)
        else:
            x["ping"] = None
        try:
            import pause
            pause.check(s, x, now)
            notify.on_sample(s, x, prev_active, prev_names, r.get("result", ""), r.get("status", 0))
        except Exception:  # noqa: BLE001
            import traceback
            traceback.print_exc()
        x["_seen"] = r["active"]
    return prev_machine


def sampler():
    prev, last_hist = None, 0
    while True:
        now = time.time()
        try:
            prev = sample_once(now, prev)
            import hw
            hw.sample()
            if now - last_hist >= 60:
                last_hist = now
                t = int(now)
                MACHINE["hist"] = (MACHINE["hist"] + [[t, MACHINE["cpu"]]])[-1440:]
                for s in all_servers():
                    x = st(s["id"])
                    pl = x["ping"]["players"] if x["ping"] else 0
                    x["hist"] = (x["hist"] + [[t, x["cpu"], round(x["mem"] / 1048576), pl, x.get("tps"), x.get("mspt")]])[-1440:]
                import health
                health.tick()
                hw.tick()
        except Exception:  # noqa: BLE001
            import traceback
            traceback.print_exc()
        time.sleep(5)


# ---------- accensione ----------
def power(s, action, warn=False, user=None, lang="it"):
    """start, stop, restart, kill. Gira in un thread: avvisa i giocatori e ferma con calma."""
    if s.get("paused"):
        import pause
        pause.release(s)
    x = st(s["id"])
    x["action"], x["msg"] = (action, time.time()), ""
    en = lang == "en"
    names = dict(start="Start", stop="Stop", restart="Restart", kill="Force stop") if en else         dict(start="Avvio", stop="Arresto", restart="Riavvio", kill="Arresto forzato")
    console_note(s, f"[Astral Panel] {names[action]}" + ((" requested by " if en else " richiesto da ") + user if user else ""))

    def job():
        try:
            if action == "kill":
                RUNNER.kill(s)
                return
            if action in ("stop", "restart") and x["active"] == "active":
                players = x["ping"]["players"] if x["ping"] else 0
                if warn and players:
                    if en:
                        word = "restarts" if action == "restart" else "shuts down"
                        steps = ((f"The server {word} in 1 minute", 30), (f"The server {word} in 30 seconds", 25),
                                 (f"The server {word} in 5 seconds", 5))
                    else:
                        word = "si riavvia" if action == "restart" else "si spegne"
                        steps = ((f"Il server {word} tra 1 minuto", 30), (f"Il server {word} tra 30 secondi", 25),
                                 (f"Il server {word} tra 5 secondi", 5))
                    for msg, wait in steps:
                        _try_send(s, "say " + msg)
                        time.sleep(wait)
                _try_send(s, "stop")
                for _ in range(90):
                    time.sleep(1)
                    if RUNNER.status(s)["active"] != "active":
                        break
                RUNNER.stop(s)
            if action in ("start", "restart"):
                RUNNER.start(s)
        except Exception as e:  # noqa: BLE001
            x["msg"] = ("Errore: " + str(e))[:300]
    threading.Thread(target=job, daemon=True).start()


def _try_send(s, cmd):
    try:
        send(s, cmd)
    except Exception:  # noqa: BLE001
        pass


def online_players(s):
    x = st(s["id"])
    names = list((x["ping"] or {}).get("sample", []))
    if x["active"] == "active":
        try:
            out = capture(s, "list", 1.2)
            for line in reversed(out.splitlines()):
                if "online:" in line:
                    tail = line.split("online:", 1)[1]
                    names = [n.strip() for n in tail.split(",") if n.strip()]
                    break
        except Exception:  # noqa: BLE001
            pass
    return names


RUNNER = SystemdRunner()
RUNNER.ping = lambda s: mc.ping("127.0.0.1", int(s["port"]))
