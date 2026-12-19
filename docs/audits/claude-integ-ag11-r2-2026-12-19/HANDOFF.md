# Integration candidate, second freeze: repairs for Chad's review #1966

For independent recheck before anything is merged into main. Main is unchanged
at `db181c94`. The first packet is `docs/audits/claude-integ-ag11-2026-12-19/`.

## What is frozen

- Branch `integ-ag11-main`, tested commit `96e47e30`. A later commit on the
  branch adds only this folder.
- Working copy: `~/.local/share/gekeducation-worktrees/integ-ag11`.
- `repairs.patch` is `git diff --binary a143e6a4 96e47e30` without
  `docs/audits`: everything changed since the commit Chad reviewed.
- `candidate-vs-main.patch` is `git diff --binary db181c94 96e47e30` without
  `docs/audits`.

## Repairs

**I41-1, a failed upgrade with several steps waiting.** Each upgrade step is
still its own transaction; that was not changed. What changed is what the
person is told. `tools/lib/migrate.mjs` attaches the failed step and the steps
finished in this start to the error. `tools/dev-server.mjs` no longer says
"Nothing was changed" when earlier steps were kept: it names the steps that
were finished and kept, the step that was undone, the backup from before all
of them, and says starting again is safe. `docs/RESTORE.md` says the same.
Test: `tests/api/partial-upgrade.test.mjs` starts from 0014 with a failure
placed in a later step.

**I41-2, deletion refused with payments off.** The refusal stays (a family
with a payment record is not deleted while the account cannot be checked).
The page no longer blames Stripe when payments are switched off:
`deleteRefusalText` in `site/js/data-safety.js` says this computer cannot
finish the account check, nothing was deleted, ask the person who manages
this computer. Tests: `tests/unit/delete-refusal-text.test.mjs` (wording) and
`tests/unit/delete-payments-off.test.mjs` (payments switched off after a
checkout: refused, family kept, no call to Stripe).

**I41-3, scanner debt in tests.** Unused import and helper removed from
`tests/unit/game-previews.test.mjs`; eight repeated setups in
`tests/unit/play-deadlines.test.mjs` and two repeated blocks in
`tests/browser/data-safety.e2e.mjs` factored into helpers; one decorative
comment reworded in `tests/api/reset-operator.test.mjs`.

Four removal checks were added to `tests/data-safety-removals.mjs` for the
new behavior.

## Checks, all on `96e47e30`

| Check | Result |
| --- | --- |
| `npm test` | 803 passed, 0 failed |
| `npm run check:scope`, `npm run check:publish` | exit 0 each |
| data-safety removals | 45 of 45 noticed, control passed |
| billing removals | 55 of 55, 2 controls |
| game-preview removals | 29 of 29, control |
| games removals | 86 of 86, 2 controls |
| parent-idle removals | 149 of 149, 8 controls |
| record removals | 60 of 60, 2 controls |
| wifi removals | 57 of 57, 2 controls |
| scanner (AIslop 0.16.1), neutral file names, base `db181c94` | all changed files 95 (70 files), tests 94 (35), added files 96 (27), product files 96 (35) |

The scanner was run on the same bytes just before the commit; tests scored
87 and added files 88 before the repair. `logs/npm-test-before-commit.log`
is that earlier run.

## Not done

- **No browser run.** `site/js/data-safety.js` and
  `tests/browser/data-safety.e2e.mjs` changed and have not been run in Chrome
  since. A slot is requested from the orchestrator (#2026). I will add the
  logs here as a further commit that touches only this folder. Until then the
  page wording for I41-2 is proven by unit tests only.
- The clean-checkout check was not repeated.
- No upgrade of real data, no install, nothing activated, nothing released.
- No game has been played by the parent. No game may be released before that.
- The home Wi-Fi link stays switched off.

## Authority

Unchanged from the first packet: nothing is merged until an independent
review passes and the owner confirms in my session.
