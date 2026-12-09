-- Lesson format part L2 (docs/LESSON_FORMAT.md section 11): the library takes a lesson version in
-- the new format (a folder: lesson.json, key.json, print pages) as a draft.
--
--   * a library_lesson row is one lesson version; its files are in library_lesson_file, held as
--     base64 so every byte is kept and the folder's identity can be worked out again;
--   * it moves draft -> released -> withdrawn, as a library_pack row does, and once it has left
--     draft neither the row's content nor any of its files can change;
--   * library_lesson_event is the append-only record.
--
-- Nothing here belongs to a family and no family or learning table is changed. The earlier lesson
-- packs (library_pack) are left exactly as they are. Earlier migration files are not edited.

CREATE TABLE library_lesson (
  lesson_id        TEXT    NOT NULL,                  -- for example grade-2/math/m1-l04
  version          INTEGER NOT NULL CHECK (version >= 1),
  standard         TEXT    NOT NULL,
  title            TEXT    NOT NULL,
  state            TEXT    NOT NULL CHECK (state IN ('draft', 'released', 'withdrawn')),
  sha256           TEXT    NOT NULL,                  -- the identity of the folder's files
  checker          TEXT    NOT NULL,                  -- the checker that accepted exactly these files
  test_lesson      INTEGER NOT NULL CHECK (test_lesson IN (0, 1)),
  has_game         INTEGER NOT NULL CHECK (has_game IN (0, 1)),
  themed           INTEGER NOT NULL CHECK (themed IN (0, 1)),
  sheet            TEXT    NOT NULL,                  -- the reading sheet made from these files
  notes            TEXT    NOT NULL,                  -- the checker's notes, a JSON list
  imported_at      INTEGER NOT NULL,
  released_at      INTEGER,
  withdrawn_at     INTEGER,
  withdrawn_reason TEXT,
  change_id        TEXT,                              -- written by each change; guards its record entry
  PRIMARY KEY (lesson_id, version),
  CHECK (state = 'draft' OR released_at IS NOT NULL),
  CHECK (state <> 'withdrawn' OR (withdrawn_at IS NOT NULL AND withdrawn_reason IS NOT NULL))
);

CREATE TABLE library_lesson_file (
  lesson_id TEXT    NOT NULL,
  version   INTEGER NOT NULL,
  path      TEXT    NOT NULL,
  bytes     INTEGER NOT NULL CHECK (bytes >= 0),
  content   TEXT    NOT NULL,                         -- base64 of the file's bytes
  PRIMARY KEY (lesson_id, version, path),
  FOREIGN KEY (lesson_id, version) REFERENCES library_lesson(lesson_id, version)
);

CREATE TABLE library_lesson_event (
  id        INTEGER PRIMARY KEY AUTOINCREMENT,
  at        INTEGER NOT NULL,
  event     TEXT    NOT NULL,
  lesson_id TEXT    NOT NULL,
  version   INTEGER NOT NULL,
  detail    TEXT
);

CREATE TRIGGER library_lesson_content_frozen
BEFORE UPDATE ON library_lesson
WHEN NEW.lesson_id IS NOT OLD.lesson_id OR NEW.version IS NOT OLD.version
  OR (OLD.state <> 'draft' AND (NEW.sha256 IS NOT OLD.sha256 OR NEW.title IS NOT OLD.title OR NEW.standard IS NOT OLD.standard
    OR NEW.checker IS NOT OLD.checker OR NEW.sheet IS NOT OLD.sheet OR NEW.notes IS NOT OLD.notes
    OR NEW.test_lesson IS NOT OLD.test_lesson OR NEW.has_game IS NOT OLD.has_game OR NEW.themed IS NOT OLD.themed
    OR NEW.released_at IS NOT OLD.released_at OR NEW.imported_at IS NOT OLD.imported_at))
BEGIN SELECT RAISE(ABORT, 'a released lesson version cannot be changed'); END;

CREATE TRIGGER library_lesson_state_forward
BEFORE UPDATE ON library_lesson
WHEN (OLD.state = 'released' AND NEW.state = 'draft') OR (OLD.state = 'draft' AND NEW.state = 'withdrawn') OR OLD.state = 'withdrawn'
BEGIN SELECT RAISE(ABORT, 'a lesson version only moves draft -> released -> withdrawn'); END;

CREATE TRIGGER library_lesson_keep_history
BEFORE DELETE ON library_lesson
WHEN OLD.state <> 'draft'
BEGIN SELECT RAISE(ABORT, 'a released or withdrawn lesson version is never deleted'); END;

-- A file may be added, replaced or removed only while its lesson version is a draft.
CREATE TRIGGER library_lesson_file_insert_draft_only
BEFORE INSERT ON library_lesson_file
WHEN (SELECT state FROM library_lesson WHERE lesson_id = NEW.lesson_id AND version = NEW.version) IS NOT 'draft'
BEGIN SELECT RAISE(ABORT, 'the files of a released lesson version cannot be changed'); END;

CREATE TRIGGER library_lesson_file_update_draft_only
BEFORE UPDATE ON library_lesson_file
WHEN NEW.lesson_id IS NOT OLD.lesson_id OR NEW.version IS NOT OLD.version
  OR (SELECT state FROM library_lesson WHERE lesson_id = OLD.lesson_id AND version = OLD.version) IS NOT 'draft'
BEGIN SELECT RAISE(ABORT, 'the files of a released lesson version cannot be changed'); END;

CREATE TRIGGER library_lesson_file_delete_draft_only
BEFORE DELETE ON library_lesson_file
WHEN (SELECT state FROM library_lesson WHERE lesson_id = OLD.lesson_id AND version = OLD.version) IS NOT 'draft'
BEGIN SELECT RAISE(ABORT, 'the files of a released lesson version cannot be changed'); END;

CREATE TRIGGER library_lesson_event_no_update BEFORE UPDATE ON library_lesson_event BEGIN SELECT RAISE(ABORT, 'the lesson record is append-only'); END;
CREATE TRIGGER library_lesson_event_no_delete BEFORE DELETE ON library_lesson_event BEGIN SELECT RAISE(ABORT, 'the lesson record is append-only'); END;
