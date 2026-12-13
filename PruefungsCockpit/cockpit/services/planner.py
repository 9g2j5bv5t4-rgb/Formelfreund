"""Planner: days, time blocks, backlog (to-dos) and rescheduling."""

from __future__ import annotations

from datetime import date, timedelta

from ..db import read, tx
from ..ops import OpError, op

ACTIVITIES = {
    "review": "Wiederholung",
    "cheatsheet": "Spickzettel",
    "past_exam": "Altklausur nach Thema",
    "drill": "Drill",
    "mock": "Mock",
    "mistakes": "Fehlerbuch-Wiederholung",
    "buffer": "Puffer",
    "other": "Sonstiges",
}
DAY_KINDS = {"study": "Lerntag", "half": "Halber Tag", "free": "Frei", "exam": "Prüfung"}


# -- time helpers --------------------------------------------------------------
def to_min(hhmm: str) -> int:
    try:
        h, m = hhmm.strip().split(":")
        v = int(h) * 60 + int(m)
    except Exception as e:  # noqa: BLE001
        raise OpError(f"Ungültige Uhrzeit: {hhmm!r} (erwartet HH:MM)") from e
    if not 0 <= v <= 24 * 60:
        raise OpError(f"Ungültige Uhrzeit: {hhmm!r}")
    return v


def to_hhmm(m: int) -> str:
    return f"{m // 60:02d}:{m % 60:02d}"


def _check_date(d: str) -> str:
    try:
        return date.fromisoformat(d).isoformat()
    except Exception as e:  # noqa: BLE001
        raise OpError(f"Ungültiges Datum: {d!r} (erwartet JJJJ-MM-TT)") from e


def _check_course(conn, course_id: str | None) -> None:
    if course_id and not conn.execute("SELECT 1 FROM courses WHERE id=?", (course_id,)).fetchone():
        raise OpError(f"Unbekanntes Fach: {course_id}")


def _check_activity(a: str) -> None:
    if a not in ACTIVITIES:
        raise OpError(f"Unbekannter Aktivitätstyp {a!r}. Erlaubt: {', '.join(ACTIVITIES)}")


def _ensure_day(t, d: str) -> dict:
    row = t.get("days", d)
    if row is None:
        t.insert("days", {"date": d})
        row = t.get("days", d)
    return row


def find_gap(day: dict, blocks: list[dict], duration: int, not_before: int | None = None) -> int | None:
    """First start minute inside the day window where ``duration`` fits."""
    lo, hi = to_min(day["start"]), to_min(day["end"])
    cur = max(lo, not_before or lo)
    for b in sorted(blocks, key=lambda b: to_min(b["start"])):
        bs, be = to_min(b["start"]), to_min(b["end"])
        if be <= cur:
            continue
        if bs - cur >= duration:
            return cur
        cur = max(cur, be)
    return cur if hi - cur >= duration else None


# -- reading -------------------------------------------------------------------
@op("planner.meta")
def meta() -> dict:
    """Lists activity types and day kinds with their German labels."""
    return {"activities": ACTIVITIES, "day_kinds": DAY_KINDS}


@op("planner.calendar")
def calendar(start: str | None = None, end: str | None = None) -> list[dict]:
    """All days in a range (default: the whole study phase) with planned and done minutes per course."""
    with read() as conn:
        q = "SELECT * FROM days"
        args: list = []
        if start and end:
            q += " WHERE date BETWEEN ? AND ?"
            args = [start, end]
        days = conn.execute(q + " ORDER BY date", args).fetchall()
        blocks = conn.execute("SELECT * FROM time_blocks ORDER BY date, start").fetchall()
    by_day: dict[str, list] = {}
    for b in blocks:
        by_day.setdefault(b["date"], []).append(b)
    for d in days:
        bl = by_day.get(d["date"], [])
        per: dict[str, dict] = {}
        for b in bl:
            if b["activity"] == "buffer":
                continue
            k = b["course_id"] or "_"
            e = per.setdefault(k, {"planned": 0, "done": 0})
            dur = to_min(b["end"]) - to_min(b["start"])
            e["planned"] += dur
            if b["done"]:
                e["done"] += dur
        d["courses"] = per
        d["block_count"] = len(bl)
        d["done_count"] = sum(1 for b in bl if b["done"])
    return days


@op("planner.day")
def get_day(date: str) -> dict:
    """One day with all its time blocks (sorted by start time)."""
    d = _check_date(date)
    with read() as conn:
        day = conn.execute("SELECT * FROM days WHERE date=?", (d,)).fetchone() or {
            "date": d, "kind": "study", "start": "08:30", "end": "18:30", "note": "", "review": "",
        }
        day["blocks"] = conn.execute(
            "SELECT b.*, f.name AS file_name FROM time_blocks b LEFT JOIN files f ON f.id=b.file_id "
            "WHERE b.date=? ORDER BY b.start", (d,)
        ).fetchall()
    return day


@op("planner.list_blocks")
def list_blocks(start: str | None = None, end: str | None = None, course_id: str | None = None,
                activity: str | None = None, done: bool | None = None) -> list[dict]:
    """Time blocks filtered by date range, course, activity and done-state."""
    q, a = "SELECT * FROM time_blocks WHERE 1=1", []
    if start:
        q += " AND date>=?"; a.append(start)
    if end:
        q += " AND date<=?"; a.append(end)
    if course_id:
        q += " AND course_id=?"; a.append(course_id)
    if activity:
        q += " AND activity=?"; a.append(activity)
    if done is not None:
        q += " AND done=?"; a.append(1 if done else 0)
    with read() as conn:
        return conn.execute(q + " ORDER BY date, start", a).fetchall()


# -- days ------------------------------------------------------------------------
@op("planner.set_day", write=True)
def set_day(date: str, kind: str | None = None, start: str | None = None, end: str | None = None,
            note: str | None = None, review: str | None = None) -> dict:
    """Changes a day: kind (study|half|free|exam), working window start/end (HH:MM), note, evening review.

    Setting kind to 'free' does NOT move blocks; use planner.free_day for that."""
    d = _check_date(date)
    if kind is not None and kind not in DAY_KINDS:
        raise OpError(f"Unbekannte Tagesart {kind!r}. Erlaubt: {', '.join(DAY_KINDS)}")
    vals = {k: v for k, v in dict(kind=kind, start=start, end=end, note=note, review=review).items() if v is not None}
    for k in ("start", "end"):
        if k in vals:
            vals[k] = to_hhmm(to_min(vals[k]))
    with tx(f"Tag {d} geändert") as t:
        _ensure_day(t, d)
        return t.update("days", d, vals)


# -- blocks ----------------------------------------------------------------------
def _validate_block(conn, start: str, end: str, course_id, activity) -> tuple[str, str]:
    s, e = to_min(start), to_min(end)
    if e <= s:
        raise OpError("Ende muss nach dem Start liegen.")
    _check_course(conn, course_id)
    _check_activity(activity)
    return to_hhmm(s), to_hhmm(e)


@op("planner.add_block", write=True)
def add_block(date: str, start: str, end: str, course_id: str | None = None, activity: str = "review",
              title: str = "", note: str = "", todo_id: int | None = None, file_id: int | None = None,
              ref: str = "") -> dict:
    """Adds a time block to a day. Times as HH:MM. course_id: ad|eprog|linalg|diskmath."""
    d = _check_date(date)
    with tx(f"Block am {d} angelegt") as t:
        s, e = _validate_block(t.conn, start, end, course_id, activity)
        _ensure_day(t, d)
        bid = t.insert("time_blocks", dict(date=d, start=s, end=e, course_id=course_id, activity=activity,
                                           title=title, note=note, todo_id=todo_id, file_id=file_id, ref=ref))
        return t.get("time_blocks", bid)


@op("planner.update_block", write=True)
def update_block(id: int, date: str | None = None, start: str | None = None, end: str | None = None,
                 course_id: str | None = None, activity: str | None = None, title: str | None = None,
                 note: str | None = None, done: bool | None = None, file_id: int | None = None,
                 ref: str | None = None) -> dict:
    """Changes any field of a time block. Only the given fields change."""
    with tx("Block geändert") as t:
        b = t.get("time_blocks", id)
        if not b:
            raise OpError(f"Block {id} gibt es nicht.")
        new = {**b}
        for k, v in dict(date=date, start=start, end=end, course_id=course_id, activity=activity, title=title,
                         note=note, file_id=file_id, ref=ref).items():
            if v is not None:
                new[k] = v
        if done is not None:
            new["done"] = 1 if done else 0
        new["date"] = _check_date(new["date"])
        new["start"], new["end"] = _validate_block(t.conn, new["start"], new["end"], new["course_id"], new["activity"])
        _ensure_day(t, new["date"])
        res = t.update("time_blocks", id, new)
        if done is not None and b["todo_id"]:
            t.update("todos", b["todo_id"], {"done": 1 if done else 0})
        return res


@op("planner.toggle_block", write=True)
def toggle_block(id: int) -> dict:
    """Ticks a block off (or un-ticks it)."""
    with read() as conn:
        b = conn.execute("SELECT done FROM time_blocks WHERE id=?", (id,)).fetchone()
    if not b:
        raise OpError(f"Block {id} gibt es nicht.")
    return update_block(id, done=not b["done"])


@op("planner.delete_block", write=True)
def delete_block(id: int) -> dict:
    """Deletes a time block. A linked to-do goes back to the backlog."""
    with tx("Block gelöscht") as t:
        b = t.delete("time_blocks", id)
        if not b:
            raise OpError(f"Block {id} gibt es nicht.")
        return b


@op("planner.move_block", write=True)
def move_block(id: int, date: str, start: str | None = None) -> dict:
    """Moves a block to another day, keeping its duration. Without start the first free gap is used."""
    d = _check_date(date)
    with tx(f"Block nach {d} verschoben") as t:
        b = t.get("time_blocks", id)
        if not b:
            raise OpError(f"Block {id} gibt es nicht.")
        dur = to_min(b["end"]) - to_min(b["start"])
        day = _ensure_day(t, d)
        if start is None:
            others = t.conn.execute("SELECT * FROM time_blocks WHERE date=? AND id!=?", (d, id)).fetchall()
            s = find_gap(day, others, dur)
            if s is None:
                raise OpError(f"Am {d} ist kein freier Platz für {dur} Minuten.")
        else:
            s = to_min(start)
        return t.update("time_blocks", id, {"date": d, "start": to_hhmm(s), "end": to_hhmm(s + dur)})


@op("planner.swap_days", write=True)
def swap_days(date_a: str, date_b: str) -> dict:
    """Swaps all blocks (and day kind/window) of two days."""
    a, b = _check_date(date_a), _check_date(date_b)
    with tx(f"Tage {a} und {b} getauscht") as t:
        da, db = _ensure_day(t, a), _ensure_day(t, b)
        ba = t.conn.execute("SELECT id FROM time_blocks WHERE date=?", (a,)).fetchall()
        bb = t.conn.execute("SELECT id FROM time_blocks WHERE date=?", (b,)).fetchall()
        for r in ba:
            t.update("time_blocks", r["id"], {"date": b})
        for r in bb:
            t.update("time_blocks", r["id"], {"date": a})
        keys = ("kind", "start", "end")
        t.update("days", a, {k: db[k] for k in keys})
        t.update("days", b, {k: da[k] for k in keys})
        return {"moved": len(ba) + len(bb)}


@op("planner.clear_day", write=True)
def clear_day(date: str, to_backlog: bool = True) -> dict:
    """Removes all blocks of a day. With to_backlog, open blocks become backlog to-dos."""
    d = _check_date(date)
    with tx(f"Tag {d} geleert") as t:
        blocks = t.conn.execute("SELECT * FROM time_blocks WHERE date=?", (d,)).fetchall()
        n = 0
        for b in blocks:
            if to_backlog and not b["done"] and b["activity"] != "buffer":
                _block_to_backlog(t, b)
            t.delete("time_blocks", b["id"])
            n += 1
        return {"removed": n}


# -- backlog ---------------------------------------------------------------------
@op("planner.list_todos")
def list_todos(course_id: str | None = None, include_done: bool = False, unscheduled_only: bool = False) -> list[dict]:
    """Backlog to-dos. Each has 'scheduled' (list of dates it is planned on)."""
    q, a = "SELECT * FROM todos WHERE 1=1", []
    if course_id:
        q += " AND course_id=?"; a.append(course_id)
    if not include_done:
        q += " AND done=0"
    with read() as conn:
        todos = conn.execute(q + " ORDER BY priority, created_at", a).fetchall()
        sched = conn.execute("SELECT todo_id, date FROM time_blocks WHERE todo_id IS NOT NULL ORDER BY date").fetchall()
    m: dict[int, list] = {}
    for s in sched:
        m.setdefault(s["todo_id"], []).append(s["date"])
    for t_ in todos:
        t_["scheduled"] = m.get(t_["id"], [])
    if unscheduled_only:
        todos = [t_ for t_ in todos if not t_["scheduled"]]
    return todos


@op("planner.add_todo", write=True)
def add_todo(title: str, course_id: str | None = None, activity: str = "review", est_min: int = 60,
             note: str = "", priority: int = 2, file_id: int | None = None) -> dict:
    """Adds a backlog item (something still to do, not yet on a day)."""
    with tx("To-do angelegt") as t:
        _check_course(t.conn, course_id)
        _check_activity(activity)
        tid = t.insert("todos", dict(title=title, course_id=course_id, activity=activity, est_min=int(est_min),
                                     note=note, priority=int(priority), file_id=file_id))
        return t.get("todos", tid)


@op("planner.update_todo", write=True)
def update_todo(id: int, title: str | None = None, course_id: str | None = None, activity: str | None = None,
                est_min: int | None = None, note: str | None = None, priority: int | None = None,
                done: bool | None = None) -> dict:
    """Changes a backlog item."""
    with tx("To-do geändert") as t:
        if not t.get("todos", id):
            raise OpError(f"To-do {id} gibt es nicht.")
        _check_course(t.conn, course_id)
        if activity:
            _check_activity(activity)
        vals = {k: v for k, v in dict(title=title, course_id=course_id, activity=activity, est_min=est_min,
                                      note=note, priority=priority).items() if v is not None}
        if done is not None:
            vals["done"] = 1 if done else 0
        return t.update("todos", id, vals)


@op("planner.delete_todo", write=True)
def delete_todo(id: int) -> dict:
    """Deletes a backlog item (its planned blocks stay, unlinked)."""
    with tx("To-do gelöscht") as t:
        for b in t.conn.execute("SELECT id FROM time_blocks WHERE todo_id=?", (id,)).fetchall():
            t.update("time_blocks", b["id"], {"todo_id": None})
        r = t.delete("todos", id)
        if not r:
            raise OpError(f"To-do {id} gibt es nicht.")
        return r


@op("planner.schedule_todo", write=True)
def schedule_todo(todo_id: int, date: str, start: str | None = None, minutes: int | None = None) -> dict:
    """Plans a backlog item on a day: creates a linked block (first free gap unless start is given)."""
    d = _check_date(date)
    with tx(f"To-do am {d} eingeplant") as t:
        td = t.get("todos", todo_id)
        if not td:
            raise OpError(f"To-do {todo_id} gibt es nicht.")
        day = _ensure_day(t, d)
        dur = int(minutes or td["est_min"])
        if start is None:
            blocks = t.conn.execute("SELECT * FROM time_blocks WHERE date=?", (d,)).fetchall()
            s = find_gap(day, blocks, dur)
            if s is None:
                raise OpError(f"Am {d} ist kein freier Platz für {dur} Minuten.")
        else:
            s = to_min(start)
        bid = t.insert("time_blocks", dict(date=d, start=to_hhmm(s), end=to_hhmm(s + dur), course_id=td["course_id"],
                                           activity=td["activity"], title=td["title"], note=td["note"],
                                           todo_id=todo_id, file_id=td["file_id"]))
        return t.get("time_blocks", bid)


def _block_to_backlog(t, b: dict) -> None:
    if b["todo_id"]:
        return  # the to-do already exists and becomes unscheduled once the block is gone
    t.insert("todos", dict(title=b["title"] or ACTIVITIES.get(b["activity"], "Block"), course_id=b["course_id"],
                           activity=b["activity"], est_min=to_min(b["end"]) - to_min(b["start"]),
                           note=(b["note"] or "") + f"\n(ursprünglich {b['date']} {b['start']})".strip(),
                           file_id=b["file_id"], priority=1))


# -- rescheduling ------------------------------------------------------------------
@op("planner.free_day", write=True)
def free_day(date: str, apply: bool = False) -> dict:
    """Makes a day free and redistributes its open blocks.

    Each block goes, in this order, (1) into a buffer block ('buffer') on a later day, (2) into a free gap
    on a later study/half day, always before that course's exam. Blocks that fit nowhere go to the backlog.
    With apply=false (default) only a preview is returned; show it to the user and call again with apply=true."""
    d = _check_date(date)
    with read() as conn:
        courses = {c["id"]: c for c in conn.execute("SELECT * FROM courses").fetchall()}
        days = {r["date"]: r for r in conn.execute("SELECT * FROM days WHERE date>? ORDER BY date", (d,)).fetchall()}
        blocks = conn.execute("SELECT * FROM time_blocks WHERE date>? ORDER BY date, start", (d,)).fetchall()
        todo = conn.execute(
            "SELECT * FROM time_blocks WHERE date=? AND done=0 ORDER BY start", (d,)
        ).fetchall()
    last_exam = max(c["exam_date"] for c in courses.values())
    by_day: dict[str, list] = {}
    for b in blocks:
        by_day.setdefault(b["date"], []).append(dict(b))
    moves, buffer_changes = [], {}
    for b in todo:
        if b["activity"] == "buffer":
            moves.append({"block": b, "action": "drop", "reason": "Puffer entfällt"})
            continue
        dur = to_min(b["end"]) - to_min(b["start"])
        deadline = courses[b["course_id"]]["exam_date"] if b["course_id"] else last_exam
        cands = [x for x in sorted(days) if x < deadline and days[x]["kind"] in ("study", "half")]
        placed = None
        for x in cands:  # pass 1: buffers
            for buf in by_day.get(x, []):
                if buf["activity"] == "buffer" and not buf["done"] and to_min(buf["end"]) - to_min(buf["start"]) >= dur:
                    s = to_min(buf["start"])
                    placed = {"date": x, "start": to_hhmm(s), "end": to_hhmm(s + dur), "via": "buffer", "buffer_id": buf["id"]}
                    buf["start"] = to_hhmm(s + dur)
                    buffer_changes[buf["id"]] = buf
                    break
            if placed:
                break
        if not placed:
            for x in cands:  # pass 2: gaps
                s = find_gap(days[x], by_day.get(x, []), dur)
                if s is not None:
                    placed = {"date": x, "start": to_hhmm(s), "end": to_hhmm(s + dur), "via": "gap"}
                    break
        if placed:
            by_day.setdefault(placed["date"], []).append({**b, "date": placed["date"], "start": placed["start"],
                                                          "end": placed["end"]})
            moves.append({"block": b, "action": "move", **placed})
        else:
            moves.append({"block": b, "action": "backlog", "reason": "kein Platz vor der Prüfung"})

    preview = {
        "date": d,
        "moves": [
            {
                "block_id": m["block"]["id"],
                "title": m["block"]["title"] or ACTIVITIES.get(m["block"]["activity"], ""),
                "course_id": m["block"]["course_id"],
                "from": f"{d} {m['block']['start']}–{m['block']['end']}",
                "action": m["action"],
                "to": f"{m['date']} {m['start']}–{m['end']}" if m["action"] == "move" else None,
                "via": m.get("via"),
                "reason": m.get("reason"),
            }
            for m in moves
        ],
        "applied": False,
    }
    if not apply:
        return preview

    with tx(f"{d} freigegeben, Blöcke umverteilt") as t:
        _ensure_day(t, d)
        t.update("days", d, {"kind": "free"})
        for m in moves:
            b = m["block"]
            if m["action"] == "drop":
                t.delete("time_blocks", b["id"])
            elif m["action"] == "backlog":
                _block_to_backlog(t, b)
                t.delete("time_blocks", b["id"])
            else:
                t.update("time_blocks", b["id"], {"date": m["date"], "start": m["start"], "end": m["end"]})
        for buf in buffer_changes.values():
            if to_min(buf["end"]) - to_min(buf["start"]) <= 0:
                t.delete("time_blocks", buf["id"])
            else:
                t.update("time_blocks", buf["id"], {"start": buf["start"]})
    preview["applied"] = True
    return preview


# -- statistics ------------------------------------------------------------------
@op("planner.stats")
def stats(start: str, end: str) -> dict:
    """Planned vs. done minutes in a date range, per course and per activity type."""
    blocks = list_blocks(start=start, end=end)
    per_course: dict[str, dict] = {}
    per_act: dict[str, dict] = {}
    total = {"planned": 0, "done": 0}
    for b in blocks:
        if b["activity"] == "buffer":
            continue
        dur = to_min(b["end"]) - to_min(b["start"])
        for bucket, key in ((per_course, b["course_id"] or "_"), (per_act, b["activity"])):
            e = bucket.setdefault(key, {"planned": 0, "done": 0})
            e["planned"] += dur
            if b["done"]:
                e["done"] += dur
        total["planned"] += dur
        if b["done"]:
            total["done"] += dur
    return {"start": start, "end": end, "total": total, "courses": per_course, "activities": per_act}


@op("planner.week")
def week(date: str) -> dict:
    """Statistics for the Monday–Sunday week containing the date."""
    d = date_cls.fromisoformat(_check_date(date))
    mon = d - timedelta(days=d.weekday())
    return stats((mon).isoformat(), (mon + timedelta(days=6)).isoformat())


date_cls = date
