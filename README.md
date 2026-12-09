<div align="center">

<img src="docs/banner.png" alt="Pinky Panel" width="100%">

<br>

[![Release](https://img.shields.io/github/v/release/gigaastral/pinky-panel?style=for-the-badge&color=ff4f9a&labelColor=3b0d27&logo=github&logoColor=ffd6e8)](https://github.com/gigaastral/pinky-panel/releases)
[![License: MIT](https://img.shields.io/badge/license-MIT-ff7eb6?style=for-the-badge&labelColor=3b0d27)](LICENSE)
[![Python](https://img.shields.io/badge/python-3.8%2B-ff9ec9?style=for-the-badge&labelColor=3b0d27&logo=python&logoColor=ffd6e8)](#-requirements)
[![Android](https://img.shields.io/badge/android-10%2B-ffb3d6?style=for-the-badge&labelColor=3b0d27&logo=android&logoColor=ffd6e8)](#-android-app)
[![Dependencies](https://img.shields.io/badge/dependencies-zero-ffc9e3?style=for-the-badge&labelColor=3b0d27)](#-under-the-hood)

**A pink, pixel-art control panel for Minecraft servers that actually feels good on a phone.**<br>
Create servers in one tap, watch the live console, manage files, backups, schedules and friends —<br>
all from a single `curl | bash` on any Debian or Ubuntu VPS. 🌸

[**Install**](#-install-in-one-command) · [**Try the demo**](#-try-it-locally) · [**Android app**](#-android-app) · [**Features**](#-features) · [**FAQ**](#-faq)

<br>

<img src="docs/showcase.png" alt="Pinky Panel on a phone: home, live console and new-server wizard" width="100%">

</div>

<br>

## 💗 Why Pinky Panel?

Most Minecraft panels are built for a desktop browser and a sysadmin. Pinky Panel is built for the moment your friend texts *"server's down??"* while you're on the bus.

<table>
<tr>
<td width="33%" valign="top">

### 📱 Phone first
Big tap targets, a bottom hotbar, light & dark themes, installable as an app (PWA) — plus a native Android app.

</td>
<td width="33%" valign="top">

### 🪶 Tiny & dependency-free
Pure Python standard library and vanilla JS. No Docker, no database, no Node, no build step.

</td>
<td width="33%" valign="top">

### 🛡️ Solid underneath
Every server is a real `systemd` service: it survives panel restarts and updates, and boots with your machine.

</td>
</tr>
</table>

## ✨ Features

| | Feature | What you get |
|:-:|---|---|
| 🧱 | **Multiple servers** | Run as many servers as your machine can handle, each with its own port, memory and Java version. |
| ⚡ | **One-tap creation** | Pick **Paper**, **Vanilla**, **Fabric** or **Purpur** and any version. Pinky downloads the jar from the official source and picks (or installs) the right Java for you. |
| 📦 | **Import** | Already have a server folder? Import it in seconds — the installer even finds existing servers for you. |
| 🖥️ | **Live console** | Output streams as it happens. Search it, filter to *chat & joins only*, and use quick-command chips. |
| 👥 | **Players** | See who's online, kick, ban, op, change game mode, manage the whitelist. |
| 📁 | **File manager** | Browse, edit configs in-browser, upload plugins & mods, download, rename, delete, unzip archives. |
| 💾 | **Backups** | One tap or scheduled, safe even while the server is running (`save-off` → zip → `save-on`). Download or restore anytime; old ones are pruned automatically. |
| ⏰ | **Schedules** | Restarts, backups, start/stop and custom commands — daily at a time or every *N* hours, with an in-game countdown for players. |
| 🔐 | **Users & permissions** | Give friends access to only *some* servers and only *some* powers: power, console, players, files, backups, schedules, settings. |
| 📈 | **Stats** | CPU, RAM and player-count charts for every server and for the whole machine, over the last 24 hours. |
| 📜 | **Audit log** | Who did what, and when. |
| ⚙️ | **Easy settings** | Difficulty, game mode, PvP, whitelist, MOTD, memory, auto-start, restart-on-crash — no YAML required. |
| 🌍 | **English & Italian** | Pick your language on first launch, switch anytime. In-game warnings follow it too. |
| 🎨 | **Six colours** | Pink, lilac, sky, mint, peach or cherry — light and dark. |

## 🎨 Not a fan of pink?

Pick another colour from **My account › Appearance**. The whole panel follows — buttons, charts, even the grass block.

<div align="center"><img src="docs/colors.png" alt="Pinky Panel in pink, lilac, sky, mint, peach and cherry" width="100%"></div>

There's just one catch: stray from pink and it's not really *Pinky* anymore, so the panel quietly renames itself **(not) Pinky Panel** — in Italian, **(non) Pinky Panel**. On Android the app's name on your home screen changes too. 💅

## 🚀 Install in one command

On a fresh **Debian 11+** or **Ubuntu 22.04+** VPS, as root:

```bash
curl -fsSL https://raw.githubusercontent.com/gigaastral/pinky-panel/main/install.sh | sudo bash
```

The installer is friendly and asks before doing anything big. It will:

1. 🐍 install Python and Java 21 if they're missing;
2. 👑 create your admin account;
3. 🔎 look for Minecraft servers already on the machine and offer to import them;
4. 🔒 optionally set up **HTTPS** with [Caddy](https://caddyserver.com) — on your own domain, or on a free `1-2-3-4.sslip.io` address if you don't have one;
5. 🎉 print the address to open.

> [!IMPORTANT]
> Open these ports in your hosting provider's firewall: **80** and **443** (or **8765** without HTTPS), plus your Minecraft ports (**25565** and up).

**Updating** is the same command again. Your servers, users, backups and settings are left untouched. Upgrading from Pinky Panel 1 is automatic too: it keeps your password and moves your server over.

## 📲 Android app

<img src="docs/icon.png" align="right" width="96" alt="App icon">

Grab **`PinkyPanel.apk`** from the [latest release](https://github.com/gigaastral/pinky-panel/releases/latest), open it on your phone and allow the install. On first launch, choose your language and type your panel's address — that's it.

The app supports file uploads and downloads, follows your system's light/dark theme and handles Android's predictive back gesture.

On **iPhone**, or if you prefer the browser, open the panel and tap **Share → Add to Home Screen**.

## 🧸 Try it locally

No Linux server needed — demo mode simulates a couple of servers, players included:

```bash
git clone https://github.com/gigaastral/pinky-panel
cd pinky-panel
python3 panel/pinky.py --demo
```

Open <http://127.0.0.1:8765> and log in with **`admin` / `demo`** — or **`amico` / `demo`** to see what a friend with limited permissions sees.

## 🖼️ Gallery

<div align="center">
<table>
<tr>
<td align="center"><img src="docs/screens/server.png" width="200"><br><sub><b>Server overview</b></sub></td>
<td align="center"><img src="docs/screens/players.png" width="200"><br><sub><b>Players</b></sub></td>
<td align="center"><img src="docs/screens/files.png" width="200"><br><sub><b>File manager</b></sub></td>
<td align="center"><img src="docs/screens/tasks.png" width="200"><br><sub><b>Schedules</b></sub></td>
</tr>
</table>
</div>

## 🔒 Security

- Passwords are hashed with **PBKDF2**; 5 wrong attempts lock the login for 5 minutes.
- Sessions are signed, `HttpOnly`, `SameSite=Strict` cookies, and every API call needs a custom header (CSRF protection). "Log out everywhere" invalidates all sessions at once.
- A strict Content-Security-Policy is sent on every page.
- The panel runs as root because it manages system services; **Minecraft servers run as the unprivileged `pinky` user**.
- File access is locked to each server's own folder.

> [!WARNING]
> The **Files** and **Settings** permissions can run code on your machine (plugins, mods, Java arguments). Only give them to people you trust — and always use HTTPS when the panel is reachable from the internet.

## 🧁 Under the hood

```
panel/            the backend — Python standard library only
├── pinky.py      entry point & command-line tools
├── servers.py    systemd services, console, stats
├── create.py     Paper / Vanilla / Fabric / Purpur downloads, Java management
├── backups.py    zip backups & restore
├── files.py      sandboxed file manager
├── scheduler.py  scheduled tasks
├── auth.py       users, sessions, permissions, audit log
└── web.py        HTTP API & static files
web/              the UI — HTML, CSS and vanilla JS, no framework (translations in i18n.js)
android/          the Android app — Java, built without Gradle
install.sh        the installer / updater
```

<details>
<summary><b>How does the live console work without RCON?</b></summary>
<br>

Each server runs as `pinky-srv-<id>.service`. Its launch script holds a named pipe open as Java's stdin, so the panel can type commands into the real console; stdout goes to a log file the UI streams by byte offset. Server status comes from the standard Minecraft *Server List Ping*, so no RCON password is ever needed.
</details>

<details>
<summary><b>Where is my data?</b></summary>
<br>

Everything lives in `/var/lib/pinky`: `servers/` for servers created by the panel, `backups/`, `meta/` for console logs and launch scripts, plus `users.json`, `servers.json` and `config.json`. Imported servers stay where they were.
</details>

<details>
<summary><b>Handy commands</b></summary>
<br>

```bash
journalctl -u pinky-panel -f                        # panel logs
systemctl status 'pinky-srv-*'                      # all Minecraft servers
sudo PINKY_DATA=/var/lib/pinky python3 /opt/pinky-panel/panel/pinky.py add-admin NAME   # forgot your password?
```
</details>

<details>
<summary><b>Uninstalling</b></summary>
<br>

```bash
systemctl disable --now pinky-panel 'pinky-srv-*'
rm -rf /opt/pinky-panel /etc/systemd/system/pinky-*
# only if you don't need your servers and backups anymore:
rm -rf /var/lib/pinky
```
</details>

## 📋 Requirements

| | |
|---|---|
| **OS** | Debian 11+ or Ubuntu 22.04+ with systemd (other distros work if you install Python & Java yourself) |
| **Python** | 3.8 or newer (installed automatically) |
| **Java** | Installed automatically per Minecraft version: 17, 21 or 25 |
| **RAM** | Whatever your Minecraft servers need — the panel itself is tiny |

## ❓ FAQ

**Which languages are there?** — English 🇬🇧 and Italian 🇮🇹. Adding one is a single dictionary in `web/i18n.js` — translations are very welcome!

**Can I use it next to another panel?** — Yes, as long as they don't manage the same server folder.

**Does it work with modpacks?** — Import the modpack's server folder and choose *script* launch mode if it ships its own `run.sh`.

**Does it support Bedrock?** — No, Java Edition only (Geyser works as a plugin, though).

## 🤝 Contributing

Issues and pull requests are welcome! Run the demo with `python3 panel/pinky.py --demo` while hacking on the UI. To build the Android app locally: `bash android/build.sh` (needs the Android SDK). Every `v*` tag builds the APK on GitHub Actions and attaches it to the release.

## 💌 License

[MIT](LICENSE) © gigaastral

<sub>Minecraft is a trademark of Mojang AB. Pinky Panel is not affiliated with or endorsed by Mojang or Microsoft.</sub>

<div align="center"><br>Made with 💗 and a lot of pink</div>
