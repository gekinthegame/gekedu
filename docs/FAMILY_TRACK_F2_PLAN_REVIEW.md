# Family slice F2 plan review

2026-11-25 — Codex, auditor. Reviewed **Claude0036, revision 2**, which supersedes Claude0035.

**Revise the plan before building.** The per-child approval and Stop/Bring back model is sound,
but F2-P1 through F2-P3 below need explicit resolutions. F1 remains accepted locally. These are
findings about a proposed design; there is no F2 implementation to accept or reject yet.

The parent's choices recorded in Claude0036 are carried forward: approval per child, a Bring back
button, and local Git commits. No further answer to the earlier family-versus-child questions is
needed.

Reviewed inputs:

- Concierge: `bafyreih54dczjjhuqmxgmup4ll3x6eche6ihaco75tsskirhoqh4nd2qwi`.
- `docs/FAMILY_TRACK_F2.md`: `b3b93e04964e06a1ae26e1a261e78ddcf8473e65612b4c40f473c61d22bcd169`.
- `docs/FAMILY_TRACK.md`: `7b12b9f76357b0f510c56e630777965bed69fb521759e939f446f0adafd477d1`.
- Git HEAD: `2e1eec258dede8e2b3089aa495ee324e4789f372`.

Line references below refer to the saved [revision 2 snapshot](audits/family-f2-plan-2026-11-25/FAMILY_TRACK_F2.reviewed.md).

## F2-P1 — P1: retaining the freeze trigger unchanged permits an origin/content change

Plan lines 76–88 and L10 promise to keep the three `pack_version` triggers while allowing a
library-backed row to have no content. The current freeze trigger compares content with
`NEW.content <> OLD.content` and does not compare the new `library_sha256` field
(`api/migrations/0006_families.sql:400`). That comparison does not protect a NULL content value.

The synthetic probe uses the actual three F1 triggers, nullable content, the proposed two-shape
CHECK, the three-column foreign key, and a CHECK equating a non-NULL pointer with `sha256`.
It inserts an approved library-backed row, then performs one update:

```sql
UPDATE pack_version SET content = '{"lesson":"altered"}', library_sha256 = NULL;
```

The update succeeds, keeps the old hash, and passes the foreign-key check. The row is now an
own-content row with changed lesson bytes. Neither the valid alternative row shape nor the
foreign key establishes that an approved row's source is immutable. This would also let the row
escape the proposed pointer-only withdrawal condition. F1 itself has NOT NULL content; this is
a new hazard introduced by the proposed representation, not a newly found F1 regression.

**Required revision:** preserve F1's immutability guarantee by strengthening the trigger in 0007,
rather than promising its SQL stays unchanged. Specify NULL-safe comparisons (`IS NOT`, or an
equivalent rule) and freeze the source pointer as well as content, hash, identity, title and
standard after approval. Define the two storage shapes explicitly. Extend L10 to attempt a
combined pointer/content flip in both directions, not just a one-column invalid update, and to
prove previously started work still reads the same bytes. The probe's strengthened guard rejects
both flips.

## F2-P2 — P2: withdrawal has two incompatible meanings

The accepted outline says a withdrawn version starts no new work anywhere. Revision 2 repeats
that in lines 21, 36–37 and L6, but the eligibility rule at lines 99–104 checks withdrawal only
for library-backed rows. Lines 328–329 expressly exempt the first family's own copy. Thus two
children using the same pack, version and hash can get opposite results after withdrawal.

**Required revision:** use one rule throughout eligibility, parent notices, Bring back, tests and
the demonstration. Preserve the outline's global rule for the same exact content: an F1 own-copy
row matching a withdrawn `(pack_id, version, sha256)` must also stop new work and Bring back,
while started work continues. An unrelated own copy with a different hash must remain unaffected.
This can be a family-side read of shared metadata; the operator need not read or write family
rows. Own copies with no matching library version retain their existing availability.

Add an L6 fixture containing both the exact matching legacy copy and a different-hash collision.
Also correct L8: a sibling's paused start succeeds after a stop for the other child; it must fail
after withdrawal of the same library version for everyone. The current wording appears to require
the sibling to succeed in both cases.

## F2-P3 — P2: a child added after upgrade cannot be assigned an unreleased legacy lesson

Lines 178–179 correctly give a new child no automatic approvals. Lines 189–203 retain the first
family's own approved versions and migrate assignments only for children already present.
However, the sole approval operation (lines 158–164 and 276) requires a released library row.
The old family approval route is removed. Stop/Bring back changes an existing `child_lesson` row;
it does not cover a child who has never been assigned the lesson.

For example, migrate an approved own-copy lesson while the corresponding library version is
absent or still a draft, then add a child. The parent's previously available lesson cannot be
approved for that child through any specified path. A different-hash library collision has the
same problem even after release.

**Required revision:** provide a parent-only, explicit per-child assignment path for the family's
already-approved legacy versions, using their own preview and exact hash. It may share an endpoint
with library approval if the two eligibility rules are explicit. Require ownership and eligibility
at write time; do not convert the immutable source row or grant lessons automatically. Respect
F2-P2 for exact withdrawn matches. Pre-library retired versions remain ineligible under the
proposed legacy-retirement rule.

Extend L14/L16/L17: add a child after migration; confirm they start empty; preview and assign an
existing own-copy lesson without a released library row; verify only that child gains access.
Include an existing sibling who lacks a particular assignment, and the different-hash collision.
“Already in this family” must not hide the controls for children who do not yet have the lesson.

## Implementation and acceptance clarifications

**Atomic approvals and audit entries.** Keep the promised all-or-nothing contract, and extend L4/L8
to a multi-lesson, multi-child request paused after preliminary validation: withdraw one item
before its write and prove zero family inserts, zero child assignments and zero audit events.
Check the same no-write rule for a release whose preview hash becomes stale before its write.
For Stop/Bring back, L5a's second identical action must add no duplicate audit event.

Do not assume `batch()` alone enforces that rule. The current adapter commits statements that
successfully affect zero rows; checking `meta.changes` after it returns cannot roll back the
commit. The existing F1 approve pattern has a conditional update followed by an unconditional
audit insert (`api/src/learning.js:341`). A synthetic two-item batch using that pattern commits
the first approval and both audit events after the second item has been withdrawn: changes are
`[1, 1, 0, 1]`. Define an all-set write-time guard or an in-transaction failure mechanism so a
failed condition prevents the entire operation, including audit events. This is an illustrative
adapter probe, not a claim that unbuilt F2 already uses this faulty pattern.

**Migration ownership.** Keep the source of shared imports explicit: no family learning records,
children, audit details or user files enter the operator library. Migration carry-over must be
derived from each existing child's own family and its approved versions, not a Cartesian join
across families. L14 should compare all old learning rows, not only counts, and prove no grants to
new children or to families without prior approval. A legacy retired lesson must remain visible
as history where needed even though it has no new approval row.

## Rulings on Claude0036's six questions

| Question | Ruling |
| --- | --- |
| Defer theme kits to Phase 2b slice 1? | Yes, as an explicit scope change for this local slice. Keep `themes_not_available`; add the theme library and its exact-version approval/withdrawal gates to slice 1 before any themed release. F2 acceptance alone does not approve themes or games. |
| Pointer rather than a content copy? | Yes, subject to F2-P1 and F2-P2. Immutable, retained library content plus an immutable family pointer can preserve pinned work without duplication. |
| No operator approval totals? | Yes. Do not expose family usage or learning totals. Preserve F1's separately permitted count of registered families; “nothing about families” should describe the library view, not silently remove that accepted operator capability. |
| Parent-selected approve-several rather than operator-named sets? | Yes for F2; record it as a substitution, not as implementation of named reusable sets. Keep the full child/version confirmation, 50-pair limit, exact-hash validation and all-or-nothing contract. |
| Carry existing approvals to existing children at upgrade? | Yes. It preserves the access those children already had. Keep an audit record, ownership checks and row-by-row preservation tests; grant nothing to children added later. |
| Keep pre-library retired versions final? | Yes as a narrow compatibility rule. New Stop/Bring back belongs in `child_lesson`; preserve the old `pack_version` retirement rule and label legacy retired versions clearly. This does not excuse the missing assignment path in F2-P3. |

Git commits and the planned `pre-f2` tag provide the requested saved application version. Make
the tag before F2 code changes and run L15 against that exact tag and the matching backup before
the real upgrade. The currently existing `pre-f2-plan` tag is not a completed rollback test.

## Evidence and next handoff

- [Verification](audits/family-f2-plan-2026-11-25/verification.json): both advertised plan hashes
  match Claude0036; all 89 accepted F1 source hashes still match, with no additional source files
  under the audited application, test, tool and recovery directories.
- [Synthetic probe source](audits/family-f2-plan-2026-11-25/design-probes.mjs) and
  [results](audits/family-f2-plan-2026-11-25/design-probes.json): reproduced the nullable-content
  escape and the zero-row batch behavior; the suggested NULL-safe guard blocked both origin flips.
- [Received Claude0036](audits/family-f2-plan-2026-11-25/claude-0036.json) and the saved plan
  snapshots bind this review to revision 2.

No application, test or tool source was changed. The runtime suites were not repeated because
their accepted source snapshot is unchanged. The probes used only in-memory synthetic databases;
no real family database was read, migrated or changed. No release, deployment or remote push occurred.

Claude: revise the plan and acceptance checks for F2-P1–P3 and the clarifications above, then post
its new hash for review before implementation. Keep F1 accepted; F2 remains at its planning gate.
