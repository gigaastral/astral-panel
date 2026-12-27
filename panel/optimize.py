"""«Ottimizza per hardware debole»: le stesse modifiche fatte a mano sulla PS4 (Paper, Spigot, Java),
con anteprima, scelta una per una e annulla. Le distanze di vista e simulazione non si toccano."""
import json
import os
import re
import shlex
import shutil
import time

import servers
import soulcfg

AIKAR = ("-XX:+UseG1GC -XX:+ParallelRefProcEnabled -XX:MaxGCPauseMillis=200 -XX:+UnlockExperimentalVMOptions "
         "-XX:+DisableExplicitGC -XX:+AlwaysPreTouch -XX:G1NewSizePercent=30 -XX:G1MaxNewSizePercent=40 "
         "-XX:G1HeapRegionSize=8M -XX:G1ReservePercent=20 -XX:G1HeapWastePercent=5 -XX:G1MixedGCCountTarget=4 "
         "-XX:InitiatingHeapOccupancyPercent=15 -XX:G1MixedGCLiveThresholdPercent=90 -XX:G1RSetUpdatingPauseTimePercent=5 "
         "-XX:SurvivorRatio=32 -XX:+PerfDisableSharedMem -XX:MaxTenuringThreshold=1")
PW = "config/paper-world-defaults.yml"
SP = "spigot.yml"
SPD = ["world-settings", "default"]
PAPERISH = ("paper", "purpur", "folia", "leaf", "pufferfish")

# id, file, percorso, valore, attivo di base, titolo, spiegazione
RULES = [
    ("collisions", PW, ["collisions", "max-entity-collisions"], "2", True, "Meno collisioni tra mob ammassati",
     "Ogni mob controlla al massimo 2 vicini invece di 8: meno calcoli nelle stalle e nelle farm."),
    ("pathfinding", PW, ["misc", "update-pathfinding-on-block-update"], "false", True, "Percorsi dei mob più leggeri",
     "I mob non ricalcolano la strada a ogni blocco piazzato o rotto."),
    ("redstone", PW, ["misc", "redstone-implementation"], "ALTERNATE_CURRENT", True, "Redstone veloce (Alternate Current)",
     "Stesso comportamento della redstone normale nel 99% dei casi, molto meno lavoro per la CPU."),
    ("grass", PW, ["tick-rates", "grass-spread"], "4", True, "Erba che si espande più lentamente",
     "L'erba e il micelio si controllano ogni 4 tick invece che a ogni tick."),
    ("spawner", PW, ["tick-rates", "mob-spawner"], "2", True, "Spawner controllati ogni 2 tick",
     "Gli spawner producono gli stessi mob, con metà dei controlli."),
    ("explosions", PW, ["environment", "optimize-explosions"], "true", True, "Esplosioni ottimizzate",
     "TNT e creeper calcolano i danni in modo più veloce."),
    ("unloaded", PW, ["chunks", "prevent-moving-into-unloaded-chunks"], "true", True, "Niente corse nei chunk non caricati",
     "Chi va velocissimo (elytra, carrelli) aspetta che il chunk sia pronto invece di bloccare il server."),
    ("arrows", PW, ["chunks", "entity-per-chunk-save-limit", "arrow"], "16", True, "Massimo 16 frecce salvate per chunk",
     "Le frecce piantate per terra si accumulano e rallentano il caricamento dei chunk."),
    ("xp", PW, ["chunks", "entity-per-chunk-save-limit", "experience_orb"], "16", True, "Massimo 16 sfere di esperienza per chunk", ""),
    ("snowballs", PW, ["chunks", "entity-per-chunk-save-limit", "snowball"], "8", True, "Massimo 8 palle di neve per chunk", ""),
    ("act_animals", SP, SPD + ["entity-activation-range", "animals"], "16", True, "Animali lontani a riposo (oltre 16 blocchi)",
     "Gli animali oltre 16 blocchi da un giocatore si muovono di rado. Le farm di animali lontane vanno più lente."),
    ("act_monsters", SP, SPD + ["entity-activation-range", "monsters"], "24", False, "Mostri lontani a riposo (oltre 24 blocchi)",
     "Spento di base: le mob farm costruite lontano da dove stai rallenterebbero."),
    ("villagers", SP, SPD + ["tick-inactive-villagers"], "false", False, "Villager lontani fermi",
     "Spento di base: le farm di ferro e i villager che lavorano lontano da te si fermerebbero."),
    ("track_animals", SP, SPD + ["entity-tracking-range", "animals"], "64", True, "Animali visibili fino a 64 blocchi",
     "Meno mob da mandare ai giocatori: meno lavoro per server e rete."),
    ("track_monsters", SP, SPD + ["entity-tracking-range", "monsters"], "64", True, "Mostri visibili fino a 64 blocchi", ""),
    ("track_misc", SP, SPD + ["entity-tracking-range", "misc"], "48", True, "Oggetti e cornici visibili fino a 48 blocchi", ""),
    ("merge_items", SP, SPD + ["merge-radius", "item"], "3.5", True, "Oggetti per terra uniti nel raggio di 3,5 blocchi",
     "Meno oggetti separati per terra, soprattutto vicino alle farm."),
    ("merge_xp", SP, SPD + ["merge-radius", "exp"], "4.0", True, "Esperienza unita nel raggio di 4 blocchi", ""),
]
KEY_RE = re.compile(r"^(\s*)([A-Za-z0-9_.\-]+|'[^']*'|\"[^\"]*\"):(?:\s+(.*?))?\s*$")


def _locate(lines, path):
    stack = []
    for i, line in enumerate(lines):
        if not line.strip() or line.lstrip().startswith("#") or line.lstrip().startswith("- "):
            continue
        m = KEY_RE.match(line)
        if not m:
            continue
        ind, key = len(m.group(1)), m.group(2).strip("'\"")
        while stack and stack[-1][0] >= ind:
            stack.pop()
        stack.append((ind, key))
        if [k for _, k in stack] == path:
            return i, (m.group(3) or "").split(" #")[0].strip().strip("'\"")
    return None, None


def yaml_get(text, path):
    return _locate(text.splitlines(), path)[1]


def yaml_set(text, path, value):
    lines = text.splitlines(True)
    i, _ = _locate([x.rstrip("\n") for x in lines], path)
    if i is None:
        return None
    m = KEY_RE.match(lines[i].rstrip("\n"))
    lines[i] = f"{m.group(1)}{m.group(2)}: {value}\n"
    return "".join(lines)


def _read(s, rel):
    try:
        with open(os.path.join(s["dir"], rel), encoding="utf-8") as f:
            return f.read()
    except OSError:
        return None


def _mem_gb(m):
    n = int(re.sub(r"\D", "", m) or 0)
    return n if m.upper().endswith("G") else n / 1024


def recommended_mem(s):
    total = servers.read_machine()["mem_total"] / 1073741824
    if not total:
        return None
    others = sum(_mem_gb(x["mem"]) for x in servers.all_servers() if x["id"] != s["id"] and x["autostart"])
    return max(1, int(total - 2.2 - others))


def preview(s):
    if s["type"] == "soulshale":
        _, text = soulcfg.read(s)
        profile = soulcfg.get(text, "profile", default="balanced")
        return {"native": True, "profile": profile,
                "profiles": [{"id": k, "title": label} for k, label in (
                    ("balanced", "Balanced (consigliato)"), ("performance", "Performance (meno carico)"),
                    ("spigot", "Spigot (compatibilità e leggerezza)"), ("crowd", "Crowd (molti giocatori vicini)"),
                    ("vanilla", "Vanilla (comportamento originale)"))], "items": [], "supported_yaml": False,
                "undo": bool(_backups(s))}
    items = []
    if s["type"] in PAPERISH:
        cache = {}
        for rid, f, path, val, on, title, why in RULES:
            if f not in cache:
                cache[f] = _read(s, f)
            cur = yaml_get(cache[f], path) if cache[f] is not None else None
            items.append({"id": rid, "file": f, "title": title, "why": why, "current": cur, "value": val,
                          "found": cur is not None, "done": cur is not None and cur.lower() == val.lower(), "on": on})
    args = s["jvm_args"] or ""
    has = "-XX:+UseG1GC" in args and "MaxGCPauseMillis" in args
    items.append({"id": "aikar", "file": "Java", "title": "Opzioni Java di Aikar (garbage collector G1)",
                  "why": "Meno pause del garbage collector: sono gli scatti di 1-2 secondi che fanno «teletrasportare» i mob.",
                  "current": "presenti" if has else ("altre opzioni" if args.strip() else "nessuna"), "value": "Aikar",
                  "found": True, "done": has, "on": True})
    rec = recommended_mem(s)
    if rec:
        cur = _mem_gb(s["mem"])
        items.append({"id": "memory", "file": "Java", "title": f"Memoria a {rec}G (massima e iniziale)",
                      "why": "Con troppa memoria Linux usa lo swap e il server si blocca per secondi; con poca, il garbage "
                             "collector lavora sempre. Lascio circa 2 GB al sistema e agli altri server accesi.",
                      "current": f"{s['mem']} / {s['min_mem']}", "value": f"{rec}G", "found": True,
                      "done": abs(cur - rec) < 0.01 and s["min_mem"] == s["mem"], "on": True})
    return {"native": False, "items": items, "supported_yaml": s["type"] in PAPERISH, "undo": bool(_backups(s))}


def _bdir(s):
    return os.path.join(servers.meta_dir(s), "optimize")


def _backups(s):
    try:
        return sorted(os.listdir(_bdir(s)), reverse=True)
    except OSError:
        return []


def apply(s, ids):
    if s["type"] == "soulshale":
        choices = [x.split(":", 1)[1] for x in ids if x.startswith("profile:")]
        if not choices or choices[0] not in {"balanced", "performance", "spigot", "crowd", "vanilla"}:
            raise ValueError("Scegli un profilo Soulshale valido")
        _, old = soulcfg.read(s)
        current = soulcfg.get(old, "profile", default="balanced")
        if current == choices[0]:
            raise ValueError("Questo profilo è già attivo")
        bk = os.path.join(_bdir(s), time.strftime("%Y-%m-%d_%H-%M-%S"))
        os.makedirs(bk, exist_ok=True)
        path = os.path.join(s["dir"], "soulshale.toml")
        if os.path.isfile(path):
            shutil.copy2(path, os.path.join(bk, "soulshale.toml"))
        with open(os.path.join(bk, "settings.json"), "w") as f:
            json.dump({"mem": s["mem"], "min_mem": s["min_mem"], "jvm_args": s["jvm_args"]}, f)
        soulcfg.write(s, {"": {"profile": choices[0]}})
        return [f"Profilo Soulshale: {current} → {choices[0]}"]
    ids = set(ids)
    pv = {i["id"]: i for i in preview(s)["items"]}
    todo = [i for i in ids if i in pv and pv[i]["found"] and not pv[i]["done"]]
    if not todo:
        raise ValueError("Niente da cambiare: è già tutto ottimizzato")
    bk = os.path.join(_bdir(s), time.strftime("%Y-%m-%d_%H-%M-%S"))
    os.makedirs(bk, exist_ok=True)
    with open(os.path.join(bk, "settings.json"), "w") as f:
        json.dump({k: s[k] for k in ("mem", "min_mem", "jvm_args")}, f)
    texts, done = {}, []
    for rid, f, path, val, *_ in RULES:
        if rid not in todo:
            continue
        if f not in texts:
            texts[f] = _read(s, f)
            os.makedirs(os.path.join(bk, os.path.dirname(f)), exist_ok=True)
            shutil.copy2(os.path.join(s["dir"], f), os.path.join(bk, f))
        new = yaml_set(texts[f], path, val)
        if new is not None:
            texts[f] = new
            done.append(pv[rid]["title"])
    for f, t in texts.items():
        p = os.path.join(s["dir"], f)
        with open(p + ".astral-tmp", "w", encoding="utf-8") as fh:
            fh.write(t)
        shutil.copymode(p, p + ".astral-tmp")
        os.replace(p + ".astral-tmp", p)
    ch = {}
    if "aikar" in todo:
        keep = [a for a in shlex.split(s["jvm_args"] or "") if not a.startswith("-XX:")]
        ch["jvm_args"] = " ".join(keep + [AIKAR])
        done.append(pv["aikar"]["title"])
    if "memory" in todo:
        ch["mem"] = ch["min_mem"] = pv["memory"]["value"]
        done.append(pv["memory"]["title"])
    if ch:
        new = servers.update(s["id"], **ch)
        servers.RUNNER.write(new)
    import create
    create.chown_tree(s["dir"], s["user"])
    return done


def undo(s):
    b = _backups(s)
    if not b:
        raise ValueError("Non c'è niente da annullare")
    bk = os.path.join(_bdir(s), b[0])
    for root, _, names in os.walk(bk):
        for n in names:
            if n == "settings.json" and root == bk:
                continue
            rel = os.path.relpath(os.path.join(root, n), bk)
            shutil.copy2(os.path.join(root, n), os.path.join(s["dir"], rel))
    try:
        with open(os.path.join(bk, "settings.json")) as f:
            new = servers.update(s["id"], **json.load(f))
        servers.RUNNER.write(new)
    except (OSError, ValueError):
        pass
    shutil.rmtree(bk, ignore_errors=True)
    import create
    create.chown_tree(s["dir"], s["user"])
