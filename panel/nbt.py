"""Lettura e scrittura del formato NBT di Minecraft (i file .dat dei giocatori), senza librerie esterne."""
import gzip
import io
import struct


class Tag:
    """Un valore NBT con il suo tipo (serve per riscriverlo uguale)."""
    __slots__ = ("t", "v", "lt")

    def __init__(self, t, v, lt=0):
        self.t, self.v, self.lt = t, v, lt      # lt: tipo degli elementi per le liste

    def __repr__(self):
        return f"Tag({self.t}, {self.v!r})"


NUM = {1: ">b", 2: ">h", 3: ">i", 4: ">q", 5: ">f", 6: ">d"}
ARR = {7: ">b", 11: ">i", 12: ">q"}


def _rd(f, fmt):
    n = struct.calcsize(fmt)
    b = f.read(n)
    if len(b) < n:
        raise ValueError("File NBT troncato")
    return struct.unpack(fmt, b)[0]


def _str(f):
    n = _rd(f, ">H")
    return f.read(n).decode("utf-8", "replace")


def _payload(f, t, depth=0):
    if depth > 64:
        raise ValueError("NBT troppo annidato")
    if t in NUM:
        return Tag(t, _rd(f, NUM[t]))
    if t in ARR:
        n = _rd(f, ">i")
        return Tag(t, list(struct.unpack(">" + ARR[t][1] * n, f.read(n * struct.calcsize(ARR[t])))))
    if t == 8:
        return Tag(8, _str(f))
    if t == 9:
        lt, n = _rd(f, ">b"), _rd(f, ">i")
        return Tag(9, [_payload(f, lt, depth + 1) for _ in range(max(0, n))], lt)
    if t == 10:
        d = {}
        while True:
            ct = _rd(f, ">b")
            if ct == 0:
                return Tag(10, d)
            key = _str(f)          # il nome viene prima del valore nel file
            d[key] = _payload(f, ct, depth + 1)
    raise ValueError(f"Tipo NBT sconosciuto: {t}")


def load(data):
    if data[:2] == b"\x1f\x8b":
        data = gzip.decompress(data)
    f = io.BytesIO(data)
    t = _rd(f, ">b")
    if t != 10:
        raise ValueError("Non è un file NBT")
    _str(f)
    return _payload(f, 10)


def _wstr(out, s):
    b = s.encode("utf-8")
    out.write(struct.pack(">H", len(b)) + b)


def _wpayload(out, tag):
    t = tag.t
    if t in NUM:
        out.write(struct.pack(NUM[t], tag.v))
    elif t in ARR:
        out.write(struct.pack(">i", len(tag.v)) + struct.pack(">" + ARR[t][1] * len(tag.v), *tag.v))
    elif t == 8:
        _wstr(out, tag.v)
    elif t == 9:
        lt = tag.lt if tag.v == [] else tag.v[0].t
        out.write(struct.pack(">bi", lt if tag.v or lt else 0, len(tag.v)))
        for x in tag.v:
            _wpayload(out, x)
    elif t == 10:
        for k, v in tag.v.items():
            out.write(struct.pack(">b", v.t))
            _wstr(out, k)
            _wpayload(out, v)
        out.write(b"\x00")


def dump(tag):
    out = io.BytesIO()
    out.write(b"\x0a")
    _wstr(out, "")
    _wpayload(out, tag)
    return gzip.compress(out.getvalue())


def plain(tag):
    """Valori Python semplici (per leggere comodamente)."""
    if tag.t == 10:
        return {k: plain(v) for k, v in tag.v.items()}
    if tag.t == 9:
        return [plain(x) for x in tag.v]
    return tag.v
