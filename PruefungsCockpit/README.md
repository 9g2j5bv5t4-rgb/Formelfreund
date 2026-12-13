# Prüfungs-Cockpit

Lokale App für die Lernphase: Planer, Materialbibliothek mit Aufgabe-|-Lösung-Ansicht und
Volltextsuche, Countdown bis zu den Prüfungen. Läuft auf dem Mac, nutzbar im Browser und auf dem iPad.
Claude kann alles darin lesen und ändern (MCP, Kommandozeile, HTTP), jede Änderung lässt sich rückgängig machen.

## Einrichten (einmalig, auf dem Mac)

1. `uv` installieren, falls noch nicht vorhanden:
   ```sh
   curl -LsSf https://astral.sh/uv/install.sh | sh
   ```
2. Repository klonen, z. B. nach `~/Developer`:
   ```sh
   git clone https://github.com/9g2j5bv5t4-rgb/Formelfreund.git ~/Developer/Formelfreund
   ```
3. Starten – entweder Doppelklick auf `PruefungsCockpit/start.command` oder:
   ```sh
   cd ~/Developer/Formelfreund/PruefungsCockpit && uv run cockpit serve
   ```
   Der Browser öffnet `http://localhost:8765`. Beim ersten Start werden die Materialien aus
   `iCloud Drive/Persönlich/Semester 1` indexiert (nur gelesen, nie verändert).

Optional: **automatisch beim Anmelden starten**, damit das iPad jederzeit zugreifen kann:
```sh
./scripts/autostart.sh on
```

## iPad

Mac und iPad im selben WLAN. Unter **Einstellungen → iPad und andere Geräte** steht die Adresse mit
Zugangscode. Auf dem iPad in Safari öffnen, dann Teilen → „Zum Home-Bildschirm“. Das Cockpit erscheint
dann als eigene App im Vollbild. Auf dem Mac geht dasselbe in Safari mit Ablage → „Zum Dock hinzufügen“.

## Claude anbinden

```sh
claude mcp add cockpit --scope user -- uv run --directory ~/Developer/Formelfreund/PruefungsCockpit cockpit mcp
```

Danach versteht Claude Code Sätze wie „Gib mir am 24.12. frei und verteil den Rest“ oder
„Welche Übungsblätter in A&D haben noch keine Musterlösung?“. Ohne MCP:
`uv run cockpit ops` (Liste) und `uv run cockpit call <operation> key=value …`.

## Daten

| Was | Wo |
|---|---|
| Datenbank, Einstellungen, hochgeladene Dateien | `~/Library/Application Support/PruefungsCockpit/` |
| Tägliche Backups (SQLite + JSON) | `iCloud Drive/Persönlich/Prüfungs-Cockpit Backups/` |
| Materialien (nur lesen) | `iCloud Drive/Persönlich/Semester 1/` |

Alle Pfade lassen sich in den Einstellungen ändern.

## Entwicklung

```sh
uv run --extra dev pytest -q
```

Siehe `CLAUDE.md` für Aufbau, Regeln und Fahrplan.
