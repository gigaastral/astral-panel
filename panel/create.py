"""Creazione dei server: versioni, download dei .jar, Java."""
import glob
import json
import os
import re
import shutil
import subprocess
import time
import urllib.error
import urllib.request

import mc
import servers
import store

TYPES = {
    "paper": "Paper (consigliato: veloce, supporta i plugin)",
    "vanilla": "Vanilla (quello ufficiale di Mojang)",
    "fabric": "Fabric (per le mod)",
    "purpur": "Purpur (Paper con più opzioni)",
    "forge": "Forge (per le mod)",
    "neoforge": "NeoForge (per le mod, successore di Forge)",
    "soulshale": "Soulshale (in Rust: pochissima RAM e CPU, senza Java)",
    "velocity": "Velocity (proxy: collega più server)",
}
_CACHE = {}


def get_json(url, ttl=3600):
    hit = _CACHE.get(url)
    if hit and time.time() - hit[0] < ttl:
        return hit[1]
    req = urllib.request.Request(url, headers={"User-Agent": store.USER_AGENT, "Accept": "application/json"})
    with urllib.request.urlopen(req, timeout=20) as r:
        data = json.loads(r.read().decode())
    _CACHE[url] = (time.time(), data)
    return data


def _vkey(v):
    return [int(x) if x.isdigit() else 0 for x in re.split(r"[.\-]", v)]


MOJANG = "https://piston-meta.mojang.com/mc/game/version_manifest_v2.json"
PAPER3 = "https://fill.papermc.io/v3/projects/paper"
PAPER2 = "https://api.papermc.io/v2/projects/paper"
VELOCITY3 = "https://fill.papermc.io/v3/projects/velocity"
FORGE_PROMOS = "https://files.minecraftforge.net/net/minecraftforge/forge/promotions_slim.json"
NEO_VERSIONS = "https://maven.neoforged.net/api/maven/versions/releases/net/neoforged/neoforge"


def _neo_versions():
    return [v for v in get_json(NEO_VERSIONS)["versions"] if re.match(r"^\d+\.\d+\.\d+$", v)]   # niente beta/alpha


def _neo_mc(v):
    """Versione di Minecraft di una build di NeoForge: 21.1.172 -> 1.21.1, 20.4.237 -> 1.20.4, 21.0.5 -> 1.21."""
    a, b, _ = (int(x) for x in v.split("."))
    if a >= 26:                      # dalla 26.x Minecraft non ha più il prefisso «1.»
        return f"{a}.{b}"
    return f"1.{a}" + (f".{b}" if b else "")


def loader_version(kind, mcv):
    """La build di Forge/NeoForge da installare per Minecraft mcv: la consigliata (o l'ultima)."""
    if kind == "forge":
        promos = get_json(FORGE_PROMOS)["promos"]
        v = promos.get(f"{mcv}-recommended") or promos.get(f"{mcv}-latest")
        if not v:
            raise ValueError(f"Forge non è disponibile per Minecraft {mcv}")
        return v
    cands = [v for v in _neo_versions() if _neo_mc(v) == mcv]
    if not cands:
        raise ValueError(f"NeoForge non è disponibile per Minecraft {mcv}")
    return max(cands, key=_vkey)


def install_loader(job, d, kind, mcv, java, mem):
    """Forge o NeoForge in d: ritorna (jar, launch). Si avvia con lo script run.sh creato dall'installer."""
    import modpack
    lv = loader_version(kind, mcv)
    if kind == "forge":
        fv = f"{mcv}-{lv}"
        modpack._run_installer(job, d, java, f"https://maven.minecraftforge.net/net/minecraftforge/forge/{fv}/forge-{fv}-installer.jar",
                               "forge-installer.jar")
    else:
        modpack._run_installer(job, d, java, f"https://maven.neoforged.net/releases/net/neoforged/neoforge/{lv}/neoforge-{lv}-installer.jar",
                               "neoforge-installer.jar")
    with open(os.path.join(d, "user_jvm_args.txt"), "w") as fh:
        fh.write(f"# Memoria scelta in Astral Panel\n-Xms{mem}\n-Xmx{mem}\n")
    if os.path.isfile(os.path.join(d, "run.sh")):
        return "server.jar", "script"
    jars = [x for x in os.listdir(d) if x.startswith("forge-") and x.endswith(".jar") and "installer" not in x]
    if not jars:
        raise RuntimeError("Non trovo il file di Forge da avviare")
    return sorted(jars, key=len)[0], "jar"


def versions(kind):
    if kind == "vanilla":
        return [v["id"] for v in get_json(MOJANG)["versions"] if v["type"] == "release"]
    if kind == "paper":
        try:
            vs = get_json(PAPER3)["versions"]
            flat = [v for group in vs.values() for v in group] if isinstance(vs, dict) else list(vs)
        except Exception:  # noqa: BLE001 - ripiego sulla vecchia API
            flat = get_json(PAPER2)["versions"]
        return sorted({v for v in flat if re.match(r"^[\d.]+$", v)}, key=_vkey, reverse=True)
    if kind == "purpur":
        return sorted(get_json("https://api.purpurmc.org/v2/purpur")["versions"], key=_vkey, reverse=True)
    if kind == "soulshale":
        import soulshale
        return soulshale.versions()
    if kind == "forge":
        promos = get_json(FORGE_PROMOS)["promos"]
        return sorted({k.rsplit("-", 1)[0] for k in promos if re.match(r"^[\d.]+-(latest|recommended)$", k)},
                      key=_vkey, reverse=True)
    if kind == "neoforge":
        return sorted({mc for mc in (_neo_mc(v) for v in _neo_versions()) if mc}, key=_vkey, reverse=True)
    if kind == "velocity":
        vs = get_json(VELOCITY3)["versions"]
        flat = [v for group in vs.values() for v in group] if isinstance(vs, dict) else list(vs)
        return sorted(set(flat), key=lambda v: ("SNAPSHOT" not in v.upper(), _vkey(v)), reverse=True)
    if kind == "fabric":
        return [v["version"] for v in get_json("https://meta.fabricmc.net/v2/versions/game") if v.get("stable")]
    raise ValueError("Tipo di server sconosciuto")


def download_url(kind, v):
    if kind == "vanilla":
        meta = next(x for x in get_json(MOJANG)["versions"] if x["id"] == v)
        return get_json(meta["url"])["downloads"]["server"]["url"]
    if kind == "paper":
        try:
            builds = get_json(f"{PAPER3}/versions/{v}/builds", 600)
            stable = [b for b in builds if b.get("channel", "").upper() == "STABLE"] or builds
            b = max(stable, key=lambda b: b["id"])
            return b["downloads"]["server:default"]["url"]
        except Exception:  # noqa: BLE001
            b = get_json(f"{PAPER2}/versions/{v}/builds", 600)["builds"][-1]
            return f"{PAPER2}/versions/{v}/builds/{b['build']}/downloads/{b['downloads']['application']['name']}"
    if kind == "purpur":
        return f"https://api.purpurmc.org/v2/purpur/{v}/latest/download"
    if kind == "velocity":
        builds = get_json(f"{VELOCITY3}/versions/{v}/builds", 600)
        b = max(builds, key=lambda b: b["id"])
        return b["downloads"]["server:default"]["url"]
    if kind == "fabric":
        loader = next(x for x in get_json("https://meta.fabricmc.net/v2/versions/loader") if x.get("stable"))["version"]
        inst = next(x for x in get_json("https://meta.fabricmc.net/v2/versions/installer") if x.get("stable"))["version"]
        return f"https://meta.fabricmc.net/v2/versions/loader/{v}/{loader}/{inst}/server/jar"
    raise ValueError("Tipo di server sconosciuto")


def java_needed(v):
    """Versione di Java richiesta da Minecraft v (dal manifest di Mojang)."""
    try:
        meta = next(x for x in get_json(MOJANG)["versions"] if x["id"] == v)
        return int(get_json(meta["url"])["javaVersion"]["majorVersion"])
    except Exception:  # noqa: BLE001
        k = _vkey(v)
        return (25 if k[:1] and k[0] >= 26 else 21 if k[:3] >= [1, 20, 5] else 17 if k[:2] >= [1, 18]
                else 16 if k[:2] >= [1, 17] else 8)


def javas():
    found = {}
    cands = glob.glob("/usr/lib/jvm/*/bin/java") + glob.glob("/opt/java/*/bin/java") + [shutil.which("java") or ""]
    for p in filter(None, cands):
        rp = os.path.realpath(p)
        if rp in found.values() or not os.access(rp, os.X_OK):
            continue
        try:
            out = subprocess.run([rp, "-version"], capture_output=True, text=True, timeout=10).stderr
            m = re.search(r'version "(\d+)(?:\.(\d+))?', out)
            major = int(m.group(1)) if m and m.group(1) != "1" else int(m.group(2)) if m else 0
        except (OSError, subprocess.SubprocessError, ValueError):
            continue
        found[major] = rp
    return [{"major": k, "path": v} for k, v in sorted(found.items(), reverse=True)]


def pick_java(major):
    js = javas()
    # Minecraft fino alla 1.16 vuole proprio Java 8: con le Java nuove (soprattutto Forge) non parte
    exact = [j for j in js if j["major"] == major]
    if exact:  # la Java esatta che chiede Mojang, se c'è
        return exact[0]["path"]
    ok = [j for j in js if (j["major"] == 8 if major <= 8 else j["major"] >= major)]
    return min(ok, key=lambda j: j["major"])["path"] if ok else None


def _java_home(path):
    """Cartella di una Java: /usr/lib/jvm/java-17-openjdk/bin/java -> /usr/lib/jvm/java-17-openjdk"""
    home = os.path.dirname(os.path.dirname(os.path.realpath(path)))
    return home[:-4] if home.endswith("/jre") else home  # Java 8: .../jre/bin/java


def java_users(path):
    """Nomi dei server che usano questa Java (anche chi ha «java» e la prende dal sistema)."""
    home = _java_home(path)
    out = []
    for s in servers.all_servers():
        j = s.get("java") or "java"
        j = shutil.which(j) or j
        try:
            if _java_home(j) == home:
                out.append(s["name"])
        except OSError:
            pass
    return out


def remove_java(job, path):
    known = {j["path"]: j["major"] for j in javas()}
    if path not in known:
        raise ValueError("Questa Java non è tra quelle installate")
    major, home = known[path], _java_home(path)
    parent = os.path.dirname(home)
    if parent not in ("/usr/lib/jvm", "/opt/java") or not os.path.basename(home):
        raise ValueError("Questa Java non è in una cartella che il pannello può togliere")
    users = java_users(path)
    if users:
        raise ValueError(f"Java {major} la usano: {', '.join(users)}. Cambia la Java nelle loro impostazioni prima di toglierla.")
    job.step(20, f"Disinstallo Java {major}…")
    pkg = None
    if shutil.which("pacman"):
        r = subprocess.run(["pacman", "-Qqo", path], capture_output=True, text=True, timeout=60)
        if not r.returncode and r.stdout.strip():
            pkg = r.stdout.split()[0]
            r = subprocess.run(["pacman", "-Rs", "--noconfirm", pkg], capture_output=True, text=True, timeout=600)
            if r.returncode:
                raise RuntimeError(f"pacman non può togliere {pkg}: {(r.stderr or r.stdout).strip()[-250:]}")
    elif shutil.which("dpkg"):
        r = subprocess.run(["dpkg", "-S", os.path.realpath(path)], capture_output=True, text=True, timeout=60)
        if not r.returncode and ":" in r.stdout:
            pkg = r.stdout.split(":")[0].strip()
            env = dict(os.environ, DEBIAN_FRONTEND="noninteractive")
            r = subprocess.run(["apt-get", "remove", "-y", "-qq", pkg], capture_output=True, text=True, timeout=600, env=env)
            if r.returncode:
                raise RuntimeError(f"apt non può togliere {pkg}: {r.stderr.strip()[-250:]}")
    if not pkg:  # installata a mano o da Temurin: tolgo la sua cartella
        shutil.rmtree(home)
    if os.path.exists(os.path.realpath(path)):
        raise RuntimeError(f"Java {major} è ancora presente in {home}")
    job.step(100, f"Java {major} disinstallato")


def _has_java(major):
    return any(j["major"] == major for j in javas())


def install_temurin(job, major):
    """Java di Eclipse Temurin (adoptium.net) in /usr/lib/jvm: per le versioni che il sistema non ha più (es. Java 8 su Debian 12)."""
    import platform
    import tarfile
    arch = {"x86_64": "x64", "amd64": "x64", "aarch64": "aarch64", "arm64": "aarch64"}.get(platform.machine().lower())
    if not arch:
        raise RuntimeError(f"Java {major}: architettura {platform.machine()} non supportata")
    job.step(40, f"Scarico Java {major} (Eclipse Temurin)…")
    dest = f"/usr/lib/jvm/temurin-{major}-jre"
    tmp = f"/tmp/astral-temurin-{major}.tar.gz"
    for kind in ("jre", "jdk"):  # alcune versioni (es. Java 16) esistono solo come JDK completo
        url = f"https://api.adoptium.net/v3/binary/latest/{major}/ga/linux/{arch}/{kind}/hotspot/normal/eclipse"
        req = urllib.request.Request(url, headers={"User-Agent": "AstralPanel"})
        try:
            with urllib.request.urlopen(req, timeout=120) as r, open(tmp, "wb") as f:
                shutil.copyfileobj(r, f)
            break
        except urllib.error.HTTPError as e:
            if e.code != 404 or kind == "jdk":
                raise
    job.step(75, f"Installo Java {major}…")
    work = dest + ".new"
    shutil.rmtree(work, ignore_errors=True)
    os.makedirs(work)
    try:
        with tarfile.open(tmp) as t:
            if hasattr(tarfile, "data_filter"):  # Python 3.12+: rifiuta da solo percorsi e link fuori dalla cartella
                t.extractall(work, filter="data")
            else:
                for m in t.getmembers():
                    bad = m.name.startswith("/") or os.path.normpath(m.name).startswith("..")
                    if m.issym() or m.islnk():
                        target = m.linkname if m.islnk() else os.path.join(os.path.dirname(m.name), m.linkname)
                        bad = bad or m.linkname.startswith("/") or os.path.normpath(target).startswith("..")
                    if bad:
                        raise RuntimeError("Archivio di Java non valido")
                t.extractall(work)
        os.remove(tmp)
        top = [d for d in os.listdir(work) if os.path.isdir(os.path.join(work, d))]
        if len(top) != 1:
            raise RuntimeError("Archivio di Java non valido")
        shutil.rmtree(dest, ignore_errors=True)
        os.rename(os.path.join(work, top[0]), dest)
        shutil.rmtree(work, ignore_errors=True)
    finally:
        shutil.rmtree(work, ignore_errors=True)
        if os.path.exists(tmp):
            os.remove(tmp)
    os.chmod(dest, 0o755)


def install_java(job, major):
    job.step(10, f"Installo Java {major}…")
    try:
        _install_java_pkg(job, major)
    except Exception as e:  # noqa: BLE001
        err = e
    else:
        err = None
    if not _has_java(major):
        try:
            install_temurin(job, major)
        except Exception as e2:  # noqa: BLE001
            raise RuntimeError(f"Java {major} non installato: {err or ''} {e2}".strip()) from e2
        if not _has_java(major):
            raise RuntimeError(f"Java {major} non installato: {err or 'versione non trovata dopo l installazione'}")
    job.step(100, f"Java {major} installato")


def _install_java_pkg(job, major):
    if shutil.which("pacman") and not shutil.which("apt-get"):
        # Arch ha jre8/11/17/21-openjdk-headless; l'ultima versione si chiama jre-openjdk-headless
        # (l'ultima Java su Arch può chiamarsi jre-openjdk-headless; le vecchie come la 16 non ci sono: poi c'è Temurin)
        for pkg in [f"jre{major}-openjdk-headless"] + (["jre-openjdk-headless"] if major >= 25 else []):
            r = subprocess.run(["pacman", "-S", "--needed", "--noconfirm", pkg], capture_output=True, text=True, timeout=1200)
            if r.returncode:  # database dei pacchetti vecchio: aggiorna e riprova
                r = subprocess.run(["pacman", "-Syu", "--needed", "--noconfirm", pkg],
                                   capture_output=True, text=True, timeout=1800)
            if not r.returncode and _has_java(major):
                break
        if r.returncode:
            raise RuntimeError(f"pacman: {(r.stderr or r.stdout).strip()[-200:]}")
        return
    env = dict(os.environ, DEBIAN_FRONTEND="noninteractive")
    subprocess.run(["apt-get", "update", "-qq"], capture_output=True, timeout=600, env=env)
    r = subprocess.run(["apt-get", "install", "-y", "-qq", f"openjdk-{major}-jre-headless"],
                       capture_output=True, text=True, timeout=1200, env=env)
    if r.returncode:
        raise RuntimeError(f"apt: {r.stderr.strip()[-200:]}")


def download(url, dest, job, p0=5, p1=85):
    req = urllib.request.Request(url, headers={"User-Agent": store.USER_AGENT})
    with urllib.request.urlopen(req, timeout=60) as r, open(dest + ".part", "wb") as f:
        total, got = int(r.headers.get("Content-Length") or 0), 0
        while True:
            chunk = r.read(256 * 1024)
            if not chunk:
                break
            f.write(chunk)
            got += len(chunk)
            if total:
                job.step(p0 + (p1 - p0) * got / total, f"Scarico… {got // 1048576} di {total // 1048576} MB")
            else:
                job.step(None, f"Scarico… {got // 1048576} MB")
    if got < 10_000:
        raise RuntimeError("Il file scaricato è troppo piccolo: controlla tipo e versione")
    os.replace(dest + ".part", dest)


def chown_tree(d, user):
    if store.DEMO:
        return
    subprocess.run(["chown", "-R", f"{user}:{user}", d], capture_output=True)


def create(job, form, user):
    """form: name, type, version, mem, port, motd, eula, start."""
    name = form["name"].strip()[:40]
    if not name:
        raise ValueError("Dai un nome al server")
    kind, v = form["type"], form["version"]
    if not form.get("eula") and kind != "velocity":
        raise ValueError("Per creare un server bisogna accettare l'EULA di Minecraft")
    port = int(form.get("port") or servers.free_port())
    if port in servers.used_ports():
        raise ValueError(f"La porta {port} è già usata da un altro server")
    sid = servers.new_id(name)
    d = os.path.join(store.config()["servers_root"], sid)
    os.makedirs(d, exist_ok=True)
    native = kind == "soulshale"        # programma nativo: niente Java, niente .jar
    need = 21 if kind == "velocity" else java_needed(v) if not native else 0
    java = None if native else pick_java(need)
    if not java and not native and not store.DEMO:
        install_java(job, need)
        java = pick_java(need)
    job.step(5, "Cerco il file del server…")
    jar = "soulshale" if native else "server.jar"
    mcver, build, launch = v, "", "jar"
    mem = form.get("mem") or "2G"
    if kind in ("forge", "neoforge"):
        if store.DEMO:
            open(os.path.join(d, jar), "wb").close()
        else:
            jar, launch = install_loader(job, d, kind, v, java, mem)
    elif native:
        import soulshale
        rel = soulshale.find(v)
        mcver, build = rel["mc"], rel["version"]
        if store.DEMO:
            for i in range(10):
                time.sleep(0.25)
                job.step(5 + i * 8, f"Scarico… {i * 2} di 20 MB")
            open(os.path.join(d, jar), "wb").close()
        else:
            soulshale.fetch(job, rel, d)
    elif store.DEMO:
        for i in range(10):
            time.sleep(0.25)
            job.step(5 + i * 8, f"Scarico… {i * 5} di 50 MB")
        open(os.path.join(d, jar), "wb").close()
    else:
        download(download_url(kind, v), os.path.join(d, jar), job)
    job.step(90, "Preparo i file…")
    if native:
        with open(os.path.join(d, "soulshale.toml"), "w") as f:
            f.write(soulshale.INITIAL_TOML)
    if kind == "velocity":
        import network
        with open(os.path.join(d, "velocity.toml"), "w") as f:
            f.write(network.initial_toml(name, port))
        network.secret({"dir": d})
    else:
        with open(os.path.join(d, "eula.txt"), "w") as f:
            f.write("# Accettata da " + user + " tramite Astral Panel\neula=true\n")
        mc.write_props(d, {"server-port": port, "motd": (form.get("motd") or name).replace("\n", " ")[:59],
                           "enable-rcon": "false", "max-players": int(form.get("max_players") or 10)})
    cfg = store.config()
    chown_tree(d, cfg["service_user"])
    s = servers.add({"id": sid, "name": name, "dir": d, "user": cfg["service_user"], "type": kind, "version": mcver,
                     "java": java or "java", "mem": mem, "min_mem": mem if launch == "script" else "1G", "port": port,
                     "jar": jar, "launch": launch, "script": "run.sh", "jar_build": build})
    job["result"] = sid
    if form.get("start"):
        servers.power(s, "start", user=user)
    job.step(100, "Server creato" + (": si sta avviando" if form.get("start") else ""))


def import_dir(form, user):
    d = os.path.realpath(form["dir"].strip())
    if not os.path.isfile(os.path.join(d, "server.properties")) and not glob.glob(os.path.join(d, "*.jar")):
        raise ValueError("In quella cartella non vedo un server Minecraft (server.properties o .jar)")
    if any(os.path.realpath(s["dir"]) == d for s in servers.all_servers()):
        raise ValueError("Questa cartella è già nel pannello")
    props = mc.read_props(d)
    jars = sorted(glob.glob(os.path.join(d, "*.jar")), key=os.path.getsize, reverse=True)
    launch = "script" if os.path.isfile(os.path.join(d, "run.sh")) and not jars else "jar"
    owner = store.config()["service_user"]
    if not store.DEMO:
        import pwd
        owner = pwd.getpwuid(os.stat(d).st_uid).pw_name
        if owner == "root":
            owner = store.config()["service_user"]
            chown_tree(d, owner)
    return servers.add({"name": form.get("name") or os.path.basename(d), "dir": d, "user": owner,
                        "type": "custom", "port": int(props.get("server-port", servers.free_port())),
                        "jar": os.path.basename(jars[0]) if jars else "server.jar", "launch": launch,
                        "java": pick_java(17) or "java", "mem": form.get("mem") or "2G"})
