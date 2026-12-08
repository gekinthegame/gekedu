# Answer-queue repair, step B: the repair

Done 2026-12-07 by the builder (Claude), on the parent's direct word "Start step B" of the same
day, after Codex accepted [step A](QUEUE_STEP_A_AUDIT.md). It carries out
[the plan](ANSWER_QUEUE_REPAIR.md) at revision 6. **Not accepted until Codex has audited it.** Codex's first audit did not accept it ([QB-I1 and QB-I2](QUEUE_STEP_B_AUDIT.md)), and its re-audit closed those two and found two more ([QB-R1 and QB-R2](QUEUE_STEP_B_REAUDIT.md)); its second re-audit closed those and found one more ([QB-R3](QUEUE_STEP_B_REAUDIT_2.md)), in the extra change of the second repair. The repairs are in the last three sections of this record.
Nothing was published, pushed or put online, and the real `.local-data-v2/` was not opened.

Step B changes what the application does, in the two places the plan names: how a child's device
keeps and sends answers, and two rules on the server. No database table or column changed.

## What was built

### On the server (`api/src/learning-student.js`, new `api/src/canonical.js`)

- **A repeated attempt id is compared by value.** It is the same attempt only if its session, item
  and stored answer match; otherwise `409 attempt_id_conflict` and the first row is untouched.
  The comparison needs no lesson file and comes before the "step is finished" and "lesson file is
  missing" refusals.
- **A "finished" may name the count of answers it has seen** (`{ seen: n }`). The step is completed
  only if the server still holds exactly that many, checked inside the one write that completes
  it. Otherwise nothing changes and the reply is `409 session_changed` with the current count. A
  request without `seen` is handled as before, so pages from before the repair still work.
- Replies to a stored answer, and the `stage_incomplete` and `session_changed` refusals, carry
  `attempts`, the current count. A session handed out already lists its answers; the device counts
  that list, so the session reply itself did not change.

### On the device

| File | Lines | Holds |
| --- | --- | --- |
| `site/js/queue.js` (new) | 120 | The rules, with no storage or network calls: what a well-formed operation is, the digest, what each server reply comes to, admission, closing, how a reply to a "finished" or to an old entry is applied, that the count only rises |
| `site/js/queue-store.js` (new) | 249 | The database `gek_queue_v2` in the browser's database storage, three stores (`ops`, `sessions`, `old`). Every function is one transaction |
| `site/js/queue-old.js` (new) | 51 | Reads the two old lists. Nothing in the new code writes or removes them |
| `site/js/outbox.js` (rewritten) | 319 | Sending: one order, one outcome per operation, a "finished" behind its answers and sent with the count |
| `site/js/uncounted.js` (new) | 53 | The parent's view "Not counted, kept on this device only" and its "Hide this notice" button |
| `site/js/lesson-session.js`, `lesson-home.js`, `studio.js` (changed) | | Callers and wording |

What a child now sees that is new: an answer given after its step was already being finished on
this computer is refused at once with "This part is being finished, or is finished, on another
screen. That answer was not counted."; an answer the server refuses for good leaves a notice that
stays after a reload ("1 answer was not counted. Ask your grown-up to look at it."); "Saved." is
never shown while such a notice, or an unreadable queue, exists; a step whose "finished" was
refused because a question had no answer is marked "This part is not finished yet" on the lesson
card until it is finished.

## Where this differs from the plan, or settles something it left open

1. **A damaged old list is treated as damaged as a whole, and still blocks a switch of work.** The
   plan says damage is left as it is, reported, and does not stop other answers. That holds: the
   new queue's answers are still sent. But nothing inside a damaged list is sent, and starting or
   switching work is refused with the same message as before. This keeps the reviewed behaviour of
   finding S0-F4 and its existing check unchanged.
2. **With storage blocked from the first page load, nothing can be started**, as before (the same
   rule). So check Q16 shows the "cannot check" message, no zero count, and that nothing changes;
   an answer sent directly because storage failed in the middle of a step is checked separately
   (C12 in `lesson.e2e.mjs`, and Q13 in `queue-tabs.e2e.mjs` for a refusal).
3. **Answers held back by a missing lesson file do not stop the child starting other work.**
   Before, such an answer was dropped; now it waits, perhaps for long. Other waiting answers
   still block a switch as before.
4. **Pausing a request "inside the server"** (checks Q18i, Q18j, Q18l) is done in two halves. In
   Chrome the request is kept back in the page before it leaves, which the server cannot tell
   apart from a slow network. The pause between the server's own read and its write is done in
   `tests/unit/completion-seen.test.mjs`, which calls the real handler with a database that can
   be paused. The running test server was not given a pause switch.
5. **"The second tab closed while its request is paused"** (Q18j): a closed tab cannot be made to
   send, so the test sends that same request itself, as the same signed-in child.
6. **The old page's files are the site at commit ef36000**, before step A, because that is the
   code an open tab at home is most likely running; `outbox.js` there is the pinned
   `ee723ce3…724f4e`. Files the site still serves with exactly those bytes come from the site
   server; the three that differ are supplied by Chrome from the preserved copy. (Chrome refuses a
   page it was handed from elsewhere access to this computer's own servers.)
7. **A refused "finished" is removed, not kept**, as settled with Codex; what stays is the step's
   state (unfinished, or stopped) in the `sessions` store.
8. **Session records and records of old entries are never deleted.** Each is a few hundred bytes.
9. **Every pass of the sender ends.** One operation is sent at most five times in a pass.

## A defect found by the new checks, in the new code, and fixed

When an old-list entry and a new-form answer shared one id with different content, the conflict
was recorded but the new-form answer could still be sent once, from a picture of the queue read
before the conflict was recorded. The sender now reads the queue again after recording a
conflict. Check Q6e failed on this before the fix; removing the fix makes it fail again.

## A second weakness found and fixed

With one protection taken out on purpose (the rule that the count only rises), the sender went
round without end, because only some outcomes counted towards its limit of five sends. No real
case was found that reaches this, but a pass that cannot end is not acceptable. Every outcome now
counts towards the limit.

## Changes to existing tests, stated in full

The plan allowed for one changed assertion. More was needed, because the queue moved to another
storage place and the server's reply gained a field. Every changed line is in
`docs/audits/queue-step-b-2026-12-07/existing-test-changes.diff` (37 lines added, 31 removed).

| File | What changed | Why |
| --- | --- | --- |
| `tests/api/learning.test.mjs`, `tests/api/open-check.test.mjs` | The list of fields an answer's reply may have gains `attempts` (one line each) | Deliverable 7b adds the count. The point of both assertions, that a check's reply never says whether the answer was right, is unchanged |
| `tests/browser/families.e2e.mjs`, `late-replies.e2e.mjs` | **The assertion the plan named:** the unlabelled old list is now expected to be left exactly as it was, with a record of what was done, where it used to be expected gone | Deliverable 2 |
| `families.e2e.mjs` (11 places), `late-replies.e2e.mjs` (3), `lesson.e2e.mjs` (2), `open-check.e2e.mjs` (1), `open-check-states.e2e.mjs` (1) | Where a check counted or listed waiting answers by reading the old storage key, it now asks the queue. What it expects (how many, whose, which ids, in what order) is unchanged | The queue moved |
| `open-check-states.e2e.mjs` | One line now expects the old list to still hold its entry after it was sent, and the page to count nothing as waiting | Old lists are only read |
| `lesson.e2e.mjs` | The step that makes storage fail now also makes the queue's database fail | Otherwise storage would not have failed |
| `late-replies.e2e.mjs` | One assertion added: the second child has nothing waiting | Kept the meaning of a line that read the old key |
| `lesson.e2e.mjs`, `families.e2e.mjs`, `open-check.e2e.mjs`, `open-check-states.e2e.mjs` | An unused import and an unused helper removed, a one-line helper inlined, four comment lines drawn as rules turned into sentences | The scanner counts files this step changed |

`tests/unit/completion-race.test.mjs`, which the plan expected to change, did not need to: the new
server checks are in a new file.

## Checks

Chrome 158.0.8127.108, Node 25.9.0, synthetic data only. Evidence is in
`docs/audits/queue-step-b-2026-12-07/`.

| Check | Result |
| --- | --- |
| `npm test` (unit and API) | 258 of 258 (232 before this step, and 26 new) |
| `npm run test:browser` (the eight existing Chrome suites) | pass, 82 steps |
| `npm run test:queue` (five new Chrome files) | pass, 50 steps (third run; see "Runs that failed" below) |
| `npm run test:harness` | 67 of 67 (second run; see below) |
| `check:scope`, `check:publish` | pass |
| `npm run test:clean` (fresh copy, fresh database) | pass |
| `node tests/mutation-families.mjs --jobs 4` (the existing tool) | 141 of 141 removals noticed by a test's own assertion (139 before, and 2 new conditions); 28 claimed equivalent; three controls pass |
| `node tests/queue-removals.mjs` (new, check Q15) | 23 removals, each noticed at the step named; 7 controls pass |
| AIslop 0.16.1, default rules, nothing switched off or left out | 100 on the main scope (23 files counted); 97 on the 12 test files the scanner does not count in place, scanned as byte-identical copies (one finding: the decorative comment `tests/mutation-families.mjs` already had) |

### Runs that failed, and why

Three full runs were made. The logs of the failed parts are kept in `first-final-run/` and
`second-final-run-superseded/`. The application files did not change after the second run began;
only two test files and the removal tool did.

| Run | What failed | Cause |
| --- | --- | --- |
| First | `test:harness`, check B15 | A test server and a headless Chrome left running by the builder's removal tool (it stopped a check that hung without stopping what the check had started). With them stopped, the harness suite passed 67 of 67 on the step A commit too. The tool now ends everything it starts |
| First | `mutation-families`: 4 conditions not noticed | Three were the child condition in new server lines, with no test showing that a sibling's answers are not counted. A test was added, and one query that could never be reached was removed. The fourth was an old condition that is noticed again in the later run |
| Second | `test:queue`, Q18c | The check required both outcomes of a race to turn up by chance in eight runs; all eight went one way. The rule held in every run. The check now runs each order on purpose first |
| Second | `test:harness`, check B15 | Passed when rerun. Another program (Antigravity's editor) was using a full processor. **Check B15 of the harness suite depends on the machine not being busy.** That is a weakness in the builder's harness test, not in this step, and is reported to Codex |
| Second, repeat | `test:queue`, Q7 | The builder's arithmetic in check Q4: when all five closed-tab answers happened to be kept, one question got an eleventh try, which the server refuses by its existing limit of ten. The answers now go to other questions |

The removal tool's last full run was made before the Q4 change to `queue-tabs.e2e.mjs`; its
control for that file passed on the earlier version, and the file passed again afterwards.

The new server checks were written first and run against the unchanged server: 9 of 13 failed
(`server-checks-before-change.log`), the four that passed being controls.

### Where each acceptance check of the plan is

| Checks | File |
| --- | --- |
| Q11, Q11b, Q12, server half of Q18i | `tests/unit/completion-seen.test.mjs` (13 tests, real handler and database) |
| Q3 (rules), Q7, Q12 (canonical form), the tables of deliverables 2 and 4 | `tests/unit/queue-rules.test.mjs` (12 tests) |
| Q1, Q2, Q3 (new code), Q4, Q7, Q9, Q10, Q13 (refusal), Q16, Q17, Q19, Q20 | `tests/browser/queue-tabs.e2e.mjs` |
| Q18a, Q18b, Q18c, Q18e, Q18k | `tests/browser/queue-finish.e2e.mjs` |
| Q18f, Q18g, Q18h, Q18i, Q18j, Q18l | `tests/browser/queue-replies.e2e.mjs` |
| Q3 (control on the old code), Q5, Q6a to Q6d, Q6f, Q18d, Q18m, Q21 | `tests/browser/queue-old.e2e.mjs` |
| Q6e, Q6g to Q6j, Q22, Q22b | `tests/browser/queue-records.e2e.mjs` |
| Q5 (the unlabelled list), Q8, Q13 | The existing `families.e2e.mjs`, `late-replies.e2e.mjs`, `lesson.e2e.mjs` |
| Q7 (a damaged old list) | The existing `open-check-states.e2e.mjs` |
| Q14, Q15, Q23 | The table above |

How the Chrome checks work: real pages of the real site against the real server. Around the pages
the test adds a gate on the page's network calls (to keep a request or a reply back, and to list
what was sent) and a small driver that calls the page's own queue module, the same one the page is
using. Checks about wording click through the lesson screens. The old page is driven by clicks
and stopped with Chrome's debugger just before it writes its list.

## Limits

- Only Chrome on this computer. The closing rule rests on the browser running database write
  transactions one at a time across tabs, which the web standard requires.
- Most queue checks keep and send through the page's queue module, not by clicking. The screens'
  wording is checked by clicking for: not admitted, refused for good, refused with storage
  failing, not finished, cannot check, and the parent's view. **The "This part cannot be continued
  here" screen (a step stopped after a refusal other than a missing answer) has no Chrome check**;
  its rule is unit-tested.
- Q18c releases the two at the same moment eight times; that is a sample, not a proof. The proof
  is the transaction rule above.
- The Chrome checks are sensitive to how busy the computer is, as the failed runs show.
- The limit for pages still running the old code is as the plan states (deliverable 4, check
  Q18d): such a page can still lose an answer between two old pages, drops a refused answer
  without a trace, and can be overtaken by a "finished". Reloading open tabs after the upgrade
  ends that.
- "Putting an entry back" (Q6i) and setting up the old list for the record checks is done from the
  old page's tab with the storage call the old code uses, not by driving the old code into it.
- `tests/mutation-families.mjs` is scored as a byte-identical copy; it still has the one
  decorative comment it had before, and was not changed.
- Other documents still describe the queue as one list in `outbox.js` (for example
  `docs/ARCHITECTURE.md` and `docs/CONTRACTS.md` section 6). They are not the builder's to edit;
  the proposed wording for CONTRACTS is in the plan.
- A process `node --test` started on 2026-11-23 in this folder (process 7622) was found still
  running. It is not from this work and was left alone.

## What is next

Codex audits this step. Then the human checkpoint in the plan: the parent stops the server, starts
the new version, reloads or closes any open GEK tabs, answers a few questions as a child (once
with the network off and on again), and looks at the learning record. No database upgrade is
involved. Connecting a game to this queue is a later step and needs its own go-ahead.

## Repair after Codex's audit (QB-I1 and QB-I2)

Codex's audit of 2026-12-07 ([QUEUE_STEP_B_AUDIT.md](QUEUE_STEP_B_AUDIT.md)) did not accept the
step. Both findings were confirmed and are repaired here, inside the step the parent authorised.
Only files of the site changed; the server did not. Evidence is in
`docs/audits/queue-step-b-repair-2026-12-07/`. **Not accepted until Codex has audited it again.**

### QB-I1: a wait on storage was not followed by a check of who is signed in

Since the queue moved into the browser's database, a page waits on storage where it used to wait
only on the server, and after such a wait nothing checked that the child, the sign-in and the
screen were still the same. Codex showed it for starting a step. Looking at every wait the step
added, the same gap was in five more places. All six now stop ("superseded") after the wait:

| Place | What could happen before |
| --- | --- |
| `startWork` in `lesson-home.js`, after keeping the count of answers (Codex's case) | the old lesson was drawn over "Someone else is signed in now" |
| `startWork`, after sending what waits | a request to start the step left the page for whoever was signed in by then |
| `showStatus` in `lesson-session.js` (used on entering a step and after every answer) | the next screen of the step was drawn after the change |
| `notFinished` in `lesson-session.js` | "All done for now" was drawn after the change |
| `studentHome` with no connection, in `lesson-home.js` | the offline lessons page was drawn after the change |
| `signOut` in `lesson-home.js`, after sending what waits | "I'm done" asked the server to end the sign-in in force by then: another child's |
| `learningCard` in `studio.js`, after reading the uncounted answers | the parent's page was drawn, for a moment, after the sign-in changed |

The sender itself (`outbox.js`) was looked at and left as it is: what it sends carries the child
it was written for, the server refuses it for anyone else, and its replies are recorded under that
child only.

Three taps were not wrapped in the page's usual error handling ("Try again" after a finish, Next
after an answer, "Keep going" offline). A superseded wait there left an uncaught error in the
browser's console. They now end quietly (`quietly` in `lesson-session.js`).

### QB-I2: a damaged record still gave "Saved."

`showStatus` now treats a damaged record like a queue that cannot be read: the line says "This
computer cannot check whether your answers are saved. Tell your grown-up." and is not styled as
saved. Valid answers are still sent.

### New checks

`tests/browser/queue-waits.e2e.mjs` (now the sixth file of `npm run test:queue`), 20 steps:

- QB-I2, by clicking through a real Learn step: a control, a damaged list from an older page, a
  damaged record in the new queue (also on the lessons page, which starts nothing), and a control
  after the damage is gone. In each damaged case the answer given is found on the server.
- QB-I1, for six paths: starting or going back to a step, giving an answer, "I'm done", the
  parent's learning record, a "finished" that cannot be sent, and the lessons page with no
  connection. For each path the page's database transactions are counted on an ordinary run (the
  control). Then the path is run once for every one of them, with that transaction made to wait
  while, in another window, the child signs out (a real `/api/logout`) or another child signs in
  (by picture password). After the wait is let go the page must still say the sign-in changed, must
  not have drawn the path's screen even for a moment, must not have changed the kept lesson copy,
  and (for starting, and for "I'm done") must not have sent its request. That is 8, 8, 3, 1, 7 and
  6 waits, and 62 interrupted runs: 29 with a sign-out and 32 with another child signing in (the
  four child paths other than "I'm done" get both; "I'm done" gets the second only), and 1 on
  the parent's page, where the change is a child signing in.

New test equipment, in `tests/helpers/queue-page.mjs` and `queue-lab.mjs` (diff kept as
`test-equipment-changes.diff`): the wait on storage is a real transaction on the same database
that only reads, like the one in Codex's probe; requests can be made to fail as with no
connection; a lab can have two children; and a lab whose browser cannot start now stops its
server. No application code is replaced.

`tests/queue-removals.mjs` has eight new removals, one for each of the seven checks above and one
for the damaged record. Each was taken out in a scratch copy and the new file failed at the step
named. The first try did not notice the parent's page: the page was drawn and then cleared again
by the second announcement of the sign-in. The check now watches the page while it waits.

### Results on the repaired files

| Check | Result |
| --- | --- |
| `npm test` | 258 of 258 |
| `npm run test:queue` (six files) | pass, 70 steps |
| `npm run test:browser` (eight existing suites) | pass, 82 steps |
| `npm run test:harness` | 67 of 67 when run alone. In the long run before it, check B15 failed once more (log kept as `first-harness-run-failed.log`); the harness files are unchanged |
| `check:scope`, `check:publish`, `test:clean` | pass |
| `node tests/queue-removals.mjs` | 31 removals, each noticed at the step named; 8 controls pass |
| `node tests/mutation-families.mjs --jobs 4` | 141 of 141; 28 claimed equivalent; three controls pass |
| AIslop 0.16.1, same rules and scope as before | 100 on the main scope (23 files); 97 on 13 test files scanned as byte-identical copies (the same one finding) |

No existing test was changed in this repair.

### Limits of this repair

- The count of waits is taken from one ordinary run of each path. A path that waits on storage
  only in a rarer state (for example with old-list entries present) is not swept in that state.
- The sign-out in the other window is the same request and identity change the button makes,
  called in the page, because the button first waits on the same busy database. The other child's
  sign-in is by clicks.
- For the parent's page the change is a child signing in; one browser holds one sign-in.
- The answer path is swept on teaching screens of Learn. On a question that is checked, the code
  after the wait changes only the screen already replaced.
- A damaged record still stops a step from being started (an existing rule), so the line under a
  question with damage present is reached only inside an open step.
- Open pages still on the code of commit `22604e1` or older keep these gaps until reloaded.

## Second repair, after Codex's re-audit (QB-R1 and QB-R2)

Codex's re-audit of 2026-12-07 ([QUEUE_STEP_B_REAUDIT.md](QUEUE_STEP_B_REAUDIT.md)) closed QB-I1
and the question-line case of QB-I2, and did not accept the step: two defects remained where a
step is finished. Both were confirmed and are repaired here on 2026-12-08, inside the step the
parent authorised. Two files of the site changed (`lesson-session.js`, `queue-store.js`); the
server did not. Evidence is in `docs/audits/queue-step-b-repair-2-2026-12-08/`.
**Not accepted until Codex has audited it again.**

### QB-R1: the screen after a finished step said "Saved." whatever else was open

`finish` in `lesson-session.js` now reads the queue before it draws the screen after a step.

- With nothing waiting, nothing uncounted and nothing unreadable, the screen is as before:
  "Saved."
- Otherwise the line says "This part is finished and saved." (true: the server confirmed the step
  and its answers), is not styled as all saved, and is followed by the same notices the lessons
  page shows: answers not counted, a queue this computer cannot check, answers of another step
  still waiting.
- The read is a new wait on storage. It is followed by the same check of child, sign-in and
  screen as every other wait (the lesson of QB-I1).

The line under a question and this screen now ask one shared rule (`nothingOpen`) whether
"Saved." may be said alone.

### QB-R2: a damaged record held a "finished" back for ever

A waiting record that is not one of the two known operations is damage: the sender never sends
it. The store, though, still counted it as waiting. `queue-store.js` now asks the sender's own
rule (`wellFormed`) in the two places where something waits for a record:

| Place | Before | Now |
| --- | --- | --- |
| `finishedSnapshot`: does an answer of the step still wait? (Codex's case) | a damaged answer counted, so the "finished" was never sent | only an answer that will be sent counts |
| `waitingFinished`: which "finished" of a step waits? | a damaged "finished" counted, so a step it was closing stayed closed to answers for ever | only a "finished" that will be sent counts; a step left closing by a damaged one is treated as unfinished, as the plan says for damage, and takes answers again |

The second row is the same fault in a second place, found by looking for it; Codex did not report
it. Nothing else changed: the damaged record stays exactly as it is and is reported; a valid
waiting answer still holds its step's "finished" back; closing a step, ownership, versions and the
server's count of answers are untouched; and the server still refuses a "finished" while a
question has no answer.

### New checks

`tests/browser/queue-done.e2e.mjs` (the seventh file of `npm run test:queue`), 8 steps, all by
real pages against the real server:

- QB-R1: a healthy control ("Saved." and nothing more); a damaged list from an older page; an
  answer of the same step that the real server refused. In the last two the step is completed on
  the server with all its answers, the screen says so and keeps the notice, and the lessons page
  shows the same notice afterwards.
- QB-R2, a damaged answer of the open step: with every answer stored the step is finished by
  clicking, the "finished" is sent once, and the damaged record is unchanged and reported.
- QB-R2, an answer really missing: beside a damaged answer the server refuses the "finished"
  (`stage_incomplete`), the step is unfinished; after the missing answer is given a second
  "finished" succeeds.
- QB-R2, control: beside a damaged answer a "finished" still waits behind a valid answer that
  cannot leave, and goes after it when it can.
- QB-R2, retry and reload: the "finished" cannot leave; "Try again" changes nothing; after the
  page is loaded again with the connection back, it is sent and the step is completed.
- QB-R2, a damaged "finished" named as closing the open step: the step takes answers again and is
  finished.

`tests/browser/queue-waits.e2e.mjs` has one more path, "finishing a step": 17 waits on storage,
each interrupted by a sign-out and by another child signing in (34 more runs, 96 in all). After
each, the page still says the sign-in changed and neither the screen after a step, the lesson nor
"All done for now" was drawn, even for a moment. This is a change to a test file of the first
repair (one path added, one helper given a parameter); no other existing test changed, and no
test equipment changed.

`tests/queue-removals.mjs` has five new removals (two for what the screen says, one for the check
after its wait, one for each row of the table above) and the new file among its controls.

### Results on the repaired files

| Check | Result |
| --- | --- |
| `npm test` | 258 of 258 |
| `npm run test:queue` (seven files) | pass, 81 steps |
| `npm run test:browser` (eight existing suites) | pass, 82 steps |
| `npm run test:harness` | 67 of 67, in the same long run this time. Check B15's sensitivity to a busy machine is not shown to be gone |
| `check:scope`, `check:publish`, `test:clean` | pass |
| `node tests/queue-removals.mjs` | 36 removals, each noticed at the step named; 9 controls pass |
| `node tests/mutation-families.mjs` | 141 of 141 noticed; 28 claimed equivalent; three controls pass |
| AIslop 0.16.1, same rules and scope as before | 100 on the main scope (23 files); 97 on 14 test files scanned as byte-identical copies (the same one finding) |

All of these ran one after another in a single run on the final files; logs and exit codes are in
the evidence folder. The new test file first scored 95 for one function longer than 80 lines; the
function was split in two, nothing else.

### Limits of this second repair

- Damage is written by the test in two shapes: a list that is not JSON, and a record with no
  body. A record damaged in a way that still passes `wellFormed` is, to this code, not damage.
- A damaged answer might once have been a real answer. If so the server holds no answer for that
  question and refuses the "finished"; the child is sent back to the step. That is checked. What
  is not possible is to recover the lost answer.
- After a damaged "finished" the step is marked unfinished on this computer until its next
  "finished" is kept. With damage present the lessons page still starts nothing (an existing
  rule), so this is reached only inside an open step, as in the check.
- When storage cannot be read at all and the step was finished by a direct send, the screen now
  says "This part is finished and saved." with the cannot-check notice, where it said "Saved.".
  No Chrome check covers that one case.
- The "finishing a step" sweep has the limits of the other sweeps, stated above. Requests of the
  sender that leave after the change carry the child they were written for, as before.
- Open pages still on the code of commit `3072597` or older keep these two defects until reloaded.

## Third repair, after Codex's second re-audit (QB-R3)

Codex's second re-audit of 2026-12-08 ([QUEUE_STEP_B_REAUDIT_2.md](QUEUE_STEP_B_REAUDIT_2.md))
closed QB-R1 and QB-R2 and did not accept the step. It found one defect, in the extra change the
second repair made and disclosed (a damaged "finished" no longer keeps its step closed). It was
confirmed and is repaired here, inside the step the parent authorised. Two files of the site
changed (`queue.js`, `queue-store.js`); the server did not. Evidence is in
`docs/audits/queue-step-b-repair-3-2026-12-08/`. **Not accepted until Codex has audited it again.**

### QB-R3: a step reopened although another "finished" was on its way

With two "finished" operations kept for a step and the first one (named as closing the step)
damaged, the second repair reopened the step to answers. A retry was then admitted while the
healthy second "finished" was already leaving; it completed the step, and the admitted retry was
refused by the server. Nothing was lost or sent as someone else, but the rule "an answer is
stored before the 'finished' or not admitted" was broken.

The rule is now one function, `soundClosing` in `queue.js`, applied in the same transaction:

| The step says closing, and the "finished" named as closing it | Result |
| --- | --- |
| will be sent | nothing changes |
| will not be sent, and another "finished" of the step will | the step stays closing, now closed by the earliest of those; no answer is admitted |
| will not be sent, and no other will | the step is unfinished and takes answers again |

The same repaired record is now also used when a reply to a "finished" is applied
(`settleFinished`). Without that, a refusal of the second "finished" would have left the step
closing until the next answer was tried.

The plan's sentence on this (deliverable 4 of [the plan](ANSWER_QUEUE_REPAIR.md), "No page holds
anything while it sends") said only "treated as unfinished". Codex asked for it to be clarified;
it now states the three cases above and is marked as clarified on 2026-12-08. Nothing else in the
plan changed.

### New checks

Four more steps in `tests/browser/queue-done.e2e.mjs` (12 in all), driving the page's own queue
module in two tabs against the real server, as Codex's probe does:

- control: two healthy "finished"; a retry tried while one leaves is not admitted; completed;
- control: only a damaged "finished"; the retry is admitted and reaches the server; the step is
  not completed by it;
- the defect: damaged first, healthy second stopped just before it leaves; the retry is not
  admitted, the step is closed by the second, which completes it with the four answers; the
  retry is never sent and is shown as not counted; no record is "refused"; the damaged record
  is unchanged;
- the refusal: three answers stored, the second "finished" is refused (`stage_incomplete`); the
  step is unfinished, takes the missing answer, and a third "finished" completes it.

One existing unit test was replaced: the test of `closingWithoutFinished` in
`tests/unit/queue-rules.test.mjs`, because that function is gone. Its replacement tests
`soundClosing` for every row of the table and for the records that must come back unchanged. No
other existing test and no test equipment changed. `tests/queue-removals.mjs` has three new
removals (the middle row, in Chrome and in the unit test; and the use in `settleFinished`).

### Results on the repaired files

| Check | Result |
| --- | --- |
| `npm test` | 258 of 258 |
| `npm run test:queue` (seven files) | pass, 85 steps |
| `npm run test:browser` (eight existing suites) | pass, 82 steps |
| `npm run test:harness` | 67 of 67 when run alone. In the long run before it, check B15 failed once more (log kept as `first-harness-run-failed.log`); the harness files are unchanged |
| `check:scope`, `check:publish`, `test:clean` | pass |
| `node tests/queue-removals.mjs` | 39 removals, each noticed at the step named; 9 controls pass |
| `node tests/mutation-families.mjs` | 141 of 141 noticed; 28 claimed equivalent; three controls pass |
| AIslop 0.16.1, same rules and scope as before | 100 on the main scope (23 files); 97 on 14 test files scanned as byte-identical copies (the same one finding) |

All but the harness rerun ran one after another in a single run on the final files; logs and exit
codes are in the evidence folder.

### Limits of this third repair

- The interleaving is arranged by the test: the damage is written into storage and the request is
  stopped before it leaves. It shows the case is handled, not how often it could happen.
- The retry in the defect case is kept as not counted and shown to the parent, like any answer
  tried while a step is being finished.
- A step is repaired when an answer or a "finished" is kept for it or a reply to a "finished" is
  applied, not at other times; until then its record still names the damaged "finished".
- The limits of the first two repairs stand.
- Open pages still on the code of commit `1383a87` or older keep this defect until reloaded.

## The parent's checkpoint, 2026-12-08 (added after Codex's acceptance)

Codex accepted the step for commit `94b9552` in [QUEUE_STEP_B_REAUDIT_3.md](QUEUE_STEP_B_REAUDIT_3.md).
This section is the only change to this record since that audit.

**What the parent said, directly:** "Everything else went smooth in my checkpoint." The one thing
that was not smooth was a lesson question, "What number is 6?", which is a fault of a question
generator and not of the queue; see [QUESTION_SENSE_REPAIR.md](QUESTION_SENSE_REPAIR.md).

**What the records show** (a scratch copy of the database, counts and times only, copy deleted):
the server was restarted at 10:08, after the commit of 08:39; nine answers were received between
10:11 and 10:23; a screenshot from the parent at 10:12 shows a check question with "Saved."
under it.

**Network off and on:** asked about it, the parent then said directly: "The questions work
offline." The records cannot show this either way (no answer arrived more than 30 seconds after
it was given), so it rests on the parent's statement. The parent did not separately describe
seeing the waiting answers sent on reconnecting; that is the builder's reading of "work offline".
Finishing the step and looking at the learning record are likewise as the parent reported, not
separately observed.

**Checkpoint complete on the parent's word, 2026-12-08.** Connecting a game remains a separate
step that needs its own go-ahead; the parent says the games are not yet ready.
