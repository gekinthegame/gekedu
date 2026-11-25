-- Phase 1 foundation: accounts, sign-in, devices, sessions. No learning tables yet.
-- Times are integer milliseconds since the Unix epoch (UTC).

CREATE TABLE parent (
  id                  INTEGER PRIMARY KEY CHECK (id = 1),   -- exactly one parent account
  user_handle         TEXT    NOT NULL,                      -- WebAuthn user id (random, not personal)
  recovery_hash       TEXT    NOT NULL,                      -- SHA-256 of the recovery code
  recovery_created_at INTEGER NOT NULL,
  created_at          INTEGER NOT NULL
);

CREATE TABLE passkey (
  id           TEXT    PRIMARY KEY,                           -- credential id, base64url
  label        TEXT    NOT NULL,
  alg          INTEGER NOT NULL,                              -- COSE algorithm: -7 ES256, -257 RS256
  public_jwk   TEXT    NOT NULL,
  sign_count   INTEGER NOT NULL,
  created_at   INTEGER NOT NULL,
  last_used_at INTEGER
);

CREATE TABLE student (
  id              INTEGER PRIMARY KEY CHECK (id = 1),         -- exactly one student
  display_name    TEXT    NOT NULL,                           -- private; never published
  picture_hash    TEXT,                                       -- PBKDF2 of the picture sequence
  picture_salt    TEXT,
  pictures_set_at INTEGER
);

CREATE TABLE device (
  id           TEXT    PRIMARY KEY,
  token_hash   TEXT    NOT NULL UNIQUE,                       -- SHA-256 of the device cookie
  label        TEXT    NOT NULL,
  approved_at  INTEGER NOT NULL,
  revoked_at   INTEGER,
  last_seen_at INTEGER
);

CREATE TABLE session (
  token_hash TEXT    PRIMARY KEY,                             -- SHA-256 of the session cookie
  role       TEXT    NOT NULL CHECK (role IN ('parent', 'parent-recovery', 'student')),
  device_id  TEXT    REFERENCES device(id),                   -- required for student sessions
  created_at INTEGER NOT NULL,
  expires_at INTEGER NOT NULL,
  CHECK (role <> 'student' OR device_id IS NOT NULL)
);
CREATE INDEX session_device ON session(device_id);

CREATE TABLE challenge (
  id            TEXT    PRIMARY KEY,
  purpose       TEXT    NOT NULL CHECK (purpose IN ('setup', 'register', 'login')),
  challenge     TEXT    NOT NULL,
  bound_session TEXT,                                         -- session that may finish a 'register'
  data          TEXT,
  expires_at    INTEGER NOT NULL,
  used_at       INTEGER
);

CREATE TABLE throttle (
  key          TEXT    PRIMARY KEY,
  failures     INTEGER NOT NULL,
  locked_until INTEGER NOT NULL DEFAULT 0,
  updated_at   INTEGER NOT NULL
);

CREATE TABLE audit_event (
  id        INTEGER PRIMARY KEY AUTOINCREMENT,
  at        INTEGER NOT NULL,
  event     TEXT    NOT NULL,
  role      TEXT,
  device_id TEXT,
  detail    TEXT
);
