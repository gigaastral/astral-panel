"""Piccoli aggiornamenti TOML per soulshale.toml, senza dipendenze esterne."""
import json
import os
import re
import shutil


def _uncomment(value):
    quote = ""
    esc = False
    for i, c in enumerate(value):
        if esc:
            esc = False
        elif c == "\\" and quote == '"':
            esc = True
        elif quote and c == quote:
            quote = ""
        elif not quote and c in ('"', "'"):
            quote = c
        elif not quote and c == "#":
            return value[:i].strip()
    return value.strip()


def _decode(value):
    value = _uncomment(value)
    if value.lower() in ("true", "false"):
        return value.lower() == "true"
    if value.startswith('"'):
        try:
            return json.loads(value)
        except ValueError:
            return value.strip('"')
    if value.startswith("'"):
        return value.strip("'")
    try:
        return int(value)
    except ValueError:
        try:
            return float(value)
        except ValueError:
            return value


def get(text, key, section="", default=None):
    active = not section
    for line in (text or "").splitlines():
        m = re.match(r"^\s*\[([^]]+)\]\s*(?:#.*)?$", line)
        if m:
            active = m.group(1).strip() == section
            continue
        if active:
            m = re.match(r"^\s*([A-Za-z0-9_-]+)\s*=\s*(.*?)\s*$", line)
            if m and m.group(1) == key:
                return _decode(m.group(2))
    return default


def _encode(value):
    if isinstance(value, bool):
        return "true" if value else "false"
    if isinstance(value, (int, float)):
        return str(value)
    return json.dumps(str(value), ensure_ascii=False)


def set_values(text, values, section=""):
    lines = (text or "").splitlines()
    start, end = 0, len(lines)
    found = not section
    if section:
        for i, line in enumerate(lines):
            m = re.match(r"^\s*\[([^]]+)\]\s*(?:#.*)?$", line)
            if m and m.group(1).strip() == section:
                start, found = i + 1, True
                end = len(lines)
                for j in range(start, len(lines)):
                    if re.match(r"^\s*\[[^]]+\]", lines[j]):
                        end = j
                        break
                break
    if section and not re.fullmatch(r"[A-Za-z0-9_.-]+", section):
        raise ValueError("Sezione TOML non valida")
    missing = []
    for key, value in values.items():
        if not re.fullmatch(r"[A-Za-z0-9_-]+", key):
            raise ValueError("Chiave TOML non valida")
        pattern = re.compile(rf"^(\s*){re.escape(key)}\s*=\s*(.*?)(\s+#.*)?$")
        hit = None
        comment = ""
        for i in range(start, end):
            m = pattern.match(lines[i])
            if m:
                hit = i
                comment = m.group(3) or ""
                break
        row = f"{key} = {_encode(value)}{comment}"
        if hit is None:
            missing.append(row)
        else:
            lines[hit] = row
    if missing:
        if not found:
            if lines and lines[-1].strip():
                lines.append("")
            lines.append(f"[{section}]")
            start = end = len(lines)
        lines[start:end] += missing
    return "\n".join(lines).rstrip() + "\n"


def read(s):
    path = os.path.join(s["dir"], "soulshale.toml")
    try:
        with open(path, encoding="utf-8") as f:
            return path, f.read()
    except OSError:
        return path, ""


def write(s, changes):
    """changes = {section: {key: value}}; crea un backup e sostituisce il TOML in modo atomico."""
    path, text = read(s)
    for section, values in changes.items():
        text = set_values(text, values, section)
    if os.path.isfile(path):
        shutil.copy2(path, path + ".prima-di-astral")
    tmp = path + ".astral-tmp"
    with open(tmp, "w", encoding="utf-8", newline="\n") as f:
        f.write(text)
    if os.path.isfile(path):
        shutil.copymode(path, tmp)
    os.replace(tmp, path)
    if not __import__("store").DEMO:
        import create
        create.chown_tree(os.path.dirname(path), s["user"])
    return text


def remove_section(s, section):
    if not re.fullmatch(r"[A-Za-z0-9_.-]+", section):
        raise ValueError("Sezione TOML non valida")
    path, text = read(s)
    lines = text.splitlines(True)
    start = end = None
    for i, line in enumerate(lines):
        m = re.match(r"^\s*\[([^]]+)\]\s*(?:#.*)?$", line)
        if m and m.group(1).strip() == section:
            start = i
            end = len(lines)
            for j in range(i + 1, len(lines)):
                if re.match(r"^\s*\[[^]]+\]", lines[j]):
                    end = j
                    break
            break
    if start is None:
        raise ValueError("Sezione non trovata")
    del lines[start:end]
    tmp = path + ".astral-tmp"
    with open(tmp, "w", encoding="utf-8", newline="\n") as f:
        f.write("".join(lines).rstrip() + "\n")
    if os.path.isfile(path):
        shutil.copymode(path, tmp)
    os.replace(tmp, path)
    if not __import__("store").DEMO:
        import create
        create.chown_tree(os.path.dirname(path), s["user"])
