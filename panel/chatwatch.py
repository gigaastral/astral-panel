"""Osserva la chat di ogni server acceso: ponte con un canale Discord (nei due sensi) e votazioni in gioco."""
import json
import os
import re
import secrets
import threading
import time
import urllib.error
import urllib.request

import servers
import store
import world

API = "https://discord.com/api/v10"
VOTE_RE = re.compile(r"^!\s*(?:vota|vote)\s*(\d{1,2})\s*$", re.I)
CHAN_RE = re.compile(r"^\d{15,22}$")
_POS = {}           # id server -> posizione nella console
_DISC = {}          # id server -> ultimo messaggio Discord letto
_NEXT_POLL = {}
_LOCK = threading.Lock()


# ---------- Discord ----------
def _discord(token, method, path, body=None):
    req = urllib.request.Request(API + path, method=method, data=json.dumps(body).encode() if body is not None else None,
                                 headers={"Authorization": "Bot " + token, "Content-Type": "application/json",
                                          "User-Agent": "DiscordBot (https://github.com/gigaastral/astral-panel, "
                                                        + store.VERSION + ")"})
    try:
        with urllib.request.urlopen(req, timeout=15) as r:
            raw = r.read()
            return json.loads(raw) if raw else None
    except urllib.error.HTTPError as e:
        msg = {401: "Token del bot non valido", 403: "Il bot non può leggere o scrivere in quel canale (permessi)",
               404: "Canale non trovato: controlla l'ID"}.get(e.code, f"Discord ha risposto {e.code}")
        raise RuntimeError(msg) from None


def _secret(s):
    return store.load("bridge.json", {}).get(s["id"], {})


def save_secret(s, token):
    d = store.load("bridge.json", {})
    if token:
        d[s["id"]] = {"token": token.strip()}
    else:
        d.pop(s["id"], None)
    store.save("bridge.json", d)


def bridge_info(s):
    return {"enabled": bool(s.get("bridge_enabled")), "channel": s.get("bridge_channel", ""),
            "token": bool(_secret(s).get("token"))}


def bridge_test(s, token=None, channel=None):
    token = (token or _secret(s).get("token") or "").strip()
    channel = (channel or s.get("bridge_channel") or "").strip()
    if not token:
        raise ValueError("Incolla il token del bot")
    if not CHAN_RE.match(channel):
        raise ValueError("L'ID del canale è un numero lungo (Discord › tasto destro sul canale › Copia ID)")
    me = _discord(token, "GET", "/users/@me")
    _discord(token, "GET", f"/channels/{channel}/messages?limit=1")
    _discord(token, "POST", f"/channels/{channel}/messages",
             {"content": f"🔗 Ponte con **{s['name']}** attivo: quello che scrivete qui compare in Minecraft.",
              "allowed_mentions": {"parse": []}})
    return me.get("username", "bot")


def _clean(t):
    return re.sub(r"([*_~`|>\\])", r"\\\1", t)


def _to_discord(s, msgs):
    sec = _secret(s)
    if not (s.get("bridge_enabled") and sec.get("token") and CHAN_RE.match(s.get("bridge_channel", ""))):
        return
    lines = []
    for m in msgs:
        k, n, t = m["kind"], _clean(m["name"]), _clean(m["text"])
        if k == "chat" and not VOTE_RE.match(m["text"]):
            lines.append(f"**{n}**: {t}")
        elif k == "panel":
            lines.append(f"**{n}** (pannello): {t}")
        elif k == "server":
            lines.append(f"📢 {t}")
        elif k == "joined":
            lines.append(f"➡️ {n} è entrato")
        elif k == "left":
            lines.append(f"⬅️ {n} è uscito")
    if not lines or store.DEMO:
        return
    try:
        _discord(sec["token"], "POST", f"/channels/{s['bridge_channel']}/messages",
                 {"content": "\n".join(lines)[:1900], "allowed_mentions": {"parse": []}})
    except Exception as e:  # noqa: BLE001
        print(f"Ponte Discord ({s['id']}): {e}", flush=True)


def _from_discord(s):
    sec = _secret(s)
    if not (s.get("bridge_enabled") and sec.get("token") and CHAN_RE.match(s.get("bridge_channel", ""))) or store.DEMO:
        return
    now = time.time()
    if now < _NEXT_POLL.get(s["id"], 0):
        return
    _NEXT_POLL[s["id"]] = now + 3
    ch, last = s["bridge_channel"], _DISC.get(s["id"])
    try:
        if last is None:
            got = _discord(sec["token"], "GET", f"/channels/{ch}/messages?limit=1") or []
            _DISC[s["id"]] = got[0]["id"] if got else "0"
            return
        got = _discord(sec["token"], "GET", f"/channels/{ch}/messages?after={last}&limit=20") or []
    except Exception as e:  # noqa: BLE001
        _NEXT_POLL[s["id"]] = now + 60
        print(f"Ponte Discord ({s['id']}): {e}", flush=True)
        return
    for m in sorted(got, key=lambda x: int(x["id"])):
        _DISC[s["id"]] = m["id"]
        a = m.get("author") or {}
        if a.get("bot"):
            continue
        name = (m.get("member") or {}).get("nick") or a.get("global_name") or a.get("username") or "?"
        text = (m.get("content") or "").replace("\n", " ").strip() or ("[immagine]" if m.get("attachments") else "")
        if not text:
            continue
        say(s, name[:32], text[:240])


def say(s, name, text):
    comp = [{"text": "[Discord] ", "color": "#5865F2"}, {"text": name + ": ", "color": "#aab4ff"}, {"text": text, "color": "white"}]
    servers.RUNNER.send(s, "tellraw @a " + json.dumps(comp, ensure_ascii=False))
    servers.console_note(s, f"[{time.strftime('%H:%M:%S')}] [Discord/CHAT]: <{name}> {text}")


# ---------- votazioni ----------
def _ppath(s):
    return os.path.join(servers.meta_dir(s), "polls.json")


def polls(s):
    try:
        with open(_ppath(s), encoding="utf-8") as f:
            return json.load(f)
    except (OSError, ValueError):
        return []


def _save_polls(s, lst):
    os.makedirs(servers.meta_dir(s), exist_ok=True)
    with open(_ppath(s) + ".tmp", "w", encoding="utf-8") as f:
        json.dump(lst[-30:], f)
    os.replace(_ppath(s) + ".tmp", _ppath(s))


def results(p):
    counts = [0] * len(p["options"])
    for v in p["votes"].values():
        if 0 <= v["o"] < len(counts):
            counts[v["o"]] += 1
    return counts


def create_poll(s, question, options, minutes, user):
    q = str(question).replace("\n", " ").strip()[:120]
    opts = [str(o).replace("\n", " ").strip()[:40] for o in options if str(o).strip()][:6]
    if not q or len(opts) < 2:
        raise ValueError("Serve una domanda e almeno 2 risposte")
    if servers.st(s["id"])["active"] != "active":
        raise ValueError("Il server è spento: le votazioni si fanno in gioco")
    minutes = max(1, min(1440, int(minutes or 5)))
    with _LOCK:
        lst = polls(s)
        if any(p["open"] for p in lst):
            raise ValueError("C'è già una votazione aperta: chiudila prima")
        p = {"id": secrets.token_hex(4), "q": q, "options": opts, "votes": {}, "t": int(time.time()),
             "ends": int(time.time()) + minutes * 60, "by": user, "open": True}
        lst.append(p)
        _save_polls(s, lst)
    announce(s, p)
    return p


def announce(s, p, reminder=False):
    left = max(0, p["ends"] - int(time.time())) // 60
    head = [{"text": "🗳 " + ("Votazione ancora aperta: " if reminder else "Votazione: "), "color": "gold", "bold": True},
            {"text": p["q"], "color": "yellow"}]
    servers.RUNNER.send(s, "tellraw @a " + json.dumps(head, ensure_ascii=False))
    for i, o in enumerate(p["options"], 1):
        line = [{"text": f"  [{i}] ", "color": "aqua", "bold": True,
                 "clickEvent": {"action": "suggest_command", "value": f"!vota {i}"},
                 "hoverEvent": {"action": "show_text", "contents": f"Tocca e premi Invio per votare «{o}»"}},
                {"text": o, "color": "white"}]
        servers.RUNNER.send(s, "tellraw @a " + json.dumps(line, ensure_ascii=False))
    tail = {"text": f"Scrivi in chat !vota 1, !vota 2… (chiude tra {left} min)", "color": "gray", "italic": True}
    servers.RUNNER.send(s, "tellraw @a " + json.dumps(tail, ensure_ascii=False))


def close_poll(s, pid=None, quiet=False):
    with _LOCK:
        lst = polls(s)
        p = next((x for x in lst if x["open"] and (pid is None or x["id"] == pid)), None)
        if not p:
            raise ValueError("Nessuna votazione aperta")
        p["open"], p["ends"] = False, min(p["ends"], int(time.time()))
        _save_polls(s, lst)
    c = results(p)
    best = max(c) if c else 0
    win = [p["options"][i] for i, n in enumerate(c) if n == best and best]
    text = (f"Ha vinto «{win[0]}» con {best} vot{'o' if best == 1 else 'i'}" if len(win) == 1
            else "Pareggio tra " + ", ".join(f"«{w}»" for w in win) if win else "Nessuno ha votato")
    if not quiet:
        try:
            servers.RUNNER.send(s, "tellraw @a " + json.dumps(
                [{"text": "🗳 Risultato: ", "color": "gold", "bold": True}, {"text": p["q"] + " — ", "color": "yellow"},
                 {"text": text, "color": "white"}], ensure_ascii=False))
        except Exception:  # noqa: BLE001
            pass
    import notify
    notify.event(s, "poll", f"🗳 {p['q']}\n{text}")
    return p


def _votes(s, msgs):
    for m in msgs:
        if m["kind"] != "chat":
            continue
        v = VOTE_RE.match(m["text"])
        if not v:
            continue
        with _LOCK:
            lst = polls(s)
            p = next((x for x in lst if x["open"]), None)
            if not p:
                continue
            i = int(v.group(1)) - 1
            if not 0 <= i < len(p["options"]):
                continue
            p["votes"][m["name"].lower()] = {"name": m["name"], "o": i, "t": int(time.time())}
            _save_polls(s, lst)
        try:
            servers.RUNNER.send(s, "tellraw " + m["name"] + " " + json.dumps(
                {"text": f"✔ Hai votato «{p['options'][i]}» (puoi cambiare idea fino alla chiusura)", "color": "green"},
                ensure_ascii=False))
        except Exception:  # noqa: BLE001
            pass


def _tick_polls(s):
    p = next((x for x in polls(s) if x["open"]), None)
    if not p:
        return
    now = int(time.time())
    if now >= p["ends"]:
        close_poll(s, p["id"])
    elif p["ends"] - p["t"] >= 600 and p["ends"] - now <= 120 and not p.get("reminded"):
        with _LOCK:
            lst = polls(s)
            for x in lst:
                if x["id"] == p["id"]:
                    x["reminded"] = True
            _save_polls(s, lst)
        announce(s, p, True)


# ---------- giro ----------
def step():
    for s in servers.all_servers():
        sid = s["id"]
        if servers.st(sid)["active"] != "active":
            _POS.pop(sid, None)
            continue
        try:
            if sid not in _POS:
                _POS[sid] = servers.console_read(s, -1)["offset"]
            else:
                r = servers.console_read(s, _POS[sid])
                _POS[sid] = r["offset"]
                msgs = [] if r["reset"] else world.parse_chat(r["text"])
                if msgs:
                    _votes(s, msgs)
                    _to_discord(s, [m for m in msgs if m["kind"] != "discord"])
            _from_discord(s)
            _tick_polls(s)
        except Exception:  # noqa: BLE001
            import traceback
            traceback.print_exc()


def loop():
    while True:
        step()
        time.sleep(2)
