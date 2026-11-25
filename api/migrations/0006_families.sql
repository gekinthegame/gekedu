-- Family track, slice F1: many families on one server (docs/FAMILY_TRACK.md).
--
-- Until now the database held exactly one parent and one student, and learning records were kept
-- per standard. From here on:
--   * every family-owned row carries family_id;
--   * every learning row carries family_id and child_id, and its keys include child_id, so ids
--     chosen by a browser (sessions, answers, switches) are unique per child, not across the service;
--   * foreign keys include the owner, so a row cannot point at another family's or child's row;
--   * the operator is a separate account that belongs to no family.
--
-- The one existing family becomes the first family, with every record attached to it. Signed-in
-- sessions and half-finished sign-in challenges are deliberately NOT carried over: everyone signs
-- in again once. Earlier migration files are not edited. The local server takes a verified backup
-- before this runs (tools/lib/backup.mjs).

-- ---- 1. move the old tables aside -----------------------------------------------------------------
DROP TRIGGER pack_version_content_frozen;
DROP TRIGGER pack_version_state_forward;
DROP TRIGGER pack_version_keep_history;
DROP TRIGGER learning_session_final;
DROP TRIGGER learning_session_completed_not_aside;
DROP TRIGGER attempt_no_update;
DROP TRIGGER attempt_no_delete;
DROP TRIGGER session_switch_no_update;
DROP TRIGGER session_switch_no_delete;
DROP TRIGGER session_switch_refused_no_update;
DROP TRIGGER session_switch_refused_no_delete;
DROP TRIGGER session_switch_not_after_refusal;
DROP TRIGGER session_switch_refused_not_after_switch;
DROP INDEX session_device;
DROP INDEX learning_session_one_open;
DROP INDEX learning_session_one_unfinished_per_step;
DROP INDEX learning_session_checks_by_day;
DROP INDEX learning_session_standard;
DROP INDEX activity_log_day;

ALTER TABLE parent RENAME TO old_parent;
ALTER TABLE passkey RENAME TO old_passkey;
ALTER TABLE student RENAME TO old_student;
ALTER TABLE device RENAME TO old_device;
ALTER TABLE session RENAME TO old_session;
ALTER TABLE challenge RENAME TO old_challenge;
ALTER TABLE audit_event RENAME TO old_audit_event;
ALTER TABLE pack_version RENAME TO old_pack_version;
ALTER TABLE learning_session RENAME TO old_learning_session;
ALTER TABLE attempt RENAME TO old_attempt;
ALTER TABLE mastery_day RENAME TO old_mastery_day;
ALTER TABLE mastery RENAME TO old_mastery;
ALTER TABLE review_schedule RENAME TO old_review_schedule;
ALTER TABLE activity_log RENAME TO old_activity_log;
ALTER TABLE session_switch RENAME TO old_session_switch;
ALTER TABLE session_switch_refused RENAME TO old_session_switch_refused;

-- ---- 2. accounts ------------------------------------------------------------------------------------
CREATE TABLE family (
  id         TEXT    PRIMARY KEY,                             -- random, opaque
  created_at INTEGER NOT NULL,
  origin     TEXT    NOT NULL CHECK (origin IN ('migrated', 'signup'))
);

-- The adult account of a family. One per family.
CREATE TABLE parent (
  family_id           TEXT    PRIMARY KEY REFERENCES family(id),
  user_handle         TEXT    NOT NULL UNIQUE,                -- WebAuthn user id (random, not personal)
  recovery_hash       TEXT    NOT NULL UNIQUE,                -- SHA-256 of the recovery code; finds its family
  recovery_created_at INTEGER NOT NULL,
  created_at          INTEGER NOT NULL
);

-- GEK's operator: belongs to no family and has no access to any family's rows.
CREATE TABLE operator (
  id                  INTEGER PRIMARY KEY CHECK (id = 1),
  user_handle         TEXT    NOT NULL UNIQUE,
  recovery_hash       TEXT    NOT NULL UNIQUE,
  recovery_created_at INTEGER NOT NULL,
  created_at          INTEGER NOT NULL
);

-- The one-time code that creates the operator. Stored only as a hash; written by the local server.
CREATE TABLE operator_setup_code (
  id         INTEGER PRIMARY KEY CHECK (id = 1),
  code_hash  TEXT    NOT NULL,
  expires_at INTEGER NOT NULL,
  used_at    INTEGER
);

CREATE TABLE passkey (
  id           TEXT    PRIMARY KEY,                           -- credential id, base64url
  owner        TEXT    NOT NULL CHECK (owner IN ('family', 'operator')),
  family_id    TEXT    REFERENCES family(id),
  legacy       INTEGER NOT NULL DEFAULT 0 CHECK (legacy IN (0, 1)),  -- 1: made before F1, may not be discoverable
  label        TEXT    NOT NULL,
  alg          INTEGER NOT NULL,
  public_jwk   TEXT    NOT NULL,
  sign_count   INTEGER NOT NULL,
  created_at   INTEGER NOT NULL,
  last_used_at INTEGER,
  CHECK ((owner = 'family' AND family_id IS NOT NULL) OR (owner = 'operator' AND family_id IS NULL AND legacy = 0))
);
CREATE INDEX passkey_family ON passkey(family_id);

CREATE TABLE child (
  id              TEXT    PRIMARY KEY,                        -- random, opaque
  family_id       TEXT    NOT NULL REFERENCES family(id),
  display_name    TEXT    NOT NULL,                           -- private; never published
  picture_hash    TEXT,
  picture_salt    TEXT,
  pictures_set_at INTEGER,
  created_at      INTEGER NOT NULL,
  UNIQUE (family_id, id)
);

-- A computer approved by exactly one family.
CREATE TABLE device (
  id           TEXT    PRIMARY KEY,
  family_id    TEXT    NOT NULL REFERENCES family(id),
  token_hash   TEXT    NOT NULL UNIQUE,
  label        TEXT    NOT NULL,
  approved_at  INTEGER NOT NULL,
  revoked_at   INTEGER,
  last_seen_at INTEGER,
  UNIQUE (family_id, id)
);

CREATE TABLE session (
  token_hash TEXT    PRIMARY KEY,                             -- SHA-256 of the session cookie
  public_id  TEXT    NOT NULL UNIQUE,                         -- not secret: names this sign-in (for sign-out)
  role       TEXT    NOT NULL CHECK (role IN ('parent', 'parent-recovery', 'student', 'operator', 'operator-recovery')),
  family_id  TEXT,
  child_id   TEXT,
  device_id  TEXT,
  created_at INTEGER NOT NULL,
  expires_at INTEGER NOT NULL,
  FOREIGN KEY (family_id) REFERENCES family(id),
  FOREIGN KEY (family_id, child_id) REFERENCES child(family_id, id),
  FOREIGN KEY (family_id, device_id) REFERENCES device(family_id, id),
  CHECK (
    (role = 'student' AND family_id IS NOT NULL AND child_id IS NOT NULL AND device_id IS NOT NULL)
    OR (role IN ('parent', 'parent-recovery') AND family_id IS NOT NULL AND child_id IS NULL)
    OR (role IN ('operator', 'operator-recovery') AND family_id IS NULL AND child_id IS NULL AND device_id IS NULL)
  )
);
CREATE INDEX session_device ON session(device_id);
CREATE INDEX session_family ON session(family_id);

-- A challenge states what it is for and, where one is known, which account it is for.
CREATE TABLE challenge (
  id            TEXT    PRIMARY KEY,
  purpose       TEXT    NOT NULL CHECK (purpose IN ('signup', 'register', 'login', 'login-legacy', 'operator-setup', 'operator-login', 'operator-register')),
  challenge     TEXT    NOT NULL,
  bound_session TEXT,                                         -- the session that may finish a 'register'
  family_id     TEXT    REFERENCES family(id),                -- the account, for 'register' and 'login-legacy'
  data          TEXT,
  address_hash  TEXT,                                         -- who started a sign-up (for limits)
  created_at    INTEGER NOT NULL,
  expires_at    INTEGER NOT NULL,
  used_at       INTEGER
);
CREATE INDEX challenge_signup ON challenge(purpose, created_at);

-- Families created, for the sign-up limits. Not linked to the family it counted.
CREATE TABLE signup_log (
  id           INTEGER PRIMARY KEY AUTOINCREMENT,
  address_hash TEXT    NOT NULL,
  at           INTEGER NOT NULL
);
CREATE INDEX signup_log_at ON signup_log(at);

CREATE TABLE setting (
  key   TEXT PRIMARY KEY,
  value TEXT NOT NULL
);
-- Sign-up is off until the operator turns it on, on a new and on an upgraded installation alike.
INSERT INTO setting (key, value) VALUES ('signup_open', '0');

CREATE TABLE audit_event (
  id        INTEGER PRIMARY KEY AUTOINCREMENT,
  family_id TEXT,                                             -- NULL: operator or signed-out event
  at        INTEGER NOT NULL,
  event     TEXT    NOT NULL,
  role      TEXT,
  device_id TEXT,
  detail    TEXT
);
CREATE INDEX audit_event_family ON audit_event(family_id, id);

-- ---- 3. lesson packs: private to a family until the library (F2) ------------------------------------
CREATE TABLE pack_version (
  family_id   TEXT    NOT NULL REFERENCES family(id),
  pack_id     TEXT    NOT NULL,
  version     INTEGER NOT NULL CHECK (version >= 1),
  standard    TEXT    NOT NULL,
  title       TEXT    NOT NULL,
  state       TEXT    NOT NULL CHECK (state IN ('draft', 'approved', 'retired')),
  content     TEXT    NOT NULL,
  sha256      TEXT    NOT NULL,
  imported_at INTEGER NOT NULL,
  approved_at INTEGER,
  retired_at  INTEGER,
  PRIMARY KEY (family_id, pack_id, version),
  CHECK (state = 'draft' OR approved_at IS NOT NULL)
);

-- ---- 4. learning records: one child of one family ---------------------------------------------------
CREATE TABLE learning_session (
  family_id         TEXT    NOT NULL,
  child_id          TEXT    NOT NULL,
  id                TEXT    NOT NULL,                 -- chosen by the browser; unique per child
  pack_id           TEXT    NOT NULL,
  pack_version      INTEGER NOT NULL,
  pack_sha256       TEXT    NOT NULL,
  standard          TEXT    NOT NULL,
  stage             TEXT    NOT NULL CHECK (stage IN ('learn', 'guided', 'practice', 'mastery', 'review')),
  seed              TEXT    NOT NULL,
  required          INTEGER NOT NULL,
  device_id         TEXT    NOT NULL,
  status            TEXT    NOT NULL CHECK (status IN ('in-progress', 'completed')),
  started_at        INTEGER NOT NULL,
  completed_at      INTEGER,
  school_day        TEXT,
  completion_token  TEXT,
  first_try_correct INTEGER,
  percent           INTEGER,
  passed            INTEGER,
  counted           INTEGER,
  set_aside         INTEGER NOT NULL DEFAULT 0 CHECK (set_aside IN (0, 1)),
  started_day       TEXT,
  PRIMARY KEY (child_id, id),
  FOREIGN KEY (family_id, child_id) REFERENCES child(family_id, id),
  FOREIGN KEY (family_id, pack_id, pack_version) REFERENCES pack_version(family_id, pack_id, version),
  FOREIGN KEY (family_id, device_id) REFERENCES device(family_id, id),
  CHECK (status = 'in-progress' OR (completed_at IS NOT NULL AND school_day IS NOT NULL AND completion_token IS NOT NULL))
);

CREATE TABLE attempt (
  family_id     TEXT    NOT NULL,
  child_id      TEXT    NOT NULL,
  id            TEXT    NOT NULL,                     -- chosen by the browser; unique per child
  session_id    TEXT    NOT NULL,
  item_id       TEXT    NOT NULL,
  try_number    INTEGER NOT NULL CHECK (try_number >= 1),
  answer        TEXT    NOT NULL,
  client_at     INTEGER,
  received_at   INTEGER NOT NULL,
  correct       INTEGER NOT NULL CHECK (correct IN (0, 1)),
  assisted      INTEGER NOT NULL CHECK (assisted IN (0, 1)),
  score_bearing INTEGER NOT NULL CHECK (score_bearing IN (0, 1)),
  PRIMARY KEY (child_id, id),
  FOREIGN KEY (family_id, child_id) REFERENCES child(family_id, id),
  FOREIGN KEY (child_id, session_id) REFERENCES learning_session(child_id, id),
  UNIQUE (child_id, session_id, item_id, try_number),
  CHECK (score_bearing = (try_number = 1))
);

CREATE TABLE mastery_day (
  family_id  TEXT    NOT NULL,
  child_id   TEXT    NOT NULL,
  standard   TEXT    NOT NULL,
  school_day TEXT    NOT NULL,
  session_id TEXT    NOT NULL,
  percent    INTEGER NOT NULL,
  PRIMARY KEY (child_id, standard, school_day),
  FOREIGN KEY (family_id, child_id) REFERENCES child(family_id, id),
  FOREIGN KEY (child_id, session_id) REFERENCES learning_session(child_id, id)
);

CREATE TABLE mastery (
  family_id    TEXT    NOT NULL,
  child_id     TEXT    NOT NULL,
  standard     TEXT    NOT NULL,
  mastered_at  INTEGER NOT NULL,
  mastered_day TEXT    NOT NULL,
  session_id   TEXT    NOT NULL,
  PRIMARY KEY (child_id, standard),
  FOREIGN KEY (family_id, child_id) REFERENCES child(family_id, id),
  FOREIGN KEY (child_id, session_id) REFERENCES learning_session(child_id, id)
);

CREATE TABLE review_schedule (
  family_id       TEXT    NOT NULL,
  child_id        TEXT    NOT NULL,
  standard        TEXT    NOT NULL,
  due_day         TEXT    NOT NULL,
  step            INTEGER NOT NULL,
  updated_at      INTEGER NOT NULL,
  last_session_id TEXT,
  PRIMARY KEY (child_id, standard),
  FOREIGN KEY (family_id, child_id) REFERENCES child(family_id, id),
  FOREIGN KEY (child_id, last_session_id) REFERENCES learning_session(child_id, id)
);

CREATE TABLE activity_log (
  id           INTEGER PRIMARY KEY AUTOINCREMENT,
  family_id    TEXT    NOT NULL,
  child_id     TEXT    NOT NULL,
  session_id   TEXT    NOT NULL,
  school_day   TEXT    NOT NULL,
  standard     TEXT    NOT NULL,
  pack_id      TEXT    NOT NULL,
  pack_version INTEGER NOT NULL,
  title        TEXT    NOT NULL,
  stage        TEXT    NOT NULL,
  summary      TEXT    NOT NULL,
  minutes      INTEGER NOT NULL,
  created_at   INTEGER NOT NULL,
  UNIQUE (child_id, session_id),
  FOREIGN KEY (family_id, child_id) REFERENCES child(family_id, id),
  FOREIGN KEY (child_id, session_id) REFERENCES learning_session(child_id, id)
);

CREATE TABLE session_switch (
  family_id    TEXT    NOT NULL,
  child_id     TEXT    NOT NULL,
  id           TEXT    NOT NULL,                      -- chosen by the browser for one tap; unique per child
  pack_id      TEXT    NOT NULL,
  from_session TEXT,
  to_session   TEXT    NOT NULL,
  created_at   INTEGER NOT NULL,
  applied      INTEGER NOT NULL CHECK (applied = 1),
  PRIMARY KEY (child_id, id),
  FOREIGN KEY (family_id, child_id) REFERENCES child(family_id, id),
  FOREIGN KEY (child_id, from_session) REFERENCES learning_session(child_id, id),
  FOREIGN KEY (child_id, to_session) REFERENCES learning_session(child_id, id)
);

CREATE TABLE session_switch_refused (
  family_id  TEXT    NOT NULL,
  child_id   TEXT    NOT NULL,
  id         TEXT    NOT NULL,
  pack_id    TEXT    NOT NULL,
  created_at INTEGER NOT NULL,
  PRIMARY KEY (child_id, id),
  FOREIGN KEY (family_id, child_id) REFERENCES child(family_id, id)
);

-- ---- 5. carry the existing family over ----------------------------------------------------------------
INSERT INTO family (id, created_at, origin) SELECT lower(hex(randomblob(12))), created_at, 'migrated' FROM old_parent;
INSERT INTO parent (family_id, user_handle, recovery_hash, recovery_created_at, created_at)
  SELECT (SELECT id FROM family), user_handle, recovery_hash, recovery_created_at, created_at FROM old_parent;
INSERT INTO child (id, family_id, display_name, picture_hash, picture_salt, pictures_set_at, created_at)
  SELECT lower(hex(randomblob(12))), (SELECT id FROM family), display_name, picture_hash, picture_salt, pictures_set_at, (SELECT created_at FROM family) FROM old_student;
-- The local draft files are imported for this family from now on.
INSERT INTO setting (key, value) SELECT 'home_family', id FROM family;
-- Existing passkeys were made with residentKey "preferred": some may not be discoverable.
INSERT INTO passkey (id, owner, family_id, legacy, label, alg, public_jwk, sign_count, created_at, last_used_at)
  SELECT id, 'family', (SELECT id FROM family), 1, label, alg, public_jwk, sign_count, created_at, last_used_at FROM old_passkey ORDER BY rowid;
INSERT INTO device (id, family_id, token_hash, label, approved_at, revoked_at, last_seen_at)
  SELECT id, (SELECT id FROM family), token_hash, label, approved_at, revoked_at, last_seen_at FROM old_device ORDER BY rowid;
INSERT INTO audit_event (id, family_id, at, event, role, device_id, detail)
  SELECT id, (SELECT id FROM family), at, event, role, device_id, detail FROM old_audit_event ORDER BY id;
-- Packs with no family to own them (drafts imported before anyone was set up) are not kept; the
-- draft files are simply imported again.
INSERT INTO pack_version (family_id, pack_id, version, standard, title, state, content, sha256, imported_at, approved_at, retired_at)
  SELECT (SELECT id FROM family), pack_id, version, standard, title, state, content, sha256, imported_at, approved_at, retired_at
  FROM old_pack_version WHERE EXISTS (SELECT 1 FROM family) ORDER BY rowid;
INSERT INTO learning_session (family_id, child_id, id, pack_id, pack_version, pack_sha256, standard, stage, seed, required, device_id, status,
    started_at, completed_at, school_day, completion_token, first_try_correct, percent, passed, counted, set_aside, started_day)
  SELECT (SELECT id FROM family), (SELECT id FROM child), id, pack_id, pack_version, pack_sha256, standard, stage, seed, required, device_id, status,
    started_at, completed_at, school_day, completion_token, first_try_correct, percent, passed, counted, set_aside, started_day
  FROM old_learning_session ORDER BY rowid;
INSERT INTO attempt (family_id, child_id, id, session_id, item_id, try_number, answer, client_at, received_at, correct, assisted, score_bearing)
  SELECT (SELECT id FROM family), (SELECT id FROM child), id, session_id, item_id, try_number, answer, client_at, received_at, correct, assisted, score_bearing
  FROM old_attempt ORDER BY rowid;
INSERT INTO mastery_day (family_id, child_id, standard, school_day, session_id, percent)
  SELECT (SELECT id FROM family), (SELECT id FROM child), standard, school_day, session_id, percent FROM old_mastery_day ORDER BY rowid;
INSERT INTO mastery (family_id, child_id, standard, mastered_at, mastered_day, session_id)
  SELECT (SELECT id FROM family), (SELECT id FROM child), standard, mastered_at, mastered_day, session_id FROM old_mastery ORDER BY rowid;
INSERT INTO review_schedule (family_id, child_id, standard, due_day, step, updated_at, last_session_id)
  SELECT (SELECT id FROM family), (SELECT id FROM child), standard, due_day, step, updated_at, last_session_id FROM old_review_schedule ORDER BY rowid;
INSERT INTO activity_log (id, family_id, child_id, session_id, school_day, standard, pack_id, pack_version, title, stage, summary, minutes, created_at)
  SELECT id, (SELECT id FROM family), (SELECT id FROM child), session_id, school_day, standard, pack_id, pack_version, title, stage, summary, minutes, created_at
  FROM old_activity_log ORDER BY id;
INSERT INTO session_switch (family_id, child_id, id, pack_id, from_session, to_session, created_at, applied)
  SELECT (SELECT id FROM family), (SELECT id FROM child), id, pack_id, from_session, to_session, created_at, applied FROM old_session_switch ORDER BY rowid;
INSERT INTO session_switch_refused (family_id, child_id, id, pack_id, created_at)
  SELECT (SELECT id FROM family), (SELECT id FROM child), id, pack_id, created_at FROM old_session_switch_refused ORDER BY rowid;

-- Lockout counters were keyed for one family; they start again.
DELETE FROM throttle;

-- ---- 6. remove the old tables (children before parents) -------------------------------------------------
DROP TABLE old_session_switch_refused;
DROP TABLE old_session_switch;
DROP TABLE old_activity_log;
DROP TABLE old_review_schedule;
DROP TABLE old_mastery;
DROP TABLE old_mastery_day;
DROP TABLE old_attempt;
DROP TABLE old_learning_session;
DROP TABLE old_pack_version;
DROP TABLE old_session;
DROP TABLE old_challenge;
DROP TABLE old_device;
DROP TABLE old_passkey;
DROP TABLE old_student;
DROP TABLE old_parent;
DROP TABLE old_audit_event;

-- ---- 7. the rules that protect records, now per child ---------------------------------------------------
CREATE TRIGGER pack_version_content_frozen
BEFORE UPDATE ON pack_version
WHEN NEW.family_id <> OLD.family_id OR (OLD.state <> 'draft' AND (NEW.content <> OLD.content OR NEW.sha256 <> OLD.sha256 OR NEW.title <> OLD.title
  OR NEW.standard <> OLD.standard OR NEW.pack_id <> OLD.pack_id OR NEW.version <> OLD.version))
BEGIN SELECT RAISE(ABORT, 'an approved pack version cannot be changed'); END;

CREATE TRIGGER pack_version_state_forward
BEFORE UPDATE OF state ON pack_version
WHEN (OLD.state = 'approved' AND NEW.state = 'draft') OR (OLD.state = 'retired' AND NEW.state <> 'retired')
BEGIN SELECT RAISE(ABORT, 'a pack version only moves draft -> approved -> retired'); END;

CREATE TRIGGER pack_version_keep_history
BEFORE DELETE ON pack_version
WHEN OLD.state <> 'draft'
BEGIN SELECT RAISE(ABORT, 'an approved or retired pack version is never deleted'); END;

-- At most one OPEN session per lesson per child, and one unfinished session per step.
CREATE UNIQUE INDEX learning_session_one_open ON learning_session(child_id, pack_id) WHERE status = 'in-progress' AND set_aside = 0;
CREATE UNIQUE INDEX learning_session_one_unfinished_per_step ON learning_session(child_id, pack_id, stage) WHERE status = 'in-progress';
CREATE INDEX learning_session_checks_by_day ON learning_session(child_id, standard, stage, started_day);
CREATE INDEX learning_session_standard ON learning_session(child_id, standard, completed_at);
CREATE INDEX learning_session_family ON learning_session(family_id, started_at);
CREATE INDEX activity_log_day ON activity_log(family_id, school_day);

CREATE TRIGGER learning_session_final
BEFORE UPDATE ON learning_session
WHEN OLD.status = 'completed'
BEGIN SELECT RAISE(ABORT, 'a completed session cannot be changed'); END;

CREATE TRIGGER learning_session_owner_fixed
BEFORE UPDATE ON learning_session
WHEN NEW.family_id <> OLD.family_id OR NEW.child_id <> OLD.child_id OR NEW.id <> OLD.id
BEGIN SELECT RAISE(ABORT, 'a session cannot change owner'); END;

CREATE TRIGGER learning_session_completed_not_aside
BEFORE UPDATE ON learning_session
WHEN NEW.status = 'completed' AND NEW.set_aside <> 0
BEGIN SELECT RAISE(ABORT, 'a completed session is not set aside'); END;

CREATE TRIGGER attempt_no_update BEFORE UPDATE ON attempt BEGIN SELECT RAISE(ABORT, 'attempts are append-only'); END;
CREATE TRIGGER attempt_no_delete BEFORE DELETE ON attempt BEGIN SELECT RAISE(ABORT, 'attempts are append-only'); END;
-- An answer belongs to the same family as its session.
CREATE TRIGGER attempt_same_family BEFORE INSERT ON attempt
WHEN NOT EXISTS (SELECT 1 FROM learning_session WHERE child_id = NEW.child_id AND id = NEW.session_id AND family_id = NEW.family_id)
BEGIN SELECT RAISE(ABORT, 'an answer belongs to its session''s family'); END;

CREATE TRIGGER session_switch_no_update BEFORE UPDATE ON session_switch BEGIN SELECT RAISE(ABORT, 'switch records are append-only'); END;
CREATE TRIGGER session_switch_no_delete BEFORE DELETE ON session_switch BEGIN SELECT RAISE(ABORT, 'switch records are append-only'); END;
CREATE TRIGGER session_switch_refused_no_update BEFORE UPDATE ON session_switch_refused BEGIN SELECT RAISE(ABORT, 'switch records are append-only'); END;
CREATE TRIGGER session_switch_refused_no_delete BEFORE DELETE ON session_switch_refused BEGIN SELECT RAISE(ABORT, 'switch records are append-only'); END;

-- A switch id has exactly one outcome (migration 0005), now per child.
CREATE TRIGGER session_switch_not_after_refusal BEFORE INSERT ON session_switch
WHEN EXISTS (SELECT 1 FROM session_switch_refused WHERE child_id = NEW.child_id AND id = NEW.id)
BEGIN SELECT RAISE(ABORT, 'switch outcome constraint: this request was already refused'); END;

CREATE TRIGGER session_switch_refused_not_after_switch BEFORE INSERT ON session_switch_refused
WHEN EXISTS (SELECT 1 FROM session_switch WHERE child_id = NEW.child_id AND id = NEW.id)
BEGIN SELECT RAISE(IGNORE); END;
