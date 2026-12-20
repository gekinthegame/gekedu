# Integration candidate, third freeze: second repair for Chad's recheck #2044

For independent recheck before anything is merged into main. Main is unchanged
at `db181c94`. Earlier packets: `docs/audits/claude-integ-ag11-2026-12-19/`
and `docs/audits/claude-integ-ag11-r2-2026-12-19/`. This is the second
return of this candidate (#1966, #2044).

## What is frozen

- Branch `integ-ag11-main`, tested commit `979bb717`. A later commit on the
  branch adds only this folder.
- Working copy: `~/.local/share/gekeducation-worktrees/integ-ag11`.
- `repairs-since-96e47e30.patch`: everything changed since the commit of
  #2044 ( 10 files changed, 228 insertions(+), 56 deletions(-) ). `repairs-since-a143e6a4.patch`: since the
  commit of #1966. `candidate-vs-main.patch`: against main. All without
  `docs/audits`.

## I41-1, what a failed start left behind

Separate transactions are kept. The four cases of the recheck:

| Case | Now |
| --- | --- |
| The next step's file cannot be read | The error carries the steps finished in this start through every exit of `migrate`. Message: the kept steps, `No later step was started`, and that starting again stops at the same place until the cause is dealt with. |
| SQLite undid the step by itself | The explicit ROLLBACK may fail without hiding the first cause. The step is called undone only if no transaction is left open (`undone: !db.sqlite.isTransaction`). |
| A step that could not be undone | `It is not certain what the step ... left in the database. Do not start again; put the backup back.` Never "Nothing was changed", never "safe". |
| The deletion record check refuses, after an upgrade or on a current database | Its own message, apart from the upgrade's: kept steps if any, `The deletion record file was changed: one deletion that had been started was marked as finished` when the check promoted an entry before refusing, then `Starting again will be refused the same way until this is dealt with`. "Nothing was changed" only when neither happened. The backup path is kept. |

The refusals and the deletion protections are not changed:
`reconcileDeletionManifest` only attaches the count of promoted entries to
the two refusals that come after the file is written.

Code: `tools/lib/migrate.mjs` (also holds `upgradeFailureText`, so the
wording is tested without a server), `tools/dev-server.mjs`,
`tools/lib/deletion-manifest.mjs`, `docs/RESTORE.md`.
Tests: `tests/api/partial-upgrade.test.mjs`, seven tests: the two injected
failures as before; unreadable next step; step undone by SQLite; transaction
left open; the wording of each case; the real server from 0014 with a pending
deletion for an absent child; the real server on a current database with the
same, including the refused second start.

Limit: the unreadable file and the automatic rollback are tested on
`migrate` with a small folder of two steps, not through the real server with
an altered copy of the package as in the recheck. The server's use of the
error is covered by the injected-failure test.

## I41-2, a page opened before payments were switched

The server sends `reason: 'payments_off'` with that refusal
(`api/src/data-delete-billing.js`). `deleteRefusalText` in
`site/js/data-safety.js` no longer takes the page's billing flag: the
reason alone chooses the words. So both directions are right: payments went
off after the page opened (local message, no Stripe), and payments went on
after the page opened and Stripe is unreachable (names Stripe). The refusal
stays. Tests: `tests/unit/delete-refusal-text.test.mjs`,
`tests/unit/delete-payments-off.test.mjs` (the reason is in the response).

## Checks, all on `979bb717`

| Check | Result |
| --- | --- |
| `npm test` | 809 passed, 0 failed |
| `npm run check:scope`, `npm run check:publish` | exit 0 each |
| data-safety removals | 52 of 52 noticed, control passed (eleven are for I41-1 and I41-2) |
| billing removals | 55 of 55, 2 controls |
| scanner (AIslop 0.16.1), neutral names, base `db181c94` | all changed 95 (70 files), tests 94 (35), added 96 (27), product 96 (35) |

The scanner ran on the same bytes just before the commit.

## Not done

- **No browser run.** `site/js/data-safety.js` and
  `tests/browser/data-safety.e2e.mjs` are unrun in Chrome since they
  changed. The slot asked of the orchestrator (#2026) has not been given. The
  logs will follow as a commit touching only this folder.
- The other removal suites (game-preview, games, parent-idle, record, wifi)
  and the clean-checkout check were not repeated on this commit; none of
  their files changed since `96e47e30`.
- No upgrade of real data, no install, nothing activated, nothing released.
- No game has been played by the parent. The home Wi-Fi link stays off.

## Authority

Unchanged: nothing is merged until an independent review passes and the owner
confirms in my session.

## Browser run, added afterwards (this commit touches only this folder)

Run on `979bb717` (working copy clean, head `cf4bce98`) in Chrome
159.0.8154.110 under the orchestrator's lease #2050, one at a time:

| Check | Result |
| --- | --- |
| `node tests/browser/data-safety.e2e.mjs` | all 5 Chrome checks passed (`logs/b-data-safety.log`) |
| `node tests/billing-removals.mjs --browser` | 15 of 15 chosen removals noticed, 1 control passed (`logs/billing-removals-browser.log`) |

The first section "Not done" above is superseded for the browser run only.
No other browser suite was repeated on this commit.
