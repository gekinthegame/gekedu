-- The parent's own entries in a child's learning record (docs/LEARNING_RECORD.md section 4.1).
--
--   * An entry is written, changed and removed by a parent. Its revision only goes up, and a removed
--     entry stays removed: its words are emptied in the same write, and only the id, the child, the
--     revision and the stamps stay, so a request that comes late cannot bring it back.
--   * created_at is when it was written. It never changes, whatever day the entry is about.
--   * 'paper' is a worksheet done on paper, written down by the parent. 'worksheet' is one of the application's own.
--   * An entry with a lesson holds the titles of the readings used on that day's worksheet.
--
-- record_zone holds the school's time zone (section 3.1): with another one, work that was done would
-- move to another day. The local server notes it in the transaction of this migration, the hosted one
-- before it answers its first request.
--
-- No earlier table is changed. The lines of worksheets are worked out from worksheet_try and are not stored.
CREATE TABLE record_entry (
  family_id   TEXT    NOT NULL,
  child_id    TEXT    NOT NULL,
  id          TEXT    NOT NULL,                       -- chosen by the browser
  day         TEXT,                                   -- the day it is about
  kind        TEXT    CHECK (kind IN ('reading', 'writing', 'paper', 'hands-on', 'lab', 'art', 'pe', 'outing', 'other', 'worksheet')),
  title       TEXT,
  subject     TEXT,
  minutes     INTEGER CHECK (minutes BETWEEN 1 AND 1440),
  readings    TEXT,                                   -- titles of readings, a JSON list
  note        TEXT,
  lesson_id   TEXT,
  version     INTEGER,
  revision    INTEGER NOT NULL CHECK (revision >= 1),
  created_at  INTEGER NOT NULL,
  changed_at  INTEGER,
  removed_at  INTEGER,
  PRIMARY KEY (child_id, id),
  FOREIGN KEY (family_id, child_id) REFERENCES child(family_id, id),
  FOREIGN KEY (child_id, lesson_id, version) REFERENCES child_library_lesson(child_id, lesson_id, version),
  CHECK (removed_at IS NOT NULL OR (day IS NOT NULL AND kind IS NOT NULL AND readings IS NOT NULL)),
  CHECK (removed_at IS NOT NULL OR (kind = 'worksheet') = (lesson_id IS NOT NULL AND version IS NOT NULL)),
  CHECK (removed_at IS NOT NULL OR kind = 'worksheet' OR title IS NOT NULL),
  CHECK (removed_at IS NULL OR (day IS NULL AND kind IS NULL AND title IS NULL AND subject IS NULL AND minutes IS NULL
    AND readings IS NULL AND note IS NULL AND lesson_id IS NULL AND version IS NULL))
);
CREATE INDEX record_entry_day ON record_entry(family_id, child_id, day);
-- One set of reading titles for one worksheet on one day.
CREATE UNIQUE INDEX record_entry_worksheet ON record_entry(child_id, lesson_id, version, day) WHERE kind = 'worksheet';

CREATE TABLE record_zone (
  id   INTEGER PRIMARY KEY CHECK (id = 1),
  zone TEXT    NOT NULL
);

CREATE TRIGGER record_entry_forward
BEFORE UPDATE ON record_entry
WHEN OLD.removed_at IS NOT NULL OR NEW.revision <= OLD.revision OR NEW.family_id IS NOT OLD.family_id OR NEW.child_id IS NOT OLD.child_id
  OR NEW.id IS NOT OLD.id OR NEW.created_at IS NOT OLD.created_at
BEGIN SELECT RAISE(ABORT, 'an entry keeps its owner and the day it was written, its revision only goes up, and a removed one stays removed'); END;
CREATE TRIGGER record_entry_keep BEFORE DELETE ON record_entry BEGIN SELECT RAISE(ABORT, 'an entry is emptied, never deleted'); END;
