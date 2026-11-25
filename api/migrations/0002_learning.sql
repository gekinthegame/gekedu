-- Phase 2a: lesson packs, learning sessions, attempts, mastery, review schedule, activity log.
-- All times are integer milliseconds UTC. A school day is a YYYY-MM-DD date in the school time zone.

-- One row per pack version. `content` is the exact text that was imported; `sha256` is its hash.
-- Once a version is approved its content can never change (see the triggers below).
CREATE TABLE pack_version (
  pack_id     TEXT    NOT NULL,                       -- subject/code, for example math/MA.2.NSO.1.1
  version     INTEGER NOT NULL CHECK (version >= 1),
  standard    TEXT    NOT NULL,
  title       TEXT    NOT NULL,
  state       TEXT    NOT NULL CHECK (state IN ('draft', 'approved', 'retired')),
  content     TEXT    NOT NULL,
  sha256      TEXT    NOT NULL,
  imported_at INTEGER NOT NULL,
  approved_at INTEGER,
  retired_at  INTEGER,
  PRIMARY KEY (pack_id, version),
  CHECK (state = 'draft' OR approved_at IS NOT NULL)
);

CREATE TRIGGER pack_version_content_frozen
BEFORE UPDATE ON pack_version
WHEN OLD.state <> 'draft' AND (NEW.content <> OLD.content OR NEW.sha256 <> OLD.sha256 OR NEW.title <> OLD.title
  OR NEW.standard <> OLD.standard OR NEW.pack_id <> OLD.pack_id OR NEW.version <> OLD.version)
BEGIN SELECT RAISE(ABORT, 'an approved pack version cannot be changed'); END;

CREATE TRIGGER pack_version_state_forward
BEFORE UPDATE OF state ON pack_version
WHEN (OLD.state = 'approved' AND NEW.state = 'draft') OR (OLD.state = 'retired' AND NEW.state <> 'retired')
BEGIN SELECT RAISE(ABORT, 'a pack version only moves draft -> approved -> retired'); END;

CREATE TRIGGER pack_version_keep_history
BEFORE DELETE ON pack_version
WHEN OLD.state <> 'draft'
BEGIN SELECT RAISE(ABORT, 'an approved or retired pack version is never deleted'); END;

-- One sitting of one stage of one pack version. `id` is chosen by the browser so that work sent
-- twice, or sent late after being offline, is recognised as the same session.
CREATE TABLE learning_session (
  id                TEXT    PRIMARY KEY,
  pack_id           TEXT    NOT NULL,
  pack_version      INTEGER NOT NULL,
  pack_sha256       TEXT    NOT NULL,                 -- pinned when the session starts
  standard          TEXT    NOT NULL,
  stage             TEXT    NOT NULL CHECK (stage IN ('learn', 'guided', 'practice', 'mastery', 'review')),
  seed              TEXT    NOT NULL,                 -- chosen by the server
  required          INTEGER NOT NULL,                 -- number of distinct items in the stage
  device_id         TEXT    NOT NULL REFERENCES device(id),
  status            TEXT    NOT NULL CHECK (status IN ('in-progress', 'completed')),
  started_at        INTEGER NOT NULL,
  completed_at      INTEGER,
  school_day        TEXT,                             -- the day the completed stage counts for
  completion_token  TEXT,                             -- identifies the one request that completed it
  first_try_correct INTEGER,
  percent           INTEGER,
  passed            INTEGER,                          -- 1/0; for teaching stages, 1 means finished
  counted           INTEGER,                          -- 1 when a mastery pass counted as a new day
  FOREIGN KEY (pack_id, pack_version) REFERENCES pack_version(pack_id, version),
  CHECK (status = 'in-progress' OR (completed_at IS NOT NULL AND school_day IS NOT NULL AND completion_token IS NOT NULL))
);
-- At most one unfinished session per pack: "Keep going" always returns to the same work.
CREATE UNIQUE INDEX learning_session_one_open ON learning_session(pack_id) WHERE status = 'in-progress';
CREATE INDEX learning_session_standard ON learning_session(standard, completed_at);

-- A completed session's result is final.
CREATE TRIGGER learning_session_final
BEFORE UPDATE ON learning_session
WHEN OLD.status = 'completed'
BEGIN SELECT RAISE(ABORT, 'a completed session cannot be changed'); END;

-- Every submitted answer, right or wrong, first try or later. Append-only.
CREATE TABLE attempt (
  id            TEXT    PRIMARY KEY,                  -- chosen by the browser; makes resending harmless
  session_id    TEXT    NOT NULL REFERENCES learning_session(id),
  item_id       TEXT    NOT NULL,
  try_number    INTEGER NOT NULL CHECK (try_number >= 1),
  answer        TEXT    NOT NULL,                     -- JSON, exactly what was submitted (normalised)
  client_at     INTEGER,
  received_at   INTEGER NOT NULL,
  correct       INTEGER NOT NULL CHECK (correct IN (0, 1)),   -- decided by the server
  assisted      INTEGER NOT NULL CHECK (assisted IN (0, 1)),
  score_bearing INTEGER NOT NULL CHECK (score_bearing IN (0, 1)),
  UNIQUE (session_id, item_id, try_number),
  CHECK (score_bearing = (try_number = 1))
);
CREATE TRIGGER attempt_no_update BEFORE UPDATE ON attempt BEGIN SELECT RAISE(ABORT, 'attempts are append-only'); END;
CREATE TRIGGER attempt_no_delete BEFORE DELETE ON attempt BEGIN SELECT RAISE(ABORT, 'attempts are append-only'); END;

-- A school day on which a mastery check was passed. One per standard per day.
CREATE TABLE mastery_day (
  standard   TEXT    NOT NULL,
  school_day TEXT    NOT NULL,
  session_id TEXT    NOT NULL REFERENCES learning_session(id),
  percent    INTEGER NOT NULL,
  PRIMARY KEY (standard, school_day)
);

CREATE TABLE mastery (
  standard     TEXT    PRIMARY KEY,
  mastered_at  INTEGER NOT NULL,
  mastered_day TEXT    NOT NULL,
  session_id   TEXT    NOT NULL REFERENCES learning_session(id)
);

CREATE TABLE review_schedule (
  standard        TEXT    PRIMARY KEY,
  due_day         TEXT    NOT NULL,
  step            INTEGER NOT NULL,                   -- index into the review gaps
  updated_at      INTEGER NOT NULL,
  last_session_id TEXT    REFERENCES learning_session(id)
);

-- Written when the work happens, in the same atomic write as the stage result. Never back-filled.
CREATE TABLE activity_log (
  id           INTEGER PRIMARY KEY AUTOINCREMENT,
  session_id   TEXT    NOT NULL UNIQUE REFERENCES learning_session(id),
  school_day   TEXT    NOT NULL,
  standard     TEXT    NOT NULL,
  pack_id      TEXT    NOT NULL,
  pack_version INTEGER NOT NULL,
  title        TEXT    NOT NULL,
  stage        TEXT    NOT NULL,
  summary      TEXT    NOT NULL,
  minutes      INTEGER NOT NULL,
  created_at   INTEGER NOT NULL
);
CREATE INDEX activity_log_day ON activity_log(school_day);
