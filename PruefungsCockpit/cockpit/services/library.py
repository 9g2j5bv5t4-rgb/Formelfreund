"""Library: indexes the course materials (read only), full-text search, file pairing.

The originals in the materials folder are never written, moved or renamed.
Files added through the app live in ``<data_dir>/files`` (origin = 'app').
"""

from __future__ import annotations

import base64
import json
import platform
import re
import shutil
import subprocess
import threading
import time
import unicodedata
from datetime import datetime
from pathlib import Path

from ..config import settings
from ..db import connect, read, tx
from ..ops import OpError, op

KINDS = {
    "script": "Skript",
    "slides": "Vorlesungsfolien",
    "notes": "Mitschrift",
    "exercise": "Übungsblatt",
    "own_solution": "Eigene Lösung",
    "solution": "Musterlösung",
    "feedback": "Feedback",
    "tutorial": "Übungsstunde",
    "exam": "Altklausur",
    "exam_solution": "Altklausur-Lösung",
    "cheatsheet": "Spickzettel",
    "other": "Sonstiges",
}
TASK_KINDS = {"exercise", "exam", "tutorial"}
ANSWER_KINDS = {"solution": "solution", "exam_solution": "solution", "own_solution": "own_solution",
                "feedback": "feedback"}
TEXT_EXT = {".tex", ".md", ".txt", ".java", ".py", ".c", ".cpp", ".json", ".csv"}
INDEX_EXT = {".pdf", ".png", ".jpg", ".jpeg", ".heic", ".gif", ".webp", ".ipynb", ".zip"} | TEXT_EXT
MAX_TEXT_BYTES = 3_000_000


def nfc(s: str) -> str:
    return unicodedata.normalize("NFC", s)


def _norm(s: str) -> str:
    return nfc(s).casefold().replace("ae", "ä").replace("oe", "ö").replace("ue", "ü") if s else ""


# -- classification ---------------------------------------------------------------
def _has(text: str, *words: str) -> bool:
    return any(w in text for w in words)


def classify(rel_path: str) -> dict:
    """Guesses kind, week, sheet, year and semester from a relative path."""
    parts = [nfc(p) for p in Path(rel_path).parts]
    name = Path(parts[-1]).stem
    n = _norm(name)
    folders = _norm(" / ".join(parts[:-1]))
    exam_ctx = _has(n, "altklausur", "klausur", "prüfung", "exam") or _has(folders, "altklausur", "klausur", "prüfung", "exam")

    if "feedback" in n or "korrektur" in n:
        kind = "feedback"
    elif _has(n, "eigene lösung", "eigene", "meine lösung", "my solution"):
        kind = "own_solution"
    elif _has(n, "lösung", "solution", "musterlös") or re.search(r"(^|[\s_-])sol([\s_.-]|$)", n):
        kind = "exam_solution" if exam_ctx else "solution"
    elif exam_ctx:
        kind = "exam"
    elif _has(n, "spickzettel", "cheat", "cheatsheet", "formelsammlung") or _has(folders, "spickzettel"):
        kind = "cheatsheet"
    elif _has(folders, "übungsstunde", "tutorium", "tutorial", "übungsgruppe") or _has(n, "übungsstunde", "tutorium"):
        kind = "tutorial"
    elif _has(n, "skript", "script", "lecture notes", "lecturenotes") or _has(folders, "skript"):
        kind = "script"
    elif _has(n, "mitschrift", "notizen", "notes") or _has(folders, "mitschrift"):
        kind = "notes"
    elif _has(n, "folien", "slides", "vorlesung", "lecture") or _has(folders, "folien", "vorlesung"):
        kind = "slides"
    elif _has(n, "übungsblatt", "blatt", "serie", "exercise", "sheet", "übung", "aufgabe") or _has(folders, "übungsbl", "übung"):
        kind = "exercise"
    else:
        kind = "other"

    full = folders + " / " + n
    week = sheet = year = None
    semester = None
    if m := re.search(r"(?:woche|week|kw)\s*[-_]?\s*(\d{1,2})", full):
        week = int(m.group(1))
    if m := re.search(r"(?:übungsblatt|blatt|serie|sheet|exercise|übung)\s*[-_#]?\s*(\d{1,2})(?!\d)", n):
        sheet = int(m.group(1))
    if m := re.search(r"(?<![a-z])(hs|fs)\s*[-_]?\s*(20)?(\d{2})(?!\d)", full):
        semester, year = m.group(1).upper(), 2000 + int(m.group(3))
    elif m := re.search(r"(?:herbst|winter)\w*\s*(20\d{2})", full):
        semester, year = "HS", int(m.group(1))
    elif m := re.search(r"(?:frühling|frühjahr|sommer|spring)\w*\s*(20\d{2})", full):
        semester, year = "FS", int(m.group(1))
    elif kind in ("exam", "exam_solution") and (m := re.search(r"(?<!\d)(20\d{2})(?!\d)", full)):
        year = int(m.group(1))
    return {"kind": kind, "week": week, "sheet": sheet, "year": year, "semester": semester, "title": nfc(name)}


def _course_for(rel_path: str, courses: list[dict]) -> str | None:
    top = _norm(Path(rel_path).parts[0]) if Path(rel_path).parts else ""
    for c in courses:
        if c["folder"] and _norm(c["folder"]) == top:
            return c["id"]
    aliases = {
        "ad": ("algorithmen", "a&d", "and", "a+d", "algo"),
        "eprog": ("einführung in die programmierung", "eprog", "programmierung"),
        "linalg": ("lineare algebra", "linalg", "lin alg"),
        "diskmath": ("diskrete mathematik", "diskmath", "dm", "discrete"),
    }
    for cid, al in aliases.items():
        if any(top == a or top.startswith(a + " ") or (len(a) > 4 and a in top) for a in al):
            return cid
    return None


# -- text extraction -------------------------------------------------------------------
def _extract(path: Path) -> tuple[int | None, list[str]]:
    ext = path.suffix.lower()
    if ext == ".pdf":
        import pymupdf

        with pymupdf.open(path) as doc:
            return doc.page_count, [p.get_text("text") for p in doc]
    if ext in TEXT_EXT and path.stat().st_size <= MAX_TEXT_BYTES:
        return 1, [path.read_text("utf-8", errors="replace")]
    return None, []


# -- indexer -------------------------------------------------------------------------
_index_lock = threading.Lock()


def _set_meta(conn, key: str, value: str) -> None:
    conn.execute("INSERT INTO app_meta(key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value=excluded.value",
                 (key, value))


def _status(conn, **kw) -> None:
    _set_meta(conn, "index_status", json.dumps(kw, ensure_ascii=False))
    conn.commit()


def _walk(root: Path):
    ignore = {i.casefold() for i in settings.ignore_dirs}
    for p in root.rglob("*"):
        rel = p.relative_to(root)
        if any(part.casefold() in ignore for part in rel.parts[:-1]):
            continue
        if not p.is_file():
            continue
        name = p.name
        cloud_only = False
        if name.startswith(".") and name.endswith(".icloud"):  # iCloud placeholder: ".Name.pdf.icloud"
            name, cloud_only = name[1:-len(".icloud")], True
        elif name.startswith("."):
            continue
        if Path(name).suffix.lower() not in INDEX_EXT:
            continue
        yield p, nfc(str(rel.parent / name)), cloud_only


def run_index(full: bool = False) -> dict:
    """Synchronously (re-)indexes the materials folder and the app files folder."""
    if not _index_lock.acquire(blocking=False):
        raise OpError("Die Indexierung läuft bereits.")
    try:
        return _run_index(full)
    finally:
        _index_lock.release()


def _run_index(full: bool) -> dict:
    t0 = time.time()
    conn = connect()
    with read():  # makes sure the schema exists
        pass
    courses = conn.execute("SELECT * FROM courses").fetchall()
    roots = [("source", Path(settings.materials_root).expanduser()), ("app", settings.app_files_dir)]
    settings.app_files_dir.mkdir(parents=True, exist_ok=True)
    seen: set[tuple[str, str]] = set()
    stats = {"new": 0, "updated": 0, "unchanged": 0, "missing": 0, "cloud_only": 0, "errors": []}
    if not roots[0][1].exists():
        stats["errors"].append(f"Materialordner nicht gefunden: {roots[0][1]}")
    files = [(o, r, p, rel, co) for o, r in roots if r.exists() for p, rel, co in _walk(r)]
    _status(conn, running=True, total=len(files), done=0, started=datetime.now().isoformat(timespec="seconds"))
    for i, (origin, root, path, rel, cloud_only) in enumerate(files):
        seen.add((origin, rel))
        try:
            st = path.stat()
            row = conn.execute("SELECT * FROM files WHERE origin=? AND rel_path=?", (origin, rel)).fetchone()
            if (row and not full and row["size"] == st.st_size and row["mtime"] == st.st_mtime
                    and not row["missing"] and row["cloud_only"] == cloud_only):
                stats["unchanged"] += 1
                continue
            guess = classify(rel)
            overrides = json.loads(row["overrides"]) if row else {}
            course = _course_for(rel, courses) if origin == "source" else (Path(rel).parts[0] if len(Path(rel).parts) > 1 else None)
            meta = {**guess, "course_id": course, **overrides}
            pages, texts = (None, []) if cloud_only else _extract(path)
            if cloud_only:
                stats["cloud_only"] += 1
            vals = dict(origin=origin, rel_path=rel, name=Path(rel).name, ext=Path(rel).suffix.lower().lstrip("."),
                        size=st.st_size, mtime=st.st_mtime, course_id=meta.get("course_id"), kind=meta["kind"],
                        week=meta.get("week"), sheet=meta.get("sheet"), year=meta.get("year"),
                        semester=meta.get("semester"), title=meta.get("title"), pages=pages, missing=0,
                        cloud_only=int(cloud_only), indexed_at=datetime.now().isoformat(timespec="seconds"))
            if "tags" in overrides:
                vals["tags"] = json.dumps(overrides["tags"], ensure_ascii=False)
            with conn:
                if row:
                    sets = ", ".join(f"{k}=?" for k in vals)
                    conn.execute(f"UPDATE files SET {sets} WHERE id=?", [*vals.values(), row["id"]])
                    fid = row["id"]
                    stats["updated"] += 1
                else:
                    cols = list(vals)
                    fid = conn.execute(f"INSERT INTO files ({', '.join(cols)}) VALUES ({', '.join('?' * len(cols))})",
                                       list(vals.values())).lastrowid
                    stats["new"] += 1
                conn.execute("DELETE FROM page_text WHERE file_id=?", (fid,))
                conn.executemany("INSERT INTO page_text(text, file_id, page) VALUES (?, ?, ?)",
                                 [(t, fid, n + 1) for n, t in enumerate(texts) if t.strip()])
        except Exception as e:  # noqa: BLE001  one broken file must not stop the index
            stats["errors"].append(f"{rel}: {e}")
        if i % 20 == 0:
            _status(conn, running=True, total=len(files), done=i + 1)
    # mark vanished files
    for r in conn.execute("SELECT id, origin, rel_path FROM files WHERE missing=0").fetchall():
        if (r["origin"], r["rel_path"]) not in seen and (r["origin"] != "source" or roots[0][1].exists()):
            conn.execute("UPDATE files SET missing=1 WHERE id=?", (r["id"],))
            stats["missing"] += 1
    conn.commit()
    _auto_link(conn)
    v = conn.execute("SELECT value FROM app_meta WHERE key='index_version'").fetchone()
    _set_meta(conn, "index_version", str(int(v["value"] if v else 0) + 1))
    stats["seconds"] = round(time.time() - t0, 1)
    stats["errors"] = stats["errors"][:50]
    _status(conn, running=False, total=len(files), done=len(files),
            finished=datetime.now().isoformat(timespec="seconds"), result=stats)
    conn.close()
    _maybe_download_cloud_files()
    return stats


def _stem_key(name: str) -> str:
    n = _norm(Path(name).stem)
    n = re.sub(r"musterlösung|lösungen|lösung|solutions?|eigene|feedback|korrektur|sol\b", " ", n)
    n = re.sub(r"\d{1,2}\.\d{1,2}\.\d{2,4}", " ", n)  # dates like 12.10.26
    return re.sub(r"[\W_]+", " ", n).strip()


def _auto_link(conn) -> None:
    """Pairs tasks with solutions/feedback in the same folder. Manual links are kept."""
    rows = conn.execute("SELECT id, rel_path, origin, name, kind, year, semester, sheet FROM files WHERE missing=0").fetchall()
    by_dir: dict[tuple, list] = {}
    for r in rows:
        by_dir.setdefault((r["origin"], str(Path(r["rel_path"]).parent)), []).append(r)
    with conn:
        conn.execute("DELETE FROM file_links WHERE auto=1")
        for group in by_dir.values():
            tasks = [r for r in group if r["kind"] in TASK_KINDS]
            answers = [r for r in group if r["kind"] in ANSWER_KINDS]
            for a in answers:
                cands = tasks
                if len(tasks) > 1:
                    key = _stem_key(a["name"])
                    cands = [t for t in tasks if
                             (a["year"] and t["year"] == a["year"] and (t["semester"] == a["semester"]))
                             or (a["sheet"] and t["sheet"] == a["sheet"])
                             or (key and _stem_key(t["name"]) == key)]
                for t in cands:
                    conn.execute("INSERT OR IGNORE INTO file_links(src_id, dst_id, kind, auto) VALUES (?,?,?,1)",
                                 (t["id"], a["id"], ANSWER_KINDS[a["kind"]]))


def _maybe_download_cloud_files() -> None:
    """Asks iCloud to download placeholders (macOS only). Does not modify any file."""
    if platform.system() != "Darwin" or not shutil.which("brctl"):
        return
    with read() as conn:
        rows = conn.execute("SELECT rel_path FROM files WHERE origin='source' AND cloud_only=1 AND missing=0").fetchall()
    root = Path(settings.materials_root).expanduser()
    for r in rows[:200]:
        subprocess.run(["brctl", "download", str(root / r["rel_path"])], capture_output=True, timeout=30)


@op("library.reindex", write=True)
def reindex(full: bool = False, background: bool = True) -> dict:
    """Re-scans the materials folder (only changed files unless full=true). Runs in the background by default."""
    if background:
        if _index_lock.locked():
            return {"started": False, "message": "Die Indexierung läuft bereits."}
        threading.Thread(target=lambda: _safe_index(full), daemon=True).start()
        return {"started": True}
    return run_index(full)


def _safe_index(full: bool) -> None:
    try:
        run_index(full)
    except Exception:  # noqa: BLE001
        pass


@op("library.status")
def index_status() -> dict:
    """Index progress and counts per course and kind."""
    with read() as conn:
        r = conn.execute("SELECT value FROM app_meta WHERE key='index_status'").fetchone()
        counts = conn.execute(
            "SELECT course_id, kind, COUNT(*) AS n FROM files WHERE missing=0 AND hidden=0 GROUP BY course_id, kind"
        ).fetchall()
    return {"status": json.loads(r["value"]) if r else None, "counts": counts,
            "materials_root": settings.materials_root,
            "materials_root_exists": Path(settings.materials_root).expanduser().exists()}


# -- reading -------------------------------------------------------------------------
def _file_row(r: dict) -> dict:
    r["tags"] = json.loads(r.get("tags") or "[]")
    r["overrides"] = json.loads(r.get("overrides") or "{}")
    r["kind_label"] = KINDS.get(r["kind"], r["kind"])
    return r


@op("library.kinds")
def kinds() -> dict:
    """File kinds with German labels."""
    return KINDS


@op("library.list_files")
def list_files(course_id: str | None = None, kind: str | None = None, week: int | None = None,
               name_contains: str | None = None, include_hidden: bool = False, include_missing: bool = False,
               limit: int = 2000) -> list[dict]:
    """Indexed files with metadata, filterable by course, kind (see library.kinds), week and name."""
    q, a = "SELECT f.*, (SELECT COUNT(*) FROM file_links l WHERE l.src_id=f.id) AS answer_count FROM files f WHERE 1=1", []
    if course_id:
        q += " AND f.course_id=?"; a.append(course_id)
    if kind:
        q += " AND f.kind=?"; a.append(kind)
    if week is not None:
        q += " AND f.week=?"; a.append(week)
    if name_contains:
        q += " AND f.name LIKE ?"; a.append(f"%{name_contains}%")
    if not include_hidden:
        q += " AND f.hidden=0"
    if not include_missing:
        q += " AND f.missing=0"
    q += " ORDER BY f.course_id, f.week IS NULL, f.week, f.sheet, f.year DESC, f.name LIMIT ?"
    a.append(limit)
    with read() as conn:
        return [_file_row(r) for r in conn.execute(q, a).fetchall()]


@op("library.get_file")
def get_file(id: int) -> dict:
    """One file with its linked solutions/feedback ('answers') and the tasks it answers ('answers_to')."""
    with read() as conn:
        f = conn.execute("SELECT * FROM files WHERE id=?", (id,)).fetchone()
        if not f:
            raise OpError(f"Datei {id} gibt es nicht.")
        f = _file_row(f)
        f["answers"] = [
            {**_file_row(r), "link_kind": r["link_kind"], "link_auto": r["auto"]}
            for r in conn.execute("SELECT f.*, l.kind AS link_kind, l.auto FROM file_links l JOIN files f ON f.id=l.dst_id "
                                  "WHERE l.src_id=? ORDER BY l.kind, f.name", (id,)).fetchall()
        ]
        f["answers_to"] = [
            {**_file_row(r), "link_kind": r["link_kind"]}
            for r in conn.execute("SELECT f.*, l.kind AS link_kind FROM file_links l JOIN files f ON f.id=l.src_id "
                                  "WHERE l.dst_id=?", (id,)).fetchall()
        ]
        f["path"] = str(file_path(f))
    return f


@op("library.get_text")
def get_text(id: int, page_from: int = 1, page_to: int | None = None) -> dict:
    """Extracted plain text of a file, page by page (for reading material without opening the PDF)."""
    with read() as conn:
        rows = conn.execute("SELECT page, text FROM page_text WHERE file_id=? AND page>=? AND page<=? ORDER BY page",
                            (id, page_from, page_to or 100000)).fetchall()
    return {"file_id": id, "pages": rows}


def _fts_query(q: str) -> str:
    tokens = re.findall(r"[\w$\\^&+-]+", nfc(q), flags=re.UNICODE)
    tokens = [t.replace('"', "") for t in tokens if t.strip("-")]
    return " ".join(f'"{t}"*' for t in tokens)


@op("library.search")
def search(query: str, course_id: str | None = None, kind: str | None = None, limit: int = 40) -> list[dict]:
    """Full-text search over all extracted PDF/text pages. Returns file, page and a highlighted snippet."""
    fq = _fts_query(query)
    if not fq:
        return []
    q = ("SELECT p.file_id, p.page, snippet(page_text, 0, '[[', ']]', ' … ', 14) AS snippet, bm25(page_text) AS score, "
         "f.name, f.kind, f.course_id, f.week, f.year, f.semester, f.rel_path "
         "FROM page_text p JOIN files f ON f.id=p.file_id WHERE page_text MATCH ? AND f.hidden=0 AND f.missing=0")
    a: list = [fq]
    if course_id:
        q += " AND f.course_id=?"; a.append(course_id)
    if kind:
        q += " AND f.kind=?"; a.append(kind)
    q += " ORDER BY score LIMIT ?"
    a.append(limit)
    with read() as conn:
        rows = conn.execute(q, a).fetchall()
    for r in rows:
        r["kind_label"] = KINDS.get(r["kind"], r["kind"])
    return rows


def file_path(f: dict) -> Path:
    root = Path(settings.materials_root).expanduser() if f["origin"] == "source" else settings.app_files_dir
    p = (root / f["rel_path"]).resolve()
    if not str(p).startswith(str(root.resolve())):
        raise OpError("Ungültiger Pfad.")
    if not p.exists():  # macOS stores names as NFD
        alt = root / unicodedata.normalize("NFD", f["rel_path"])
        if alt.exists():
            return alt
    return p


# -- writing (metadata only for originals) ------------------------------------------------------
@op("library.update_file", write=True)
def update_file(id: int, kind: str | None = None, course_id: str | None = None, week: int | None = None,
                sheet: int | None = None, year: int | None = None, semester: str | None = None,
                title: str | None = None, tags: list[str] | None = None, hidden: bool | None = None) -> dict:
    """Corrects a file's metadata. Manual values are remembered and survive re-indexing. Never touches the file itself."""
    if kind is not None and kind not in KINDS:
        raise OpError(f"Unbekannte Dateiart {kind!r}. Erlaubt: {', '.join(KINDS)}")
    with tx("Datei-Metadaten geändert") as t:
        f = t.get("files", id)
        if not f:
            raise OpError(f"Datei {id} gibt es nicht.")
        ov = json.loads(f["overrides"] or "{}")
        vals: dict = {}
        for k, v in dict(kind=kind, course_id=course_id, week=week, sheet=sheet, year=year, semester=semester,
                         title=title).items():
            if v is not None:
                ov[k] = v
                vals[k] = v
        if tags is not None:
            ov["tags"] = tags
            vals["tags"] = json.dumps(tags, ensure_ascii=False)
        if hidden is not None:
            vals["hidden"] = 1 if hidden else 0
        vals["overrides"] = json.dumps(ov, ensure_ascii=False)
        t.update("files", id, vals)
    # relinking depends on kind
    conn = connect()
    _auto_link(conn)
    conn.close()
    return get_file(id)


@op("library.link_files", write=True)
def link_files(task_id: int, answer_id: int, kind: str = "solution") -> dict:
    """Links a task file to a solution (kind: solution | own_solution | feedback | related)."""
    with tx("Dateien verknüpft") as t:
        if not t.get("files", task_id) or not t.get("files", answer_id):
            raise OpError("Datei nicht gefunden.")
        t.delete("file_links", [task_id, answer_id, kind])
        t.insert("file_links", {"src_id": task_id, "dst_id": answer_id, "kind": kind, "auto": 0})
    return get_file(task_id)


@op("library.unlink_files", write=True)
def unlink_files(task_id: int, answer_id: int, kind: str = "solution") -> dict:
    """Removes a link between two files."""
    with tx("Verknüpfung entfernt") as t:
        t.delete("file_links", [task_id, answer_id, kind])
    return get_file(task_id)


_SAFE_NAME = re.compile(r"[^\w\s.\-äöüÄÖÜß()&+,]")


@op("library.add_file", write=True)
def add_file(name: str, course_id: str | None = None, kind: str | None = None, content_text: str | None = None,
             content_base64: str | None = None, source_path: str | None = None, folder: str = "") -> dict:
    """Adds a new file to the app's own file area (not the original materials).

    Give exactly one of content_text (e.g. LaTeX/Markdown), content_base64 (binary, e.g. PDF) or
    source_path (a local file that is copied). The file is indexed immediately."""
    if sum(x is not None for x in (content_text, content_base64, source_path)) != 1:
        raise OpError("Genau eine Quelle angeben: content_text, content_base64 oder source_path.")
    name = _SAFE_NAME.sub("_", nfc(name)).strip()
    if not name or name.startswith("."):
        raise OpError("Ungültiger Dateiname.")
    sub = Path(course_id or "allgemein") / _SAFE_NAME.sub("_", folder).strip("/. ")
    target_dir = (settings.app_files_dir / sub).resolve()
    if not str(target_dir).startswith(str(settings.app_files_dir.resolve())):
        raise OpError("Ungültiger Ordner.")
    target_dir.mkdir(parents=True, exist_ok=True)
    target = target_dir / name
    stem, ext, n = target.stem, target.suffix, 2
    while target.exists():
        target = target_dir / f"{stem} ({n}){ext}"
        n += 1
    if content_text is not None:
        target.write_text(content_text, "utf-8")
    elif content_base64 is not None:
        target.write_bytes(base64.b64decode(content_base64))
    else:
        src = Path(source_path).expanduser()
        if not src.is_file():
            raise OpError(f"Datei nicht gefunden: {src}")
        shutil.copy2(src, target)
    run_index()
    rel = nfc(str(target.relative_to(settings.app_files_dir)))
    with read() as conn:
        f = conn.execute("SELECT id FROM files WHERE origin='app' AND rel_path=?", (rel,)).fetchone()
    if not f:
        raise OpError("Datei gespeichert, aber nicht indexiert (Dateityp wird nicht unterstützt).")
    if kind or course_id:
        update_file(f["id"], kind=kind, course_id=course_id)
    return get_file(f["id"])


@op("library.delete_file", write=True)
def delete_file(id: int) -> dict:
    """Deletes a file that was added through the app. Original materials cannot be deleted; hide them instead
    (library.update_file hidden=true)."""
    with read() as conn:
        f = conn.execute("SELECT * FROM files WHERE id=?", (id,)).fetchone()
    if not f:
        raise OpError(f"Datei {id} gibt es nicht.")
    if f["origin"] != "app":
        raise OpError("Originale aus dem Materialordner werden nie gelöscht. Stattdessen ausblenden (hidden=true).")
    p = file_path(f)
    trash = settings.app_files_dir.parent / "trash"
    trash.mkdir(parents=True, exist_ok=True)
    if p.exists():
        shutil.move(str(p), str(trash / f"{int(time.time())}-{p.name}"))  # recoverable
    with tx("Datei gelöscht") as t:
        t.conn.execute("DELETE FROM page_text WHERE file_id=?", (id,))
        for l in t.conn.execute("SELECT * FROM file_links WHERE src_id=? OR dst_id=?", (id, id)).fetchall():
            t.delete("file_links", [l["src_id"], l["dst_id"], l["kind"]])
        t.delete("files", id)
    return {"deleted": id, "name": f["name"], "moved_to_trash": True}
