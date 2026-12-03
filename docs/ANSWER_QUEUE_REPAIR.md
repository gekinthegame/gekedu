# Repair of the answer queue: plan

Drafted 2026-12-03 by the builder (Claude), on the parent's word of the same day to write this
plan. **A plan only. No application code has been changed.** Coding starts only after Codex has
read it and the parent has said to go ahead. Codex audits the result separately from the game
harness, because this changes the application itself.

Source: Codex's second contract review, finding R2-2
([GAME_INTEGRATION_CONTRACT_REVIEW_2.md](GAME_INTEGRATION_CONTRACT_REVIEW_2.md)), the two details
added in [the plan acceptance](GAME_INTEGRATION_CONTRACT_PLAN_ACCEPTANCE.md), and section 8 of
[the contract](GAME_INTEGRATION_CONTRACT.md).

## What is wrong today

The application keeps a child's answers on the device until the server confirms them
(`site/js/outbox.js`). Two weaknesses were shown by Codex with arranged timing and a simulated
server. Neither has been seen happening to real work. Both exist today for lessons and checks,
with or without games.

1. **An answer can be overwritten.** The waiting answers are one list. Adding an answer reads
   the list, adds to it and writes it back. If two pages for the same child do that at the same
   moment, the later write can drop the earlier page's answer after that page believed it was
   kept. Removing a sent answer rewrites the list in the same way.
2. **A refusal for good leaves no trace.** When the server permanently refuses an answer, it is
   removed from the list and the reason is given once to whichever page was waiting. After a
   reload nothing records that it happened. One refusal, `content_unavailable` (a lesson file is
   missing or does not match), is treated this way although it can come right again.

A third point is on the server (`api/src/learning.js`): an attempt id sent again is recognised by
its session and item, but its **value** is not compared, so the same id with a different answer
is answered as if it were the first.

## What will be delivered

1. **One entry per waiting answer.** Each waiting operation (an answer, or a "finished") is kept
   under its own key for that child, written in one step and removed in one step. No code path
   reads a list and writes it back. Order is kept by a number stored in each entry.
2. **The old list is carried over, and stays safe while old pages are open.** Entries in the old
   list are copied to the new form, each once, by its id. The old list is then emptied only of
   entries that were copied. A page still open from before the change may write the old list
   again; the new code looks at the old list every time it sends and carries over whatever it
   finds, so such an answer is delayed, not lost. A damaged or unreadable list is left exactly as
   it is and reported, never replaced with an empty one. (An old page and a new page writing the
   old list at the very same instant can still collide, as they can today; this ends when the old
   page is reloaded. It is stated as a limit, not hidden.)
3. **Three recorded outcomes.** Waiting; stored by the server; refused for good. An empty queue is
   never read as "stored". `flush()` reports each operation's outcome, and its callers in
   `site/js/lesson.js` use those outcomes, not the count of what is left.
4. **A refusal for good is kept, with the answer.** The entry moves to a refused record under the
   same child: the answer as given, its ids, the server's reason and the time. The child's page
   says, in plain words, that this answer was not counted, and still says so after a reload. It is
   never shown as saved. The parent can see that it happened. Nothing is deleted automatically.
5. **Missing lesson files are not a refusal for good.** `content_unavailable` keeps the answer
   waiting, with its owner, ids and value unchanged; the page says the lesson cannot be reached
   right now; sending is tried again later. A newer version of the lesson is never used in its
   place.
6. **The server compares the value of a repeated attempt id.** Same id, session, item and value:
   the stored outcome is returned, as today. Same id with anything different: refused with a
   conflict, and the first record is not changed. A repeated id is still looked up before the
   "session is completed" refusal, so an answer already stored is still reported as stored after
   its session ends. Answers for work already started on a stopped or withdrawn lesson are still
   accepted, as slice F2 established.
7. **No change to what is graded or how**, to the lesson or check screens beyond the wording
   above, to sign-in, or to the database's tables. If a table change turns out to be needed, work
   stops and the plan comes back first.

Files expected to change: `site/js/outbox.js`, `site/js/lesson.js`, `api/src/learning.js`, their
tests, and `docs/CONTRACTS.md` section 6 (Codex's file; proposed wording will be handed over, not
edited by the builder).

## Acceptance checks

Synthetic data only; the real `.local-data-v2/` is not opened.

| # | Check | How |
| --- | --- | --- |
| Q1 | Two pages of one child add answers at the same moment, many times over: none is lost | Chrome, two tabs, driven by script |
| Q2 | One page adds while another removes a sent answer: the added one survives | Chrome |
| Q3 | Codex's arranged timing (read, other page writes, write) on the new code: both answers survive. The same timing on the old code loses one (control) | Unit, with the storage steps interleaved by the test |
| Q4 | A page is closed in the middle of keeping an answer: the queue is whole afterwards, and the answer is either fully there or not there, and is reported accordingly | Chrome |
| Q5 | Answers waiting in the old list before the change are all sent after it, each once | Chrome and API |
| Q6 | A page still running the old code adds to the old list after the carry-over: the answer is sent, once | Chrome, with the preserved pre-change `outbox.js` loaded in one tab |
| Q7 | A damaged old list, and a damaged single entry, are left as they are, reported, and do not stop other answers being sent | Unit and Chrome |
| Q8 | A change of child or a sign-out during sending: nothing is sent as someone else, nothing is removed from another child's entries | Chrome (extends the existing check) |
| Q9 | Refused for good: the answer and reason are kept under the child; the page says it was not counted; a reload still says so; nothing shows it as saved | Chrome |
| Q10 | Lesson file missing, then restored: the answer waits, is stored once, with the same id and value | API and Chrome |
| Q11 | Same attempt id, same value, sent three times, including after the session is completed: one row, same outcome | API, real server and database |
| Q12 | Same attempt id, different value or item: conflict; the first row is byte for byte unchanged | API |
| Q13 | Storage full or blocked: the existing direct-send path still works, and nothing is called saved until the server confirms | Chrome (existing check, rerun) |
| Q14 | Everything that passed before still passes: `npm test`, all browser checks, clean copy, `check:scope`, `check:publish` | Scripts |
| Q15 | Each new protection removed in turn makes its check fail | Removal runs |

## What this will not establish

- How often the overwrite could happen in real use. It needs two pages of the same child writing
  within the same instant; it was shown only by arranging that.
- Anything about games in the real application. The harness has its own queue code; joining a
  game to the application's queue is integration, after this repair is audited.
- Other browsers than Chrome on this computer.

## Human checkpoint

After Codex's audit: the parent stops the server, starts the new version, and has a child (or the
parent, as a child) answer a few lesson questions in the browser, including one with the network
switched off and on again, to see that waiting and saved read correctly. No upgrade of the
database is expected, so no backup step is added; if that changes, the plan is revised first.

## Questions for Codex

1. Is the stated limit in deliverable 2 (an old page and a new page colliding on the old list
   until the old page is reloaded) acceptable, or should the new version force old pages to
   reload?
2. Where should the parent see a refused answer: in the learning record, or only on the child's
   page? Proposed: a line in the parent's learning record.
3. Is Q6 (a tab running the preserved old code) the right way to prove the old-page case?
