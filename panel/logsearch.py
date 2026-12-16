"""Ricerca in tutti i log del server, anche quelli vecchi compressi: chi ha detto cosa, chi è entrato quando, errori."""
import gzip
import os
import re
import time

import servers

DATE_RE = re.compile(r"^(\d{4}-\d\d-\d\d)-\d+\.log(\.gz)?$")
MAX_HITS = 400
MAX_BYTES = 400 * 1048576     # oltre, la ricerca si ferma (per non bloccare la macchina)


def log_files(s):
    """[(nome, percorso, data AAAA-MM-GG)] dal più nuovo al più vecchio."""
    d = os.path.join(s["dir"], "logs")
    out = []
    try:
        for n in os.listdir(d):
            m = DATE_RE.match(n)
            if m:
                out.append((n, os.path.join(d, n), m.group(1)))
    except OSError:
        pass
    out.sort(key=lambda x: (x[2], int(re.findall(r"-(\d+)\.log", x[0])[0])), reverse=True)
    latest = os.path.join(d, "latest.log")
    if os.path.isfile(latest):
        out.insert(0, ("latest.log", latest, time.strftime("%Y-%m-%d", time.localtime(os.path.getmtime(latest)))))
    return out


def search(s, q="", player="", day_from="", day_to="", kind=""):
    q, player = q.strip().lower(), player.strip().lower()
    if not q and not player and not kind:
        raise ValueError("Scrivi cosa cercare")
    pats = {"chat": re.compile(r"<[^>]{1,40}> "), "join": re.compile(r" (joined|left) the game"),
            "error": re.compile(r"/(ERROR|WARN)\]|Exception|Error:")}
    pat = pats.get(kind)
    hits, scanned, files = [], 0, log_files(s)
    for name, path, day in files:
        if (day_from and day < day_from) or (day_to and day > day_to):
            continue
        try:
            size = os.path.getsize(path)
            opener = gzip.open if name.endswith(".gz") else open
            with opener(path, "rt", encoding="utf-8", errors="replace") as f:
                for i, line in enumerate(f, 1):
                    low = line.lower()
                    if q and q not in low:
                        continue
                    if player and player not in low:
                        continue
                    if pat and not pat.search(line):
                        continue
                    hits.append({"file": name, "day": day, "n": i, "line": line.rstrip()[:500]})
                    if len(hits) >= MAX_HITS:
                        return {"hits": hits, "more": True, "files": len(files)}
        except (OSError, EOFError):
            continue
        scanned += size
        if scanned > MAX_BYTES:
            return {"hits": hits, "more": True, "files": len(files)}
    return {"hits": hits, "more": False, "files": len(files)}


def days(s):
    f = log_files(s)
    return {"first": f[-1][2] if f else "", "last": f[0][2] if f else "", "files": len(f)}
