"""Aggiornamenti: il file del server (anche a una nuova versione di Minecraft) e i plugin da Modrinth.

I file nuovi non sostituiscono mai quelli in uso: vengono preparati in <server>/.astral-update/ e messi al loro
posto all'avvio successivo (lo fa run.sh, quindi vale anche per i riavvii automatici di systemd). I file vecchi
finiscono in .astral-update/old/<data>/, così si può sempre tornare indietro a mano.
"""
import glob
import hashlib
import json
import os
import re
import shutil
import time
import urllib.parse
import urllib.request

import backups
import create
import jobs
import servers
import store

UPD = ".astral-update"
CHECK_EVERY = 6 * 3600
FIRST_CHECK = 300
MODRINTH = "https://api.modrinth.com/v2"
PLUGIN_LOADERS = ["paper", "spigot", "bukkit", "purpur"]
JAR_TYPES = ("paper", "purpur", "vanilla", "fabric", "soulshale")
SAFE_NAME = re.compile(r"[^\w.+-]")
_HASH = {}
_NEXT = {}          # id -> quando fare il prossimo controllo automatico


# ---------- utilità ----------
def has_plugins(s):
    # Soulshale supports native/WASM plugins and, optionally, Bukkit/Spigot/Paper jars
    # through its Open Bukkit Layer. Its plugins/ directory is managed like the other
    # plugin servers; the UI labels this integration as experimental.
    return s["type"] in ("paper", "purpur", "fabric", "custom", "forge", "neoforge", "velocity", "soulshale")


def plugdir(s):
    return os.path.join(s["dir"], "mods" if s["type"] in MOD_TYPES else "plugins")


def loaders(s):
    return LOADERS.get(s["type"], PLUGIN_LOADERS)


# In che ordine preferire le versioni di un plugin: su Paper la build «paper», non quella per Spigot
MOD_TYPES = ("fabric", "forge", "neoforge")
LOADERS = {"fabric": ["fabric"], "forge": ["forge"], "neoforge": ["neoforge", "forge"], "velocity": ["velocity"],
           "soulshale": ["paper", "spigot", "bukkit"]}
PREFER = {"fabric": ["fabric"], "forge": ["forge"], "neoforge": ["neoforge", "forge"], "velocity": ["velocity"], "paper": ["paper", "spigot", "bukkit"], "purpur": ["purpur", "paper", "spigot", "bukkit"],
          "spigot": ["spigot", "bukkit"], "bukkit": ["bukkit", "spigot"], "soulshale": ["paper", "spigot", "bukkit"]}


def prefer(s):
    return PREFER.get(s["type"], PLUGIN_LOADERS)


def best_version(s, vs):
    """Tra le versioni di Modrinth (più nuove prima) sceglie la più nuova con il loader più adatto al server."""
    pref = prefer(s)
    rank = lambda v: min((pref.index(x) for x in v.get("loaders", []) if x in pref), default=len(pref))  # noqa: E731
    newest = vs[0].get("date_published", "")[:10]
    # le build per loader diversi escono di solito insieme: guardo solo quelle degli ultimi 30 giorni dalla più nuova
    import datetime
    try:
        cut = (datetime.date.fromisoformat(newest) - datetime.timedelta(days=30)).isoformat()
    except ValueError:
        cut = ""
    recent = [v for v in vs if v.get("date_published", "")[:10] >= cut] or vs[:1]
    return min(enumerate(recent), key=lambda iv: (rank(iv[1]), iv[0]))[1]


def file_hash(p, algo):
    st = os.stat(p)
    key = (p, algo, st.st_mtime, st.st_size)
    if key not in _HASH:
        h = hashlib.new(algo)
        with open(p, "rb") as f:
            for chunk in iter(lambda: f.read(1 << 20), b""):
                h.update(chunk)
        _HASH[key] = h.hexdigest()
    return _HASH[key]


def _req(url, body=None, timeout=20):
    data = json.dumps(body).encode() if body is not None else None
    req = urllib.request.Request(url, data=data, headers={"User-Agent": store.USER_AGENT, "Accept": "application/json",
                                                           **({"Content-Type": "application/json"} if data else {})})
    with urllib.request.urlopen(req, timeout=timeout) as r:
        return json.loads(r.read().decode())


def _check(path, checks):
    for algo, want in (checks or {}).items():
        if algo in ("sha512", "sha256", "sha1", "md5") and want:
            if file_hash(path, algo) != want.lower():
                raise RuntimeError("Il file scaricato è rovinato (checksum diverso): riprova più tardi")
            return


def staging(s, *sub):
    d = os.path.join(s["dir"], UPD, *sub)
    os.makedirs(d, exist_ok=True)
    return d


def _fix_owner(s):
    if not store.DEMO:
        create.chown_tree(os.path.join(s["dir"], UPD), s["user"])


def running(s):
    return servers.st(s["id"])["active"] in ("active", "activating")


# ---------- il file del server ----------
def newest_build(kind, v, latest):
    """L'ultima build per la versione v. latest=False: solo build stabili."""
    if kind == "paper":
        try:
            builds = create.get_json(f"{create.PAPER3}/versions/{v}/builds", 600)
        except Exception:  # noqa: BLE001 - versione non (ancora) su Paper
            return None
        ok = [b for b in builds if latest or str(b.get("channel", "")).upper() in ("STABLE", "RECOMMENDED")]
        if not ok:
            return None
        b = max(ok, key=lambda b: b["id"])
        dl = b["downloads"]["server:default"]
        return {"version": v, "build": str(b["id"]), "url": dl["url"], "checks": dl.get("checksums") or {},
                "label": f"Paper {v} build {b['id']}" + ("" if str(b.get("channel")).upper() == "STABLE" else
                                                         f" ({str(b.get('channel')).lower()})")}
    if kind == "purpur":
        try:
            info = create.get_json(f"https://api.purpurmc.org/v2/purpur/{v}/latest", 600)
        except Exception:  # noqa: BLE001
            return None
        if info.get("result") not in (None, "SUCCESS"):
            return None
        b = str(info["build"])
        return {"version": v, "build": b, "url": f"https://api.purpurmc.org/v2/purpur/{v}/{b}/download",
                "checks": {"md5": info.get("md5", "")}, "label": f"Purpur {v} build {b}"}
    if kind == "vanilla":
        meta = next((x for x in create.get_json(create.MOJANG)["versions"] if x["id"] == v), None)
        if not meta:
            return None
        dl = create.get_json(meta["url"])["downloads"]["server"]
        return {"version": v, "build": v, "url": dl["url"], "checks": {"sha1": dl.get("sha1", "")},
                "label": f"Minecraft {v}"}
    if kind == "fabric":
        try:
            loader = next(x for x in create.get_json("https://meta.fabricmc.net/v2/versions/loader") if x.get("stable"))["version"]
            inst = next(x for x in create.get_json("https://meta.fabricmc.net/v2/versions/installer") if x.get("stable"))["version"]
        except (StopIteration, Exception):  # noqa: BLE001
            return None
        return {"version": v, "build": f"{loader}/{inst}", "checks": {},
                "url": f"https://meta.fabricmc.net/v2/versions/loader/{v}/{loader}/{inst}/server/jar",
                "label": f"Fabric {v} (loader {loader})"}
    return None


def can_update_jar(s):
    return s["type"] in JAR_TYPES and s["launch"] == "jar"


def target(s, mode=None):
    """Cosa installare: la build più nuova, o con mode='version' anche una versione di Minecraft più nuova."""
    if not can_update_jar(s):
        return None
    mode = mode or s["auto_update"]
    latest = s["update_mode"] == "latest"
    if s["type"] == "soulshale":
        import soulshale
        return soulshale.newest(s, jump=mode == "version")
    if mode == "version" and s["type"] != "fabric":   # con Fabric le mod vanno aggiornate a mano
        for nv in create.versions(s["type"]):
            if create._vkey(nv) <= create._vkey(s["version"]):
                break
            t = newest_build(s["type"], nv, latest)
            if t:
                return t
    return newest_build(s["type"], s["version"], latest)


def jar_available(s, mode=None):
    """La build da installare, oppure None se il server ha già quella giusta."""
    t = target(s, mode)
    if not t:
        return None
    pend = s.get("update_pending") or {}
    if pend.get("build") == t["build"] and pend.get("version") == t["version"]:
        return None
    local = os.path.join(s["dir"], s["jar"])
    algo, want = next(((a, h) for a, h in t["checks"].items() if h), (None, None))
    if store.DEMO:
        return None if s.get("jar_build") == t["build"] and s["version"] == t["version"] else t
    if algo and os.path.isfile(local):
        return None if file_hash(local, algo) == want.lower() else t
    return None if s.get("jar_build") == t["build"] and s["version"] == t["version"] else t


def _snap(s, why):
    try:
        import snapshot
        snapshot.make(s, why)
    except Exception:  # noqa: BLE001 - un punto di ripristino mancato non blocca l'aggiornamento
        import traceback
        traceback.print_exc()


def stage_jar(job, sid, t):
    s = servers.get(sid)
    _snap(s, "prima di " + t["label"])
    jump = t["version"] != s["version"]
    if jump:
        job.step(2, f"Backup prima di passare a Minecraft {t['version']}…")
        backups.create(job, sid, "prima-" + t["version"])
        need = create.java_needed(t["version"]) if s["type"] != "soulshale" else 0
        cur = next((j["major"] for j in create.javas() if j["path"] == os.path.realpath(s["java"])), 0)
        if not store.DEMO and need and cur < need:
            java = create.pick_java(need)
            if not java:
                create.install_java(job, need)
                java = create.pick_java(need)
            if not java:
                raise RuntimeError(f"Minecraft {t['version']} vuole Java {need}, che non sono riuscito a installare")
            s = servers.update(sid, java=java)
            servers.RUNNER.write(s)
    job.step(10, "Scarico " + t["label"] + "…")
    dest = os.path.join(staging(s, "server"), s["jar"])
    if store.DEMO:
        time.sleep(1.5)
        with open(dest, "wb") as f:
            f.write(b"x" * 60000)
    elif s["type"] == "soulshale":      # programma + soulshale-gnu ecc.: finiscono tutti accanto al server
        import soulshale
        soulshale.fetch(job, t["release"], staging(s, "server"), 10, 90)
    else:
        create.download(t["url"], dest, job, 10, 90)
        _check(dest, t["checks"])
    servers.update(sid, update_pending={"version": t["version"], "build": t["build"], "label": t["label"]})
    _fix_owner(s)
    if not running(s):
        apply_pending(servers.get(sid))
    job.step(100, ("Pronto: " if running(s) else "Installato: ") + t["label"])
    job["result"] = t["label"]
    return True


# ---------- plugin da Modrinth ----------
def plugin_files(s):
    d = plugdir(s)
    out = []
    for p in sorted(glob.glob(os.path.join(d, "*.jar")) + glob.glob(os.path.join(d, "*.jar.disabled"))):
        out.append({"file": os.path.basename(p), "size": os.path.getsize(p), "enabled": p.endswith(".jar")})
    return out


def _pending_names(s):
    add = os.path.join(s["dir"], UPD, "add")
    rem = os.path.join(s["dir"], UPD, "remove")
    return (set(os.listdir(add)) if os.path.isdir(add) else set(), set(os.listdir(rem)) if os.path.isdir(rem) else set())


def plugins(s, check=True):
    """Plugin installati, con il progetto Modrinth e l'eventuale aggiornamento."""
    lst = plugin_files(s)
    d = plugdir(s)
    by_hash = {}
    for p in lst:
        p["hash"] = file_hash(os.path.join(d, p["file"]), "sha1")
        by_hash[p["hash"]] = p
    adding, removing = _pending_names(s)
    if by_hash and check:
        hashes = list(by_hash)
        cur = _req(f"{MODRINTH}/version_files", {"hashes": hashes, "algorithm": "sha1"})
        # un loader alla volta, nell'ordine preferito: così su Paper si passa alla build «paper» se esiste
        upd, left = {}, list(hashes)
        for ld in prefer(s):
            if not left:
                break
            body = {"hashes": left, "algorithm": "sha1", "loaders": [ld]}
            if s["update_mode"] != "latest":
                body["game_versions"] = [s["version"]]
            got = _req(f"{MODRINTH}/version_files/update", body) or {}
            upd.update(got)
            left = [h for h in left if h not in got]
        ids = sorted({v["project_id"] for v in cur.values()})
        projects = {}
        if ids:
            q = urllib.parse.quote(json.dumps(ids))
            projects = {x["id"]: x for x in _req(f"{MODRINTH}/projects?ids={q}")}
        for h, p in by_hash.items():
            v = cur.get(h)
            if not v:
                continue
            pr = projects.get(v["project_id"], {})
            p["project"] = {"id": v["project_id"], "title": pr.get("title") or p["file"], "slug": pr.get("slug"),
                            "icon": pr.get("icon_url")}
            p["current"] = v["version_number"]
            n = upd.get(h)
            if n and n["id"] != v["id"] and n.get("date_published", "") >= v.get("date_published", ""):
                f = next((x for x in n["files"] if x.get("primary")), n["files"][0])
                p["latest"] = {"version": n["version_number"], "id": n["id"], "file": f["filename"],
                               "url": f["url"], "sha512": f["hashes"].get("sha512", "")}
    for p in lst:
        p["pending"] = p["file"] in removing
    return {"plugins": lst, "adding": sorted(adding), "dir": os.path.basename(d)}


def stage_plugin(s, old_file, url, new_file, sha512):
    new_file = SAFE_NAME.sub("_", os.path.basename(new_file))
    if not new_file.endswith(".jar"):
        raise ValueError("Il file scaricato non è un .jar")
    dest = os.path.join(staging(s, "add"), new_file)
    req = urllib.request.Request(url, headers={"User-Agent": store.USER_AGENT})
    with urllib.request.urlopen(req, timeout=60) as r, open(dest + ".part", "wb") as f:
        shutil.copyfileobj(r, f)
    os.replace(dest + ".part", dest)
    try:
        _check(dest, {"sha512": sha512})
    except RuntimeError:
        os.remove(dest)
        raise
    if old_file:
        open(os.path.join(staging(s, "remove"), SAFE_NAME.sub("_", old_file)), "w").close()
    _fix_owner(s)
    return new_file


def update_plugins(job, sid, only=None):
    s = servers.get(sid)
    job.step(5, "Controllo i plugin su Modrinth…")
    todo = [p for p in plugins(s)["plugins"] if p.get("latest") and p["enabled"] and not p["pending"]
            and (only is None or p["file"] in only)]
    if todo:
        _snap(s, "prima di aggiornare " + ", ".join(p["project"]["title"] for p in todo)[:100])
    done = []
    for i, p in enumerate(todo):
        job.step(10 + 85 * i / max(1, len(todo)), f"Scarico {p['project']['title']} {p['latest']['version']}…")
        lt = p["latest"]
        stage_plugin(s, p["file"], lt["url"], lt["file"], lt["sha512"])
        done.append(f"{p['project']['title']} {p['latest']['version']}")
    if done and not running(s):
        apply_pending(s)
    job.step(100, ("Aggiornati: " + ", ".join(done)) if done else "I plugin sono già aggiornati")
    job["result"] = done
    return bool(done)


def search(s, query, only_compatible=True, offset=0):
    facets = [["project_type:mod"] if s["type"] == "fabric" else ["project_type:plugin"],
              ["categories:" + x for x in loaders(s)]]
    if only_compatible and s["version"]:
        facets.append(["versions:" + s["version"]])
    q = urllib.parse.urlencode({"query": query, "limit": 20, "offset": int(offset), "facets": json.dumps(facets),
                                "index": "relevance" if query else "downloads"})
    r = _req(f"{MODRINTH}/search?{q}")
    return {"hits": [{"id": h["project_id"], "slug": h["slug"], "title": h["title"], "description": h["description"],
                      "downloads": h["downloads"], "icon": h.get("icon_url"), "author": h.get("author"),
                      "compatible": s["version"] in h.get("versions", [])} for h in r["hits"]],
            "total": r["total_hits"]}


def install(job, sid, project):
    s = servers.get(sid)
    if not re.match(r"^[\w-]{1,64}$", project):
        raise ValueError("Progetto non valido")
    job.step(10, "Cerco la versione giusta…")
    q = {"loaders": json.dumps(loaders(s))}
    vs = _req(f"{MODRINTH}/project/{project}/version?" + urllib.parse.urlencode({**q, "game_versions": json.dumps([s["version"]])}))
    if not vs:
        vs = _req(f"{MODRINTH}/project/{project}/version?" + urllib.parse.urlencode(q))
        if not vs:
            raise RuntimeError("Questo plugin non ha versioni per questo tipo di server")
    v = best_version(s, vs)
    _snap(s, "prima di installare " + project)
    f = next((x for x in v["files"] if x.get("primary")), v["files"][0])
    old = None
    for p in plugins(s)["plugins"]:   # già installato? allora lo sostituisce
        if p.get("project", {}).get("id") == v["project_id"]:
            old = p["file"]
    job.step(40, f"Scarico {f['filename']}…")
    name = stage_plugin(s, old, f["url"], f["filename"], f["hashes"].get("sha512", ""))
    if not running(s):
        apply_pending(s)
    job.step(100, f"{name} installato" + (": si attiva al prossimo riavvio" if running(s) else ""))
    job["result"] = name


def toggle(s, name):
    d = plugdir(s)
    if "/" in name or "\\" in name or not re.search(r"\.jar(\.disabled)?$", name):
        raise ValueError("Nome del file non valido")
    p = os.path.join(d, name)
    if not os.path.isfile(p):
        raise FileNotFoundError("Plugin non trovato")
    new = p[:-len(".disabled")] if p.endswith(".disabled") else p + ".disabled"
    os.replace(p, new)
    return os.path.basename(new)


# ---------- messa in opera (uguale a quello che fa run.sh) ----------
SHELL_APPLY = r'''U={upd}
if [ -d "$U" ]; then
  T="$U/old/$(date +%Y-%m-%d_%H-%M-%S)"
  for f in "$U"/remove/*; do [ -e "$f" ] || continue; n=$(basename "$f"); mkdir -p "$T"; [ -e {pd}/"$n" ] && mv -f {pd}/"$n" "$T/"; rm -f "$f"; done
  for f in "$U"/add/*.jar; do [ -e "$f" ] || continue; mkdir -p {pd}; mv -f "$f" {pd}/; done
  for f in "$U"/server/*; do [ -e "$f" ] || continue; n=$(basename "$f"); mkdir -p "$T"; [ -e "$n" ] && mv -f "$n" "$T/"; mv -f "$f" "$n"; done
fi
'''


def shell_apply(s):
    return SHELL_APPLY.format(upd=UPD, pd=os.path.basename(plugdir(s)))


def apply_pending(s):
    """Mette al loro posto i file preparati. Solo a server spento."""
    base = os.path.join(s["dir"], UPD)
    if not os.path.isdir(base):
        return
    old = os.path.join(base, "old", time.strftime("%Y-%m-%d_%H-%M-%S"))
    pd = plugdir(s)
    for n in os.listdir(os.path.join(base, "remove")) if os.path.isdir(os.path.join(base, "remove")) else []:
        if os.path.exists(os.path.join(pd, n)):
            os.makedirs(old, exist_ok=True)
            shutil.move(os.path.join(pd, n), os.path.join(old, n))
        os.remove(os.path.join(base, "remove", n))
    for n in os.listdir(os.path.join(base, "add")) if os.path.isdir(os.path.join(base, "add")) else []:
        if n.endswith(".jar"):
            os.makedirs(pd, exist_ok=True)
            os.replace(os.path.join(base, "add", n), os.path.join(pd, n))
    for n in os.listdir(os.path.join(base, "server")) if os.path.isdir(os.path.join(base, "server")) else []:
        if os.path.exists(os.path.join(s["dir"], n)):
            os.makedirs(old, exist_ok=True)
            shutil.move(os.path.join(s["dir"], n), os.path.join(old, n))
        os.replace(os.path.join(base, "server", n), os.path.join(s["dir"], n))
    _fix_owner(s)
    reconcile(s)


def reconcile(s):
    """Quando run.sh ha messo al suo posto il nuovo file del server, aggiorna versione e build nel pannello."""
    pend = s.get("update_pending")
    sd = os.path.join(s["dir"], UPD, "server")
    if pend and not (os.path.isdir(sd) and os.listdir(sd)):
        servers.update(s["id"], version=pend["version"], jar_build=pend["build"], update_pending=None)
        import notify
        notify.event(servers.get(s["id"]), "update", f"Installato {pend['label']}")
    olds = sorted(glob.glob(os.path.join(s["dir"], UPD, "old", "*")))
    for o in olds[:-5]:                     # tiene solo le ultime 5 copie dei file vecchi
        shutil.rmtree(o, ignore_errors=True)


def pending_summary(s):
    adding, removing = _pending_names(s)
    return {"jar": s.get("update_pending"), "plugins": sorted(adding)}


# ---------- controllo automatico ----------
def auto_check(job, sid):
    s = servers.get(sid)
    changed = False
    if s["auto_update"] != "off":
        t = jar_available(s)
        if t:
            changed = stage_jar(job, sid, t) or changed
    if s["auto_plugins"] and has_plugins(s):
        changed = update_plugins(job, sid) or changed
    s = servers.get(sid)
    if changed and running(s) and s["update_restart"]:
        job.step(100, "Aggiornamenti pronti: riavvio il server")
        servers.power(s, "restart", warn=True, user="aggiornamenti")
    elif not changed:
        job.step(100, "Tutto aggiornato")


def loop():
    while True:
        now = time.time()
        for s in servers.all_servers():
            try:
                reconcile(s)
                if s["auto_update"] == "off" and not s["auto_plugins"]:
                    continue
                nxt = _NEXT.setdefault(s["id"], now + FIRST_CHECK)
                if now >= nxt and not jobs.busy(s["id"]):
                    _NEXT[s["id"]] = now + CHECK_EVERY
                    jobs.start("update", s["id"], "aggiornamenti", lambda j, sid=s["id"]: auto_check(j, sid),
                               "Aggiornamenti automatici")
            except Exception:  # noqa: BLE001
                import traceback
                traceback.print_exc()
        time.sleep(60)
