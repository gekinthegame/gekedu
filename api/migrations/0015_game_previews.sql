-- Lesson format part L5b (docs/LESSON_FORMAT_L5.md sections 4 and 5): game previews for the
-- operator (drafts or released, with revocable draft passes) and for parents (offered released games
-- on released lessons). Separate from every family/child learning table (G9).
--
-- Completion of an operator preview writes library_game_preview via games.js, with the exact
-- game and lesson hashes. No child sitting or child record is created or altered here.

CREATE TABLE game_draft_pass (
  pass_hash          TEXT    PRIMARY KEY,
  owner_public_id    TEXT    NOT NULL,
  session_token_hash TEXT    NOT NULL,
  game_id            TEXT    NOT NULL,
  game_version       INTEGER NOT NULL,
  manifest_sha256    TEXT    NOT NULL,
  theme_id           TEXT,
  theme_version      INTEGER,
  created_at         INTEGER NOT NULL,
  expires_at         INTEGER NOT NULL,
  revoked_at         INTEGER
);
CREATE INDEX game_draft_pass_owner ON game_draft_pass(owner_public_id, revoked_at, expires_at);

CREATE TRIGGER game_draft_pass_keep BEFORE DELETE ON game_draft_pass
BEGIN SELECT RAISE(ABORT, 'draft preview passes are kept for audit'); END;

CREATE TABLE game_preview_sitting (
  id                  TEXT    PRIMARY KEY,
  actor_role          TEXT    NOT NULL CHECK (actor_role IN ('operator', 'parent')),
  actor_id            TEXT    NOT NULL,
  game_id             TEXT    NOT NULL,
  game_version        INTEGER NOT NULL,
  manifest_sha256     TEXT    NOT NULL,
  lesson_id           TEXT    NOT NULL,
  lesson_version      INTEGER NOT NULL,
  lesson_sha256       TEXT    NOT NULL,
  theme_id            TEXT,
  theme_version       INTEGER,
  stage_name          TEXT    NOT NULL,
  entry               TEXT    NOT NULL DEFAULT 'index.html',
  mode                TEXT    NOT NULL CHECK (mode IN ('fast', 'calm')),
  seed                TEXT    NOT NULL,
  start_key           TEXT,
  pass_hash           TEXT REFERENCES game_draft_pass(pass_hash),
  saved_state         TEXT,
  current_index       INTEGER NOT NULL DEFAULT 0 CHECK (current_index >= 0),
  item_count          INTEGER NOT NULL CHECK (item_count >= 1),
  finished            INTEGER NOT NULL DEFAULT 0 CHECK (finished IN (0, 1)),
  completion_recorded INTEGER NOT NULL DEFAULT 0 CHECK (completion_recorded IN (0, 1)),
  created_at          INTEGER NOT NULL,
  completed_at        INTEGER,
  ended_at            INTEGER
);
CREATE INDEX game_preview_sitting_actor ON game_preview_sitting(actor_role, actor_id, created_at);
CREATE UNIQUE INDEX game_preview_sitting_start_key ON game_preview_sitting(actor_role, actor_id, start_key) WHERE start_key IS NOT NULL;

CREATE TABLE game_preview_item (
  sitting_id       TEXT    NOT NULL REFERENCES game_preview_sitting(id),
  idx              INTEGER NOT NULL CHECK (idx >= 0),
  item_id          TEXT    NOT NULL,
  identity         TEXT    NOT NULL,
  role             TEXT    NOT NULL,
  item_type        TEXT    NOT NULL,
  prompt           TEXT    NOT NULL,
  data_json        TEXT    NOT NULL,
  hint             TEXT,
  tries_used       INTEGER NOT NULL DEFAULT 0 CHECK (tries_used >= 0),
  no_clock         INTEGER NOT NULL DEFAULT 0 CHECK (no_clock IN (0, 1)),
  settled          INTEGER NOT NULL DEFAULT 0 CHECK (settled IN (0, 1)),
  pending_continue INTEGER NOT NULL DEFAULT 0 CHECK (pending_continue IN (0, 1)),
  worked_json      TEXT,
  PRIMARY KEY (sitting_id, idx),
  UNIQUE (sitting_id, item_id)
);

CREATE TABLE game_preview_try (
  id              TEXT    PRIMARY KEY,
  sitting_id      TEXT    NOT NULL REFERENCES game_preview_sitting(id),
  item_id         TEXT    NOT NULL,
  attempt_id      TEXT    NOT NULL,
  try_number      INTEGER NOT NULL CHECK (try_number >= 1 AND try_number <= 3),
  value_json      TEXT    NOT NULL,
  canonical_value TEXT    NOT NULL,
  correct         INTEGER NOT NULL CHECK (correct IN (0, 1)),
  done            INTEGER NOT NULL CHECK (done IN (0, 1)),
  worked_json     TEXT,
  created_at      INTEGER NOT NULL,
  UNIQUE (sitting_id, attempt_id)
);

CREATE TRIGGER game_preview_try_no_update BEFORE UPDATE ON game_preview_try
BEGIN SELECT RAISE(ABORT, 'preview tries cannot be changed'); END;
CREATE TRIGGER game_preview_try_no_delete BEFORE DELETE ON game_preview_try
BEGIN SELECT RAISE(ABORT, 'preview tries cannot be deleted'); END;

CREATE TABLE game_preview_hint (
  sitting_id TEXT    NOT NULL REFERENCES game_preview_sitting(id),
  item_id    TEXT    NOT NULL,
  created_at INTEGER NOT NULL,
  PRIMARY KEY (sitting_id, item_id)
);
