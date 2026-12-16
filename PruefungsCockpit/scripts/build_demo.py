"""Builds a static, clickable demo of the UI (no server) with sample data.

    python scripts/build_demo.py OUT_DIR [--name NAME]

The demo runs the real front-end; js/demo-mock.js answers the API in the browser.
Sample data is created with the real Python services, so it looks like the app would.
"""

from __future__ import annotations

import argparse
import json
import os
import shutil
import sys
import tempfile
from datetime import date, timedelta
from pathlib import Path

HERE = Path(__file__).resolve().parents[1]

SAMPLES = {
    "Algorithmen und Datenstrukturen/Skript/Skript A&D.pdf": [
        "Kapitel 1  Asymptotik\n\nDefinition 1.1  Wir schreiben f <= O(g), falls es Konstanten C > 0 und n0 gibt mit f(n) <= C g(n) fuer alle n >= n0.\n\nBeispiel: 3n^2 + 5n <= O(n^2).",
        "Kapitel 2  Sortieren\n\nMergesort teilt das Array in zwei Haelften, sortiert rekursiv und verschmilzt. Laufzeit Theta(n log n).\n\nQuicksort: erwartete Laufzeit O(n log n), schlechtester Fall O(n^2).",
        "Kapitel 3  AVL-Baeume\n\nEin AVL-Baum ist ein binaerer Suchbaum, in dem sich die Hoehen der Teilbaeume jedes Knotens um hoechstens 1 unterscheiden. Nach dem Einfuegen stellen Rotationen die Balance wieder her.",
        "Kapitel 4  Dynamische Programmierung\n\nDP-Tabelle: Teilprobleme definieren, Rekursion aufstellen, Berechnungsreihenfolge festlegen, Loesung auslesen. Beispiel: laengste aufsteigende Teilfolge in O(n log n).",
    ],
    "Algorithmen und Datenstrukturen/Übungsblätter/Woche 3/Übungsblatt 2.pdf": [
        "Uebungsblatt 2\n\nAufgabe 2.1  Zeige mit vollstaendiger Induktion: sum_{i=1}^n i = n(n+1)/2.\n\nAufgabe 2.2  Fuege die Schluessel 5, 2, 8, 1, 9, 3 in einen leeren AVL-Baum ein und zeichne den Baum nach jeder Rotation.",
        "Aufgabe 2.3  Bestimme die asymptotische Laufzeit der folgenden Schleife:\n\nfor i = 1..n:  for j = 1..i:  constant work\n\nAntwort in der Form f <= O(g).",
    ],
    "Algorithmen und Datenstrukturen/Übungsblätter/Woche 3/eigene Lösung 12.10.26.pdf": [
        "Eigene Loesung Blatt 2\n\n2.1  Induktionsanfang n = 1: 1 = 1*2/2.  Induktionsschritt: sum bis n+1 = n(n+1)/2 + (n+1) = (n+1)(n+2)/2.\n\n2.2  Nach Einfuegen von 8: keine Rotation. Nach 1: ...",
    ],
    "Algorithmen und Datenstrukturen/Übungsblätter/Woche 3/Musterlösung 15.10.26.pdf": [
        "Musterloesung Blatt 2\n\n2.1  Induktionsanfang (n=1): beide Seiten gleich 1.\nInduktionshypothese: Aussage gilt fuer n.\nInduktionsschritt: ... = (n+1)(n+2)/2.  [2 Punkte]\n\n2.2  Rechtsrotation am Knoten 5 nach Einfuegen von 1 ist NICHT noetig; Doppelrotation bei 3.",
        "2.3  Innere Schleife i-mal, insgesamt sum i = n(n+1)/2, also Theta(n^2).",
    ],
    "Algorithmen und Datenstrukturen/Übungsblätter/Woche 3/Feedback Blatt 2.pdf": [
        "Feedback zu Blatt 2\n\n2.1  Induktionshypothese explizit formulieren (-0.5).\n2.2  Rotation korrekt, aber Zwischenschritt fehlt.\n2.3  Volle Punktzahl.",
    ],
    "Algorithmen und Datenstrukturen/Probeklausur/Probeklausur HS26.pdf": [
        "Probeklausur A&D  HS26\n\nTeil 1 (Papier, 120 min)\nS1  Asymptotik: ordne nach Wachstum: n log n, n^1.5, 2^sqrt(n), log(n!)\nS2  Fuehre einen Schritt Mergesort aus.\nS3  AVL: Einfuegen mit Rotation.",
        "T1  Dynamische Programmierung: Entwirf einen DP-Algorithmus fuer das Rucksackproblem. Gib Tabellengroesse, Rekursion und Laufzeit an.\nT2  Graphen: Zeige, dass jeder Baum mit n Knoten n-1 Kanten hat (Induktion).",
    ],
    "Algorithmen und Datenstrukturen/Probeklausur/Probeklausur HS26 Lösung.pdf": [
        "Offizielle Korrektur Probeklausur HS26\n\nS1  log(n!) = Theta(n log n) < n^1.5 < 2^sqrt(n)   [4 Punkte]\nT1  DP[i][w] = max(DP[i-1][w], DP[i-1][w-w_i] + v_i), Laufzeit O(nW).  [10 Punkte]",
    ],
    "Lineare Algebra/Skript/Skript LinAlg.pdf": [
        "Kapitel 2  Gauss-Elimination\n\nEin lineares Gleichungssystem Ax = b wird durch Zeilenumformungen auf Zeilenstufenform gebracht. Pivotelemente, freie Variablen, Rang.",
        "Kapitel 5  Determinanten\n\nEigenschaften: det(AB) = det(A) det(B); A invertierbar genau dann, wenn det(A) != 0. Laplace-Entwicklung nach einer Zeile oder Spalte.",
        "Kapitel 7  Eigenwerte\n\nlambda ist Eigenwert von A, falls det(A - lambda I) = 0. Diagonalisierbarkeit: n linear unabhaengige Eigenvektoren.",
    ],
    "Lineare Algebra/Übungsblätter/Woche 5/Serie 4.pdf": [
        "Serie 4\n\nAufgabe 1  Berechne die Determinante der Matrix A = [[2,1,0],[1,3,1],[0,1,2]] mit Laplace-Entwicklung.\nAufgabe 2  Fuer welche t ist das System loesbar? (Gauss-Elimination)",
    ],
    "Lineare Algebra/Übungsblätter/Woche 5/Musterlösung Serie 4.pdf": [
        "Musterloesung Serie 4\n\n1.  det(A) = 2(6-1) - 1(2-0) = 8.\n2.  Zeilenstufenform zeigt: loesbar genau dann, wenn t != 2.",
    ],
    "Diskrete Mathematik/Skript/Skript DiskMath.pdf": [
        "Kapitel 3  Relationen\n\nEine Relation ist eine Halbordnung (Poset), wenn sie reflexiv, antisymmetrisch und transitiv ist. Zwei Elemente heissen vergleichbar, wenn a <= b oder b <= a.",
        "Kapitel 4  Zahlentheorie\n\nModulare Arithmetik, ggT, erweiterter euklidischer Algorithmus, Chinesischer Restsatz.",
    ],
    "Diskrete Mathematik/Altklausuren/Altklausur FS24.pdf": [
        "Pruefung Diskrete Mathematik  FS24\n\nAufgabe 1  Beweise mit einer Invariante, dass das Spiel terminiert.\nAufgabe 2  Ist die Relation R eine Halbordnung? Begruende.",
    ],
    "Diskrete Mathematik/Altklausuren/Altklausur FS24 Lösung.pdf": [
        "Loesung FS24\n\n1.  Invariante: Summe der Steine sinkt in jedem Zug strikt.\n2.  R ist reflexiv und transitiv, aber nicht antisymmetrisch, also keine Halbordnung.",
    ],
    "Einführung in die Programmierung/Vorlesung/Folien 03 Schleifen.pdf": [
        "EProg  Vorlesung 3: Schleifen\n\nwhile, for, do-while. Schleifeninvarianten helfen beim Argumentieren ueber Korrektheit.\n\nfor (int i = 0; i < n; i++) { sum += a[i]; }",
    ],
    "Einführung in die Programmierung/Übungsblätter/Woche 4/Übung 4.pdf": [
        "Uebung 4\n\nAufgabe 1  Was gibt dieses Java-Programm aus? (Tracing)\nAufgabe 2  Schreibe eine Methode, die prueft, ob ein Array sortiert ist.",
    ],
}


def make_materials(root: Path) -> None:
    import pymupdf

    for rel, pages in SAMPLES.items():
        p = root / rel
        p.parent.mkdir(parents=True, exist_ok=True)
        doc = pymupdf.open()
        for text in pages:
            page = doc.new_page(width=595, height=842)
            page.insert_textbox(pymupdf.Rect(64, 72, 531, 780), text, fontsize=12, fontname="helv", lineheight=1.5)
        doc.save(p)


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("out")
    ap.add_argument("--name", default="")
    a = ap.parse_args()
    out = Path(a.out).resolve()
    tmp = Path(tempfile.mkdtemp(prefix="cockpit-demo-"))
    os.environ.update(COCKPIT_DATA_DIR=str(tmp / "data"), COCKPIT_MATERIALS=str(tmp / "mat"), COCKPIT_BACKUP_DIR=str(tmp / "bk"))
    sys.path.insert(0, str(HERE))
    make_materials(tmp / "mat")

    from cockpit import ops
    from cockpit.db import read

    def call(_op, **kw):
        return ops.call(_op, kw, actor="app")

    call("library.reindex", background=False)
    files = {f["name"]: f["id"] for f in call("library.list_files")}
    call("library.update_file", id=files["Probeklausur HS26.pdf"], tags=["DP", "AVL", "Asymptotik"])

    # sample plan around "today" and in the study phase
    t = date.today()
    d = lambda n: (t + timedelta(days=n)).isoformat()  # noqa: E731
    plan = [
        (0, "08:30", "10:30", "ad", "past_exam", "Probeklausur: T1 und T2 nacharbeiten", True),
        (0, "10:45", "12:15", "linalg", "drill", "Drill: $\\det(A)$ per Laplace-Entwicklung", False),
        (0, "13:30", "15:00", "diskmath", "review", "Halbordnungen und Vergleichbarkeit", False),
        (0, "15:15", "16:15", "eprog", "drill", "Java-Tracing: Schleifen", False),
        (1, "09:00", "11:30", "ad", "review", "DP-Tabellen: Rucksack, LIS", False),
        (1, "13:00", "15:00", "linalg", "cheatsheet", "Spickzettel Seite 1: Gauss, Rang", False),
        (2, "09:00", "12:00", "diskmath", "past_exam", "Altklausur FS24 komplett", False),
        (2, "14:00", "16:00", None, "buffer", "", False),
    ]
    for start in ("2026-12-19", "2026-12-21", "2026-12-22", "2026-12-23", "2026-12-28", "2026-12-29", "2027-01-04", "2027-01-05"):
        plan.append((start, "09:00", "12:00", "ad", "review", "A&D: Kapitel wiederholen", False))
        plan.append((start, "13:30", "16:00", "linalg", "review", "LinAlg: Eigenwerte und Diagonalisierung", False))
        plan.append((start, "16:30", "18:00", None, "buffer", "", False))
    for n, s, e, c, act, title, done in plan:
        day = d(n) if isinstance(n, int) else n
        b = call("planner.add_block", date=day, start=s, end=e, course_id=c, activity=act, title=title)
        if done:
            call("planner.toggle_block", id=b["id"])
    for day, kind in (("2026-12-24", "free"), ("2026-12-25", "free"), ("2026-12-26", "half"), ("2026-12-31", "half"), ("2027-01-01", "free")):
        call("planner.set_day", date=day, kind=kind)
    call("planner.set_day", date=d(0), note="Heute Fokus auf T1 der Probeklausur. Abends Spickzettel-Vorlage anschauen.")
    for title, c, act, mins, prio in (
        ("Alle DP-Aufgaben aus den Altklausuren", "ad", "past_exam", 120, 1),
        ("Spickzettel Seite 2: Determinanten, Eigenwerte", "linalg", "cheatsheet", 90, 2),
        ("Induktionsbeweise drillen (5 Aufgaben)", "diskmath", "drill", 60, 2),
        ("EProg: Altklausur HS25 Programmierteil", "eprog", "past_exam", 150, 1),
        ("Graphenalgorithmen: Dijkstra, Prim, Kruskal", "ad", "review", 90, 2),
    ):
        call("planner.add_todo", title=title, course_id=c, activity=act, est_min=mins, priority=prio)

    with read() as conn:
        q = lambda s: conn.execute(s).fetchall()  # noqa: E731
        data = {
            "courses": q("SELECT * FROM courses"),
            "days": q("SELECT * FROM days ORDER BY date"),
            "blocks": q("SELECT * FROM time_blocks"),
            "todos": q("SELECT * FROM todos"),
            "files": q("SELECT id, origin, rel_path, name, ext, size, course_id, kind, week, sheet, year, semester, title, tags, pages, hidden, cloud_only FROM files WHERE missing=0"),
            "links": q("SELECT * FROM file_links"),
            "pages": q("SELECT file_id, page, text FROM page_text"),
            "meta": {r["key"]: r["value"] for r in q("SELECT * FROM app_meta")},
        }
    for f in data["files"]:
        f["tags"] = json.loads(f["tags"])
    from cockpit.services.library import KINDS, file_path

    data["kinds"] = KINDS
    data["settings"] = {"materials_root": "~/Library/Mobile Documents/com~apple~CloudDocs/Persönlich/Semester 1",
                        "backup_dir": "~/Library/Mobile Documents/com~apple~CloudDocs/Persönlich/Prüfungs-Cockpit Backups",
                        "backup_keep": 21, "access_token": "demo-code", "display_name": a.name, "host": "0.0.0.0", "port": 8765}

    # assemble
    if out.exists():
        shutil.rmtree(out)
    static = HERE / "cockpit" / "static"
    shutil.copytree(static, out / "static", ignore=shutil.ignore_patterns("login.html", "*.ttf", "*.woff"))
    (out / "files").mkdir()
    with read() as conn:
        for f in data["files"]:
            row = conn.execute("SELECT * FROM files WHERE id=?", (f["id"],)).fetchone()
            shutil.copy(file_path(row), out / "files" / f"{f['id']}.{f['ext']}")
    (out / "demo-data.json").write_text(json.dumps(data, ensure_ascii=False), "utf-8")
    html = (static / "index.html").read_text("utf-8")
    html = html.replace('"/static/', '"./static/').replace("<title>Prüfungs-Cockpit</title>", (
        "<title>Prüfungs-Cockpit Demo</title>\n"
        '  <meta name="claude:search" content="Klickbare Demo eines dunklen Lern-Cockpits für die Prüfungsphase: '
        "Übersicht mit Countdowns, Planer mit Kalender und Zeitblöcken, Bibliothek mit PDF-Ansicht Aufgabe neben Lösung. "
        'Läuft mit Beispieldaten, nichts wird gespeichert.">'))
    html = html.replace('<link rel="manifest" href="/manifest.webmanifest">\n', "")
    html = html.replace('<div id="app"></div>', '<div id="app"></div>\n  <script src="./static/js/demo-mock.js"></script>')
    (out / "index.html").write_text(html, "utf-8")
    print(f"Demo in {out}")


if __name__ == "__main__":
    main()
