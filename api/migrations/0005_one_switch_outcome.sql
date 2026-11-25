-- Phase 2b slice 0, re-audit of finding S0-F1: a switch id has exactly one outcome.
--
-- session_switch (0003) and session_switch_refused (0004) each allow an id once, but nothing
-- stopped the same id from appearing in both. Two copies of one request could overlap: one was
-- refused and acknowledged, the other was still waiting to write and was then carried out.
--
-- The database now decides, at the moment of writing, which outcome an id gets:
--
--   * Recording a switch for an id that was already refused fails. The failure undoes the whole
--     write it is part of, so no session is created, set aside, or brought forward, and no try is
--     used. The request is then answered with the recorded refusal.
--   * Recording a refusal for an id that was already answered with a session does nothing. The
--     request is then answered with that session.
--
-- The first message contains the word "constraint" on purpose: the API treats it like any other
-- lost race (see `attempt` in api/src/learning.js).
CREATE TRIGGER session_switch_not_after_refusal BEFORE INSERT ON session_switch
WHEN EXISTS (SELECT 1 FROM session_switch_refused WHERE id = NEW.id)
BEGIN SELECT RAISE(ABORT, 'switch outcome constraint: this request was already refused'); END;

CREATE TRIGGER session_switch_refused_not_after_switch BEFORE INSERT ON session_switch_refused
WHEN EXISTS (SELECT 1 FROM session_switch WHERE id = NEW.id)
BEGIN SELECT RAISE(IGNORE); END;
