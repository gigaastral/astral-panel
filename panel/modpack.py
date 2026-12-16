"""Server da un modpack di Modrinth (.mrpack): scarica le mod, il loader (Fabric, Forge, NeoForge) e la Java giusta."""
import hashlib
import json
import os
import re
import shutil
import subprocess
import time
import urllib.parse
import zipfile

import create
import mc
import servers
import store
import urllib.request

MODRINTH = "https://api.modrinth.com/v2"
ALLOWED_HOSTS = ("cdn.modrinth.com", "github.com", "raw.githubusercontent.com", "gitlab.com", "objects.githubusercontent.com")


def search(query, offset=0):
    q = urllib.parse.urlencode({"query": query, "limit": 20, "offset": int(offset), "index": "relevance" if query else "downloads",
                                "facets": json.dumps([["project_type:modpack"], ["server_side!=unsupported"]])})
    r = create.get_json(f"{MODRINTH}/search?{q}", 600)
    return {"hits": [{"id": h["project_id"], "slug": h["slug"], "title": h["title"], "desc": h["description"],
                      "icon": h.get("icon_url") or "", "downloads": h["downloads"], "versions": h.get("versions", [])[-3:],
                      "loaders": [c for c in h.get("categories", []) if c in ("fabric", "forge", "neoforge", "quilt")]}
                     for h in r["hits"]], "total": r["total_hits"]}


def versions(project):
    if not re.match(r"^[\w-]{1,64}$", project):
        raise ValueError("Modpack non valido")
    vs = create.get_json(f"{MODRINTH}/project/{project}/version", 600)
    return [{"id": v["id"], "name": v["name"], "number": v["version_number"], "mc": v["game_versions"],
             "loaders": v["loaders"], "date": v["date_published"][:10]} for v in vs
            if any(f["filename"].endswith(".mrpack") for f in v["files"])
            and set(v["loaders"]) & {"fabric", "forge", "neoforge"}][:40]


def _sha1(p):
    h = hashlib.sha1()
    with open(p, "rb") as f:
        for b in iter(lambda: f.read(1 << 20), b""):
            h.update(b)
    return h.hexdigest()


def _safe_join(root, rel):
    p = os.path.realpath(os.path.join(root, rel))
    if not p.startswith(os.path.realpath(root) + os.sep):
        raise ValueError(f"Percorso non valido nel modpack: {rel}")
    return p


def _overrides(z, d):
    for prefix in ("overrides/", "server-overrides/"):
        for i in z.infolist():
            if i.filename.startswith(prefix) and not i.is_dir() and len(i.filename) > len(prefix):
                out = _safe_join(d, i.filename[len(prefix):])
                os.makedirs(os.path.dirname(out), exist_ok=True)
                with z.open(i) as a, open(out, "wb") as b:
                    shutil.copyfileobj(a, b)


def _fetch(url, out):
    """Scarica un file del modpack (anche piccolo: le config possono pesare pochi byte)."""
    req = urllib.request.Request(url, headers={"User-Agent": store.USER_AGENT})
    with urllib.request.urlopen(req, timeout=120) as r, open(out + ".part", "wb") as f:
        shutil.copyfileobj(r, f, 1 << 20)
    os.replace(out + ".part", out)


def _run_installer(job, d, java, url, name):
    inst = os.path.join(d, name)
    create.download(url, inst, job, 72, 78)
    job.step(80, "Installo il loader (ci mette qualche minuto)…")
    r = subprocess.run([java, "-jar", inst, "--installServer"], cwd=d, capture_output=True, text=True, timeout=1800)
    if r.returncode:
        raise RuntimeError("Installazione del loader non riuscita: " + (r.stdout + r.stderr).strip()[-300:])
    for junk in (inst, inst + ".log", os.path.join(d, "installer.log")):
        if os.path.exists(junk):
            os.remove(junk)


def create_server(job, form, user):
    """form: name, project, version (id), mem, port, eula, start."""
    name = str(form.get("name") or "").strip()[:40]
    if not name:
        raise ValueError("Dai un nome al server")
    if not form.get("eula"):
        raise ValueError("Per creare un server bisogna accettare l'EULA di Minecraft")
    vid = str(form.get("version") or "")
    if not re.match(r"^[\w]{1,32}$", vid):
        raise ValueError("Scegli una versione del modpack")
    job.step(2, "Leggo il modpack…")
    v = create.get_json(f"{MODRINTH}/version/{vid}", 600)
    f = next((x for x in v["files"] if x["filename"].endswith(".mrpack")), None)
    if not f:
        raise ValueError("Questa versione non ha un file .mrpack")
    port = int(form.get("port") or servers.free_port())
    if port in servers.used_ports():
        raise ValueError(f"La porta {port} è già usata da un altro server")
    sid = servers.new_id(name)
    d = os.path.join(store.config()["servers_root"], sid)
    os.makedirs(d, exist_ok=True)
    pack = os.path.join(d, ".modpack.mrpack")
    if store.DEMO:
        time.sleep(1)
        deps, files, loader = {"minecraft": "1.20.1", "fabric-loader": "0.16.9"}, [], "fabric"
    else:
        create.download(f["url"], pack, job, 3, 10)
    try:
        if not store.DEMO:
            with zipfile.ZipFile(pack) as z:
                idx = json.loads(z.read("modrinth.index.json"))
                deps = idx.get("dependencies", {})
                files = [x for x in idx.get("files", []) if (x.get("env") or {}).get("server") != "unsupported"]
                job.step(11, "Copio le configurazioni del modpack…")
                _overrides(z, d)
            loader = next((k for k in ("fabric-loader", "forge", "neoforge", "quilt-loader") if k in deps), None)
            if loader == "quilt-loader":
                raise ValueError("I modpack per Quilt non sono ancora supportati")
            loader = {"fabric-loader": "fabric"}.get(loader, loader)
        mcv = deps.get("minecraft")
        if not mcv or not loader:
            raise ValueError("Il modpack non dice per quale versione di Minecraft o quale loader è fatto")
        for i, x in enumerate(files):
            url = next((u for u in x.get("downloads", []) if urllib.parse.urlparse(u).hostname in ALLOWED_HOSTS), None)
            if not url:
                continue
            out = _safe_join(d, x["path"])
            os.makedirs(os.path.dirname(out), exist_ok=True)
            job.step(12 + 55 * i / max(1, len(files)), f"Scarico le mod… {i + 1} di {len(files)}")
            _fetch(url, out)
            want = (x.get("hashes") or {}).get("sha1")
            if want and _sha1(out) != want:
                os.remove(out)
                raise RuntimeError(f"File rovinato durante il download: {os.path.basename(out)}")
        need = create.java_needed(mcv)
        java = create.pick_java(need)
        if not java and not store.DEMO:
            create.install_java(job, need)
            java = create.pick_java(need)
        if not java and not store.DEMO:
            raise RuntimeError(f"Serve Java {need}, che non sono riuscito a installare")
        job.step(70, f"Preparo {loader} per Minecraft {mcv}…")
        launch, jar, kind = "jar", "server.jar", loader
        if store.DEMO:
            open(os.path.join(d, jar), "wb").close()
        elif loader == "fabric":
            inst = next(x for x in create.get_json("https://meta.fabricmc.net/v2/versions/installer") if x.get("stable"))["version"]
            create.download(f"https://meta.fabricmc.net/v2/versions/loader/{mcv}/{deps['fabric-loader']}/{inst}/server/jar",
                            os.path.join(d, jar), job, 70, 90)
        elif loader == "forge":
            fv = f"{mcv}-{deps['forge']}"
            _run_installer(job, d, java, f"https://maven.minecraftforge.net/net/minecraftforge/forge/{fv}/forge-{fv}-installer.jar",
                           "forge-installer.jar")
        elif loader == "neoforge":
            nv = deps["neoforge"]
            _run_installer(job, d, java, f"https://maven.neoforged.net/releases/net/neoforged/neoforge/{nv}/neoforge-{nv}-installer.jar",
                           "neoforge-installer.jar")
        if loader in ("forge", "neoforge") and not store.DEMO:
            if os.path.isfile(os.path.join(d, "run.sh")):
                launch = "script"
            else:   # Forge vecchio (es. 1.12.2): si avvia il suo jar
                jars = [x for x in os.listdir(d) if x.startswith("forge-") and x.endswith(".jar") and "installer" not in x]
                if not jars:
                    raise RuntimeError("Non trovo il file di Forge da avviare")
                jar = sorted(jars, key=len)[0]
        mem = form.get("mem") or "4G"
        with open(os.path.join(d, "user_jvm_args.txt"), "w") as fh:
            fh.write(f"# Memoria scelta in Astral Panel\n-Xms{mem}\n-Xmx{mem}\n")
        with open(os.path.join(d, "eula.txt"), "w") as fh:
            fh.write("# Accettata da " + user + " tramite Astral Panel\neula=true\n")
        mc.write_props(d, {"server-port": port, "motd": name[:59], "max-players": int(form.get("max_players") or 10)})
    finally:
        if os.path.exists(pack):
            os.remove(pack)
    cfg = store.config()
    create.chown_tree(d, cfg["service_user"])
    s = servers.add({"id": sid, "name": name, "dir": d, "user": cfg["service_user"], "type": kind, "version": mcv,
                     "java": java or "java", "mem": mem, "min_mem": mem, "port": port, "jar": jar, "launch": launch, "script": "run.sh",
                     "modpack": {"project": form.get("project", ""), "version": v["version_number"], "title": form.get("title", "")}})
    job["result"] = sid
    if form.get("start"):
        servers.power(s, "start", user=user)
    job.step(100, f"Modpack pronto ({len(files)} mod)" + (": si sta avviando, la prima volta ci mette un po'" if form.get("start") else ""))

