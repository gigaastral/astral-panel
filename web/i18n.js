'use strict';
/* Lingua e colore. I testi nel codice sono in italiano: T() li traduce con il dizionario qui sotto.
   Per aggiungere una lingua: un nuovo dizionario in DICTS (+ PATTERNS) e una voce in LANGS. */
(()=>{
const LANGS={it:'Italiano',en:'English'};
const ACCENTS={red:'Rosso',pink:'Rosa',lilac:'Lilla',sky:'Azzurro',mint:'Menta',peach:'Pesca'};
const HUES={red:2,pink:333,lilac:272,sky:205,mint:160,peach:16};
const app=()=>window.AstralApp;
const ls={get:k=>{try{return localStorage.getItem('astral.'+k)}catch{return null}},set:(k,v)=>{try{localStorage.setItem('astral.'+k,v)}catch{}}};
const fromApp=f=>{try{const a=app();return a&&a[f]?a[f]()||null:null}catch{return null}};

let lang=fromApp('getLang')||ls.get('lang');if(lang&&!LANGS[lang])lang=null;
let accent=fromApp('getAccent')||ls.get('accent')||'red';if(!ACCENTS[accent])accent='red';

const EN={
// generali
'Pannello non raggiungibile':'Panel unreachable','Serve il login':'Please log in','Errore {0}':'Error {0}','Errore':'Error','Fatto':'Done',
'Annulla':'Cancel','Chiudi':'Close','Salva':'Save','Elimina':'Delete','Conferma':'Confirm','Invia':'Send','Crea':'Create','Rinomina':'Rename',
'Scarica':'Download','Modifica':'Edit','Aggiungi':'Add','Carico…':'Loading…','Indietro':'Back',
'Acceso':'Online','Spento':'Offline','Si sta avviando':'Starting','Si sta fermando':'Stopping','Arrestato per errore':'Crashed','Importato':'Imported',
'{0} g {1} h':'{0} d {1} h','{0} h {1} min':'{0} h {1} min','{0} min':'{0} min','ora':'now',
// login
'I tuoi server Minecraft, in tasca':'Your Minecraft servers, in your pocket','Nome utente':'Username','Password':'Password','Entra':'Log in',
'Pannello e utenti':'Panel and users','Il mio account':'My account',
'Scegli la lingua':'Choose your language','Puoi cambiarla quando vuoi dal tuo account.':'You can change it anytime from your account.',
// lavori e grafici
'Attività in corso':'In progress','Creazione':'Creating','Errore: {0}':'Error: {0}',
'Il grafico si riempie un punto al minuto':'The chart fills in one point per minute','Picco {0} · media {1}':'Peak {0} · average {1}',
'Andamento':'History','6 ore':'6 hours','24 ore':'24 hours',
// home
'giocatori':'players','porta':'port','Ancora nessun server: creane uno!':'No servers yet: create one!',
'Non hai ancora accesso a nessun server. Chiedi a un amministratore.':"You don't have access to any server yet. Ask an admin.",
'Nuovo server':'New server','La macchina':'The machine','Memoria':'Memory','Disco':'Disk','{0} di {1}':'{0} of {1}','n/d':'n/a','Accesa da {0}':'Up for {0}',
// server
'Server':'Server','Console':'Console','Giocatori':'Players','File':'Files','Altro':'More',
'Avvia':'Start','Riavvia':'Restart','Ferma':'Stop',"Forza l'arresto":'Force stop','Giorno':'Day','Sereno':'Clear','Messaggio':'Message',
'Risorse':'Resources','RAM':'RAM','CPU':'CPU',
'giocatori online · {0} · {1} ms':'players online · {0} · {1} ms','aspetto che il mondo si carichi…':'waiting for the world to load…',
'guarda la console per capire cosa è successo':'check the console to see what happened','il server è spento':'the server is off',
'{0}% della macchina':'{0}% of the machine','Acceso da {0} · ':'Up for {0} · ','porta {0}':'port {0}',
'Avvio in corso…':'Starting…','Spegnimento in corso…':'Stopping…','Riavvio in corso…':'Restarting…','Arresto forzato':'Force-stopped',
'Avvisa i giocatori un minuto prima':'Warn players a minute before','Scrive un messaggio in chat e aspetta 60 secondi':'Posts a chat message and waits 60 seconds',
'Fermare {0}?':'Stop {0}?','Riavviare {0}?':'Restart {0}?','Il mondo viene salvato prima di spegnersi.':'The world is saved before shutting down.',
'Ci vuole circa un minuto.':'It takes about a minute.',"Forzare l'arresto?":'Force stop?',
'Il server viene chiuso subito, senza salvare. Usalo solo se è bloccato.':'The server is killed right away, without saving. Only use this if it is stuck.',
'Forza':'Force','Fatto: {0}':'Done: {0}','Messaggio a tutti':'Message everyone','Messaggio inviato':'Message sent','Compare nella chat di gioco.':'Shows up in the in-game chat.',
// console
'Il server è spento: i comandi funzionano quando è acceso.':'The server is off: commands work when it is running.',
'Solo chat e accessi':'Chat & joins only','Cerca':'Search','Nessuna riga ancora.':'No lines yet.','Comando, es. give Steve diamond 5':'Command, e.g. give Steve diamond 5',
// giocatori
'Online':'Online','Online ({0})':'Online ({0})','Whitelist e ban':'Whitelist & bans','Nome giocatore':'Player name',
'Nessuno sta giocando in questo momento':'Nobody is playing right now','Il server è spento':'The server is off','Vuota':'Empty',
'Whitelist':'Whitelist','Bannati':'Banned','Operatori':'Operators',
'Togliere dalla whitelist':'Remove from whitelist','Togliere il ban':'Unban','Togliere i poteri da operatore':'Remove operator rights',
'Sopravvivenza':'Survival','Creativa':'Creative','Avventura':'Adventure','Spettatore':'Spectator','Togli OP':'Remove OP','Rendi OP':'Make OP','Espelli':'Kick','Banna':'Ban',
'Bannare {0}?':'Ban {0}?','Non potrà più entrare finché non togli il ban.':"They won't be able to join until you unban them.",
'Nome non valido: solo lettere, numeri e _':'Invalid name: only letters, numbers and _',
// file
'Carica':'Upload','Cartella':'Folder','cartella':'folder','Cartella vuota':'Empty folder','Nuova cartella':'New folder','Nuovo file':'New file','nuovo.txt':'new.txt',
'Apri e modifica':'Open & edit','Estrai qui':'Extract here','Archivio estratto':'Archive extracted','Rinominato':'Renamed','Eliminare {0}?':'Delete {0}?',
'Non si può annullare. Se ti serve, fai prima un backup.':"This can't be undone. Make a backup first if you need one.",'Eliminato':'Deleted','Salvato':'Saved',
'Carico {0}':'Uploading {0}','Caricamento interrotto':'Upload interrupted','Caricamento finito':'Upload complete',
// altro
'Backup':'Backup','Copie di sicurezza del mondo e dei file':'Safety copies of the world and files','Pianificazioni':'Schedules',
'Riavvii, backup e comandi automatici':'Automatic restarts, backups and commands','Impostazioni':'Settings','Gioco, memoria, Java, avvio automatico':'Game, memory, Java, auto-start',
'Nessuna altra sezione per il tuo account':'No other sections for your account','Informazioni':'About',
'Tipo: {0}':'Type: {0}','Porta: {0}':'Port: {0}','Cartella: ':'Folder: ','Utente di sistema: {0}':'System user: {0}','Codice: {0}':'ID: {0}',
// backup
'tiene gli ultimi {0}':'keeps the last {0}','Crea un backup adesso':'Back up now','automatico':'automatic','manuale':'manual','Nessun backup ancora':'No backups yet',
'Il backup si fa anche col server acceso: il salvataggio del mondo viene messo in pausa per qualche istante.':'Backups work while the server is running: world saving pauses for a moment.',
'Backup avviato':'Backup started','Backup del {0}':'Backup from {0}','Ripristina questo backup':'Restore this backup','Ripristinare?':'Restore?',
'Il server viene fermato e TUTTI i file attuali vengono sostituiti da quelli del backup. Quello che è successo dopo il backup si perde.':'The server is stopped and ALL current files are replaced by the backup. Anything that happened after the backup is lost.',
'Ripristina':'Restore','Ripristino avviato':'Restore started','Eliminare il backup?':'Delete the backup?','Non si può annullare.':"This can't be undone.",'Backup eliminato':'Backup deleted',
// pianificazioni
'Lun':'Mon','Mar':'Tue','Mer':'Wed','Gio':'Thu','Ven':'Fri','Sab':'Sat','Dom':'Sun',
'Ogni {0} ore':'Every {0} hours','Ogni ora':'Every hour','Ogni giorno':'Every day','{0} alle {1}':'{0} at {1}',' · ultima {0}':' · last {0}',' · in pausa':' · paused',
'Niente di pianificato. Un buon inizio: un backup ogni notte.':'Nothing scheduled. A good start: a backup every night.','Nuova pianificazione':'New schedule',
"Gli orari seguono l'ora della macchina server.":"Times follow the server machine's clock.",'Modifica pianificazione':'Edit schedule','Cosa fare':'What to do','Comando':'Command',
'say Ricordatevi di votare!':'say Remember to vote!','A un orario':'At a time','Ogni tot ore':'Every few hours','Orario':'Time','Ogni quante ore':'Every how many hours',
'Attiva':'Enabled','Esegui adesso':'Run now','Pianificazione salvata':'Schedule saved','Eliminata':'Deleted','Eseguita':'Done',
'Accendi':'Start','Spegni':'Stop',
// impostazioni
'Il gioco':'The game','Nome nel pannello':'Name in the panel','Messaggio nella lista server (MOTD)':'Server list message (MOTD)','Giocatori massimi':'Max players','Porta':'Port',
'Difficoltà':'Difficulty','Pacifica':'Peaceful','Facile':'Easy','Normale':'Normal','Difficile':'Hard','Modalità':'Game mode',
'Distanza visiva':'View distance','chunk, 2-32':'chunks, 2-32','Distanza simulazione':'Simulation distance','chunk, 3-32':'chunks, 3-32',
'Whitelist attiva':'Whitelist on','Entra solo chi è nella whitelist':'Only whitelisted players can join','PvP':'PvP','I giocatori possono colpirsi':'Players can hit each other',
'Solo account originali':'Official accounts only','Disattivalo solo se sai cosa fai':'Only turn this off if you know what you are doing','Permetti il volo':'Allow flight',
'Utile con certe mod e plugin':'Needed by some mods and plugins','Hardcore':'Hardcore','Blocchi comandi':'Command blocks','Protezione spawn':'Spawn protection','blocchi':'blocks',
'Seme del mondo':'World seed','vale per i mondi nuovi':'applies to new worlds','Cartella del mondo':'World folder','Avvio':'Startup','Memoria massima':'Maximum memory',
'es. 4G o 3584M':'e.g. 4G or 3584M','Memoria iniziale':'Initial memory','Java':'Java','Java {0} · {1}':'Java {0} · {1}',
'Ti manca una versione? Installala da Pannello › Java':'Missing a version? Install it from Panel › Java','Come si avvia':'How it starts',
'Con un file .jar':'With a .jar file','Con uno script (es. Forge, NeoForge)':'With a script (e.g. Forge, NeoForge)','File .jar':'.jar file','Script':'Script',
'Argomenti Java extra':'Extra Java arguments','Facoltativi, es. -XX:+UseG1GC':'Optional, e.g. -XX:+UseG1GC','Automatismi':'Automation',
'Accendi quando parte la macchina':'Start when the machine boots','Riaccendi se si blocca o va in crash':'Restart if it hangs or crashes','Backup da tenere':'Backups to keep',
'I più vecchi vengono cancellati':'Older ones are deleted','Salva le impostazioni':'Save settings','Le modifiche valgono dal prossimo riavvio del server.':'Changes apply from the next server restart.',
'Impostazioni salvate':'Settings saved','Versioni':'Versions','Pannello (sul server)':'Panel (on the server)','App Android':'Android app','Ultima disponibile':'Latest available','Aggiorna':'Update','Il pannello è aggiornato.':'The panel is up to date.','Cambia pannello':'Change panel','Scollega questo pannello':'Disconnect this panel',"Esci e fa dimenticare all'app questo indirizzo.":'Logs out and makes the app forget this address.','Hai la v{0}.':'You have v{0}.','«Aggiorna ora» installa la nuova versione direttamente sul server. I server Minecraft restano accesi, il pannello si riavvia in pochi secondi.':'«Update now» installs the new version right on the server. Minecraft servers stay on, the panel restarts in a few seconds.','Per aggiornare, sulla macchina del pannello lancia:':'To update, run this on the panel\'s machine:','C\'è anche una nuova versione dell\'app Android.':'There is also a new version of the Android app.','Aggiorna ora':'Update now','Scarica la nuova app':'Download the new app','Aggiorno Astral Panel alla v{0}…':'Updating Astral Panel to v{0}…','Ci vuole circa un minuto. Il pannello si riavvia da solo: non chiudere questa pagina.':'It takes about a minute. The panel restarts by itself: keep this page open.','Scarico la nuova versione…':'Downloading the new version…','Fatto! Ricarico il pannello…':'Done! Reloading the panel…','Ricordati di scaricare anche la nuova app':'Remember to download the new app too','Aggiornamento non riuscito. Ultime righe:':'Update failed. Last lines:','Il pannello è ripartito, controllo la versione…':'The panel is back, checking the version…','Il pannello si sta riavviando…':'The panel is restarting…','Ci sta mettendo troppo: ricarica la pagina tra poco, o lancia il comando a mano.':'This is taking too long: reload the page in a bit, or run the command by hand.','Il pannello è già aggiornato':'The panel is already up to date','Questo pannello non può aggiornarsi da solo: lancia il comando a mano':'This panel cannot update itself: run the command by hand','È uscito Astral Panel v{0}':'Astral Panel v{0} is out','Hai la v{0}. Per aggiornare, sulla macchina del pannello lancia:':'You have v{0}. To update, run this on the panel\'s machine:','Server, mondi e impostazioni restano come sono.':'Servers, worlds and settings stay as they are.','Copia il comando':'Copy the command','Cosa c\'è di nuovo':'What\'s new','Più tardi':'Later','Comando copiato':'Command copied','Copialo a mano':'Copy it by hand','Tocca per vedere come aggiornare':'Tap to see how to update',
'(e altro)':'(and more)','Adesso: {0}':'Now: {0}','Aggiorna':'Update','Aggiorna i plugin da Modrinth':'Update plugins from Modrinth','Aggiorna tutti ({0})':'Update all ({0})','Aggiornamenti':'Updates','Aggiornamenti automatici':'Automatic updates','Aggiornamenti pronti, si installano al prossimo riavvio: {0}':'Updates ready, installed at the next restart: {0}','Aggiornamento avviato':'Update started','Aggiornare {0} plugin?':'Update {0} plugins?','Aggiornare {0}?':'Update {0}?','Anche nuove versioni di Minecraft':'Also new Minecraft versions','Avvisa i giocatori un minuto prima. Se è spento, li installa al prossimo avvio.':'Warns players a minute before. If it\'s off, installs them at the next start.','Cambia nelle impostazioni':'Change in settings','Cerca su Modrinth':'Search Modrinth','Controllo ogni 6 ore':'Checked every 6 hours','Controllo ogni 6 ore. I file vecchi restano in .astral-update/old.':'Checked every 6 hours. Old files are kept in .astral-update/old.','Controllo su Modrinth…':'Checking Modrinth…','Crash':'Crashes','Diagnosi dei crash':'Crash diagnosis','Disattiva':'Disable','Disattiva {0}':'Disable {0}','Disattivare {0}?':'Disable {0}?','Disattivato':'Disabled','Disattivato: vale dal prossimo riavvio':'Disabled: applies from the next restart','Discord › Impostazioni canale › Integrazioni › Webhook › Copia URL':'Discord › Channel settings › Integrations › Webhooks › Copy URL','Disponibile: {0}':'Available: {0}','File del server':'Server file','File del server: {0}':'Server file: {0}','Giocatori che entrano ed escono':'Players joining and leaving','Gioco, memoria, Java, aggiornamenti, Discord':'Game, memory, Java, updates, Discord','Gli aggiornamenti funzionano con Paper, Purpur, Vanilla e Fabric avviati da un file .jar.':'Updates work with Paper, Purpur, Vanilla and Fabric started from a .jar file.','IN ATTESA':'PENDING','Il file nuovo viene scaricato e messo al posto di quello vecchio al prossimo riavvio. Il vecchio resta in .astral-update/old.':'The new file is downloaded and replaces the old one at the next restart. The old one is kept in .astral-update/old.','Il file viene rinominato in .disabled: puoi riattivarlo quando vuoi dalla pagina Plugin. Vale dal prossimo avvio.':'The file is renamed to .disabled: you can re-enable it anytime from the Plugins page. Applies from the next start.','In automatico':'Automatically','Installa e aggiorna da Modrinth':'Install and update from Modrinth','Installare {0}?':'Install {0}?','Installati':'Installed','Installo {0}…':'Installing {0}…','Invia un messaggio di prova':'Send a test message','Le versioni nuove si installano al prossimo riavvio; le vecchie restano in .astral-update/old.':'New versions are installed at the next restart; old ones are kept in .astral-update/old.','Messaggio di prova inviato':'Test message sent','Mod':'Mods','Mostra anche quelli non dichiarati per la {0}':'Also show those not marked for {0}','Nessun risultato':'No results','Nessun {0} nella cartella {1}':'No {0} in the {1} folder','Non aggiornare da solo':'Don\'t update automatically','Non trovato su Modrinth: va aggiornato a mano.':'Not found on Modrinth: update it by hand.','Non vedo errori nei log recenti.':'No errors in the recent logs.','Notifiche Discord':'Discord notifications','Nuove build della stessa versione':'New builds of the same version','Nuove build e nuove versioni di Minecraft':'New builds and new Minecraft versions','Nuova build, stessa versione di Minecraft':'New build, same Minecraft version','Nuova versione di Minecraft: prima faccio un backup del mondo':'New Minecraft version: the world is backed up first','Pagina su Modrinth':'Modrinth page','Perché il server si è fermato e come rimediare':'Why the server stopped and how to fix it','Perché si è fermato':'Why it stopped','Plugin':'Plugins','Plugin da Modrinth: {0}':'Plugins from Modrinth: {0}','Prima di cambiare versione di Minecraft faccio un backup del mondo.':'Before changing Minecraft version the world is backed up.','Pronti per il prossimo riavvio: {0}':'Ready for the next restart: {0}','Pronti, si installano al prossimo riavvio: {0}':'Ready, installed at the next restart: {0}','Quali versioni':'Which versions','Riattiva':'Re-enable','Riattivato: vale dal prossimo riavvio':'Re-enabled: applies from the next restart','Riavvia da solo per installarli':'Restart automatically to install them','Riavvia subito':'Restart now','SPENTO':'OFF','Sempre l\'ultima, anche sperimentale':'Always the latest, even experimental','Server acceso':'Server started','Server spento':'Server stopped','Si passa a una nuova versione di Minecraft: il mondo viene convertito e non si può tornare indietro. Prima faccio un backup. Alcuni plugin potrebbero non funzionare finché non vengono aggiornati.':'This moves to a new Minecraft version: the world is converted and can\'t go back. A backup is made first. Some plugins may not work until they\'re updated.','Solo quelli che si trovano su Modrinth':'Only those found on Modrinth','Solo stabili e plugin dichiarati compatibili':'Only stable builds and plugins marked compatible','Spenti':'Off','Vai ai plugin':'Go to plugins','Versione {0}':'Version {0}','Webhook del canale':'Channel webhook','console di adesso':'current console','crash report':'crash report','log dell\'avvio prima':'previous start\'s log','mod':'mods','no':'no','non dichiarato per la {0}':'not marked for {0}','plugin':'plugins','riavvia da solo quando c\'è qualcosa di nuovo':'restarts by itself when there\'s something new','sì':'yes','{0} download':'{0} downloads','È già aggiornato':'Already up to date','Il server è già aggiornato':'The server is already up to date','Leggo l\'ultimo crash report e i log, e ti dico cosa è andato storto.':'I read the latest crash report and logs, and tell you what went wrong.','Questo non sembra un webhook di Discord (https://discord.com/api/webhooks/…)':'This doesn\'t look like a Discord webhook (https://discord.com/api/webhooks/…)','C\'è già un aggiornamento in corso':'An update is already running',
'Hai modifiche non salvate.':'You have unsaved changes.','Annulla le modifiche':'Discard changes','Zona pericolosa':'Danger zone','Elimina questo server':'Delete this server','Eliminare {0}?':'Delete {0}?',
'Il server sparisce dal pannello. Spegnilo prima.':'The server disappears from the panel. Stop it first.','Cancella anche tutti i file':'Also delete all files',
'Mondo, plugin e configurazioni. I backup restano.':'World, plugins and configs. Backups are kept.','Scrivi il nome del server per confermare':'Type the server name to confirm',
'Il nome non corrisponde':"The name doesn't match",'Server eliminato':'Server deleted',
// nuovo server
'Solo gli amministratori possono creare server.':'Only admins can create servers.','Veloce, con i plugin':'Fast, with plugins','Quello ufficiale':'The official one',
'Per le mod':'For mods','Paper con extra':'Paper with extras','Importa':'Import','Una cartella che hai già':'A folder you already have','Che server vuoi?':'What kind of server?',
'Nome':'Name','Survival con gli amici':'Survival with friends','Versione di Minecraft':'Minecraft version','automatica':'automatic','MOTD':'MOTD','come il nome':'same as the name',
"Accetto l'":'I accept the ','EULA di Minecraft':'Minecraft EULA','È obbligatoria per qualsiasi server':'Required for any server','Accendilo appena è pronto':'Start it when ready',
'Cartella sul server':'Folder on the server','Quella che contiene server.properties':'The one containing server.properties','Crea il server':'Create server',
'Server importato':'Server imported',"Per creare un server bisogna accettare l'EULA":'You need to accept the EULA to create a server',
// amministrazione
'Pannello':'Panel','Solo per amministratori.':'Admins only.','Utenti':'Users','Registro':'Log','Amministratore: può fare tutto':'Admin: can do everything',
'Nessun server':'No servers','Nuovo utente':'New user','Java installati':'Installed Java','Nessuno trovato':'None found','Installa':'Install',
'Minecraft 26.x vuole Java 25, dalla 1.20.5 alla 1.21.x Java 21, dalla 1.18 alla 1.20.4 Java 17.':'Minecraft 26.x needs Java 25, 1.20.5–1.21.x Java 21, 1.18–1.20.4 Java 17.',
'Installazione avviata':'Install started','Registro attività':'Activity log','Ancora niente':'Nothing yet','Nome del pannello':'Panel name',
'Astral Panel {0}':'Astral Panel {0}','Dati in ':'Data in ','Progetto su GitHub':'Project on GitHub',
'Nuova password':'New password','almeno 8 caratteri':'at least 8 characters','lascia vuoto per non cambiarla':'leave empty to keep it','Amministratore':'Admin',
'Può fare tutto, anche creare server e gestire utenti':'Can do everything, including creating servers and managing users','Non ci sono ancora server.':'There are no servers yet.',
'Chi vede un server ne vede sempre lo stato. Con «File» o «Impostazioni» può far girare codice sul server: dallo solo a persone fidate.':'Anyone who can see a server can always see its status. «Files» or «Settings» allow running code on the server: only grant them to people you trust.',
'Utente salvato':'User saved','Non potrà più entrare.':"They won't be able to log in anymore.",'Utente eliminato':'User deleted',
'Accendere e spegnere':'Start and stop',
// account
'Utente':'User','Cambia password':'Change password','Password attuale':'Current password','Password cambiata':'Password changed','App sul telefono':'Phone app',
"Stai usando l'app Android.":"You're using the Android app.",'Collega un altro pannello':'Connect another panel',
"Su Android puoi usare l'app Astral Panel, oppure dal browser: menu ⋮ › «Installa app». Su iPhone: Condividi › «Aggiungi alla schermata Home».":'On Android you can use the Astral Panel app, or from the browser: menu ⋮ › «Install app». On iPhone: Share › «Add to Home Screen».',
'Esci':'Log out','Esci ovunque':'Log out everywhere','Uscire ovunque?':'Log out everywhere?','Dovrai rifare il login su ogni dispositivo, compreso questo.':"You'll need to log in again on every device, including this one.",
'Aspetto':'Appearance','Lingua':'Language','Colore':'Colour',
'Rosa':'Pink','Lilla':'Lilac','Azzurro':'Sky','Menta':'Mint','Pesca':'Peach','Rosso':'Red',
// messaggi del server
'Server non trovato':'Server not found','Memoria non valida: usa per esempio 2G o 1536M':'Invalid memory: use e.g. 2G or 1536M',
'Gli argomenti Java devono iniziare con un trattino, es. -XX:+UseG1GC':'Java arguments must start with a dash, e.g. -XX:+UseG1GC',
'Il file di avvio deve essere un nome nella cartella del server':"The start file must be a name in the server's folder",'Porta non valida':'Invalid port',
'Comando non valido':'Invalid command','Tipo di server sconosciuto':'Unknown server type','Il file scaricato è troppo piccolo: controlla tipo e versione':'The downloaded file is too small: check type and version',
'Dai un nome al server':'Give the server a name',"Per creare un server bisogna accettare l'EULA di Minecraft":'You need to accept the Minecraft EULA to create a server',
'Cerco il file del server…':'Looking for the server file…','Preparo i file…':'Preparing files…','Server creato':'Server created',
"In quella cartella non vedo un server Minecraft (server.properties o .jar)":"I can't see a Minecraft server in that folder (server.properties or .jar)",
'Questa cartella è già nel pannello':'This folder is already in the panel','Nome del backup non valido':'Invalid backup name','Backup non trovato':'Backup not found',
'Salvo il mondo…':'Saving the world…','Fermo il server…':'Stopping the server…','Il server non si è fermato: riprova':"The server didn't stop: try again",
'Sostituisco i file…':'Replacing files…','Ripristino completato: ora puoi riaccendere il server':'Restore complete: you can start the server again',
'Percorso fuori dalla cartella del server':"Path outside the server's folder",'File non trovato':'File not found','Non è una cartella':'Not a folder',
'File troppo grande da aprire qui: scaricalo':'File too big to open here: download it','Questo file non è di testo: puoi solo scaricarlo':"This isn't a text file: you can only download it",
'È una cartella':"It's a folder",'Contenuto troppo grande':'Content too large','Esiste già un file con quel nome':'A file with that name already exists',
"Non puoi cancellare la cartella del server":"You can't delete the server's folder",'Nome file non valido':'Invalid file name',
'Azione sconosciuta':'Unknown action','Scrivi il comando da eseguire':'Type the command to run','Frequenza non valida':'Invalid frequency',
'Scegli un orario (HH:MM) e almeno un giorno':'Pick a time (HH:MM) and at least one day','Backup automatico':'Automatic backup',
'Richiesta troppo grande':'Request too large','JSON non valido':'Invalid JSON','Richiesta non valida':'Invalid request','Non trovato':'Not found',
'Non hai il permesso per questa azione':"You don't have permission for this",'Solo gli amministratori possono farlo':'Only admins can do this',
'La password attuale non è giusta':'The current password is wrong','Versione di Java non supportata':'Unsupported Java version','Non puoi eliminare te stesso':"You can't delete yourself",
"C'è un ripristino in corso":'A restore is in progress','Nome giocatore o azione non validi':'Invalid player name or action','Scarica solo file, non cartelle':'Only files can be downloaded, not folders',
'Metodo non valido':'Invalid method',"C'è già un backup o un ripristino in corso":'A backup or restore is already running','Ripristino':'Restore',
'Questa porta è già usata da un altro server':'This port is already used by another server','Java non trovato su questa macchina':'Java not found on this machine',
'Spegni il server prima di eliminarlo':'Stop the server before deleting it','Nome utente o password sbagliati':'Wrong username or password',
'Nome utente: 2-32 caratteri tra lettere, numeri, _ . -':'Username: 2-32 characters among letters, numbers, _ . -','La password deve avere almeno 8 caratteri':'The password must be at least 8 characters',
'Serve una password':'A password is required','Deve restare almeno un amministratore':'There must be at least one admin','Inizio…':'Starting…',
};
const PATTERNS={en:[
[/^Troppi tentativi, riprova tra (\d+) min$/,'Too many attempts, try again in $1 min'],
[/^Java (\d+) non disponibile con apt su questo sistema: (.*)$/s,'Java $1 is not available via apt on this system: $2'],[/^Java (\d+) installato$/,'Java $1 installed'],
[/^Installo Java (\d+)$/,'Installing Java $1'],[/^Scarico… (\d+) di (\d+) MB$/,'Downloading… $1 of $2 MB'],[/^Scarico… (\d+) MB$/,'Downloading… $1 MB'],
[/^La porta (\d+) è già usata da un altro server$/,'Port $1 is already used by another server'],[/^Comprimo… (\d+) di (\d+) MB$/,'Compressing… $1 of $2 MB'],
[/^Backup creato \((\d+) MB\)$/,'Backup created ($1 MB)'],[/^Estraggo… (\d+) di (\d+) file$/,'Extracting… $1 of $2 files'],
[/^Creo (.*)$/s,'Creating $1'],[/^Backup di (.*)$/s,'Backup of $1'],[/^Errore: (.*)$/s,'Error: $1'],[/^Errore interno: (.*)$/s,'Internal error: $1'],
[/^Non riesco a leggere le versioni: (.*)$/s,"Can't read the versions: $1"],
]};
Object.assign(EN,{"1. Nell'app di autenticazione aggiungi un account con questa chiave (o tocca il tasto se sei sul telefono):":"1. In your authenticator app add an account with this key (or tap the button if you're on your phone):",
"2. Scrivi il codice di 6 cifre che ti mostra":"2. Enter the 6-digit code it shows",
"Accesso a due fattori":"Two-factor login",
"Accesso a due fattori attivo":"Two-factor login enabled",
"Accesso a due fattori disattivato per {0}":"Two-factor login disabled for {0}",
"Ancora nessun messaggio da quando il server si è acceso":"No messages yet since the server started",
"Ancora nessuna copia: la prima si fa al prossimo backup":"No copies yet: the first one happens at the next backup",
"Apri a schermo intero":"Open full screen",
"Apri la copia":"Open the copy",
"Apri la pagina pubblica":"Open the public page",
"Apri nell'app":"Open in the app",
"Arrivano anche ad app chiusa: l'app controlla il pannello ogni 15 minuti circa (Android decide l'orario preciso).":"They arrive even with the app closed: the app checks the panel about every 15 minutes (Android picks the exact time).",
"Attiva l'accesso a due fattori":"Enable two-factor login",
"Attive":"On",
"Attivo: al login serve anche il codice dell'app di autenticazione.":"On: logging in also needs the code from the authenticator app.",
"Backup esterni attivi":"Off-site backups on",
"Backup fuori dalla macchina":"Backups off the machine",
"Cartella: {0} · tiene gli ultimi {1} per server":"Folder: {0} · keeps the last {1} per server",
"Codice di rclone":"rclone code",
"Compare nella lista server di Minecraft. Va bene qualsiasi immagine: la ritaglio e la porto a 64×64.":"Shown in Minecraft's server list. Any image works: I crop it and scale it to 64×64.",
"Computer (IP o nome)":"Computer (IP or name)",
"Configura i backup esterni":"Set up off-site backups",
"Connessione riuscita":"Connection works",
"Copia avviata":"Copy started",
"Copia in corso":"Copying",
"Copia la chiave":"Copy the key",
"Copie fuori dalla macchina":"Copies off the machine",
"Copio tutta la cartella del server: serve spazio su disco quanto il server stesso.":"I copy the whole server folder: it needs as much disk space as the server itself.",
"Crea la copia":"Create the copy",
"Crea una copia completa di questo server (mondo, plugin e impostazioni) su un'altra porta, per provare plugin e aggiornamenti senza rischiare il mondo vero. Resta spenta finché non la accendi.":"Creates a full copy of this server (world, plugins and settings) on another port, to try plugins and updates without risking the real world. It stays off until you start it.",
"Crea una copia di prova":"Create a test copy",
"Creare una copia di prova?":"Create a test copy?",
"Dati letti dal mondo: si aggiornano quando il server salva (di solito ogni 5 minuti).":"Read from the world: they update when the server saves (usually every 5 minutes).",
"Disattivalo":"Disable it",
"Disattivare i backup esterni?":"Turn off off-site backups?",
"Disattivare l'accesso a due fattori?":"Turn off two-factor login?",
"Disattivati":"Turned off",
"Dopo 10 minuti senza giocatori":"After 10 minutes with no players",
"Dopo 15 minuti":"After 15 minutes",
"Dopo 30 minuti":"After 30 minutes",
"Dopo un'ora":"After an hour",
"Dopo ogni backup ne copio una copia altrove, così se il disco si rompe non perdi il mondo. Uso rclone.":"After every backup I copy it somewhere else, so a broken disk doesn't cost you the world. Uses rclone.",
"Dove copiarli":"Where to copy them",
"Download avviato":"Download started",
"Ha l'accesso a due fattori attivo.":"Has two-factor login on.",
"Icona del server":"Server icon",
"Icona salvata: compare dopo un riavvio del server":"Icon saved: it shows after a server restart",
"Icona tolta":"Icon removed",
"Il messaggio compare in gioco con il tuo nome del pannello.":"The message shows in game with your panel name.",
"Il server accetta anche account non originali: whitelist, op e ban usano l'UUID offline giusto per ogni nome.":"The server also accepts non-premium accounts: whitelist, op and ban use the right offline UUID for each name.",
"Installa rclone":"Install rclone",
"La mappa funziona con server Paper, Purpur e simili.":"The map works with Paper, Purpur and similar servers.",
"La prima volta BlueMap disegna tutto il mondo: sulla PS4 può volerci qualche ora, e intanto la CPU lavora di più.":"The first time BlueMap renders the whole world: it can take a few hours on slow machines, and the CPU works harder meanwhile.",
"La tua password":"Your password",
"Lagga parecchio":"Lagging a lot",
"Le copie già fatte restano dove sono.":"Copies already made stay where they are.",
"Linux sta usando la swap: abbassa la memoria del server":"Linux is using swap: lower the server's memory",
"Lo scarico sulla macchina; poi lo trovi in alto e puoi ripristinarlo.":"I download it to the machine; then you find it at the top and can restore it.",
"Mai":"Never",
"Mappa attivata":"Map enabled",
"Mappa del mondo":"World map",
"Metti in whitelist":"Whitelist",
"Nessun giocatore ancora":"No players yet",
"Notifiche attive":"Notifications on",
"Notifiche spente":"Notifications off",
"Notifiche sul telefono":"Phone notifications",
"Oltre alla password chiede un codice di 6 cifre che cambia ogni 30 secondi, da Google Authenticator, Microsoft Authenticator, Aegis o simili. Consigliato se il pannello è raggiungibile da Internet.":"Besides the password it asks for a 6-digit code that changes every 30 seconds, from Google Authenticator, Microsoft Authenticator, Aegis or similar. Recommended if the panel is reachable from the Internet.",
"Pagina pubblica":"Public page",
"Pausa quando è vuoto":"Pause when empty",
"Per OneDrive e altri servizi: configura rclone sul PC con «rclone config» e copia qui la sezione dal file rclone.conf.":"For OneDrive and other services: set up rclone on your PC with «rclone config» and paste the section from rclone.conf here.",
"Per una cartella condivisa di Windows: il nome della condivisione va all'inizio della cartella qui sotto, es. Backup/astral.":"For a Windows shared folder: put the share name at the start of the folder below, e.g. Backup/astral.",
"Permesso per le notifiche negato: attivalo dalle impostazioni di Android":"Notification permission denied: enable it in Android settings",
"Prova la connessione":"Test the connection",
"Quanti tenerne per server":"How many to keep per server",
"Ricarica":"Reload",
"Riporta qui":"Bring it back",
"Riportare questo backup?":"Bring this backup back?",
"Salva e prova":"Save and test",
"Scegli immagine":"Choose image",
"Scrivi a tutti i giocatori…":"Write to all players…",
"Se il disco si rompe perdi anche i backup. Puoi copiarli in automatico su Google Drive, Dropbox o un PC di casa.":"If the disk breaks you lose the backups too. You can copy them automatically to Google Drive, Dropbox or a PC at home.",
"Server di prova":"Test server",
"Sezione di rclone.conf":"rclone.conf section",
"Si apre il browser: accedi e consenti. Poi copia il testo che rclone stampa tra le frecce (inizia con {) e incollalo qui.":"A browser opens: sign in and allow. Then copy the text rclone prints between the arrows (it starts with {) and paste it here.",
"Si spegne e libera CPU e RAM. Nella lista server resta visibile come «In pausa» e si riaccende da solo quando qualcuno prova a entrare (ci mette circa un minuto).":"It shuts down and frees CPU and RAM. It stays in the server list as «Sleeping» and starts again by itself when someone tries to join (takes about a minute).",
"Sul tuo PC scarica rclone da rclone.org, apri il terminale nella sua cartella e scrivi:":"On your PC download rclone from rclone.org, open a terminal in its folder and type:",
"Togli dalla whitelist":"Remove from whitelist",
"Togli icona":"Remove icon",
"Togli il ban":"Unban",
"Tutti i giocatori":"All players",
"Tutti i giocatori ({0})":"All players ({0})",
"Ultima copia non riuscita ({0}): {1}":"Last copy failed ({0}): {1}",
"Ultima copia riuscita: {0}":"Last copy succeeded: {0}",
"Un po' di lag":"Some lag",
"Una mappa 3D del mondo con i giocatori in tempo reale, dentro il pannello.":"A 3D map of the world with live players, inside the panel.",
"Va liscio":"Running smoothly",
"adesso":"now",
"bannato":"banned",
"nessuno online: si risveglia appena qualcuno prova a entrare":"nobody online: wakes up as soon as someone tries to join",
"online adesso":"online now",
"pannello":"panel",
"visto {0}":"seen {0}",
"{0} giorni fa":"{0} days ago",
"{0} h di gioco":"{0} h played",
"{0} h fa":"{0} h ago",
"{0} min fa":"{0} min ago",
"{0} ms per tick (massimo 50)":"{0} ms per tick (max 50)",
"è entrato":"joined",
"è uscito":"left"});
Object.assign(EN,{"Non riesco a leggere questa immagine: prova con un PNG o un JPG":"I can't read this image: try a PNG or JPG","Apri la mappa (BlueMap)":"Open the map (BlueMap)","Mappa del mondo (BlueMap)":"World map (BlueMap)"});
const DICTS={en:EN};

function T(s,...a){let r=s;const d=DICTS[lang];
  if(d){if(d[s]!==undefined)r=d[s];else for(const [re,to] of PATTERNS[lang]||[])if(re.test(s)){r=s.replace(re,to);break}}
  return a.length?r.replace(/\{(\d)\}/g,(m,i)=>a[i]??''):r}
const locale=()=>lang==='en'?'en-GB':'it-IT';

function setLang(l){lang=l;ls.set('lang',l);try{app()&&app().setLang&&app().setLang(l)}catch{}applyLook()}
function setAccent(a){accent=a;ls.set('accent',a);try{app()&&app().setAccent&&app().setAccent(a)}catch{}applyLook()}
const brand=t=>t||'Astral Panel';
function applyLook(){const h=document.documentElement;h.lang=lang||'it';
  if(accent==='red')delete h.dataset.accent;else h.dataset.accent=accent;
  const m=document.querySelector('meta[name=theme-color]');m&&(m.content=`hsl(${HUES[accent]} 100% 60%)`);
  document.querySelectorAll('[data-t]').forEach(e=>e.textContent=T(e.dataset.t));
  document.querySelectorAll('[data-tp]').forEach(e=>e.placeholder=T(e.dataset.tp));
  document.querySelectorAll('[data-ta]').forEach(e=>e.setAttribute('aria-label',T(e.dataset.ta)));
  window.dispatchEvent(new Event('astrallook'))}

window.I18N={LANGS,ACCENTS,HUES,T,locale,setLang,setAccent,brand,applyLook,get lang(){return lang},get accent(){return accent}};
window.T=T;
applyLook();
})();
