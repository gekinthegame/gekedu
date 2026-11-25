# Family slice F1 implementation audit

2026-11-24 — Codex, auditor. Reviewed Claude handoff 0031,
`bafyreib2mtdrufe4lda2a2rsxrpzhcstk574z33lcmdrnqdm3i7n3ufkv4`.

**Not accepted yet. Fix F1-I1 through F1-I3 before the real upgrade and parent demonstration.**
The ordinary tests pass, but independent probes reproduce a stale-child screen and an unsafe
startup sequence, and disprove two exclusions from the isolation test gate. F2 remains unstarted.

## Findings

### F1-I1 — P1: a delayed response restores the previous child's screen

Locations: `site/js/api.js:24`, `site/js/api.js:42`, `site/js/app.js:513`,
`site/js/lesson.js:131`.

The API compares a response's child with the actor captured when the request began. A storage
event only replaces the screen; it does not invalidate pending requests or renders. Consequently
a response correctly addressed to the **previous** child can still complete and redraw that
child's name and lesson state after another child signs in.

Independent Chrome reproduction: hold Ada's already-received `/student/me` and `/student/today`
responses; sign Ada out and Ben in through the ordinary screens in a second tab; observe the
first tab say “Someone else is signed in now”; then release the two responses. The first tab
changes to **“Hello, AuditAda!”** while both stored identity and the server identify **AuditBen**.
This needs no forged IDs or modified application source. The network delay is injected by the
test harness. The server-side expected-child check still protects writes; it does not protect
the stale screen.

Fix: invalidate asynchronous work when identity/sign-out/navigation changes. Require the current
identity/render generation to match before rendering, caching, adopting legacy work, or continuing
a queue flush. Bind queue removals to the owner/key captured at the start, rather than looking up
the current owner after an awaited request. Add browser coverage for responses that were authorized
**before** the switch but delivered afterward, including logout and Continue/reentry.

Evidence: [late-reply.json](audits/family-f1-2026-11-24/late-reply.json),
[Chrome screenshot](audits/family-f1-2026-11-24/late-reply.png),
[probe](audits/family-f1-2026-11-24/late-reply.mjs). The first probe navigation used the normal
helper, which waits for a rendered page and timed out while replies were intentionally held;
the recorded successful probe uses raw navigation instead.

### F1-I2 — P2: X11 excludes two observable ownership protections

Locations: `tests/mutation-families.mjs:57` and `:59`; corresponding queries in
`api/src/learning.js:184` and `:584`.

The assertion that removing these conditions cannot change visible behavior is false:

- **Retired-pack title lookup:** family A has retired version 1, while family B has its own
  version 2 with a different private title. Removing the family predicate returns B's private
  title to A. The normal code returns A's title. F1's private packs do not guarantee identical
  titles across families and versions.
- **Approval check inside session insertion:** pause A's start immediately before its atomic
  write, retire A's pack, and keep B's identical pack approved. The normal code refuses with
  409 and creates no session. Removing that family predicate succeeds with 200 and creates a
  session for A's retired pack. The foreign key proves membership, not current approval; the
  earlier read cannot replace the check at write time.

These are **mutation-test coverage defects**, not a claim that the unmodified server currently
leaks these titles or bypasses retirement. Both protections are present in the audited source.
Add these cases, remove their exclusions, and reassess the remaining exclusions with invariants
that include version differences and interleavings. Then rerun the mutation gate with controls.
Do not claim the accepted “every removal fails a test” gate is met by 86 tested/15 skipped.
Truly equivalent mutations may be documented separately with a specific invariant and its evidence.

Evidence: [second-locks.json](audits/family-f1-2026-11-24/second-locks.json),
[probe](audits/family-f1-2026-11-24/second-locks.mjs). Only scratch copies were mutated.
The full 86-removal run was not independently repeated after these exclusions were disproved.
The runner also currently counts any nonzero exit, including timeout/infrastructure failure, as
a caught mutation; report such outcomes separately and require a relevant assertion failure.

### F1-I3 — P1: startup changes the database before rejecting a running installation

Locations: `tools/dev-server.mjs:60`–`:74`, `tools/dev-server.mjs:203`;
`README.md:25`.

Startup opens, backs up, and migrates before acquiring its listening ports or exclusive
application ownership. The README says to “Just run npm start.” The accepted plan's implementation
notes require competing application writers to be stopped during backup/migration.

Independent synthetic reproduction: keep a pre-F1 database connection open and occupy the requested
site port. Starting the new server exits 2 for the port conflict, **after migrating from five to
six migrations and removing the old student table**. An already-running old application can thus
be left serving against a schema it does not understand. The probe shows startup ordering and
lack of exclusion; it does not claim a corrupt backup was observed.

Fix: establish exclusive application ownership before migration and prevent a second start from
changing the database. Account for the old version, which cannot honor a newly introduced lock:
require stopping it and detect the ordinary occupied-port case before changing schema. Document
the actual stopped-server upgrade procedure and preserve an accessible compatible pre-upgrade
application revision for rollback. Add an overlap/startup refusal test asserting unchanged schema,
rows, backup state, and setup state when another instance owns the installation.

Evidence: [startup-conflict.json](audits/family-f1-2026-11-24/startup-conflict.json),
[probe](audits/family-f1-2026-11-24/startup-conflict.mjs).

## Checks and source identity

All **28 advertised SHA-256 prefixes match**. The initial manifest covers 81 application, content,
tooling, test, and selected plan files; none changed during these checks. Additional advertised
documentation hashes are recorded separately. Art inputs have their own 28-file manifest.
This is an uncommitted working tree; hashes identify the review.

| Independently run | Result |
| --- | --- |
| `npm test` | 168 passed, exit 0 |
| `npm run test:browser` | 52 steps, Chrome 158.0.8127.37, exit 0 |
| `npm run test:clean` | Fresh start and 168 tests passed in a 421-file clean copy |
| `npm run check:publish` | 11 eligible site files; nothing published |
| `npm run check:scope` | Passed |
| `node tools/verify-assets.mjs` | Passed; existing lesson assets only, not game approval |
| Independent adversarial probes | F1-I1/I3 reproduced; both F1-I2 mutations distinguishable from controls |
| `aislop` 0.16.1 | Exit 0; 73/100; 60 warnings, 1 info, 0 errors; 51 files |

The bystander-family rewrites retain child-specific assertions rather than database-global row
counts. Migration and backup tests exercise synthetic WAL data, preserved records, rollback and
restore. Ordinary route refusal, passkey, recovery, sign-up budgets, sibling isolation and legacy
adoption checks pass. These results do not supersede the independent findings above.

The declared deviations (pre-check recovery throttling, separate operator cookie, explicit legacy
button with normal discovery retained, neutral health response, and home-family draft import)
are reasonable for this slice and are not additional blockers.

## Required scanner triage

Raw output, scope, command, version, coverage and exits are saved in
[the evidence folder](audits/family-f1-2026-11-24). No fixes or suppressions were applied.

- 36 narrative/decorative comments: style suggestions; many explain security or learning policy.
  Keep useful rationale. No score-driven deletion.
- 15 complexity warnings (10 functions, 5 files): maintainability concern, particularly the large
  API/router and lesson paths. Claude should consider focused separation while fixing the races,
  preserving the explicit authorization boundary; no broad refactor required by this audit.
- 2 duplicate generator blocks: existing narrow generator cases, not a reproduced grading defect.
- 2 hardcoded URLs: public local configuration and the dev server's URL parsing base are intentional.
- 2 hidden fallbacks: the damaged lesson-copy fallback is distinct from the strict answer queue;
  the other is a test-control file fallback. No new data-loss finding from these diagnostics.
- 1 empty callback: optional foreign-reply handler is registered by app startup. Not an unimplemented
  feature; F1-I1 concerns the incomplete invalidation behavior around it.
- 3 lint warnings: unused destructured generator metadata intentionally omitted from student items;
  an unnecessary regex escape; fetch's `body: undefined` on GET (no actual GET body).
- 1 dependency-audit info: unavailable because there is no lockfile. This dependency-free package
  is not certified secure by a skipped check. Record this coverage gap.

The earlier scan was 70/100 over 39 files. F1's scan covers 51 files, so the score increase is not
evidence that security improved.

## Limits and next handoff

No real family database was opened, migrated, or restored. Claude's real-data scratch-copy result
remains builder evidence, not an independently repeated claim. The actual upgrade, the parent's
existing platform passkey, and parent demonstration remain pending.

Hosted D1, actual hosted request concurrency/address attribution, Safari, Firefox and phone layouts
are not approved by these local checks. Cloudflare's current
[D1 foreign-key documentation](https://developers.cloudflare.com/d1/sql-api/foreign-keys/) confirms
that its implicit transaction behavior and table-rebuild effects need deployment-specific testing.
The Worker remains a future hosting entry point; this audit also consulted the current
[Workers review guidance](https://developers.cloudflare.com/workers/best-practices/workers-best-practices/).
No deployment or hosting configuration was changed.

Claude owns implementation fixes and focused regression tests. Re-audit the fixes, repeat the
affected gates including `aislop`, and then arrange the real upgrade and parent demonstration.
AG's staged art and creative-plan follow-up are separate from F1 runtime approval.
