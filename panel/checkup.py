"""Controllo dopo un riavvio (o un blackout): è ripartito tutto?"""
import os
import re
import shutil
import socket
import subprocess
import time
import urllib.request

import store


def uptime():
    if store.DEMO:
        return 12 * 60
    try:
        with open("/proc/uptime") as f:
            return int(float(f.read().split()[0]))
    except OSError:
        return None


def _active(unit):
    if store.DEMO:
        return "active"
    try:
        return subprocess.run(["systemctl", "is-active", unit], capture_output=True, text=True, timeout=10).stdout.strip()
    except Exception:  # noqa: BLE001
        return "unknown"


def _exists(unit):
    if store.DEMO:
        return True
    try:
        r = subprocess.run(["systemctl", "list-unit-files", unit], capture_output=True, text=True, timeout=10)
        return unit in r.stdout
    except Exception:  # noqa: BLE001
        return False


def domain():
    """Il dominio pubblico: dalle impostazioni, da Caddy o da DuckDNS."""
    d = store.config().get("public_domain") or ""
    if d:
        return d
    if store.DEMO:
        return "esempio.duckdns.org"
    try:
        with open("/etc/caddy/Caddyfile", encoding="utf-8") as f:
            for line in f:
                m = re.match(r"^\s*([a-z0-9.-]+\.[a-z]{2,})\s*\{", line, re.I)
                if m:
                    return m.group(1)
    except OSError:
        pass
    try:
        with open("/etc/duckdns.conf", encoding="utf-8") as f:
            m = re.search(r"^DOMAIN=(\S+)", f.read(), re.M)
            if m:
                return m.group(1).split(",")[0] + ".duckdns.org"
    except OSError:
        pass
    return ""


def _public_ip():
    if store.DEMO:
        return "203.0.113.7"
    for url in ("https://api.ipify.org", "https://ifconfig.me/ip"):
        try:
            with urllib.request.urlopen(url, timeout=6) as r:
                ip = r.read().decode().strip()
                if re.match(r"^\d+\.\d+\.\d+\.\d+$", ip):
                    return ip
        except Exception:  # noqa: BLE001
            continue
    return None


def run():
    import servers
    import health
    checks = []

    def add(ok, title, detail="", fix=""):
        checks.append({"ok": ok, "title": title, "detail": detail, "fix": fix})

    up = uptime()
    # server con accensione automatica
    for s in servers.all_servers():
        if not s.get("autostart"):
            continue
        st = servers.state_of(s)
        ok = st in ("online", "starting", "paused")
        add(ok, f"Server «{s['name']}»", {"online": "Acceso", "starting": "Si sta avviando", "paused": "In pausa"}.get(st, "Spento"),
            "" if ok else "Accendilo dalla sua pagina. Se si spegne da solo, guarda «Perché si è fermato».")
    # internet
    ip = _public_ip()
    add(ip is not None, "Connessione a Internet", f"IP pubblico {ip}" if ip else "Non riesco a uscire su Internet",
        "" if ip else "Controlla il cavo di rete e il router.")
    # DuckDNS
    dom = domain()
    if _exists("duckdns.timer") or (dom.endswith(".duckdns.org")):
        a = _active("duckdns.timer")
        add(a == "active", "Aggiornamento DuckDNS", "Attivo" if a == "active" else "Non attivo",
            "" if a == "active" else "Sulla macchina: sudo systemctl enable --now duckdns.timer")
    if dom:
        try:
            res = "203.0.113.7" if store.DEMO else socket.gethostbyname(dom)
        except OSError:
            res = None
        ok = res is not None and (ip is None or res == ip)
        add(ok, f"Il dominio {dom}", f"Punta a {res}" if res else "Non si risolve",
            "" if ok else "L'IP di casa è cambiato e il DNS non è ancora aggiornato: aspetta 5 minuti o controlla DuckDNS.")
    # HTTPS
    if store.config().get("behind_proxy"):
        a = _active("caddy")
        add(a == "active", "HTTPS (Caddy)", "Attivo" if a == "active" else "Non attivo",
            "" if a == "active" else "Sulla macchina: sudo systemctl restart caddy")
    # risorse
    try:
        free = shutil.disk_usage(store.config()["servers_root"]).free
        add(free > 3 * 1024 ** 3, "Spazio su disco", f"{free / 1024 ** 3:.1f} GB liberi",
            "" if free > 3 * 1024 ** 3 else "Libera spazio: cancella backup vecchi o copie di prova.")
    except OSError:
        pass
    m = health.machine_summary() if hasattr(health, "machine_summary") else None
    if m:
        add(m["ok"], "Memoria", m["detail"], m.get("fix", ""))
    return {"uptime": up, "checks": checks, "ok": all(c["ok"] for c in checks), "t": int(time.time())}
