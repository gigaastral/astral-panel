"""Notifiche su Discord (webhook): server acceso/spento, crash, giocatori, backup, aggiornamenti."""
import json
import re
import threading
import time
import urllib.request

import events
import selfupdate
import store

WEBHOOK_RE = re.compile(r"^https://(?:(?:ptb|canary)\.)?discord(?:app)?\.com/api/webhooks/\d+/[\w-]+$")
EVENTS = {"online": "Server acceso", "stopped": "Server spento", "crash": "Crash", "join": "Giocatori che entrano ed escono",
          "backup": "Backup", "update": "Aggiornamenti", "health": "Salute (lag, RAM, disco)", "pause": "Pausa e risveglio",
          "poll": "Risultati delle votazioni"}
DEFAULT_EVENTS = ["online", "stopped", "crash", "backup", "update"]
COLORS = {"online": 0x3BA55C, "stopped": 0x99AAB5, "crash": 0xED4245, "join": 0x5865F2, "leave": 0x5865F2,
          "backup": 0xFAA61A, "update": 0xEB459E, "test": 0xFF3029, "health": 0xF0B232, "pause": 0x7289DA, "poll": 0xF1C40F}
_LAST = {}


def valid(url):
    return not url or bool(WEBHOOK_RE.match(url))


def post(url, title, text, color):
    body = {"username": store.config()["title"][:80],
            "embeds": [{"title": title[:250], "description": text[:3900], "color": color,
                        "timestamp": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime())}]}
    req = urllib.request.Request(url, data=json.dumps(body).encode(), method="POST",
                                 headers={"Content-Type": "application/json", "User-Agent": store.USER_AGENT})
    with urllib.request.urlopen(req, timeout=15) as r:
        return r.status


def event(s, kind, text, feed=True):
    """Registra l'evento (per le notifiche sul telefono) e lo manda su Discord se il server ha un webhook."""
    key = (s["id"], kind, text)
    if time.time() - _LAST.get(key, 0) < 30:   # niente doppioni ravvicinati
        return
    _LAST[key] = time.time()
    if feed:
        events.add(s["id"], kind, text, s["name"])
    url = s.get("discord_webhook") or ""
    group = "join" if kind in ("join", "leave") else kind
    if not url or store.DEMO or group not in (s.get("discord_events") or []):
        return

    def go():
        try:
            post(url, s["name"], text, COLORS.get(kind, 0x99AAB5))
        except Exception as e:  # noqa: BLE001 - una notifica persa non deve fermare nulla
            print(f"Discord ({s['id']}): {e}", flush=True)
    threading.Thread(target=go, daemon=True).start()


def test(s, url):
    if not WEBHOOK_RE.match(url or ""):
        raise ValueError("Questo non sembra un webhook di Discord (https://discord.com/api/webhooks/…)")
    post(url, s["name"], "Prova riuscita: le notifiche di Astral Panel arrivano qui.", COLORS["test"])


# ---------- eventi dal campionatore ----------
def on_sample(s, x, prev_active, prev_names, result, status):
    """Chiamata ogni 5 secondi con lo stato precedente e quello nuovo."""
    import crash
    a = x["active"]
    recent = x["action"] and time.time() - x["action"][1] < 180
    if prev_active is None:                 # primo giro dopo l'avvio del pannello: niente notifiche
        x["_online_sent"] = a == "active"
        return
    if a == "active" and x["ping"] and not x.get("_online_sent"):
        x["_online_sent"] = True
        selfupdate.console_notice(s)
        event(s, "online", f"🟢 Acceso: {x['ping'].get('version', '')}".strip())
    if prev_active == "active" and a != "active":
        x["_online_sent"] = False
        if s.get("paused"):
            pass                            # la pausa ha già il suo messaggio
        elif status == 75:
            event(s, "update", "🔄 Riavvio per aggiornare i plugin")
        elif recent or result == "success":
            event(s, "stopped", "⚫ Spento")
        else:
            d = crash.analyze(s, result)
            why = "\n".join(f"• {c['title']}" for c in d["causes"][:3]) or "Causa non chiara: guarda la console."
            event(s, "crash", f"🔴 Si è fermato all'improvviso" + (" (si riaccende da solo)" if s["restart_on_crash"] else "")
                  + "\n\n" + why)
    if x["ping"] is not None and prev_names is not None:
        now = set(x["ping"].get("sample") or [])
        selfupdate.tell_ops(s, x, sorted(now - prev_names))
        for n in sorted(now - prev_names):
            event(s, "join", f"➡️ **{n}** è entrato")
            __import__("servers").welcome(s, n)
        for n in sorted(prev_names - now):
            event(s, "leave", f"⬅️ **{n}** è uscito")


def on_job_done(j):
    if not j.get("server") or j["kind"] not in ("backup", "restore", "update"):
        return
    import servers
    try:
        s = servers.get(j["server"])
    except KeyError:
        return
    if j["kind"] == "update":
        if j["status"] == "error":
            event(s, "update", "⚠️ Aggiornamento non riuscito: " + j["msg"])
        return
    ok = j["status"] == "done"
    event(s, "backup", ("✅ " if ok else "⚠️ ") + (j["msg"] if ok else f"{j['label']} non riuscito: {j['msg']}"))
