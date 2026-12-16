#!/usr/bin/env python3
"""Astral Panel: pannello per server Minecraft, pensato per il telefono.

  python3 astral.py                      avvia il pannello
  python3 astral.py --demo               prova l'interfaccia con server finti (utente admin, password demo)
  python3 astral.py add-admin NOME       crea o aggiorna un amministratore (chiede la password)
  python3 astral.py import CARTELLA [nome] [memoria]   aggiunge un server esistente
  python3 astral.py config chiave=valore ...           es. bind=127.0.0.1 port=8765 behind_proxy=true
"""
import getpass
import os
import sys
import threading
from http.server import ThreadingHTTPServer

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

import auth  # noqa: E402
import create  # noqa: E402
import jobs  # noqa: E402
import notify  # noqa: E402
import updates  # noqa: E402
import scheduler  # noqa: E402
import selfupdate  # noqa: E402
import servers  # noqa: E402
import store  # noqa: E402
import web  # noqa: E402


def cli(args):
    cmd = args[0]
    if cmd == "add-admin":
        name = args[1] if len(args) > 1 else input("Nome utente: ").strip()
        pw = getpass.getpass(f"Password per {name} (almeno 8 caratteri): ")
        if pw != getpass.getpass("Ripetila: "):
            sys.exit("Le password non coincidono.")
        auth.set_user(name, password=pw, admin=True)
        print(f"Amministratore {name} pronto.")
    elif cmd == "import":
        s = create.import_dir({"dir": args[1], "name": args[2] if len(args) > 2 else "",
                               "mem": args[3] if len(args) > 3 else "2G"}, "installer")
        print(s["id"])
    elif cmd == "config":
        c = store.config()
        for kv in args[1:]:
            k, _, v = kv.partition("=")
            if k not in store.CONFIG_DEFAULTS:
                sys.exit(f"Chiave sconosciuta: {k}")
            c[k] = int(v) if k == "port" else (v.lower() in ("1", "true", "si", "yes")) if k == "behind_proxy" else v
        store.save_config(c)
        print("Configurazione salvata.")
    else:
        sys.exit(__doc__)


def main():
    args = [a for a in sys.argv[1:] if a != "--demo"]
    if args:
        return cli(args)
    os.makedirs(store.DATA, exist_ok=True)
    if store.DEMO:
        import demo
        demo.install()
    elif not auth.users():
        sys.exit("Nessun utente: crea un amministratore con  python3 astral.py add-admin NOME")
    else:
        for s in servers.all_servers():
            try:
                servers.RUNNER.write(s)
            except Exception as e:  # noqa: BLE001
                print(f"Server {s['id']}: {e}")
    import pause
    pause.boot()
    threading.Thread(target=servers.sampler, daemon=True).start()
    threading.Thread(target=scheduler.loop, daemon=True).start()
    threading.Thread(target=updates.loop, daemon=True).start()
    threading.Thread(target=selfupdate.loop, daemon=True).start()
    import chatwatch
    threading.Thread(target=chatwatch.loop, daemon=True).start()
    jobs.ON_DONE.append(notify.on_job_done)
    c = store.config()
    srv = ThreadingHTTPServer((c["bind"], int(c["port"])), web.Handler)
    srv.daemon_threads = True
    print(f"Astral Panel {store.VERSION} su http://{c['bind']}:{c['port']}"
          + ("  (demo: utente admin, password demo)" if store.DEMO else ""), flush=True)
    srv.serve_forever()


if __name__ == "__main__":
    main()
