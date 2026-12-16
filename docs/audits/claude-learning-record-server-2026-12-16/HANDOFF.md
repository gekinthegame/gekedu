# Learning record, server part

Candidate: `ad62532` on `learning-record` (working copy of the same name), on top of main `9826bd6`. Reviewer: Chad.
Design: `docs/LEARNING_RECORD.md`, passed at `7e6af3b` (`docs/reviews/chad/LEARNING_RECORD_0993_DESIGN_RECHECK.md`).

## In this review

- `api/migrations/0013_learning_record.sql`, `api/src/record*.js`, the changes in `api/src/app.js`, `scope.js` and `worker.js`, and in `tools/dev-server.mjs`.
- `tests/unit/record.test.mjs`, `tests/unit/record-packet.test.mjs`, `tests/helpers/record-world.mjs`, `tests/record-removals.mjs` (the server
  removals), the time zone test in `tests/api/startup.test.mjs`, and the older tests whose lists of tables, routes and migrations grew.

**Not in this review:** everything under `site/`, `tests/browser/record.e2e.mjs` and the 12 browser removals. They are committed on the same branch
and have never been run in a browser. They come later as a hand-off of their own.

## Different from the passed design

- The titles of readings are a list in the entry's own row (`readings`), not a table of their own. One statement writes the
  entry with its titles, so there is no state between the two. E6a's "a failure between writing an entry and its titles" cannot arise.
- The time zone has its own table `record_zone`.

The design text was changed to say both, after the pass.

## Checks, all run by the builder on `ad62532`

- `npm test`: 705 passed, 0 failed (`npm-test.log`). Scope and publish checks passed.
- Server removals: 37 of 37 noticed where expected, control passed (`removals-server.log`).
- AIslop 0.16.1 over the changed files: product 97 (9 files), tests 95 (14 files). The findings are in three older files
  that this change made a little longer or touched (`app.js` and `families.test.mjs` too long, a long function in
  `library-upgrade.test.mjs`), and one made-up id in `billing.test.mjs`.

| Design check | Where |
| --- | --- |
| E1 to E8, E13, E15 (server side) | `record.test.mjs` |
| E9 to E12, E4 (samples), E17 (subscription) | `record-packet.test.mjs` |
| E1, E17 (another zone, the upgrade) | `startup.test.mjs` and the upgrade tests |
| E18 | `record-removals.mjs` |

## Failures on the way

- A full run before this one had 4 failures in older tests whose lists of routes and tables did not know the new ones. Corrected.
- The first run of the removals noticed 36 of 37. No check failed when a sample held answers of the day next to the chosen ones. One was
  added in `ad62532`. The logs of these earlier runs were not kept.

## Not shown, and limits

- The check on a hosted database (`worker.js`) has no test of its own; the function it calls is tested.
- E13 covers another family, a child, the operator and a signed-out caller. A parent who is in the middle of recovery has no check of their own here.
- The line about readings for ELA M2-L03 gp4 is shown by the page and the print, so it belongs to the later hand-off.
- The kinds of entries and "scores hidden at first" are still the owner's to decide.
- The record helps a parent keep a log. Nothing here says that it is enough for any legal requirement.
