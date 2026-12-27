"""Bedrock in un tocco: Geyser + Floodgate da Modrinth, configurati per entrare da telefono, Xbox, Switch e PS."""
import glob
import os
import shutil
import subprocess

import optimize
import servers
import soulcfg
import store
import updates

BASE_PORT = 19132


def bedrock_port(s):
    """19132 per il primo server, poi 19133, 19134… seguendo la porta Java."""
    return BASE_PORT + max(0, min(999, int(s["port"]) - 25565))


def _cfg(s):
    for name in ("Geyser-Spigot", "Geyser-Paper", "Geyser-Fabric", "geyser"):
        for base in ("plugins", "config"):
            p = os.path.join(s["dir"], base, name, "config.yml")
            if os.path.isfile(p):
                return p
    return None


def _jar(s, word):
    d = updates.plugdir(s)
    for p in glob.glob(os.path.join(d, "*.jar")) + glob.glob(os.path.join(s["dir"], ".astral-update", "plugins", "*.jar")):
        if word in os.path.basename(p).lower():
            return os.path.basename(p)
    return None


def status(s):
    if s["type"] == "soulshale":
        _, text = soulcfg.read(s)
        enabled = bool(soulcfg.get(text, "enabled", "bedrock", False))
        port = int(soulcfg.get(text, "port", "bedrock", bedrock_port(s)) or bedrock_port(s))
        return {"supported": True, "native": True, "geyser": None, "floodgate": None,
                "config": bool(text), "current": {"enabled": enabled, "port": port,
                                                    "auth": "Xbox" if soulcfg.get(text, "online-mode", "bedrock", True) else "offline"},
                "port": port, "ready": enabled, "running": updates.running(s)}
    cfg = _cfg(s)
    cur = {}
    if cfg:
        with open(cfg, encoding="utf-8") as f:
            t = f.read()
        cur = {"port": optimize.yaml_get(t, ["bedrock", "port"]), "auth": optimize.yaml_get(t, ["remote", "auth-type"]) or optimize.yaml_get(t, ["java", "auth-type"])}
    port = bedrock_port(s)
    return {"supported": s["type"] in ("paper", "purpur", "fabric"), "native": False, "geyser": _jar(s, "geyser"),
            "floodgate": _jar(s, "floodgate"), "config": bool(cfg), "current": cur, "port": port,
            "ready": bool(cfg) and str(cur.get("port")) == str(port) and cur.get("auth") == "floodgate",
            "running": updates.running(s)}


GEYSER_DL = "https://download.geysermc.org/v2/projects/{p}/versions/latest/builds/latest/downloads/{plat}"


def _floodgate_spigot(job, s):
    """Floodgate per Paper/Purpur: dal sito ufficiale di GeyserMC (non è su Modrinth)."""
    import create
    staged = updates.running(s)
    d = os.path.join(s["dir"], ".astral-update", "plugins") if staged else updates.plugdir(s)
    os.makedirs(d, exist_ok=True)
    dest = os.path.join(d, "floodgate-spigot.jar")
    job.step(60, "Scarico Floodgate da GeyserMC…")
    if store.DEMO:
        open(dest, "wb").close()
    else:
        create.download(GEYSER_DL.format(p="floodgate", plat="spigot"), dest, job, 60, 90)
    create.chown_tree(d, s["user"])


def install(job, sid):
    s = servers.get(sid)
    if s["type"] == "soulshale":
        configure(s, enabled=True)
        open_port(bedrock_port(s), tcp=True)
        job.step(100, "Bedrock nativo attivato: riavvia Soulshale e apri la porta UDP/TCP sul router")
        return
    if s["type"] not in ("paper", "purpur", "fabric"):
        raise ValueError("Bedrock funziona con Paper, Purpur e Fabric")
    todo = [p for p in ("geyser", "floodgate") if not _jar(s, p)]
    if s["type"] == "fabric" and not _jar(s, "fabric-api"):
        todo.append("fabric-api")
    for proj in todo:
        if proj == "floodgate" and s["type"] != "fabric":
            _floodgate_spigot(job, s)       # su Modrinth Floodgate c'è solo per Fabric e NeoForge
        else:
            updates.install(job, sid, proj)     # ognuno porta l'avanzamento da 10 a 100
    open_port(bedrock_port(s))
    job.step(100, "Geyser e Floodgate installati: riavvia il server, poi torna qui e tocca «Configura adesso»"
             if not _cfg(s) else "Installati: tocca «Configura adesso» e riavvia")


def configure(s, enabled=True):
    if s["type"] == "soulshale":
        soulcfg.write(s, {"bedrock": {"enabled": bool(enabled), "port": bedrock_port(s), "online-mode": True}})
        open_port(bedrock_port(s), tcp=True)
        return
    cfg = _cfg(s)
    if not cfg:
        raise ValueError("Il file di Geyser non c'è ancora: accendi il server una volta dopo l'installazione")
    with open(cfg, encoding="utf-8") as f:
        t = f.read()
    for path, val in ((["bedrock", "port"], str(bedrock_port(s))), (["remote", "auth-type"], "floodgate"), (["java", "auth-type"], "floodgate"),
                      (["bedrock", "clone-remote-port"], "false"), (["passthrough-motd"], "true"),
                      (["passthrough-player-counts"], "true")):
        new = optimize.yaml_set(t, path, val)
        if new is not None:
            t = new
    shutil.copy2(cfg, cfg + ".prima-di-astral")
    with open(cfg + ".astral-tmp", "w", encoding="utf-8") as f:
        f.write(t)
    shutil.copymode(cfg, cfg + ".astral-tmp")
    os.replace(cfg + ".astral-tmp", cfg)
    open_port(bedrock_port(s))
    import create
    create.chown_tree(os.path.dirname(cfg), s["user"])


def open_port(port, tcp=False):
    """Apre la porta UDP nel firewall della macchina, se c'è ufw attivo."""
    if store.DEMO or not shutil.which("ufw"):
        return
    try:
        if "Status: active" in subprocess.run(["ufw", "status"], capture_output=True, text=True, timeout=20).stdout:
            subprocess.run(["ufw", "allow", f"{port}/udp"], capture_output=True, timeout=20)
            if tcp:
                subprocess.run(["ufw", "allow", f"{port}/tcp"], capture_output=True, timeout=20)
    except (OSError, subprocess.SubprocessError):
        pass
