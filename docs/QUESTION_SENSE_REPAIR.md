# Questions that make sense: repair plan

**2026-12-08, revision 3. Built the same day (see "Results"); awaiting Codex's audit.** Written by the builder (Claude) after the parent
found a nonsense question during the step B checkpoint. For Codex's review and the parent's
go-ahead. It changes no code, lesson or database.

## The parent's rule (direct, 2026-12-08)

> All questions and answers in the curriculum must make sense and educate, not just be
> technically correct.

The parent also said the fault below must be repaired before the project moves on, and asked
that Codex watch for this in its audits. The rule covers every source of questions: lessons made
by the server's generators, written lesson items, worksheets, checks and games.

## What the parent saw

In "Show what you know" for *Read and write numbers to 1,000* the child was asked
**"What number is 6?"** with a box to type a number. The question shows its own answer.

Cause: generator `expanded-to-standard` version 1 (`api/src/generators.js`) picks any number in
the lesson's range and shows it in expanded form. A number with one non-zero part (6, 40, 300)
has an expanded form that is the number itself. The spoken version has the same fault.

## Every fault found by looking at all five generators

Found by reading the generators and working through every number each lesson stage allows.
Not found by a child or by Codex; Codex should check this list.

| Generator (version 1) | Faulty numbers | What the child sees | How often |
| --- | --- | --- | --- |
| `expanded-to-standard` | 0, 1–9, 10–90 by tens, 100–900 by hundreds, 1000 | "What number is 6?" — the answer is in the question | 29 of 1,001 numbers in the two check stages; 19 of 991 in practice |
| `standard-to-expanded` | 100–900 by hundreds, 1000 | "Which one shows 300 in expanded form?" with the right choice "300" — nothing is expanded | 10 of 901 numbers |
| `blocks-to-standard` | 0 | "What number do the blocks show?" over an empty picture | 1 of 1,001 in the two check stages |
| `word-to-standard`, `standard-to-word` | none found | | |

About one "Show what you know" check in thirteen contains at least one of the first two faults.

Two things I looked at and do not call faults, for Codex and the parent to judge:

- `blocks-to-standard` at 1000 draws ten hundred-squares (there is no thousand block). Correct,
  and arguably good practice.
- The written (not generated) items in the lesson were read against the rule; I found nothing
  wrong. That reading is mine alone.

Marks already given are not wrong: a child who typed 6 was right. The fault is that the
question taught nothing.

## Deliverables (revision 3, after Codex's review)

Revision 1 proposed second generator versions and a second lesson version. Revision 2, by the
parent's direct instruction of 2026-12-08, corrected the original generators in place by
picking again when a number is faulty. Codex's review
([QUESTION_SENSE_REPAIR_REVIEW.md](QUESTION_SENSE_REPAIR_REVIEW.md)) showed three things wrong
with revision 2, all confirmed:

- **QS-P1:** an answer to an old question, still in an open tab or waiting offline, would be
  marked against the replacement question. A child who answered correctly could be marked wrong.
- **QS-P2:** my statement that no screen rebuilds a finished step was false. The parent's
  Learning record (Activity log, Answers) does, so it would show the new question beside the old
  answer.
- **QS-P3:** replacing a faulty number can push a later, sound question in the same step to a
  different number, so "every sound question stays the same" was not true.

The cause of all three is the same: steps that already exist would be rebuilt by changed code.
Revision 3 keeps the parent's direction (the original generators are corrected; no second
generators, no second lesson, no new approval) and removes that cause:

1. **Steps that already exist are not touched at all.** The server gives every step a random
   seed when it starts. From this repair on, the seed of a new step begins with a mark (`q2.`)
   that no earlier seed can contain. The three generators pick again on a faulty number **only
   when the seed carries the mark**. A step started before the repair has no mark, so it is
   rebuilt exactly as before: same questions, same choices in the same order, same answers,
   same marks, in the child's page, in marking and in the parent's record.
   - QS-P1: an old tab or a waiting offline answer belongs to an old step, whose question has
     not changed, so it is marked against the question the child saw.
   - QS-P2: the Learning record of an old step shows the questions that were asked.
   - QS-P3: nothing in an old step moves. New steps have no earlier questions to preserve.
2. **What it costs, stated plainly.** The mark is a version in all but name, carried by the seed
   instead of by a second generator. The old way of picking a number stays in the code because
   old steps need it; it is the same one line as today, and the correction is a short loop
   beside it. No new table, column or database upgrade; no change to the lesson file, its
   release or any approval; the marking and record code are unchanged because they already
   rebuild from the stored seed.
3. **The rule at the top of `generators.js`** is restated to match: a change of behaviour must
   never alter the questions of a step that already exists; it applies to new steps only, by a
   seed mark or a new version number.
4. **A sense check that runs with `npm test`**, over every lesson file in `content/packs/` and
   every number each stage allows, written items included, applied by question type as Codex
   asks (typing a numeral that is shown is nonsense; turning words into digits is not). It
   fails when a typed-answer question shows or speaks its own answer; when the right choice only
   repeats what the question shows; when two choices read the same or the right answer is not
   exactly one of them; when a picture question has an empty picture; when an "expanded form"
   has fewer than two parts.
5. **A reading sheet**: `npm run pack:sample -- <lesson file>` prints a sample of the questions
   each stage can ask, with choices and answers, plus every edge number. Read-only.
6. **Record**: this document gains results and limits; the rule goes into the lesson-format work
   (step 4) so that AG's games and worksheets are held to it too.

## What stays imperfect

- A step that is **open now** keeps its questions, including a faulty one if it has one, until
  it is finished or the parent stops it. Every step started after the restart is corrected.
- Faulty questions already asked stay in the Learning record as they were asked. That is the
  truthful record.

## Acceptance checks

| Check | Passes when |
| --- | --- |
| S1 | For marked seeds, over every allowed number and 200 seeds per stage, no question breaks a rule in deliverable 4; the count of usable numbers per range is checked exhaustively |
| S2 | The sense check run on unmarked seeds reports exactly the faulty numbers in the table (19 and 29; 10; 1) and no others |
| S3 | Invariant: for a seed without the mark, every stage is byte-identical to commit `94b9552` (items, choice order, answers, hints). Checked against a saved list of at least 5,000 seeds per stage including Codex's `sense-audit-4`, `-8840` and `-3523`, and by a removal test: dropping the mark condition must fail it |
| S4 | Through the real server and Chrome, across a restart from the old code to the new: (a) an old tab left open on a faulty question answers it and is marked right; (b) an answer kept offline and never received is sent after the restart and marked against the question shown; (c) a retry of an answer already stored returns the stored mark; (d) reload and resume of an old step show the same questions; (e) a step started after the restart has a marked seed |
| S5 | The parent's Learning record for a step finished before the restart shows the same question, answer given, expected answer and mark after it, for a typed answer and a choice, including a stored wrong answer and a second try |
| S6 | In Chrome, a child completes a new "Show what you know"; every question shown passes the rules |
| S7 | Removing each new guard makes its named test fail |
| S8 | All existing suites pass; scanner 90 or higher with no suppression or exclusion |

## Limits, stated now

- The sense check catches the kinds of nonsense listed. It cannot tell whether a question
  *educates*. That needs a person reading the questions: Codex in its audit, and the parent
  before approving. The reading sheet exists for that.
- I am not a teacher. Whether single-part numbers should be asked a different way instead of
  being left out (for example "How many tens are in 40?") is a teaching decision for the parent.
- The corrected questions reach a child only in steps started after the parent restarts the server with the new code.
- S3 compares a large but finite list of seeds; the claim for every seed rests on the code having a single mark condition, which the removal test guards.

## Scope after the parent's decision D21 (2026-12-08)

The parent decided directly that AG is the single author of curriculum questions and that this
lesson is retired once AG's first lesson in the new format replaces it
([PLAN_DECISIONS.md](PLAN_DECISIONS.md), D21). This repair is therefore kept as small as the
plan above: it corrects the lesson a child uses today and adds no new question content. The
sense check and the reading sheet are written to read any lesson's questions, so they carry
over to AG's.

## Not in this repair

No change to the queue (step B, accepted by Codex for commit `94b9552`), to marks, to approvals
or unlocking, to the database tables, to AG's games or worksheets, and nothing online. The
parent's step B checkpoint is separate and is not affected by this fault.

## For Codex's audits from now on

Asked by the parent: each audit of anything that asks a child a question should read the
questions themselves, including the edge numbers of every range, and report any that give away
their answer, cannot be answered from what is shown, repeat themselves, or teach nothing — even
when the marking is correct.

## Results, 2026-12-08

**Go-ahead.** Codex accepted revision 3 at design level
([QUESTION_SENSE_REPAIR_REVIEW_2.md](QUESTION_SENSE_REPAIR_REVIEW_2.md)). The parent had said
directly that the repair must be done before the project moves on, and then: "Forget about time.
We just need to work." The builder took that as the start. The word "start" was not used.

**What changed.** Application: `api/src/generators.js` (the three generators, the mark, the
usable-number rule), `api/src/learning-start.js` (a new session's seed is marked),
`api/src/library.js` (the preview uses the corrected questions), `api/src/packs.js` (one unused
name renamed for the scanner; behaviour the same). New: `tools/lib/question-sense.mjs` (the sense
rules), `tools/pack-sample.mjs` (`npm run pack:sample`), `tests/unit/question-sense.test.mjs`,
`tests/browser/question-sense.e2e.mjs` (`npm run test:questions`),
`tests/question-sense-removals.mjs` (`npm run test:question-removals`), and
`tests/fixtures/before-question-repair/` (the four files as they were at commit `94b9552`).
No lesson file, table, site file or existing test changed. Comment separators in two files were
reworded for the scanner.

| Check | Result |
| --- | --- |
| S1 | Pass. 2,000 marked seeds for each generated stage of the lesson and the written screens: no question breaks a rule. Usable numbers checked exhaustively for every range; a range with fewer than 30 usable numbers is refused; 30 distinct sensible questions drawn from one generator across two entries; a range with no usable number still ends |
| S2 | Pass. Over every allowed number the sense check and the generators agree, with exactly the counts in the plan: 19 and 29; 10; 0 and 1 |
| S3 | Pass. 5,004 unmarked seeds (5,000 of the old seed shape, Codex's three, and `preview`) times five stages: byte-identical to the code of commit `94b9552`, compared directly against the kept files. The mark is checked to contain a character no old seed has |
| S4 | Pass in Chrome with the real server restarted from the old code to the new on the same data and addresses: (a, b) a tab left open on a faulty question; the server stopped; the child answers; the answer waits; after the restart it is sent and stored as right, first try, counted, against the unchanged question; (c) an answer sent twice returns the stored mark; (d) returning to the open step and to a step set aside for a check gives the same questions; (e) new sessions are marked, a seed sent by the browser is ignored, no old seed was rewritten |
| S5 | Pass. A step finished before the restart, with a wrong first try and a second try on a typed answer and on a choice, reads exactly the same in the parent's record afterwards |
| S6 | Pass. In Chrome a child works through a new Practice (14 screens) and a new check (10 questions); no question on the screen is faulty. A check sends no answers or hints to the browser |
| S7 | Pass. Six removals, each noticed by its named check; both controls pass |
| S8 | Pass. `npm test` 265/265 (258 before, seven new); `test:questions` 9 steps; `test:queue` seven files; `test:browser` eight suites; `test:harness` 67/67; `test:clean`, `check:scope`, `check:publish`; queue removals 39 and older removals all noticed. Scanner 0.16.1, no suppression: **99** for the changed files (they scored 74 before; scope in the evidence folder), **100** for copies of the three test files |

Evidence: `docs/audits/question-sense-repair-2026-12-08/`.

**Limits and disclosures**

- The Chrome check uses the real lesson with narrower number ranges, so that the old code is
  very likely to hand out a faulty question (it looks through up to eight children for one).
  The real lesson's ranges are covered by the unit checks, not by Chrome.
- S6 was run on those ranges for Practice and the check; the plan said "Show what you know"
  only.
- S3 is a comparison of 25,020 stages, not a proof for every seed; it rests on the single mark
  condition, whose removal is noticed.
- The usable-number rule now also applies when a lesson file is checked. The one existing lesson
  passes. A lesson approved earlier with a range it would refuse does not exist; if one did, its
  sessions would still be rebuilt.
- While scanning I ran `git stash` and `git stash pop` once to score the old files. It restored
  everything, including other agents' uncommitted edits, but it touched their working files for
  a moment; I should have used a scratch copy and will.
- Only the server code changed, so **the correction reaches a child only after the parent
  restarts the server**. A step open at that moment keeps its questions.
- The sense check knows the kinds of nonsense listed here. Whether a question teaches well is
  for a person to read: `npm run pack:sample -- content/packs/math-MA.2.NSO.1.1-v1.json`.
- Not audited by Codex. No real family data was opened; nothing pushed or published.

## Round 2, 2026-12-08: repairs after Codex's implementation audit (`QUESTION_SENSE_REPAIR_AUDIT.md`)

**QS-I1 (a valid lesson could fail to build a step): repaired.** Codex's counterexample is
right: a range with exactly 30 usable numbers, asked for 30 questions, could use up its 200
re-rolls while unused numbers remained. Two changes, both in the existing files:

- `api/src/generators.js`: for a session created since the repair (a marked seed) whose
  re-rolls all land on numbers already asked, one more deterministic draw is made from the
  usable numbers the stage has not asked yet (`firstUnused`). It cannot fail while one remains.
- `api/src/packs.js`: a lesson is refused when a stage asks one generator for more questions
  than any of its entries' ranges can supply, so "none remains" cannot be met by a child.

What does not change: an unmarked seed takes exactly the old path (S3 still compares 25,020
stages byte for byte with commit `94b9552`). A marked seed that did not run out is also
unchanged: 25,000 marked stages of the real lesson compared equal with commit `1da61ff`.
The retry cap was not raised.

New check `QS-I1` in `tests/unit/question-sense.test.mjs`: Codex's exact case (0 to 43, two
entries of 15), its recorded seed `q2.AAAAAAAAAAmw` and 3,000 more; every stage asks each of
the 30 usable numbers exactly once, rebuilds identically, and a 31st question is refused by
the lesson check with the narrow entries named. Two removals added (the extra draw; the
lesson check); both are noticed.

**QS-V1 (the full harness suite failed): cause found in the test equipment, repaired.**
Reproduced on the first full run in a scratch copy with each "who is signed in" request
logged (`round-2/harness-before-fix-with-identity-log.log`). Pages opened by earlier checks,
and by the earlier case of the same check, were never closed. They go on asking the simulated
server who is signed in, and one of them took the single held reply meant for the page under
test, whose own request was then answered at once. That is why the case that failed moved
between runs and the check passed alone. `tests/browser/harness.e2e.mjs` now closes every
page a check opened before the next check or case begins. No application or harness code
changed, and this was not a privacy fault in the question repair. After the change: the 44
checks three times without removals, and the full suite of 67 three times, all passing.

**Found by this round's own run, repaired.** The restart check built its old server from three
of the four pre-repair files; with the new lesson check in `packs.js` that mix no longer
started. It now uses all four, which is also the more faithful old server. The two failed logs
are kept in `round-2/first-attempt/`.

**Results on the final files** (`docs/audits/question-sense-repair-2026-12-08/round-2/`)

| Check | Result |
| --- | --- |
| `npm test` | 266 of 266 |
| `test:questions` (restart check in Chrome) | pass, 9 steps |
| `test:question-removals` | 8 removals noticed, 2 controls |
| `test:queue`, `test:browser` | pass (run before two test-file-only edits that they do not load) |
| `test:harness` | 67 of 67, three full runs |
| `test:clean`, `check:scope`, `check:publish` | pass |
| Scanner, changed files (now including the harness test's path) | 99 |
| Scanner, copies of the four test files | 96: one warning, the harness test file is longer than 400 lines. Five decorative comment separators in it were reworded; it scored 79 before that |

**Limits and disclosures**

- The queue removals (39) and the older mutation families (141) were not rerun this round;
  the files they exercise did not change.
- I ran Codex's `independent-probes.mjs` once to see its counterexample. It reads Codex's
  frozen copy, not my files, and rewrote two files in Codex's evidence folder with the same
  content. I should have copied it out first.
- A first batch run of mine misquoted the suite names, so only `npm test` ran; it was rerun.
- The real `.local-data-v2` was not opened. Nothing was pushed or published. The parent's
  server was not touched; the repair still reaches a child only after the parent restarts it.
- Codex's note that an already-waiting answer was not sent on a synthetic "online" event
  without a reload is about the queue, not this repair, and is not addressed here.

## Re-audit result, 2026-12-08

Codex's independent re-audit of commit `a36c4b4` ([CLAUDE_0076_REAUDIT.md](CLAUDE_0076_REAUDIT.md))
**accepts the question repair locally** and closes QS-I1 and QS-V1. It takes effect on the
parent's own server only after the parent restarts it; sessions already open or set aside keep
their original questions. The stylesheet's overflow repair is verified in the same re-audit;
the interface's full acceptance still waits on how stylesheets meet the 90 rule (the parent's
decision) and on a real 200% browser zoom check.
