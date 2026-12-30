-- Lesson Format 2 (docs/handoffs/claude-story-format-v2-spec, claude-story-p2-arch-notes-v2):
-- narrated stories.
--
--   * story_voice_pack is one recording of one story of one lesson version in one voice: which
--     clip says which approved words, and the SHA-256 of each clip's MP3. It belongs to the lesson
--     library, not to a family. A voice may have several revisions; at most one is released at a
--     time. The MP3 bytes themselves are kept outside the database, under their own SHA-256.
--   * story_progress is where one child is in one story (owner decision Q7).
--   * story_scene_tries is how many times one child has answered one scene's question. It holds
--     counts only: no answer a child gave is kept. Nothing here is read by mastery, by a check or
--     by the learning record; every row says kind 'story' and can say nothing else.
--
-- No earlier table is changed. Earlier migration files are not edited.

CREATE TABLE story_voice_pack (
  lesson_id     TEXT    NOT NULL,
  version       INTEGER NOT NULL,
  lesson_sha256 TEXT    NOT NULL,                     -- the identity of the lesson files this was recorded for
  story_id      TEXT    NOT NULL,
  voice_id      TEXT    NOT NULL,
  revision      INTEGER NOT NULL CHECK (revision >= 1),
  state         TEXT    NOT NULL CHECK (state IN ('draft', 'released', 'withdrawn')),
  display_name  TEXT    NOT NULL,
  listened_by   TEXT,                                 -- who heard the whole story in this voice; needed to release
  listened_on   TEXT,
  clips         TEXT    NOT NULL,                     -- JSON: [{ clipId, script, spokenText, sha256, bytes, durationMs }]
  signature     TEXT    NOT NULL,                     -- Ed25519 over the pack's canonical form
  ingested_at   INTEGER NOT NULL,
  released_at   INTEGER,
  withdrawn_at  INTEGER,
  PRIMARY KEY (lesson_id, version, story_id, voice_id, revision),
  FOREIGN KEY (lesson_id, version) REFERENCES library_lesson(lesson_id, version)
);
CREATE UNIQUE INDEX story_voice_pack_one_released ON story_voice_pack(lesson_id, version, story_id, voice_id) WHERE state = 'released';

CREATE TRIGGER story_voice_pack_frozen
BEFORE UPDATE ON story_voice_pack
WHEN NEW.lesson_id IS NOT OLD.lesson_id OR NEW.version IS NOT OLD.version OR NEW.lesson_sha256 IS NOT OLD.lesson_sha256
  OR NEW.story_id IS NOT OLD.story_id OR NEW.voice_id IS NOT OLD.voice_id OR NEW.revision IS NOT OLD.revision
  OR NEW.clips IS NOT OLD.clips OR NEW.signature IS NOT OLD.signature OR NEW.display_name IS NOT OLD.display_name
  OR NEW.ingested_at IS NOT OLD.ingested_at
BEGIN SELECT RAISE(ABORT, 'a voice pack revision never changes; a new recording is a new revision'); END;

CREATE TRIGGER story_voice_pack_forward
BEFORE UPDATE OF state ON story_voice_pack
WHEN NOT ((OLD.state = 'draft' AND NEW.state IN ('draft', 'released', 'withdrawn')) OR (OLD.state = 'released' AND NEW.state IN ('released', 'withdrawn')) OR (OLD.state = 'withdrawn' AND NEW.state = 'withdrawn'))
BEGIN SELECT RAISE(ABORT, 'a voice pack goes from draft to released to withdrawn, never back'); END;

CREATE TRIGGER story_voice_pack_release_heard
BEFORE UPDATE OF state ON story_voice_pack
WHEN NEW.state = 'released' AND OLD.state = 'draft' AND (
  NEW.listened_by IS NULL OR NEW.listened_by = '' OR NEW.listened_on IS NULL
  OR NOT EXISTS (SELECT 1 FROM library_lesson l WHERE l.lesson_id = NEW.lesson_id AND l.version = NEW.version AND l.sha256 = NEW.lesson_sha256 AND l.state IN ('draft', 'released')))
BEGIN SELECT RAISE(ABORT, 'a voice pack is released only after a person has listened to it, for the lesson files it was recorded for'); END;

CREATE TRIGGER story_voice_pack_keep BEFORE DELETE ON story_voice_pack BEGIN SELECT RAISE(ABORT, 'a voice pack is withdrawn, never deleted'); END;

CREATE TABLE story_progress (
  family_id      TEXT    NOT NULL,
  child_id       TEXT    NOT NULL,
  lesson_id      TEXT    NOT NULL,
  version        INTEGER NOT NULL,
  sha256         TEXT    NOT NULL,                    -- the identity of the lesson files the child was shown
  story_id       TEXT    NOT NULL,
  kind           TEXT    NOT NULL DEFAULT 'story' CHECK (kind = 'story'),
  round          INTEGER NOT NULL DEFAULT 1 CHECK (round >= 1),   -- 1 the first time through, 2 when heard again
  scene_index    INTEGER NOT NULL DEFAULT 0 CHECK (scene_index >= 0),
  done           INTEGER NOT NULL DEFAULT 0 CHECK (done IN (0, 1)),   -- this time through is finished
  times_finished INTEGER NOT NULL DEFAULT 0 CHECK (times_finished >= 0),
  finished_at    INTEGER,                             -- the first time the story was finished
  started_at     INTEGER NOT NULL,
  updated_at     INTEGER NOT NULL,
  PRIMARY KEY (child_id, lesson_id, version, story_id),
  FOREIGN KEY (family_id, child_id) REFERENCES child(family_id, id),
  FOREIGN KEY (child_id, lesson_id, version) REFERENCES child_library_lesson(child_id, lesson_id, version)
);
CREATE INDEX story_progress_family ON story_progress(family_id, child_id, lesson_id, version);

CREATE TABLE story_scene_tries (
  family_id    TEXT    NOT NULL,
  child_id     TEXT    NOT NULL,
  lesson_id    TEXT    NOT NULL,
  version      INTEGER NOT NULL,
  sha256       TEXT    NOT NULL,
  story_id     TEXT    NOT NULL,
  scene_id     TEXT    NOT NULL,
  kind         TEXT    NOT NULL DEFAULT 'story' CHECK (kind = 'story'),
  tries        INTEGER NOT NULL CHECK (tries >= 1),   -- every answer checked, all times through
  misses       INTEGER NOT NULL CHECK (misses >= 0 AND misses <= tries),
  round        INTEGER NOT NULL CHECK (round >= 1),   -- the time through that the two fields below are about
  round_misses INTEGER NOT NULL CHECK (round_misses >= 0),
  solved       INTEGER NOT NULL CHECK (solved IN (0, 1)),
  last_try_id  TEXT    NOT NULL,                      -- the last press, so the same press sent again is not counted twice
  -- The presses already counted this time through (ids only, never an answer; at most 64, newest last),
  -- so a press that arrives again late, after another press, is not counted twice.
  round_try_ids TEXT   NOT NULL DEFAULT '[]' CHECK (json_valid(round_try_ids) AND json_type(round_try_ids) = 'array'),
  last_result  TEXT    NOT NULL CHECK (last_result IN ('right', 'not-yet')),
  first_at     INTEGER NOT NULL,
  last_at      INTEGER NOT NULL,
  PRIMARY KEY (child_id, lesson_id, version, story_id, scene_id),
  FOREIGN KEY (family_id, child_id) REFERENCES child(family_id, id),
  FOREIGN KEY (child_id, lesson_id, version) REFERENCES child_library_lesson(child_id, lesson_id, version)
);
CREATE INDEX story_scene_tries_family ON story_scene_tries(family_id, child_id, lesson_id, version);

-- A child's place and tries change only while the lesson is given to that child, not stopped, and
-- still released with the identity the parent approved.
CREATE TRIGGER story_progress_open_insert
BEFORE INSERT ON story_progress
WHEN NOT EXISTS (SELECT 1 FROM child_library_lesson cl JOIN library_lesson l ON l.lesson_id = cl.lesson_id AND l.version = cl.version AND l.sha256 = cl.sha256
  WHERE cl.family_id = NEW.family_id AND cl.child_id = NEW.child_id AND cl.lesson_id = NEW.lesson_id AND cl.version = NEW.version AND cl.sha256 = NEW.sha256
    AND cl.state = 'approved' AND l.state = 'released')
BEGIN SELECT RAISE(ABORT, 'a story needs a lesson that this child has now, by its own identity'); END;
CREATE TRIGGER story_progress_open_update
BEFORE UPDATE ON story_progress
WHEN NOT EXISTS (SELECT 1 FROM child_library_lesson cl JOIN library_lesson l ON l.lesson_id = cl.lesson_id AND l.version = cl.version AND l.sha256 = cl.sha256
  WHERE cl.family_id = NEW.family_id AND cl.child_id = NEW.child_id AND cl.lesson_id = NEW.lesson_id AND cl.version = NEW.version AND cl.sha256 = NEW.sha256
    AND cl.state = 'approved' AND l.state = 'released')
BEGIN SELECT RAISE(ABORT, 'a story needs a lesson that this child has now, by its own identity'); END;
CREATE TRIGGER story_progress_owner_fixed
BEFORE UPDATE ON story_progress
WHEN NEW.family_id IS NOT OLD.family_id OR NEW.child_id IS NOT OLD.child_id OR NEW.lesson_id IS NOT OLD.lesson_id OR NEW.version IS NOT OLD.version
  OR NEW.sha256 IS NOT OLD.sha256 OR NEW.story_id IS NOT OLD.story_id OR NEW.started_at IS NOT OLD.started_at
  OR NEW.round < OLD.round OR NEW.times_finished < OLD.times_finished OR (OLD.finished_at IS NOT NULL AND NEW.finished_at IS NOT OLD.finished_at)
BEGIN SELECT RAISE(ABORT, 'a story place keeps its owner and story, and what was finished stays finished'); END;
CREATE TRIGGER story_progress_keep
BEFORE DELETE ON story_progress
WHEN NOT EXISTS (SELECT 1 FROM deletion_auth a WHERE a.id = 1 AND a.family_id = OLD.family_id AND (a.kind = 'family' OR (a.kind = 'child' AND a.child_id = OLD.child_id)))
BEGIN SELECT RAISE(ABORT, 'a story place is removed only when the family deletes it'); END;

CREATE TRIGGER story_scene_tries_open_insert
BEFORE INSERT ON story_scene_tries
WHEN NOT EXISTS (SELECT 1 FROM child_library_lesson cl JOIN library_lesson l ON l.lesson_id = cl.lesson_id AND l.version = cl.version AND l.sha256 = cl.sha256
  WHERE cl.family_id = NEW.family_id AND cl.child_id = NEW.child_id AND cl.lesson_id = NEW.lesson_id AND cl.version = NEW.version AND cl.sha256 = NEW.sha256
    AND cl.state = 'approved' AND l.state = 'released')
BEGIN SELECT RAISE(ABORT, 'a story needs a lesson that this child has now, by its own identity'); END;
CREATE TRIGGER story_scene_tries_open_update
BEFORE UPDATE ON story_scene_tries
WHEN NOT EXISTS (SELECT 1 FROM child_library_lesson cl JOIN library_lesson l ON l.lesson_id = cl.lesson_id AND l.version = cl.version AND l.sha256 = cl.sha256
  WHERE cl.family_id = NEW.family_id AND cl.child_id = NEW.child_id AND cl.lesson_id = NEW.lesson_id AND cl.version = NEW.version AND cl.sha256 = NEW.sha256
    AND cl.state = 'approved' AND l.state = 'released')
BEGIN SELECT RAISE(ABORT, 'a story needs a lesson that this child has now, by its own identity'); END;
CREATE TRIGGER story_scene_tries_owner_fixed
BEFORE UPDATE ON story_scene_tries
WHEN NEW.family_id IS NOT OLD.family_id OR NEW.child_id IS NOT OLD.child_id OR NEW.lesson_id IS NOT OLD.lesson_id OR NEW.version IS NOT OLD.version
  OR NEW.sha256 IS NOT OLD.sha256 OR NEW.story_id IS NOT OLD.story_id OR NEW.scene_id IS NOT OLD.scene_id OR NEW.first_at IS NOT OLD.first_at
  OR NEW.tries < OLD.tries OR NEW.misses < OLD.misses OR NEW.round < OLD.round
BEGIN SELECT RAISE(ABORT, 'a scene''s tries keep their owner and scene, and the counts only go up'); END;
CREATE TRIGGER story_scene_tries_keep
BEFORE DELETE ON story_scene_tries
WHEN NOT EXISTS (SELECT 1 FROM deletion_auth a WHERE a.id = 1 AND a.family_id = OLD.family_id AND (a.kind = 'family' OR (a.kind = 'child' AND a.child_id = OLD.child_id)))
BEGIN SELECT RAISE(ABORT, 'a scene''s tries are removed only when the family deletes them'); END;
