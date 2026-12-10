"""File di regione di Minecraft (.mca): rollback di una zona da un backup e ricerca dei chunk pesanti."""
import gzip
import io
import os
import re
import shutil
import struct
import time
import zipfile
import zlib

import store

REG_RE = re.compile(r"^r\.(-?\d+)\.(-?\d+)\.mca$")
SUBS = ("region", "entities", "poi")


# ---------- dimensioni ----------
def dimensions(s):
    """Le cartelle che contengono region/: {rel: etichetta}."""
    out = {}
    for root, dirs, _ in os.walk(s["dir"]):
        rel = os.path.relpath(root, s["dir"]).replace("\\", "/")
        if rel.count("/") > 5 or rel.split("/")[0] in ("plugins", "libraries", "cache", "versions", "logs"):
            dirs[:] = []
            continue
        if "region" in dirs:
            out[rel] = label(rel)
    return dict(sorted(out.items(), key=lambda kv: ("nether" in kv[1].lower(), "end" in kv[1].lower(), kv[0])))


def label(rel):
    r = rel.lower()
    if "nether" in r or r.endswith("dim-1"):
        return "Nether"
    if "the_end" in r or r.endswith("dim1"):
        return "End"
    return "Mondo principale" if ("/" not in r or r.endswith("overworld")) else rel


# ---------- formato .mca ----------
def _read(data):
    """1024 voci (byte del chunk incluso l'header di 5 byte, timestamp) o None."""
    out = []
    if len(data) < 8192:
        return [None] * 1024
    for i in range(1024):
        loc = struct.unpack(">I", data[i * 4:i * 4 + 4])[0]
        off, cnt = loc >> 8, loc & 0xFF
        ts = struct.unpack(">I", data[4096 + i * 4:4100 + i * 4])[0]
        if not off or not cnt or off * 4096 + 5 > len(data):
            out.append(None)
            continue
        ln = struct.unpack(">I", data[off * 4096:off * 4096 + 4])[0]
        out.append((data[off * 4096:off * 4096 + 4 + ln], ts))
    return out


def _write(entries):
    locs, stamps, body = bytearray(4096), bytearray(4096), bytearray()
    sector = 2
    for i, e in enumerate(entries):
        if not e:
            continue
        raw, ts = e
        n = (len(raw) + 4095) // 4096
        if n > 255:
            n = 255
        struct.pack_into(">I", locs, i * 4, (sector << 8) | n)
        struct.pack_into(">I", stamps, i * 4, ts)
        body += raw + b"\0" * (n * 4096 - len(raw))
        sector += n
    return bytes(locs + stamps + body)


# ---------- rollback ----------
def rollback(job, s, backup_path, dim, x1, z1, x2, z2):
    """Riporta i chunk nell'area (coordinate dei blocchi) com'erano nel backup. Il server deve essere spento."""
    cx1, cx2 = sorted((int(x1) >> 4, int(x2) >> 4))
    cz1, cz2 = sorted((int(z1) >> 4, int(z2) >> 4))
    if (cx2 - cx1 + 1) * (cz2 - cz1 + 1) > 64 * 64:
        raise ValueError("Zona troppo grande: al massimo 1024×1024 blocchi")
    safe = os.path.join(s["dir"], ".astral-rollback", time.strftime("%Y-%m-%d_%H-%M-%S"))
    done = total = 0
    regions = [(rx, rz) for rx in range(cx1 >> 5, (cx2 >> 5) + 1) for rz in range(cz1 >> 5, (cz2 >> 5) + 1)]
    with zipfile.ZipFile(backup_path) as z:
        names = set(z.namelist())
        for si, sub in enumerate(SUBS):
            for ri, (rx, rz) in enumerate(regions):
                job.step(5 + 90 * (si * len(regions) + ri) / (len(SUBS) * len(regions)), "Riporto indietro i chunk…")
                fn = f"r.{rx}.{rz}.mca"
                rel = f"{dim}/{sub}/{fn}" if dim != "." else f"{sub}/{fn}"
                live = os.path.join(s["dir"], rel)
                old = _read(z.read(rel)) if rel in names else [None] * 1024
                cur = _read(open(live, "rb").read()) if os.path.exists(live) else [None] * 1024
                if not os.path.exists(live) and not any(old):
                    continue
                changed = 0
                for i in range(1024):
                    cx, cz = rx * 32 + (i & 31), rz * 32 + (i >> 5)
                    if cx1 <= cx <= cx2 and cz1 <= cz <= cz2:
                        if sub == "region":
                            total += 1
                        if cur[i] != old[i]:
                            cur[i] = old[i]
                            changed += 1
                            mcc = f"c.{cx}.{cz}.mcc"
                            mrel = rel.rsplit("/", 1)[0] + "/" + mcc
                            if mrel in names:                      # chunk enorme salvato a parte
                                with open(os.path.join(s["dir"], mrel), "wb") as f:
                                    f.write(z.read(mrel))
                if not changed:
                    continue
                if sub == "region":
                    done += changed
                if os.path.exists(live):
                    os.makedirs(os.path.join(safe, os.path.dirname(rel)), exist_ok=True)
                    shutil.copy2(live, os.path.join(safe, rel))
                os.makedirs(os.path.dirname(live), exist_ok=True)
                with open(live + ".part", "wb") as f:
                    f.write(_write(cur))
                os.replace(live + ".part", live)
    if not store.DEMO:
        import create
        create.chown_tree(s["dir"], s["user"])
    return done, total, safe


# ---------- NBT (solo lettura, quanto basta per contare) ----------
class _R:
    __slots__ = ("b", "p")

    def __init__(self, b):
        self.b, self.p = b, 0

    def u(self, fmt, n):
        v = struct.unpack_from(fmt, self.b, self.p)[0]
        self.p += n
        return v

    def s(self):
        n = self.u(">H", 2)
        v = self.b[self.p:self.p + n].decode("utf-8", "replace")
        self.p += n
        return v


SIZES = {1: 1, 2: 2, 3: 4, 4: 8, 5: 4, 6: 8}


def _skip(r, t):
    if t in SIZES:
        r.p += SIZES[t]
    elif t == 7:
        _n = r.u(">i", 4)
        r.p += _n
    elif t == 8:
        _n = r.u(">H", 2)
        r.p += _n
    elif t == 9:
        et, n = r.u(">B", 1), r.u(">i", 4)
        if et in SIZES:
            r.p += SIZES[et] * max(n, 0)
        else:
            for _ in range(n):
                _skip(r, et)
    elif t == 10:
        while True:
            ct = r.u(">B", 1)
            if ct == 0:
                return
            _n = r.u(">H", 2)
            r.p += _n
            _skip(r, ct)
    elif t == 11:
        _n = r.u(">i", 4)
        r.p += 4 * _n
    elif t == 12:
        _n = r.u(">i", 4)
        r.p += 8 * _n


def _ids_of_list(r):
    """Legge una lista di compound e ritorna gli "id" (o "" se manca)."""
    et, n = r.u(">B", 1), r.u(">i", 4)
    if et != 10:
        for _ in range(n):
            _skip(r, et)
        return []
    ids = []
    for _ in range(n):
        got = ""
        while True:
            ct = r.u(">B", 1)
            if ct == 0:
                break
            key = r.s()
            if key == "id" and ct == 8:
                got = r.s()
            else:
                _skip(r, ct)
        ids.append(got)
    return ids


def _top_list(raw, want):
    """Gli id della lista `want` nel compound principale di un chunk."""
    if raw[4] == 1:
        data = gzip.decompress(raw[5:])
    elif raw[4] == 2:
        data = zlib.decompress(raw[5:])
    elif raw[4] == 3:
        data = raw[5:]
    else:
        return None                           # lz4 o chunk esterno: salto
    r = _R(data)
    if r.u(">B", 1) != 10:
        return None
    _n = r.u(">H", 2)
    r.p += _n
    while True:
        t = r.u(">B", 1)
        if t == 0:
            return []
        key = r.s()
        if key in want and t == 9:
            return _ids_of_list(r)
        _skip(r, t)


HEAVY_BLOCKS = {"minecraft:hopper": 3, "minecraft:furnace": 1, "minecraft:blast_furnace": 1, "minecraft:smoker": 1,
                "minecraft:spawner": 4, "minecraft:piston": 1, "minecraft:dispenser": 1, "minecraft:dropper": 1,
                "minecraft:beehive": 1, "minecraft:comparator": 1, "minecraft:crafter": 2}


def heavy(job, s, dim, limit_files=48):
    """Conta entità e blocchi "attivi" per chunk nei file di regione modificati più di recente."""
    base = os.path.join(s["dir"], dim) if dim != "." else s["dir"]
    reg = os.path.join(base, "region")
    files = sorted((f for f in os.listdir(reg) if REG_RE.match(f)), key=lambda f: -os.path.getmtime(os.path.join(reg, f)))
    files = files[:limit_files]
    chunks = {}
    for k, fn in enumerate(files):
        job.step(3 + 94 * k / max(1, len(files)), f"Controllo la regione {k + 1} di {len(files)}…")
        rx, rz = map(int, REG_RE.match(fn).groups())
        for sub, want in (("region", ("block_entities", "TileEntities")), ("entities", ("Entities",))):
            p = os.path.join(base, sub, fn)
            if not os.path.exists(p):
                continue
            with open(p, "rb") as f:
                ents = _read(f.read())
            for i, e in enumerate(ents):
                if not e:
                    continue
                try:
                    ids = _top_list(e[0], want)
                except Exception:  # noqa: BLE001 — chunk rovinato: lo salto
                    continue
                if not ids:
                    continue
                c = chunks.setdefault((rx * 32 + (i & 31), rz * 32 + (i >> 5)), {"ent": {}, "blk": {}})
                bucket = c["ent"] if sub == "entities" else c["blk"]
                for x in ids:
                    bucket[x] = bucket.get(x, 0) + 1
    out = []
    for (cx, cz), c in chunks.items():
        ne = sum(c["ent"].values())
        score = ne + sum(HEAVY_BLOCKS.get(k, 0) * v for k, v in c["blk"].items())
        if score < 25:
            continue
        top = sorted(list(c["ent"].items()) + [(k, v) for k, v in c["blk"].items() if k in HEAVY_BLOCKS],
                     key=lambda kv: -kv[1])[:4]
        out.append({"x": cx * 16 + 8, "z": cz * 16 + 8, "score": score, "entities": ne,
                    "top": [[k.replace("minecraft:", ""), v] for k, v in top]})
    out.sort(key=lambda c: -c["score"])
    return {"chunks": out[:20], "scanned": len(files), "t": int(time.time()), "dim": dim}
