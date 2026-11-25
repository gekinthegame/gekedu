-- Family track, slice F2: the lesson library and each child's approvals (docs/FAMILY_TRACK_F2.md).
--
-- Until now a lesson belonged to the family that imported it, and a family's approval reached all of
-- its children. From here on:
--   * lesson files are drafts of the LIBRARY, which belongs to no family; the operator releases an
--     exact version, and may later withdraw it;
--   * a family's pack_version row means "this family has taken this exact version". It is either an
--     OWN COPY (the text, no pointer: what a family approved before the library) or a POINTER (no
--     text; library_sha256 names the library row). A family row is never a draft;
--   * what a child may work on is decided per child, in child_lesson, which can be stopped and
--     brought back;
--   * every approval request is recorded once, and only if all of it was applied.
--
-- No learning table is changed. Earlier migration files are not edited. The local server takes a
-- verified backup before this runs (tools/lib/backup.mjs).

-- learning_session and friends point at pack_version; the table is replaced within this
-- transaction, so its foreign keys are checked when the transaction commits, not at each step.
PRAGMA defer_foreign_keys = ON;

-- ---- 1. the library: owned by no family -----------------------------------------------------------
CREATE TABLE library_pack (
  pack_id          TEXT    NOT NULL,
  version          INTEGER NOT NULL CHECK (version >= 1),
  standard         TEXT    NOT NULL,
  title            TEXT    NOT NULL,
  state            TEXT    NOT NULL CHECK (state IN ('draft', 'released', 'withdrawn')),
  content          TEXT    NOT NULL,
  sha256           TEXT    NOT NULL,
  imported_at      INTEGER NOT NULL,
  released_at      INTEGER,
  withdrawn_at     INTEGER,
  withdrawn_reason TEXT,
  change_id        TEXT,                              -- written by each state change; guards its log entry
  PRIMARY KEY (pack_id, version),
  UNIQUE (pack_id, version, sha256),
  CHECK (state = 'draft' OR released_at IS NOT NULL),
  CHECK (state <> 'withdrawn' OR (withdrawn_at IS NOT NULL AND withdrawn_reason IS NOT NULL))
);

-- The operator's own record. It never names a family.
CREATE TABLE library_event (
  id      INTEGER PRIMARY KEY AUTOINCREMENT,
  at      INTEGER NOT NULL,
  event   TEXT    NOT NULL,
  pack_id TEXT    NOT NULL,
  version INTEGER NOT NULL,
  detail  TEXT
);

-- ---- 2. the family's versions: own copies and pointers ---------------------------------------------
DROP TRIGGER pack_version_content_frozen;
DROP TRIGGER pack_version_state_forward;
DROP TRIGGER pack_version_keep_history;

-- The old rows are set aside in a plain holding table, the old table is dropped, and the new one is
-- created under the same name and filled. (Creating it under another name and renaming it would
-- leave the deferred foreign-key count of the learning tables unresolved at commit.)
CREATE TABLE pack_version_before_0007 AS
  SELECT rowid AS old_rowid, family_id, pack_id, version, standard, title, state, content, sha256, imported_at, approved_at, retired_at FROM pack_version;
DROP TABLE pack_version;

CREATE TABLE pack_version (
  family_id      TEXT    NOT NULL REFERENCES family(id),
  pack_id        TEXT    NOT NULL,
  version        INTEGER NOT NULL CHECK (version >= 1),
  standard       TEXT    NOT NULL,
  title          TEXT    NOT NULL,
  state          TEXT    NOT NULL CHECK (state IN ('approved', 'retired')),
  content        TEXT,
  sha256         TEXT    NOT NULL,
  library_sha256 TEXT,
  imported_at    INTEGER NOT NULL,
  approved_at    INTEGER NOT NULL,
  retired_at     INTEGER,
  PRIMARY KEY (family_id, pack_id, version),
  FOREIGN KEY (pack_id, version, library_sha256) REFERENCES library_pack(pack_id, version, sha256),
  -- Exactly two shapes: an own copy, or a pointer whose hash is the library's.
  CHECK ((content IS NOT NULL AND library_sha256 IS NULL)
      OR (content IS NULL AND library_sha256 IS NOT NULL AND library_sha256 = sha256))
);

-- Drafts become library drafts. A draft has no learning records, so nothing depends on it. Where
-- several families held a draft of the same pack and version, this computer's own family's is
-- kept, otherwise the earliest. Nothing else about any family enters the library.
INSERT OR IGNORE INTO library_pack (pack_id, version, standard, title, state, content, sha256, imported_at)
  SELECT pack_id, version, standard, title, 'draft', content, sha256, imported_at
  FROM pack_version_before_0007 WHERE state = 'draft'
  ORDER BY (family_id = (SELECT value FROM setting WHERE key = 'home_family')) DESC, imported_at, old_rowid;

-- Approved and retired versions stay with their family, unchanged, as own copies.
INSERT INTO pack_version (family_id, pack_id, version, standard, title, state, content, sha256, library_sha256, imported_at, approved_at, retired_at)
  SELECT family_id, pack_id, version, standard, title, state, content, sha256, NULL, imported_at, approved_at, retired_at
  FROM pack_version_before_0007 WHERE state <> 'draft' ORDER BY old_rowid;

DROP TABLE pack_version_before_0007;

-- ---- 3. each child's lessons ------------------------------------------------------------------------
CREATE TABLE child_lesson (
  family_id   TEXT    NOT NULL,
  child_id    TEXT    NOT NULL,
  pack_id     TEXT    NOT NULL,
  version     INTEGER NOT NULL,
  state       TEXT    NOT NULL CHECK (state IN ('approved', 'stopped')),
  approved_at INTEGER NOT NULL,
  changed_at  INTEGER NOT NULL,
  change_id   TEXT    NOT NULL,                       -- written by each change; guards its audit entry
  PRIMARY KEY (child_id, pack_id, version),
  FOREIGN KEY (family_id, child_id) REFERENCES child(family_id, id),
  FOREIGN KEY (family_id, pack_id, version) REFERENCES pack_version(family_id, pack_id, version)
);
CREATE INDEX child_lesson_family ON child_lesson(family_id, pack_id, version);

-- Every child that exists now keeps exactly what their own family had approved: before this
-- change, an approved lesson reached every child of the family. Joined on the family, never across.
INSERT INTO child_lesson (family_id, child_id, pack_id, version, state, approved_at, changed_at, change_id)
  SELECT c.family_id, c.id, p.pack_id, p.version, 'approved', p.approved_at, p.approved_at, 'upgrade-0007'
  FROM child c JOIN pack_version p ON p.family_id = c.family_id
  WHERE p.state = 'approved' ORDER BY c.rowid, p.pack_id, p.version;
INSERT INTO audit_event (family_id, at, event, role, device_id, detail)
  SELECT family_id, CAST(strftime('%s', 'now') AS INTEGER) * 1000, 'lesson_carried_over', NULL, NULL, pack_id || ' v' || version || ' for ' || child_id
  FROM child_lesson ORDER BY rowid;

-- ---- 4. approval requests: recorded once, and only when all of it was applied -----------------------
CREATE TABLE approval_request (
  family_id      TEXT    NOT NULL REFERENCES family(id),
  id             TEXT    NOT NULL,                    -- chosen by the browser for one press of the button
  created_at     INTEGER NOT NULL,
  pairs          INTEGER NOT NULL CHECK (pairs >= 1),
  payload_sha256 TEXT    NOT NULL,                    -- the exact children, versions and hashes asked for
  applied        INTEGER NOT NULL CHECK (applied = 1),
  PRIMARY KEY (family_id, id)
);
CREATE TABLE approval_request_pair (
  family_id  TEXT    NOT NULL,
  request_id TEXT    NOT NULL,
  child_id   TEXT    NOT NULL,
  pack_id    TEXT    NOT NULL,
  version    INTEGER NOT NULL,
  sha256     TEXT    NOT NULL,
  PRIMARY KEY (family_id, request_id, child_id, pack_id, version),
  FOREIGN KEY (family_id, child_id) REFERENCES child(family_id, id)
);

-- ---- 5. the rules that protect records ---------------------------------------------------------------
-- A family's version never changes, in any state. IS NOT (not <>) so that empty-to-text and
-- text-to-empty count as changes: an own copy cannot become a pointer, nor a pointer an own copy
-- (plan review finding F2-P1).
CREATE TRIGGER pack_version_content_frozen
BEFORE UPDATE ON pack_version
WHEN NEW.family_id IS NOT OLD.family_id OR NEW.pack_id IS NOT OLD.pack_id OR NEW.version IS NOT OLD.version
  OR NEW.content IS NOT OLD.content OR NEW.sha256 IS NOT OLD.sha256 OR NEW.library_sha256 IS NOT OLD.library_sha256
  OR NEW.title IS NOT OLD.title OR NEW.standard IS NOT OLD.standard
BEGIN SELECT RAISE(ABORT, 'a family''s pack version cannot be changed'); END;

CREATE TRIGGER pack_version_state_forward
BEFORE UPDATE OF state ON pack_version
WHEN OLD.state = 'retired' AND NEW.state IS NOT 'retired'
BEGIN SELECT RAISE(ABORT, 'a pack version only moves approved -> retired'); END;

CREATE TRIGGER pack_version_keep_history
BEFORE DELETE ON pack_version
BEGIN SELECT RAISE(ABORT, 'a family''s pack version is never deleted'); END;

-- A released or withdrawn library version never changes and is never deleted.
CREATE TRIGGER library_pack_content_frozen
BEFORE UPDATE ON library_pack
WHEN NEW.pack_id IS NOT OLD.pack_id OR NEW.version IS NOT OLD.version
  OR (OLD.state <> 'draft' AND (NEW.content IS NOT OLD.content OR NEW.sha256 IS NOT OLD.sha256 OR NEW.title IS NOT OLD.title
    OR NEW.standard IS NOT OLD.standard OR NEW.released_at IS NOT OLD.released_at OR NEW.imported_at IS NOT OLD.imported_at))
BEGIN SELECT RAISE(ABORT, 'a released library version cannot be changed'); END;

CREATE TRIGGER library_pack_state_forward
BEFORE UPDATE ON library_pack
WHEN (OLD.state = 'released' AND NEW.state = 'draft') OR (OLD.state = 'draft' AND NEW.state = 'withdrawn') OR OLD.state = 'withdrawn'
BEGIN SELECT RAISE(ABORT, 'a library version only moves draft -> released -> withdrawn'); END;

CREATE TRIGGER library_pack_keep_history
BEFORE DELETE ON library_pack
WHEN OLD.state <> 'draft'
BEGIN SELECT RAISE(ABORT, 'a released or withdrawn library version is never deleted'); END;

CREATE TRIGGER library_event_no_update BEFORE UPDATE ON library_event BEGIN SELECT RAISE(ABORT, 'the library record is append-only'); END;
CREATE TRIGGER library_event_no_delete BEFORE DELETE ON library_event BEGIN SELECT RAISE(ABORT, 'the library record is append-only'); END;

-- A child's lesson keeps its owner and its version; only its state moves, and it is never deleted.
CREATE TRIGGER child_lesson_owner_fixed
BEFORE UPDATE ON child_lesson
WHEN NEW.family_id IS NOT OLD.family_id OR NEW.child_id IS NOT OLD.child_id OR NEW.pack_id IS NOT OLD.pack_id
  OR NEW.version IS NOT OLD.version OR NEW.approved_at IS NOT OLD.approved_at
BEGIN SELECT RAISE(ABORT, 'a child''s lesson cannot change owner or version'); END;

CREATE TRIGGER child_lesson_keep_history
BEFORE DELETE ON child_lesson
BEGIN SELECT RAISE(ABORT, 'a child''s lesson is never deleted'); END;

CREATE TRIGGER approval_request_no_update BEFORE UPDATE ON approval_request BEGIN SELECT RAISE(ABORT, 'approval requests are append-only'); END;
CREATE TRIGGER approval_request_no_delete BEFORE DELETE ON approval_request BEGIN SELECT RAISE(ABORT, 'approval requests are append-only'); END;
CREATE TRIGGER approval_request_pair_no_update BEFORE UPDATE ON approval_request_pair BEGIN SELECT RAISE(ABORT, 'approval requests are append-only'); END;
CREATE TRIGGER approval_request_pair_no_delete BEFORE DELETE ON approval_request_pair BEGIN SELECT RAISE(ABORT, 'approval requests are append-only'); END;
