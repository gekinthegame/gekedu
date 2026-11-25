-- Phase 2b slice 0, audit finding S0-F1: every request to start, return, or switch that carries a
-- switch id gets one recorded outcome, so sending it again can only ever describe that outcome.
--
-- session_switch (migration 0003) records a request that ended with a session being handed back:
-- one that changed something, and also one that changed nothing because its destination was already
-- open or because another request for the same step got there first. This table records a request
-- that was refused. A refused request sent again is refused again, whatever has changed since: an
-- old tap never takes effect late.
CREATE TABLE session_switch_refused (
  id         TEXT    PRIMARY KEY,
  pack_id    TEXT    NOT NULL,
  created_at INTEGER NOT NULL
);
CREATE TRIGGER session_switch_refused_no_update BEFORE UPDATE ON session_switch_refused BEGIN SELECT RAISE(ABORT, 'switch records are append-only'); END;
CREATE TRIGGER session_switch_refused_no_delete BEFORE DELETE ON session_switch_refused BEGIN SELECT RAISE(ABORT, 'switch records are append-only'); END;
