-- AG-11 Data safety (DS-1 through DS-6):
--   * Pinned legacy owner on family (`legacy_owner_child_id`, `legacy_owner_retired`) so deleting
--     the child that existed before F1 permanently ends adoption of unlabelled browser work.
--   * Scoped, transaction-only `deletion_auth` table so all 13 delete guards remain active outside
--     and across targets/families while allowing authorized child or family erasure inside one batch.
--   * Dedicated `delete_challenge` table for bound passkey reauthentication on destructive actions.
--   * Structured `audit_event.child_id` and delayed-write triggers (`audit_event_target_exists`,
--     `game_preview_sitting_parent_family_exists`) so deleted children/families never gain orphan rows.
--   * One-way retirement on `approval_request` (`retired_at`) so anti-replay holds without leaking
--     a deleted child's digest or pair count while preserving surviving sibling approvals.

PRAGMA defer_foreign_keys = ON;

-- ---- 1. Pinned legacy owner on family (DS-1) ---------------------------------------------------------
ALTER TABLE family ADD COLUMN legacy_owner_child_id TEXT;
ALTER TABLE family ADD COLUMN legacy_owner_retired INTEGER NOT NULL DEFAULT 0 CHECK (legacy_owner_retired IN (0, 1));

UPDATE family SET legacy_owner_child_id = NULL, legacy_owner_retired = 1 WHERE origin = 'signup';
UPDATE family
   SET legacy_owner_child_id = (SELECT id FROM child WHERE family_id = family.id ORDER BY created_at, rowid LIMIT 1)
 WHERE origin = 'migrated';
UPDATE family SET legacy_owner_retired = 1 WHERE origin = 'migrated' AND legacy_owner_child_id IS NULL;

CREATE TRIGGER family_legacy_owner_guard
BEFORE UPDATE ON family
WHEN (OLD.legacy_owner_retired = 1 AND (NEW.legacy_owner_retired <> 1 OR NEW.legacy_owner_child_id IS NOT NULL))
  OR (OLD.legacy_owner_child_id IS NOT NULL AND NEW.legacy_owner_child_id IS NOT NULL AND NEW.legacy_owner_child_id IS NOT OLD.legacy_owner_child_id)
  OR (OLD.legacy_owner_child_id IS NULL AND NEW.legacy_owner_child_id IS NOT NULL)
  OR (NEW.legacy_owner_retired = 1 AND NEW.legacy_owner_child_id IS NOT NULL)
  OR (OLD.legacy_owner_child_id IS NOT NULL AND NEW.legacy_owner_child_id IS NULL AND NEW.legacy_owner_retired <> 1)
BEGIN
  SELECT RAISE(ABORT, 'legacy owner child cannot be reassigned or un-retired');
END;

-- ---- 2. Transaction-only deletion authorization (DS-2) ---------------------------------------------
CREATE TABLE deletion_auth (
  id        INTEGER PRIMARY KEY CHECK (id = 1),
  kind      TEXT    NOT NULL CHECK (kind IN ('child', 'family')),
  family_id TEXT    NOT NULL,
  child_id  TEXT,
  CHECK ((kind = 'child' AND child_id IS NOT NULL) OR (kind = 'family' AND child_id IS NULL))
);

CREATE TABLE deletion_ledger_meta (
  id              INTEGER PRIMARY KEY CHECK (id = 1),
  manifest_id     TEXT    NOT NULL,
  committed_count INTEGER NOT NULL DEFAULT 0 CHECK (committed_count >= 0),
  last_op_id      TEXT
);

-- ---- 3. Bound passkey reauthentication challenges for destructive actions (DS-4) -------------------
CREATE TABLE delete_challenge (
  id            TEXT    PRIMARY KEY,
  action        TEXT    NOT NULL CHECK (action IN ('child-delete', 'family-delete')),
  family_id     TEXT    NOT NULL REFERENCES family(id),
  child_id      TEXT,
  target_name   TEXT    NOT NULL,
  bound_session TEXT    NOT NULL,
  challenge     TEXT    NOT NULL,
  legacy_ids    TEXT,
  created_at    INTEGER NOT NULL,
  expires_at    INTEGER NOT NULL,
  used_at       INTEGER,
  CHECK ((action = 'child-delete' AND child_id IS NOT NULL) OR (action = 'family-delete' AND child_id IS NULL))
);
CREATE INDEX delete_challenge_family ON delete_challenge(family_id, expires_at);

CREATE TRIGGER delete_challenge_target_exists
BEFORE INSERT ON delete_challenge
WHEN NEW.action = 'child-delete'
  AND NOT EXISTS (
    SELECT 1 FROM child
     WHERE family_id = NEW.family_id AND id = NEW.child_id AND display_name = NEW.target_name
  )
BEGIN
  SELECT RAISE(ABORT, 'delete challenge target does not exist');
END;

-- ---- 4. Structured child ownership on audit_event & delayed-write guards (DS-3) --------------------
ALTER TABLE audit_event ADD COLUMN child_id TEXT;
CREATE INDEX audit_event_family_child ON audit_event(family_id, child_id);

CREATE TRIGGER audit_event_target_exists
BEFORE INSERT ON audit_event
WHEN (NEW.family_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM family WHERE id = NEW.family_id))
  OR (NEW.child_id IS NOT NULL AND (NEW.family_id IS NULL OR NOT EXISTS (SELECT 1 FROM child WHERE family_id = NEW.family_id AND id = NEW.child_id)))
BEGIN
  SELECT RAISE(ABORT, 'audit event target does not exist');
END;

CREATE TRIGGER game_preview_sitting_parent_family_exists
BEFORE INSERT ON game_preview_sitting
WHEN NEW.actor_role = 'parent' AND NOT EXISTS (SELECT 1 FROM family WHERE id = NEW.actor_id)
BEGIN
  SELECT RAISE(ABORT, 'parent preview family does not exist');
END;

-- ---- 5. Approval request retirement (DS-3) ---------------------------------------------------------
DROP TRIGGER approval_request_no_update;
DROP TRIGGER approval_request_no_delete;

CREATE TABLE approval_request_before_0016 AS
  SELECT family_id, id, created_at, pairs, payload_sha256, applied FROM approval_request;
DROP TABLE approval_request;

CREATE TABLE approval_request (
  family_id      TEXT    NOT NULL REFERENCES family(id),
  id             TEXT    NOT NULL,
  created_at     INTEGER NOT NULL,
  pairs          INTEGER NOT NULL,
  payload_sha256 TEXT    NOT NULL,
  applied        INTEGER NOT NULL CHECK (applied = 1),
  retired_at     INTEGER,
  PRIMARY KEY (family_id, id),
  CHECK ((retired_at IS NULL AND pairs >= 1 AND payload_sha256 <> 'retired')
      OR (retired_at IS NOT NULL AND pairs = 0 AND payload_sha256 = 'retired'))
);

INSERT INTO approval_request (family_id, id, created_at, pairs, payload_sha256, applied, retired_at)
  SELECT family_id, id, created_at, pairs, payload_sha256, applied, NULL FROM approval_request_before_0016;
DROP TABLE approval_request_before_0016;

CREATE TRIGGER approval_request_retire_only
BEFORE UPDATE ON approval_request
WHEN NOT (
  OLD.retired_at IS NULL AND NEW.retired_at IS NOT NULL
  AND NEW.family_id = OLD.family_id AND NEW.id = OLD.id
  AND NEW.created_at = OLD.created_at AND NEW.applied = OLD.applied
  AND NEW.pairs = 0 AND NEW.payload_sha256 = 'retired'
  AND EXISTS (
    SELECT 1 FROM deletion_auth a JOIN approval_request_pair p
      ON p.family_id = a.family_id AND p.child_id = a.child_id
    WHERE a.id = 1 AND a.kind = 'child' AND a.family_id = OLD.family_id AND p.request_id = OLD.id
  )
)
BEGIN
  SELECT RAISE(ABORT, 'approval requests are append-only');
END;

CREATE TRIGGER approval_request_no_delete
BEFORE DELETE ON approval_request
WHEN NOT EXISTS (SELECT 1 FROM deletion_auth a WHERE a.id = 1 AND a.kind = 'family' AND a.family_id = OLD.family_id)
BEGIN
  SELECT RAISE(ABORT, 'approval requests are append-only');
END;

-- ---- 6. Remaining 12 scoped delete guards (13 total with approval_request_no_delete) ---------------
DROP TRIGGER attempt_no_delete;
CREATE TRIGGER attempt_no_delete
BEFORE DELETE ON attempt
WHEN NOT EXISTS (SELECT 1 FROM deletion_auth a WHERE a.id = 1 AND a.family_id = OLD.family_id AND (a.kind = 'family' OR (a.kind = 'child' AND a.child_id = OLD.child_id)))
BEGIN SELECT RAISE(ABORT, 'attempts are append-only'); END;

DROP TRIGGER session_switch_no_delete;
CREATE TRIGGER session_switch_no_delete
BEFORE DELETE ON session_switch
WHEN NOT EXISTS (SELECT 1 FROM deletion_auth a WHERE a.id = 1 AND a.family_id = OLD.family_id AND (a.kind = 'family' OR (a.kind = 'child' AND a.child_id = OLD.child_id)))
BEGIN SELECT RAISE(ABORT, 'switch records are append-only'); END;

DROP TRIGGER session_switch_refused_no_delete;
CREATE TRIGGER session_switch_refused_no_delete
BEFORE DELETE ON session_switch_refused
WHEN NOT EXISTS (SELECT 1 FROM deletion_auth a WHERE a.id = 1 AND a.family_id = OLD.family_id AND (a.kind = 'family' OR (a.kind = 'child' AND a.child_id = OLD.child_id)))
BEGIN SELECT RAISE(ABORT, 'switch records are append-only'); END;

DROP TRIGGER child_lesson_keep_history;
CREATE TRIGGER child_lesson_keep_history
BEFORE DELETE ON child_lesson
WHEN NOT EXISTS (SELECT 1 FROM deletion_auth a WHERE a.id = 1 AND a.family_id = OLD.family_id AND (a.kind = 'family' OR (a.kind = 'child' AND a.child_id = OLD.child_id)))
BEGIN SELECT RAISE(ABORT, 'a child''s lesson is never deleted'); END;

DROP TRIGGER child_library_lesson_keep_history;
CREATE TRIGGER child_library_lesson_keep_history
BEFORE DELETE ON child_library_lesson
WHEN NOT EXISTS (SELECT 1 FROM deletion_auth a WHERE a.id = 1 AND a.family_id = OLD.family_id AND (a.kind = 'family' OR (a.kind = 'child' AND a.child_id = OLD.child_id)))
BEGIN SELECT RAISE(ABORT, 'a child''s lesson is never deleted'); END;

DROP TRIGGER child_lesson_game_keep;
CREATE TRIGGER child_lesson_game_keep
BEFORE DELETE ON child_lesson_game
WHEN NOT EXISTS (SELECT 1 FROM deletion_auth a WHERE a.id = 1 AND a.family_id = OLD.family_id AND (a.kind = 'family' OR (a.kind = 'child' AND a.child_id = OLD.child_id)))
BEGIN SELECT RAISE(ABORT, 'a child''s choice of game is never deleted'); END;

DROP TRIGGER worksheet_try_no_delete;
CREATE TRIGGER worksheet_try_no_delete
BEFORE DELETE ON worksheet_try
WHEN NOT EXISTS (SELECT 1 FROM deletion_auth a WHERE a.id = 1 AND a.family_id = OLD.family_id AND (a.kind = 'family' OR (a.kind = 'child' AND a.child_id = OLD.child_id)))
BEGIN SELECT RAISE(ABORT, 'tries are append-only'); END;

DROP TRIGGER worksheet_draft_keep;
CREATE TRIGGER worksheet_draft_keep
BEFORE DELETE ON worksheet_draft
WHEN NOT EXISTS (SELECT 1 FROM deletion_auth a WHERE a.id = 1 AND a.family_id = OLD.family_id AND (a.kind = 'family' OR (a.kind = 'child' AND a.child_id = OLD.child_id)))
BEGIN SELECT RAISE(ABORT, 'a draft is cleared, never deleted'); END;

DROP TRIGGER record_entry_keep;
CREATE TRIGGER record_entry_keep
BEFORE DELETE ON record_entry
WHEN NOT EXISTS (SELECT 1 FROM deletion_auth a WHERE a.id = 1 AND a.family_id = OLD.family_id AND (a.kind = 'family' OR (a.kind = 'child' AND a.child_id = OLD.child_id)))
BEGIN SELECT RAISE(ABORT, 'an entry is emptied, never deleted'); END;

DROP TRIGGER approval_request_pair_no_delete;
CREATE TRIGGER approval_request_pair_no_delete
BEFORE DELETE ON approval_request_pair
WHEN NOT EXISTS (SELECT 1 FROM deletion_auth a WHERE a.id = 1 AND a.family_id = OLD.family_id AND (a.kind = 'family' OR (a.kind = 'child' AND a.child_id = OLD.child_id)))
BEGIN SELECT RAISE(ABORT, 'approval requests are append-only'); END;

DROP TRIGGER pack_version_keep_history;
CREATE TRIGGER pack_version_keep_history
BEFORE DELETE ON pack_version
WHEN NOT EXISTS (SELECT 1 FROM deletion_auth a WHERE a.id = 1 AND a.kind = 'family' AND a.family_id = OLD.family_id)
BEGIN SELECT RAISE(ABORT, 'a family''s pack version is never deleted'); END;

DROP TRIGGER game_preview_try_no_delete;
CREATE TRIGGER game_preview_try_no_delete
BEFORE DELETE ON game_preview_try
WHEN NOT EXISTS (
  SELECT 1 FROM deletion_auth a JOIN game_preview_sitting s ON s.id = OLD.sitting_id
  WHERE a.id = 1 AND a.kind = 'family' AND s.actor_role = 'parent' AND s.actor_id = a.family_id
)
BEGIN SELECT RAISE(ABORT, 'preview tries cannot be deleted'); END;
