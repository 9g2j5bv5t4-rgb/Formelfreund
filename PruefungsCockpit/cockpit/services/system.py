"""Courses, overview, history/undo, settings, backups and raw read access."""

from __future__ import annotations

import json
import re
import sqlite3
import threading
import time
from dataclasses import asdict
from datetime import date, datetime
from pathlib import Path

from .. import db
from ..config import save_settings, settings
from ..db import read, tx
from ..ops import OpError, catalog, op
from .planner import to_min


# -- courses -------------------------------------------------------------------------
@op("courses.list")
def list_courses() -> list[dict]:
    """All courses with exam date/time, colour, materials folder and exam information."""
    with read() as conn:
        return conn.execute("SELECT * FROM courses ORDER BY sort").fetchall()


@op("courses.update", write=True)
def update_course(id: str, name: str | None = None, short: str | None = None, color: str | None = None,
                  folder: str | None = None, exam_date: str | None = None, exam_start: str | None = None,
                  exam_end: str | None = None, exam_info: str | None = None,
                  cheatsheet_pages: int | None = None) -> dict:
    """Changes a course (e.g. exam date/time, colour as #RRGGBB, folder name, exam information in Markdown)."""
    if color and not re.fullmatch(r"#[0-9A-Fa-f]{6}", color):
        raise OpError("Farbe als #RRGGBB angeben.")
    if exam_date:
        date.fromisoformat(exam_date)
    vals = {k: v for k, v in dict(name=name, short=short, color=color, folder=folder, exam_date=exam_date,
                                  exam_start=exam_start, exam_end=exam_end, exam_info=exam_info,
                                  cheatsheet_pages=cheatsheet_pages).items() if v is not None}
    with tx(f"Fach {id} geändert") as t:
        if not t.get("courses", id):
            raise OpError(f"Unbekanntes Fach: {id}")
        return t.update("courses", id, vals)


# -- overview ------------------------------------------------------------------------
@op("overview.dashboard")
def dashboard(today: str | None = None) -> dict:
    """Everything the start screen shows: phase, countdowns, today's plan, open to-dos, progress per course."""
    td = date.fromisoformat(today) if today else date.today()
    with read() as conn:
        courses = conn.execute("SELECT * FROM courses ORDER BY sort").fetchall()
        meta = {r["key"]: r["value"] for r in conn.execute("SELECT * FROM app_meta").fetchall()}
        blocks = conn.execute("SELECT * FROM time_blocks").fetchall()
        today_blocks = conn.execute(
            "SELECT b.*, f.name AS file_name FROM time_blocks b LEFT JOIN files f ON f.id=b.file_id "
            "WHERE b.date=? ORDER BY b.start", (td.isoformat(),)).fetchall()
        day = conn.execute("SELECT * FROM days WHERE date=?", (td.isoformat(),)).fetchone()
        todos = conn.execute("SELECT * FROM todos WHERE done=0 ORDER BY priority, created_at").fetchall()
        files = conn.execute("SELECT course_id, kind, COUNT(*) AS n FROM files WHERE missing=0 AND hidden=0 "
                             "GROUP BY course_id, kind").fetchall()
        scheduled = {r["todo_id"] for r in conn.execute("SELECT todo_id FROM time_blocks WHERE todo_id IS NOT NULL")}

    study_start = date.fromisoformat(meta.get("study_start", "2026-12-19"))
    last_exam = max(date.fromisoformat(c["exam_date"]) for c in courses)
    total_days = (last_exam - study_start).days + 1
    if td < study_start:
        phase = {"name": "Vorlesungszeit", "detail": f"Lernphase beginnt in {(study_start - td).days} Tagen",
                 "day": 0, "of": total_days}
    elif td <= last_exam:
        n = (td - study_start).days + 1
        phase = {"name": "Lernphase", "detail": f"Tag {n} von {total_days}", "day": n, "of": total_days}
    else:
        phase = {"name": "Geschafft", "detail": "Alle Prüfungen vorbei", "day": total_days, "of": total_days}

    out_courses = []
    for c in courses:
        exam_dt = datetime.fromisoformat(f"{c['exam_date']}T{c['exam_start'] or '09:00'}")
        cb = [b for b in blocks if b["course_id"] == c["id"] and b["activity"] != "buffer"]
        planned = sum(to_min(b["end"]) - to_min(b["start"]) for b in cb)
        done = sum(to_min(b["end"]) - to_min(b["start"]) for b in cb if b["done"])
        upto = [b for b in cb if b["date"] <= td.isoformat()]
        due = sum(to_min(b["end"]) - to_min(b["start"]) for b in upto)
        due_done = sum(to_min(b["end"]) - to_min(b["start"]) for b in upto if b["done"])
        out_courses.append({
            **c,
            "exam_datetime": exam_dt.isoformat(),
            "days_left": (date.fromisoformat(c["exam_date"]) - td).days,
            "minutes_planned": planned,
            "minutes_done": done,
            "minutes_due": due,
            "minutes_due_done": due_done,
            "todos_open": sum(1 for t in todos if t["course_id"] == c["id"]),
            "files": {r["kind"]: r["n"] for r in files if r["course_id"] == c["id"]},
        })
    upcoming = [c for c in out_courses if c["days_left"] >= 0]
    for t in todos:
        t["scheduled"] = t["id"] in scheduled
    return {
        "today": td.isoformat(),
        "display_name": settings.display_name,
        "phase": phase,
        "timeline": {"start": study_start.isoformat(), "end": last_exam.isoformat(),
                     "lectures_end": meta.get("lectures_end")},
        "day": day,
        "today_blocks": today_blocks,
        "courses": out_courses,
        "next_exam": min(upcoming, key=lambda c: c["days_left"]) if upcoming else None,
        "todos": todos[:12],
        "todos_open": len(todos),
    }


# -- history / undo ---------------------------------------------------------------------
@op("system.history")
def history(limit: int = 50) -> list[dict]:
    """Recent changes grouped by operation (newest first), with who made them."""
    with read() as conn:
        rows = conn.execute(
            "SELECT batch, MIN(ts) AS ts, actor, summary, COUNT(*) AS changes, MIN(undone) AS undone "
            "FROM changes GROUP BY batch ORDER BY MAX(id) DESC LIMIT ?", (limit,)).fetchall()
    for r in rows:
        r["undone"] = bool(r["undone"])
    return rows


@op("system.undo", write=True)
def undo(batch: str | None = None) -> dict:
    """Undoes the most recent operation, or a specific one by its batch id from system.history."""
    return db.undo_batch(batch)


@op("system.version")
def version() -> dict:
    """A token that changes whenever any data changes. The UI polls it to refresh live."""
    return {"version": db.data_version()}


@op("system.operations")
def operations() -> list[dict]:
    """Lists every available operation with parameters and description."""
    return catalog()


@op("system.query")
def query(sql: str, params: list | None = None, limit: int = 500) -> dict:
    """Runs a read-only SQL query (SELECT/WITH) against the database, for questions the other operations
    don't answer. Tables: courses, days, time_blocks, todos, files, file_links, page_text (FTS5), changes, app_meta."""
    if not re.match(r"^\s*(select|with)\b", sql, re.I):
        raise OpError("Nur lesende Abfragen (SELECT/WITH). Änderungen bitte über die Operationen.")
    conn = sqlite3.connect(f"file:{settings.db_path}?mode=ro", uri=True)
    conn.row_factory = db._dict_factory
    try:
        rows = conn.execute(sql, params or []).fetchmany(limit)
    except sqlite3.Error as e:
        raise OpError(f"SQL-Fehler: {e}") from e
    finally:
        conn.close()
    return {"rows": rows, "count": len(rows)}


# -- settings ------------------------------------------------------------------------
@op("system.settings")
def get_settings() -> dict:
    """Current settings: materials folder, backup folder, data folder, port."""
    from ..cli import _lan_address

    s = asdict(settings)
    s["lan_url"] = f"http://{_lan_address()}:{settings.port}/"
    s["project_dir"] = str(Path(__file__).resolve().parents[2])
    s["op_count"] = len(catalog())
    with read() as conn:
        r = conn.execute("SELECT value FROM app_meta WHERE key='last_backup'").fetchone()
    s["last_backup"] = r["value"] if r else None
    s["data_dir"] = str(settings.db_path.parent)
    s["db_path"] = str(settings.db_path)
    s["app_files_dir"] = str(settings.app_files_dir)
    return s


@op("system.update_settings", write=True)
def update_settings(materials_root: str | None = None, backup_dir: str | None = None,
                    backup_keep: int | None = None, port: int | None = None, display_name: str | None = None,
                    regenerate_token: bool = False) -> dict:
    """Changes settings. A new materials folder triggers a full re-index. Port changes need a restart."""
    import secrets

    changed_root = materials_root and materials_root != settings.materials_root
    for k, v in dict(materials_root=materials_root, backup_dir=backup_dir, backup_keep=backup_keep, port=port,
                     display_name=display_name).items():
        if v is not None:
            setattr(settings, k, v)
    if regenerate_token:
        settings.access_token = secrets.token_urlsafe(12)
    save_settings(settings)
    if changed_root:
        from .library import reindex

        reindex(full=True)
    return get_settings()


# -- backups ------------------------------------------------------------------------
def _export_json() -> dict:
    with read() as conn:
        return {t: conn.execute(f"SELECT * FROM {t}").fetchall()
                for t in ("courses", "days", "time_blocks", "todos", "file_links", "app_meta")} | {
            "files_metadata": conn.execute(
                "SELECT id, origin, rel_path, course_id, kind, week, sheet, year, semester, title, tags, overrides, hidden "
                "FROM files").fetchall()}


@op("system.backup", write=True)
def backup_now() -> dict:
    """Writes a consistent copy of the database plus a JSON export into the backup folder (e.g. iCloud)."""
    target = Path(settings.backup_dir).expanduser()
    target.mkdir(parents=True, exist_ok=True)
    stamp = date.today().isoformat()
    dst = target / f"cockpit-{stamp}.sqlite"
    src = db.connect()
    tmp = target / f".cockpit-{stamp}.sqlite.tmp"
    out = sqlite3.connect(tmp)
    with out:
        src.backup(out)
    out.close()
    src.close()
    tmp.replace(dst)
    (target / f"cockpit-{stamp}.json").write_text(json.dumps(_export_json(), ensure_ascii=False, indent=1), "utf-8")
    # prune
    olds = sorted(target.glob("cockpit-*.sqlite"))
    for p in olds[: max(0, len(olds) - settings.backup_keep)]:
        p.unlink(missing_ok=True)
        p.with_suffix(".json").unlink(missing_ok=True)
    with db.connect() as conn:
        conn.execute("INSERT INTO app_meta(key, value) VALUES ('last_backup', ?) "
                     "ON CONFLICT(key) DO UPDATE SET value=excluded.value", (datetime.now().isoformat(timespec="seconds"),))
    return {"path": str(dst)}


def start_backup_loop() -> None:
    """Backs up once a day while the server runs."""

    def loop():
        while True:
            try:
                with read() as conn:
                    r = conn.execute("SELECT value FROM app_meta WHERE key='last_backup'").fetchone()
                if not r or r["value"][:10] != date.today().isoformat():
                    backup_now()
            except Exception:  # noqa: BLE001  never crash the server for a backup
                pass
            time.sleep(1800)

    threading.Thread(target=loop, daemon=True).start()

