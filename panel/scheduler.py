"""Attività pianificate: ogni giorno a un'ora, oppure ogni N ore."""
import re
import secrets
import time

import auth
import backups
import jobs
import servers
import store

ACTIONS = {"restart": "Riavvia", "backup": "Backup", "command": "Comando", "announce": "Annuncio in chat", "start": "Accendi", "stop": "Spegni"}
TIME_RE = re.compile(r"^([01]\d|2[0-3]):[0-5]\d$")


def clean(task):
    t = {"id": task.get("id") or secrets.token_hex(4), "action": task.get("action"),
         "command": str(task.get("command", ""))[:300].strip().lstrip("/"),
         "every": task.get("every", "day"), "time": task.get("time", "04:00"),
         "days": sorted({int(d) for d in task.get("days", list(range(7))) if 0 <= int(d) <= 6}),
         "hours": max(1, min(168, int(task.get("hours") or 6))), "warn": bool(task.get("warn", True)),
         "enabled": bool(task.get("enabled", True)), "last": int(task.get("last", 0)),
         "lang": "en" if task.get("lang") == "en" else "it"}
    if t["action"] not in ACTIONS:
        raise ValueError("Azione sconosciuta")
    if t["action"] in ("command", "announce") and not t["command"]:
        raise ValueError("Scrivi il comando da eseguire" if t["action"] == "command" else "Scrivi il messaggio da mandare")
    if t["every"] not in ("day", "hours"):
        raise ValueError("Frequenza non valida")
    if t["every"] == "day" and (not TIME_RE.match(t["time"]) or not t["days"]):
        raise ValueError("Scegli un orario (HH:MM) e almeno un giorno")
    return t


def due(t, now):
    if not t["enabled"]:
        return False
    if t["every"] == "hours":
        return now - t["last"] >= t["hours"] * 3600 - 30
    lt = time.localtime(now)
    if lt.tm_wday not in t["days"] or time.strftime("%H:%M", lt) != t["time"]:
        return False
    return now - t["last"] > 120


def run(s, t):
    sid, who = s["id"], "pianificazione"
    if s.get("paused") and t["action"] in ("restart", "stop", "command", "announce"):
        return                              # in pausa: non serve svegliarlo per un riavvio
    auth.audit(who, sid, "task:" + t["action"], t.get("command", ""))
    if t["action"] == "backup":
        if not jobs.busy(sid, {"backup", "restore"}):
            jobs.start("backup", sid, who, lambda j: backups.create(j, sid, "auto"), "Backup automatico")
    elif t["action"] == "announce":
        try:
            servers.send(s, servers.announce_cmd(t["command"]), who)
        except Exception:  # noqa: BLE001
            pass
    elif t["action"] == "command":
        try:
            servers.send(s, t["command"], who)
        except Exception:  # noqa: BLE001
            pass
    elif t["action"] == "start":
        if servers.st(sid)["active"] != "active":
            servers.power(s, "start", user=who, lang=t.get("lang", "it"))
    else:
        if servers.st(sid)["active"] == "active":
            servers.power(s, t["action"], warn=t["warn"], user=who, lang=t.get("lang", "it"))


def loop():
    while True:
        now = int(time.time())
        for s in servers.all_servers():
            changed = False
            for t in s["tasks"]:
                try:
                    if due(t, now):
                        t["last"] = now
                        changed = True
                        run(s, t)
                except Exception:  # noqa: BLE001
                    pass
            if changed:
                with store.LOCK:
                    cur = servers.get(s["id"])
                    lasts = {t["id"]: t["last"] for t in s["tasks"]}
                    for t in cur["tasks"]:
                        t["last"] = lasts.get(t["id"], t["last"])
                    servers.update(s["id"], tasks=cur["tasks"])
        time.sleep(20 - time.time() % 20)
