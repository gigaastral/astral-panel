"""Rete di server con Velocity: un solo indirizzo per gli amici e /server per spostarsi tra i mondi.
Il proxy è un server del pannello di tipo «velocity»; qui si collegano i server Paper/Purpur dietro di lui."""
import os
import re
import secrets
import shutil

import mc
import optimize
import servers

BACKEND_TYPES = ("paper", "purpur", "soulshale")


def _short(s):
    return re.sub(r"[^a-z0-9]", "", s["name"].lower())[:16] or s["id"].split("-")[0]


def secret(proxy):
    p = os.path.join(proxy["dir"], "forwarding.secret")
    if not os.path.isfile(p):
        with open(p, "w") as f:
            f.write(secrets.token_urlsafe(24))
    with open(p) as f:
        return f.read().strip()


def initial_toml(name, port):
    return f'''# Creato da Astral Panel. Le sezioni [servers] e il resto si cambiano dal pannello (Rete di server).
config-version = "2.7"
bind = "0.0.0.0:{port}"
motd = "<#ff6a5c>{name.replace('"', '')}"
show-max-players = 20
online-mode = false
force-key-authentication = false
prevent-client-proxy-connections = false
player-info-forwarding-mode = "modern"
forwarding-secret-file = "forwarding.secret"
announce-forge = false
kick-existing-players = false
ping-passthrough = "DISABLED"

[servers]
try = []

[forced-hosts]

[advanced]
compression-threshold = 256
login-ratelimit = 3000

[query]
enabled = false
'''


def info(proxy):
    others = [s for s in servers.all_servers() if s["id"] != proxy["id"] and s["type"] != "velocity"]
    return {"backends": [{"id": s["id"], "name": s["name"], "type": s["type"], "port": s["port"], "short": _short(s),
                          "supported": s["type"] in BACKEND_TYPES, "on": s["id"] in proxy["net_backends"],
                          "same_port": int(s["port"]) == int(proxy["port"])} for s in others],
            "order": proxy["net_backends"], "online": proxy["net_online"], "port": proxy["port"]}


def _set_toml_key(text, key, value):
    line = f"{key} = {value}"
    if re.search(rf"(?m)^{re.escape(key)}\s*=", text):
        return re.sub(rf"(?m)^{re.escape(key)}\s*=.*$", line, text, count=1)
    return line + "\n" + text


def _replace_section(text, name, body):
    m = re.search(rf"(?m)^\[{re.escape(name)}\]\s*$", text)
    if not m:
        return text.rstrip() + f"\n\n[{name}]\n{body}\n"
    nxt = re.search(r"(?m)^\[[^\]]+\]\s*$", text[m.end():])
    end = m.end() + nxt.start() if nxt else len(text)
    return text[:m.end()] + "\n" + (body + "\n\n" if body else "\n") + text[end:].lstrip("\n")


def apply(proxy, order, online):
    lst = {s["id"]: s for s in servers.all_servers()}
    order = [sid for sid in order if sid in lst and lst[sid]["type"] in BACKEND_TYPES and sid != proxy["id"]]
    if not order:
        raise ValueError("Scegli almeno un server Paper, Purpur o Soulshale da mettere dietro il proxy")
    for sid in order:
        if int(lst[sid]["port"]) == int(proxy["port"]):
            raise ValueError(f"«{lst[sid]['name']}» usa la stessa porta del proxy: cambiagliela (es. 25566)")
    sec = secret(proxy)
    for old in proxy["net_backends"]:
        if old not in order and old in lst:
            remove_backend(lst[old])
    # 1) il proxy
    p = os.path.join(proxy["dir"], "velocity.toml")
    try:
        with open(p, encoding="utf-8") as f:
            t = f.read()
    except OSError:
        t = initial_toml(proxy["name"], proxy["port"])
    t = _set_toml_key(t, "online-mode", "true" if online else "false")
    t = _set_toml_key(t, "player-info-forwarding-mode", '"modern"')
    t = _set_toml_key(t, "forwarding-secret-file", '"forwarding.secret"')
    t = _set_toml_key(t, "bind", f'"0.0.0.0:{proxy["port"]}"')
    names = []
    body = []
    for sid in order:
        n = _short(lst[sid])
        while n in names:
            n += "x"
        names.append(n)
        body.append(f'{n} = "127.0.0.1:{lst[sid]["port"]}"')
    body.append("try = [" + ", ".join(f'"{n}"' for n in names) + "]")
    t = _replace_section(t, "servers", "\n".join(body))
    t = _replace_section(t, "forced-hosts", "")
    with open(p + ".astral-tmp", "w", encoding="utf-8") as f:
        f.write(t)
    os.replace(p + ".astral-tmp", p)
    # 2) i server dietro
    missing = []
    for sid in order:
        s = lst[sid]
        if s["type"] == "soulshale":
            import soulcfg
            # Soulshale's backend stays online-mode=true; the proxy supplies the
            # authenticated profile after validating the modern-forwarding secret.
            soulcfg.write(s, {"proxy": {"velocity-secret": sec,
                                         "allow-direct-connections": False}})
            continue
        pg = os.path.join(s["dir"], "config", "paper-global.yml")
        if not os.path.isfile(pg):
            missing.append(s["name"])
            continue
        with open(pg, encoding="utf-8") as f:
            y = f.read()
        for path, val in ((["proxies", "velocity", "enabled"], "true"), (["proxies", "velocity", "online-mode"], "true" if online else "false"),
                          (["proxies", "velocity", "secret"], f"'{sec}'"), (["proxies", "bungee-cord", "online-mode"], "false")):
            new = optimize.yaml_set(y, path, val)
            if new is not None:
                y = new
        shutil.copy2(pg, pg + ".prima-della-rete")
        with open(pg, "w", encoding="utf-8") as f:
            f.write(y)
        mc.write_props(s["dir"], {"online-mode": "false"})
    import create
    for sid in order:
        create.chown_tree(lst[sid]["dir"], lst[sid]["user"])
    create.chown_tree(proxy["dir"], proxy["user"])
    servers.update(proxy["id"], net_backends=order, net_online=bool(online))
    return {"names": names, "missing": missing}


def remove_backend(s):
    """Toglie un server dalla rete: torna raggiungibile da solo."""
    if s["type"] == "soulshale":
        import soulcfg
        # Clear forwarding without overwriting the backend's chosen online-mode.
        soulcfg.write(s, {"proxy": {"velocity-secret": "",
                                     "allow-direct-connections": True}})
        return
    pg = os.path.join(s["dir"], "config", "paper-global.yml")
    if os.path.isfile(pg):
        with open(pg, encoding="utf-8") as f:
            y = f.read()
        new = optimize.yaml_set(y, ["proxies", "velocity", "enabled"], "false")
        if new is not None:
            with open(pg, "w", encoding="utf-8") as f:
                f.write(new)
