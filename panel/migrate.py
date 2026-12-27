"""Migrazione di un server verso un altro tipo (Paper, Purpur, Vanilla, Fabric, Forge, NeoForge, Soulshale).

Non tocca il server di partenza: ne crea uno nuovo e ci porta solo quello che è compatibile
(mondo, whitelist, op, ban, server.properties e, quando il tipo lo permette, plugin o mod).
Prima di partire `plan()` dice cosa verrà copiato, cosa no e cosa può dare problemi.
"""
import os
import shutil
import time

import create
import mc
import servers
import store

TARGETS = ("paper", "purpur", "vanilla", "fabric", "forge", "neoforge", "soulshale")
FAMILY = {"paper": "bukkit", "purpur": "bukkit", "vanilla": "vanilla", "fabric": "fabric", "forge": "forge",
          "neoforge": "neoforge", "soulshale": "soulshale"}
LABEL = {"paper": "Paper", "purpur": "Purpur", "vanilla": "Vanilla", "fabric": "Fabric", "forge": "Forge",
         "neoforge": "NeoForge", "soulshale": "Soulshale", "custom": "Importato"}
# file di gioco comuni a tutti i tipi: si portano sempre
PLAIN_FILES = ["server.properties", "whitelist.json", "ops.json", "banned-players.json", "banned-ips.json",
               "usercache.json", "server-icon.png"]
# configurazioni di Spigot/Paper/Purpur: valgono tra server della stessa famiglia
BUKKIT_FILES = ["bukkit.yml", "spigot.yml", "commands.yml", "permissions.yml", "help.yml", "paper.yml"]
BUKKIT_DIRS = ["plugins", "config"]
MOD_DIRS = ["mods", "config", "defaultconfigs", "kubejs", "scripts"]
SKIP_NAMES = {"session.lock"}


def _v(x):
    return create._vkey(x or "0")


def bukkit_layout(kind, mcv):
    """Paper e Purpur prima della 26.1 tengono Nether ed End in cartelle a parte (world_nether, world_the_end)."""
    return kind in ("paper", "purpur") and bool(mcv) and _v(mcv) < [26, 1]


def family_of(s):
    """Famiglia del server di partenza; per i server importati la deduco dai file."""
    if s["type"] in FAMILY:
        return FAMILY[s["type"]]
    d = s["dir"]
    if os.path.isdir(os.path.join(d, "mods")):
        return "mods"           # mod di un loader che non conosco
    if os.path.isdir(os.path.join(d, "plugins")) or os.path.isfile(os.path.join(d, "spigot.yml")):
        return "bukkit"
    return "vanilla"


def _worlds(d, level):
    """(principale, nether, end): cartelle del mondo, con i nomi relativi a d, se esistono."""
    exists = lambda rel: os.path.isdir(os.path.join(d, rel))  # noqa: E731
    main = level if exists(level) else None
    return main, (f"{level}_nether" if exists(f"{level}_nether") else None), (f"{level}_the_end" if exists(f"{level}_the_end") else None)


def _extra_worlds(d, level):
    """Altre cartelle con un level.dat (mondi aggiuntivi), a parte il principale e i suoi Nether/End."""
    out = []
    for n in sorted(os.listdir(d)):
        p = os.path.join(d, n)
        if os.path.isfile(os.path.join(p, "level.dat")) and n not in (level, f"{level}_nether", f"{level}_the_end"):
            out.append(n)
    return out


def _soulshale_native(d, level):
    return os.path.isfile(os.path.join(d, level, "soulshale", "format"))


def plan(s, kind, version):
    """Cosa succederebbe migrando s verso kind/version. Ritorna {ok, blockers, warnings, copy, skip, ...}."""
    if kind not in TARGETS:
        raise ValueError("Non si può migrare verso questo tipo di server")
    if s["type"] == "velocity":
        raise ValueError("Velocity è un proxy, non un server di gioco: non ha un mondo da migrare")
    d = s["dir"]
    props = mc.read_props(d)
    level = props.get("level-name") or "world"
    src_fam, dst_fam = family_of(s), FAMILY[kind]
    src_mc = s["version"] or ""
    dst_mc = version
    if kind == "soulshale":
        import soulshale
        try:
            dst_mc = soulshale.find(version)["mc"]
        except Exception:  # noqa: BLE001
            if not store.DEMO:
                raise
            dst_mc = version.split("+mc")[-1]
    out = {"from": {"type": s["type"], "label": LABEL.get(s["type"], s["type"]), "version": src_mc},
           "to": {"type": kind, "label": LABEL[kind], "version": dst_mc},
           "blockers": [], "warnings": [], "copy": [], "skip": []}
    bl, wa, cp, sk = out["blockers"], out["warnings"], out["copy"], out["skip"]

    main, nether, end = _worlds(d, level)
    if not main:
        bl.append(f"Non trovo la cartella del mondo «{level}»: il server non è mai partito?")
    if src_mc and dst_mc and _v(dst_mc) < _v(src_mc):
        bl.append(f"Minecraft {dst_mc} è più vecchio di {src_mc}: un mondo non può tornare a una versione precedente. "
                  "Scegli una versione uguale o più nuova.")
    if not src_mc:
        wa.append("Non so con quale versione di Minecraft girava questo server: controlla che quella scelta non sia più vecchia.")
    if s["type"] == "soulshale" and main and _soulshale_native(d, level) and kind != "soulshale":
        bl.append("Il mondo è nel formato nativo di Soulshale, che gli altri server non leggono. "
                  "Convertilo prima in Anvil (con «soulshale convert --to anvil», a server spento) e riprova.")

    # mondo
    if main:
        cp.append(f"Mondo «{level}»")
        if nether or end:
            cp.append("Nether ed End" + (" (rimessi nella cartella del mondo)" if not bukkit_layout(kind, dst_mc) else ""))
        extra = _extra_worlds(d, level)
        if extra:
            cp.append("Altri mondi: " + ", ".join(extra))
    if src_mc and dst_mc and _v(dst_mc)[:2] != _v(src_mc)[:2]:
        wa.append(f"Il mondo passa da Minecraft {src_mc} a {dst_mc}: il server lo aggiorna al primo avvio e poi non si torna "
                  "indietro (il server di partenza resta com'è, e puoi sempre fare un backup).")
    if kind == "soulshale" and src_mc and _v(src_mc) < [26, 1]:
        wa.append("Soulshale consiglia di aprire una volta con il server 26.3 i mondi precedenti alla 26.1, prima di usarli.")

    # file di gioco
    present = [f for f in PLAIN_FILES if os.path.isfile(os.path.join(d, f))]
    if present:
        cp.append("Impostazioni e giocatori: " + ", ".join(present))

    # plugin, mod e configurazioni
    has_plugins = os.path.isdir(os.path.join(d, "plugins"))
    has_mods = os.path.isdir(os.path.join(d, "mods"))
    if kind == "soulshale" and src_fam == "bukkit":
        cp.append("Plugin Java e configurazioni: verranno avviati tramite Open Bukkit Layer (beta).")
        wa.append("Open Bukkit Layer è beta: ogni plugin Paper/Spigot può avere funzioni non compatibili; prova la copia prima di spostare i giocatori.")
    elif dst_fam == "bukkit" and src_fam == "bukkit":
        cp.append("Plugin e configurazioni (plugins, bukkit.yml, spigot.yml, config)")
        wa.append("I plugin si portano così come sono: se cambia la versione di Minecraft, controlla che siano aggiornati.")
    elif dst_fam in ("fabric", "forge", "neoforge") and src_fam == dst_fam:
        cp.append("Mod e configurazioni (mods, config)")
        wa.append("Le mod si portano così come sono: se cambia la versione di Minecraft, controlla che siano aggiornate.")
    else:
        if has_plugins:
            sk.append("Plugin (plugins): " + (
                "Soulshale ha i suoi plugin; quelli Paper/Spigot girano solo con uno strato opzionale e non tutti" if kind == "soulshale"
                else "funzionano solo su Paper, Purpur e Soulshale"))
        if has_mods:
            sk.append("Mod (mods): sono legate al loader (Fabric, Forge, NeoForge) e alla versione, non si possono spostare")
        if src_fam in ("bukkit", "soulshale") and dst_fam != src_fam:
            sk.append("Configurazioni specifiche del vecchio server (paper, spigot, soulshale.toml…)")
        if has_mods and main:
            wa.append("Il mondo può contenere blocchi e oggetti delle mod: senza di esse spariscono o danno errori.")
        if has_plugins and main and src_fam == "bukkit":
            wa.append("Dati dei plugin (economia, protezioni, case…) non migrano: sul nuovo server ripartono da zero.")
    if kind == "soulshale":
        wa.append("I mondi vengono creati in formato Anvil, così gli strumenti del pannello continuano a funzionare.")
    if kind == "soulshale" and src_fam == "bukkit":
        cp.append("Configurazioni Paper/Spigot/Bukkit: Soulshale importa al primo avvio ogni impostazione con un equivalente nativo.")
        wa.append("Nel log del primo avvio Soulshale elenca le impostazioni Paper senza equivalente e i valori che non può importare.")
    if kind == "soulshale":
        wa.append("Il mondo Paper esistente mantiene il suo formato; i mondi nuovi seguono storage.world-format in soulshale.toml.")
    out["ok"] = not bl
    return out


# ---------- esecuzione ----------
class _Scaled:
    """Fa vedere a create.create() solo un pezzo della barra di avanzamento."""

    def __init__(self, job, lo, hi):
        self.job, self.lo, self.hi, self.result = job, lo, hi, None

    def step(self, progress=None, msg=None):
        self.job.step(None if progress is None else self.lo + (self.hi - self.lo) * progress / 100, msg)

    def __setitem__(self, k, v):
        if k == "result":
            self.result = v

    def __getitem__(self, k):
        return self.job[k]


def _copy(src, dst):
    os.makedirs(os.path.dirname(dst), exist_ok=True)
    shutil.copy2(src, dst)


def _tree(src, dst, skip_top=(), counter=None):
    """Copia una cartella (anche gli attributi), senza i file di lock e le cartelle skip_top; aggiorna counter."""
    for r, dirs, names in os.walk(src):
        rel = os.path.relpath(r, src)
        dirs[:] = [x for x in dirs if not (rel == "." and x in skip_top)]
        for n in names:
            if n in SKIP_NAMES or n.endswith(".lock"):
                continue
            try:
                _copy(os.path.join(r, n), os.path.join(dst, rel, n) if rel != "." else os.path.join(dst, n))
            except OSError:
                continue
            if counter is not None:
                counter(os.path.getsize(os.path.join(r, n)))


def _size(path):
    tot = 0
    for r, _d, names in os.walk(path):
        for n in names:
            try:
                tot += os.path.getsize(os.path.join(r, n))
            except OSError:
                pass
    return tot


def run(job, sid, user, kind, version, name="", mem="", start=False):
    s = servers.get(sid)
    pl = plan(s, kind, version)
    if not pl["ok"]:
        raise ValueError(" ".join(pl["blockers"]))
    d = s["dir"]
    props = mc.read_props(d)
    level = props.get("level-name") or "world"
    src_fam, dst_fam = family_of(s), FAMILY[kind]
    dst_mc = pl["to"]["version"]
    name = (name or f"{s['name']} ({LABEL[kind]})").strip()[:40]
    if servers.st(sid)["active"] == "active":
        job.step(1, "Salvo il mondo…")
        try:
            servers.send(s, "save-all flush")
            time.sleep(4)
        except Exception:  # noqa: BLE001
            pass

    # 1. il nuovo server (scarica il file, installa Java o il loader)
    scaled = _Scaled(job, 2, 40)
    create.create(scaled, {"name": name, "type": kind, "version": version, "mem": mem or s["mem"], "eula": True,
                           "max_players": int(props.get("max-players") or 10), "motd": props.get("motd") or s["name"],
                           "start": False}, user)
    nid = scaled.result
    n = servers.get(nid)
    nd = n["dir"]

    # 2. i dati
    todo = _size(os.path.join(d, level)) if os.path.isdir(os.path.join(d, level)) else 1
    todo += sum(_size(os.path.join(d, x)) for x in ("plugins", "mods", "config") if os.path.isdir(os.path.join(d, x)))
    done = [0]

    def tick(nbytes):
        done[0] += nbytes
        job.step(42 + 50 * min(1, done[0] / max(1, todo)), f"Copio… {done[0] // 1048576} di {todo // 1048576} MB")

    main, nether, end = _worlds(d, level)
    split = bukkit_layout(kind, dst_mc)
    # il mondo principale, con le cartelle dei Nether/End a seconda di come le vuole il server di arrivo
    skip_main = ("DIM-1", "DIM1") if split else ()
    if main:
        _tree(os.path.join(d, main), os.path.join(nd, level), skip_main, tick)
    for sub, dim, folder in (("nether", "DIM-1", nether), ("end", "DIM1", end)):
        suffix = "_nether" if sub == "nether" else "_the_end"
        if folder:                               # il server di partenza li teneva a parte
            src = os.path.join(d, folder, dim)
            if os.path.isdir(src):
                dst = os.path.join(nd, level + suffix, dim) if split else os.path.join(nd, level, dim)
                shutil.rmtree(dst, ignore_errors=True)
                _tree(src, dst, (), tick)
        elif split and os.path.isdir(os.path.join(d, level, dim)):   # dentro il mondo: li metto a parte
            _tree(os.path.join(d, level, dim), os.path.join(nd, level + suffix, dim), (), tick)
    for w in _extra_worlds(d, level):
        _tree(os.path.join(d, w), os.path.join(nd, w), (), tick)

    # giocatori, ban, whitelist, impostazioni
    for f in PLAIN_FILES:
        if f != "server.properties" and os.path.isfile(os.path.join(d, f)):
            _copy(os.path.join(d, f), os.path.join(nd, f))
    keep = {k: v for k, v in props.items() if k not in ("server-port", "enable-rcon", "rcon.port", "rcon.password")}
    mc.write_props(nd, dict(keep, **{"server-port": n["port"], "level-name": level, "enable-rcon": "false"}))

    # plugin o mod, solo tra tipi compatibili
    if dst_fam == "bukkit" and src_fam == "bukkit":
        for x in BUKKIT_DIRS:
            if os.path.isdir(os.path.join(d, x)):
                _tree(os.path.join(d, x), os.path.join(nd, x), ("BlueMap",) if x == "plugins" else (), tick)
        for f in BUKKIT_FILES:
            if os.path.isfile(os.path.join(d, f)):
                _copy(os.path.join(d, f), os.path.join(nd, f))
    elif kind == "soulshale" and src_fam == "bukkit":
        if os.path.isdir(os.path.join(d, "plugins")):
            _tree(os.path.join(d, "plugins"), os.path.join(nd, "plugins"), (), tick)
    elif dst_fam in ("fabric", "forge", "neoforge") and src_fam == dst_fam:
        for x in MOD_DIRS:
            if os.path.isdir(os.path.join(d, x)):
                _tree(os.path.join(d, x), os.path.join(nd, x), (), tick)

    # Soulshale imports equivalent Paper settings only on its first start in a
    # Bukkit/Paper folder. create() writes an initial TOML, so remove that file
    # in this migration and carry over only the server configuration sources.
    if kind == "soulshale" and src_fam == "bukkit":
        try:
            os.remove(os.path.join(nd, "soulshale.toml"))
        except FileNotFoundError:
            pass
        for f in BUKKIT_FILES:
            src = os.path.join(d, f)
            if os.path.isfile(src):
                _copy(src, os.path.join(nd, f))
        cfg = os.path.join(d, "config")
        if os.path.isdir(cfg):
            for f in os.listdir(cfg):
                if f.startswith("paper-") and f.endswith(".yml"):
                    src = os.path.join(cfg, f)
                    if os.path.isfile(src):
                        _copy(src, os.path.join(nd, "config", f))

    # il nuovo server resta spento e con un nome che dice da dove viene
    job.step(94, "Rifinisco…")
    if not store.DEMO:
        create.chown_tree(nd, n["user"])
    servers.update(nid, autostart=False, quick=s["quick"], welcome=s["welcome"],
                   welcome_first=s["welcome_first"], backups_keep=s["backups_keep"], migrated_from=sid)
    report = ["Migrazione da " + f"{pl['from']['label']} {pl['from']['version']} a {pl['to']['label']} {pl['to']['version']}",
              "Server di partenza: " + s["name"] + " (non modificato)", "", "Copiato:"] + ["  - " + x for x in pl["copy"]] + \
             ["", "Non copiato:"] + ["  - " + x for x in pl["skip"]] + ["", "Attenzione:"] + ["  - " + x for x in pl["warnings"]]
    with open(os.path.join(nd, "migrazione.txt"), "w", encoding="utf-8") as f:
        f.write("\n".join(report) + "\n")
    job["result"] = nid
    if start:
        servers.power(servers.get(nid), "start", user=user)
    job.step(100, f"Migrazione finita: «{name}» sulla porta {n['port']}. Il server originale è rimasto com'era.")
