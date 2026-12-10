-- Lesson format part L3b (docs/LESSON_FORMAT_L3.md section 4): a child's work on a worksheet.
--
--   * worksheet_try is every answer a child had checked (or, for written work, handed in), with the
--     server's marking. It is append-only: a try is never changed and never deleted. A try can be
--     added only while the lesson is given to that child, not stopped, and still released.
--   * worksheet_draft is what a child has typed for one question and not yet had checked. It can be
--     replaced and cleared; its revision only ever goes up, so an older save can never land on top
--     of a newer one. A draft is never deleted (a cleared draft holds no value).
--
-- No earlier table is changed. Earlier migration files are not edited.

CREATE TABLE worksheet_try (
  family_id   TEXT    NOT NULL,
  child_id    TEXT    NOT NULL,
  id          TEXT    NOT NULL,                       -- chosen by the browser for one press of the button
  lesson_id   TEXT    NOT NULL,
  version     INTEGER NOT NULL,
  sha256      TEXT    NOT NULL,                       -- the identity of the files the answer was marked against
  question_id TEXT    NOT NULL,
  try_number  INTEGER NOT NULL CHECK (try_number >= 1),
  answer      TEXT    NOT NULL,                       -- the answer as the server accepted it, JSON
  result      TEXT    NOT NULL CHECK (result IN ('right', 'wrong', 'kept')),   -- kept: written work, never marked
  detail      TEXT,                                   -- JSON: the boxes that were wrong, when there are several
  client_at   INTEGER,
  received_at INTEGER NOT NULL,
  PRIMARY KEY (child_id, id),
  UNIQUE (child_id, lesson_id, version, question_id, try_number),
  FOREIGN KEY (family_id, child_id) REFERENCES child(family_id, id),
  FOREIGN KEY (child_id, lesson_id, version) REFERENCES child_library_lesson(child_id, lesson_id, version)
);
CREATE INDEX worksheet_try_family ON worksheet_try(family_id, child_id, lesson_id, version);

CREATE TRIGGER worksheet_try_open_only
BEFORE INSERT ON worksheet_try
WHEN NOT EXISTS (SELECT 1 FROM child_library_lesson cl JOIN library_lesson l ON l.lesson_id = cl.lesson_id AND l.version = cl.version AND l.sha256 = cl.sha256
  WHERE cl.family_id = NEW.family_id AND cl.child_id = NEW.child_id AND cl.lesson_id = NEW.lesson_id AND cl.version = NEW.version AND cl.sha256 = NEW.sha256
    AND cl.state = 'approved' AND l.state = 'released')
BEGIN SELECT RAISE(ABORT, 'a try needs a lesson that this child has now, by its own identity'); END;
CREATE TRIGGER worksheet_try_no_update BEFORE UPDATE ON worksheet_try BEGIN SELECT RAISE(ABORT, 'tries are append-only'); END;
CREATE TRIGGER worksheet_try_no_delete BEFORE DELETE ON worksheet_try BEGIN SELECT RAISE(ABORT, 'tries are append-only'); END;

CREATE TABLE worksheet_draft (
  family_id   TEXT    NOT NULL,
  child_id    TEXT    NOT NULL,
  lesson_id   TEXT    NOT NULL,
  version     INTEGER NOT NULL,
  question_id TEXT    NOT NULL,
  value       TEXT,                                   -- what is typed, JSON; NULL once cleared
  revision    INTEGER NOT NULL CHECK (revision >= 1),
  saved_at    INTEGER NOT NULL,
  PRIMARY KEY (child_id, lesson_id, version, question_id),
  FOREIGN KEY (family_id, child_id) REFERENCES child(family_id, id),
  FOREIGN KEY (child_id, lesson_id, version) REFERENCES child_library_lesson(child_id, lesson_id, version)
);

CREATE TRIGGER worksheet_draft_forward
BEFORE UPDATE ON worksheet_draft
WHEN NEW.revision <= OLD.revision OR NEW.family_id IS NOT OLD.family_id OR NEW.child_id IS NOT OLD.child_id
  OR NEW.lesson_id IS NOT OLD.lesson_id OR NEW.version IS NOT OLD.version OR NEW.question_id IS NOT OLD.question_id
BEGIN SELECT RAISE(ABORT, 'a draft keeps its owner and question, and its revision only goes up'); END;
CREATE TRIGGER worksheet_draft_keep BEFORE DELETE ON worksheet_draft BEGIN SELECT RAISE(ABORT, 'a draft is cleared, never deleted'); END;
