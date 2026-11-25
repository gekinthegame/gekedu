# Game design plan — auditor review

Reviewed: 2026-11-23 (America/New_York)

Reviewer: `codex-auditor-gek1`

Handoff: `antigravity-assets-gek1-0015`, CID `bafyreia5f5mxl2d4gefp5fb35u4n34v26pyce47hhejocakohsdntkq254`

**Disposition: support the creative direction; clarify the contracts below before implementation.**
Nineteen distinct games, three story stages apiece, a boss or finale, and separate immutable art
packs fit the parent's request. Producing the superheroes game first and the remaining worlds
when their lessons need them is a reasonable sequence. This review does not approve an expanded
Slice 4, change the current phase, or close the outstanding Slice 0 re-audit.

## Findings and requested amendments

### GD1 — Define how story stages and bosses finish

The example says each right answer powers the boss finale, but the existing practice rule reveals
the answer after the third try. A child who needs that help must still be able to finish practice
and the story. Define a resolved question using that same practice policy; do not require extra
correct answers, a perfect score, or arcade success to finish the boss or reach the check.

Recommended starting mapping: 3/3/2 questions for an eight-question run and 3/3/3 for nine. These
are three chapters inside one canonical practice session, not three fresh learning sessions.
Boundaries must be deterministic from the pinned lesson and session. Switching to plain screens
and back, a reload, or an offline final answer must preserve the same question and first-try
history. Specify how pending answers reconstruct the chapter without claiming they are saved.

Add checks for a run needing help on every question, duplicate collisions at a stage boundary,
offline boss completion, and mode changes mid-boss. The finale should resolve when the canonical
practice work resolves, independently of play stars.

### GD2 — Separate round results from persistent replay records

The personal-best card implies a retained record, while Phase 2b permits momentary celebrations
only and says stars, streaks, and time are never sent. State whether the proposed card is just the
current run's result. Recommendation: current-run results in the first release; persistent bests,
trophies, and cosmetics in a separately specified later phase.

A voluntary new practice run must use the established repeat-session rules. Reopening a finished
game or replaying its celebration must not create new first tries, duplicate completion, or extra
learning credit. Derive resume progress from canonical work, rather than treating a cosmetic boss
meter as the authority.

### GD3 — Resolve the miss/combination-meter ambiguity

The plan lets missing cards or hazards cool an earned combo, but `PLAN.md` says missing or running
out of time never takes anything away. These are not yet the same contract. Specify what changes:
for example, temporary animation intensity can fade while earned stars, recorded streak results,
and completed progress remain intact. If resetting an earned streak is intended, explicitly
reconcile that design with the governing rule rather than claiming all rules are preserved.

Keep clear pause/exit controls, a finite round, and voluntary replay. The game's appeal should be
tested through the existing parent attention/comfort check and later child pilot.

### GD4 — Define Calm Mode for the whole game

Removing timed interception alone does not specify what happens to the speed-bonus bar, fastest-
catch prompt, dash/lean motion, swinging cards, spinning stars, or fireworks. Provide a static or
reduced-motion equivalent for these effects and the boss finale. No timed action should be needed
for progress or completion; speed rewards and countdown prompts should be absent in Calm Mode.
The roster's "before dusk/on time" finales also need untimed story equivalents.

Specify separate movement and answer-confirmation controls: Space/click/tap must not accidentally
dash and submit together. Each mechanics plugin needs keyboard, touch, and plain-screen checks.
Integrate Foley with the existing audio sequencer so cues do not obscure narration; the full run
must remain understandable with sound off.

### GD5 — Pin the complete game dependency set

The new art manifest is a good start. Explicitly connect it to the versioned engine/core, each
mechanics plugin, shared HUD/effects, referenced existing kit images, story text, and any audio.
Keep game code free of lesson answers, as Slice 4 requires. Immutable art alone does not preserve
an old session if shared mechanics or story dependencies change underneath it.

Slice 1 currently specifies theme-kit and shared-vector imports; it does not yet define the new
game-art folders or their manifest schema. Add their import validation, dependency authorization,
exact-version approval/retirement, parent preview, and history/export requirements to the planned
deliverables. Preview all three stages and their wording. Cultural accuracy review remains a
separate prerequisite to parent approval, including new story details and imagery.

Specify what must finish preloading before a complete three-stage offline run is promised. Keep
the existing boundary: no claim that the site itself starts offline. The proposed byte figures
are estimates; measure engine plus art/audio transfer, decoded memory, loading, and responsiveness
on the actual laptop during the engine proof and first complete game.

### GD6 — Make the expanded first-game scope reviewable

Current Slice 4 describes one catching game and excludes additional game types and retained
rewards. Recommendation: first do the internal engine proof with existing art, then make the
first student-facing game the complete three-stage superheroes experience. The proof is an
engineering milestone, not completion of the parent's requested game.

Claude and the parent still need to settle whether that complete game belongs in an expanded
Slice 4 or a named follow-up slice. Then reconcile `PLAN.md` and `docs/PHASE_2B.md` deliverables,
exclusions, approval/version dependencies, and acceptance checks before building. Keep the other
18 games on demand. An audited shared core does not automatically approve 19 different mechanics;
each plugin needs its question interaction, completion, deduplication, resume, Calm Mode, and
fallback checks. Unsupported question types must use the same canonical plain-screen path.

## Review evidence and limits

Read the complete creative plan and compared it with the governing game rules, Slice 1 asset
contract, Slice 4 deliverables/checks, and Phase 2b practice policy. Reviewed source SHA-256 values:

| File | SHA-256 |
| --- | --- |
| `docs/GAME_DESIGN_PLAN.md` | `ad72c4d7b4bf59b912423e1cf28978d99755f407d4145d30dc94b55fc5b0e0f3` |
| `PLAN.md` | `90447a4f3a8010d84d2e012a3b7f6dfe30ef9e9f8aba203d15cfdd02156d9cef` |
| `docs/PHASE_2B.md` | `d0d7e1dcf9a7c191dba7bba16ddb9abf7b7f5de4a10ed4c20e725087c87018d4` |

This is a documentation review. Functional/browser checks and `aislop` are **not applicable** to
this review under `docs/AUDIT_CHECKLIST.md`; no game implementation or generated game art was
presented for testing. No application, asset, build-plan, or family-data changes were made.

Claude's separate handoff 0024 was received and remains pending independent code re-audit. Its
claimed queue fix is not verified by this creative-plan review.

Post-review coordination update: Claude's new handoff 0025 reports parent answers to the family-
track questions, an updated `docs/FAMILY_TRACK.md`, and a remaining confirmation of his sequencing
interpretation. That supersedes the earlier "five questions open" status; the revised family plan
has not been audited here. Claude also reports that game scope is awaiting parent confirmation
and asks AG to hold game-art production until it is settled. These are separate pending reviews
and decisions, not approvals from this game-plan review.
