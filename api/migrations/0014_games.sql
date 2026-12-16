-- Lesson format part L5a (docs/LESSON_FORMAT_L5.md section 3): games in the library, which game
-- version goes with a lesson (a binding), and which one a parent chose for a child.
--
--   * library_game is one version of one game: draft -> released -> withdrawn. Once it has left
--     draft, neither it nor its list of files can change;
--   * library_game_content holds each file's bytes once, by their SHA-256, whichever game uses them;
--   * library_game_preview is a preview that the server saw played to its end. Nothing writes it
--     until previews exist (part L5b), so until then no game can be released;
--   * library_lesson_game is a binding: one lesson version by its hash and one game version by its
--     manifest's hash. It is never changed or removed;
--   * child_lesson_game is what a parent chose for one child and one lesson version, or no game.
--
-- No earlier table is changed. library_lesson gets one more rule. Earlier migration files are not edited.

CREATE TABLE library_game (
  game_id          TEXT    NOT NULL,
  version          INTEGER NOT NULL CHECK (version >= 1),
  title            TEXT    NOT NULL,
  state            TEXT    NOT NULL CHECK (state IN ('draft', 'released', 'withdrawn')),
  manifest_sha256  TEXT    NOT NULL,
  manifest         TEXT    NOT NULL,                  -- manifest.json, exactly as it was checked
  item_types       TEXT    NOT NULL,                  -- JSON lists, copied from the manifest
  roles            TEXT    NOT NULL,
  checker          TEXT    NOT NULL,                  -- the checker that accepted exactly these files
  notes            TEXT    NOT NULL,                  -- the checker's notes, a JSON list
  imported_at      INTEGER NOT NULL,
  released_at      INTEGER,
  preview_id       TEXT REFERENCES library_game_preview(id),   -- the preview this release rests on
  withdrawn_at     INTEGER,
  withdrawn_reason TEXT,
  change_id        TEXT    NOT NULL,                  -- written by each change; guards its record entry
  PRIMARY KEY (game_id, version),
  CHECK (state = 'draft' OR (released_at IS NOT NULL AND preview_id IS NOT NULL)),
  CHECK (state <> 'withdrawn' OR (withdrawn_at IS NOT NULL AND withdrawn_reason IS NOT NULL))
);

CREATE TABLE library_game_content (
  sha256  TEXT    PRIMARY KEY,
  bytes   INTEGER NOT NULL CHECK (bytes >= 0),
  content TEXT    NOT NULL                            -- base64 of the bytes
);

CREATE TABLE library_game_file (
  game_id TEXT    NOT NULL,
  version INTEGER NOT NULL,
  path    TEXT    NOT NULL,
  kind    TEXT    NOT NULL CHECK (kind IN ('file', 'engine')),
  type    TEXT    NOT NULL,                           -- what it is served as
  sha256  TEXT    NOT NULL REFERENCES library_game_content(sha256),
  PRIMARY KEY (game_id, version, path),
  FOREIGN KEY (game_id, version) REFERENCES library_game(game_id, version)
);

CREATE TABLE library_game_preview (
  id              TEXT    PRIMARY KEY,
  made_by         TEXT    NOT NULL,                   -- the operator sign-in that played it (its public id)
  game_id         TEXT    NOT NULL,
  game_version    INTEGER NOT NULL,
  manifest_sha256 TEXT    NOT NULL,
  lesson_id       TEXT    NOT NULL,
  lesson_version  INTEGER NOT NULL,
  lesson_sha256   TEXT    NOT NULL,
  completed_at    INTEGER NOT NULL
);
CREATE INDEX library_game_preview_pair ON library_game_preview(game_id, game_version, lesson_id, lesson_version);

CREATE TABLE library_lesson_game (
  lesson_id       TEXT    NOT NULL,
  lesson_version  INTEGER NOT NULL,
  lesson_sha256   TEXT    NOT NULL,
  game_id         TEXT    NOT NULL,
  game_version    INTEGER NOT NULL,
  manifest_sha256 TEXT    NOT NULL,
  pinned          INTEGER NOT NULL CHECK (pinned IN (0, 1)),   -- 1: the one the lesson itself names
  preview_id      TEXT    NOT NULL REFERENCES library_game_preview(id),
  offered_at      INTEGER NOT NULL,
  PRIMARY KEY (lesson_id, lesson_version, game_id, game_version),
  FOREIGN KEY (lesson_id, lesson_version) REFERENCES library_lesson(lesson_id, version),
  FOREIGN KEY (game_id, game_version) REFERENCES library_game(game_id, version)
);
CREATE UNIQUE INDEX library_lesson_game_one_pin ON library_lesson_game(lesson_id, lesson_version) WHERE pinned = 1;

CREATE TABLE library_game_event (
  id      INTEGER PRIMARY KEY AUTOINCREMENT,
  at      INTEGER NOT NULL,
  event   TEXT    NOT NULL,
  game_id TEXT    NOT NULL,
  version INTEGER NOT NULL,
  detail  TEXT
);

CREATE TABLE child_lesson_game (
  family_id       TEXT    NOT NULL,
  child_id        TEXT    NOT NULL,
  lesson_id       TEXT    NOT NULL,
  lesson_version  INTEGER NOT NULL,
  game_id         TEXT,                               -- all three empty: no game for this child
  game_version    INTEGER,
  manifest_sha256 TEXT,
  changed_at      INTEGER NOT NULL,
  change_id       TEXT    NOT NULL,
  PRIMARY KEY (child_id, lesson_id, lesson_version),
  FOREIGN KEY (family_id, child_id) REFERENCES child(family_id, id),
  FOREIGN KEY (child_id, lesson_id, lesson_version) REFERENCES child_library_lesson(child_id, lesson_id, version),
  FOREIGN KEY (lesson_id, lesson_version, game_id, game_version) REFERENCES library_lesson_game(lesson_id, lesson_version, game_id, game_version),
  CHECK ((game_id IS NULL) = (game_version IS NULL) AND (game_id IS NULL) = (manifest_sha256 IS NULL))
);

-- A game version that has left draft.
CREATE TRIGGER library_game_content_frozen
BEFORE UPDATE ON library_game
WHEN NEW.game_id IS NOT OLD.game_id OR NEW.version IS NOT OLD.version
  OR (OLD.state <> 'draft' AND (NEW.title IS NOT OLD.title OR NEW.manifest_sha256 IS NOT OLD.manifest_sha256 OR NEW.manifest IS NOT OLD.manifest
    OR NEW.item_types IS NOT OLD.item_types OR NEW.roles IS NOT OLD.roles OR NEW.checker IS NOT OLD.checker OR NEW.notes IS NOT OLD.notes
    OR NEW.imported_at IS NOT OLD.imported_at OR NEW.released_at IS NOT OLD.released_at OR NEW.preview_id IS NOT OLD.preview_id))
BEGIN SELECT RAISE(ABORT, 'a released game version cannot be changed'); END;

CREATE TRIGGER library_game_state_forward
BEFORE UPDATE ON library_game
WHEN (OLD.state = 'released' AND NEW.state = 'draft') OR (OLD.state = 'draft' AND NEW.state = 'withdrawn') OR OLD.state = 'withdrawn'
BEGIN SELECT RAISE(ABORT, 'a game version only moves draft -> released -> withdrawn'); END;

CREATE TRIGGER library_game_starts_as_draft
BEFORE INSERT ON library_game
WHEN NEW.state <> 'draft'
BEGIN SELECT RAISE(ABORT, 'a game version arrives as a draft'); END;

-- A release rests on a finished preview of these very bytes with a lesson that is still the same.
CREATE TRIGGER library_game_release_previewed
BEFORE UPDATE ON library_game
WHEN OLD.state = 'draft' AND NEW.state = 'released' AND NOT EXISTS (
  SELECT 1 FROM library_game_preview p JOIN library_lesson l ON l.lesson_id = p.lesson_id AND l.version = p.lesson_version AND l.sha256 = p.lesson_sha256
    WHERE p.id = NEW.preview_id AND p.game_id = OLD.game_id AND p.game_version = OLD.version AND p.manifest_sha256 = OLD.manifest_sha256)
BEGIN SELECT RAISE(ABORT, 'a game version is released only after a finished preview of these files'); END;

CREATE TRIGGER library_game_keep_history
BEFORE DELETE ON library_game
BEGIN SELECT RAISE(ABORT, 'a game version is never deleted'); END;

CREATE TRIGGER library_game_file_insert_draft_only
BEFORE INSERT ON library_game_file
WHEN (SELECT state FROM library_game WHERE game_id = NEW.game_id AND version = NEW.version) IS NOT 'draft'
BEGIN SELECT RAISE(ABORT, 'the files of a released game version cannot be changed'); END;

CREATE TRIGGER library_game_file_no_update
BEFORE UPDATE ON library_game_file
BEGIN SELECT RAISE(ABORT, 'a game''s list of files is replaced, never edited'); END;

CREATE TRIGGER library_game_file_delete_draft_only
BEFORE DELETE ON library_game_file
WHEN (SELECT state FROM library_game WHERE game_id = OLD.game_id AND version = OLD.version) IS NOT 'draft'
BEGIN SELECT RAISE(ABORT, 'the files of a released game version cannot be changed'); END;

CREATE TRIGGER library_game_content_no_update BEFORE UPDATE ON library_game_content BEGIN SELECT RAISE(ABORT, 'stored game bytes are never changed'); END;
CREATE TRIGGER library_game_preview_no_update BEFORE UPDATE ON library_game_preview BEGIN SELECT RAISE(ABORT, 'a finished preview is never changed'); END;
CREATE TRIGGER library_game_preview_no_delete BEFORE DELETE ON library_game_preview BEGIN SELECT RAISE(ABORT, 'a finished preview is never deleted'); END;
CREATE TRIGGER library_game_event_no_update BEFORE UPDATE ON library_game_event BEGIN SELECT RAISE(ABORT, 'the game record is append-only'); END;
CREATE TRIGGER library_game_event_no_delete BEFORE DELETE ON library_game_event BEGIN SELECT RAISE(ABORT, 'the game record is append-only'); END;

-- A binding: both halves as they stand, the game released, and this very pair played to its end.
CREATE TRIGGER library_lesson_game_sound
BEFORE INSERT ON library_lesson_game
WHEN NOT EXISTS (SELECT 1 FROM library_lesson l WHERE l.lesson_id = NEW.lesson_id AND l.version = NEW.lesson_version AND l.sha256 = NEW.lesson_sha256 AND l.state <> 'withdrawn')
  OR NOT EXISTS (SELECT 1 FROM library_game g WHERE g.game_id = NEW.game_id AND g.version = NEW.game_version AND g.manifest_sha256 = NEW.manifest_sha256 AND g.state = 'released')
  OR NOT EXISTS (SELECT 1 FROM library_game_preview p WHERE p.id = NEW.preview_id AND p.game_id = NEW.game_id AND p.game_version = NEW.game_version AND p.manifest_sha256 = NEW.manifest_sha256
    AND p.lesson_id = NEW.lesson_id AND p.lesson_version = NEW.lesson_version AND p.lesson_sha256 = NEW.lesson_sha256)
BEGIN SELECT RAISE(ABORT, 'a lesson and a game are joined only as they were played together, with the game released'); END;
CREATE TRIGGER library_lesson_game_no_update BEFORE UPDATE ON library_lesson_game BEGIN SELECT RAISE(ABORT, 'a binding is never changed'); END;
CREATE TRIGGER library_lesson_game_no_delete BEFORE DELETE ON library_lesson_game BEGIN SELECT RAISE(ABORT, 'a binding is never deleted'); END;

-- A lesson that names a game is released together with the binding to that game, not without it.
CREATE TRIGGER library_lesson_release_with_game
BEFORE UPDATE ON library_lesson
WHEN OLD.state = 'draft' AND NEW.state = 'released' AND OLD.has_game = 1
  AND NOT EXISTS (SELECT 1 FROM library_lesson_game b WHERE b.lesson_id = OLD.lesson_id AND b.lesson_version = OLD.version AND b.lesson_sha256 = OLD.sha256 AND b.pinned = 1)
BEGIN SELECT RAISE(ABORT, 'a lesson that names a game is released with that game'); END;

-- What a parent chose for a child: a binding by its exact hash, while the game and the lesson are released.
CREATE TRIGGER child_lesson_game_offered_insert
BEFORE INSERT ON child_lesson_game
WHEN NEW.game_id IS NOT NULL AND NOT EXISTS (
  SELECT 1 FROM library_lesson_game b JOIN library_game g ON g.game_id = b.game_id AND g.version = b.game_version AND g.state = 'released'
      JOIN library_lesson l ON l.lesson_id = b.lesson_id AND l.version = b.lesson_version AND l.state = 'released'
    WHERE b.lesson_id = NEW.lesson_id AND b.lesson_version = NEW.lesson_version AND b.game_id = NEW.game_id AND b.game_version = NEW.game_version AND b.manifest_sha256 = NEW.manifest_sha256)
BEGIN SELECT RAISE(ABORT, 'that game version is not offered for this lesson'); END;
CREATE TRIGGER child_lesson_game_offered_update
BEFORE UPDATE ON child_lesson_game
WHEN NEW.game_id IS NOT NULL AND NOT EXISTS (
  SELECT 1 FROM library_lesson_game b JOIN library_game g ON g.game_id = b.game_id AND g.version = b.game_version AND g.state = 'released'
      JOIN library_lesson l ON l.lesson_id = b.lesson_id AND l.version = b.lesson_version AND l.state = 'released'
    WHERE b.lesson_id = NEW.lesson_id AND b.lesson_version = NEW.lesson_version AND b.game_id = NEW.game_id AND b.game_version = NEW.game_version AND b.manifest_sha256 = NEW.manifest_sha256)
BEGIN SELECT RAISE(ABORT, 'that game version is not offered for this lesson'); END;
CREATE TRIGGER child_lesson_game_owner_fixed
BEFORE UPDATE ON child_lesson_game
WHEN NEW.family_id IS NOT OLD.family_id OR NEW.child_id IS NOT OLD.child_id OR NEW.lesson_id IS NOT OLD.lesson_id OR NEW.lesson_version IS NOT OLD.lesson_version
BEGIN SELECT RAISE(ABORT, 'a child''s choice of game cannot change owner or lesson'); END;
CREATE TRIGGER child_lesson_game_keep
BEFORE DELETE ON child_lesson_game
BEGIN SELECT RAISE(ABORT, 'a child''s choice of game is never deleted'); END;
