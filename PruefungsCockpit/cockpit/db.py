"""SQLite access with a change log.

Every write goes through :class:`Tx`, which records the row before and after
the change. That gives a complete history ("who changed what") and lets any
operation be undone as a whole, no matter whether it came from the UI, the
CLI or Claude.
"""

from __future__ import annotations

import contextvars
import json
import sqlite3
import uuid
from contextlib import contextmanager
from pathlib import Path
from typing import Any, Iterator

from .config import settings

SCHEMA = (Path(__file__).parent / "schema.sql").read_text("utf-8")

# Who is acting: "app" (browser UI), "claude" (MCP), "cli", "system".
ACTOR: contextvars.ContextVar[str] = contextvars.ContextVar("actor", default="app")

PK_COLS: dict[str, list[str]] = {
    "days": ["date"],
    "courses": ["id"],
    "app_meta": ["key"],
    "file_links": ["src_id", "dst_id", "kind"],
}


def pk_cols(tbl: str) -> list[str]:
    return PK_COLS.get(tbl, ["id"])


def _dict_factory(cur: sqlite3.Cursor, row: tuple) -> dict:
    return {d[0]: v for d, v in zip(cur.description, row)}


def connect(path: Path | None = None) -> sqlite3.Connection:
    path = path or settings.db_path
    path.parent.mkdir(parents=True, exist_ok=True)
    conn = sqlite3.connect(path, timeout=15, check_same_thread=False)
    conn.row_factory = _dict_factory
    conn.execute("PRAGMA journal_mode=WAL")
    conn.execute("PRAGMA foreign_keys=ON")
    conn.execute("PRAGMA busy_timeout=15000")
    return conn


_initialised = False


def init_db() -> None:
    global _initialised
    conn = connect()
    with conn:
        conn.executescript(SCHEMA)
    from .seed import seed

    seed(conn)
    conn.close()
    _initialised = True


@contextmanager
def read() -> Iterator[sqlite3.Connection]:
    if not _initialised:
        init_db()
    conn = connect()
    try:
        yield conn
    finally:
        conn.close()


class Tx:
    """A logged write transaction. Use via :func:`tx`."""

    def __init__(self, conn: sqlite3.Connection, summary: str, actor: str):
        self.conn = conn
        self.batch = uuid.uuid4().hex[:12]
        self.summary = summary
        self.actor = actor
        self.count = 0

    # -- helpers ---------------------------------------------------------
    def _where(self, tbl: str, pk: Any) -> tuple[str, list]:
        cols = pk_cols(tbl)
        vals = list(pk) if isinstance(pk, (list, tuple)) else [pk]
        return " AND ".join(f"{c}=?" for c in cols), vals

    def get(self, tbl: str, pk: Any) -> dict | None:
        where, vals = self._where(tbl, pk)
        return self.conn.execute(f"SELECT * FROM {tbl} WHERE {where}", vals).fetchone()

    def _log(self, tbl: str, row: dict, before: dict | None, after: dict | None) -> None:
        pk = [row[c] for c in pk_cols(tbl)]
        self.conn.execute(
            "INSERT INTO changes(batch, actor, summary, tbl, pk, before, after) VALUES (?,?,?,?,?,?,?)",
            (
                self.batch,
                self.actor,
                self.summary,
                tbl,
                json.dumps(pk, ensure_ascii=False),
                json.dumps(before, ensure_ascii=False) if before is not None else None,
                json.dumps(after, ensure_ascii=False) if after is not None else None,
            ),
        )
        self.count += 1

    # -- writes ----------------------------------------------------------
    def insert(self, tbl: str, values: dict) -> Any:
        cols = list(values)
        cur = self.conn.execute(
            f"INSERT INTO {tbl} ({', '.join(cols)}) VALUES ({', '.join('?' * len(cols))})",
            [values[c] for c in cols],
        )
        keys = pk_cols(tbl)
        pk = cur.lastrowid if keys == ["id"] and "id" not in values else [values[k] for k in keys]
        if isinstance(pk, list) and len(pk) == 1:
            pk = pk[0]
        after = self.get(tbl, pk)
        self._log(tbl, after, None, after)
        return pk

    def update(self, tbl: str, pk: Any, values: dict) -> dict | None:
        before = self.get(tbl, pk)
        if before is None:
            return None
        values = {k: v for k, v in values.items() if k in before and before[k] != v}
        if not values:
            return before
        where, wvals = self._where(tbl, pk)
        sets = ", ".join(f"{c}=?" for c in values)
        self.conn.execute(f"UPDATE {tbl} SET {sets} WHERE {where}", [*values.values(), *wvals])
        after = self.get(tbl, pk)
        self._log(tbl, after, before, after)
        return after

    def upsert(self, tbl: str, pk: Any, values: dict) -> dict:
        if self.get(tbl, pk) is None:
            cols = pk_cols(tbl)
            pkv = list(pk) if isinstance(pk, (list, tuple)) else [pk]
            self.insert(tbl, {**dict(zip(cols, pkv)), **values})
            return self.get(tbl, pk)
        return self.update(tbl, pk, values)

    def delete(self, tbl: str, pk: Any) -> dict | None:
        before = self.get(tbl, pk)
        if before is None:
            return None
        where, vals = self._where(tbl, pk)
        self.conn.execute(f"DELETE FROM {tbl} WHERE {where}", vals)
        self._log(tbl, before, before, None)
        return before


@contextmanager
def tx(summary: str = "", actor: str | None = None) -> Iterator[Tx]:
    if not _initialised:
        init_db()
    conn = connect()
    t = Tx(conn, summary, actor or ACTOR.get())
    try:
        conn.execute("BEGIN IMMEDIATE")
        yield t
        conn.execute("COMMIT")
    except BaseException:
        conn.execute("ROLLBACK")
        raise
    finally:
        conn.close()


def _restore(conn: sqlite3.Connection, tbl: str, pk: list, row: dict | None) -> None:
    cols = pk_cols(tbl)
    where = " AND ".join(f"{c}=?" for c in cols)
    conn.execute(f"DELETE FROM {tbl} WHERE {where}", pk)
    if row is not None:
        names = list(row)
        conn.execute(
            f"INSERT INTO {tbl} ({', '.join(names)}) VALUES ({', '.join('?' * len(names))})",
            [row[n] for n in names],
        )


def undo_batch(batch: str | None = None) -> dict:
    """Revert a whole batch (default: the most recent one that is not undone)."""
    if not _initialised:
        init_db()
    conn = connect()
    try:
        conn.execute("BEGIN IMMEDIATE")
        if batch is None:
            r = conn.execute(
                "SELECT batch FROM changes WHERE undone=0 AND actor!='system' ORDER BY id DESC LIMIT 1"
            ).fetchone()
            if not r:
                conn.execute("ROLLBACK")
                return {"undone": None, "message": "Nichts zum Rückgängigmachen."}
            batch = r["batch"]
        rows = conn.execute(
            "SELECT * FROM changes WHERE batch=? AND undone=0 ORDER BY id DESC", (batch,)
        ).fetchall()
        # Foreign keys may point "forwards" inside one batch; defer the checks.
        conn.execute("PRAGMA defer_foreign_keys=ON")
        for ch in rows:
            before = json.loads(ch["before"]) if ch["before"] else None
            _restore(conn, ch["tbl"], json.loads(ch["pk"]), before)
            if ch["tbl"] == "files" and before is None:
                conn.execute("DELETE FROM page_text WHERE file_id=?", (json.loads(ch["pk"])[0],))
        conn.execute("UPDATE changes SET undone=1 WHERE batch=?", (batch,))
        conn.execute("COMMIT")
        summary = rows[0]["summary"] if rows else ""
        return {"undone": batch, "changes": len(rows), "summary": summary}
    except BaseException:
        conn.execute("ROLLBACK")
        raise
    finally:
        conn.close()


def data_version() -> str:
    """Token that changes whenever data changes (the UI polls it for live refresh)."""
    with read() as conn:
        r = conn.execute("SELECT COALESCE(MAX(id),0) AS v, COALESCE(SUM(undone),0) AS u FROM changes").fetchone()
        m = conn.execute("SELECT value FROM app_meta WHERE key='index_version'").fetchone()
        return f"{r['v']}.{r['u']}.{m['value'] if m else 0}"
