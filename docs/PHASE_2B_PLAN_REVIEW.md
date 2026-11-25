# Phase 2b plan audit — Claude handoff 0016

Reviewed by Codex on 2026-11-23. This is a review of proposed behavior against the current Phase 2a implementation, not a test result for Phase 2b code.

Reviewed inputs:

- `docs/PHASE_2B.md`: `ed332ff1bb78259dc5e4e2db55a581ee667656a4dcdd792850b4b7dcce3f2e11`
- `PLAN.md`: `27037a6407e9adb2447cabc4ca6c97d6b0c3eb8938306092112aae0eb6c96850`
- Claude messages 0013–0016, processed in order; 0016 supersedes the earlier document hashes.
- Current session schema, start/attempt/completion routes, browser outbox, generators, security policy and Phase 2a checks.

## Disposition

**Changes requested before slice 0 begins.** Resolve P2B-P1 and P2B-P2 and record the parent's two outstanding mastery decisions. The later findings must be resolved before their respective slices; they need not force all five slices into one implementation.

The direction is sound: mastery access independent of teaching, skipped work never credited as completed, server grading unchanged, immutable approved dependencies, parent-owned approvals, pack-pinned narration, and games restricted to practice. Pack-level audio does not weaken kit immutability if its exact bytes, source wording and approval are pinned independently. The private API is a reasonable place to serve approved media; its authorization and offline contract need the details below.

## Required plan changes

### P2B-P1 — High, slice 0: switching sessions needs its own atomicity and pending-answer contract

**Plan:** D0.3, O5, O7, O9. The existing O7 tests completion atomicity; it does not cover setting one session aside while starting or resuming another.

**Evidence:** `api/src/learning.js:366` refuses new attempts for any status other than `in-progress`; the insert repeats that condition at line 386. `site/js/outbox.js:55–61` removes queued operations after non-network, non-authentication errors, including 409. The browser also stores only one lesson snapshot (`outbox.js:10–11,36–38`). A delayed answer from another tab/device could therefore be rejected and discarded if the new set-aside status is added without changing this protocol. This is a risk in the proposed change, not a claim that set-aside is implemented already.

Specify an atomic, idempotent switch with the expected current session, the destination session, and conflict behavior. Decide how pending answers and pending completion are reconciled before/after a switch. A recoverable set-aside conflict must retain the operation durably and provide a resume/reconciliation path; it must not fall through the permanent-discard branch or block unrelated work forever. Preserve original session IDs, seeds, attempts and pinned versions when resuming. Reject stale writes consistently without falsely reporting them saved. Define the scope as one active session **per pack**, matching the existing index, unless a broader scope is intentionally chosen.

Add tests for switch versus answer, switch versus completion, two simultaneous switches, duplicate switch after a lost reply, offline answers arriving from a second tab/device, and restart after a failure at every switch write. A failed switch must leave the previous state recoverable, with no fabricated completion or duplicate attempt. Also test a set-aside session after its pack/kit is retired.

The migration needs an explicit preservation check: `0002_learning.sql:49,59` currently allows only two statuses and requires completion fields for every non-active session. Add a new migration that preserves existing sessions, attempts, immutable-result triggers and foreign keys; do not rewrite migration 0002 or reset family data to introduce the status.

### P2B-P2 — Medium, slice 0: define the complete check eligibility and optional-work rules

**Plan:** D0.1–D0.6 and O2–O4. "Always offered" does not yet explain same-day behavior after a pass, the proposed daily cap, or an unfinished mastery check. The two-day and daily-limit questions are still open; neither proposal is approved by this audit.

After the parent's answers, distinguish **starting another check**, **resuming an existing check**, and **counting a mastery day**. Define what consumes a daily allowance, the school-time-zone day used, and behavior across midnight, reload, duplicate requests, pack revisions and devices. If a cap is selected, enforce it atomically across the standard, not as a browser counter or a per-version allowance. Leaving and returning to an unfinished check should resume the same questions and attempts, not provide unlimited fresh seeds. Do not silently impose two tries under the parent's "at any time" instruction.

Add checks that a later failed retake does not erase an earlier passing day or make previously optional lesson steps mandatory. Optional learning/practice must remain accessible after the first pass and after mastery, while spaced reviews keep their existing schedule. Current `learning.js:124–128` routes mastered lessons only to review/wait, so this behavior needs explicit coverage. Record an unattempted step as optional/not done; do not invent a completed or skipped session merely because the child passed a check. Verify the parent view after later resuming and completing previously set-aside work.

### P2B-P3 — High, before slice 1 release: the worksheet gate contradicts the slice order

**Plan:** slice 1 releases themed pack v2; every slice releases another approved version; D20/W3 refuse approval of a themed pack without a worksheet; worksheet content and its review/printing arrive only in slice 4.

As written, the first three themed releases cannot pass their own approval rule. Resolve the dependency explicitly: either bring the minimum worksheet content, parent review and usable worksheet step forward with the first themed release, or keep intermediate packs as parent-only drafts until all required lesson components exist. Preserve the parent's requirement that released lessons include worksheets. Do not add a broad validation exemption merely to get an early slice approved.

Add an acceptance check for the actual first student-release path, including its worksheet. A worksheet remains practice evidence and never gates the mastery check or creates mastery credit.

### P2B-P4 — High, slices 1–2: pin and authorize the full dependency set, including retired snapshots

**Plan:** D2 serves files belonging to an approved kit; D6 permits started sessions to resume after retirement; D8 uses shared SVGs; D9 introduces audio that deliberately does not belong to a kit. These do not yet form one consistent file-serving contract.

Define the pack/session dependency manifest to include the exact shared-asset manifest/files as well as kit and pack-owned audio. A kit manifest alone does not pin `assets/shared/v1/`. All dependencies need approval checks, durable immutable storage, hash verification and retention after retirement; startup verification alone must not allow later replacement of served bytes.

Write the authorization table: signed-in parent reviewing a draft; signed-in student using approved content; an existing active or set-aside session using retired pinned content; anonymous and recovery sessions; unknown hashes and files outside the dependency set. Hash knowledge is an address, not authorization. Retirement must block new work while keeping the pinned files needed by existing sessions and historical parent review available.

Extend T2/T3/T6 with actual browser image/audio loads under credentials, Origin/CORS and the narrowly specified CSP, plus direct HTTP denial cases. Include shared SVGs and pack audio, not just PNG/WebP. Define allowed file types, paths and SVG handling before importing/rendering them. Preserve `site/` publishing isolation and avoid granting file access just because a guessed path exists.

### P2B-P5 — High, before themed offline claims: loaded media is not yet an offline-resume contract

**Plan:** the decisions section limits offline work to files the browser has already loaded, while D5/T7 pause on unavailable pinned files and G3 retains the Phase 2a offline/reload promise.

A student can lose the API before the next pose, sound or screen has ever been requested. Completing the current screen does not show that the rest of the started stage survives. Specify when the stage's required dependencies are downloaded, verified and retained, and when the UI may claim offline readiness. Define cache/storage failure behavior and what happens to optional narration versus an essential stimulus. Do not silently substitute another theme or mark an unavailable listening item answered.

Add a browser check that starts a themed stage, disconnects the API before later assets are first displayed, reloads the still-available site, and resumes without losing answers or changing dependencies. Exercise corrupted cache entries and storage failure. Keep the existing distinction: this phase need not add a service worker or promise that an uncached site loads with the entire network off.

### P2B-P6 — Medium, slice 2: pre-generated narration must cover generated questions

**Plan:** D9 generates audio before student use and S11 tests source swapping. The current lesson is not entirely fixed text: `api/src/generators.js:119–120,148,161,174` emits number-specific prompts/narration from session seeds.

State how the approved audio catalogue covers that dynamic wording without runtime TTS: for example, an explicitly bounded pre-generated phrase bank or approved ordered segments. Bind each playable line/segment to the matching text and file hash, and keep this mapping in the approved pack dependency set. Record the chosen Mac voice and generation settings. A voice-source swap must create new dependencies and a new pack approval, as already proposed.

Add tests across multiple seeds and boundary values that displayed and spoken numbers agree, no uncovered runtime line calls a voice service, replay preserves order, and assessment narration contains no answer or practice feedback. This is separate from whether the parent likes the voice, which remains a parent check.

### P2B-P7 — Medium, slice 3: specify question adaptation, catch deduplication and immutable game code

**Plan:** D15/D16 and G2/G7 promise the same questions through falling answer cards and plain fallback. In the existing practice pack, four of eight questions are `number-entry` (two expanded-form and two base-ten-block questions); the other four are choices. A card game cannot assume all canonical questions already have answer choices.

Choose a reviewed mapping: keep unsupported types on the plain screen, or introduce deterministic, versioned choice/distractor data for the game and its fallback. Submit the canonical answer value/index for the same item/session. Do not generate a fresh question set, seed or first-try opportunity when switching modes. Any educational change belongs in the new approved pack/generator version.

One collision must create one stable attempt ID, even if the engine fires repeated callbacks, two cards overlap, a response is delayed, or the student switches to the plain screen while an answer is pending. Test those cases, not only duplicate HTTP delivery. When timers are off or reduced motion is on, define a mode that does not require a timed interception. On leaving practice, dispose of the game loop, input listeners, timers and pending effects; test navigation directly from a running game into mastery/review, not just a fresh assessment page.

Pin the game implementation and engine file hashes behind the pack's game version, retain old executable versions needed by pinned sessions, and refuse an in-place edit. Record the exact engine artifact, source/version, license notice and any local modifications; hash agreement alone only establishes identity. The browser spike should use a representative themed scene and the actual media path under the intended CSP, with no external requests or security-policy relaxation. It does not establish a size or performance result until measured.

## Documentation cleanup

- The slice introduction says the gate is claimed after "all four" although there are five slices.
- R1 tests only pack v2, although later slices create later versions. Name the final released pack and retain regression cases for older pinned sessions.
- `PLAN.md`'s opening status still says Phase 2a audit/demo pending and Phase 2b unstarted; later status/details differ. Its Phase 2b audio step still treats voice choice as open. Reconcile these with the recorded decisions without rewriting historical evidence.
- D1 says all kits are imported as drafts, while "Not in this phase" defers the other 18. State whether all are discoverable for parent review or only superheroes is imported; either way, discovery must not approve them.

## Asset handoff receipt and verification

Read AG0011. Independently checked all four promoted final-kit manifest hashes against Codex0022, the superheroes manifest against Claude0014, and catalogue hash `9bad90065f5ce0ca97e8575e3f7773f16c76ec339e29ed882d2476894b8942de` against AG0011. The provenance archive exists at `.archive/asset-production-provenance-2026-11-23/`. `node tools/verify-assets.mjs` passed for all 19 kits and 32 shared SVGs during this review.

AG reports its independent artist acceptance of the four Codex final kits. This audit does not claim parent approval, independent cultural approval, or a new visual review of AG's Mexico/Peru kits. The first lesson's superheroes selection is distinct from exact-version approval in the studio.

## Validation limits and next handoff

This review changed only this audit document. No application implementation or parent record was changed, and no application test suite was rerun for a plan-only review. The cited code paths establish the design gaps; the proposed race, cache, migration and game checks still need implementation evidence.

Claude: revise the affected deliverables/checks, resolve the already-open mastery decisions with the parent, and send the new document hashes. Slice 0 can be reviewed for readiness independently once its two findings and decisions are resolved. Later slices remain subject to their own checks and demonstrations. No approval to start coding is implied by receipt of this report.
