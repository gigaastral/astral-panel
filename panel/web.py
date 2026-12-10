"""Server HTTP: file dell'app e API JSON."""
import json
import mimetypes
import os
import re
import struct
import traceback
import urllib.parse
import zlib
from http.server import BaseHTTPRequestHandler

import auth
import backups
import crash
import create
import files
import jobs
import mc
import notify
import scheduler
import selfupdate
import servers
import store
import updates

PLAYER_RE = re.compile(r"^[A-Za-z0-9_]{1,16}$")
PLAYER_CMDS = {"kick": "kick {n}", "ban": "ban {n}", "pardon": "pardon {n}", "op": "op {n}", "deop": "deop {n}",
               "wl_add": "whitelist add {n}", "wl_remove": "whitelist remove {n}",
               "survival": "gamemode survival {n}", "creative": "gamemode creative {n}",
               "adventure": "gamemode adventure {n}", "spectator": "gamemode spectator {n}"}
PROPS_EDITABLE = ["motd", "max-players", "difficulty", "gamemode", "pvp", "white-list", "online-mode",
                  "view-distance", "simulation-distance", "spawn-protection", "allow-flight", "hardcore",
                  "level-seed", "level-name", "enable-command-block"]
SETTINGS_KEYS = ["name", "mem", "min_mem", "java", "jvm_args", "launch", "jar", "script", "port",
                 "autostart", "restart_on_crash", "backups_keep", "auto_update", "update_mode", "auto_plugins",
                 "update_restart", "discord_webhook", "discord_events"]
STATIC = {"/": "index.html", "/index.html": "index.html", "/app.js": "app.js", "/i18n.js": "i18n.js", "/app.css": "app.css"}
CSP = ("default-src 'self'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; "
       "font-src https://fonts.gstatic.com; script-src 'self'; img-src 'self' data: https://cdn.modrinth.com; frame-ancestors 'none'")


class ApiError(Exception):
    def __init__(self, code, msg):
        super().__init__(msg)
        self.code = code


# ---------- icona in pixel art ----------
ICON_ROWS = ["PPPPPPPPPPPPPPPP", "PpPPPPpPPPPPpPPP", "PPPPPPPPPpPPPPPP", "PPPpPPPPPPPPPPpP",
             "PPPPPPPPPPPPPPPP", "PDPPPDPPPPPDPPPP", "DDPDDDDPDDDDDPDD", "DDDDdDDDDDlDDDDD",
             "DlDDDDDDdDDDDDdD", "DDDDDlDDDDDDlDDD", "DdDDDDDDDlDDDDDD", "DDDDdDDDDDDDdDlD",
             "DDlDDDDdDDDDDDDD", "DDDDDDDDDDlDDdDD", "DdDDDlDDDDDDDDDD", "DDDDDDDDdDDDDDlD"]
ICON_COL = {"P": (255, 72, 64), "p": (255, 158, 150), "D": (148, 66, 62), "d": (114, 46, 44), "l": (188, 104, 98)}
_ICONS = {}


def icon_png(size):
    if size not in _ICONS:
        raw = b"".join(b"\x00" + b"".join(bytes(ICON_COL[ICON_ROWS[y * 16 // size][x * 16 // size]])
                                          for x in range(size)) for y in range(size))

        def chunk(t, d):
            return struct.pack(">I", len(d)) + t + d + struct.pack(">I", zlib.crc32(t + d) & 0xFFFFFFFF)
        _ICONS[size] = (b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", struct.pack(">IIBBBBB", size, size, 8, 2, 0, 0, 0))
                        + chunk(b"IDAT", zlib.compress(raw, 9)) + chunk(b"IEND", b""))
    return _ICONS[size]


def manifest():
    t = store.config()["title"]
    return {"name": t, "short_name": t[:12], "start_url": "/", "display": "standalone",
            "background_color": "#250a09", "theme_color": "#ff3029",
            "icons": [{"src": f"/icon-{n}.png", "sizes": f"{n}x{n}", "type": "image/png", "purpose": "any maskable"}
                      for n in (192, 512)]}


# ---------- gestore HTTP ----------
class Handler(BaseHTTPRequestHandler):
    server_version = "AstralPanel"
    protocol_version = "HTTP/1.1"

    def log_message(self, *a):
        pass

    def ip(self):
        if store.config()["behind_proxy"]:
            return self.headers.get("X-Forwarded-For", "").split(",")[0].strip() or self.client_address[0]
        return self.client_address[0]

    def reply(self, code, body, ctype="application/json", headers=None):
        if not isinstance(body, bytes):
            body = (json.dumps(body) if ctype == "application/json" else body).encode()
        self.send_response(code)
        self.send_header("Content-Type", ctype + ("; charset=utf-8" if ctype.startswith(("text", "application/j")) else ""))
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        self.send_header("X-Content-Type-Options", "nosniff")
        self.send_header("Referrer-Policy", "no-referrer")
        shots = store.DEMO and os.environ.get("ASTRAL_DEMO_AUTOLOGIN")  # screenshot della demo in un iframe
        self.send_header("Content-Security-Policy", CSP.replace("frame-ancestors 'none'", "frame-ancestors *") if shots else CSP)
        for k, v in (headers or {}).items():
            self.send_header(k, v)
        if code >= 400:
            self.send_header("Connection", "close")
            self.close_connection = True
        self.end_headers()
        self.wfile.write(body)

    def send_file(self, p, name):
        size = os.path.getsize(p)
        self.send_response(200)
        self.send_header("Content-Type", "application/octet-stream")
        self.send_header("Content-Length", str(size))
        self.send_header("Content-Disposition", "attachment; filename*=UTF-8''" + urllib.parse.quote(name))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        with open(p, "rb") as f:
            while True:
                chunk = f.read(512 * 1024)
                if not chunk:
                    break
                self.wfile.write(chunk)

    def current_user(self):
        for part in self.headers.get("Cookie", "").split(";"):
            k, _, v = part.strip().partition("=")
            if k == "astral":
                return auth.user_from_token(v)
        if store.DEMO and os.environ.get("ASTRAL_DEMO_AUTOLOGIN"):
            return "admin"  # solo per gli screenshot della demo
        return None

    def json_body(self):
        n = int(self.headers.get("Content-Length") or 0)
        if n > 3 * 1024 * 1024:
            raise ApiError(413, "Richiesta troppo grande")
        try:
            return json.loads(self.rfile.read(n) or b"{}")
        except ValueError:
            raise ApiError(400, "JSON non valido") from None

    def do_GET(self):
        self.handle_req("GET")

    def do_POST(self):
        self.handle_req("POST")

    def handle_req(self, method):
        u = urllib.parse.urlparse(self.path)
        q = {k: v[0] for k, v in urllib.parse.parse_qs(u.query).items()}
        try:
            if method == "GET" and not u.path.startswith("/api/"):
                return self.static(u.path)
            if method == "POST" and self.headers.get("X-Astral") != "1":
                raise ApiError(403, "Richiesta non valida")
            if u.path == "/api/login" and method == "POST":
                b = self.json_body()
                tok = auth.login(str(b.get("user", "")).strip(), str(b.get("password", "")), self.ip())
                secure = "; Secure" if store.config()["behind_proxy"] else ""
                auth.audit(b.get("user"), "", "login", self.ip())
                return self.reply(200, {"ok": True}, headers={
                    "Set-Cookie": f"astral={tok}; Path=/; Max-Age=2592000; HttpOnly; SameSite=Strict{secure}"})
            if u.path == "/api/logout":
                return self.reply(200, {"ok": True}, headers={"Set-Cookie": "astral=; Path=/; Max-Age=0"})
            user = self.current_user()
            if not user:
                raise ApiError(401, "Serve il login")
            body = self.json_body() if method == "POST" and not u.path.endswith("/files/upload") else {}
            out = route(self, method, u.path, q, body, user)
            if out is not None:
                self.reply(200, out)
        except ApiError as e:
            self.reply(e.code, {"error": str(e)})
        except PermissionError as e:
            self.reply(403, {"error": str(e)})
        except (KeyError, FileNotFoundError) as e:
            self.reply(404, {"error": str(e).strip("'\"") or "Non trovato"})
        except (ValueError, OSError, RuntimeError) as e:
            self.reply(400, {"error": str(e)})
        except Exception as e:  # noqa: BLE001
            traceback.print_exc()
            self.reply(500, {"error": "Errore interno: " + str(e)})

    def static(self, p):
        if p in STATIC:
            fp = os.path.join(store.WEB, STATIC[p])
            ctype = mimetypes.guess_type(fp)[0] or "text/plain"
            with open(fp, "rb") as f:
                return self.reply(200, f.read(), ctype)
        if p == "/manifest.webmanifest":
            return self.reply(200, json.dumps(manifest()), "application/manifest+json")
        if p == "/sw.js":
            return self.reply(200, "self.addEventListener('install',()=>self.skipWaiting());"
                                   "self.addEventListener('fetch',()=>{});", "text/javascript")
        m = re.match(r"^/(?:icon-(192|512)|apple-touch-icon)\.png$", p)
        if m:
            return self.reply(200, icon_png(int(m.group(1) or 192)), "image/png", {"Cache-Control": "max-age=86400"})
        raise ApiError(404, "Non trovato")


# ---------- API ----------
def need(user, sid, perm):
    if not auth.can(user, sid, perm):
        raise PermissionError("Non hai il permesso per questa azione")


def need_admin(user):
    if not auth.is_admin(user):
        raise PermissionError("Solo gli amministratori possono farlo")


def server_detail(user, s):
    d = servers.summary(s)
    props = mc.read_props(s["dir"])
    d.update(perms=auth.perms_of(user, s["id"]), props={k: props.get(k, "") for k in PROPS_EDITABLE},
             settings={k: s[k] for k in SETTINGS_KEYS}, dir=s["dir"], user=s["user"],
             jobs=jobs.visible(lambda j: j["server"] == s["id"]), plugins=updates.has_plugins(s),
             jar_updates=updates.can_update_jar(s), pending=updates.pending_summary(s),
             discord_events=notify.EVENTS)
    if "console" in d["perms"] or auth.is_admin(user):
        try:
            d["crash"] = crash.latest_crash(s)
        except Exception:  # noqa: BLE001
            d["crash"] = None
    if "settings" not in d["perms"]:
        d["settings"].pop("discord_webhook", None)
    return d


def route(h, method, path, q, b, user):  # noqa: C901 - un solo posto per tutte le rotte
    if path == "/api/me":
        if auth.is_admin(user):
            selfupdate.check_soon()
        if method == "POST":
            if b.get("logout_all"):
                auth.logout_all(user)
            if b.get("new_password"):
                if not auth.verify_hash(b.get("old_password", ""), auth.users()[user]["hash"]):
                    raise ApiError(400, "La password attuale non è giusta")
                auth.set_user(user, password=b["new_password"])
                tok = auth.make_token(user)
                secure = "; Secure" if store.config()["behind_proxy"] else ""
                h.reply(200, {"ok": True}, headers={
                    "Set-Cookie": f"astral={tok}; Path=/; Max-Age=2592000; HttpOnly; SameSite=Strict{secure}"})
                return None
            return {"ok": True}
        c = store.config()
        return {"user": user, "admin": auth.is_admin(user), "title": c["title"], "version": store.VERSION,
                "demo": store.DEMO, "update": selfupdate.available() if auth.is_admin(user) else None}

    if path == "/api/overview":
        lst = [servers.summary(s) for s in servers.all_servers() if auth.can(user, s["id"])]
        return {"servers": lst, "machine": servers.read_machine() if auth.is_admin(user) else None,
                "jobs": jobs.visible(lambda j: auth.can(user, j["server"]) if j["server"] else auth.is_admin(user))}

    if path == "/api/jobs":
        return {"jobs": jobs.visible(lambda j: auth.can(user, j["server"]) if j["server"] else auth.is_admin(user))}

    if path == "/api/machine/history":
        need_admin(user)
        return {"hist": servers.MACHINE["hist"]}

    if path == "/api/versions":
        need_admin(user)
        kind = q.get("type", "paper")
        try:
            vs = create.versions(kind)
        except Exception as e:  # noqa: BLE001
            if store.DEMO:
                vs = ["1.21.4", "1.21.3", "1.21.1", "1.20.6", "1.20.4", "1.19.4", "1.18.2"]
            else:
                raise RuntimeError("Non riesco a leggere le versioni: " + str(e)) from e
        return {"versions": vs[:80], "types": create.TYPES}

    if path == "/api/java":
        need_admin(user)
        if method == "POST":
            major = int(b.get("major", 21))
            if major not in (8, 11, 17, 21, 25):
                raise ValueError("Versione di Java non supportata")
            j = jobs.start("java", "", user, lambda jb: create.install_java(jb, major), f"Installo Java {major}")
            auth.audit(user, "", "java:install", major)
            return {"job": j["id"]}
        if store.DEMO:
            return {"javas": [{"major": 21, "path": "/usr/lib/jvm/java-21-openjdk-amd64/bin/java"},
                              {"major": 17, "path": "/usr/lib/jvm/java-17-openjdk-amd64/bin/java"}]}
        return {"javas": create.javas()}

    if path == "/api/servers" and method == "POST":
        need_admin(user)
        if b.get("import"):
            s = create.import_dir(b, user)
            auth.audit(user, s["id"], "server:import", s["dir"])
            return {"id": s["id"]}
        j = jobs.start("create", "", user, lambda jb: create.create(jb, b, user), "Creo " + str(b.get("name", ""))[:30])
        auth.audit(user, "", "server:create", f"{b.get('name')} {b.get('type')} {b.get('version')}")
        return {"job": j["id"]}

    if path == "/api/users":
        need_admin(user)
        if method == "POST":
            name = str(b.get("name", "")).strip()
            if b.get("delete"):
                if name == user:
                    raise ValueError("Non puoi eliminare te stesso")
                auth.delete_user(name)
                auth.audit(user, "", "user:delete", name)
            else:
                auth.set_user(name, password=b.get("password") or None, admin=b.get("admin"),
                              servers=b.get("servers"))
                auth.audit(user, "", "user:save", name)
        return {"users": auth.public_users(), "perms": auth.PERM_LABELS,
                "servers": [{"id": s["id"], "name": s["name"]} for s in servers.all_servers()]}

    if path == "/api/audit":
        need_admin(user)
        return {"entries": auth.audit_tail()}

    if path == "/api/panel/update":
        need_admin(user)
        if method == "POST":
            try:
                selfupdate.start_install()
            except ValueError as e:
                raise ApiError(400, str(e))
            auth.audit(user, "", "Aggiornamento del pannello", "v" + str(selfupdate.RUN["target"]))
            return {"ok": True}
        return selfupdate.install_status()

    if path == "/api/panel":
        need_admin(user)
        c = store.config()
        if method == "POST":
            c["title"] = str(b.get("title") or "Astral Panel")[:40]
            store.save_config(c)
        return {"title": c["title"], "version": store.VERSION, "data": store.DATA}

    m = re.match(r"^/api/servers/([\w-]+)(/.*)?$", path)
    if not m:
        raise ApiError(404, "Non trovato")
    sid, sub = m.group(1), m.group(2) or ""
    need(user, sid, "view")
    s = servers.get(sid)

    if sub == "":
        return server_detail(user, s)

    if sub == "/history":
        return {"hist": servers.st(sid)["hist"]}

    if sub == "/power":
        need(user, sid, "power")
        a = b.get("action")
        if a not in ("start", "stop", "restart", "kill"):
            raise ValueError("Azione sconosciuta")
        if jobs.busy(sid, {"restore"}):
            raise ValueError("C'è un ripristino in corso")
        servers.power(s, a, warn=bool(b.get("warn")), user=user,
                      lang="en" if h.headers.get("X-Lang") == "en" else "it")
        auth.audit(user, sid, "power:" + a)
        return {"ok": True}

    if sub == "/console":
        need(user, sid, "console")
        return servers.console_read(s, int(q.get("offset", -1)))

    if sub == "/command":
        need(user, sid, "console")
        cmd = str(b.get("command", ""))
        out = servers.capture(s, cmd, 1.2, user) if b.get("capture") else servers.send(s, cmd, user)
        auth.audit(user, sid, "command", cmd)
        return {"ok": True, "out": out or ""}

    if sub == "/players":
        need(user, sid, "players")
        if method == "POST":
            n, a = str(b.get("name", "")), b.get("action")
            if not PLAYER_RE.match(n) or a not in PLAYER_CMDS:
                raise ValueError("Nome giocatore o azione non validi")
            out = servers.capture(s, PLAYER_CMDS[a].format(n=n), 1.2, user)
            auth.audit(user, sid, "player:" + a, n)
            return {"ok": True, "out": out or "Fatto"}
        return {"online": servers.online_players(s), "ops": mc.read_names(s["dir"], "ops.json"),
                "whitelist": mc.read_names(s["dir"], "whitelist.json"),
                "banned": mc.read_names(s["dir"], "banned-players.json"),
                "running": servers.st(sid)["active"] == "active"}

    if sub.startswith("/files"):
        need(user, sid, "files")
        op = sub[len("/files"):]
        if op == "" and method == "GET":
            return files.listdir(s, q.get("path", ""))
        if op == "/read":
            return {"content": files.read_text(s, q.get("path", ""))}
        if op == "/download":
            p = files.safe(s, q.get("path", ""))
            if os.path.isdir(p):
                raise ValueError("Scarica solo file, non cartelle")
            auth.audit(user, sid, "file:download", q.get("path"))
            h.send_file(p, os.path.basename(p))
            return None
        if method != "POST":
            raise ApiError(405, "Metodo non valido")
        if op == "/upload":
            n = int(h.headers.get("Content-Length") or 0)
            files.upload(s, q.get("path", ""), q.get("name", ""), h.rfile, n)
            auth.audit(user, sid, "file:upload", q.get("path", "") + "/" + q.get("name", ""))
            return {"ok": True}
        if op == "/write":
            files.write_text(s, b.get("path", ""), str(b.get("content", "")))
        elif op == "/mkdir":
            files.mkdir(s, b.get("path", ""))
        elif op == "/rename":
            files.rename(s, b.get("from", ""), b.get("to", ""))
        elif op == "/delete":
            files.delete(s, list(b.get("paths", [])))
        elif op == "/unzip":
            return {"path": files.unzip(s, b.get("path", ""))}
        else:
            raise ApiError(404, "Non trovato")
        auth.audit(user, sid, "file" + op.replace("/", ":"), b.get("path") or b.get("from") or b.get("paths"))
        return {"ok": True}

    if sub.startswith("/backups"):
        need(user, sid, "backups")
        op = sub[len("/backups"):]
        if op == "/download":
            p = backups.path_of(sid, q.get("name", ""))
            h.send_file(p, s["name"] + "_" + os.path.basename(p))
            return None
        if method == "POST":
            if jobs.busy(sid, {"backup", "restore"}):
                raise ValueError("C'è già un backup o un ripristino in corso")
            if op == "":
                j = jobs.start("backup", sid, user, lambda jb: backups.create(jb, sid), "Backup di " + s["name"])
                auth.audit(user, sid, "backup:create")
                return {"job": j["id"]}
            if op == "/restore":
                name = str(b.get("name", ""))
                backups.path_of(sid, name)
                j = jobs.start("restore", sid, user, lambda jb: backups.restore(jb, sid, name, user), "Ripristino")
                auth.audit(user, sid, "backup:restore", name)
                return {"job": j["id"]}
            if op == "/delete":
                os.remove(backups.path_of(sid, str(b.get("name", ""))))
                auth.audit(user, sid, "backup:delete", b.get("name"))
        return {"backups": backups.listing(sid), "keep": s["backups_keep"]}

    if sub.startswith("/tasks"):
        need(user, sid, "schedules")
        op = sub[len("/tasks"):]
        tasks = s["tasks"]
        if method == "POST":
            if op == "/delete":
                tasks = [t for t in tasks if t["id"] != b.get("id")]
            elif op == "/run":
                t = next(t for t in tasks if t["id"] == b.get("id"))
                scheduler.run(s, t)
            else:
                t = scheduler.clean(b)
                tasks = [x for x in tasks if x["id"] != t["id"]] + [t]
            servers.update(sid, tasks=tasks)
            auth.audit(user, sid, "task" + (op.replace("/", ":") or ":save"))
        return {"tasks": tasks, "actions": scheduler.ACTIONS}

    if sub == "/settings" and method == "POST":
        need(user, sid, "settings")
        new = dict(s)
        for k in SETTINGS_KEYS:
            if k in b:
                new[k] = b[k]
        new["port"], new["backups_keep"] = int(new["port"]), max(1, min(100, int(new["backups_keep"])))
        new["autostart"], new["restart_on_crash"] = bool(new["autostart"]), bool(new["restart_on_crash"])
        new["auto_plugins"], new["update_restart"] = bool(new["auto_plugins"]), bool(new["update_restart"])
        new["discord_webhook"] = str(new["discord_webhook"] or "").strip()
        new["discord_events"] = [e for e in (new["discord_events"] or []) if e in notify.EVENTS]
        new["name"] = str(new["name"]).strip()[:40] or s["name"]
        if new["port"] in servers.used_ports(exclude=sid):
            raise ValueError("Questa porta è già usata da un altro server")
        servers.validate(new)
        if new["java"] != s["java"] and not store.DEMO and new["java"] not in [j["path"] for j in create.javas()]:
            raise ValueError("Java non trovato su questa macchina")
        servers.RUNNER.write(new)
        servers.update(sid, **{k: new[k] for k in SETTINGS_KEYS})
        props = {k: str(v).replace("\n", " ") for k, v in (b.get("props") or {}).items() if k in PROPS_EDITABLE}
        props["server-port"] = new["port"]
        mc.write_props(s["dir"], props)
        auth.audit(user, sid, "settings", ", ".join(k for k in SETTINGS_KEYS if k in b and b[k] != s[k]))
        return server_detail(user, servers.get(sid))

    if sub == "/updates":
        need(user, sid, "settings")
        if method == "POST":
            if jobs.busy(sid, {"update", "restore"}):
                raise ValueError("C'è già un aggiornamento in corso")
            mode = b.get("mode") if b.get("mode") in ("build", "version") else "build"
            t = updates.jar_available(s, mode)
            if not t:
                raise ValueError("Il server è già aggiornato")
            restart = bool(b.get("restart"))

            def run(j):
                updates.stage_jar(j, sid, t)
                cur = servers.get(sid)
                if restart and updates.running(cur):
                    servers.power(cur, "restart", warn=True, user=user)
            j = jobs.start("update", sid, user, run, "Aggiorno a " + t["label"])
            auth.audit(user, sid, "update:jar", t["label"])
            return {"job": j["id"]}
        out = {"current": {"type": s["type"], "version": s["version"], "build": s["jar_build"]},
               "pending": updates.pending_summary(s), "supported": updates.can_update_jar(s)}
        if out["supported"]:
            try:
                out["build"] = updates.jar_available(s, "build")
                out["version"] = updates.jar_available(s, "version")
                if out["version"] and out["build"] and out["version"]["version"] == out["build"]["version"]:
                    out["version"] = None
            except Exception as e:  # noqa: BLE001
                out["error"] = "Non riesco a controllare gli aggiornamenti: " + str(e)
        return out

    if sub.startswith("/plugins"):
        need(user, sid, "files")
        if not updates.has_plugins(s):
            raise ValueError("Questo tipo di server non usa plugin")
        op = sub[len("/plugins"):]
        if op == "/search":
            return updates.search(s, q.get("q", "")[:80], q.get("all") != "1", int(q.get("offset", 0) or 0))
        if method == "POST":
            if op == "/toggle":
                name = updates.toggle(s, str(b.get("file", "")))
                auth.audit(user, sid, "plugin:toggle", name)
                return {"file": name}
            if jobs.busy(sid, {"update"}):
                raise ValueError("C'è già un aggiornamento in corso")
            if op == "/install":
                proj = str(b.get("project", ""))
                j = jobs.start("update", sid, user, lambda jb: updates.install(jb, sid, proj), "Installo " + str(b.get("title", proj))[:40])
                auth.audit(user, sid, "plugin:install", proj)
                return {"job": j["id"]}
            if op == "/update":
                only = [str(x) for x in b["files"]] if b.get("files") else None
                restart = bool(b.get("restart"))

                def run(jb):
                    changed = updates.update_plugins(jb, sid, only)
                    cur = servers.get(sid)
                    if changed and restart and updates.running(cur):
                        servers.power(cur, "restart", warn=True, user=user)
                j = jobs.start("update", sid, user, run, "Aggiorno i plugin")
                auth.audit(user, sid, "plugin:update", ", ".join(only or ["tutti"]))
                return {"job": j["id"]}
            raise ApiError(404, "Non trovato")
        out = updates.plugins(s, check=q.get("check") != "0")
        return out

    if sub == "/crash":
        need(user, sid, "console")
        if method == "POST":
            servers.update(sid, crash_dismissed=int(__import__("time").time()))
            return {"ok": True}
        return crash.analyze(s, servers.st(sid).get("result", ""))

    if sub == "/discord-test" and method == "POST":
        need(user, sid, "settings")
        notify.test(s, str(b.get("url", "")).strip())
        return {"ok": True}

    if sub == "/delete" and method == "POST":
        need_admin(user)
        if servers.st(sid)["active"] == "active":
            raise ValueError("Spegni il server prima di eliminarlo")
        servers.remove(sid, delete_files=bool(b.get("delete_files")))
        auth.audit(user, sid, "server:delete", "con i file" if b.get("delete_files") else "")
        return {"ok": True}

    raise ApiError(404, "Non trovato")

