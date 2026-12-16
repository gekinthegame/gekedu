-- A family's subscription (docs/PAYMENTS.md). One row per family, made when it is first needed.
-- Nothing a parent types on Stripe's page is kept here: no name, no address, no card.
CREATE TABLE family_billing (
  family_id       TEXT    PRIMARY KEY REFERENCES family(id),
  billing_ref     TEXT    NOT NULL UNIQUE,        -- random; the only name Stripe and the operator have for the family
  free_access     INTEGER NOT NULL DEFAULT 0 CHECK (free_access IN (0, 1)),
  customer_id     TEXT    UNIQUE,                 -- Stripe's id
  checkout_id     TEXT,                           -- the only Checkout page whose address was given out and may be open
  subscription_id TEXT,
  status          TEXT,                           -- Stripe's word for the state of the subscription
  paid_until      INTEGER,
  ends_at         INTEGER,                        -- set when it is to end and not renew
  doubled         INTEGER NOT NULL DEFAULT 0 CHECK (doubled IN (0, 1)),   -- more than one subscription gives access
  answered_at     INTEGER,                        -- when Stripe last answered
  tried_at        INTEGER,                        -- when it was last asked, answered or not
  hints           INTEGER NOT NULL DEFAULT 0,     -- how often something said "ask Stripe"
  hints_answered  INTEGER NOT NULL DEFAULT 0,     -- how many of those the stored answer covers
  turn            TEXT,                           -- who may speak with Stripe for this family now
  turn_until      INTEGER
);
-- Stripe's notices that have been acted on. An id, a kind and a time; never their content.
CREATE TABLE billing_notice (
  id   TEXT    PRIMARY KEY,
  kind TEXT    NOT NULL,
  at   INTEGER NOT NULL
);
-- Nobody loses anything by the upgrade: every family that exists now has free access.
INSERT INTO family_billing (family_id, billing_ref, free_access) SELECT id, lower(hex(randomblob(12))), 1 FROM family;
