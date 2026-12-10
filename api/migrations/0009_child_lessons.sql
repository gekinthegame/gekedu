-- Lesson format part L3a (docs/LESSON_FORMAT_L3.md): a parent gives a released lesson version in
-- the new format to a child, and may stop it and bring it back.
--
--   * a child_library_lesson row is one lesson version for one child of one family, with the
--     identity (SHA-256) of the files the parent read about;
--   * a row can be made only for a version that is released with exactly that identity, and can be
--     brought back only while that version is still released;
--   * a row never changes owner, lesson, version or identity, and is never deleted.
--
-- No earlier table is changed. Earlier migration files are not edited.

CREATE TABLE child_library_lesson (
  family_id   TEXT    NOT NULL,
  child_id    TEXT    NOT NULL,
  lesson_id   TEXT    NOT NULL,
  version     INTEGER NOT NULL,
  sha256      TEXT    NOT NULL,                       -- the identity of the files that were given
  state       TEXT    NOT NULL CHECK (state IN ('approved', 'stopped')),
  approved_at INTEGER NOT NULL,
  changed_at  INTEGER NOT NULL,
  change_id   TEXT    NOT NULL,                       -- written by each change; guards its record entry
  PRIMARY KEY (child_id, lesson_id, version),
  FOREIGN KEY (family_id, child_id) REFERENCES child(family_id, id),
  FOREIGN KEY (lesson_id, version) REFERENCES library_lesson(lesson_id, version)
);
CREATE INDEX child_library_lesson_family ON child_library_lesson(family_id, lesson_id, version);

CREATE TRIGGER child_library_lesson_released_only
BEFORE INSERT ON child_library_lesson
WHEN NOT EXISTS (SELECT 1 FROM library_lesson l WHERE l.lesson_id = NEW.lesson_id AND l.version = NEW.version AND l.sha256 = NEW.sha256 AND l.state = 'released')
BEGIN SELECT RAISE(ABORT, 'only a released lesson version, by its own identity, can be given to a child'); END;

CREATE TRIGGER child_library_lesson_back_released_only
BEFORE UPDATE ON child_library_lesson
WHEN NEW.state = 'approved' AND OLD.state = 'stopped'
  AND NOT EXISTS (SELECT 1 FROM library_lesson l WHERE l.lesson_id = OLD.lesson_id AND l.version = OLD.version AND l.sha256 = OLD.sha256 AND l.state = 'released')
BEGIN SELECT RAISE(ABORT, 'a lesson version that is no longer released cannot be brought back'); END;

CREATE TRIGGER child_library_lesson_owner_fixed
BEFORE UPDATE ON child_library_lesson
WHEN NEW.family_id IS NOT OLD.family_id OR NEW.child_id IS NOT OLD.child_id OR NEW.lesson_id IS NOT OLD.lesson_id
  OR NEW.version IS NOT OLD.version OR NEW.sha256 IS NOT OLD.sha256 OR NEW.approved_at IS NOT OLD.approved_at
BEGIN SELECT RAISE(ABORT, 'a child''s lesson cannot change owner, version or identity'); END;

CREATE TRIGGER child_library_lesson_keep_history
BEFORE DELETE ON child_library_lesson
BEGIN SELECT RAISE(ABORT, 'a child''s lesson is never deleted'); END;
