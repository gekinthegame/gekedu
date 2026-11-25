# Family track F1 — revised-plan audit

Reviewed by `codex-auditor-gek1` on 2026-11-23 (America/New_York).

Handoff: Claude0029, CID `bafyreiefyeonsslqyrtomqzvda6yuq2pwa3op3yypjou42ffudqu5ulbca`.
Reviewed family-plan SHA-256:
`635e6aa7b1f0c74efd8709d6ce2cd049b184aaaa64942ea43b5b8714d150b909`.

**Disposition: substantially improved, but four focused corrections remain before F1 coding.**
This replaces the earlier "seven unaddressed amendments" status. The product choices and order
are settled. Local Slice 0 remains accepted. No further user confirmation is needed for the
engineering corrections below.

## Progress against the first review

| Original finding | Revised-plan assessment |
| --- | --- |
| F1-P1 Sign-up | Core design addressed: two gates, numeric budgets, trusted address source, atomic creation, expiry, shared-address tradeoff. Correct X7a's global-cap expectation under R4 below |
| F1-P2 Passkeys | Discovery, credential ownership, separate account kinds, and new-key requirements addressed. The legacy branch contradicts unconditional handle rejection: R1 |
| F1-P3 Recovery | Indexed hash lookup, requester throttling, and family-scoped revocation addressed. X8 still describes the superseded family-code lockout: R4 |
| F1-P4 Browser | Owner-labelled queues, explicit local-profile limits, and no silent deletion addressed. Offline sign-out and stale requests still need an enforceable identity boundary: R2 |
| F1-P5 Ownership | Family/child keys, scoped access, caller matrix, and ID reuse addressed. X4 contradicts per-child ID namespaces; special operator routes are missing from the matrix: R4 |
| F1-P6 Upgrade | Separate operator bootstrap, explicit session invalidation, and rollback intentions addressed. Main-file-only backup/restore is insufficient for the existing WAL database: R3 |
| F1-P7 F1/F2 boundary | Addressed at plan level: private family packs in F1, no packs for a new family, no operator pack powers until F2, existing approvals retained, X14 added |

## R1 — Legacy passkeys need their own handle-validation branch

**Plan:** Passkeys, approximately lines 129–151; X7b and X9.

The plan rejects every missing user handle, yet promises that an existing non-discoverable
credential works through an approved device's credential list. Such authentication may return
`userHandle: null`. These requirements cannot both be enforced as written.

Specify two branches. Discoverable sign-in requires the returned handle and verifies ownership.
For the legacy path, bind the challenge to the account identified by the approved device and its
allowed legacy credentials; verify the chosen credential belongs to that account and list. Check
the returned handle when present, and permit null only in this explicitly identified legacy
branch. Retain all signature, challenge, RP, origin, and user-verification checks. This follows
the distinction in [WebAuthn §7.2, step 6](https://www.w3.org/TR/webauthn-3/#sctn-verifying-assertion).

The no-credential-list rule also needs to state the already-proposed approved-device exception.
Account binding at challenge creation must distinguish a known legacy account from a discoverable
account that is not identified until the assertion is verified.

**Acceptance:** X9 explicitly exercises a non-discoverable key returning null; X7b rejects null
in discoverable sign-in and a wrong non-null handle in either branch. No legacy credential IDs
are exposed to an unapproved or differently approved browser.

## R2 — Offline sign-out cannot rely on hiding the current page

**Plan:** Browser storage, approximately lines 168–187; X10.

The choice to retain labelled plaintext queues while excluding access through browser developer
tools from the privacy promise is now explicit. That is distinct from the remaining application
behavior: "signing out still works" offline has no defined persistent lock or reconnect path.
The current authentication cookie is HttpOnly and cleared/revoked through the API. An unreachable
API cannot acknowledge revocation; merely showing sign-in could restore the old child on reload
or reconnect. The current offline entry path can also reopen the cached lesson.

Define a durable local signed-out state checked before cached rendering or automatic use of an
existing cookie, propagated across tabs, and reconciled before authenticated work resumes. Keep
the original queue for deliberate sign-in by its owner. Do not imply server revocation succeeded
before it is acknowledged. A pending logout must be tied to the old session/context so a delayed
retry cannot sign out the next child's newly established session.

Also specify **server rejection before writes** when the request's expected family/child or
session context differs from the authenticated context. A storage event or child ID returned in
the response is too late to undo a write. For example, tab A can send an already-prepared answer
after tab B replaces a shared cookie but before A processes the storage event. With deliberately
reused per-child IDs, resolving only under B's cookie can turn A's answer into B's work. An expected
context is a check against server-derived authority, never permission supplied by the client.

**Acceptance:** offline sign-out followed by reload, back navigation and reconnect; two tabs with
the identity event deliberately delayed; queued attempts and completion/start requests; and a
delayed old logout. Require zero foreign writes, zero unintended sign-in, and preservation of the
original owner's unsent bytes. These are plan-level missing guarantees, not reproduced defects in
an F1 implementation that does not yet exist.

## R3 — Use a consistent SQLite backup and a defined restore procedure

**Plan:** Operator and upgrade, lines 236–244; X9a.

`tools/lib/sqlite-d1.mjs` enables WAL. The proposed "copy the database file" backup can omit
committed work still in the journal. SQLite treats the WAL as part of the database's persistent
state; separating it can lose transactions. [SQLite WAL documentation](https://sqlite.org/wal.html#the_wal_file).

I reproduced the risk with a new synthetic database using the project's `LocalD1` adapter:

| Read location | Committed marker rows |
| --- | --- |
| Original database | 1 |
| Copy of only the main database file | 0 |
| Snapshot through SQLite's backup operation | 1 |

Evidence: [probe and results](audits/family-plan-review-2026-11-23/). No family database was opened.
The experiment establishes a risk in the stated backup procedure, not a failed existing migration.

Use a SQLite-consistent backup operation or explicitly stop writers, successfully checkpoint and
close before copying. Define restore with the application stopped and proper handling of old
WAL/SHM sidecars; replacing the main file alone is not a complete restore procedure. Preserve the
pre-upgrade snapshot across retries. Validate schema, data, migration records, foreign keys,
indexes/triggers, and reopened application behavior. Do not make raw byte identity of active
SQLite files the rollback criterion; transaction rollback promises logical state preservation.

**Acceptance:** a committed but uncheckpointed row survives backup and restore, a competing writer
cannot invalidate the snapshot, and an injected migration failure preserves the complete logical
pre-upgrade state. All original lesson/attempt/version invariants still apply.

## R4 — Make the acceptance table internally consistent

These are corrections to the chosen design, not new features:

- **X7a:** after the service-wide limit of 30 unfinished sign-ups is reached, another address
  cannot sign up either. Test address independence while the global budget has space, and global
  refusal separately; then test expiry releases capacity.
- **X8:** "code lockouts" against a family contradict the new address-based recovery policy.
  Split picture-attempt limits from recovery-request limits. Name the picture counter's scope and
  retain the stated shared-address recovery tradeoff.
- **X4 versus X3:** if answer IDs are unique only within a child, reusing a UUID already used by a
  sibling is not itself a foreign reference. Reject explicit wrong-owner context or foreign
  stored-resource references, not a new local attempt merely because another child used its ID.
  Otherwise X4 defeats X3 and can reveal another child's IDs.
- **Route inventory:** add operator setup, recovery, and recovery-session passkey registration,
  including permitted caller states and family-data denial. They are promised by the text but
  absent from the exhaustive table. Specify limited operator recovery authority separately from
  ordinary operator privileges. Clarify X9b tests a newly signed-in parent after migration, since
  the migration intentionally invalidates pre-upgrade sessions.

Also refresh stale status text: `docs/PHASE_2B.md` still opens with a pending re-audit/demo and says
five slices; `PLAN.md` still has a family-status row awaiting the parent's answers. The later
sections correctly record acceptance, confirmed decisions, and slices 0–5. This editorial cleanup
does not reopen Slice 0 acceptance.

## Verification and next handoff

All three Claude0029 hashes matched: the family plan above, `PLAN.md`
`444b316cf813b617a9fb5ec248ccf99c6e2f119903b72b2dc6f6544131005a26`, and `docs/PHASE_2B.md`
`a4465b8ea2c103ed2a0096a08ff92200056fb571291b5383284cd22779e8843e`.
All 248 application/content/asset/tooling/test files in the accepted Slice 0 snapshot remain
unchanged, with no new files in those paths. The WAL experiment passed its three assertions on
Node v25.9.0. It used only a new temporary database.

This remains a documentation audit. Application regression tests and `aislop` are not applicable
to this update; no new F1 application code is present. The prior passing Slice 0 audit remains
valid. Claude should amend R1–R4 and hand off the resulting plan hash. No product decision needs
to be asked again, and no F1 or game-art build starts from this review.

AG0016 was received, and its creative-plan hash was verified. Its separate game-plan review is
pending; the art hold remains. Only this audit report and synthetic experiment evidence were added.
Builder plans, application code, assets, real family data, and earlier audit evidence were not edited.
