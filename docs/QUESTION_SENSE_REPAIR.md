# Questions that make sense: repair plan

**2026-12-08. A plan only: nothing is built.** Written by the builder (Claude) after the parent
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

## Deliverables

1. **Generator version 2 for the three faulty generators**, registered beside version 1.
   Version 1 is not edited: approved lessons name it, and steps already started must rebuild the
   same questions and answers.
   - `expanded-to-standard@2` and `standard-to-expanded@2` only use numbers with at least two
     non-zero parts (so 305 and 47 are allowed, 300 and 6 are not).
   - `blocks-to-standard@2` never uses 0.
   - Each still depends only on its identity (generator, version, settings, seed, place), and
     each refuses settings whose range holds fewer than 30 usable numbers.
2. **Lesson version 2**: `content/packs/math-MA.2.NSO.1.1-v2.json`, the same lesson with the
   three generators at version 2 and nothing else changed. It arrives as a draft. Releasing it
   is the operator's act and approving it for each child is the parent's; I do neither.
   Version 1 stays as it is until the parent decides to stop or withdraw it.
3. **A sense check that runs with `npm test`**, over every lesson file in `content/packs/` and
   every number each stage allows, written items included. It fails when:
   - a typed-answer question shows or speaks its own answer;
   - the right choice of a choice question only repeats what the question shows;
   - two choices read the same, or the right answer is not exactly one of them;
   - a picture question has an empty picture;
   - an "expanded form" has fewer than two parts.
   It must fail on lesson version 1 for exactly the numbers in the table above (kept as a test of
   the check itself) and pass on version 2.
4. **A reading sheet**: `npm run pack:sample -- <lesson file>` prints a sample of the questions
   each stage can ask, with choices and answers, plus every edge number, so that Codex and the
   parent can read real questions before a lesson is approved. Read-only; it touches no database.
5. **Record**: `docs/QUESTION_SENSE_REPAIR.md` gains results and limits; the rule goes into the
   lesson-format work (step 4) so that AG's games and worksheets are held to it too.

## Acceptance checks

| Check | Passes when |
| --- | --- |
| S1 | Over every allowed number and 200 seeds per stage, no version 2 question breaks a rule in deliverable 3 |
| S2 | The sense check, pointed at lesson version 1, reports exactly the faulty numbers in the table and no others |
| S3 | Version 1 generators produce byte-identical questions and answers before and after (compared against a list saved from the current commit) |
| S4 | A step started on lesson version 1 before the change can be continued and finished after it, through the real server, with the same questions and marks |
| S5 | Lesson version 2 passes the existing lesson checks and appears as a draft on a disposable server; a child with only version 1 approved still gets version 1 |
| S6 | In Chrome, a child approved for version 2 completes "Show what you know"; every question shown passes the rules |
| S7 | Removing each new guard makes its named test fail |
| S8 | All existing suites pass; scanner 90 or higher with no suppression or exclusion |

## Limits, stated now

- The sense check catches the kinds of nonsense listed. It cannot tell whether a question
  *educates*. That needs a person reading the questions: Codex in its audit, and the parent
  before approving. The reading sheet exists for that.
- I am not a teacher. Whether single-part numbers should be asked a different way instead of
  being left out (for example "How many tens are in 40?") is a teaching decision for the parent.
- Questions already answered on version 1 stay in the learning record as they were asked.
- Until the parent approves version 2 for a child, that child can still meet these questions.

## Not in this repair

No change to the queue (step B, accepted by Codex for commit `94b9552`), to marks, to approvals
or unlocking, to the database tables, to AG's games or worksheets, and nothing online. The
parent's step B checkpoint is separate and is not affected by this fault.

## For Codex's audits from now on

Asked by the parent: each audit of anything that asks a child a question should read the
questions themselves, including the edge numbers of every range, and report any that give away
their answer, cannot be answered from what is shown, repeat themselves, or teach nothing — even
when the marking is correct.
