-- Lesson format part L5c (AG-12): child game sittings, start-key replay mapping, items, hints,
-- tries, and withdrawn-game resume passes. Standalone on L5b (leaves 0016 reserved for AG-11).
-- All six tables are child-scoped and registered in LEARNING_TABLES (api/src/scope.js).
-- No mastery, review, learning_session, attempt, or record_entry table is written by game practice.

CREATE TABLE child_game_sitting (
  id              TEXT    PRIMARY KEY,
  family_id       TEXT    NOT NULL,
  child_id        TEXT    NOT NULL,
  lesson_id       TEXT    NOT NULL,
  lesson_version  INTEGER NOT NULL,
  lesson_sha256   TEXT    NOT NULL,
  game_id         TEXT    NOT NULL,
  game_version    INTEGER NOT NULL,
  manifest_sha256 TEXT    NOT NULL,
  theme_id        TEXT,
  theme_version   INTEGER,
  stage_name      TEXT    NOT NULL,
  entry           TEXT    NOT NULL DEFAULT 'index.html',
  mode            TEXT    NOT NULL CHECK (mode IN ('fast', 'calm')),
  seed            TEXT    NOT NULL,
  saved_state     TEXT,
  current_index   INTEGER NOT NULL DEFAULT 0 CHECK (current_index >= 0),
  item_count      INTEGER NOT NULL CHECK (item_count > 0),
  finished        INTEGER NOT NULL DEFAULT 0 CHECK (finished IN (0, 1)),
  created_at      INTEGER NOT NULL,
  completed_at    INTEGER,
  ended_at        INTEGER,
  UNIQUE (family_id, child_id, id),
  FOREIGN KEY (family_id, child_id) REFERENCES child(family_id, id),
  FOREIGN KEY (child_id, lesson_id, lesson_version) REFERENCES child_library_lesson(child_id, lesson_id, version),
  FOREIGN KEY (lesson_id, lesson_version, game_id, game_version) REFERENCES library_lesson_game(lesson_id, lesson_version, game_id, game_version)
);
CREATE UNIQUE INDEX child_game_sitting_one_open
  ON child_game_sitting(child_id, lesson_id, lesson_version, stage_name)
  WHERE finished = 0 AND ended_at IS NULL;
CREATE INDEX child_game_sitting_child
  ON child_game_sitting(family_id, child_id, lesson_id, lesson_version);

CREATE TABLE child_game_start_key (
  family_id      TEXT    NOT NULL,
  child_id       TEXT    NOT NULL,
  start_key      TEXT    NOT NULL,
  lesson_id      TEXT    NOT NULL,
  lesson_version INTEGER NOT NULL,
  stage_name     TEXT    NOT NULL,
  mode           TEXT    NOT NULL CHECK (mode IN ('fast', 'calm')),
  sitting_id     TEXT    NOT NULL,
  created_at     INTEGER NOT NULL,
  PRIMARY KEY (family_id, child_id, start_key),
  FOREIGN KEY (family_id, child_id, sitting_id) REFERENCES child_game_sitting(family_id, child_id, id)
);

CREATE TABLE child_game_item (
  family_id        TEXT    NOT NULL,
  child_id         TEXT    NOT NULL,
  sitting_id       TEXT    NOT NULL,
  idx              INTEGER NOT NULL CHECK (idx >= 0),
  item_id          TEXT    NOT NULL,
  identity         TEXT    NOT NULL,
  role             TEXT    NOT NULL,
  item_type        TEXT    NOT NULL,
  prompt           TEXT    NOT NULL,
  data_json        TEXT    NOT NULL,
  hint             TEXT,
  tries_used       INTEGER NOT NULL DEFAULT 0 CHECK (tries_used BETWEEN 0 AND 3),
  no_clock         INTEGER NOT NULL DEFAULT 0 CHECK (no_clock IN (0, 1)),
  settled          INTEGER NOT NULL DEFAULT 0 CHECK (settled IN (0, 1)),
  pending_continue INTEGER NOT NULL DEFAULT 0 CHECK (pending_continue IN (0, 1)),
  worked_json      TEXT,
  PRIMARY KEY (sitting_id, idx),
  UNIQUE (family_id, child_id, sitting_id, item_id),
  FOREIGN KEY (family_id, child_id, sitting_id) REFERENCES child_game_sitting(family_id, child_id, id)
);

CREATE TABLE child_game_hint (
  family_id  TEXT    NOT NULL,
  child_id   TEXT    NOT NULL,
  sitting_id TEXT    NOT NULL,
  item_id    TEXT    NOT NULL,
  created_at INTEGER NOT NULL,
  PRIMARY KEY (sitting_id, item_id),
  FOREIGN KEY (family_id, child_id, sitting_id, item_id) REFERENCES child_game_item(family_id, child_id, sitting_id, item_id)
);

CREATE TABLE child_game_try (
  id              TEXT    PRIMARY KEY,
  family_id       TEXT    NOT NULL,
  child_id        TEXT    NOT NULL,
  sitting_id      TEXT    NOT NULL,
  item_id         TEXT    NOT NULL,
  attempt_id      TEXT    NOT NULL,
  try_number      INTEGER NOT NULL CHECK (try_number BETWEEN 1 AND 3),
  value_json      TEXT    NOT NULL,
  canonical_value TEXT    NOT NULL,
  correct         INTEGER NOT NULL CHECK (correct IN (0, 1)),
  done            INTEGER NOT NULL CHECK (done IN (0, 1)),
  scored          INTEGER NOT NULL CHECK (scored IN (0, 1)),
  assisted        INTEGER NOT NULL CHECK (assisted IN (0, 1)),
  worked_json     TEXT,
  created_at      INTEGER NOT NULL,
  UNIQUE (family_id, child_id, attempt_id),
  UNIQUE (sitting_id, item_id, try_number),
  FOREIGN KEY (family_id, child_id, sitting_id, item_id) REFERENCES child_game_item(family_id, child_id, sitting_id, item_id)
);

CREATE TABLE child_game_resume_pass (
  pass_hash          TEXT    PRIMARY KEY,
  family_id          TEXT    NOT NULL,
  child_id           TEXT    NOT NULL,
  sitting_id         TEXT    NOT NULL,
  session_token_hash TEXT    NOT NULL,
  game_id            TEXT    NOT NULL,
  game_version       INTEGER NOT NULL,
  manifest_sha256    TEXT    NOT NULL,
  theme_id           TEXT,
  theme_version      INTEGER,
  created_at         INTEGER NOT NULL,
  expires_at         INTEGER NOT NULL,
  revoked_at         INTEGER,
  FOREIGN KEY (family_id, child_id, sitting_id) REFERENCES child_game_sitting(family_id, child_id, id)
);
CREATE INDEX child_game_resume_pass_sitting
  ON child_game_resume_pass(sitting_id, revoked_at, expires_at);

-- A new sitting requires an approved lesson, released lesson with matching hash, active parent game
-- choice matching the exact binding hash, and a released game with matching manifest hash (G3, G4, G15).
CREATE TRIGGER child_game_sitting_start_valid
BEFORE INSERT ON child_game_sitting
WHEN NOT EXISTS (
  SELECT 1
    FROM child_library_lesson cl
    JOIN library_lesson l ON l.lesson_id = cl.lesson_id AND l.version = cl.version
    JOIN child_lesson_game cg ON cg.family_id = cl.family_id AND cg.child_id = cl.child_id
      AND cg.lesson_id = cl.lesson_id AND cg.lesson_version = cl.version
    JOIN library_game g ON g.game_id = cg.game_id AND g.version = cg.game_version
   WHERE cl.family_id = NEW.family_id
     AND cl.child_id = NEW.child_id
     AND cl.lesson_id = NEW.lesson_id
     AND cl.version = NEW.lesson_version
     AND cl.state = 'approved'
     AND l.state = 'released'
     AND l.sha256 = NEW.lesson_sha256
     AND cl.sha256 = NEW.lesson_sha256
     AND cg.game_id = NEW.game_id
     AND cg.game_version = NEW.game_version
     AND cg.manifest_sha256 = NEW.manifest_sha256
     AND g.state = 'released'
     AND g.manifest_sha256 = NEW.manifest_sha256
)
BEGIN SELECT RAISE(ABORT, 'a child game sitting requires an approved lesson and active released game'); END;

-- Open sittings stay pinned to their starting version and owner through switch or withdrawal.
CREATE TRIGGER child_game_sitting_frozen
BEFORE UPDATE ON child_game_sitting
WHEN NEW.id IS NOT OLD.id
  OR NEW.family_id IS NOT OLD.family_id
  OR NEW.child_id IS NOT OLD.child_id
  OR NEW.lesson_id IS NOT OLD.lesson_id
  OR NEW.lesson_version IS NOT OLD.lesson_version
  OR NEW.lesson_sha256 IS NOT OLD.lesson_sha256
  OR NEW.game_id IS NOT OLD.game_id
  OR NEW.game_version IS NOT OLD.game_version
  OR NEW.manifest_sha256 IS NOT OLD.manifest_sha256
  OR NEW.theme_id IS NOT OLD.theme_id
  OR NEW.theme_version IS NOT OLD.theme_version
  OR NEW.stage_name IS NOT OLD.stage_name
  OR NEW.entry IS NOT OLD.entry
  OR NEW.mode IS NOT OLD.mode
  OR NEW.seed IS NOT OLD.seed
  OR NEW.item_count IS NOT OLD.item_count
  OR NEW.created_at IS NOT OLD.created_at
  OR NEW.current_index < OLD.current_index
  OR NEW.current_index > NEW.item_count
  OR (OLD.finished = 1 AND (NEW.finished <> 1 OR NEW.current_index <> OLD.current_index))
  OR (OLD.ended_at IS NOT NULL AND NEW.current_index <> OLD.current_index)
BEGIN SELECT RAISE(ABORT, 'a child game sitting cannot change ownership, pin, or undo completion'); END;

CREATE TRIGGER child_game_sitting_keep
BEFORE DELETE ON child_game_sitting
WHEN NOT EXISTS (SELECT 1 FROM deletion_auth a WHERE a.id = 1 AND a.family_id = OLD.family_id AND (a.kind = 'family' OR (a.kind = 'child' AND a.child_id = OLD.child_id)))
BEGIN SELECT RAISE(ABORT, 'child game sittings are append-only'); END;

-- Every start key mapping must match all target fields (including mode) of its referenced sitting.
CREATE TRIGGER child_game_start_key_matches_sitting
BEFORE INSERT ON child_game_start_key
WHEN NOT EXISTS (
  SELECT 1 FROM child_game_sitting s
   WHERE s.family_id = NEW.family_id
     AND s.child_id = NEW.child_id
     AND s.id = NEW.sitting_id
     AND s.lesson_id = NEW.lesson_id
     AND s.lesson_version = NEW.lesson_version
     AND s.stage_name = NEW.stage_name
     AND s.mode = NEW.mode
)
BEGIN SELECT RAISE(ABORT, 'start key must match its sitting target and mode'); END;

CREATE TRIGGER child_game_start_key_no_update
BEFORE UPDATE ON child_game_start_key
BEGIN SELECT RAISE(ABORT, 'child game start keys are append-only'); END;

CREATE TRIGGER child_game_start_key_no_delete
BEFORE DELETE ON child_game_start_key
WHEN NOT EXISTS (SELECT 1 FROM deletion_auth a WHERE a.id = 1 AND a.family_id = OLD.family_id AND (a.kind = 'family' OR (a.kind = 'child' AND a.child_id = OLD.child_id)))
BEGIN SELECT RAISE(ABORT, 'child game start keys are append-only'); END;

CREATE TRIGGER child_game_item_no_delete
BEFORE DELETE ON child_game_item
WHEN NOT EXISTS (SELECT 1 FROM deletion_auth a WHERE a.id = 1 AND a.family_id = OLD.family_id AND (a.kind = 'family' OR (a.kind = 'child' AND a.child_id = OLD.child_id)))
BEGIN SELECT RAISE(ABORT, 'child game items are append-only'); END;

CREATE TRIGGER child_game_item_settled_frozen
BEFORE UPDATE ON child_game_item
WHEN OLD.settled = 1 AND (
  NEW.family_id IS NOT OLD.family_id
  OR NEW.child_id IS NOT OLD.child_id
  OR NEW.sitting_id IS NOT OLD.sitting_id
  OR NEW.idx IS NOT OLD.idx
  OR NEW.item_id IS NOT OLD.item_id
  OR NEW.tries_used IS NOT OLD.tries_used
  OR NEW.no_clock IS NOT OLD.no_clock
  OR NEW.settled <> 1
  OR NEW.worked_json IS NOT OLD.worked_json
  OR NOT (OLD.pending_continue = 1 AND NEW.pending_continue = 0)
)
BEGIN SELECT RAISE(ABORT, 'settled child game items cannot be modified'); END;

CREATE TRIGGER child_game_hint_current_open
BEFORE INSERT ON child_game_hint
WHEN NOT EXISTS (
  SELECT 1
    FROM child_game_sitting s
    JOIN child_game_item i
      ON i.family_id = s.family_id AND i.child_id = s.child_id AND i.sitting_id = s.id
   WHERE s.family_id = NEW.family_id
     AND s.child_id = NEW.child_id
     AND s.id = NEW.sitting_id
     AND s.finished = 0
     AND s.ended_at IS NULL
     AND i.item_id = NEW.item_id
     AND i.idx = s.current_index
     AND i.settled = 0
     AND i.pending_continue = 0
)
BEGIN SELECT RAISE(ABORT, 'child game hint requires an open current unsettled item'); END;

CREATE TRIGGER child_game_hint_no_update
BEFORE UPDATE ON child_game_hint
BEGIN SELECT RAISE(ABORT, 'child game hints are append-only'); END;

CREATE TRIGGER child_game_hint_no_delete
BEFORE DELETE ON child_game_hint
WHEN NOT EXISTS (SELECT 1 FROM deletion_auth a WHERE a.id = 1 AND a.family_id = OLD.family_id AND (a.kind = 'family' OR (a.kind = 'child' AND a.child_id = OLD.child_id)))
BEGIN SELECT RAISE(ABORT, 'child game hints are append-only'); END;

-- Atomic attempt guard: aborts the whole SQLite batch if sitting closed, item is not current,
-- try number drifts, scored flag disagrees with first-try rule, or assisted flag disagrees with hint.
CREATE TRIGGER child_game_try_atomic_guard
BEFORE INSERT ON child_game_try
WHEN NOT EXISTS (
  SELECT 1
    FROM child_game_sitting s
    JOIN child_game_item i
      ON i.family_id = s.family_id
     AND i.child_id = s.child_id
     AND i.sitting_id = s.id
   WHERE s.family_id = NEW.family_id
     AND s.child_id = NEW.child_id
     AND s.id = NEW.sitting_id
     AND s.finished = 0
     AND s.ended_at IS NULL
     AND i.item_id = NEW.item_id
     AND i.idx = s.current_index
     AND i.settled = 0
     AND i.pending_continue = 0
     AND NEW.try_number = i.tries_used + 1
     AND NEW.scored = (CASE WHEN NEW.try_number = 1 THEN 1 ELSE 0 END)
     AND NEW.assisted = (CASE WHEN EXISTS (
       SELECT 1 FROM child_game_hint h
        WHERE h.family_id = NEW.family_id
          AND h.child_id = NEW.child_id
          AND h.sitting_id = NEW.sitting_id
          AND h.item_id = NEW.item_id
     ) THEN 1 ELSE 0 END)
)
BEGIN SELECT RAISE(ABORT, 'invalid child game attempt state'); END;

CREATE TRIGGER child_game_try_no_update
BEFORE UPDATE ON child_game_try
BEGIN SELECT RAISE(ABORT, 'child game tries are append-only'); END;

CREATE TRIGGER child_game_try_no_delete
BEFORE DELETE ON child_game_try
WHEN NOT EXISTS (SELECT 1 FROM deletion_auth a WHERE a.id = 1 AND a.family_id = OLD.family_id AND (a.kind = 'family' OR (a.kind = 'child' AND a.child_id = OLD.child_id)))
BEGIN SELECT RAISE(ABORT, 'child game tries are append-only'); END;

CREATE TRIGGER child_game_resume_pass_no_delete
BEFORE DELETE ON child_game_resume_pass
WHEN NOT EXISTS (SELECT 1 FROM deletion_auth a WHERE a.id = 1 AND a.family_id = OLD.family_id AND (a.kind = 'family' OR (a.kind = 'child' AND a.child_id = OLD.child_id)))
BEGIN SELECT RAISE(ABORT, 'child game resume passes are append-only'); END;
