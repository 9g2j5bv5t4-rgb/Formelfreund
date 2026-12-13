# Prüfungs-Cockpit – Hinweise für Claude

Lokale App für die Prüfungsphase (ETH, BSc Informatik, 1. Semester, Prüfungen Februar 2027):
Planer, Materialbibliothek, später Tutor, Altklausur-Tracker, Fehlerbuch, Mock-Modus und Spickzettel.
Code und Bezeichner auf Englisch, alles in der Oberfläche auf Deutsch (Schweizer Schreibweise „ss“ ist ok, beides wird verstanden).

## Die App bedienen (der Nutzer sagt z. B. „gib mir am 24.12. frei“)

Jede Funktion ist eine **Operation** und überall gleich erreichbar:

| Weg | Beispiel |
|---|---|
| MCP-Werkzeug (bevorzugt) | `planner_free_day(date="2026-12-24")` |
| Kommandozeile | `uv run cockpit call planner.free_day date=2026-12-24` |
| HTTP | `POST http://localhost:8765/api/ops/planner.free_day` mit JSON-Body |

`uv run cockpit ops` listet alle Operationen mit Parametern. Wenn keine Operation passt, liefert
`system.query` lesenden SQL-Zugriff.

Regeln:
- **Erst Vorschau, dann ändern.** Bei allem, was mehrere Blöcke oder Tage betrifft, zuerst die Vorschau
  zeigen (z. B. `planner.free_day` ohne `apply`), bestätigen lassen, dann mit `apply=true` ausführen.
- Jede Änderung landet im Verlauf (`system.history`) und lässt sich mit `system.undo` zurücknehmen.
  Nach einer Änderung kurz sagen, was passiert ist, und erwähnen, dass es rückgängig gemacht werden kann.
- **Originale sind tabu.** Dateien im Materialordner (iCloud, `Semester 1`) werden nie verändert,
  verschoben, umbenannt oder gelöscht. Neue Dateien über `library.add_file` (landen im App-Bereich).
  Falsch erkannte Dateien über `library.update_file` korrigieren (Metadaten, ausblenden).
- Fächer: `ad` (A&D), `eprog` (EProg), `linalg` (LinAlg), `diskmath` (DiskMath).
  Datum `JJJJ-MM-TT`, Uhrzeit `HH:MM`.
- Aktivitätstypen: `review` Wiederholung, `cheatsheet` Spickzettel, `past_exam` Altklausur nach Thema,
  `drill`, `mock`, `mistakes` Fehlerbuch-Wiederholung, `buffer` Puffer, `other`.
- Puffer-Blöcke sind Reserve: `planner.free_day` schiebt Blöcke zuerst dorthin, dann in freie Lücken,
  nie hinter die Prüfung des Fachs. Was nicht passt, geht in den Backlog.
- Formeln immer in LaTeX mit `$…$` (die Oberfläche rendert KaTeX), nie als Klartext wie `3^k`.

## Am Code arbeiten

```
cockpit/
  config.py          Pfade und Einstellungen (persönliche Werte nur in <data_dir>/config.json)
  db.py              SQLite + Änderungsprotokoll (Tx) + Undo
  schema.sql         Tabellen (idempotent, läuft bei jedem Start)
  seed.py            Fächer, Prüfungstermine, Kalender 19.12.2026–13.02.2027
  ops.py             Operation-Registry: @op → HTTP, CLI und MCP gleichzeitig
  services/          planner.py, library.py, system.py (alle Operationen)
  server.py          FastAPI: /api/ops/<name>, Dateien, Upload, Web-Oberfläche
  mcp_server.py      MCP (stdio), jede Operation als Werkzeug
  cli.py             `cockpit serve | ops | call | index | undo | backup | mcp | info`
  static/            Oberfläche: Preact + htm ohne Build-Schritt, KaTeX, PDF.js (vendored)
tests/               pytest
```

- Neue Funktion = neue Funktion mit `@op("bereich.name", write=True|False)` in `services/`.
  Docstring auf Englisch, präzise: Claude sieht ihn als Werkzeugbeschreibung. Schreibzugriffe nur über
  `with tx("Zusammenfassung auf Deutsch") as t:` – dann sind Verlauf und Undo automatisch dabei.
- Fehler für den Nutzer: `raise OpError("…")` (deutsche Meldung).
- Tests: `uv run --extra dev pytest -q`. Starten: `uv run cockpit serve`.
- Die Datenbank liegt in `~/Library/Application Support/PruefungsCockpit/`, **nie** in iCloud.
  Backups schreibt die App täglich in den Backup-Ordner (Standard: iCloud).
- Dieses Repo ist **öffentlich**: keine persönlichen Daten, Materialien, Tokens oder Pfade mit
  echten Namen committen.

## Design

Schwarzer Hintergrund, ruhig, viel Luft. Farbe trägt Bedeutung: jedes Fach hat genau eine Farbe
(A&D blau, EProg orange, LinAlg lila, DiskMath grün), sonst nur Weiß/Grautöne; Rot nur für Fehler.
Fortschrittsbalken in Fachfarbe. Systemschrift (SF Pro). Signatur-Element ist das „Prüfungsband“ auf der
Übersicht. Neue Ansichten nutzen die Bausteine aus `static/app.css` (`card`, `btn`, `chip`, `seg`, `bar`).

## Fahrplan

1. ✅ Planer, Bibliothek (Index, Split-View, Suche), Übersicht, Schnittstellen (HTTP, CLI, MCP)
2. Altklausur-Tracker (Aufgaben, Punkte, Mock-Reserve) + Themenkatalog
3. Tutor über `claude -p` (Pro-Abo, kein API-Key): Erklären, Aufgaben finden, Korrigieren, Drill
4. Fehlerbuch mit Wiederholung, Mock-Modus (A&D: Papier, Moodle-Quiz, Programmieraufgaben mit Tests),
   Spickzettel
