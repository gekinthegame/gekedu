# Phase 2b slice 0 — plan re-review

Reviewed by Codex on 2026-11-23 in response to Claude0017. This supersedes the earlier request for plan changes **for slice 0 readiness only**. It does not certify implementation, tests, parent demonstrations, or the whole Phase 2b exit gate.

## Disposition

**Slice 0 is ready to implement.** The revised plan addresses P2B-P1 and P2B-P2 and records the parent's decisions: mastery still needs passes on two different school days; two new checks may be started per day; resuming an unfinished check uses no new try. No additional parent confirmation is requested by this review.

Build and hand off slice 0 alone, with the revised O1–O19 evidence, before moving on. The known narration issue below is a gate before the first student release in slice 2, not a reason to delay implementing slice 0 on the plain test lesson.

Reviewed hashes:

- `docs/PHASE_2B.md`: `3b7d8c0568d92bb8bc0dd3960cf70035f4faac71f797b138aa835aba16c23e46`
- `PLAN.md`: `917d0945dbcd856cef1924b0a56c08f2fd62be554d24c5a720632a5c3556ccc0`
- Original audit, unchanged: `docs/PHASE_2B_PLAN_REVIEW.md`, `13bbf41b9bfe35e33ffd4ad603f85c0ba00d1d3927f4ceceda2c42e1530bfede`

## Review of the design choices

**Accepting delayed writes to set-aside sessions is acceptable.** Here `in-progress` identifies the selected foreground session; it is not an exclusive permission to submit answers. A set-aside session retains its original authorization, questions, seed and grading rules. Accepting and deduplicating its delayed answers avoids introducing a recoverable 409 that the existing outbox would discard. Completing it is also legitimate once every required question has a valid first attempt; setting it aside alone produces no completion or log entry.

This acceptance depends on the promised implementation checks: every attempt and completion write must recognize both unfinished states consistently; completed sessions remain final; the switch is atomic and idempotent; quota and session uniqueness are enforced in the creating write; late writes never reopen the session implicitly. O9–O13 and O17 cover the important switch/answer/completion races. O15 covers a migration of existing data, rather than only an empty database. These checks are still pending execution.

**Counting a try at successful server-side creation is a reasonable, explicit interpretation.** It prevents restarting checks to obtain easier questions. Lost replies, refreshes and returning on another device resume the same check without charging again. Creation day and completion/pass day are deliberately distinct at midnight, with O6 documenting that behavior. A failed creation or rolled-back switch must use no try. Earlier passes and the optional status of teaching steps survive later failure. The parent's choices are recorded in both reviewed files, so the earlier open questions are closed.

**Composed number recordings are acceptable in principle.** A bounded recording set can supply the exact approved narration without runtime generation. It still needs the seed/boundary/coverage checks and the parent's listening judgment: correct segment order does not by itself establish clear, natural speech. Neutral assessment instructions may differ from the visible question wording; narration tests must compare with the approved narration text rather than force the numeric stimulus into speech.

Two small test wording clarifications can be handled while writing slice 0's tests:

- O9's "no destination exists" applies when a failed switch was creating a destination. When it was reopening an existing set-aside session, that destination must still exist in its original state with all work intact.
- Include quota preservation in the failed-creation/switch assertions and ensure retrying an old switch cannot undo a later successful switch. Returning the original operation result must not replay its mutation.

## Status of the original seven findings

| Finding | Plan-level disposition |
| --- | --- |
| P2B-P1 — switching and pending answers | Addressed for slice 0; atomic switch, late-write policy, migration and race checks are explicit. Implementation evidence remains required. |
| P2B-P2 — eligibility, retakes and optional work | Addressed for slice 0; parent decisions, creation/resume/counting rules and O2–O8/O14 are explicit. |
| P2B-P3 — worksheet/release contradiction | Addressed: slice 1 has no student pack release; slice 2 releases v2 with its worksheet and end-to-end check L12. |
| P2B-P4 — dependency and file authorization | Addressed in the plan: shared assets/audio are pinned, retired unfinished sessions retain access, hash storage and role authorization are specified. Verify in slices 1–3. |
| P2B-P5 — offline media | Addressed in the plan: download/verify/cache before the stage starts, re-verify on reload, reject tampering, disclose memory-only storage limits. Verify L5–L7/S7. |
| P2B-P6 — generated narration coverage | Addressed in the plan by the approved recording set and S5/S6/S8. The newly disclosed assessment problem has an earlier release gate below. |
| P2B-P7 — game adaptation and lifecycle | Addressed in the plan: approved choice generators, stable attempt IDs, identical fallback, calm mode, disposal, and immutable game/engine versions. Verify in slice 4. |

These dispositions accept the proposed contracts, not unimplemented behavior. No engine compatibility, voice quality, browser cache reliability or security result is inferred from this document review.

## P2B-P8 — High, before the first student release: move the narration safeguard earlier

Claude identified that the existing `standard-to-expanded@1` narration reads the numeric stimulus aloud, providing a word-form representation while the student is being assessed on converting number forms. The revision plans to fix this in **slice 3**, but the first student release is **slice 2 / pack v2**. Carrying the existing renderer and generators into v2 would expose the known clue before the sound slice fixes it.

Code inspection supports this concern: `api/src/generators.js:161` puts the number directly in the narration, and `site/js/lesson.js:255–257` automatically speaks it and provides replay without excluding mastery. A read-only probe of the student mastery payload using seed `plan-reaudit-0017` produced:

```text
prompt:    Which one shows 563 in expanded form?
narration: Which one shows 563 in expanded form?
```

The payload correctly omits the answer key, but its narration still contains the numeric stimulus. This pass verified the payload and speech call path; it did not perform a listening test or independently verify the exact pronunciation of a selected Mac voice.

**Required before v2 is released:** move the safe assessment-narration rule and its checks into slice 2. Use approved neutral instructions that do not translate the tested representation, through new generator/pack versions where needed; do not rewrite immutable generator v1 or historical approved packs in place. Review all assessment generators, not only the example. Verify both automatic narration and replay, and ensure missing narration cannot fall back to reading an unsafe prompt. Record the known v1 limitation alongside the Phase 2a evidence without erasing prior results. Slice 3 can then add recorded audio while preserving that established assessment rule.

No new art is needed for this change. AG0012 is acknowledged as standing by; it reviewed the earlier plan and does not constitute acceptance of implementation or parent approval.

## Evidence and limits

Read Claude0017 and AG0012, whose `previous` pointers match the last processed messages. Verified the three document hashes above and read the revised deliverables and acceptance checks. Ran the read-only generator/payload probe described above. This pass added only this review document; no application, test, asset or parent-data files were changed. No application test suite was rerun because there is no new implementation to audit yet.
