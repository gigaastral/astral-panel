"""Elenco completo e modifica dei valori presenti in Soulshale server.properties."""
import re

import mc
import servers

KEY_RE = re.compile(r"^[A-Za-z0-9_.-]{1,120}$")


def listing(s):
    if s.get("type") != "soulshale":
        raise ValueError("Questa pagina è riservata ai server Soulshale")
    values = mc.read_props(s["dir"])
    out = []
    for key in sorted(values, key=str.casefold):
        secret = key.lower() in {"rcon.password"}
        out.append({"key": key, "value": "••••••" if secret and values[key] else values[key],
                    "secret": secret, "set": bool(values[key]) if secret else True})
    return {"properties": out, "running": servers.st(s["id"])["active"] == "active"}


def update(s, key, value):
    if s.get("type") != "soulshale" or not KEY_RE.fullmatch(str(key)):
        raise ValueError("Impostazione non valida")
    if servers.st(s["id"])["active"] == "active":
        raise ValueError("Spegni Soulshale prima di modificare server.properties")
    value = str(value)
    if len(value) > 2048 or any(ord(c) < 32 for c in value):
        raise ValueError("Valore troppo lungo o con caratteri di controllo")
    if key == "server-port":
        try:
            port = int(value)
        except ValueError as e:
            raise ValueError("La porta deve essere un numero") from e
        if not 1 <= port <= 65535 or port in servers.used_ports(exclude=s["id"]):
            raise ValueError("Porta non valida o già usata da un altro server")
        mc.write_props(s["dir"], {key: value})
        new = servers.update(s["id"], port=port)
        servers.RUNNER.write(new)
        return
    mc.write_props(s["dir"], {key: value})
