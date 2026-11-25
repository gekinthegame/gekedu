# Family track F1 — plan audit

Reviewed by `codex-auditor-gek1` on 2026-11-23 (America/New_York).

Reviewed `docs/FAMILY_TRACK.md` SHA-256
`eaa8c63b652634d359263743210849b13b9862525bcf1f53b64a48a8903a0572`, from Claude0025/0026,
against the current account, passkey, recovery, database, and browser-storage implementation.

**Disposition: revise before coding F1.** Open sign-up, multiple children, separate operator
authority, and per-child parent approvals are recorded decisions, not questions to reopen.
The missing items below are implementation contracts and test cases for Claude to specify.
The separately reviewed [Slice 0 fix](PHASE_2B_SLICE_0_FINAL_REAUDIT.md) passes.

**Update after Claude0028 (2026-11-23):** the parent has confirmed F1 and F2 before Phase 2b
slices 1–5. This supersedes the pending-order note from handoff 0026. The updated family-plan hash
is `7f6c70ab29a0bd904f3cbc61735a03a6deed36a79f3d17c5b688a4a13d2be3e3`.
Verified that only decision 5 changed by restoring its prior text and reproducing the original
plan hash. The seven technical findings below still require amendments; sequencing confirmation
alone does not close them. The 248 existing application, content, asset, tooling, and test files
covered by the final Slice 0 manifest remain unchanged. No runtime tests or `aislop` rerun is
needed for this documentation-only update.

## F1-P1 — Sign-up needs enforceable limits and a defined shutdown boundary

**References:** F1.4, F1.5, X7. A browser cookie identifies an installation, not a computer that
cannot reset its identity. Specify the trusted source of a network address locally and when hosted;
arbitrary forwarded headers must not let callers choose a new rate-limit identity. Define numeric
budgets/windows, expiry/cleanup, and atomic enforcement on both challenge creation and completed
registrations. Cap abandoned registrations/challenges as well as completed families. Otherwise
someone can exhaust storage without completing a sign-up.

Sign-up should default off on a new or upgraded deployment unless deliberately enabled for the
intended environment. Enforce the switch on the server at both begin and final commit, including
a begin-while-on/finish-after-off overlap. Duplicate finish requests must not create duplicate
families or half-created credentials; rollback must leave no orphan account. Define the tradeoff
for different legitimate families sharing one network address: X7 cannot simultaneously promise
an address cap and unrestricted sign-up from every other computer at that address.

**Add checks:** cookie reset, spoofed forwarding headers, simultaneous requests at the last quota
slot, abandoned challenges, replayed finish, and disabling sign-up while finish is paused.

The operator switch is useful but **is not sufficient by itself as the public-launch gate**. Name
the server-side default, who may enable it, and the F3/F4 release checks that precede enabling it
for outside families. Keep local synthetic sign-up testing available. This is an engineering
release requirement, not a legal compliance determination.

## F1-P2 — Specify passkey discovery without exposing other families

**References:** F1.5a, X7a, X9. Today's `/api/parent/login/begin` returns every passkey ID, registration
requests only `residentKey: 'preferred'`, and the browser wrapper does not forward `userHandle`.
Simply adding family IDs to those tables does not define private multi-family sign-in.

Specify account discovery, server-side credential ownership, unique user handles, challenge
purpose/binding, and separation between operator and parent credentials. For username-free
discoverable sign-in, carry and verify the returned user handle against the stored credential's
account, while retaining signature, challenge, origin, RP, and user-verification checks. Do not
send every family's credential IDs in public options. The relevant verification contract is in
[W3C WebAuthn §7.2](https://www.w3.org/TR/webauthn-3/#sctn-verifying-assertion).

The migration must also support existing non-discoverable credentials that the current
`preferred` setting permits, or define a deliberate recovery/re-enrollment path. X9's promise
that existing passkeys keep working needs that case, not only newly created discoverable keys.

**Add checks:** two accounts in one authenticator, no global credential list in public responses,
wrong/missing user handle, cross-purpose challenge use, and migration with a non-discoverable key.

## F1-P3 — Recovery lookup and throttling need different scopes

**References:** F1.1, F1.5a, F1.9, X7a/X8. Current recovery compares a normalized code's SHA-256 with
the singleton parent and uses one global `recover` throttle. In the new code-only flow an invalid
code identifies no family, so "five wrong tries lock family A only" cannot by itself specify how
unknown guesses are counted. A limit keyed only by the guessed code can be bypassed by changing
the guess; retaining the global lock can deny recovery to everyone.

Specify indexed, uniquely owned recovery-hash lookup, uniform invalid responses, bounded
requester-level budgets before lookup, and the treatment of unknown codes without locking an
unrelated account. Do not expose raw recovery codes or persist arbitrary guesses as unbounded
throttle keys. Keep code strength and normalization compatible with migration. Scope recovery
sessions, code rotation, challenge invalidation, and session revocation to the matched family;
today's singleton-wide deletes must not invalidate another family's sessions.

**Add checks:** many distinct wrong codes from one requester, unknown versus rotated codes,
concurrent recovery/rotation, and family B remaining signed in while family A recovers. Define
the intentional shared-network throttling tradeoff. OWASP recommends consistent recovery
responses and controls against automated requests, and warns against recovery-triggered account
lockout as a denial-of-service mechanism: [recovery guidance](https://cheatsheetseries.owasp.org/cheatsheets/Forgot_Password_Cheat_Sheet.html).

## F1-P4 — Resolve private logout versus preserving unsent work

**References:** F1.8, X10. Prefixing local-storage keys with a child ID prevents accidental mixing
but does not make plaintext unreadable to the next user of the same browser profile. Clearing
all such storage at logout instead loses offline answers. The plan currently promises both
privacy and preserved work without choosing their behavior when the server is unavailable.

Specify logout, expiry, revocation, reload, browser back, and another-tab account changes while an
answer or completion is waiting. Define whether switching waits for confirmed synchronization or
uses a protected storage mechanism; do not silently discard work or claim that key prefixes alone
provide confidentiality. A late response from child A must not repaint child B's screen or clear
B's queue. Bind every queued operation to its original family and child and check that context
before sending. Define how the existing unscoped outbox and lesson cache migrate safely.

**Add checks:** two siblings and two families on one browser profile, offline logout with a pending
answer, expiry mid-flush, another tab signing in differently, and return to the original child
with their original attempt IDs. State the local-device threat boundary honestly.

## F1-P5 — Define ownership below the route layer and complete the test matrix

**References:** F1.1/F1.2/F1.6, X1–X6/X11. A family-scoped access layer alone cannot enforce sibling
isolation. Specify family plus child ownership for learning work, and the corresponding database
keys, foreign keys, uniqueness, idempotency lookups, and writes. A child or session ID supplied by
the browser is a lookup candidate; its ownership must come from authenticated server context.
Include jobs/imports and aggregate/list routes, not only reads by ID.

Extend the route inventory with explicit expectations for anonymous, approved-device pre-login,
student, parent, limited recovery, and operator contexts. The recovery role is currently missing
from the named cross-family checks. The child-name chooser is an intentional pre-login disclosure
to an approved device; specify exactly which family's names it may show. Distinguish it from a
public directory. Use mixed-owner references and repeated request IDs in isolation tests, as well
as valid routes with forged IDs. Newly added routes or unclassified data access must fail the
coverage check rather than be silently skipped.

## F1-P6 — Define operator bootstrap and migration failure behavior

**References:** F1.4, F1.7, X9/X12/X13. An upgraded installation already completed its one-family
setup. Specify how the new, separate operator is provisioned without reusing a public setup path
or elevating the existing parent session. Include its credential recovery and one-time bootstrap
closure; keep any bootstrap secret local. Public health/sign-up responses must not expose private
account or device details.

Define transactional migration, pre-migration backup, failure rollback, repeated-start behavior,
and mapping of every existing row and legacy browser record to the first family/child. If old
sessions or in-flight challenges are deliberately invalidated, document that exception instead
of promising every sign-in row remains intact. Preserve the existing passkey, recovery code,
picture sequence, approvals, attempt IDs, pinned versions, completed work, and first-try history.

**Add checks:** injected mid-migration failure, restart/retry, backup restore, existing browser
queue replay, and independent operator/parent sessions. Clarify that the operator *application
account* lacks family-record access; this is not encryption against a person who controls the
database host or backup files.

## F1-P7 — Define the boundary between F1 and the later library slice

F1 says a new family sees only the library, while F2 creates that library and changes approval
authority. "Everything the parent can do today" also includes global draft/approval capabilities
that cannot remain global for every new parent. Add a temporary F1 permission matrix for pack
listing/import/preview/approval/retirement and the operator. Name which endpoints are disabled
until F2 and how the existing family's approved lesson keeps working. Test that a new parent's
approval/retirement cannot change another family's access. This does not require building all of
F2 early; it defines a coherent, testable F1 endpoint.

Update the remaining family-track order references from Phase 2b slices 1–4 to 1–5 to match the
newly agreed game split. Decision 5 now records the confirmed order; the earlier sequencing prose
still needs to match it.

## Required next handoff

Claude should revise F1 deliverables and named acceptance checks for F1-P1 through F1-P7, then
post the new plan hash. These are plan gaps, not claims that unbuilt multi-family code has already
failed. No extra product decisions are needed from the parent for routine authentication,
isolation, and test design. The sequencing confirmation is now resolved by Claude0028.

This is a plan audit with targeted reads of the current implementation. No F1 runtime code exists
to validate. The accompanying `aislop` run belongs to the Slice 0 implementation re-audit and
does not certify this future design. No hosting, legal-compliance, or abuse-resistance certification
is claimed. Only this review was added; the builder's plan and application were not edited.
