#!/usr/bin/env bash
# Astral Panel: installa o aggiorna il pannello su Debian/Ubuntu o Arch (CachyOS, Manjaro…).
#   curl -fsSL https://raw.githubusercontent.com/gigaastral/astral-panel/main/install.sh | sudo bash
# Rilanciarlo aggiorna il pannello senza toccare server, utenti e backup.
# Se trova Pinky Panel (il nome di prima) lo trasforma in Astral Panel.
set -euo pipefail
REPO="${ASTRAL_REPO:-gigaastral/astral-panel}"
BRANCH="${ASTRAL_BRANCH:-main}"
CODE=/opt/astral-panel
DATA=/var/lib/astral
OLDCODE=/opt/pinky-panel
OLDDATA=/var/lib/pinky
PORT=8765
P='\033[38;5;203m'; B='\033[1m'; N='\033[0m'
say(){ printf "${P}${B}✦${N} %s\n" "$*"; }
warn(){ printf "\033[33m! %s${N}\n" "$*"; }
die(){ printf "\033[31m✗ %s${N}\n" "$*" >&2; exit 1; }
ask(){ local a; read -r -p "$(printf "${P}?${N} %s [%s]: " "$1" "$2")" a </dev/tty; echo "${a:-$2}"; }
ok(){ case "$(ask "$1" "${2:-S}")" in [sSyY]*) return 0;; *) return 1;; esac; }

CONFIGURA=0
for arg in "$@"; do case "$arg" in --configura|--setup) CONFIGURA=1;; esac; done

# ---------- accesso da fuori, DuckDNS, HTTPS, Tailscale (usati dall'installazione e da --configura) ----------
lan_ip(){ ip -4 route get 1.1.1.1 2>/dev/null | awk '{for(i=1;i<NF;i++) if($i=="src"){print $(i+1); exit}}'; }
public_ip(){ curl -fsS --max-time 8 https://api.ipify.org 2>/dev/null || curl -fsS --max-time 8 https://ifconfig.me/ip 2>/dev/null || true; }
is_private(){ case "$1" in 10.*|192.168.*|172.1[6-9].*|172.2[0-9].*|172.3[01].*|100.6[4-9].*|100.[7-9][0-9].*|100.1[01][0-9].*|100.12[0-7].*|"") return 0;; esac; return 1; }
pkg(){ if command -v pacman >/dev/null; then pacman -S --needed --noconfirm "$@" >/dev/null 2>&1 || pacman -Syu --needed --noconfirm "$@" >/dev/null
       else apt-get update -qq; apt-get install -y -qq "$@" >/dev/null; fi; }
line(){ printf "  %s\n" "$@"; }

install_caddy(){ # $1 = dominio
  say "Installo Caddy (certificato HTTPS automatico e gratuito)…"
  if command -v pacman >/dev/null; then pkg caddy
  elif ! { apt-get update -qq; apt-get install -y -qq caddy >/dev/null 2>&1; }; then
    apt-get install -y -qq debian-keyring debian-archive-keyring apt-transport-https gnupg >/dev/null
    curl -1sLf https://dl.cloudsmith.io/public/caddy/stable/gpg.key | gpg --dearmor --yes -o /usr/share/keyrings/caddy-stable-archive-keyring.gpg
    curl -1sLf https://dl.cloudsmith.io/public/caddy/stable/debian.deb.txt > /etc/apt/sources.list.d/caddy-stable.list
    apt-get update -qq; apt-get install -y -qq caddy >/dev/null
  fi
  [ -f /etc/caddy/Caddyfile ] && cp /etc/caddy/Caddyfile /etc/caddy/Caddyfile.bak-astral
  mkdir -p /etc/caddy
  printf '%s {\n\treverse_proxy 127.0.0.1:%s\n}\n' "$1" "$PORT" > /etc/caddy/Caddyfile
  systemctl enable caddy >/dev/null 2>&1; systemctl restart caddy
  $ASTRAL config bind=127.0.0.1 port=$PORT behind_proxy=true public_domain="$1" >/dev/null
  HTTPS=1; HOST="$1"
}

wait_https(){ # $1 = dominio: aspetta che Caddy ottenga il certificato
  say "Chiedo il certificato HTTPS per $1 (fino a 2 minuti)…"
  for _ in $(seq 1 30); do
    if curl -fsS -o /dev/null --max-time 5 "https://$1/"; then say "HTTPS funziona: https://$1"; return 0; fi
    sleep 4
  done
  warn "Il certificato non è arrivato. Di solito è perché le porte 80 e 443 non arrivano a questa macchina."
  line "Controlla la regola sul router e guarda:  journalctl -u caddy -n 30 --no-pager" \
       "Quando hai sistemato, Caddy riprova da solo (o:  sudo systemctl restart caddy)."
  return 1
}

setup_duckdns(){
  if [ -f /etc/duckdns.conf ] && . /etc/duckdns.conf 2>/dev/null && [ -n "${DOMAIN:-}" ] \
     && ok "DuckDNS è già configurato ($DOMAIN.duckdns.org). Lo tengo?"; then
    DUCK="$DOMAIN.duckdns.org"; return 0
  fi
  echo
  say "DuckDNS: un indirizzo gratuito (nome.duckdns.org) che segue l'IP di casa anche quando cambia"
  line "1. Apri https://www.duckdns.org e accedi (con Google, GitHub…)" \
       "2. Scrivi un nome nel campo «sub domain» e premi «add domain»" \
       "3. In alto trovi il tuo «token»: copialo. È una password: non condividerlo."
  echo
  local sub tok r tries=0
  while :; do
    tries=$((tries+1)); [ $tries -gt 4 ] && { warn "Salto DuckDNS: lo puoi rifare con --configura"; return 1; }
    sub=$(ask "Il nome che hai scelto (senza .duckdns.org)" "")
    sub=$(printf '%s' "${sub%.duckdns.org}" | tr 'A-Z' 'a-z' | tr -d '[:space:]')
    [[ "$sub" =~ ^[a-z0-9-]{1,63}$ ]] || { warn "Nome non valido"; continue; }
    read -r -s -p "$(printf "${P}?${N} Incolla il token (mentre incolli non si vede niente): ")" tok </dev/tty; echo
    tok=$(printf '%s' "$tok" | tr -d '[:space:]')
    [[ "$tok" =~ ^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$ ]] \
      || { warn "Non sembra un token DuckDNS (tipo xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx): ricopialo dal sito"; continue; }
    r=$(printf 'url = "https://www.duckdns.org/update?domains=%s&token=%s&ip="\n' "$sub" "$tok" | curl -fsS --max-time 15 -K - 2>/dev/null || true)
    [ "$r" = OK ] && break
    warn "DuckDNS ha risposto «${r:-niente}»: il nome non è tuo o il token è sbagliato. Riprova."
  done
  install -m 600 /dev/null /etc/duckdns.conf
  printf 'DOMAIN=%s\nTOKEN=%s\n' "$sub" "$tok" > /etc/duckdns.conf
  cat > /usr/local/bin/duckdns-update <<'SH'
#!/usr/bin/env bash
. /etc/duckdns.conf
r=$(printf 'url = "https://www.duckdns.org/update?domains=%s&token=%s&ip="\n' "$DOMAIN" "$TOKEN" | curl -fsS --max-time 20 -K -)
echo "DuckDNS: $r"; [ "$r" = OK ]
SH
  chmod 755 /usr/local/bin/duckdns-update
  cat > /etc/systemd/system/duckdns.service <<'U'
[Unit]
Description=Aggiorna l'indirizzo DuckDNS
After=network-online.target
Wants=network-online.target
[Service]
Type=oneshot
ExecStart=/usr/local/bin/duckdns-update
U
  cat > /etc/systemd/system/duckdns.timer <<'U'
[Unit]
Description=Aggiorna DuckDNS ogni 5 minuti
[Timer]
OnBootSec=1min
OnUnitActiveSec=5min
[Install]
WantedBy=timers.target
U
  systemctl daemon-reload; systemctl enable --now duckdns.timer >/dev/null 2>&1
  DUCK="$sub.duckdns.org"
  $ASTRAL config public_domain="$DUCK" >/dev/null
  say "DuckDNS pronto: $DUCK (si aggiorna da solo ogni 5 minuti)"
}

ports_help(){ # porte da aprire sul router verso questa macchina
  local lan pub; lan=$(lan_ip); pub=$(public_ip)
  echo
  say "Ora apri le porte sul router (una volta sola)"
  line "Apri la pagina del router (di solito http://$(ip -4 route | awk '/^default/{print $3; exit}')) e cerca" \
       "«Port forwarding», «Mapping porte», «Virtual server» o «NAT». Aggiungi, verso $lan:"
  for p in "$@"; do line "   • porta $p TCP → $lan, porta $p"; done
  line "Consigli:" \
       " - Prenota l'IP $lan per questa macchina (DHCP statico / prenotazione), così non cambia." \
       " - Se il router avvisa che la 443 è usata dalla «gestione remota», conferma pure:" \
       "   smetti solo di gestire il router da fuori casa." \
       " - Non usare la «DMZ»: esporrebbe tutta la macchina."
  if is_private "$pub" || [ -z "$pub" ]; then
    warn "Il tuo IP pubblico (${pub:-sconosciuto}) non sembra raggiungibile da Internet."
  fi
  line "Per sapere se il tuo operatore usa il CGNAT: l'«IP WAN» nella pagina del router deve essere ${pub:-il tuo IP pubblico}." \
       "Se è diverso (es. 100.x o 10.x) le porte non si possono aprire: usa Tailscale per il pannello" \
       "e playit.gg per Minecraft."
  read -r -p "$(printf "${P}?${N} Premi Invio quando hai salvato le regole… ")" _ </dev/tty || true
}

setup_tailscale(){
  say "Installo Tailscale (rete privata: niente porte da aprire)…"
  if command -v pacman >/dev/null; then pkg tailscale; else curl -fsSL https://tailscale.com/install.sh | sh >/dev/null; fi
  systemctl enable --now tailscaled >/dev/null 2>&1
  line "Ora si apre un link: aprilo e accedi con Google, GitHub o Microsoft."
  tailscale up || { warn "Tailscale non è partito: riprova con  sudo tailscale up"; return 1; }
  TSIP=$(tailscale ip -4 2>/dev/null | head -n1)
  $ASTRAL config bind=0.0.0.0 port=$PORT behind_proxy=false >/dev/null
  HTTPS=0
  say "Fatto. Sul telefono installa l'app Tailscale, entra con lo stesso account e apri http://$TSIP:$PORT"
}

setup_access(){
  local lan pub def c dom
  lan=$(lan_ip); pub=$(public_ip); HTTPS=0; DUCK=""
  if [ -f /etc/caddy/Caddyfile ] && grep -q "reverse_proxy 127.0.0.1:$PORT" /etc/caddy/Caddyfile && [ $CONFIGURA = 0 ]; then
    HTTPS=1; HOST=$(head -n1 /etc/caddy/Caddyfile | awk '{print $1}'); say "HTTPS già attivo su $HOST"
    $ASTRAL config bind=127.0.0.1 port=$PORT behind_proxy=true >/dev/null; return 0
  fi
  is_private "$lan" && def=1 || def=3
  echo
  say "Come vuoi raggiungere il pannello?"
  line "1) Solo da casa: http://$lan:$PORT  (il più semplice)" \
       "2) Da ovunque con un indirizzo gratuito DuckDNS + HTTPS  (PC o console a casa, come una PS4)" \
       "3) Da ovunque con un tuo dominio + HTTPS  (VPS o dominio che hai già)" \
       "4) Da ovunque in privato con Tailscale  (niente porte da aprire, serve l'app Tailscale su ogni dispositivo)"
  c=$(ask "Scegli 1, 2, 3 o 4" "$def")
  case "$c" in
    2)
      setup_duckdns || { c=1; }
      if [ "$c" = 2 ]; then
        ports_help 80 443 25565
        if ss -ltnp '( sport = :80 or sport = :443 )' 2>/dev/null | grep -v caddy | grep -q LISTEN; then
          warn "Le porte 80/443 sono usate da un altro programma: salto HTTPS"; c=1
        else install_caddy "$DUCK"; wait_https "$DUCK" || true; fi
      fi;;
    3)
      if is_private "$pub"; then dom=$(ask "Il tuo dominio (deve puntare all'IP pubblico ${pub:-di casa})" "")
      else dom=$(ask "Il tuo dominio, oppure Invio per un indirizzo gratuito" "${pub//./-}.sslip.io"); fi
      if [ -z "$dom" ]; then c=1
      else
        is_private "$lan" && ports_help 80 443 25565
        install_caddy "$dom"; wait_https "$dom" || true
      fi;;
    4) setup_tailscale || c=1;;
  esac
  if [ "$c" = 1 ] || [ "$c" = 4 ]; then
    [ "$c" = 1 ] && $ASTRAL config bind=0.0.0.0 port=$PORT behind_proxy=false >/dev/null
    if is_private "$lan" && ok "Vuoi un indirizzo fisso (DuckDNS) per far entrare gli amici in Minecraft da fuori casa?" N; then
      setup_duckdns && ports_help 25565
    fi
  fi
  if command -v ufw >/dev/null && ufw status | grep -q "Status: active"; then
    if [ $HTTPS = 1 ]; then ufw allow 80/tcp >/dev/null; ufw allow 443/tcp >/dev/null; ufw delete allow $PORT/tcp >/dev/null 2>&1 || true
    else ufw allow $PORT/tcp >/dev/null; fi
    ufw allow 25565:25600/tcp >/dev/null
    say "Firewall ufw aggiornato"
  fi
}

setup_247(){
  echo
  say "Ritocchi per una macchina sempre accesa"
  if ! systemctl is-enabled sleep.target 2>/dev/null | grep -q masked \
     && ok "Impedisco a Linux di andare in sospensione? (consigliato: un server non deve addormentarsi)"; then
    systemctl mask sleep.target suspend.target hibernate.target hybrid-sleep.target >/dev/null 2>&1 && say "Sospensione disattivata"
  fi
  if [ "$(systemctl get-default 2>/dev/null)" = graphical.target ] \
     && ok "Avvio senza desktop? Libera RAM per Minecraft. Il desktop resta installato (per riaverlo: sudo systemctl set-default graphical.target)" N; then
    systemctl set-default multi-user.target >/dev/null && say "Dal prossimo riavvio parte senza desktop"
  fi
  local tot; tot=$(awk '/MemTotal/{print int($2/1048576+0.5)}' /proc/meminfo 2>/dev/null || echo 0)
  if [ "${tot:-0}" -gt 2 ]; then
    line "Consiglio: con ${tot} GB di RAM dai a Minecraft al massimo $((tot > 4 ? tot - 2 : 2)) GB (Impostazioni del server → Memoria):" \
         "se ne dai troppa, Linux usa la swap e il server si blocca a scatti."
  fi
}

[ "$(id -u)" = 0 ] || die "Va eseguito come root:  sudo bash install.sh"
command -v systemctl >/dev/null || die "Serve un sistema con systemd (Debian, Ubuntu, Arch…)"
printf "\n${P}${B}  Astral Panel ✦${N}\n\n"

# ---------- 1. pacchetti ----------
if command -v apt-get >/dev/null; then
  export DEBIAN_FRONTEND=noninteractive
  need=""
  for c in python3 curl tar ss; do command -v $c >/dev/null || need=1; done
  if [ -n "$need" ]; then say "Installo i pacchetti di base…"; apt-get update -qq; apt-get install -y -qq python3 curl tar iproute2 >/dev/null; fi
  if ! ls /usr/lib/jvm/*/bin/java >/dev/null 2>&1; then
    say "Installo Java 21 (altre versioni le puoi aggiungere dal pannello)…"
    apt-get update -qq; apt-get install -y -qq openjdk-21-jre-headless >/dev/null || warn "Java non installato: aggiungilo dal pannello"
  fi
elif command -v pacman >/dev/null; then
  # Arch e derivate: prima senza aggiornare tutto, se fallisce (database vecchio) con -Syu
  pac(){ pacman -S --needed --noconfirm "$@" >/dev/null 2>&1 || pacman -Syu --needed --noconfirm "$@" >/dev/null; }
  need=""
  for c in python3 curl tar ss; do command -v $c >/dev/null || need=1; done
  if [ -n "$need" ]; then say "Installo i pacchetti di base…"; pac python curl tar iproute2; fi
  if ! ls /usr/lib/jvm/*/bin/java >/dev/null 2>&1; then
    say "Installo Java 21 (altre versioni le puoi aggiungere dal pannello)…"
    pac jre21-openjdk-headless || warn "Java non installato: aggiungilo dal pannello"
  fi
else
  warn "Non è Debian/Ubuntu né Arch: installa a mano python3 e Java se mancano."
fi
python3 -c 'import sys; sys.exit(sys.version_info < (3, 8))' || die "Serve Python 3.8 o più recente"

# ---------- 2. codice ----------
SRC=""
HERE="$(cd "$(dirname "${BASH_SOURCE[0]:-$0}")" 2>/dev/null && pwd || true)"
if [ -n "$HERE" ] && [ -f "$HERE/panel/astral.py" ]; then
  SRC="$HERE"
else
  say "Scarico Astral Panel da GitHub ($REPO)…"
  TMP=$(mktemp -d)
  curl -fsSL "https://codeload.github.com/$REPO/tar.gz/refs/heads/$BRANCH" | tar xz -C "$TMP"
  SRC=$(find "$TMP" -mindepth 1 -maxdepth 1 -type d | head -n1)
fi

V1=""
if [ -f "$OLDCODE/panel.py" ] && [ -f "$OLDCODE/config.json" ]; then
  V1="$OLDCODE.v1-$(date +%Y%m%d%H%M%S)"
  mv "$OLDCODE" "$V1"
  say "Trovato Pinky Panel 1: lo aggiorno (copia della vecchia versione in $V1)"
fi

# ---------- Pinky Panel 2 → Astral Panel ----------
RESTART=()
if [ -f "$OLDDATA/users.json" ] && [ ! -e "$DATA" ]; then
  say "Trovato Pinky Panel: lo trasformo in Astral Panel (server, utenti e backup restano)"
  ok "I server Minecraft accesi si spengono e si riaccendono, ci vuole circa un minuto. Procedo?" || die "Annullato: non ho toccato niente"
  for u in /etc/systemd/system/pinky-srv-*.service; do
    [ -e "$u" ] || continue
    n=$(basename "$u" .service); id=${n#pinky-srv-}
    if systemctl is-active -q "$n"; then RESTART+=("$id"); say "Spengo $id…"; fi
    systemctl disable --now "$n" >/dev/null 2>&1 || true
    rm -f "$u"
  done
  systemctl disable --now pinky-panel >/dev/null 2>&1 || true
  rm -f /etc/systemd/system/pinky-panel.service
  systemctl daemon-reload
  mv "$OLDDATA" "$DATA"
  if id pinky >/dev/null 2>&1 && ! id astral >/dev/null 2>&1; then
    usermod -l astral -d "$DATA" pinky
    if getent group pinky >/dev/null; then groupmod -n astral pinky; fi
  fi
  python3 - "$OLDDATA" "$DATA" <<'PY'
import json, os, sys
old, new = sys.argv[1], sys.argv[2]
fix = lambda v: new + v[len(old):] if isinstance(v, str) and (v == old or v.startswith(old + "/")) else v
p = os.path.join(new, "servers.json")
if os.path.exists(p):
    lst = json.load(open(p))
    for s in lst:
        s["dir"] = fix(s.get("dir", ""))
        if s.get("user") == "pinky": s["user"] = "astral"
    json.dump(lst, open(p, "w"), indent=2)
p = os.path.join(new, "config.json")
if os.path.exists(p):
    c = json.load(open(p))
    if c.get("service_user") == "pinky": c["service_user"] = "astral"
    c["servers_root"] = fix(c.get("servers_root", ""))
    if c.get("title") in ("Pinky Panel", "", None): c["title"] = "Astral Panel"
    json.dump(c, open(p, "w"), indent=2)
    os.chmod(p, 0o600)
PY
  if [ -f /etc/caddy/Caddyfile.bak-pinky ]; then mv /etc/caddy/Caddyfile.bak-pinky /etc/caddy/Caddyfile.bak-astral; fi
  rm -rf "$OLDCODE"
fi
mkdir -p "$CODE"
rm -rf "$CODE/panel" "$CODE/web"
cp -r "$SRC/panel" "$SRC/web" "$CODE/"
cp "$SRC/LICENSE" "$SRC/README.md" "$CODE/" 2>/dev/null || true
chmod 755 "$CODE"
ASTRAL="python3 $CODE/panel/astral.py"

# ---------- 3. utente di sistema e cartelle ----------
id astral >/dev/null 2>&1 || useradd --system --home-dir "$DATA" --shell /usr/sbin/nologin astral
mkdir -p "$DATA/servers" "$DATA/meta" "$DATA/backups"
chmod 755 "$DATA" "$DATA/servers" "$DATA/meta"; chmod 700 "$DATA/backups"
export ASTRAL_DATA="$DATA"

UPDATE=0
[ -f "$DATA/users.json" ] && UPDATE=1

if [ $UPDATE = 1 ]; then
  say "Aggiornamento: server, utenti e backup restano come sono"
else
  # ---------- 4. amministratore ----------
  OLDHASH=""
  [ -n "$V1" ] && OLDHASH=$(python3 -c "import json;print(json.load(open('$V1/config.json')).get('password_hash',''))" 2>/dev/null || true)
  ADMIN=$(ask "Nome utente dell'amministratore" "admin")
  if [ -n "$OLDHASH" ] && ok "Tengo la stessa password che usavi prima?"; then
    ADMIN="$ADMIN" OLDHASH="$OLDHASH" python3 - <<'PY'
import json, os
p = os.path.join(os.environ["ASTRAL_DATA"], "users.json")
json.dump({os.environ["ADMIN"]: {"hash": os.environ["OLDHASH"], "admin": True, "servers": {}, "gen": 0}}, open(p, "w"), indent=2)
os.chmod(p, 0o600)
PY
  else
    until $ASTRAL add-admin "$ADMIN" </dev/tty; do warn "Riprova"; done
  fi

  # ---------- 5. server esistenti ----------
  OLDUNIT=/etc/systemd/system/pinky-minecraft.service
  MIGRATED=""
  if [ -f "$OLDUNIT" ]; then
    D=$(sed -n 's/^WorkingDirectory=//p' "$OLDUNIT")
    EX=$(sed -n 's/^ExecStart=//p' "$OLDUNIT")
    NAME=$(python3 -c "import json;print(json.load(open('$V1/config.json')).get('name','Minecraft'))" 2>/dev/null || echo Minecraft)
    MEM=$(echo "$EX" | grep -o -- '-Xmx[0-9]*[MG]' | sed 's/-Xmx//' || true)
    say "Importo il server di Pinky Panel 1: $D"
    SID=$($ASTRAL import "$D" "$NAME" "${MEM:-2G}")
    EX="$EX" SID="$SID" python3 - <<'PY'
import json, os, shlex
p = os.path.join(os.environ["ASTRAL_DATA"], "servers.json")
lst = json.load(open(p))
a = shlex.split(os.environ["EX"])
for s in lst:
    if s["id"] == os.environ["SID"]:
        if a and a[0].endswith("java"):
            s["java"] = a[0]
            if "-jar" in a:
                s["jar"] = os.path.basename(a[a.index("-jar") + 1]); s["launch"] = "jar"
            ms = [x[4:] for x in a if x.startswith("-Xms")]
            if ms: s["min_mem"] = ms[0]
        elif "run.sh" in os.environ["EX"]:
            s["launch"] = "script"
json.dump(lst, open(p, "w"), indent=2)
PY
    MIGRATED="$SID"
  else
    mapfile -t FOUND < <(find /home /opt /srv /root -maxdepth 5 -name server.properties -not -path "$DATA/*" 2>/dev/null | xargs -r -n1 dirname | sort -u)
    for d in "${FOUND[@]}"; do
      if ok "Ho trovato un server in $d. Lo aggiungo al pannello?"; then
        $ASTRAL import "$d" "$(basename "$d")" "2G" >/dev/null && say "Aggiunto $d (spegnilo e riaccendilo dal pannello per gestirlo)"
      fi
    done
  fi

  # ---------- 6. come si raggiunge il pannello ----------
  setup_access
  setup_247
fi
if [ $UPDATE = 1 ] && [ $CONFIGURA = 1 ]; then
  setup_access
  setup_247
fi

# ---------- 7. servizio del pannello ----------
cat > /etc/systemd/system/astral-panel.service <<EOF
[Unit]
Description=Astral Panel
After=network-online.target
Wants=network-online.target

[Service]
ExecStart=/usr/bin/env python3 $CODE/panel/astral.py
Environment=PYTHONUNBUFFERED=1 ASTRAL_DATA=$DATA
Restart=always
RestartSec=5

[Install]
WantedBy=multi-user.target
EOF
systemctl daemon-reload
systemctl enable astral-panel >/dev/null 2>&1
systemctl restart astral-panel
sleep 2
systemctl is-active -q astral-panel || { journalctl -u astral-panel -n 20 --no-pager; die "Il pannello non è partito"; }
for id in "${RESTART[@]}"; do
  if systemctl start "astral-srv-$id"; then say "Riacceso $id"; else warn "Non sono riuscito a riaccendere $id: fallo dal pannello"; fi
done

# ---------- 8. passaggio del vecchio server al nuovo sistema ----------
if [ $UPDATE = 0 ] && [ -n "${MIGRATED:-}" ]; then
  if ok "Sposto il server Minecraft sotto Astral Panel adesso? Si riavvia, ci vuole circa un minuto"; then
    systemctl stop pinky-minecraft 2>/dev/null || true
    systemctl disable pinky-minecraft >/dev/null 2>&1 || true
    rm -f "$OLDUNIT"; systemctl daemon-reload
    systemctl start "astral-srv-$MIGRATED"
    say "Server riacceso con Astral Panel"
  else
    warn "Ok: il server continua col vecchio sistema. Rilancia l'installer o spegnilo con: systemctl disable --now pinky-minecraft"
  fi
fi

# ---------- fatto ----------
CFG=$(python3 -c "import json;c=json.load(open('$DATA/config.json'));print(c.get('behind_proxy',False))" 2>/dev/null || echo False)
if [ "$CFG" = "True" ] && [ -f /etc/caddy/Caddyfile ]; then URL="https://$(head -n1 /etc/caddy/Caddyfile | awk '{print $1}')"
else URL="http://$(ip -4 route get 1.1.1.1 2>/dev/null | awk '{for(i=1;i<NF;i++) if($i=="src"){print $(i+1); exit}}'):$PORT"; fi
printf "\n${P}${B}  Fatto! ✦${N}\n\n  Apri:  ${B}%s${N}\n\n" "$URL"
[ -n "${DUCK:-}" ] && echo "  Indirizzo per gli amici in Minecraft:  $DUCK"
[ -n "${TSIP:-}" ] && echo "  Da fuori casa con Tailscale:  http://$TSIP:$PORT"
echo "  Se non si apre: controlla le porte aperte sul router o sul firewall (80 e 443 con HTTPS, $PORT senza)"
echo "  e, per i giocatori, 25565 e le altre porte dei tuoi server."
echo "  Per cambiare come si raggiunge il pannello (DuckDNS, HTTPS, Tailscale):"
echo "    curl -fsSL https://raw.githubusercontent.com/$REPO/main/install.sh | sudo bash -s -- --configura"
echo "  Log del pannello:  journalctl -u astral-panel -f"
echo
