"""Protocollo Minecraft (ping di stato) e file server.properties."""
import json
import os
import re
import socket
import struct
import time


def strip_codes(s):
    return re.sub(r"§.|\x1b\[[0-9;?]*[A-Za-z]|\r", "", s or "")


def _varint(n):
    out, n = b"", n & 0xFFFFFFFF
    while True:
        b, n = n & 0x7F, n >> 7
        out += bytes([b | (0x80 if n else 0)])
        if not n:
            return out


def _recv(s, n):
    buf = b""
    while len(buf) < n:
        c = s.recv(n - len(buf))
        if not c:
            raise OSError("connessione chiusa")
        buf += c
    return buf


def _read_varint(s):
    n = 0
    for i in range(5):
        b = _recv(s, 1)[0]
        n |= (b & 0x7F) << (7 * i)
        if not b & 0x80:
            return n
    raise OSError("varint troppo lungo")


def _flat(d):
    if isinstance(d, str):
        return d
    if isinstance(d, list):
        return "".join(_flat(x) for x in d)
    if isinstance(d, dict):
        return _flat(d.get("text", "")) + "".join(_flat(x) for x in d.get("extra", []))
    return ""


def ping(host, port, timeout=2.5):
    """Server List Ping: risponde anche senza RCON. Ritorna None se il server non risponde."""
    try:
        t0 = time.time()
        with socket.create_connection((host, port), timeout=timeout) as s:
            h = host.encode()
            data = _varint(0) + _varint(767) + _varint(len(h)) + h + struct.pack(">H", port) + _varint(1)
            s.sendall(_varint(len(data)) + data + b"\x01\x00")
            _read_varint(s), _read_varint(s)
            js = json.loads(_recv(s, _read_varint(s)).decode("utf-8", "replace"))
        pl = js.get("players", {})
        return {"latency": int((time.time() - t0) * 1000),
                "version": strip_codes(js.get("version", {}).get("name", "")),
                "motd": strip_codes(_flat(js.get("description", ""))).strip(),
                "players": pl.get("online", 0), "max": pl.get("max", 0),
                "sample": [p.get("name", "") for p in pl.get("sample", []) or []]}
    except (OSError, ValueError, struct.error):
        return None


def read_props(d):
    out = {}
    try:
        with open(os.path.join(d, "server.properties"), encoding="utf-8", errors="replace") as f:
            for line in f:
                line = line.rstrip("\n")
                if line and not line.startswith("#") and "=" in line:
                    k, v = line.split("=", 1)
                    out[k.strip()] = re.sub(r"\\u([0-9a-fA-F]{4})", lambda m: chr(int(m.group(1), 16)), v)
    except OSError:
        pass
    return out


def write_props(d, changes):
    p = os.path.join(d, "server.properties")
    lines, seen = [], set()
    try:
        with open(p, encoding="utf-8", errors="replace") as f:
            lines = f.read().splitlines()
    except OSError:
        lines = ["#Minecraft server properties"]
    for i, line in enumerate(lines):
        if line and not line.startswith("#") and "=" in line:
            k = line.split("=", 1)[0].strip()
            if k in changes:
                lines[i] = f"{k}={_esc(changes[k])}"
                seen.add(k)
    lines += [f"{k}={_esc(v)}" for k, v in changes.items() if k not in seen]
    with open(p, "w", encoding="utf-8") as f:
        f.write("\n".join(lines) + "\n")


def _esc(v):
    """Come Java: i caratteri non ASCII (es. § dei colori) diventano \\uXXXX."""
    return "".join(c if ord(c) < 128 else f"\\u{ord(c):04x}" for c in str(v))


def read_names(d, fname):
    try:
        with open(os.path.join(d, fname), encoding="utf-8") as f:
            return [e.get("name", "") for e in json.load(f) if isinstance(e, dict)]
    except (OSError, ValueError):
        return []
