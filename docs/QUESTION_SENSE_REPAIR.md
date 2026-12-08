# Questions that make sense: repair plan

**2026-12-08, revision 3. A plan only: nothing is built.** Written by the builder (Claude) after the parent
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
