-- Prüfungs-Cockpit schema. Applied idempotently on every start.

CREATE TABLE IF NOT EXISTS courses (
    id          TEXT PRIMARY KEY,            -- short slug: ad, eprog, linalg, diskmath
    name        TEXT NOT NULL,
    short       TEXT NOT NULL,
    color       TEXT NOT NULL,               -- hex, one colour per course everywhere in the UI
    folder      TEXT,                        -- sub-folder of the materials root
    exam_date   TEXT,                        -- YYYY-MM-DD
    exam_start  TEXT,                        -- HH:MM
    exam_end    TEXT,
    exam_info   TEXT,                        -- structure / allowed aids (markdown)
    cheatsheet_pages INTEGER DEFAULT 0,
    sort        INTEGER DEFAULT 0
);

CREATE TABLE IF NOT EXISTS app_meta (
    key   TEXT PRIMARY KEY,
    value TEXT
);

CREATE TABLE IF NOT EXISTS days (
    date      TEXT PRIMARY KEY,              -- YYYY-MM-DD
    kind      TEXT NOT NULL DEFAULT 'study', -- study | half | free | exam
    start     TEXT NOT NULL DEFAULT '08:30',
    end       TEXT NOT NULL DEFAULT '18:30',
    note      TEXT DEFAULT '',
    review    TEXT DEFAULT ''                -- evening review
);

CREATE TABLE IF NOT EXISTS todos (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    course_id   TEXT REFERENCES courses(id),
    title       TEXT NOT NULL,
    activity    TEXT NOT NULL DEFAULT 'review',
    est_min     INTEGER NOT NULL DEFAULT 60,
    note        TEXT DEFAULT '',
    file_id     INTEGER,
    priority    INTEGER NOT NULL DEFAULT 2,  -- 1 high .. 3 low
    done        INTEGER NOT NULL DEFAULT 0,
    created_at  TEXT NOT NULL DEFAULT (datetime('now','localtime'))
);

CREATE TABLE IF NOT EXISTS time_blocks (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    date        TEXT NOT NULL,
    start       TEXT NOT NULL,               -- HH:MM
    end         TEXT NOT NULL,
    course_id   TEXT REFERENCES courses(id),
    activity    TEXT NOT NULL DEFAULT 'review',
    title       TEXT DEFAULT '',
    note        TEXT DEFAULT '',
    done        INTEGER NOT NULL DEFAULT 0,
    todo_id     INTEGER REFERENCES todos(id) ON DELETE SET NULL,
    file_id     INTEGER,
    ref         TEXT DEFAULT ''              -- free reference, e.g. "Altklausur FS24 A3"
);
CREATE INDEX IF NOT EXISTS idx_blocks_date ON time_blocks(date);

CREATE TABLE IF NOT EXISTS files (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    origin      TEXT NOT NULL DEFAULT 'source', -- source (read-only materials) | app (added via the app)
    rel_path    TEXT NOT NULL,               -- relative to its origin root, NFC
    name        TEXT NOT NULL,
    ext         TEXT NOT NULL,
    size        INTEGER,
    mtime       REAL,
    course_id   TEXT REFERENCES courses(id),
    kind        TEXT NOT NULL DEFAULT 'other',
    week        INTEGER,
    sheet       INTEGER,
    year        INTEGER,
    semester    TEXT,                        -- HS / FS
    title       TEXT,
    tags        TEXT NOT NULL DEFAULT '[]',  -- JSON list
    pages       INTEGER,
    overrides   TEXT NOT NULL DEFAULT '{}',  -- manual metadata, survives re-indexing
    missing     INTEGER NOT NULL DEFAULT 0,  -- original no longer exists
    cloud_only  INTEGER NOT NULL DEFAULT 0,  -- iCloud placeholder, not downloaded yet
    hidden      INTEGER NOT NULL DEFAULT 0,
    indexed_at  TEXT
);
CREATE UNIQUE INDEX IF NOT EXISTS idx_files_path ON files(origin, rel_path);
CREATE INDEX IF NOT EXISTS idx_files_course ON files(course_id, kind);

CREATE VIRTUAL TABLE IF NOT EXISTS page_text USING fts5(
    text,
    file_id UNINDEXED,
    page UNINDEXED,
    tokenize = 'unicode61 remove_diacritics 2'
);

CREATE TABLE IF NOT EXISTS file_links (
    src_id  INTEGER NOT NULL REFERENCES files(id) ON DELETE CASCADE,
    dst_id  INTEGER NOT NULL REFERENCES files(id) ON DELETE CASCADE,
    kind    TEXT NOT NULL DEFAULT 'solution', -- solution | own_solution | feedback | related
    auto    INTEGER NOT NULL DEFAULT 1,
    PRIMARY KEY (src_id, dst_id, kind)
);

-- Audit log for every change. Grouped by batch so a whole operation can be undone.
CREATE TABLE IF NOT EXISTS changes (
    id        INTEGER PRIMARY KEY AUTOINCREMENT,
    batch     TEXT NOT NULL,
    ts        TEXT NOT NULL DEFAULT (datetime('now','localtime')),
    actor     TEXT NOT NULL DEFAULT 'app',   -- app | claude | cli | system
    summary   TEXT NOT NULL DEFAULT '',
    tbl       TEXT NOT NULL,
    pk        TEXT NOT NULL,
    before    TEXT,                          -- JSON row or NULL (insert)
    after     TEXT,                          -- JSON row or NULL (delete)
    undone    INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS idx_changes_batch ON changes(batch);
