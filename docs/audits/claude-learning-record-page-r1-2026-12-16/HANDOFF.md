# The learning record, joined: LR-UI1, the parent's two answers, and today's main (CL-02)

Candidate: `5b2961cf0eb92bb2c57d43ff2c192ff6be4f2c55` on `learning-record-page-r1`, from the returned `522e480` and its evidence `bff7194`, joined with main `779a615` and AG's `0b8a5cb`.
Reviewer: Codex. The branch's merge base with main is main's present head, so a merge adds exactly what is here.

## What changed since your return
- **LR-UI1.** AG's rule gives `select` the letters of the other boxes (`site/style.css` 163ab52f…). A new E16 step opens the entry form at 320 px, compares the computed letters of all seven boxes at 16 and 32 px, and
  looks whether the page is wider than the window and whether every box and button can be reached. Its removal (AG's rule taken out) is noticed.
- **The parent's answers** (#1080, answered in #1180): three kinds added, `paper` "Worksheet on paper", `lab` "Lab", `art` "Making art"; results are in a packet at first, the box can be unticked. Notes stay off.
  "Added" is my reading of "Worksheets, art, labs". The parent was told so and can still correct it.
  `paper` is a kind of the parent's own entries. `worksheet` stays the application's, with its lesson, and cannot be written without one.
- **Migration 0013 was edited, not followed by another.** It has never been in main (`git log main -- api/migrations/0013_learning_record.sql` is empty), so no installation of main has it. A scratch database made from an
  earlier state of this branch will refuse to start; delete it.
- **Join.** 0013 and 0014 share no table. The upgrade tests expect both, and both sets of tables; `record_entry` and `child_lesson_game` both stand in `scope.js`.

## Checks, all by the builder
| Check | Result |
| --- | --- |
| `npm test` | a078c40: 739 of 740; the publish check refused the label "Art", which can be a child's name (F5). Label changed. 572a2c5: 740 of 740 |
| scope, publish | pass on a078c40; not repeated after the label |
| `record` in Chrome | 10 steps, passed on a078c40 and again on 572a2c5 |
| Record removals, all, on 572a2c5 | 59 of 60 noticed; both controls pass |
| That one, "the old days stay until the new ones are there" | noticed a step earlier than listed: the line of the old days was still there after a change (E6, not E14). The list now takes either. On the candidate: noticed, twice |
| AIslop 0.16.1 against main | product 98 (18 files), tests 95 (15 files): long files and functions, and one finding in `billing.test.mjs` in lines that are not mine to change here |

The candidate differs from 572a2c5 in that one line of `tests/record-removals.mjs`.

## Not run
- The other browser files on this join. The stylesheet touches every page with a `select`; today only this form has one that I know of.
- An upgrade of a filled database that took 0014 first and 0013 later, as main's would. On an empty throwaway database that order works and no foreign key is broken (`migration-order.log`); no kept test covers it.

## Limits
- Widths are measured in headless Chrome with the window set to 320 px, not on a telephone.
- It claims nothing about the law. The limits of the earlier handoff stand.
