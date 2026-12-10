"""Diagnosi dei crash: legge crash report e log e spiega in chiaro cosa è successo e come rimediare."""
import glob
import gzip
import os
import re
import time
import zipfile

import servers

JAR_FRAME = re.compile(r"^\s*at ([\w.+-]+\.jar)//([\w.$]+)", re.M)
FRAME = re.compile(r"^\s*at ([\w$]+(?:\.[\w$]+)+)\.[\w$<>]+\(", re.M)
JAVA_CLASS = {52: 8, 55: 11, 61: 17, 65: 21, 69: 25, 70: 26}
_CACHE = {}


def _read(p, limit=600_000):
    try:
        if p.endswith(".gz"):
            with gzip.open(p, "rt", encoding="utf-8", errors="replace") as f:
                t = f.read()
        else:
            with open(p, encoding="utf-8", errors="replace") as f:
                f.seek(max(0, os.path.getsize(p) - limit))
                t = f.read()
        return t[-limit:]
    except OSError:
        return ""


def plugin_index(s):
    """Pacchetto Java -> (nome del plugin, file), letto da plugin.yml / paper-plugin.yml."""
    out = {}
    d = os.path.join(s["dir"], "plugins")
    for p in glob.glob(os.path.join(d, "*.jar")):
        try:
            with zipfile.ZipFile(p) as z:
                names = set(z.namelist())
                y = next((n for n in ("paper-plugin.yml", "plugin.yml") if n in names), None)
                if not y:
                    continue
                txt = z.read(y).decode("utf-8", "replace")
        except (OSError, zipfile.BadZipFile):
            continue
        name = re.search(r"^name:\s*['\"]?([^'\"\n]+)", txt, re.M)
        main = re.search(r"^main:\s*['\"]?([\w.$]+)", txt, re.M)
        if main:
            pkg = main.group(1).rsplit(".", 1)[0]
            out[pkg] = (name.group(1).strip() if name else os.path.basename(p), os.path.basename(p))
    return out


def _culprit(text, index):
    """Il primo plugin che compare nello stack trace."""
    m = JAR_FRAME.search(text)
    if m:
        jar = m.group(1)
        name = next((n for n, f in index.values() if f == jar), re.sub(r"[-_]?v?\d[\w.+-]*\.jar$|\.jar$", "", jar))
        return {"name": name, "file": jar}
    for fm in FRAME.finditer(text):
        cls = fm.group(1)
        for pkg, (name, f) in index.items():
            if cls == pkg or cls.startswith(pkg + "."):
                return {"name": name, "file": f}
    return None


def _cause(kind, title, detail, fix, plugin=None, line=""):
    return {"kind": kind, "title": title, "detail": detail, "fix": fix, "plugin": plugin, "line": line.strip()[:400]}


def diagnose(text, index, result=""):
    causes = []
    seen = set()

    def add(c):
        key = (c["kind"], (c["plugin"] or {}).get("file"))
        if key not in seen:
            seen.add(key)
            causes.append(c)

    if result == "oom-kill":
        add(_cause("oom", "Linux ha chiuso il server: memoria finita",
                   "La macchina ha finito la RAM e il sistema ha chiuso Java per non bloccarsi.",
                   "Abbassa la «Memoria massima» nelle impostazioni (lascia almeno 1 GB al sistema) o chiudi altri programmi."))
    for m in re.finditer(r"has been compiled by a more recent version of the Java Runtime \(class file version (\d+)", text):
        need = JAVA_CLASS.get(int(float(m.group(1))), int(float(m.group(1))) - 44)
        line = text[max(0, text.rfind("\n", 0, m.start())):m.end()]
        add(_cause("java", f"Serve Java {need}", f"Un componente è stato compilato per Java {need}, più nuovo di quello in uso.",
                   f"Installa Java {need} da Pannello › Java e sceglilo nelle impostazioni del server.",
                   _culprit(text[m.start() - 2000:m.end() + 2000], index), line))
    for m in re.finditer(r"Could not load '([^']+)' in (?:folder )?'?[^\n]*\n(?:[^\n]*\n){0,3}", text):
        blk = m.group(0)
        f = os.path.basename(m.group(1))
        plugin = {"name": re.sub(r"\.jar$", "", f), "file": f}
        dep = re.search(r"Unknown(?:/missing)? dependency plugins: \[([^\]]*)\]", blk)
        if dep:
            add(_cause("dependency", f"A {plugin['name']} manca un altro plugin",
                       f"Ha bisogno di: {dep.group(1)}.", f"Installa {dep.group(1)} dal negozio dei plugin.", plugin, blk.split("\n")[0]))
        elif "Unsupported API version" in blk or "newer" in blk.lower():
            add(_cause("version", f"{plugin['name']} è per un'altra versione di Minecraft",
                       "Il plugin dichiara di non supportare questa versione del server.",
                       "Aggiornalo dalla pagina Plugin o disattivalo.", plugin, blk.split("\n")[0]))
        else:
            add(_cause("load", f"{plugin['name']} non si carica", blk.split("\n")[1][:300] if "\n" in blk else "",
                       "Aggiornalo o disattivalo.", plugin, blk.split("\n")[0]))
    for m in re.finditer(r"Error occurred while enabling (\S+) (?:v)?(\S*)", text):
        plugin = next(({"name": n, "file": f} for n, f in index.values() if n == m.group(1)), {"name": m.group(1), "file": ""})
        add(_cause("enable", f"{m.group(1)} va in errore all'avvio",
                   "Il plugin si è caricato ma è andato in errore mentre partiva (spesso: non è aggiornato).",
                   "Aggiornalo dalla pagina Plugin; se non basta, disattivalo.", plugin, m.group(0)))
    for m in re.finditer(r"(?:Caused by: )?java\.lang\.(NoSuchMethodError|NoClassDefFoundError|NoSuchFieldError|"
                         r"AbstractMethodError|IncompatibleClassChangeError|ClassCastException)[^\n]*", text):
        plugin = _culprit(text[m.start():m.start() + 6000], index) or _culprit(text, index)
        if plugin:
            add(_cause("incompatible", f"{plugin['name']} non è compatibile con questa versione del server",
                       "Il plugin usa parti di Minecraft o di Paper che in questa versione sono cambiate.",
                       "Cerca una versione più nuova del plugin; nel frattempo disattivalo.", plugin, m.group(0)))
    if re.search(r"FAILED TO BIND TO PORT|Address already in use", text):
        add(_cause("port", "La porta è già occupata", "Un altro programma (o un altro server) usa la stessa porta.",
                   "Cambia la porta nelle impostazioni, o spegni l'altro server.", None,
                   re.search(r"[^\n]*(?:FAILED TO BIND TO PORT|Address already in use)[^\n]*", text).group(0)))
    if re.search(r"java\.lang\.OutOfMemoryError", text):
        add(_cause("heap", "Memoria di Java finita", "Il server ha usato tutta la memoria che gli hai dato.",
                   "Alza un po' la «Memoria massima», senza superare la RAM libera della macchina."))
    if re.search(r"Could not reserve enough space for object heap|Invalid maximum heap size|Cannot allocate memory", text):
        add(_cause("heapcfg", "Java non riesce a prendere la memoria richiesta", "La memoria impostata è più di quella disponibile.",
                   "Abbassa la «Memoria massima» nelle impostazioni."))
    if "You need to agree to the EULA" in text:
        add(_cause("eula", "Manca l'EULA", "Il file eula.txt non è accettato.", "Apri eula.txt dai File e scrivi eula=true."))
    if re.search(r"Unable to access jarfile|Invalid or corrupt jarfile|Error: Could not find or load main class", text):
        add(_cause("jar", "Il file del server manca o è rovinato", "Java non riesce ad aprire il .jar del server.",
                   "Controlla il nome del .jar nelle impostazioni, o riscaricalo dalla pagina Aggiornamenti."))
    if re.search(r"session\.lock|The server has crashed while loading the world|Failed to load level|Exception reading [^\n]*level\.dat", text):
        add(_cause("world", "Problema nel caricare il mondo", "Il mondo è bloccato da un'altra istanza o un file è rovinato.",
                   "Controlla che il server non sia acceso due volte; se il mondo è rovinato, ripristina un backup."))
    if re.search(r"Incompatible mods? (?:found|set)|Mod resolution failed", text):
        m = re.search(r"(?:Incompatible mods? (?:found|set)|Mod resolution failed)[^\n]*\n((?:[^\n]*\n){0,6})", text)
        add(_cause("mods", "Mod incompatibili", (m.group(1) if m else "").strip()[:600],
                   "Aggiorna o togli le mod indicate."))
    if re.search(r"The server has stopped responding|A single server tick took", text):
        dump = text[text.find("Server thread dump"):] if "Server thread dump" in text else text
        plugin = _culprit(dump[:8000], index)
        add(_cause("watchdog", "Il server si è bloccato", "Un tick è durato troppo e il controllo di sicurezza l'ha fermato."
                   + (f" Stava lavorando dentro {plugin['name']}." if plugin else ""),
                   ("Aggiorna o disattiva " + plugin["name"] + ".") if plugin else "Controlla il lag con spark e le impostazioni di distanza.",
                   plugin))
    if not causes and re.search(r"Exception in server tick loop|Encountered an unexpected exception", text):
        plugin = _culprit(text, index)
        add(_cause("exception", "Errore inatteso" + (f" in {plugin['name']}" if plugin else ""),
                   "Il server ha incontrato un errore che non ha saputo gestire.",
                   ("Aggiorna o disattiva " + plugin["name"] + ".") if plugin else "Leggi le righe qui sotto e cerca l'errore online.",
                   plugin, re.search(r"[^\n]*(?:Exception in server tick loop|Encountered an unexpected exception)[^\n]*", text).group(0)))
    return causes


def sources(s):
    """Da dove leggere, dal più recente: ultimo crash report, log di adesso, log della volta prima."""
    out = []
    cr = sorted(glob.glob(os.path.join(s["dir"], "crash-reports", "*.txt")), key=os.path.getmtime)
    if cr:
        out.append(("crash", cr[-1]))
    lp = servers.log_path(s)
    if os.path.isfile(lp):
        out.append(("console", lp))
    gz = sorted(glob.glob(os.path.join(s["dir"], "logs", "*.log.gz")), key=os.path.getmtime)
    if gz:
        out.append(("previous", gz[-1]))
    return out


def analyze(s, result=""):
    index = plugin_index(s)
    reports = []
    for kind, p in sources(s):
        mt = os.path.getmtime(p)
        key = (p, mt, result)
        if key not in _CACHE:
            text = _read(p)
            _CACHE[key] = diagnose(text, index, result if kind == "console" else "")
        if _CACHE[key]:
            reports.append({"source": kind, "file": os.path.relpath(p, s["dir"]) if p.startswith(s["dir"]) else os.path.basename(p),
                            "time": int(mt), "causes": _CACHE[key]})
    causes = []
    for r in sorted(reports, key=lambda r: -r["time"]):
        for c in r["causes"]:
            if all((c["kind"], (c["plugin"] or {}).get("file")) != (x["kind"], (x["plugin"] or {}).get("file")) for x in causes):
                causes.append(dict(c, time=r["time"], source=r["source"]))
    return {"causes": causes, "reports": reports, "checked": int(time.time())}


def latest_crash(s):
    """Per la pagina del server: va mostrato un crash?

    Sì se il server adesso è in crash, oppure se si è appena riacceso da solo dopo un crash (crash report
    scritto meno di 10 minuti prima dell'avvio). No se il server è ripartito bene dopo, o se l'avviso
    è stato chiuso."""
    st = servers.st(s["id"])
    state = servers.state_of(s)
    cr = sorted(glob.glob(os.path.join(s["dir"], "crash-reports", "*.txt")), key=os.path.getmtime)
    when = os.path.getmtime(cr[-1]) if cr else 0
    if state == "crashed":
        when = max(when, time.time() - 60)
    elif not when or when <= s.get("crash_dismissed", 0) or time.time() - when > 86400:
        return None
    elif st["active"] == "active":
        started = time.time() - st["uptime"]
        if not (started - 600 <= when) or st["uptime"] > 3600:
            return None
    elif state != "offline":
        return None
    if when <= s.get("crash_dismissed", 0):
        return None
    d = analyze(s, st.get("result", ""))
    return {"title": d["causes"][0]["title"], "count": len(d["causes"]), "time": d["causes"][0]["time"]} if d["causes"] else None
