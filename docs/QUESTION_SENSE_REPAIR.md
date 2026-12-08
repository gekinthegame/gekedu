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

## Deliverables (revision 2: edit in place, by the parent's direction)

The parent asked directly on 2026-12-08 that the existing generators be corrected instead of
adding second versions, to avoid extra code. Revision 1 proposed version 2 generators and a
version 2 lesson; both are dropped.

1. **The three faulty generators are corrected where they are** (`api/src/generators.js`,
   version 1). Each picks its number exactly as today and picks again only when the number is
   faulty: fewer than two non-zero parts for `expanded-to-standard` and `standard-to-expanded`,
   0 for `blocks-to-standard`. So every question that was sound stays the same question with the
   same answer; only the faulty ones change. Each generator refuses settings whose range holds
   fewer than 30 usable numbers.
2. **No new lesson version and no new approval.** The lesson file is unchanged, so its release
   and each child's approval stand.
3. **The rule at the top of `generators.js`** ("a generator version is never edited once a pack
   using it has been approved") gains a dated note of this one exception and its reason. The rule
   itself stays for changes that alter sound questions.
4. **A sense check that runs with `npm test`**, over every lesson file in `content/packs/` and
   every number each stage allows, written items included. It fails when:
   - a typed-answer question shows or speaks its own answer;
   - the right choice of a choice question only repeats what the question shows;
   - two choices read the same, or the right answer is not exactly one of them;
   - a picture question has an empty picture;
   - an "expanded form" has fewer than two parts.
5. **A reading sheet**: `npm run pack:sample -- <lesson file>` prints a sample of the questions
   each stage can ask, with choices and answers, plus every edge number, so that Codex and the
   parent can read real questions before a lesson is approved. Read-only; it touches no database.
6. **Record**: this document gains results and limits; the rule goes into the lesson-format work
   (step 4) so that AG's games and worksheets are held to it too.

## What editing in place costs

- A step that is **open right now** and contains a faulty question will show a different
  question in that place the next time it is loaded. If the faulty question was already
  answered, its mark stays as given (marks are stored and never rewritten), but the step's
  remaining count is unchanged.
- A faulty question that was **answered in the past** keeps its stored answer and mark. The
  server does not store question text, so if a past step is ever rebuilt for display, that place
  would show the corrected question beside the old answer. Today no screen does this for a
  finished step, as far as I can see; Codex should confirm.
- Approval means "this exact lesson version". After the edit the same approved version asks
  slightly different questions in about 3 places in 100. The parent accepts this by choosing
  this route; it is recorded here so that it is not silent.
- This is acceptable now because the only families are the parent's own on this computer. Once
  outside families use approved lessons, the never-edit rule should hold without exceptions.

## Acceptance checks

| Check | Passes when |
| --- | --- |
| S1 | Over every allowed number and 200 seeds per stage, no question breaks a rule in deliverable 4 |
| S2 | The sense check run against the generators as they are at commit `94b9552` reports exactly the faulty numbers in the table and no others (kept as a test of the check itself) |
| S3 | Every question that was sound before is byte-identical after, with the same answer (compared against a list saved from commit `94b9552`); only faulty ones differ |
| S4 | A step started before the change that holds a faulty question can be continued and finished after it through the real server; earlier marks unchanged |
| S5 | In Chrome, a child completes "Show what you know"; every question shown passes the rules |
| S6 | Removing each new guard makes its named test fail |
| S7 | All existing suites pass; scanner 90 or higher with no suppression or exclusion |

## Limits, stated now

- The sense check catches the kinds of nonsense listed. It cannot tell whether a question
  *educates*. That needs a person reading the questions: Codex in its audit, and the parent
  before approving. The reading sheet exists for that.
- I am not a teacher. Whether single-part numbers should be asked a different way instead of
  being left out (for example "How many tens are in 40?") is a teaching decision for the parent.
- The corrected questions reach a child only after the parent restarts the server with the new code.

## Not in this repair

No change to the queue (step B, accepted by Codex for commit `94b9552`), to marks, to approvals
or unlocking, to the database tables, to AG's games or worksheets, and nothing online. The
parent's step B checkpoint is separate and is not affected by this fault.

## For Codex's audits from now on

Asked by the parent: each audit of anything that asks a child a question should read the
questions themselves, including the edge numbers of every range, and report any that give away
their answer, cannot be answered from what is shown, repeat themselves, or teach nothing — even
when the marking is correct.
