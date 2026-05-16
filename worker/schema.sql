-- D1 schema: notes table (SPEC-001 §3.1)
CREATE TABLE IF NOT EXISTS notes (
  id          TEXT PRIMARY KEY,
  title       TEXT NOT NULL DEFAULT '',
  canonical_markdown TEXT NOT NULL DEFAULT '',
  updatedAt   TEXT NOT NULL,
  createdAt   TEXT NOT NULL,
  deleted     INTEGER NOT NULL DEFAULT 0
);

CREATE INDEX IF NOT EXISTS notes_deleted_updatedAt ON notes (deleted, updatedAt);
CREATE INDEX IF NOT EXISTS notes_updatedAt ON notes (updatedAt);
