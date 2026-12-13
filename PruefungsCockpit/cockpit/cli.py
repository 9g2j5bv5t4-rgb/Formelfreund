"""Command line: start the app, call any operation, run the MCP server.

    cockpit serve                     start the server and open the browser
    cockpit ops                       list all operations
    cockpit call planner.day date=2026-12-24
    cockpit call planner.free_day date=2026-12-24 apply=true
    cockpit index [--full]            re-index the materials
    cockpit undo                      undo the last change
    cockpit backup                    write a backup now
    cockpit mcp                       MCP server on stdio (for Claude)
"""

from __future__ import annotations

import argparse
import json
import socket
import sys
import threading
import time
import webbrowser


def _parse_value(v: str):
    try:
        return json.loads(v)
    except ValueError:
        return v


def _print(obj) -> None:
    print(json.dumps(obj, ensure_ascii=False, indent=2, default=str))


def _lan_address() -> str:
    try:
        s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
        s.connect(("10.255.255.255", 1))
        ip = s.getsockname()[0]
        s.close()
        return ip
    except OSError:
        return "127.0.0.1"


def main(argv: list[str] | None = None) -> int:
    p = argparse.ArgumentParser(prog="cockpit", description="Prüfungs-Cockpit")
    sub = p.add_subparsers(dest="cmd", required=True)
    s = sub.add_parser("serve", help="Server starten")
    s.add_argument("--no-browser", action="store_true")
    s.add_argument("--local-only", action="store_true", help="nur von diesem Mac erreichbar")
    s.add_argument("--port", type=int)
    sub.add_parser("ops", help="alle Operationen auflisten")
    c = sub.add_parser("call", help="Operation aufrufen: cockpit call NAME key=value ...")
    c.add_argument("name")
    c.add_argument("args", nargs="*")
    c.add_argument("--json", help="Parameter als JSON-Objekt")
    i = sub.add_parser("index", help="Materialien indexieren")
    i.add_argument("--full", action="store_true")
    sub.add_parser("undo", help="letzte Änderung rückgängig machen")
    sub.add_parser("backup", help="Backup jetzt schreiben")
    sub.add_parser("mcp", help="MCP-Server (stdio) für Claude")
    sub.add_parser("info", help="Pfade, Adresse und Zugangscode anzeigen")
    a = p.parse_args(argv)

    from . import ops
    from .config import settings

    if a.cmd == "serve":
        import uvicorn

        port = a.port or settings.port
        host = "127.0.0.1" if a.local_only else settings.host
        url = f"http://localhost:{port}/"
        print(f"\n  Prüfungs-Cockpit läuft:  {url}")
        if not a.local_only:
            print(f"  iPad / anderes Gerät:   http://{_lan_address()}:{port}/?token={settings.access_token}")
        print("  Beenden mit Ctrl+C\n")
        if not a.no_browser:
            threading.Thread(target=lambda: (time.sleep(1.2), webbrowser.open(url)), daemon=True).start()
        uvicorn.run("cockpit.server:app", host=host, port=port, log_level="warning")
        return 0
    if a.cmd == "mcp":
        from .mcp_server import main as mcp_main

        mcp_main()
        return 0
    if a.cmd == "info":
        _print({"data_dir": str(settings.db_path.parent), "materials_root": settings.materials_root,
                "backup_dir": settings.backup_dir, "lan_url": f"http://{_lan_address()}:{settings.port}/",
                "access_token": settings.access_token})
        return 0
    if a.cmd == "ops":
        for o in ops.catalog():
            params = ", ".join(f"{x['name']}{'' if x['required'] else '?'}" for x in o["params"])
            print(f"{'✎' if o['write'] else ' '} {o['name']}({params})")
            print(f"    {o['doc'].splitlines()[0] if o['doc'] else ''}")
        return 0

    name, args = {
        "call": (getattr(a, "name", None), None),
        "index": ("library.reindex", {"full": getattr(a, "full", False), "background": False}),
        "undo": ("system.undo", {}),
        "backup": ("system.backup", {}),
    }[a.cmd]
    if args is None:
        args = json.loads(a.json) if a.json else {}
        for kv in a.args:
            if "=" not in kv:
                print(f"Parameter bitte als key=value: {kv}", file=sys.stderr)
                return 2
            k, v = kv.split("=", 1)
            args[k] = _parse_value(v)
    try:
        _print(ops.call(name, args, actor="cli"))
    except ops.OpError as e:
        print(f"Fehler: {e}", file=sys.stderr)
        return 1
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
