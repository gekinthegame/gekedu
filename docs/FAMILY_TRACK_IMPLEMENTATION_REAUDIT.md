# Family slice F1 repair and re-audit

2026-11-24 — Codex. Starting point: Claude handoff 0032,
`bafyreia5mrcaa66gt7ktexrrz5gnwo34y33butwbi4nazxjkcunxf7kw4e`.

**F1-I1, F1-I2 and F1-I3 are resolved locally. The actual upgrade and parent demonstration
remain before F1 phase acceptance. F2 has not started.**

The original findings remain recorded in
[FAMILY_TRACK_IMPLEMENTATION_AUDIT.md](FAMILY_TRACK_IMPLEMENTATION_AUDIT.md). This report covers
Claude's fixes and the additional repairs made at the parent's request. All 22 advertised
handoff hashes matched the preserved inputs before editing. The final application, tooling,
content and test snapshot is identified by `source-hashes.json` in the evidence directory.

## Finding disposition

### F1-I1: delayed responses and legacy work

Claude's generation checks now invalidate pending API replies, renders, cached lesson writes,
legacy-work adoption and queue flushes after identity or navigation changes. Queue removal uses
the owner and key captured before the request. Codex reviewed these paths and verified the
browser cases for a second child signing in, Continue/reentry, sign-out and a delayed answer
confirmation. The queued answer stays with its original child and is saved once when they return.

Codex added the missing held-reply legacy-adoption case. A migrated child's real `/me` and
`/today` replies are held while a sibling signs in. Releasing them changes no storage, sends no
legacy answer, reveals no former child's screen, and creates no sibling work. Signing the owner
in again adopts and saves that same original answer exactly once. No fake authorization response
is supplied by this test; the harness delays real responses.

### F1-I2: meaningful mutation evidence

The two previously excluded predicates now have distinguishing cases: another family's newer
private title cannot replace a retired lesson's title; retiring a lesson between its read and
session insertion prevents the start even if another family still has an approved copy. The
suite also covers version choice, a passkey ID reappearing in another family, the migrated family's
first child, and recovery operations leaving the other family's registration intact.

Codex replaced the text-search catch rule with a structured Node test reporter. A catch requires
a completed run and an actual named test-body assertion. Asserted setup-hook failures may coexist,
but cannot establish a catch by themselves. Printed `ERR_ASSERTION` text, plain errors and
TypeErrors never establish a catch. A
separate test-body assertion may still establish a catch in a completed run; other failures
are retained as diagnostics. Signals, timeouts, incomplete runs and file crashes are unclear. Every attempt
retains its named failures, messages, stacks, exit status, summary and raw report. Three unchanged
controls run alongside the mutations. A control failure invalidates the gate.

Codex strengthened setup and response assertions so failures identify the expected behavior:
both authenticators are registered before inspecting family records; positive requests assert
success before reading fields; and an early passkey sign-in response is checked before waiting
for its paused write. Removed guards can still break dependent tests; those secondary diagnostics
remain visible. Production ownership predicates were not changed or removed.

**Final gate: 93 of 93 observable removals caught, 13 equivalent conditions also removed and
run, all three controls passed, zero unclear runs; exit 0.** Each catch has at least one actual
named test-body assertion. Eleven runs also have other failures, retained separately and never
counted as catch evidence. The two original disputed predicates are among the observed removals.

During this final run, two test-only files gained a process-crash exclusion and its negative
control. Runtime code, mutation targets and the event-producing reporter were unchanged. Every
one of the 109 saved raw reports was then replayed with the final classifier: **zero outcomes
changed**. A real test-file process exit alongside an assertion is rejected by the new negative
control. `matrix-source-hashes.json`, `source-hashes.json` and `verification-notes.json` record
that bounded change; the final ordinary and clean-copy suites cover the final files.

The 13 retained equivalence claims were reviewed against the current schema and statements, not
accepted merely because their mutated tests passed. U1–U3 cover globally unique identities,
composite ownership foreign keys and immutable membership; U4 relies on the final switch record's
`applied = 1` constraint rolling back the atomic batch; U5 requires a child's own due review, which
can exist only after that child's mastery; U6 uses a fresh random completion token; U7 combines
unique recovery hashes with server-generated codes. Random-token/code claims assume normal
cryptographic non-collision. These are claims about this snapshot, not arbitrary future changes;
the production guards remain present and the invariants have separate tests.

### F1-I3: startup ownership and a usable rollback

The startup order is ownership, both listening ports, configuration, then the family database.
Before migrating existing data, the server also checks for a competing SQLite connection. Tests
verify refused startup leaves the original schema, rows, backup state and operator setup state
unchanged, followed by successful startup after the obstacle is removed.

Codex added a process-lifetime SQLite lease before stale-PID recovery. A PID file alone permits
two starters to read a dead owner and unlink each other's replacement. The lease serializes that
transition and the operating system releases it after a crash. Four simultaneous starts against
a dead PID produce one owner; the others leave its PID file and service intact. Killing the owner
leaves a stale PID that a subsequent start safely recovers. The lease's private SQLite file and
journal contain no family data.

The compatible pre-F1 application was recovered locally. **All 39 bundled files match the accepted
slice 0 audit's original SHA-256 values.** The bundle, manifest and checksum are preserved under
`recovery/pre-f1/`; it contains no family data or credentials. Recovery used recorded file text and
string edits, with exact hash matching; historical shell commands were not executed.

`tests/api/rollback.test.mjs` verifies every bundled file, upgrades synthetic data, restores the
checked backup, starts that exact older app, signs parent and child in, resumes unfinished work,
and verifies the new answer survives another upgrade. It confirms the older app leaves the schema
at five migrations. [RESTORE.md](RESTORE.md) gives these steps, including preserving the original
backup under a new name before a later upgrade backs up work saved since rollback. Starting the
current app on restored data would upgrade it again; the instructions explicitly use the old app.

## Verification and limits

| Independently run | Result |
| --- | --- |
| `npm test` | 187 passed, 0 failed |
| `npm run test:browser` | 59 steps: 16 sign-in, 11 lesson, 8 open check, 7 states, 10 families, 7 late replies; Chrome 158.0.8127.37 |
| `npm run test:clean` | Fresh startup and 187 tests passed in an isolated copy, including the preserved rollback bundle |
| `npm run check:publish` | 11 eligible files, all under `site/`; nothing published |
| `npm run check:scope` | Passed |
| `node tools/verify-assets.mjs` | Passed for existing theme/shared assets; not game-runtime or art approval |
| X11 mutation gate | 93/93 observed; 13 equivalents run; 3 controls passed; exit 0; final-classifier replay passed |
| `aislop` 0.16.1 | Exit 0; 73/100; 55 files; 61 warnings, 2 info, 0 errors |

Scanner findings were reviewed individually by category. They are documented in
`aislop-triage.md`; the dependency audit was skipped because no lockfile exists, and no architecture
engine result was configured. The project declares no third-party dependencies. No automatic
scanner fixes or score threshold were used.

Evidence directory: [audits/family-f1-reaudit-2026-11-24](audits/family-f1-reaudit-2026-11-24).
It contains input/source hashes, the handoff hash comparison, source changes, runtime/browser/
clean-copy logs, full mutation records, rollback provenance, scanner JSON and triage. Preliminary
runs that exposed test-harness problems were interrupted and are not used as acceptance evidence;
`verification-notes.json` records them and the sandbox/clean-copy retries.

The real `.local-data-v2/` database and preserved `.local-data/` were not modified. The actual
stopped-server upgrade and parent demonstration remain to be done before F1 phase acceptance and
advancing to F2. Hosted operation, other browsers and child-use acceptance are not established by
this local repair. Nothing was deployed or published.

Claude's separate observation about removing a passkey after verification but before the sign-in
write remains documented in FAMILY_TRACK.md. This repair does not change the existing policy that
removing a passkey does not revoke sessions already created, and does not claim to close that
separate timing window.
