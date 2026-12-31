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
import bedrock
import chatwatch
import hw
import inventory
import logsearch
import modpack
import netspeed
import network
import optimize
import soulplugins
import soulprops
import soulsettings
import snapshot
import worlds
import checkup
import invites
import region
import clone
import migrate
import crash
import events
import extras
import health
import create
import files
import jobs
import mc
import notify
import offsite
import scheduler
import selfupdate
import servers
import store
import updates
import world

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
                 "update_restart", "discord_webhook", "discord_events", "public", "public_address", "public_stats",
                 "public_map", "pause_idle", "quick", "welcome", "welcome_first"]
STATIC = {"/": "index.html", "/index.html": "index.html", "/app.js": "app.js", "/i18n.js": "i18n.js", "/app.css": "app.css",
          "/status": "status.html", "/status.js": "status.js"}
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


DEMO_JAVAS = [{"major": 21, "path": "/usr/lib/jvm/java-21-openjdk-amd64/bin/java", "used": ["Survival"]},
              {"major": 17, "path": "/usr/lib/jvm/java-17-openjdk-amd64/bin/java", "used": []},
              {"major": 8, "path": "/usr/lib/jvm/java-8-openjdk/jre/bin/java", "used": []}]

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
        start, end, code = 0, size - 1, 200
        rh = self.headers.get("Range", "")
        if rh:
            m = re.fullmatch(r"bytes=(\d*)-(\d*)", rh.strip())
            if not m or (not m.group(1) and not m.group(2)):
                self.reply(416, {"error": "Intervallo non valido"}, headers={"Content-Range": f"bytes */{size}"})
                return
            a, z = m.groups()
            if not a:
                count = int(z)
                if count <= 0:
                    self.reply(416, {"error": "Intervallo non valido"}, headers={"Content-Range": f"bytes */{size}"})
                    return
                start = max(0, size - count)
            else:
                start = int(a)
                end = int(z) if z else size - 1
            if start >= size or end < start:
                self.reply(416, {"error": "Intervallo fuori dal file"}, headers={"Content-Range": f"bytes */{size}"})
                return
            end = min(end, size - 1)
            code = 206
        length = max(0, end - start + 1)
        self.send_response(code)
        self.send_header("Content-Type", "application/octet-stream")
        self.send_header("Accept-Ranges", "bytes")
        self.send_header("Content-Length", str(length))
        if code == 206:
            self.send_header("Content-Range", f"bytes {start}-{end}/{size}")
        self.send_header("Content-Disposition", "attachment; filename*=UTF-8''" + urllib.parse.quote(name))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        with open(p, "rb") as f:
            f.seek(start)
            left = length
            while left:
                chunk = f.read(min(1024 * 1024, left))
                if not chunk:
                    break
                self.wfile.write(chunk)
                left -= len(chunk)

    def stream_console(self, s, offset):
        """Console dal vivo (Server-Sent Events): il pannello manda le righe appena arrivano."""
        import time as _t
        self.send_response(200)
        self.send_header("Content-Type", "text/event-stream; charset=utf-8")
        self.send_header("Cache-Control", "no-store")
        self.send_header("X-Accel-Buffering", "no")
        self.send_header("Connection", "close")
        self.end_headers()
        self.close_connection = True
        end, last = _t.time() + 600, 0
        try:
            while _t.time() < end:
                r = servers.console_read(s, offset)
                if r["text"] or r.get("reset"):
                    self.wfile.write(b"data: " + json.dumps(r).encode() + b"\n\n")
                    self.wfile.flush()
                    last = _t.time()
                elif _t.time() - last > 15:
                    self.wfile.write(b": ok\n\n")
                    self.wfile.flush()
                    last = _t.time()
                offset = r["offset"]
                _t.sleep(0.4)
        except (BrokenPipeError, ConnectionResetError, OSError):
            pass
        return None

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
            mm = re.match(r"^/map/([\w-]+)(/.*)?$", u.path)
            if mm and method == "GET":
                return self.map_proxy(mm.group(1), mm.group(2), u.query)
            if u.path == "/api/public":
                return self.reply(200, extras.public_servers())
            mm = re.match(r"^/api/public/icon/([\w-]+)$", u.path)
            if mm:
                s = servers.get(mm.group(1))
                if not s.get("public") or not extras.has_icon(s):
                    raise ApiError(404, "Non trovato")
                with open(extras.icon_path(s), "rb") as f:
                    return self.reply(200, f.read(), "image/png")
            if method == "GET" and not u.path.startswith("/api/"):
                return self.static(u.path)
            if method == "POST" and self.headers.get("X-Astral") != "1":
                raise ApiError(403, "Richiesta non valida")
            if u.path == "/api/login" and method == "POST":
                b = self.json_body()
                try:
                    tok = auth.login(str(b.get("user", "")).strip(), str(b.get("password", "")), self.ip(), b.get("code"))
                except auth.NeedCode as e:
                    return self.reply(200, {"need_code": True, "error": str(e) if b.get("code") else ""})
                secure = "; Secure" if store.config()["behind_proxy"] else ""
                auth.audit(b.get("user"), "", "login", self.ip())
                return self.reply(200, {"ok": True}, headers={
                    "Set-Cookie": f"astral={tok}; Path=/; Max-Age=2592000; HttpOnly; SameSite=Strict{secure}"})
            if u.path == "/api/invite":
                if method == "GET":
                    return self.reply(200, invites.info(q.get("t", "")))
                b = self.json_body()
                tok = invites.accept(b.get("t", ""), b.get("user", ""), b.get("password", ""), self.ip())
                secure = "; Secure" if store.config()["behind_proxy"] else ""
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

    def map_proxy(self, sid, sub, query):
        s = servers.get(sid)
        user = self.current_user()
        if not extras.map_supported(s):
            raise ApiError(404, "BlueMap non è disponibile con questo formato del mondo")
        if not (user and auth.can(user, sid)) and not (s.get("public") and s.get("public_map")):
            raise ApiError(401, "Serve il login")
        if not sub:
            self.send_response(302)
            self.send_header("Location", f"/map/{sid}/")
            self.send_header("Content-Length", "0")
            self.end_headers()
            return None
        if store.DEMO:
            return self.reply(200, "<!doctype html><meta charset=utf-8><body style='margin:0;display:grid;place-items:center;"
                                   "height:100vh;background:#1b3b2a;color:#fff;font:16px sans-serif'>Qui compare la mappa 3D di BlueMap",
                              "text/html")
        return extras.proxy(self, s, sub.lstrip("/"), query)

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
        if p == "/logo.png":
            try:
                with open(store.path("logo.png"), "rb") as f:
                    return self.reply(200, f.read(), "image/png", {"Cache-Control": "max-age=60"})
            except OSError:
                raise ApiError(404, "Nessun logo") from None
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
    d.update(icon=extras.has_icon(s), paused=bool(s.get("paused")),
             perms=auth.perms_of(user, s["id"]), props={k: props.get(k, "") for k in PROPS_EDITABLE},
             settings={k: s[k] for k in SETTINGS_KEYS}, dir=s["dir"], user=s["user"],
             jobs=jobs.visible(lambda j: j["server"] == s["id"]), plugins=updates.has_plugins(s),
             jar_updates=updates.can_update_jar(s), pending=updates.pending_summary(s),
             discord_events=notify.EVENTS, health=health.summary(s), modpack=s.get("modpack"),
             bedrock_port=bedrock.bedrock_port(s), map_supported=extras.map_supported(s))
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
            if b.get("totp") == "setup":
                return auth.totp_setup(user)
            if b.get("totp") == "enable":
                auth.totp_enable(user, b.get("code"))
                auth.audit(user, "", "2fa:on")
                tok = auth.make_token(user)
                secure = "; Secure" if store.config()["behind_proxy"] else ""
                h.reply(200, {"ok": True}, headers={
                    "Set-Cookie": f"astral={tok}; Path=/; Max-Age=2592000; HttpOnly; SameSite=Strict{secure}"})
                return None
            if b.get("totp") == "disable":
                if not auth.verify_hash(b.get("password", ""), auth.users()[user]["hash"]):
                    raise ApiError(400, "La password non è giusta")
                auth.totp_disable(user)
                auth.audit(user, "", "2fa:off")
                return {"ok": True}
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
        logo = store.path("logo.png")
        return {"user": user, "admin": auth.is_admin(user), "title": c["title"], "version": store.VERSION,
                "logo": int(os.path.getmtime(logo)) if os.path.isfile(logo) else 0,
                "totp": bool(auth.users().get(user, {}).get("totp")),
                "demo": store.DEMO, "update": selfupdate.available() if auth.is_admin(user) else None}

    if path == "/api/overview":
        lst = [servers.summary(s) for s in servers.all_servers() if auth.can(user, s["id"])]
        return {"servers": lst, "machine": servers.read_machine() if auth.is_admin(user) else None,
                "jobs": jobs.visible(lambda j: auth.can(user, j["server"]) if j["server"] else auth.is_admin(user))}

    if path == "/api/events":
        adm = auth.is_admin(user)
        return events.since(int(q.get("since", 0) or 0),
                            lambda e: auth.can(user, e["server"]) if e["server"] else adm)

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
        if method == "POST" and b.get("remove"):
            p = str(b["remove"])
            if store.DEMO:
                j = jobs.start("java", "", user, lambda jb: jb.step(100, "Java disinstallato (demo)"), "Disinstallo Java")
                DEMO_JAVAS[:] = [x for x in DEMO_JAVAS if x["path"] != p]
            else:
                if p not in [x["path"] for x in create.javas()]:
                    raise ValueError("Questa Java non è tra quelle installate")
                users = create.java_users(p)
                if users:
                    raise ValueError("La usano: " + ", ".join(users) + ". Cambia la Java nelle loro impostazioni prima di toglierla.")
                j = jobs.start("java", "", user, lambda jb: create.remove_java(jb, p), "Disinstallo Java")
            auth.audit(user, "", "java:remove", p)
            return {"job": j["id"]}
        if method == "POST":
            major = int(b.get("major", 21))
            if major not in (8, 11, 16, 17, 21, 25):
                raise ValueError("Versione di Java non supportata")
            j = jobs.start("java", "", user, lambda jb: create.install_java(jb, major), f"Installo Java {major}")
            auth.audit(user, "", "java:install", major)
            return {"job": j["id"]}
        if store.DEMO:
            return {"javas": [dict(x) for x in DEMO_JAVAS]}
        return {"javas": [dict(x, used=create.java_users(x["path"])) for x in create.javas()]}

    if path == "/api/servers" and method == "POST":
        need_admin(user)
        if b.get("modpack"):
            j = jobs.start("create", "", user, lambda jb: modpack.create_server(jb, b, user),
                           "Creo " + str(b.get("name", ""))[:30] + " (modpack)")
            auth.audit(user, "", "server:create", f"{b.get('name')} modpack {b.get('title')} {b.get('version')}")
            return {"job": j["id"]}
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
            if b.get("reset_totp"):
                auth.totp_disable(name)
                auth.audit(user, "", "2fa:reset", name)
            elif b.get("delete"):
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

    if path == "/api/invites":
        need_admin(user)
        if method == "POST":
            if b.get("action") == "revoke":
                invites.revoke(str(b.get("id", "")), user)
                return {"ok": True}
            return {"token": invites.create(user, b.get("servers") or {}, b.get("days", 7), b.get("uses", 1), b.get("note", ""))}
        return {"invites": invites.listing()}

    if path == "/api/checkup":
        need_admin(user)
        return checkup.run()

    if path == "/api/offsite":
        need_admin(user)
        if method == "POST":
            a = b.get("action")
            if a == "install":
                j = jobs.start("offsite", "", user, offsite.install_rclone, "Installo rclone")
                return {"job": j["id"]}
            if a == "configure":
                offsite.configure(b)
                auth.audit(user, "", "offsite:configure", b.get("type"))
            elif a == "test":
                offsite.test()
            elif a == "disable":
                offsite.disable()
                auth.audit(user, "", "offsite:disable")
            elif a == "keep":
                c = offsite.settings()
                c["keep"] = max(1, min(365, int(b.get("keep") or 14)))
                offsite.save_settings(c)
            else:
                raise ValueError("Azione sconosciuta")
        return {"settings": offsite.settings(), "types": offsite.TYPES, "rclone": bool(offsite.rclone() or store.DEMO)}

    if path == "/api/audit":
        need_admin(user)
        return {"entries": auth.audit_tail(150, q.get("user", ""), q.get("server", ""), q.get("q", "")[:80],
                                           q.get("kind", ""), int(q.get("before", 0) or 0)),
                "users": auth.audit_users(), "servers": [{"id": s["id"], "name": s["name"]} for s in servers.all_servers()]}

    if path == "/api/speedtest":
        need_admin(user)
        if method == "POST":
            if any(j["kind"] == "speedtest" and j["status"] == "running" for j in jobs.JOBS.values()):
                raise ValueError("C'è già uno speedtest in corso")
            j = jobs.start("speedtest", "", user, netspeed.run, "Speedtest della connessione")
            auth.audit(user, "", "speedtest")
            return {"job": j["id"]}
        return {"history": netspeed.history()}

    if path == "/api/hw":
        need_admin(user)
        return dict(hw.summary(), hist=hw.DATA["hist"], machine=servers.read_machine())

    if path == "/api/logo":
        need_admin(user)
        if b.get("remove"):
            try:
                os.remove(store.path("logo.png"))
            except OSError:
                pass
        else:
            import base64
            raw = base64.b64decode(str(b.get("png", "")).split(",")[-1] or "", validate=False)
            if not raw.startswith(b"\x89PNG") or len(raw) > 512 * 1024:
                raise ValueError("Serve un'immagine PNG (la preparo io dal telefono o dal computer)")
            with open(store.path("logo.png"), "wb") as f:
                f.write(raw)
        auth.audit(user, "", "logo")
        return {"ok": True}

    if path == "/api/modpacks":
        need_admin(user)
        if q.get("project"):
            return {"versions": modpack.versions(q["project"])}
        return modpack.search(q.get("q", "")[:80], int(q.get("offset", 0) or 0))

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

    if sub == "/commands":
        need(user, sid, "console")
        return {"recent": servers.history(s)}

    if sub == "/quick" and method == "POST":
        need(user, sid, "view")
        qs = s.get("quick") or []
        i = int(b.get("i", -1))
        if not 0 <= i < len(qs):
            raise ValueError("Comando rapido non trovato")
        if not qs[i]["all"]:
            need(user, sid, "console")
        servers.send(s, qs[i]["cmd"], user)
        auth.audit(user, sid, "quick", qs[i]["cmd"])
        return {"ok": True}

    if sub == "/stream":
        need(user, sid, "console")
        return h.stream_console(s, int(q.get("offset", -1)))

    if sub == "/regions":
        need(user, sid, "backups")
        return {"dims": region.dimensions(s)}

    if sub == "/rollback" and method == "POST":
        need(user, sid, "backups")
        name, dim = str(b.get("backup", "")), str(b.get("dim", ""))
        if dim not in region.dimensions(s):
            raise ValueError("Dimensione non valida")
        src = backups.path_of(sid, name)
        co = [int(b[k]) for k in ("x1", "z1", "x2", "z2")]
        if jobs.busy(sid, {"restore", "rollback", "backup"}):
            raise ValueError("C'è già un'operazione sul mondo in corso")

        def work(jb):
            was = servers.st(sid)["active"] == "active"
            if was:
                jb.step(2, "Spengo il server (avviso i giocatori)…")
                servers.power(s, "stop", warn=True, user=user)
                for _ in range(240):
                    if servers.st(sid)["active"] != "active":
                        break
                    import time as _t
                    _t.sleep(1)
                else:
                    raise RuntimeError("Il server non si è spento in tempo")
            done, total, safe = region.rollback(jb, s, src, dim, *co)
            if was:
                servers.power(s, "start", user=user)
            jb.step(100, f"Riportati {done} chunk su {total} com'erano nel backup"
                         + (" · server riacceso" if was else "") + f". Copia di sicurezza in {os.path.relpath(safe, s['dir'])}")
        j = jobs.start("rollback", sid, user, work, "Rollback di una zona")
        auth.audit(user, sid, "rollback", f"{name} {dim} {co}")
        return {"job": j["id"]}

    if sub == "/heavy":
        need(user, sid, "console")
        hp = os.path.join(servers.meta_dir(s), "heavy.json")
        if method == "POST":
            dim = str(b.get("dim", ""))
            if dim not in region.dimensions(s):
                raise ValueError("Dimensione non valida")

            def work(jb):
                r = region.heavy(jb, s, dim)
                os.makedirs(servers.meta_dir(s), exist_ok=True)
                with open(hp, "w", encoding="utf-8") as f:
                    json.dump(r, f)
                jb.step(100, f"Trovati {len(r['chunks'])} chunk pesanti")
            j = jobs.start("heavy", sid, user, work, "Cerco i chunk pesanti")
            return {"job": j["id"]}
        try:
            with open(hp, encoding="utf-8") as f:
                return json.load(f)
        except (OSError, ValueError):
            return {"chunks": None}

    if sub == "/console":
        need(user, sid, "console")
        return servers.console_read(s, int(q.get("offset", -1)))

    if sub == "/command":
        need(user, sid, "console")
        cmd = str(b.get("command", ""))
        out = servers.capture(s, cmd, 1.2, user) if b.get("capture") else servers.send(s, cmd, user)
        if not b.get("capture"):
            servers.remember(s, cmd)
        auth.audit(user, sid, "command", cmd)
        return {"ok": True, "out": out or ""}

    if sub == "/players":
        need(user, sid, "players")
        if method == "POST":
            n, a = str(b.get("name", "")), b.get("action")
            if not PLAYER_RE.match(n) or a not in PLAYER_CMDS:
                raise ValueError("Nome giocatore o azione non validi")
            if servers.st(sid)["active"] != "active":
                if a not in world.LISTS:
                    raise ValueError("Il server è spento: questa azione funziona solo quando è acceso")
                out = world.edit_list(s, a, n)
            else:
                out = servers.capture(s, PLAYER_CMDS[a].format(n=n), 1.2, user)
            auth.audit(user, sid, "player:" + a, n)
            return {"ok": True, "out": out or "Fatto"}
        known = world.known_players(s)
        return {"online": servers.online_players(s), "ops": mc.read_names(s["dir"], "ops.json"),
                "whitelist": mc.read_names(s["dir"], "whitelist.json"),
                "banned": mc.read_names(s["dir"], "banned-players.json"),
                "running": servers.st(sid)["active"] == "active", "offline_mode": not world.online_mode(s),
                "known": known[:200]}

    if sub == "/chat":
        need(user, sid, "players")
        if method == "POST":
            text = str(b.get("text", "")).replace("\n", " ").strip()[:240]
            if not text:
                raise ValueError("Scrivi un messaggio")
            if servers.st(sid)["active"] != "active":
                raise ValueError("Il server è spento")
            servers.RUNNER.send(s, world.tellraw(user, text))
            servers.console_note(s, f"[{__import__('time').strftime('%H:%M:%S')}] [Astral Panel/CHAT]: <{user}> {text}")
            auth.audit(user, sid, "chat", text[:80])
            return {"ok": True}
        r = servers.console_read(s, int(q.get("offset", -1)))
        return {"offset": r["offset"], "reset": r["reset"], "messages": world.parse_chat(r["text"]),
                "running": servers.st(sid)["active"] == "active"}

    if sub == "/stats":
        return {"boards": world.leaderboards(s), "players": len(world.known_players(s))}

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
        if op == "/remote":
            return {"backups": offsite.remote_list(sid), "enabled": offsite.settings()["enabled"]}
        if op == "/fetch" and method == "POST":
            name = str(b.get("name", ""))
            j = jobs.start("backup", sid, user, lambda jb: offsite.download(jb, sid, name, backups.folder(sid)),
                           "Riporto il backup " + name[:30])
            auth.audit(user, sid, "backup:fetch", name)
            return {"job": j["id"]}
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
        return {"backups": backups.listing(sid), "keep": s["backups_keep"], "offsite": offsite.settings()["enabled"]}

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
        new["public"], new["public_stats"], new["public_map"] = bool(new["public"]), bool(new["public_stats"]), bool(new["public_map"])
        new["public_address"] = re.sub(r"[^\w.:-]", "", str(new["public_address"] or ""))[:100]
        new["pause_idle"] = max(0, min(1440, int(new["pause_idle"] or 0)))
        quick = []
        for qc in (new["quick"] or [])[:16]:
            lab, cmd = str(qc.get("label", "")).strip()[:24], str(qc.get("cmd", "")).strip().lstrip("/")[:250]
            if lab and cmd and "\n" not in cmd:
                quick.append({"label": lab, "cmd": cmd, "all": bool(qc.get("all"))})
        new["quick"] = quick
        new["welcome"], new["welcome_first"] = str(new["welcome"] or "").replace("\n", " ").strip()[:250], bool(new["welcome_first"])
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

    if sub == "/soul-settings":
        need(user, sid, "settings")
        if s["type"] != "soulshale":
            raise ValueError("Questa pagina è riservata ai server Soulshale")
        if method == "POST":
            out = soulsettings.change(s, str(b.get("action", "")), str(b.get("key", "")), str(b.get("value", "")))
            auth.audit(user, sid, "soulshale:setting:" + str(b.get("action", "")), str(b.get("key", "")))
            return out
        return soulsettings.query(s, str(q.get("q", ""))[:80], str(q.get("key", ""))[:180])

    if sub == "/soul-plugins":
        need(user, sid, "files")
        if method == "POST":
            name = soulplugins.toggle(s, str(b.get("file", "")))
            auth.audit(user, sid, "soulshale:plugin:toggle", name)
            return {"file": name}
        return soulplugins.listing(s)

    if sub == "/soul-properties":
        need(user, sid, "settings")
        if method == "POST":
            key = str(b.get("key", ""))
            soulprops.update(s, key, b.get("value", ""))
            auth.audit(user, sid, "soulshale:property", key)
            return soulprops.listing(servers.get(sid))
        return soulprops.listing(s)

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

    if sub == "/icon":
        if method == "POST":
            need(user, sid, "settings")
            if b.get("remove"):
                extras.remove_icon(s)
            else:
                extras.save_icon(s, b.get("png", ""))
            auth.audit(user, sid, "icon")
            return {"ok": True, "note": "La nuova icona compare dopo un riavvio del server"}
        if not extras.has_icon(s):
            raise ApiError(404, "Nessuna icona")
        with open(extras.icon_path(s), "rb") as f:
            h.reply(200, f.read(), "image/png")
        return None

    if sub == "/map":
        if not extras.map_supported(s):
            raise ValueError("BlueMap richiede Paper/Purpur o Soulshale con mondo in formato Anvil")
        if method == "POST":
            need(user, sid, "files")
            a = b.get("action")
            if a == "install":
                if jobs.busy(sid, {"update"}):
                    raise ValueError("C'è già un aggiornamento in corso")
                j = jobs.start("update", sid, user, lambda jb: updates.install(jb, sid, "bluemap"), "Installo BlueMap")
                auth.audit(user, sid, "map:install")
                return {"job": j["id"]}
            if a == "accept":
                extras.map_accept(s)
                auth.audit(user, sid, "map:accept")
                return {"ok": True}
            raise ValueError("Azione sconosciuta")
        return dict(extras.map_info(s), plugins=updates.has_plugins(s))

    if sub == "/migrate":
        need_admin(user)
        kind, ver = str(b.get("type") or q.get("type") or ""), str(b.get("version") or q.get("version") or "")
        if method == "POST":
            pl = migrate.plan(s, kind, ver)
            if not pl["ok"]:
                raise ValueError(" ".join(pl["blockers"]))
            if jobs.busy(sid, {"restore", "clone", "migrate"}):
                raise ValueError("C'è già una copia, un ripristino o una migrazione in corso")
            j = jobs.start("migrate", sid, user, lambda jb: migrate.run(jb, sid, user, kind, ver, str(b.get("name") or ""),
                                                                      str(b.get("mem") or ""), bool(b.get("start"))),
                           f"Migro {s['name']} verso {migrate.LABEL.get(kind, kind)}")
            auth.audit(user, sid, "server:migrate", f"{kind} {ver}")
            return {"job": j["id"]}
        return migrate.plan(s, kind, ver)

    if sub == "/clone" and method == "POST":
        need_admin(user)
        if jobs.busy(sid, {"restore", "clone"}):
            raise ValueError("C'è già una copia o un ripristino in corso")
        bk = str(b.get("backup") or "") or None
        if bk:
            backups.path_of(sid, bk)
        j = jobs.start("clone", sid, user, lambda jb: clone.clone(jb, sid, user, bk),
                       ("Backup in una copia: " if bk else "Copia di prova di ") + s["name"])
        auth.audit(user, sid, "server:clone")
        return {"job": j["id"]}

    if sub == "/discord-test" and method == "POST":
        need(user, sid, "settings")
        notify.test(s, str(b.get("url", "")).strip())
        return {"ok": True}

    if sub == "/bedrock":
        need(user, sid, "settings")
        if method == "POST":
            if b.get("action") == "install":
                if jobs.busy(sid, {"update"}):
                    raise ValueError("C'è già un aggiornamento in corso")
                j = jobs.start("update", sid, user, lambda jb: bedrock.install(jb, sid), "Installo Geyser e Floodgate")
                auth.audit(user, sid, "bedrock:install")
                return {"job": j["id"]}
            bedrock.configure(s)
            auth.audit(user, sid, "bedrock:configure")
        return bedrock.status(s)

    if sub == "/optimize":
        need(user, sid, "settings")
        if method == "POST":
            if b.get("action") == "undo":
                optimize.undo(s)
                auth.audit(user, sid, "optimize:undo")
                return dict(optimize.preview(servers.get(sid)), done=["Annullato: tornato come prima"])
            ids = [str(x) for x in b.get("ids") or []]
            if b.get("profile"):
                ids = ["profile:" + str(b["profile"])]
            done = optimize.apply(s, ids)
            auth.audit(user, sid, "optimize:apply", ", ".join(done))
            return dict(optimize.preview(servers.get(sid)), done=done)
        return optimize.preview(s)

    if sub == "/snapshots":
        need(user, sid, "settings")
        if method == "POST":
            if b.get("action") == "create":
                return {"name": snapshot.make(s, "creato a mano da " + user)}
            name = str(b.get("name", ""))
            if servers.st(sid)["active"] == "active":
                raise ValueError("Spegni il server prima di tornare indietro")
            j = jobs.start("restore", sid, user, lambda jb: snapshot.restore(jb, servers.get(sid), name), "Torno al punto di ripristino")
            auth.audit(user, sid, "snapshot:restore", name)
            return {"job": j["id"]}
        return {"snapshots": snapshot.listing(s)}

    if sub == "/worlds/download":
        need(user, sid, "files")
        p = worlds.export_path(s, q.get("f", ""))
        h.send_file(p, os.path.basename(p))
        return None

    if sub == "/worlds":
        need(user, sid, "files")
        if method == "POST":
            a = b.get("action")
            if a == "extra-new":
                need(user, sid, "settings")
                n = worlds.add_extra(s, b.get("name", ""), b.get("environment", "normal"),
                                     b.get("generator", "normal"), b.get("seed", ""), bool(b.get("structures", True)))
                auth.audit(user, sid, "world:extra-new", n)
                return dict(worlds.listing(s), note="Il mondo extra viene caricato al prossimo riavvio")
            if a in ("switch", "new"):
                need(user, sid, "settings")
                n = worlds.switch(s, b.get("name", ""), b.get("seed") if a == "new" else None)
                auth.audit(user, sid, "world:" + a, n)
                return dict(worlds.listing(s), note="Vale dal prossimo riavvio del server")
            if a == "delete":
                worlds.delete(s, b.get("name", ""))
                auth.audit(user, sid, "world:delete", b.get("name"))
            elif a == "import":
                j = jobs.start("world", sid, user, lambda jb: worlds.import_zip(jb, s, str(b.get("zip", "")), b.get("name", "")),
                               "Carico il mondo " + str(b.get("name", ""))[:30])
                auth.audit(user, sid, "world:import", b.get("zip"))
                return {"job": j["id"]}
            elif a == "export":
                j = jobs.start("world", sid, user, lambda jb: worlds.export_zip(jb, s, str(b.get("name", ""))),
                               "Preparo lo zip di " + str(b.get("name", ""))[:30])
                return {"job": j["id"]}
            else:
                raise ValueError("Azione sconosciuta")
        return worlds.listing(s)

    if sub == "/network":
        need_admin(user)
        if s["type"] != "velocity":
            raise ValueError("La rete si configura su un server Velocity")
        if method == "POST":
            r = network.apply(s, [str(x) for x in b.get("order") or []], bool(b.get("online")))
            auth.audit(user, sid, "network", ", ".join(r["names"]))
            return dict(network.info(servers.get(sid)), result=r)
        return network.info(s)

    if sub == "/bridge":
        need(user, sid, "settings")
        if method == "POST":
            a = b.get("action")
            ch = re.sub(r"\D", "", str(b.get("channel", "")))[:22]
            if a == "test":
                return {"ok": True, "bot": chatwatch.bridge_test(s, b.get("token"), ch)}
            if b.get("token"):
                chatwatch.save_secret(s, str(b["token"]))
            if b.get("forget"):
                chatwatch.save_secret(s, "")
            servers.update(sid, bridge_enabled=bool(b.get("enabled")), bridge_channel=ch)
            auth.audit(user, sid, "bridge", "on" if b.get("enabled") else "off")
            return chatwatch.bridge_info(servers.get(sid))
        return chatwatch.bridge_info(s)

    if sub == "/polls":
        need(user, sid, "players")
        if method == "POST":
            if b.get("action") == "close":
                chatwatch.close_poll(s)
                auth.audit(user, sid, "poll:close")
            else:
                p = chatwatch.create_poll(s, b.get("q", ""), b.get("options") or [], b.get("minutes", 5), user)
                auth.audit(user, sid, "poll:create", p["q"])
        out = []
        for p in reversed(chatwatch.polls(s)):
            out.append(dict(p, counts=chatwatch.results(p), voters=sorted(v["name"] for v in p["votes"].values())))
        return {"polls": out, "running": servers.st(sid)["active"] == "active"}

    if sub == "/inventory":
        need(user, sid, "players")
        if method == "POST":
            u, a = str(b.get("uuid", "")), b.get("action")
            if a == "clear":
                msg = inventory.clear(s, u, b.get("what", "inventory"), user)
            elif a == "restore":
                msg = inventory.restore(s, u, str(b.get("backup", "")))
            else:
                raise ValueError("Azione sconosciuta")
            auth.audit(user, sid, "inventory:" + str(a), u + " " + str(b.get("what") or b.get("backup") or ""))
            return {"ok": True, "msg": msg}
        if q.get("uuid"):
            return inventory.read(s, q["uuid"])
        return {"players": [{"uuid": p["uuid"], "name": p["name"], "seen": p["seen"]} for p in world.known_players(s)][:200]}

    if sub == "/logs":
        need(user, sid, "console")
        if not any(q.get(k) for k in ("q", "player", "kind")):
            return logsearch.days(s)
        return logsearch.search(s, q.get("q", "")[:100], q.get("player", "")[:16], q.get("from", ""), q.get("to", ""), q.get("kind", ""))

    if sub == "/audit":
        need_admin(user)
        return {"entries": auth.audit_tail(150, "", sid, q.get("q", "")[:80], "", int(q.get("before", 0) or 0))}

    if sub == "/delete" and method == "POST":
        need_admin(user)
        if servers.st(sid)["active"] == "active":
            raise ValueError("Spegni il server prima di eliminarlo")
        servers.remove(sid, delete_files=bool(b.get("delete_files")))
        auth.audit(user, sid, "server:delete", "con i file" if b.get("delete_files") else "")
        return {"ok": True}

    raise ApiError(404, "Non trovato")

