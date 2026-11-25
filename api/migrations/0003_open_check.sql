-- Phase 2b slice 0: the mastery check can be started at any time, and unfinished work can be set
-- aside and returned to. Migration 0002 is not edited; nothing here rewrites or copies existing rows.
--
-- A session that is not completed is "unfinished". An unfinished session is either the one open
-- piece of work for its lesson (set_aside = 0) or set aside (set_aside = 1). Both keep
-- status = 'in-progress', so every existing rule about unfinished sessions (answers are accepted,
-- completion is allowed, a completed result is final) applies to set-aside work unchanged.

ALTER TABLE learning_session ADD COLUMN set_aside INTEGER NOT NULL DEFAULT 0 CHECK (set_aside IN (0, 1));
-- The school day on which the server created the session. Empty for sessions created before this
-- migration; for those, the day a check was completed stands in when tries are counted.
ALTER TABLE learning_session ADD COLUMN started_day TEXT;

-- At most one OPEN session per lesson ("Keep going" always returns to the same work) ...
DROP INDEX learning_session_one_open;
CREATE UNIQUE INDEX learning_session_one_open ON learning_session(pack_id) WHERE status = 'in-progress' AND set_aside = 0;
-- ... and at most one unfinished session per step of a lesson, so setting work aside can never be
-- used to collect fresh copies of a step (in particular, fresh questions for a check).
CREATE UNIQUE INDEX learning_session_one_unfinished_per_step ON learning_session(pack_id, stage) WHERE status = 'in-progress';
CREATE INDEX learning_session_checks_by_day ON learning_session(standard, stage, started_day);

CREATE TRIGGER learning_session_completed_not_aside
BEFORE UPDATE ON learning_session
WHEN NEW.status = 'completed' AND NEW.set_aside <> 0
BEGIN SELECT RAISE(ABORT, 'a completed session is not set aside'); END;

-- One row per start, return, or switch that took effect. It does two jobs:
--   * `applied` must be 1, and is computed inside the same atomic write as "is the destination now
--     the open session?". If it is not, this insert fails and the whole write is undone, so a
--     switch either fully happens or leaves everything as it was.
--   * the id is chosen by the browser for one tap. Sending that request again finds this row and
--     changes nothing, so an old request can never undo a later switch.
CREATE TABLE session_switch (
  id           TEXT    PRIMARY KEY,
  pack_id      TEXT    NOT NULL,
  from_session TEXT    REFERENCES learning_session(id),   -- the session that was set aside, if any
  to_session   TEXT    NOT NULL REFERENCES learning_session(id),
  created_at   INTEGER NOT NULL,
  applied      INTEGER NOT NULL CHECK (applied = 1)
);
CREATE TRIGGER session_switch_no_update BEFORE UPDATE ON session_switch BEGIN SELECT RAISE(ABORT, 'switch records are append-only'); END;
CREATE TRIGGER session_switch_no_delete BEFORE DELETE ON session_switch BEGIN SELECT RAISE(ABORT, 'switch records are append-only'); END;
