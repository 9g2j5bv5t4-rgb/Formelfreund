"""Initial data: courses, exam dates and the calendar of the study phase.

Only inserts what is missing, so edits made later are never overwritten.
"""

from __future__ import annotations

import sqlite3
from datetime import date, timedelta

STUDY_START = date(2026, 12, 19)
LECTURES_END = date(2026, 12, 18)

COURSES = [
    {
        "id": "ad",
        "name": "Algorithmen und Datenstrukturen",
        "short": "A&D",
        "color": "#0A84FF",
        "folder": "Algorithmen und Datenstrukturen",
        "exam_date": "2027-02-03",
        "exam_start": "09:30",
        "exam_end": "13:30",
        "exam_info": (
            "**Teil 1 – Papier (2 h):** 5 Schnellaufgaben (S1–S5), 5 Theorieaufgaben (T1–T5).\n\n"
            "**Teil 2 – Rechner (2 h):** Moodle-Quiz (u. a. Laufzeiten) und 3 Programmieraufgaben; "
            "P1 und P2 eher einfach, P3 deutlich schwerer."
        ),
        "cheatsheet_pages": 0,
        "sort": 1,
    },
    {
        "id": "eprog",
        "name": "Einführung in die Programmierung",
        "short": "EProg",
        "color": "#FF9F0A",
        "folder": "Einführung in die Programmierung",
        "exam_date": "2027-02-06",
        "exam_start": "09:30",
        "exam_end": "12:10",
        "exam_info": "",
        "cheatsheet_pages": 0,
        "sort": 2,
    },
    {
        "id": "linalg",
        "name": "Lineare Algebra",
        "short": "LinAlg",
        "color": "#BF5AF2",
        "folder": "Lineare Algebra",
        "exam_date": "2027-02-10",
        "exam_start": "09:00",
        "exam_end": "12:00",
        "exam_info": "Erlaubt: eigener Spickzettel, 6 Seiten.",
        "cheatsheet_pages": 6,
        "sort": 3,
    },
    {
        "id": "diskmath",
        "name": "Diskrete Mathematik",
        "short": "DiskMath",
        "color": "#30D158",
        "folder": "Diskrete Mathematik",
        "exam_date": "2027-02-13",
        "exam_start": "09:00",
        "exam_end": "12:00",
        "exam_info": "Erlaubt: eigener Spickzettel, 6 Seiten.",
        "cheatsheet_pages": 6,
        "sort": 4,
    },
]

META = {
    "lectures_end": LECTURES_END.isoformat(),
    "study_start": STUDY_START.isoformat(),
    "index_version": "0",
}


def seed(conn: sqlite3.Connection) -> None:
    with conn:
        for c in COURSES:
            cols = list(c)
            conn.execute(
                f"INSERT OR IGNORE INTO courses ({', '.join(cols)}) VALUES ({', '.join('?' * len(cols))})",
                [c[k] for k in cols],
            )
        for k, v in META.items():
            conn.execute("INSERT OR IGNORE INTO app_meta(key, value) VALUES (?, ?)", (k, v))
        exam_days = {c["exam_date"] for c in COURSES}
        last = max(date.fromisoformat(d) for d in exam_days)
        d = STUDY_START
        while d <= last:
            iso = d.isoformat()
            kind = "exam" if iso in exam_days else "study"
            conn.execute("INSERT OR IGNORE INTO days(date, kind) VALUES (?, ?)", (iso, kind))
            d += timedelta(days=1)
