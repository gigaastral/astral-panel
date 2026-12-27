"""Salute del server: TPS e MSPT (Paper e simili), RAM, swap e disco, con avvisi."""
import re
import threading
import time

import events
import notify
import servers
import store

TPS_TYPES = {"paper", "purpur", "folia", "spigot", "pufferfish", "leaf", "soulshale"}
TPS_RE = re.compile(r"TPS from last (?:1m, 5m, 15m|5s, 1m, 5m): \*?([\d.]+)")
SOUL_MSPT_RE = re.compile(r"([\d.]+)/([\d.]+)/([\d.]+), ([\d.]+)/([\d.]+)/([\d.]+), ([\d.]+)/([\d.]+)/([\d.]+)")
MSPT_RE = re.compile(r"◴ ([\d.]+)/([\d.]+)/([\d.]+), ([\d.]+)/([\d.]+)/([\d.]+), ([\d.]+)/([\d.]+)/([\d.]+)")
HIDE_RE = re.compile(r"TPS from last 1m|Server tick times \(avg/min/max\)|: ◴ ")
PROBES = []          # orari "HH:MM:SS" delle domande del pannello: quelle risposte non si vedono in console
_LAST = {}           # avviso -> quando è stato mandato
_PREV = {"swap": None}
COOLDOWN = 1800


def hidden(line):
    """Le risposte a tps/mspt chieste dal pannello non sporcano la console."""
    if not (HIDE_RE.search(line) or "TPS from last 5s" in line
            or ("System chat:" in line and SOUL_MSPT_RE.search(line))):
        return False
    m = re.match(r"^\[(\d\d:\d\d:\d\d)", line)
    return bool(m) and m.group(1) in PROBES


def _probe_times():
    now = time.time()
    return [time.strftime("%H:%M:%S", time.localtime(now + d)) for d in range(0, 4)]


def probe(s):
    """Chiede TPS e MSPT al server senza scriverlo in console."""
    x = servers.st(s["id"])
    if s["type"] not in TPS_TYPES or x["active"] != "active" or not x["ping"]:
        x["tps"] = x["mspt"] = None
        return
    try:
        pos = __import__("os").path.getsize(servers.log_path(s))
    except OSError:
        return
    PROBES[:] = (PROBES + _probe_times())[-40:]
    try:
        prefix = "soulshale:" if s["type"] == "soulshale" else ""
        servers.RUNNER.send(s, prefix + "tps")
        servers.RUNNER.send(s, prefix + "mspt")
    except Exception:  # noqa: BLE001
        return
    time.sleep(2)
    text = servers.console_read(s, pos, raw=True)["text"]
    m = TPS_RE.search(text)
    x["tps"] = min(20.0, float(m.group(1))) if m else None
    m = (SOUL_MSPT_RE if s["type"] == "soulshale" else MSPT_RE).search(text)
    avg_group, max_group = ((4, 6) if s["type"] == "soulshale" else (7, 9))
    x["mspt"] = float(m.group(avg_group)) if m else None
    x["mspt_max"] = float(m.group(max_group)) if m else None
    x["lag_n"] = x.get("lag_n", 0) + 1 if x["tps"] is not None and x["tps"] < 15 else 0
    if x["lag_n"] == 3:
        alert(s, "lag", f"🐢 Il server lagga: {x['tps']:.1f} TPS" + (f", {x['mspt']:.0f} ms per tick" if x["mspt"] else "")
              + ". Guarda la pagina «Salute» nel pannello.")


def alert(s, key, text):
    k = (s["id"] if s else "", key)
    if time.time() - _LAST.get(k, 0) < COOLDOWN:
        return
    _LAST[k] = time.time()
    if s:
        notify.event(s, "health", text)
    else:
        events.add("", "health", text, "Macchina")
        for srv in servers.all_servers():
            notify.event(srv, "health", text, feed=False)


def machine_check():
    m = {}
    try:
        with open("/proc/meminfo") as f:
            for line in f:
                k, v = line.split(":")
                m[k] = int(v.split()[0]) * 1024
    except (OSError, ValueError):
        return
    info = servers.read_machine()
    if m.get("MemTotal") and m.get("MemAvailable", m["MemTotal"]) / m["MemTotal"] < 0.06:
        alert(None, "ram", f"🧠 RAM quasi finita: liberi {m['MemAvailable'] // 1048576} MB. "
                           "Abbassa la memoria di un server o spegni qualcosa.")
    swap = m.get("SwapTotal", 0) - m.get("SwapFree", 0)
    prev = _PREV["swap"]
    if prev is not None and swap > 300 * 1048576 and swap - prev > 50 * 1048576:
        alert(None, "swap", f"💾 Linux sta usando la swap ({swap // 1048576} MB): il server può bloccarsi per qualche "
                            "secondo. Riduci la memoria massima del server.")
    _PREV["swap"] = swap
    servers.MACHINE["swap"] = swap
    if info["disk_total"] and info["disk_used"] / info["disk_total"] > 0.92:
        alert(None, "disk", f"📦 Disco quasi pieno: {100 * info['disk_used'] // info['disk_total']}% usato. "
                            "Cancella backup vecchi.")


def machine_summary():
    """Per il controllo dopo un riavvio: RAM e swap in una riga."""
    if store.DEMO:
        return {"ok": True, "detail": "2,1 GB liberi su 7,2 GB, swap non usata"}
    m = {}
    try:
        with open("/proc/meminfo") as f:
            for line in f:
                k, v = line.split(":")
                m[k] = int(v.split()[0]) * 1024
    except (OSError, ValueError):
        return None
    free, tot = m.get("MemAvailable", 0), m.get("MemTotal", 1)
    swap = m.get("SwapTotal", 0) - m.get("SwapFree", 0)
    ok = free / tot > 0.08 and swap < 300 * 1048576
    return {"ok": ok, "detail": f"{free / 1024 ** 3:.1f} GB liberi su {tot / 1024 ** 3:.1f} GB"
                                + (f", swap usata {swap // 1048576} MB" if swap > 50 * 1048576 else ", swap non usata"),
            "fix": "" if ok else "Abbassa la memoria massima dei server (Impostazioni → Memoria)."}


def tick():
    """Chiamata ogni minuto dal campionatore."""
    for s in servers.all_servers():
        threading.Thread(target=probe, args=(s,), daemon=True).start()
    machine_check()


def summary(s):
    x = servers.st(s["id"])
    return {"tps": x.get("tps"), "mspt": x.get("mspt"), "mspt_max": x.get("mspt_max"),
            "supported": s["type"] in TPS_TYPES, "swap": servers.MACHINE.get("swap", 0)}
