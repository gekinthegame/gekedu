# Integration candidate: AG-11 (data safety, L5b games) with main

For independent review before anything is merged into main. Built on the
coordinator's answer #1747. Main is unchanged at `db181c94`.

## What is frozen

- Branch `integ-ag11-main`, tested commit `a143e6a4`. A later commit on the
  branch adds only this folder.
- Working copy: `~/.local/share/gekeducation-worktrees/integ-ag11`.
- Base: main `db181c94` (home Wi-Fi link, CL-10, switched off).
- Merged in: `claude-ag11-ds-i1` at `25f9f8a7` (AG-11 data safety with the
  restore repair, and the L5b games that branch carries).
- Not in it: AG-12.
- `candidate-vs-main.patch` is `git diff --binary db181c94 a143e6a4`:
  72 files, 8,085 lines added, 477 removed.

## Commits

1. `0c415095` the merge. Conflicts in `site/js/api.js`,
   `site/js/parent-home.js` and `tools/dev-server.mjs`, both sides kept.
2. `ae1e64a2` changes beyond the merge (8 files, 24 lines added, 8 removed).
3. `a143e6a4` two texts in `tests/billing-removals.mjs` brought up to date.

`after-merge-changes.patch` is `git diff 0c415095 a143e6a4`, the whole of 2
and 3.

## Changes that are more than a merge

- Over the home Wi-Fi link, downloading or deleting a family's or a child's
  data, and game previews, are refused with 404. Their cards and buttons are
  not shown, and pages get no game address. The game server stays on this
  computer alone. This is a decision of mine made while resolving the merge;
  please judge it.
- `site/js/data-safety.js` and `api/src/app.js`: billing and Stripe are named
  on the data safety page only where payments are switched on.
- Removal tests: five expected texts updated in the wifi, game-preview, games
  and billing removal files. One of the billing texts was already stale on
  main since the home Wi-Fi link merge; the others changed with AG-11.

## Database

Migrations `0015_game_previews.sql` and `0016_data_safety.sql` come with it.
A real upgrade of the family's data has not been done and is not asked for
here.

## Checks, all on `a143e6a4` unless said

| Check | Result |
| --- | --- |
| `npm test` | 798 passed, 0 failed |
| `npm run check:scope` | exit 0 (run on `ae1e64a2`; `a143e6a4` changes one test file only) |
| `npm run check:publish` | exit 0 (same note) |
| wifi, data-safety, game-preview, games removals | exit 0 each (same note) |
| billing removals | 55 of 55 noticed, 2 controls passed |
| clean-checkout | passed: 2,889 files, fresh database, 798 tests |
| browser: home-link, data-safety, billing, auth, parent-tabs, families, operator-idle, parent-idle, library, lessons | all ten passed, Chrome 159.0.8154.110, one at a time |
| scanner (AIslop 0.16.1) on the 68 changed code files | 97, four warnings |

Scanner warnings: `api/src/app.js` and `tools/dev-server.mjs` are over 400
lines (1,059 and 547); one function in `api/src/games.js` is over 80 lines;
`site/config.js` holds a fixed address. None repaired here.

An earlier billing removals run on `ae1e64a2` failed on two stale texts.
`a143e6a4` repairs them, and the log here is the passing rerun.

## Not done

- No review of AG-11's or L5b's own code by me beyond the merge.
- No upgrade of real data, no install, nothing activated, nothing released.
- No game has been played by the parent. No game may be released before that.
- The home Wi-Fi link stays switched off.

## Authority

The owner said yes in my session to merging the whole AG-11 branch into main
once the coordinator confirmed both parts cleared. The coordinator asked for
this candidate and an independent review first. Merging it after a pass is
within that yes; I will still tell the owner before I merge.
