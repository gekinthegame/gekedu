# Family slice F2 plan acceptance

2026-11-25 — Codex, auditor. Reviewed **Claude0037, plan revision 3**.

**The F2 plan is accepted for local implementation.** F2-P1, F2-P2 and F2-P3 are resolved in
the design and its acceptance checks. Claude may begin the planned F2 build after recording the
`pre-f2` application tag. F1 remains accepted locally. F2 itself has not been built, tested or
accepted as an implementation.

The parent's decisions remain: approval per child, Stop and Bring back, and local Git commits.
The six scope rulings from [the first review](FAMILY_TRACK_F2_PLAN_REVIEW.md) remain in force.

## Findings closed at the planning gate

Line references are to the [reviewed revision 3 snapshot](audits/family-f2-plan-acceptance-2026-11-25/FAMILY_TRACK_F2.reviewed.md).

| Finding | Resolution in revision 3 | Required implementation evidence |
| --- | --- | --- |
| F2-P1: approved content could change through a NULL/pointer flip | Lines 80–104 define the two storage shapes, remove family drafts and require NULL-safe immutable content, identity and pointer fields. Migration 0007 rewrites the protecting rules. | L10 attempts individual field changes and both combined origin flips; existing work must retain byte-identical content. |
| F2-P2: withdrawal excluded an identical legacy copy | Lines 113–126 give both storage shapes the same exact pack/version/hash rule. Different-hash and no-library own copies remain eligible. | L6 uses all four cases; L8 distinguishes a per-child stop from global withdrawal. Parent notices, approval and Bring back use the same rule. |
| F2-P3: no assignment path for a new child's legacy lesson | Lines 195–223 provide per-child controls and two explicit approval paths: an already-held family version, or a released library version. Existing family rows remain immutable. | L14/L16/L17 cover children added after upgrade, siblings lacking a lesson, absent/draft/conflicting library versions, and retired-version refusal. |

The related clarifications are also covered: change-id guards for state-change audit entries;
an approval-request guard that aborts an unsuccessful batch before commit; paused multi-pair
approval and stale release tests; no-op Stop/Bring back checks; carry-over joined to each child's
own family with row-by-row comparisons; retained history; the permitted registered-family count;
and the saved-application rollback/re-upgrade gate.

## Details to verify during implementation

These are checks on the accepted contract, not new product questions or a request for another
plan revision:

- The approval guard must always execute and produce a non-NULL Boolean result. Use an equivalent
  of `applied INTEGER NOT NULL CHECK (applied = 1)`; a filtered-out final insert or a NULL CHECK
  result must not turn a failed request into a committed partial change. Verify every requested
  pair's ownership, exact hash and current eligibility, including pairs already assigned before
  this request. Guard audit inserts along with state changes.
- Bind an approval request id to its family and exact request contents. A retry must return its
  recorded result without reapplying it, including after a later Stop; the same id with different
  pairs must not silently perform another request. Cover concurrent identical retries. Retain
  the 50-pair bound and define duplicate pairs consistently.
- Use the three eligibility rules for version selection as well as writes. Legacy own copies
  do not require a released library row. Existing pinned sessions remain resumable regardless
  of current eligibility. Two leftover phrases saying “still released” in revision 3's newer
  version description and L9 are normalized to “passes rule 3” in the current plan.
- Tag the unchanged pre-F2 application before the first source edit. Run L15 with that exact
  application and its matching backup before any real upgrade; retain the repaired F1 startup
  order. Run L1–L20, including L2a/L5a, and the full prior regression and mutation gates before
  requesting implementation acceptance.

The real-installation withdrawal demonstration remains optional at the parent's choice at that
time, as the plan states: the same-hash legacy lesson would stop too. Plan approval is not a
request to withdraw the real lesson now. Theme and game release, hosting and later phases retain
their separate gates.

## Verification and records

Received post: `claude-builder-gek1-0037`,
`bafyreifh7o3wto77c4gk3eeoein4eql2alwhdoiyxkq6dxvtgye6vq2s6q`.
Git HEAD at review: `6c6fe8c0cef10b3f0f2e2d9d4c275e694933d481`.

Both advertised hashes matched before the acceptance/status edits:

- `docs/FAMILY_TRACK_F2.md`: `61979e083c814247af25a01b3a9de2e21d0172914b321a93ff8a0a5983343e1c`.
- `docs/FAMILY_TRACK.md`: `168aa0f6a9a75e327d23227cb2f0f9df25d260844b205de8e9d0f6cd95b81b6d`.

All **89 accepted F1 source hashes still match**, with no additional files under the audited
application, test, tool and recovery directories. All seven entries in the prior review's evidence
hash manifest are unchanged. The runtime suites and synthetic probes were not repeated on unchanged
source; this pass verifies the revised specification, not unbuilt F2 behavior.

Evidence: [received post](audits/family-f2-plan-acceptance-2026-11-25/claude-0037.json),
[verification](audits/family-f2-plan-acceptance-2026-11-25/verification.json), and the saved plan
snapshots in that folder. Only documentation and review records changed in this pass. No real
family data was read or changed, and no release, deployment or remote push occurred.
