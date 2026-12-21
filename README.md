<div align="center">

<img src="docs/banner.png" alt="Astral Panel" width="100%">

<br>

[![Release](https://img.shields.io/github/v/release/gigaastral/astral-panel?style=for-the-badge&color=ff3029&labelColor=3b0d0c&logo=github&logoColor=ffdcd8)](https://github.com/gigaastral/astral-panel/releases)
[![License: MIT](https://img.shields.io/badge/license-MIT-ff5a4f?style=for-the-badge&labelColor=3b0d0c)](LICENSE)
[![Python](https://img.shields.io/badge/python-3.8%2B-ff7d73?style=for-the-badge&labelColor=3b0d0c&logo=python&logoColor=ffdcd8)](#-requirements)
[![Android](https://img.shields.io/badge/android-10%2B-ff9e96?style=for-the-badge&labelColor=3b0d0c&logo=android&logoColor=ffdcd8)](#-android-app)
[![Dependencies](https://img.shields.io/badge/dependencies-zero-ffbdb7?style=for-the-badge&labelColor=3b0d0c)](#-under-the-hood)

**A pixel-art control panel for Minecraft servers that actually feels good on a phone.**<br>
Create servers in one tap, watch the live console, manage files, backups, schedules and friends —<br>
all from a single `curl | bash` on any Debian, Ubuntu or Arch machine. ✨

[**Install**](#-install-in-one-command) · [**Try the demo**](#-try-it-locally) · [**Android app**](#-android-app) · [**Features**](#-features) · [**FAQ**](#-faq)

<br>

<img src="docs/showcase.png" alt="Astral Panel on a phone: home, live console and new-server wizard" width="100%">

</div>

<br>

## ✨ Why Astral Panel?

Most Minecraft panels are built for a desktop browser and a sysadmin. Astral Panel is built for the moment your friend texts *"server's down??"* while you're on the bus.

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
| 🦀 | **Soulshale** | Run the Rust server [Soulshale](https://github.com/hthoene/soulshale) with no Java at all: far less RAM and CPU, perfect for small machines. Downloaded and verified (SHA-256) for you, updated from the panel. |
| ⚡ | **One-tap creation** | Pick **Paper**, **Vanilla**, **Fabric** or **Purpur** and any version. Astral Panel downloads the jar from the official source and picks (or installs) the right Java for you. |
| 📦 | **Import** | Already have a server folder? Import it in seconds — the installer even finds existing servers for you. |
| 🖥️ | **Live console** | Output streams as it happens. Search it, filter to *chat & joins only*, and use quick-command chips. |
| 👥 | **Players** | See who's online, kick, ban, op, change game mode, manage the whitelist. |
| 📁 | **File manager** | Browse, edit configs in-browser, upload plugins & mods, download, rename, delete, unzip archives. |
| 💾 | **Backups** | One tap or scheduled, safe even while the server is running (`save-off` → zip → `save-on`). Download or restore anytime; old ones are pruned automatically. |
| 🔄 | **Auto-updates** | Keeps the server jar fresh: new builds of the same version, or even the next Minecraft version as soon as Paper/Purpur release it (with a world backup first and the right Java installed for you). New files are swapped in at the next restart, old ones are kept. |
| 🧩 | **Plugin store** | Search and install plugins & mods from Modrinth, see which ones have updates, update them all in one tap — or automatically. |
| 🩺 | **Crash diagnosis** | When a server crashes, the panel reads the crash report and logs and tells you in plain words what broke (an outdated plugin, wrong Java, port taken, out of memory…) with a one-tap fix. |
| 🆕 | **Update alerts** | When a new Astral Panel release is out, admins see it when they open the panel or the app and can install it with one tap (**Update now**, Minecraft servers stay on); the Android app also offers its new APK. Operators get a message in the Minecraft chat. |
| 🔔 | **Discord notifications** | A webhook per server: started, stopped, crashed (with the reason), players joining and leaving, backups, updates. |
| ⏰ | **Schedules** | Restarts, backups, start/stop and custom commands — daily at a time or every *N* hours, with an in-game countdown for players. |
| 🔐 | **Users & permissions** | Give friends access to only *some* servers and only *some* powers: power, console, players, files, backups, schedules, settings. |
| 📈 | **Stats** | CPU, RAM and player-count charts for every server and for the whole machine, over the last 24 hours. |
| 📜 | **Audit log** | Who did what, and when — filter by user, server and action, search, and a per-server view. |
| ⚙️ | **Easy settings** | Difficulty, game mode, PvP, whitelist, MOTD, memory, auto-start, restart-on-crash — no YAML required. |
| 🌍 | **English & Italian** | Pick your language on first launch, switch anytime. In-game warnings follow it too. |
| 🎨 | **Colours & theme** | Red, pink, lilac, sky, mint, peach or any colour you like; light, dark or automatic; your own panel logo. |
| 📦 | **Modpacks** | Create a server from any Modrinth modpack (Fabric, Forge, NeoForge): mods, loader and the right Java in one go. |
| 📱 | **Bedrock players** | One tap installs and sets up Geyser + Floodgate, so friends on phones and consoles can join. |
| 🚀 | **Optimise** | Paper and Java tweaks for small machines (activation range, redstone, Aikar flags, memory), with undo. |
| ⏪ | **Restore points** | Plugins, configs and the server jar are saved before every update; go back in one tap if it won't start. |
| 🌐 | **Server network** | Velocity proxy: one address, `/server` to move between worlds, secure modern forwarding set up for you. |
| 🗺️ | **Worlds** | Switch, create, upload and download worlds; the old ones stay saved. |
| 🎒 | **Inventories** | See any player's inventory, armour, ender chest and position — clear or restore them from a backup. |
| 💬 | **Discord chat bridge** | Game chat and a Discord channel, both ways. |
| 🗳️ | **In-game polls** | Ask a question from the panel; players vote by tapping in chat. |
| 🔎 | **Log search** | Search every old log (even compressed) by word, player, day or type. |
| 🌡️ | **Machine health** | Temperature, per-core CPU and disk activity with an overheat alert, plus a built-in internet speed test. |
| ✍️ | **Smart editor** | Syntax colours and error checks for YAML, JSON, properties and TOML before you save. |

## 🎨 Make it yours

Astral Panel comes in red, but you can pick another colour from **My account › Appearance**. The whole panel follows — buttons, charts, even the grass block.

<div align="center"><img src="docs/colors.png" alt="Astral Panel in red, lilac, sky, mint, peach and pink" width="100%"></div>


## 🚀 Install in one command

On a fresh **Debian 11+**, **Ubuntu 22.04+** or **Arch-based** (Arch, CachyOS, Manjaro…) machine, as root:

```bash
curl -fsSL https://raw.githubusercontent.com/gigaastral/astral-panel/main/install.sh | sudo bash
```

The installer is friendly and asks before doing anything big. It will:

1. 🐍 install Python and Java 21 if they're missing;
2. 👑 create your admin account;
3. 🔎 look for Minecraft servers already on the machine and offer to import them;
4. 🌍 ask how you want to reach the panel, and walk you through it:
   - **home only** (`http://192.168.x.x:8765`);
   - **from anywhere with a free DuckDNS address + HTTPS** — perfect for a PC or console at home: it sets up DuckDNS (auto-updated every 5 minutes), tells you exactly which ports to forward on your router, checks for CGNAT and gets the certificate with [Caddy](https://caddyserver.com);
   - **from anywhere with your own domain + HTTPS** (or a free `1-2-3-4.sslip.io` address on a VPS);
   - **privately with [Tailscale](https://tailscale.com)**, no ports to open;
5. 🌙 offer 24/7 tweaks: no sleep/suspend, optional boot without desktop, a RAM tip for Minecraft;
6. 🎉 print the address to open (and the one for your friends in Minecraft).

Changed your mind later? Run the guided setup again without reinstalling:

```bash
curl -fsSL https://raw.githubusercontent.com/gigaastral/astral-panel/main/install.sh | sudo bash -s -- --configura
```

> [!IMPORTANT]
> On a VPS, open these ports in your hosting provider's firewall: **80** and **443** (or **8765** without HTTPS), plus your Minecraft ports (**25565** and up). At home, the installer tells you what to forward on your router.

**Updating** is the same command again. Your servers, users, backups and settings are left untouched. Coming from **Pinky Panel** (this project's old name)? The same command turns it into Astral Panel and keeps everything: servers, users, backups and settings. Your Minecraft servers restart once, for about a minute.

## 📲 Android app

<img src="docs/icon.png" align="right" width="96" alt="App icon">

Grab **`AstralPanel.apk`** from the [latest release](https://github.com/gigaastral/astral-panel/releases/latest), open it on your phone and allow the install. On first launch, choose your language and type your panel's address — that's it.

The app supports file uploads and downloads, follows your system's light/dark theme and handles Android's predictive back gesture.

On **iPhone**, or if you prefer the browser, open the panel and tap **Share → Add to Home Screen**.

## 🧸 Try it locally

No Linux server needed — demo mode simulates a couple of servers, players included:

```bash
git clone https://github.com/gigaastral/astral-panel
cd astral-panel
python3 panel/astral.py --demo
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
- The panel runs as root because it manages system services; **Minecraft servers run as the unprivileged `astral` user**.
- File access is locked to each server's own folder.

> [!WARNING]
> The **Files** and **Settings** permissions can run code on your machine (plugins, mods, Java arguments). Only give them to people you trust — and always use HTTPS when the panel is reachable from the internet.

## 🧁 Under the hood

```
panel/            the backend — Python standard library only
├── astral.py     entry point & command-line tools
├── servers.py    systemd services, console, stats
├── create.py     Paper / Vanilla / Fabric / Purpur downloads, Java management
├── soulshale.py  Soulshale (Rust server) releases, checksums, install
├── backups.py    zip backups & restore
├── updates.py    server jar & Modrinth plugin updates
├── crash.py      crash diagnosis
├── notify.py     Discord notifications
├── selfupdate.py new Astral Panel releases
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

Each server runs as `astral-srv-<id>.service`. Its launch script holds a named pipe open as Java's stdin, so the panel can type commands into the real console; stdout goes to a log file the UI streams by byte offset. Server status comes from the standard Minecraft *Server List Ping*, so no RCON password is ever needed.
</details>

<details>
<summary><b>Where is my data?</b></summary>
<br>

Everything lives in `/var/lib/astral`: `servers/` for servers created by the panel, `backups/`, `meta/` for console logs and launch scripts, plus `users.json`, `servers.json` and `config.json`. Imported servers stay where they were.
</details>

<details>
<summary><b>Handy commands</b></summary>
<br>

```bash
journalctl -u astral-panel -f                        # panel logs
systemctl status 'astral-srv-*'                      # all Minecraft servers
sudo ASTRAL_DATA=/var/lib/astral python3 /opt/astral-panel/panel/astral.py add-admin NAME   # forgot your password?
```
</details>

<details>
<summary><b>Uninstalling</b></summary>
<br>

```bash
systemctl disable --now astral-panel 'astral-srv-*'
rm -rf /opt/astral-panel /etc/systemd/system/astral-*
# only if you don't need your servers and backups anymore:
rm -rf /var/lib/astral
```
</details>

## 📋 Requirements

| | |
|---|---|
| **OS** | Debian 11+, Ubuntu 22.04+ or Arch-based, with systemd (other distros work if you install Python & Java yourself) |
| **Python** | 3.8 or newer (installed automatically) |
| **Java** | Installed automatically per Minecraft version: 17, 21 or 25 |
| **RAM** | Whatever your Minecraft servers need — the panel itself is tiny |

## ❓ FAQ

**Which languages are there?** — English 🇬🇧 and Italian 🇮🇹. Adding one is a single dictionary in `web/i18n.js` — translations are very welcome!

**Can I use it next to another panel?** — Yes, as long as they don't manage the same server folder.

**Does it work with modpacks?** — Import the modpack's server folder and choose *script* launch mode if it ships its own `run.sh`.

**Does it support Bedrock?** — Java Edition only in the panel (Geyser works as a plugin). Soulshale servers have their own early Bedrock support, configured in `soulshale.toml`.

## 🤝 Contributing

Issues and pull requests are welcome! Run the demo with `python3 panel/astral.py --demo` while hacking on the UI. To build the Android app locally: `bash android/build.sh` (needs the Android SDK). Every `v*` tag builds the APK on GitHub Actions and attaches it to the release.

## 💌 License

[MIT](LICENSE) © gigaastral

<sub>Minecraft is a trademark of Mojang AB. Astral Panel is not affiliated with or endorsed by Mojang or Microsoft.</sub>

<div align="center"><br>Made with ✨ under the stars</div>
