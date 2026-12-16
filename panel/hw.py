"""Statistiche dell'hardware: temperatura, uso di ogni core, disco. Con avviso se scalda troppo."""
import glob
import math
import os
import random
import time

import store

HOT = 85            # °C: oltre questa temperatura arriva un avviso
COOLDOWN = 1800
DATA = {"cores": [], "temp": None, "temps": [], "fan": None, "disk_r": 0.0, "disk_w": 0.0, "hist": []}
_PREV = {"cpu": None, "disk": None, "t": 0, "alert": 0}


def _read(p):
    try:
        with open(p) as f:
            return f.read().strip()
    except OSError:
        return None


def temps():
    """Tutti i sensori di temperatura (°C), per nome."""
    out = []
    for h in sorted(glob.glob("/sys/class/hwmon/hwmon*")):
        name = _read(os.path.join(h, "name")) or os.path.basename(h)
        for f in sorted(glob.glob(os.path.join(h, "temp*_input"))):
            v = _read(f)
            if v and v.lstrip("-").isdigit():
                label = _read(f.replace("_input", "_label"))
                out.append({"name": name + (" " + label if label else ""), "c": round(int(v) / 1000, 1)})
    if not out:
        for z in sorted(glob.glob("/sys/class/thermal/thermal_zone*")):
            v = _read(os.path.join(z, "temp"))
            if v and v.lstrip("-").isdigit():
                out.append({"name": _read(os.path.join(z, "type")) or os.path.basename(z), "c": round(int(v) / 1000, 1)})
    return out


def fan():
    for f in sorted(glob.glob("/sys/class/hwmon/hwmon*/fan*_input")):
        v = _read(f)
        if v and v.isdigit():
            return int(v)
    return None


def _cores():
    out = []
    try:
        with open("/proc/stat") as f:
            for line in f:
                if line.startswith("cpu") and line[3].isdigit():
                    v = [int(x) for x in line.split()[1:]]
                    out.append((sum(v), v[3] + (v[4] if len(v) > 4 else 0)))
    except OSError:
        pass
    return out


def _disk():
    """Settori letti e scritti dai dischi veri (niente loop, zram, partizioni)."""
    r = w = 0
    try:
        with open("/proc/diskstats") as f:
            for line in f:
                p = line.split()
                name = p[2]
                if name.startswith(("loop", "zram", "ram", "dm-")) or name[-1].isdigit() and not name.startswith("nvme"):
                    continue
                if name.startswith("nvme") and "p" in name[4:]:
                    continue
                r += int(p[5])
                w += int(p[9])
    except (OSError, IndexError, ValueError):
        pass
    return r * 512, w * 512


def sample():
    now = time.time()
    if store.DEMO:
        n = os.cpu_count() or 8
        t = round(52 + 8 * math.sin(now / 300) + random.uniform(-1, 1), 1)
        DATA.update(cores=[round(random.uniform(5, 70), 1) for _ in range(n)], temp=t,
                    temps=[{"name": "k10temp", "c": t}, {"name": "ps4_fan", "c": t}], fan=None,
                    disk_r=round(random.uniform(0, 3), 2), disk_w=round(random.uniform(0, 8), 2))
    else:
        cur = _cores()
        prev = _PREV["cpu"]
        if prev and len(prev) == len(cur):
            DATA["cores"] = [round(100 * (1 - (c[1] - p[1]) / (c[0] - p[0])), 1) if c[0] > p[0] else 0.0
                             for c, p in zip(cur, prev)]
        _PREV["cpu"] = cur
        d = _disk()
        if _PREV["disk"] and now > _PREV["t"]:
            dt = now - _PREV["t"]
            DATA["disk_r"] = round((d[0] - _PREV["disk"][0]) / dt / 1048576, 2)
            DATA["disk_w"] = round((d[1] - _PREV["disk"][1]) / dt / 1048576, 2)
        _PREV["disk"], _PREV["t"] = d, now
        ts = temps()
        DATA.update(temps=ts, temp=max((x["c"] for x in ts), default=None), fan=fan())
    return DATA


def tick():
    """Ogni minuto: un punto nello storico e, se scalda troppo, un avviso."""
    t = int(time.time())
    DATA["hist"] = (DATA["hist"] + [[t, DATA["temp"], round(sum(DATA["cores"]) / max(1, len(DATA["cores"])), 1),
                                     DATA["disk_r"], DATA["disk_w"]]])[-1440:]
    if DATA["temp"] is not None and DATA["temp"] >= HOT and t - _PREV["alert"] > COOLDOWN:
        _PREV["alert"] = t
        import events
        events.add("", "health", f"🌡️ La macchina scalda troppo: {DATA['temp']:.0f} °C. Controlla che le prese d'aria "
                                 "siano libere e che la ventola giri.", "Temperatura")


def summary():
    return {"cores": DATA["cores"], "temp": DATA["temp"], "temps": DATA["temps"], "fan": DATA["fan"],
            "disk_r": DATA["disk_r"], "disk_w": DATA["disk_w"], "hot": HOT}
