"""MCP server: exposes every operation as a tool for Claude (Claude Code, Claude Desktop).

Register once on the Mac:
    claude mcp add cockpit --scope user -- uv run --directory /PATH/TO/PruefungsCockpit cockpit mcp
"""

from __future__ import annotations

import functools
import inspect

from mcp.server.mcpserver import MCPServer

from . import ops
from .db import init_db

INSTRUCTIONS = """\
Prüfungs-Cockpit: Lernplaner und Materialbibliothek für die Prüfungsphase (ETH, BSc Informatik, 1. Semester).
Fächer: ad (A&D), eprog (EProg), linalg (LinAlg), diskmath (DiskMath).

Regeln:
- Vor größeren Änderungen am Plan (mehrere Blöcke, ganze Tage) zuerst eine Vorschau zeigen
  (z. B. planner_free_day mit apply=false) und erst nach Zustimmung anwenden.
- Jede Änderung ist protokolliert und lässt sich mit system_undo rückgängig machen.
- Original-Materialien sind schreibgeschützt. Neue Dateien mit library_add_file anlegen.
- Datumsangaben JJJJ-MM-TT, Uhrzeiten HH:MM.
"""


def _wrap(o: ops.Op):
    @functools.wraps(o.fn)
    def tool(**kwargs):
        try:
            return ops.call(o.name, kwargs, actor="claude")
        except ops.OpError as e:
            return {"error": str(e)}

    tool.__signature__ = inspect.signature(o.fn)
    return tool


def build() -> MCPServer:
    from . import services  # noqa: F401

    init_db()
    server = MCPServer(name="pruefungs-cockpit", instructions=INSTRUCTIONS)
    for o in ops.REGISTRY.values():
        server.add_tool(_wrap(o), name=o.tool_name, description=o.doc or o.name)
    return server


def main() -> None:
    build().run("stdio")
