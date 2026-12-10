"""Pausa quando il server è vuoto: si spegne dopo X minuti senza giocatori e al suo posto risponde un "portinaio"
sulla stessa porta. Nella lista server compare «In pausa»; quando qualcuno prova a entrare, il server si riaccende."""
import base64
import json
import os
import socket
import struct
import threading
import time

import extras
import jobs
import notify
import servers

LISTENERS = {}       # id -> socket in ascolto


# ---------- protocollo di Minecraft (solo quello che serve) ----------
def _varint(n):
    out = b""
    n &= 0xFFFFFFFF
    while True:
        b = n & 0x7F
        n >>= 7
        out += bytes([b | (0x80 if n else 0)])
        if not n:
            return out


def _read_varint(sock):
    n = 0
    for i in range(5):
        c = sock.recv(1)
        if not c:
            raise ConnectionError
        n |= (c[0] & 0x7F) << (7 * i)
        if not c[0] & 0x80:
            return n
    raise ValueError("varint troppo lungo")


def _take_varint(buf, i):
    n = 0
    for k in range(5):
        c = buf[i]
        i += 1
        n |= (c & 0x7F) << (7 * k)
        if not c & 0x80:
            return n, i
    raise ValueError


def _packet(sock):
    n = _read_varint(sock)
    if n <= 0 or n > 4096:
        raise ValueError
    buf = b""
    while len(buf) < n:
        c = sock.recv(n - len(buf))
        if not c:
            raise ConnectionError
        buf += c
    pid, i = _take_varint(buf, 0)
    return pid, buf, i


def _send(sock, pid, data):
    body = _varint(pid) + data
    sock.sendall(_varint(len(body)) + body)


def _string(s):
    b = s.encode()
    return _varint(len(b)) + b


def _status(s, protocol):
    p = {"version": {"name": "In pausa · " + (s["version"] or ""), "protocol": protocol},
         "players": {"max": 20, "online": 0},
         "description": {"text": "", "extra": [{"text": "💤 In pausa", "color": "gold", "bold": True},
                                              {"text": " · entra per svegliarlo", "color": "gray"}]}}
    if extras.has_icon(s):
        with open(extras.icon_path(s), "rb") as f:
            p["favicon"] = "data:image/png;base64," + base64.b64encode(f.read()).decode()
    return json.dumps(p)


def _handle(conn, sid):
    conn.settimeout(6)
    try:
        pid, buf, i = _packet(conn)
        if pid != 0:
            return
        protocol, i = _take_varint(buf, i)
        ln, i = _take_varint(buf, i)
        i += ln + 2
        state, i = _take_varint(buf, i)
        s = servers.get(sid)
        if state == 1:
            _packet(conn)                                   # richiesta di stato
            _send(conn, 0, _string(_status(s, protocol)))
            pid, buf, i = _packet(conn)                     # ping
            if pid == 1:
                _send(conn, 1, buf[i:i + 8])
        elif state in (2, 3):
            name = ""
            try:
                pid, buf, i = _packet(conn)
                ln, i = _take_varint(buf, i)
                name = buf[i:i + ln].decode(errors="replace")[:16]
            except Exception:  # noqa: BLE001
                pass
            msg = {"text": "", "extra": [{"text": "⏰ Il server si sta svegliando!\n\n", "color": "gold", "bold": True},
                                         {"text": "Riprova tra un minuto.", "color": "white"}]}
            _send(conn, 0, _string(json.dumps(msg)))
            wake(s, name)
    except Exception:  # noqa: BLE001 - un client strano non deve fermare il portinaio
        pass
    finally:
        try:
            conn.close()
        except OSError:
            pass


def _serve(sock, sid):
    while LISTENERS.get(sid) is sock:
        try:
            conn, _ = sock.accept()
        except OSError:
            break
        threading.Thread(target=_handle, args=(conn, sid), daemon=True).start()


def listen(s):
    if s["id"] in LISTENERS:
        return
    sock = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
    sock.setsockopt(socket.SOL_SOCKET, socket.SO_REUSEADDR, 1)
    for _ in range(30):                     # la porta si libera qualche secondo dopo lo spegnimento
        try:
            sock.bind(("0.0.0.0", int(s["port"])))
            break
        except OSError:
            time.sleep(2)
    else:
        sock.close()
        servers.console_note(s, "[Astral Panel] Pausa: non riesco a usare la porta, il server resta spento")
        return
    sock.listen(16)
    LISTENERS[s["id"]] = sock
    threading.Thread(target=_serve, args=(sock, s["id"]), daemon=True).start()


def release(s):
    """Chiude il portinaio e toglie la pausa (prima di accendere, spegnere o eliminare il server)."""
    sock = LISTENERS.pop(s["id"], None)
    if sock:
        try:
            sock.close()
        except OSError:
            pass
    if s.get("paused"):
        servers.update(s["id"], paused=False)
        s["paused"] = False


def wake(s, who=""):
    if not s.get("paused"):
        return
    release(s)
    notify.event(s, "pause", "⏰ Si sveglia" + (f": sta entrando **{who}**" if who else ""))
    servers.console_note(s, "[Astral Panel] Pausa finita" + (f": sta entrando {who}" if who else ""))
    servers.power(s, "start", user="pausa")


def go_to_sleep(s, minutes):
    servers.update(s["id"], paused=True)
    s["paused"] = True
    notify.event(s, "pause", f"💤 In pausa: nessuno online da {minutes} minut{"o" if minutes == 1 else "i"}. Si risveglia quando qualcuno entra.")
    servers.console_note(s, f"[Astral Panel] Nessuno online da {minutes} minut{"o" if minutes == 1 else "i"}: metto il server in pausa")
    x = servers.st(s["id"])
    x["action"], x["msg"] = ("stop", time.time()), ""

    def run():
        try:
            servers.send(s, "stop")
        except Exception:  # noqa: BLE001
            pass
        for _ in range(120):
            time.sleep(1)
            if servers.RUNNER.status(s)["active"] != "active":
                break
        else:
            servers.RUNNER.stop(s)
        cur = servers.get(s["id"])
        if cur.get("paused"):
            listen(cur)
    threading.Thread(target=run, daemon=True).start()


def check(s, x, now):
    """Chiamata ogni 5 secondi dal campionatore."""
    mins = int(s.get("pause_idle") or 0)
    on = x["active"] == "active" and x["ping"]
    if not mins or not on or s.get("paused") or x["ping"].get("players", 0) > 0:
        x["empty_since"] = now if on else None
        return
    if x.get("empty_since") is None:
        x["empty_since"] = now
    if now - x["empty_since"] >= mins * 60 and not jobs.busy(s["id"]):
        x["empty_since"] = None
        go_to_sleep(s, mins)


def boot():
    """All'avvio del pannello: rimette il portinaio ai server rimasti in pausa."""
    for s in servers.all_servers():
        if not s.get("paused"):
            continue
        try:
            active = servers.RUNNER.status(s)["active"]
        except Exception:  # noqa: BLE001
            active = "inactive"
        if active in ("active", "activating"):
            servers.update(s["id"], paused=False)
        else:
            listen(s)
