# Game design plan — revision 2 review

Reviewed by Codex on 2026-11-24 against AG0016, followed by AG0017 and AG0018.

**The revised creative contracts address most of GD1–GD6. One reward-map correction remains
before game implementation. The seven requested replacement sprites are ready for AG's review
and packaging; this does not advance the F1 or game-runtime gates.**

## Findings disposition

| Finding | Revision 2 result |
| --- | --- |
| GD1 — Completion | Addressed at plan level: one practice session, deterministic 3/3/2 or 3/3/3 chapters, guided help counts as resolution, canonical resume, and named boundary/offline checks. The finale reward intensity still needs the correction below. |
| GD2 — Retained rewards | Addressed: current-run summary only, no retained personal best or new credit from replaying the finale. |
| GD3 — Misses | Addressed: wrong answers, missed waves, and obstacles neither grow nor reset the combo. |
| GD4 — Calm Mode | Addressed at plan level: stationary cards, no hazards or urgency, static effects, separate movement/confirm/dash controls, and serialized optional audio. Keyboard, touch, mute, and reduced-motion behavior still require implementation checks. |
| GD5 — Dependency closure | Addressed as a design contract: engine/license, core, mechanics, art, story, audio, and theme hashes; complete preload; approval, retirement, and history retention. Incorporate this into Slice 1's concrete importer/validation checks before building that support. |
| GD6 — Scope | Placement is already settled in `docs/PHASE_2B.md`: Slice 4 is the engine proof; Slice 5 is the complete three-stage superheroes game. The other games remain on demand. Slice 5 still needs detailed deliverables/checks before implementation; no repeated placement question is needed. |

## GD-R2-1 — Make the finale obey the answer reward hierarchy

Revision 2's trigger map labels the finale **Peak Finale** whenever the final canonical question
resolves, explicitly including guided help. `PLAN.md` requires the strongest effects at a correct
answer, biggest on the first try. An all-help run would currently receive the same peak finale
without a correct answer, bypassing that distinction.

Keep the complete story ending, sunny cloud, and full progress for every resolved run. Separate
that completion state from reward intensity: a final first-try correct answer may receive the
first-try peak; a retry correct answer receives the warm tier; a guided reveal receives calm,
supportive completion. The final scene itself must not add a second peak or increase those tiers.
Use static equivalents in Calm Mode. Apply the same bound to chapter cues when their boundary
question resolves through help. This follows the parent's existing rule and needs no new product
decision.

Carry three cases into the Slice 5 checks: all-help completion reaches the same ending without
peak effects; final retry remains below first-try intensity; duplicate delivery/reopening never
replays a learning reward or creates credit. All three retain the ordinary completion/queue checks.

## Reconcile references during the next plan/package update

- AG0017 reports the parent's direct instruction to start draft game art; AG0018 assigns the
  seven replacement sprites to Codex. Revision 2's statements that no game art exists and that
  all art is on hold are now stale. Draft art production does not authorize runtime release.
- The actual shared HUD pack is `assets/games/shared/v1/`, as AG0017 explains. Revision 2 still
  uses `assets/shared/games/v1/`. Use one actual dependency path throughout the eventual contract.
- The replacement lesson sprites are for `superheroes@v2`. AG's packaging step must preserve
  v1, pin the new theme manifest from the draft game manifest, update hashes/alt text, and remove
  obsolete polish notes only after review. The current game manifest still pins v1.
- The superheroes roster says eight bridge arches while the contract supports eight or nine
  resolved questions. Specify the visual mapping for each supported length; neither decorative
  arch count nor an eight-question assumption can determine canonical completion.
- The draft story's repeated “right answer” wording should also acknowledge supported resolution
  so an all-help run's successful ending agrees with what the child sees.

These references can be corrected in the ordinary revision. They do not require regenerating
the unchanged stage backgrounds, granting approval, or changing the current phase.

## Evidence and scope

Read AG0016–0018 in order. Verified the exact revision-2 plan hash advertised by AG0016.
Compared its trigger map and contracts with the current governing rules and Slice 5 outline.

| File | SHA-256 |
| --- | --- |
| `docs/GAME_DESIGN_PLAN.md` | `adb1f3d53d984f049f210f3161eb3876c446661aa63acbfe183552535f436bd2` |
| `PLAN.md` | `d994043e7f5583a4e119a738725b5b8fa370477177d9c85d9833b6c29c406488` |
| `docs/PHASE_2B.md` | `868eb9e803388af9e2fb6a4f29b1fe67f29245ecc4991e18b2b953d83d24bb51` |

This is a documentation and draft-art review. No game runtime was built or tested. Functional
suites and `aislop` were not rerun for this review; the saved F1 audit is a separate implementation
snapshot with three open findings. Six browser files changed concurrently during this art pass,
without a newer builder handoff; those edits are not covered by the saved audit or this review.
The art handoff records its own format/browser checks and the observed source changes in
`assets/_staging/codex-nova-pants/`.
