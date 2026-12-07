# Answer-queue repair, step A: tidy-up with no change in behaviour

Done 2026-12-07 by the builder (Claude), on the parent's direct word "Start step A" of the same
day, after Codex accepted [the plan](ANSWER_QUEUE_REPAIR.md) at revision 6
([review 6](ANSWER_QUEUE_REPAIR_REVIEW_6.md)).

**Step A changes how four files are arranged. It is meant to change nothing that the application
does.** No route, reply, screen text, database statement or table changed. Step B, the repair
itself, has not been started and waits for Codex's audit of this step.

## Why

The parent's rule needs a scanner score of 90 or more for reviewed code. The four application
files the repair will touch scored 58, from their size and comment style, not from defects.

| | Before | After |
| --- | --- | --- |
| AIslop 0.16.1, default rules, nothing switched off or left out | 58 (4 files) | 99 (14 files) |
| Findings | 2 files too large, 6 functions too long, 14 decorative comments, 1 hidden fallback | none (one informational note: no lockfile) |

## What moved where

### Server: `api/src/learning.js` (936 lines) became seven files

| File | Lines | Holds |
| --- | --- | --- |
| `learning.js` | 68 | The opening notes, the start-up job, which child a parent's request is about, and `registerLearning`. It re-exports the same names as before, so nothing that imports it changed |
| `learning-base.js` | 118 | The rules' numbers, school days, active minutes, and how a pack and a session are read |
| `learning-state.js` | 130 | "What comes next" for one lesson (was one 98-line function, now five) |
| `learning-parent.js` | 289 | The parent's lessons: lists, library, approve, stop, bring back (approve was one 117-line handler, now five functions) |
| `learning-record.js` | 63 | The parent's learning record and one sitting |
| `learning-start.js` | 210 | Starting, returning to and switching work (was one 172-line handler) |
| `learning-student.js` | 184 | Today's list, one session, each answer, finishing a step (finishing was one 82-line handler, now three functions) |

How it was done: the new files were assembled by a script from the original file's own lines, so
the code was moved, not retyped. Every database statement is byte for byte the same, including
the spacing inside it. Routes are registered in the same order. Where a long handler was cut into
functions, the statements run in the same order as before.

Where inner functions used to share the request by being nested, they now receive it as an
argument. In `learning-start.js` the request's checked fields travel together as one object, `t`.

### Lesson pages: `site/js/lesson.js` (457 lines) became four files

| File | Lines | Holds |
| --- | --- | --- |
| `lesson.js` | 4 | Re-exports `studentHome` and `picture`, so `app.js` and `studio.js` import as before |
| `lesson-pictures.js` | 58 | Reading aloud and the base-ten picture |
| `lesson-home.js` | 177 | Today's lessons, the offline screen, signing out (the home screen was one 131-line function, now six) |
| `lesson-session.js` | 268 | One stage, one task per screen (was one 224-line function holding everything, now fifteen) |

The stage on screen used to be shared by nesting. It is now one object, `s`, passed to each
function; one question's controls are an object, `q`.

### Two small changes in other files

- `site/js/outbox.js`: reading the kept copy of a lesson returned a default from inside a `catch`.
  It now gets a plain result that says "damaged" and then uses the default. Same outcome.
- `site/js/studio.js`: five comment lines drawn as rules (`// ---- … ----`) became plain sentences.
  No code changed.

## Changes to tests, stated in full

Codex's condition was that existing assertions stay as they are. No assertion was changed, added
or removed. Two test files read the application's source as text and had to be told where it now
lives:

1. `tests/unit/ownership-invariants.test.mjs`: it read `learning.js` only. It now reads
   `learning.js` and every `learning-*.js` beside it, joined. The assertions on that text are
   untouched and still pass, including "work is set aside in two places", "exactly one place a
   review schedule is created" and "one random token per completion".
2. `tests/mutation-families.mjs` (the tool that removes each family or child condition in turn and
   expects a test to notice): its list of files gained the six new names; 49 entries now name the
   file their line moved to; 6 entries had the leading spaces of their line changed because the
   line is now less deeply nested. The conditions, their replacements and their reasons are
   unchanged. Before and after, the tool lists the same 167 removals (139 to be noticed, 28
   claimed equivalent); the two lists differ only in file names, numbering and three function
   headings. Its scratch copy now includes `harness/` (see Checks).

## Checks

Chrome 158.0.8127.108, synthetic data only. The real `.local-data-v2/` was not opened. Evidence is
in `docs/audits/queue-step-a-2026-12-07/`.

| Check | Before | After |
| --- | --- | --- |
| `npm test` (unit and API) | 232 of 232 | 232 of 232 |
| `npm run test:browser` (eight Chrome suites, 82 steps) | pass | pass |
| `npm run test:harness` | not rerun before | 67 of 67 |
| `check:scope`, `check:publish` | pass | pass |
| `npm run test:clean` (fresh copy, fresh database) | not rerun before | pass, 232 tests in the copy |
| `node tests/mutation-families.mjs --jobs 4` | could not run (see below) | 139 of 139 removals noticed by a test's own assertion; 28 claimed equivalent, each confirmed; three controls pass |
| AIslop 0.16.1, step A scope | 58 | 99 |

**The mutation tool was broken before this step, and was repaired to get that result.** It runs
the tests in a scratch copy of the project, and the copy left out the `harness/` folder. Two unit
tests added with the harness on December 3 import from it, so since then every run, including the
tool's own "nothing removed" controls, failed before any condition was removed. That was the
builder's omission when the harness was added; no audit since then relied on a fresh run of this
tool. One word was added to the tool's copy list. The first, invalid run of this step is kept as
`after-mutation-run-invalid-no-harness-copy.log`.

Two further comparisons were made by script (`literals.mjs`, kept with the evidence, as are the
two scripts that assembled the new files):

- **Database statements and other quoted text.** Every quoted piece of text in the old
  `learning.js` appears the same number of times in the seven new files; the only differences
  are two import paths. The same holds for the old `lesson.js` and its four files, with no
  differences. This covers every screen text, id, route and statement, since all of them are
  quoted text.
- **The removal list** of the mutation tool, as described above.

## Limits

- The comparisons above show the text is the same. They cannot show that statements still run in
  the same order where a function was cut in two; that rests on reading the code and on the tests.
- The browser checks drive the lesson pages through Chrome on this computer only.
- `tests/mutation-families.mjs` is not counted by the scanner where it sits. A byte-identical copy
  scanned on its own scores 92, the same as before this step (one decorative comment, left as it
  is). The browser test files are not counted by the scanner either; they were not changed.
- Other documents still describe `learning.js` and `lesson.js` as single files
  (for example `docs/ARCHITECTURE.md`). They carry other people's uncommitted edits, so they were
  left alone; the tables above are the current map.
- The old `.archive/` and `recovery/` copies were not touched.

## What is next

Codex audits this step. Step B (the new queue, the server's check on "finished", and the parent's
view of uncounted answers) does not start until that audit passes.
