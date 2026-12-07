# Repair of the answer queue: plan, revision 2

Revised 2026-12-06 by the builder (Claude) after Codex's
[review](ANSWER_QUEUE_REPAIR_REVIEW.md) of the first draft (SHA-256 `b025afcf…bde7`, kept in Git
at commit a167ff1). **A plan only. No application code has been changed.** Coding starts only
after Codex accepts this plan and the parent says to go ahead at that time. Codex then audits the
result separately from the game harness, because this changes the application itself.

Source: finding R2-2 of
[GAME_INTEGRATION_CONTRACT_REVIEW_2.md](GAME_INTEGRATION_CONTRACT_REVIEW_2.md), the
[plan acceptance](GAME_INTEGRATION_CONTRACT_PLAN_ACCEPTANCE.md), section 8 of
[the contract](GAME_INTEGRATION_CONTRACT.md), and review findings AQ-P1 to AQ-P3.

| Review finding | Where it is answered |
| --- | --- |
| AQ-P1 migration can lose an old page's answer | Deliverable 2: the new code never writes or removes an old list. Checks Q6a to Q6f |
| AQ-P2 ordering and completion | Deliverables 3 and 4. Checks Q16 to Q20 |
| AQ-P3 replay equality, parent view of refusals | Deliverables 7 and 8. Checks Q12, Q21, Q22 |
| AIslop minimum of 90 | "Scanner score" below and check Q23. It changes the scope: read that section |

## What is wrong today

The application keeps a child's answers on the device until the server confirms them
(`site/js/outbox.js`, SHA-256 `ee723ce3f9ef9267f012695bb0880b8bd27b048bd3d547c82b59216016724f4e`).
Codex showed two weaknesses with arranged timing and a simulated server. Neither has been seen
happening to real work. Both exist today for lessons and checks, with or without games.

1. **An answer can be overwritten.** The waiting answers are one list per child. Adding an answer
   reads the list, adds to it and writes it back. Two pages of the same child doing that at the
   same moment can drop one answer. Removing a sent answer rewrites the list in the same way.
2. **A refusal for good leaves no trace.** The answer is removed and the reason is given once to
   whichever page was waiting. `content_unavailable` (a lesson file is missing or does not match)
   is treated this way although it can come right again.

On the server (`api/src/learning.js`), an attempt id sent again is recognised by its session and
item, but its value is not compared.

## What will be delivered

### 1. One storage entry per waiting operation

Each operation (an answer, or a "finished") is kept under its own key:
`gek_q2:<family.child>:<sessionId>:<opId>`. It is created with one write and removed with one
removal. No code path reads a list and writes it back. The key is written only if it does not
exist; the same bytes arriving again change nothing; different bytes under an existing key are a
conflict (deliverable 5), never an overwrite.

An entry holds the operation exactly as today (`opId`, `kind`, `sessionId`, `owner`, `body`), plus
`at`, `page`, a `state`, and for an answer a short `label` (lesson title, step, question text and
the answer as the child saw it) so that a refusal can be described later without the lesson file.
The label holds no name and no answer key.

### 2. Old lists are read, never written (answers AQ-P1)

There are two old lists: the per-child list `gek_outbox_v1:<family.child>` written by today's
pages, and the older unlabelled `gek_outbox_v1` from before families.

**The new code never writes, rewrites or removes either old list.** There is no copy step and no
clean-up step, so there is no moment at which a new page can overwrite what an old page wrote.
Codex's counterexample needs the new page to write the old list; that write no longer exists.

- On every send, the new code reads the old list (the unlabelled one only for the child the
  server names in `adoptsLegacyWork`, as today) and sends each well-formed entry straight from it.
- When the server confirms or refuses such an entry, the new code records that under its own key,
  `gek_q2old:<family.child>:<opId>`, in one write. An entry with such a record is skipped from
  then on. A refusal record also holds the entry's bytes, because an old page may later remove it.
- A page closed between the server's reply and that write sends the entry again next time. The
  server answers a repeated id with the stored outcome, so this changes nothing.
- An old page that is still open keeps working as it does today: it may add to the list (the new
  code sends what it finds), and it may send and remove entries itself (the new code then finds
  them gone, or gets the same stored outcome).
- A record whose entry has left the old list is removed if it says "stored" and kept if it says
  "refused".

What this leaves, stated separately as Codex asked:

- **Old page against old page**, on the old list: unchanged from today until those pages are
  reloaded. This repair cannot change code that is already loaded in a tab.
- **An old page that gets a refusal for good** still drops the answer silently, as today.
- **Confirmed entries stay in the old list** on that device, each with its "stored" record. They
  are a few kilobytes of session ids and answers, as the queue already holds. Removing the old
  list is not part of this repair: no moment exists at which a page can know that no old page is
  open, and a lock is honoured only by new code.
- The parent is asked to reload or close open GEK tabs after the upgrade (human checkpoint).
  Nothing above depends on that being done.

The unlabelled list was removed after adoption until now. Under this rule it stays, with records.
The screen that redraws after adoption does so only while unrecorded entries remain, so it still
happens once. The old copy of the lesson in progress is a convenience the server can rebuild and
is handled as today.

### 3. One deterministic order (answers AQ-P2)

- `at` is the device time when the operation was kept, never lower than or equal to the previous
  `at` given by the same page. `page` is a random id made once per page load.
- Operations are sent in the order (`at`, `page`, `opId`). Operation ids are unique, so two tabs
  can never produce a tie or share a key, and every page computes the same order.
- Entries read from an old list come first, in list order.
- Waiting entries are found from one snapshot of the storage keys per pass. If that snapshot or
  any read fails, the pass reports "cannot be read" and sends nothing; it never works from part
  of the picture.

### 4. Outcomes, and what a "finished" must wait for (answers AQ-P2)

Every operation ends a send in exactly one of these states. `flush()` reports the state of each;
callers use those, never the count of what is left.

| Server reply | State | What happens |
| --- | --- | --- |
| Success | Stored | Entry removed |
| No reply, 5xx, 408, 429 | Waiting (no connection) | Sending stops for every session |
| 401, 403, `wrong_child` | Waiting (signed out) | Sending stops for every session |
| 409 `content_unavailable` | Waiting (lesson unavailable) | That session's later operations wait; other sessions go on. Never sent against a newer version |
| Any other 4xx | Refused for good | Kept (deliverable 5) |

Rules for a "finished":

- It is sent only when no answer of the same session is waiting on this device, in the new form
  or in a readable old list. It can never go ahead of an unconfirmed answer.
- An answer that was refused for good, is in conflict, or cannot be read does not hold the
  "finished" back; holding it back for ever would leave the child with no way on. The server's
  own rule still applies: a step with a question unanswered is not completed
  (`stage_incomplete`), and the child is sent back to it.
- A refused "finished" carries no work, so it is reported and removed. The page says the part is
  not finished.

What the child's page may say:

- "Saved" for an operation only when the server confirmed that operation.
- The status line counts waiting answers and not-counted answers separately. Nothing waiting is
  never shown as everything saved while a not-counted or unreadable entry exists.
- If storage cannot be read, including on the first page load, the page says it cannot check;
  it shows no count of zero. (`pendingCount()` returns 0 in that case today.)
- When storage is blocked, an answer is still sent directly and counts only if the server
  confirms it at once, as today.

### 5. A refusal for good is kept, with the answer

The entry stays under its key with `state` changed to `refused`, the server's reason and the time,
in one write. The child's page says, in plain words, that this answer was not counted, and still
says so after a reload. Nothing removes it automatically.

Two operations with the same id and different content (for example one in an old list and one in
the new form) are a conflict: neither is sent, both are left byte for byte, and they are shown as
not counted. A damaged entry, and a damaged old list, are likewise left as they are and reported;
they do not stop other answers being sent.

### 6. Missing lesson files are not a refusal for good

As in the first draft, now placed in the table above: the answer keeps its owner, ids and value
and is tried again later.

### 7. The server compares the value of a repeated attempt id (answers AQ-P3)

- **Identity:** attempt id, child, session, item. As today.
- **Value:** the answer as stored after validation. A repeated id carries the same value when,
  for every field of the stored answer, the incoming answer holds the same value, compared in a
  canonical form that does not depend on the order of an object's keys. Stored answers today are
  single flat fields (`value`, `index`, `seen`); the canonical form is defined for nested values
  too so that a later question type does not weaken the rule.
- **Not compared:** `clientAt` and any other transport field. They are not part of the answer.
- Same identity and value: the stored outcome is returned, unchanged. Anything different:
  `409 attempt_id_conflict`; the first row is not touched.
- The comparison needs no lesson file, so a repeated id is still looked up before the
  "session is completed" and "lesson unavailable" refusals. The same comparison runs on the path
  taken when two sends of one id arrive together.
- Work already started on a stopped or withdrawn lesson is still accepted, as slice F2 established.

### 8. The parent can see uncounted answers kept on this device (answers AQ-P3)

- **View:** the parent's learning record card (`learningCard` in `site/js/studio.js`), under a
  heading that says **"Not counted, kept on this device only"**. Each line gives the lesson, the
  step, the question, the answer given, the time and the reason in plain words.
- **Data source:** this browser's storage only (the refused, conflicting and unreadable entries of
  deliverables 2 and 5). The server holds no record of them. The text says they are not part of
  the learning record and cannot be seen on another device.
- **Ownership:** the page reads only keys built from the family and child ids in the signed-in
  parent's own reply from the server. Entries of other families in the same browser are never
  listed. The existing rule that a parent page is cleared when the sign-in changes applies.
  Browser storage is a safeguard against mix-ups, not secrecy, as already documented.
- **Removal:** only by the parent, one entry at a time, with a button on that line. Until then the
  child's page keeps its notice.
- No server persistence and no table change. If seeing these on another device is wanted, that
  is a schema and API change and comes back as its own plan first.

### 9. Unchanged

What is graded and how; sign-in; the database's tables; lesson and check screens beyond the
wording above. If a table change turns out to be needed, work stops and the plan comes back.

## Scanner score: this changes the scope

The parent's rule requires 90 or higher for the reviewed code, with nothing suppressed or
excluded. Measured on 2026-12-06 with scanner 0.16.1, the four application files this repair
touches score **58** today (`site/js/outbox.js`, `site/js/lesson.js`, `site/js/studio.js`,
`api/src/learning.js`): two files too large, six functions too long, fourteen comment findings,
one fallback finding. These are existing conditions, not caused by the repair.

Proposed, for Codex and the parent to decide:

1. **Step A, tidy first, no behaviour change.** Split `lesson.js` and `learning.js` into smaller
   files, shorten the long functions, and correct the comments, until the scope reaches 90.
   Every existing test and browser check must pass with no change to its assertions. Codex audits
   step A on its own.
2. **Step B, the repair**, on top of step A, with the checks below.

The scan scope for both steps is every application and test file the step adds or changes, whole
files. The raw report, score, scanner version, scope and coverage are kept. If Codex sets a
different scope, that scope is used.

## Files expected to change

- New: `site/js/queue.js` (entries, order, states), `site/js/queue-old.js` (reading old lists),
  their tests, and `tests/fixtures/site-before-queue-repair/` (see Q6).
- Changed: `site/js/outbox.js` (sending), `site/js/lesson.js` (callers and wording),
  `site/js/studio.js` (parent's view), `api/src/learning.js` (value comparison), existing tests
  that assert the unlabelled list is removed.
- Step A additionally splits `lesson.js` and `learning.js`; the new file names are settled then.
- `docs/CONTRACTS.md` section 6 is Codex's file. Proposed wording is below; the builder does not
  edit it.

## Acceptance checks

Synthetic data only; the real `.local-data-v2/` is not opened. Each new check is written first
and shown failing against the current code where the current code is at fault.

| # | Check | How |
| --- | --- | --- |
| Q1 | Two pages of one child add answers at the same moment, many times over: none is lost | Chrome, two tabs |
| Q2 | One page adds while another removes a sent answer: the added one survives | Chrome |
| Q3 | Codex's arranged timing on the new code: both answers survive. The same timing on the old code loses one (control) | Unit, storage steps interleaved by the test |
| Q4 | A page closed in the middle of keeping an answer: the answer is fully there or not there, and is reported accordingly | Chrome |
| Q5 | Answers waiting in either old list before the change are each sent once after it | Chrome and API |
| Q6a | **Old page adds while the new page is sending.** The old tab is stopped by a debugger breakpoint between its read and its write; the new tab runs a full send; the old tab continues. Both answers reach the server once; the old list holds what the old page wrote | Chrome, two tabs, see below |
| Q6b | Old page confirms and removes an entry while the new page is sending the same entry: one row, both pages report it stored | Chrome, same method |
| Q6c | The new page's send is repeated ten times over the same old list: nothing is sent twice as a new row, the old list's bytes never change | Chrome |
| Q6d | The new page is closed after the server's reply and before its record is written: the next send gets the stored outcome, one row | Chrome |
| Q6e | The same operation id with different content in the old list and the new form: neither is sent, both are byte for byte unchanged, shown as not counted | Chrome |
| Q6f | During all of Q5 to Q6e the new page makes no write or removal on any old key | A hook in the new tab on storage writes; any such call fails the check |
| Q7 | A damaged old list and a damaged single entry are left as they are, reported, and do not stop other answers | Unit and Chrome |
| Q8 | A change of child or a sign-out during sending: nothing is sent as someone else, nothing of another child's is touched | Chrome (extends the existing check) |
| Q9 | Refused for good: answer and reason kept; the page says not counted; a reload still says so; nothing shows it as saved | Chrome |
| Q10 | Lesson file missing, then restored: the answer waits, then is stored once with the same id and value; another session's answers were sent meanwhile | API and Chrome |
| Q11 | Same attempt id and value sent three times, including after the session is completed and while the lesson file is missing: one row, same outcome | API, real server and database |
| Q12 | Same id with a different value, or a different item: conflict; the first row unchanged byte for byte. Same value with keys in another order, or with a different `clientAt`: accepted as the same | API and unit |
| Q13 | Storage full or blocked while answering: the direct-send path works; nothing is called saved until the server confirms | Chrome (existing check, rerun) |
| Q16 | Storage blocked from the first page load: the page says it cannot check, shows no zero count, and a direct answer still counts only when confirmed | Chrome |
| Q17 | Two tabs keep operations in the same millisecond: both pages compute the same order; keys never collide | Unit and Chrome |
| Q18 | A "finished" kept while answers of its session wait (no connection, and lesson unavailable): it is not sent before them | Chrome and API |
| Q19 | A "finished" with a refused answer in its session: sent once nothing waits; whatever the server replies, the not-counted notice remains and the page never says everything is saved | Chrome |
| Q20 | The key snapshot fails part-way, and one entry cannot be read: nothing is sent from a partial picture; the unreadable entry is reported | Unit |
| Q21 | Old page and new page send the same entry at the same moment: one row, same outcome to both | API, two requests released together |
| Q22 | Parent's view: uncounted entries of the parent's own children are listed with the "this device only" wording; another family's entries in the same browser are not; a sign-in change clears the view; removal removes only that entry | Chrome |
| Q14 | Everything that passed before still passes: `npm test`, all browser checks, clean copy, `check:scope`, `check:publish` | Scripts |
| Q15 | Each new protection removed in turn makes its check fail | Removal runs |
| Q23 | Scanner 0.16.1 scores 90 or higher on the agreed scope, with no rule switched off and no file left out | Raw report kept |

**How the old page is tested (Q5 to Q6f).** The site as it is before this repair is preserved in
`tests/fixtures/site-before-queue-repair/`, with the SHA-256 of every file pinned in the test,
including `outbox.js` at `ee723ce3…724f4e`. The test server serves those files, a tab is opened and
signed in, the server is switched to the new files, and a second tab is opened: the first tab is
now a real page still running the exact old code. Its timing is controlled with Chrome's debugger
(a breakpoint inside the old `enqueue` and inside the old removal), so the old code runs
unmodified. Nothing re-implements the old writer.

## Proposed wording for CONTRACTS section 6

For Codex to place or change:

> An attempt id sent again is answered with the stored outcome only when its session, item and
> validated answer are the same as the stored attempt; the comparison does not depend on the order
> of an answer's fields or on `clientAt`. Anything else is refused with `attempt_id_conflict` and
> the stored attempt is unchanged. This check comes before the checks for a completed session and
> for unavailable content. An answer that the server refuses for good is not an attempt: it is
> kept only in the browser that held it, shown to the child and the parent on that device as not
> counted, and is not part of the learning record.

## What this will not establish

- How often the overwrite could happen in real use. It was shown only by arranging it.
- Anything about pages that are still running the old code, beyond not making them worse.
- Anything about games in the real application. Joining a game to this queue is integration,
  after this repair is audited.
- Other browsers than Chrome on this computer.

## Human checkpoint

After Codex's audit: the parent stops the server, starts the new version, reloads or closes any
open GEK tabs, and has a child (or the parent, as a child) answer a few lesson questions,
including one with the network switched off and on again, to see that waiting and saved read
correctly, and looks at the parent's learning record. No upgrade of the database is expected, so
no backup step is added; if that changes, the plan is revised first.

## Questions for Codex

1. Is leaving confirmed entries in the old lists acceptable, given that no safe moment to remove
   them exists? If removal is wanted later, what evidence would Codex accept that no old page is
   open?
2. Is the scanner scope (whole files added or changed) right, and is step A acceptable as a
   separate, behaviour-neutral change audited first?
3. Should a refused "finished" be kept like a refused answer? Proposed: no, it carries no work.
