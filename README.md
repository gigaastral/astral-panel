# Pinky Panel ♥

Un pannello rosa per gestire i tuoi server Minecraft **dal telefono**. Si installa con un comando su un VPS Debian o Ubuntu, non ha dipendenze oltre a Python 3 e ha anche un'app Android.

*A pink, phone-first control panel for Minecraft servers. One-command install on Debian/Ubuntu, no dependencies beyond Python 3, plus an Android app. The interface is in Italian. [English summary below](#english).*

## Cosa fa

- **Più server sulla stessa macchina**, ognuno con la sua porta, la sua memoria e la sua versione di Java.
- **Crea un server in un tocco**: Paper, Vanilla, Fabric o Purpur, in qualsiasi versione. Il pannello scarica il file giusto dalle fonti ufficiali e sceglie la versione di Java adatta. Puoi anche **importare** una cartella che hai già.
- **Console dal vivo**: vedi l'output del server mentre scrivi i comandi, con ricerca e filtro "solo chat".
- **Giocatori**: chi è online, espelli, banna, rendi operatore, cambia modalità di gioco, whitelist.
- **File**: sfoglia, modifica i file di configurazione, carica plugin e mod, scarica, rinomina, elimina, estrai archivi .zip.
- **Backup**: con un tocco o pianificati, anche a server acceso. Si scaricano e si ripristinano dal pannello.
- **Pianificazioni**: riavvii, backup, accensioni e comandi a orari fissi o ogni tot ore, con avviso ai giocatori.
- **Utenti con permessi**: dai agli amici accesso solo a certi server e solo a certe cose (accendere, console, file…).
- **Statistiche**: CPU, memoria e giocatori di ogni server, con grafici delle ultime 24 ore.
- **Registro attività**: chi ha fatto cosa e quando.
- **Impostazioni facili**: difficoltà, modalità, whitelist, PvP, memoria, avvio automatico, riavvio dopo un crash.

I server girano come servizi di sistema: restano accesi anche se il pannello si riavvia o si aggiorna, e ripartono da soli quando riavvii la macchina.

## Installazione

Su un VPS con Debian 11+ o Ubuntu 22.04+, come root:

```bash
curl -fsSL https://raw.githubusercontent.com/gigaastral/pinky-panel/main/install.sh | sudo bash
```

L'installer:

1. installa Python e Java 21 se mancano;
2. ti fa creare l'utente amministratore;
3. trova i server Minecraft già presenti e ti chiede se aggiungerli;
4. se vuoi, attiva HTTPS con [Caddy](https://caddyserver.com): con il tuo dominio oppure con un indirizzo gratuito del tipo `1-2-3-4.sslip.io`.

Alla fine ti scrive l'indirizzo da aprire. Ricordati di aprire nel firewall del tuo hosting le porte **80 e 443** (o la **8765** senza HTTPS) e le porte dei server Minecraft (**25565** in su).

**Aggiornare:** rilancia lo stesso comando. Server, utenti, backup e impostazioni restano come sono.

## App Android

Scarica `PinkyPanel.apk` dalla pagina [Releases](https://github.com/gigaastral/pinky-panel/releases), aprilo sul telefono e consenti l'installazione. Al primo avvio scrivi l'indirizzo del tuo pannello. L'app supporta il caricamento e lo scaricamento dei file e segue il tema chiaro o scuro del telefono.

Su iPhone, o se preferisci il browser: apri il pannello e usa «Aggiungi alla schermata Home».

## Provarlo sul computer

Non serve un server Linux: la modalità demo usa server finti.

```bash
git clone https://github.com/gigaastral/pinky-panel
cd pinky-panel
python3 panel/pinky.py --demo
```

Apri http://127.0.0.1:8765 ed entra con **admin** / **demo**, oppure **amico** / **demo** per vedere un utente con pochi permessi.

## Sicurezza

- Le password sono salvate con PBKDF2. Dopo 5 tentativi sbagliati l'accesso si blocca per 5 minuti.
- Usa HTTPS se il pannello è raggiungibile da internet.
- Il pannello gira come root perché deve gestire i servizi. I server Minecraft girano invece con l'utente `pinky`, senza privilegi.
- I permessi **File** e **Impostazioni** permettono di eseguire codice sul server: plugin, mod, argomenti di Java. Dalli solo a persone di cui ti fidi.

## Come è fatto

```
panel/    il pannello in Python (solo libreria standard)
  pinky.py      avvio e comandi da terminale
  servers.py    servizi systemd, console, statistiche
  create.py     download di Paper, Vanilla, Fabric e Purpur, Java
  backups.py    backup .zip
  files.py      gestione file
  scheduler.py  pianificazioni
  auth.py       utenti, sessioni e permessi
  web.py        API e file dell'app
web/      l'interfaccia (HTML, CSS e JavaScript senza framework)
android/  l'app Android (Java, si compila senza Gradle con build.sh)
```

Dati in `/var/lib/pinky`: `servers/` per i server nuovi, `backups/`, `meta/` per console e script di avvio. Ogni server è il servizio `pinky-srv-<id>`, il pannello è `pinky-panel`.

Comandi utili:

```bash
journalctl -u pinky-panel -f                                      # log del pannello
sudo PINKY_DATA=/var/lib/pinky python3 /opt/pinky-panel/panel/pinky.py add-admin NOME   # password dimenticata
```

**Disinstallare:** `systemctl disable --now pinky-panel 'pinky-srv-*'`, poi cancella `/opt/pinky-panel`, `/etc/systemd/system/pinky-*` e, se non ti servono più server e backup, `/var/lib/pinky`.

## Contribuire

Le segnalazioni e le pull request sono benvenute. Per l'app Android: `bash android/build.sh` (serve l'SDK Android). Ogni tag `v*` compila l'APK e lo pubblica nelle Releases.

## English

Pinky Panel is a lightweight, phone-first web panel for running Minecraft servers on a Linux VPS. It is inspired by panels such as Crafty Controller, but takes a much smaller approach: pure Python standard library, systemd services and a single-page UI.

Features: multiple servers; one-tap creation of Paper, Vanilla, Fabric or Purpur with automatic Java selection; live console; player management; file manager with editor and uploads; backups and restore; scheduled tasks; multiple users with per-server permissions; per-server CPU, RAM and player stats; audit log. Install with the `curl … | sudo bash` command above, or try it locally with `python3 panel/pinky.py --demo` (login `admin` / `demo`). The UI is currently Italian only; translations are welcome.

## Licenza

[MIT](LICENSE). Minecraft è un marchio di Mojang. Questo progetto non è affiliato né approvato da Mojang o Microsoft.
