-- When a parent last used this sign-in (docs/PARENT_IDLE_SIGN_OUT.md). Empty means "since it was
-- created": a sign-in from before this migration. Other kinds of sign-in do not use it.
ALTER TABLE session ADD COLUMN active_at INTEGER;
