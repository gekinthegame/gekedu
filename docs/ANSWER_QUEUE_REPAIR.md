# Repair of the answer queue: plan, revision 6

Revised 2026-12-07 by the builder (Claude) after Codex's
[fifth review](ANSWER_QUEUE_REPAIR_REVIEW_5.md). Earlier versions are in Git: the first draft at
commit a167ff1, revision 2 at 86eef2e, revision 3 at 59c0e89, revision 4 at 445734a, revision 5
at ff83eb7 (SHA-256 `0a62ff8f…7b4b`).
**A plan only. No application code has been changed.** Coding starts only after Codex accepts
this plan and the parent says to go ahead at that time. Codex then audits the result separately
from the game harness, because this changes the application itself.

Source: finding R2-2 of
[GAME_INTEGRATION_CONTRACT_REVIEW_2.md](GAME_INTEGRATION_CONTRACT_REVIEW_2.md), the
[plan acceptance](GAME_INTEGRATION_CONTRACT_PLAN_ACCEPTANCE.md), section 8 of
[the contract](GAME_INTEGRATION_CONTRACT.md), and the five plan reviews.

| Review finding | Where it is answered |
| --- | --- |
| AQ-P1 migration can lose an old page's answer | Deliverable 2 (accepted in the second review, kept) |
| AQ-P2 ordering and completion; **AQ2-P1** a "finished" can overtake an answer kept in another tab | Deliverables 1, 3 and 4: the queue moves to the browser's database storage, and keeping a "finished" closes the session to new answers in the same step. Checks Q18a to Q18d |
| AQ-P3 replay equality, parent view | Deliverables 7 and 8 (accepted in the second review, kept) |
| **AQ2-P2** old-entry records matched by id alone; parent dismissal undone by the next send | Deliverable 2, "Records of old entries", and deliverable 8. Checks Q6g to Q6i, Q22 |
| **AQ3-P1** a late refusal of an earlier "finished" can reopen a session a newer one closed | "How a reply is applied" in deliverable 4. Checks Q18f to Q18h |
| **AQ3-P2** a late refusal can bring back a notice the parent hid | "How a reply about an old entry is applied" in deliverable 2, and deliverable 8. Checks Q6j, Q22b |
| **AQ4-P1** a duplicate "finished" still running on the server can complete a session after it was reopened | "A finished names what it has seen" in deliverable 4, and deliverable 7b. Checks Q11b, Q18i to Q18k. **This adds one field to the completion request; no table changes** |
| **AQ5-P1** a refusal from before the count was refreshed can reopen a session while the refreshed request is on its way | "Each request has a version" in deliverable 4. Check Q18l |
| AIslop minimum of 90 | "Scanner score and the two steps" and check Q23 |

## What changed since revision 5

Codex accepted the count rule and asked for one clarification. A "finished" can be sent more than
once under the same id, with a newer count after a `session_changed`. A refusal belonging to the
earlier request must not be taken as the answer to the later one. Revision 6 gives every request
of a "finished" a version; a reply counts only for the version now in force. See "Each request
has a version" in deliverable 4.

## What changed between revisions 4 and 5

Codex showed that discarding a late reply is not enough when the request itself is still running
on the server: a second copy of a refused "finished" could complete the session after the missing
answers arrived, ahead of an answer admitted since. Nothing on the device can stop a request
already sent. So the server is given the means to refuse it: **every "finished" from the new code
names how many answers the server held for that session when it was sent, and the server
completes the session only if that is still the number.** Any answer stored since makes an older
"finished" out of date. This is a change to the completion request and to
`api/src/learning.js`. It needs no new table or column.

## What changed between revisions 3 and 4

Codex showed that taking turns when writing is not enough: a reply from the server can arrive
late, after the state it was about has moved on. Revision 4 adds one rule everywhere a reply
changes anything: **the reply is applied only if the record it is about is still in the state it
was in when the request was sent, checked and changed in one transaction.** A late or duplicate
reply changes nothing. The details are in deliverables 2, 4 and 8.

## What changed between revisions 2 and 3

1. **Where waiting answers are kept.** Revision 2 used one browser-storage key per answer.
   Codex showed that a page deciding "nothing is waiting, send the finished" cannot be made safe
   that way: another tab can keep an answer in between. Browser storage of that kind
   (`localStorage`) has no way for two tabs to take turns. The browser's database storage
   (IndexedDB) does: its write transactions on one store run one after another across every tab.
   The new queue is kept there. The old lists stay where they are and are still only read.
2. **A closing rule.** Keeping a "finished" and closing its session to new answers happen in one
   transaction. After it, no page running the new code can add an answer to that session.
3. **Records of old entries** carry the entry's full identity and a digest of its content, have
   three states, and are never removed, so a parent's dismissal holds.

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

### 1. One record per operation, in the browser's database storage

A database `gek_queue_v2` with three stores. Every change is one transaction; a page closed in
the middle leaves either the whole change or none of it.

| Store | One record per | Holds |
| --- | --- | --- |
| `ops` | waiting or not-counted operation | `seq` (given by the database, rising across all tabs), `owner` (`family.child`), `opId`, `kind`, `sessionId`, `body`, `at`, `state`, for a "finished" its request `version`, and for an answer a short `label` (lesson title, step, question text, the answer as the child saw it; no name, no answer key) |
| `sessions` | session with a known answer count or a kept "finished" | `owner`, `sessionId`, `seen`: the latest count of stored answers the server has reported for the session; and once a "finished" is kept, `state`: closing, closed, unfinished or stopped, with the reason, and `closedBy`: the id of the "finished" that is closing it |
| `old` | entry seen in an old list | see deliverable 2 |

An operation id can be added once. The same content arriving again changes nothing; different
content under the same id is a conflict (deliverable 5), never an overwrite.

If the database cannot be opened or a transaction fails, that is "storage cannot be used", handled
as blocked storage is today: the answer is sent directly and counts only if the server confirms it
at once. The copy of the lesson in progress and the sign-in records stay where they are.

### 2. Old lists are read, never written

Unchanged from revision 2 in its main rule, which the second review accepted. There are two old
lists in `localStorage`: the per-child list `gek_outbox_v1:<family.child>` written by today's
pages, and the older unlabelled `gek_outbox_v1` from before families.

**The new code never writes, rewrites or removes either old list.** There is no copy step and no
clean-up step.

- On every send, the new code reads the old list (the unlabelled one only for the child the
  server names in `adoptsLegacyWork`, as today) and sends each well-formed entry that has no
  matching record, straight from the list.
- A page closed between the server's reply and the record being written sends the entry again
  next time; the server answers a repeated id with the stored outcome.
- An old page that is still open keeps working as it does today.

**Records of old entries (answers AQ2-P2).** A record in the `old` store is identified by all of:
which list, family and child, operation id, kind, session, and a SHA-256 digest of the canonical
form (keys sorted) of what would be sent: `{ opId, kind, sessionId, body }`.

| State | Written when | Holds |
| --- | --- | --- |
| Stored | the server confirmed the entry | identity and digest only |
| Refused | the server refused it for good | identity, digest, the entry's bytes, the reason, the time |
| Dismissed | the parent hid a refused or conflicting one | identity and digest only; the bytes are deleted from the record |

- An old entry is skipped only when a record matches its **whole identity and digest**. A
  matching id alone never hides it.
- An old entry whose id matches a record, or a new-form operation, but whose content differs is a
  conflict. It is not sent. It gets its own record under its own digest, shown as not counted,
  and can be dismissed separately. The earlier record is unchanged.
- **Records are never removed**, in any state, because an old page can put an entry back into the
  old list at any time (it rewrites the list from what it last read). A record is a few hundred
  bytes of ids and a digest.
- So a dismissed entry that stays in, or returns to, the old list is not sent again and its
  notice does not come back. An altered one is a new conflict.

**How a reply about an old entry is applied (answers AQ3-P2).** Two pages can send the same old
entry before either has written a record, so two replies can arrive, one of them late. Each reply
is applied in one write transaction that reads the record for that identity and digest first:

| Record found | Reply says stored | Reply says refused for good |
| --- | --- | --- |
| None | Write stored | Write refused, with the bytes |
| Stored | No change | No change |
| Refused | Change to stored and delete the bytes: the server has it, so the notice was wrong | No change; the first reason and time stay |
| Dismissed | No change | No change |

A dismissed record is never replaced by any reply, so a notice the parent hid cannot come back
and its bytes cannot be restored. Changed content has another digest and therefore another
record, so a dismissal never hides a different answer. Conflict records follow the same table.

What this leaves, stated separately:

- **Old page against old page**, on the old list: unchanged from today until those pages are
  reloaded. This repair cannot change code that is already loaded in a tab.
- **An old page that gets a refusal for good** still drops the answer silently, as today.
- **An old page cannot obey the closing rule** of deliverable 4. See "Old pages" there.
- **Entries stay in the old lists** on that device. Removing an old list is not part of this
  repair; Codex agreed that no safe moment exists while an old page can resume.
- The parent is asked to reload or close open GEK tabs after the upgrade (human checkpoint).
  Nothing above depends on that being done.

The unlabelled list was removed after adoption until now; it now stays, with records. The screen
that redraws after adoption does so only while unrecorded entries remain. The old copy of the
lesson in progress is handled as today.

### 3. One order

- Operations in the new form are sent in `seq` order. The database gives each record the next
  number inside the transaction that adds it, so two tabs can never get the same number and every
  page sees the same order.
- Entries read from an old list come first, in list order.
- Each pass reads the waiting operations in one read transaction. If that fails, the pass reports
  "cannot be read" and sends nothing.
- `at` (device time) is kept only to show the parent when an answer was given. It does not decide
  order.

### 4. Outcomes, and closing a session (answers AQ2-P1)

Every operation ends a send in exactly one state. `flush()` reports each; callers use those,
never the count of what is left.

| Server reply | State | What happens |
| --- | --- | --- |
| Success | Stored | Record removed |
| No reply, 5xx, 408, 429 | Waiting (no connection) | Sending stops for every session |
| 401, 403, `wrong_child` | Waiting (signed out) | Sending stops for every session |
| 409 `content_unavailable` | Waiting (lesson unavailable) | That session's later operations wait; other sessions go on. Never sent against a newer version |
| Any other 4xx | Refused for good | Kept (deliverable 5) |

**The closing rule.**

- **Keeping an answer** is one write transaction: read the session's record; if it says closing,
  closed or stopped, the answer is **not admitted**; otherwise add the answer.
- **Keeping a "finished"** is one write transaction: add the "finished" and set the session's
  record to closing.
- These transactions run one after another across all tabs. So every answer is either admitted
  before the session closed, or not admitted. There is no third case among new pages.
- **Sending a "finished"**: the sender first reads, in one transaction, whether any answer of that
  session is waiting. If so, the "finished" waits behind it. If not, it is sent. Nothing can join
  the waiting answers after closing, so that set only shrinks and the check cannot be overtaken.
- **An answer that is not admitted** is never sent and never shown as waiting or saved. The page
  says at once that this part is being finished, or is finished, on another screen and that the
  answer was not counted. It is kept as a not-counted record (reason: closed on this device) so
  the parent can see it.
- While a "finished" waits (no connection, signed out, lesson unavailable), the session stays
  closing.

**How a reply is applied (answers AQ3-P1).** More than one page can send the same operation, and
a reply can arrive after the queue has moved on. Every reply, for an answer or a "finished", is
applied in one write transaction over `ops` and `sessions` that starts by reading the operation's
own record:

- If the operation is no longer there, or is no longer waiting, the reply is discarded. Another
  page already settled it. Nothing else in the transaction happens.
- For a "finished", if the reply belongs to an earlier version of the request than the one now in
  force (below), it is discarded in the same way.
- Otherwise the outcome is written (stored: removed; refused: kept as refused), and for a
  "finished" the session is changed as follows, in the same transaction.

| The "finished" that got the reply | Reply | Session record becomes |
| --- | --- | --- |
| is the one named in `closedBy`, session is closing | Stored | Closed. Final: nothing changes a closed session |
| is the one named in `closedBy`, session is closing | Refused for good | If another "finished" of this session is waiting: still closing, `closedBy` set to the earliest of them. If none and the reason is `stage_incomplete`: unfinished, and answers are admitted again. If none and the reason is anything else: stopped, with the reason; answers are still not admitted, and the page says this part cannot be continued here and to tell a grown-up |
| is not the one named in `closedBy` | Stored | Closed (the server has completed the session, whichever request did it) |
| is not the one named in `closedBy` | Refused for good | No change. Only the "finished" that is closing the session can reopen it |

- **Keeping a "finished"** when the session is unfinished or has no record sets closing and
  `closedBy` to it. When the session is already closing it is added and `closedBy` does not
  change. When the session is closed it is added and sent; the server answers a repeated
  completion with the result it committed the first time.
- So in Codex's case the late refusal of the first "finished" finds that operation gone and is
  discarded; the session stays closing for the second one, and the retry in the other tab is not
  admitted.
- **No page holds anything while it sends.** The whole state is in the database, so a sender that
  disappears leaves nothing locked: the next send by any page picks the operation up again. If a
  session is found closing while the operation named in `closedBy` is not waiting, or is a record
  that will never be sent (which the rules above cannot produce; it would mean damage), then, in
  the same transaction: while another "finished" of that session is waiting and will be sent, the
  session stays closing and `closedBy` becomes the earliest of them, so that no answer is admitted
  which that "finished" could overtake; only when none is left is the session treated as
  unfinished and reported. (Clarified 2026-12-08 after audit finding QB-R3; the sentence used to
  say "treated as unfinished" without the case of another "finished" still waiting.)
**A "finished" names what it has seen (answers AQ4-P1).**

- The server reports, with every stored answer, every session it hands out, and every
  `stage_incomplete` or `session_changed` refusal, the number of answers it holds for that
  session. Answers are only ever added, so this number only rises. The device keeps the latest
  in `seen`, written in the same transaction that applies the reply.
- A "finished" is sent with `seen`. If the device has no number yet, the sender asks the server
  for the session first.
- The server completes the session only if the number it holds equals `seen`, checked inside the
  same single write that completes the session today. If it differs, nothing changes and the
  reply is `409 session_changed` with the current number.
- `session_changed` is not a refusal for good. The "finished" stays waiting, the session stays
  closing, `seen` is updated and the "finished" is sent again. This happens when another device
  stored an answer.
- **Each request has a version (answers AQ5-P1).** A "finished" record carries a `version`,
  starting at 1. A request is sent with a fixed snapshot: the operation id, the version and the
  `seen` read in one transaction just before sending. Two pages sending the same version send
  the same snapshot.
  - Whenever `seen` for a session rises while a "finished" of that session is waiting, that
    "finished" gets the next version in the same transaction. The earlier version is retired.
  - `seen` only ever rises. A reply carrying a lower count than the one held changes nothing.
    A reply carrying a higher count raises `seen` whatever request it belongs to, because it is
    a true statement by the server, and so retires the version in force.
  - A reply changes the "finished", the session's state or admission only if its snapshot's
    version is the version in force, the operation is still waiting, and for the session rules
    the operation is the one named in `closedBy`. All of this is read and written in the one
    transaction that applies the reply.
  - So in Codex's case the held `stage_incomplete` belongs to version 1; the `session_changed`
    raised `seen` to 5 and put version 2 in force; when the old refusal is delivered it is
    discarded, the session stays closing, the retry is not admitted, and version 2 completes.
  - An old `session_changed` cannot lower the count or cause another out-of-date request.
- **Why this makes reopening safe.** Admission reopens only after `stage_incomplete`. A copy of
  that same "finished" still on its way carries the same `seen`. If no answer has been stored
  since, the server holds the same answers and refuses it for the same reason. If any answer has
  been stored since, the number has risen and the server refuses it as `session_changed`. Either
  way it cannot complete the session, whether its sender is still open, has closed, or lost the
  first reply.
- A "finished" for a session the server has already completed still returns the committed
  result, whatever `seen` says, as today.
- **Old pages** send no `seen`; the server treats such a request as it does today. This is part
  of the limit already stated for old pages and nothing more.
- **The new code always sends `seen`**, also for a "finished" it finds in an old list. Such a
  "finished" is given a record in the `old` store, in state waiting with a version, the first
  time it is seen, in the same transaction that sets its session to closing. From then on it
  follows every rule of this deliverable exactly as a new-form "finished" does. The old list is
  still not written.

- After a refusal for good, the page says the part is not finished, and still says so after a
  reload, until the server's own account of the session is read and replaces it.
- A refused, conflicting or unreadable answer does not hold a "finished" back; holding it for
  ever would leave the child with no way on. The server's rule still applies: a step with a
  question unanswered is not completed.

**Old pages.** An old page writes its own list and cannot see the closing rule. Before sending a
"finished" the new sender also reads the old list and waits for any answer of that session in it.
An old page that adds an answer after that read can still be overtaken, as it can today between
two old pages; the old page is then told `session_completed` and behaves as it does today. If the
entry is still in the old list, the new code sends it, gets the refusal and keeps it as not
counted. This is stated as the limit of the guarantee: **the no-overtaking rule holds for every
page running the new code, and not for an old page's answer added after the sender's read.**

**When storage cannot be used**, a directly sent answer or "finished" is outside this rule; the
server decides, and nothing is called saved without its confirmation, as today. If such an answer
is refused, the page says it was not counted and that this computer could not keep a note of it;
it does not promise a notice that cannot be kept.

What the child's page may say:

- "Saved" for an operation only when the server confirmed that operation.
- Waiting answers and not-counted answers are counted separately. Nothing waiting is never shown
  as everything saved while a not-counted or unreadable record exists.
- If storage cannot be read, including on the first page load, the page says it cannot check and
  shows no count of zero.

### 5. A refusal for good is kept, with the answer

The record stays, with its state changed to refused, the server's reason and the time. The
child's page says in plain words that this answer was not counted, and still says so after a
reload. Nothing removes it automatically. A conflict (same id, different content) is not sent;
both sides are left as they are and shown as not counted. A damaged record, and a damaged old
list, are left as they are and reported; they do not stop other answers being sent.

### 6. Missing lesson files are not a refusal for good

The answer keeps its owner, ids and value and is tried again later (table above).

### 7. The server compares the value of a repeated attempt id

Unchanged from revision 2, which the second review accepted.

- **Identity:** attempt id, child, session, item. **Value:** the answer as stored after
  validation; the same when, for every field of the stored answer, the incoming answer holds the
  same value in a canonical form that does not depend on key order. **Not compared:** `clientAt`
  and other transport fields.
- Same identity and value: the stored outcome, unchanged. Anything else:
  `409 attempt_id_conflict`; the first row is not touched.
- The comparison needs no lesson file, so it still comes before the "session is completed" and
  "lesson unavailable" refusals, and runs on the path taken when two sends of one id arrive
  together. Work already started on a stopped or withdrawn lesson is still accepted.

### 7b. The server refuses an out-of-date "finished" (answers AQ4-P1)

- `POST …/complete` accepts `{ seen: n }`, a whole number from 0 up. A request without it is
  handled as today.
- With it, the write that completes the session carries one more condition: the count of
  attempts for the session equals `n`. The count and the completion are one statement, so an
  answer arriving at the same moment is either counted before it or refused after it.
- When that write changes nothing, the server looks again and replies: the committed result if
  the session is completed; `stage_incomplete` if a first try is missing; otherwise
  `session_changed` with the current count.
- Replies to a stored answer, to a session request, and the two refusals above carry `attempts`,
  the current count.
- No table or column is added. The count is read from the attempts the server already keeps.

### 8. The parent can see uncounted answers kept on this device

- **View:** the parent's learning record card (`learningCard` in `site/js/studio.js`), under the
  heading **"Not counted, kept on this device only"**. Each line gives what is known: lesson,
  step, question, answer given, time, and the reason in plain words. An entry from an old list
  has no label, so its line gives the time, the answer as stored and the reason.
- **Data source:** the queue database and the old lists in this browser. The server holds no
  record of them. The text says they are not part of the learning record and cannot be seen on
  another device.
- **Ownership:** the page reads only records whose owner is built from the family and child ids
  in the signed-in parent's own reply from the server. Other families' records in the same
  browser are never listed. A parent page is cleared when the sign-in changes, as today. Browser
  storage is a safeguard against mix-ups, not secrecy, as already documented.
- **Hiding (answers AQ2-P2):** the button on a line says **"Hide this notice"**. For a new-form
  record it deletes that record. For an old-list entry it changes the record to dismissed and
  deletes the copy of the answer held in the record; the text beside it says that an older page
  may still hold the entry in this browser and that hiding does not erase that. Hiding one line
  touches no other line, child or family. Once every line of a child is hidden, the child's page
  stops showing its notice, and it stays that way after reloads and further sends.
- **Hiding and late replies (answers AQ3-P2).** For an old-list entry the table in deliverable 2
  applies: a dismissed record is never replaced. For a new-form record, hiding deletes it, and a
  late reply about it finds no waiting operation and is discarded (deliverable 4). An operation
  id is never used twice, so nothing can recreate it.
- No server persistence and no table change. Seeing these on another device would be a schema
  and API change and comes back as its own plan first.

### 9. Unchanged

What is graded and how; sign-in; the server's database tables; lesson and check screens beyond
the wording above. The server's API changes in two places only: the comparison of deliverable 7
and the `seen` field and `attempts` count of deliverable 7b. If a server table change turns out
to be needed, work stops and the plan comes back.

## Scanner score and the two steps

The four application files this repair touches score **58** today on scanner 0.16.1 (builder's
measurement, 2026-12-06: two files too large, six functions too long, fourteen comment findings,
one fallback finding). Codex agreed to two separately audited steps:

1. **Step A, tidy first, no behaviour change.** Split `lesson.js` and `learning.js`, shorten the
   long functions and correct the comments until the scope reaches 90. Every existing test and
   browser check passes with no change to its assertions.
2. **Step B, the repair**, with the checks below. Step B may change the one existing assertion
   that the unlabelled old list is removed, keeping its preservation and ownership coverage.

Scan scope for each step, as Codex set it: the whole of the four original files, plus every
application, test and helper file the step extracts, adds or changes. Default rules, nothing
switched off or left out; files the scanner would ignore by default are scanned explicitly;
unsupported files are reported. Raw reports, coverage and scanner identity are kept. Each
required scope reaches 90.

## Files expected to change

- New: `site/js/queue.js` (rules: order, outcomes, admission, digests; no storage calls, so it
  can be unit-tested), `site/js/queue-store.js` (the database), `site/js/queue-old.js` (reading
  old lists), their tests, and `tests/fixtures/site-before-queue-repair/`.
- Changed: `site/js/outbox.js` (sending), `site/js/lesson.js` (callers and wording),
  `site/js/studio.js` (parent's view), `api/src/learning.js` (value comparison; `seen` and
  `attempts`), `tests/unit/completion-race.test.mjs`, and the one
  existing assertion named above.
- Step A additionally splits `lesson.js` and `learning.js`; file names are settled then.
- `docs/CONTRACTS.md` section 6 is Codex's file. Proposed wording is below, to stay marked
  proposed until the application passes its audit; the builder does not edit it.

## Acceptance checks

Synthetic data only; the real `.local-data-v2/` is not opened. Each new check is written first
and shown failing against the current code where the current code is at fault.

| # | Check | How |
| --- | --- | --- |
| Q1 | Two pages of one child add answers at the same moment, many times over: none is lost; both pages see one order | Chrome, two tabs |
| Q2 | One page adds while another removes a sent answer: the added one survives | Chrome |
| Q3 | Codex's arranged timing (read, other page writes, write) loses an answer on the old code (control) and cannot be arranged on the new: both survive | Chrome, old tab under the debugger; unit test of the rules |
| Q4 | A page closed in the middle of keeping an answer: the answer is fully there or not there, and is reported accordingly | Chrome |
| Q5 | Answers waiting in either old list before the change are each sent once after it | Chrome and API |
| Q6a | Old page adds while the new page is sending (old tab stopped by a breakpoint between its read and its write): both answers reach the server once; the old list holds what the old page wrote | Chrome, two tabs |
| Q6b | Old page confirms and removes an entry while the new page sends the same entry: one row, both pages report it stored | Chrome |
| Q6c | The new page's send repeated ten times over the same old list: no second row, the old list's bytes never change | Chrome |
| Q6d | The new page closed after the server's reply and before its record is written: the next send gets the stored outcome, one row | Chrome |
| Q6e | The same operation id with different content in the old list and the new form: neither sent, both unchanged, shown as not counted | Chrome |
| Q6f | During all old-list checks the new page makes no write or removal on any old key | A hook on storage writes in the new tab; any such call fails the check |
| Q6g | **After a stored record, the old entry's content is changed under the same id:** it is not skipped; it is a conflict, not sent, shown as not counted; the stored record is unchanged | Chrome |
| Q6h | **A refused old entry is hidden by the parent, then the page is reloaded and sent ten times:** it is not sent again and no notice returns | Chrome |
| Q6i | **An old page puts back an entry it saw earlier** (stored, refused and hidden cases): matching content stays skipped; altered content is a conflict | Chrome, old tab under the debugger |
| Q6j | **Two tabs send the same old entry; tab A's refusal is recorded and the parent hides it; tab B's held refusal is then released; reload and send again.** The notice stays hidden and the record holds no answer bytes. The same with the content changed under that id: the changed entry stays visible as a conflict. Control: both replies applied before hiding | Chrome, two tabs, one reply held |
| Q7 | A damaged old list and a damaged single record are left as they are, reported, and do not stop other answers | Unit and Chrome |
| Q8 | A change of child or a sign-out during sending: nothing is sent as someone else, nothing of another child's is touched | Chrome (extends the existing check) |
| Q9 | Refused for good: answer and reason kept; the page says not counted; a reload still says so; nothing shows it as saved | Chrome |
| Q10 | Lesson file missing, then restored: the answer waits, then is stored once with the same id and value; another session's answers were sent meanwhile | API and Chrome |
| Q11 | Same attempt id and value sent three times, including after the session is completed and while the lesson file is missing: one row, same outcome | API, real server and database |
| Q11b | **Completion with `seen`.** Right number: completes. Wrong number: `session_changed` with the current count, nothing changed. Missing first try: `stage_incomplete`. Already completed: the committed result whatever the number. No `seen`: as today (control). An answer and a "finished" released together, many times: never a completed session holding an answer the "finished" had not counted | API and unit, real server and database |
| Q12 | Same id with a different value or item: conflict, first row unchanged byte for byte. Same value with keys in another order, or another `clientAt`: accepted as the same | API and unit |
| Q13 | Storage full or blocked while answering: the direct-send path works; nothing is called saved until the server confirms | Chrome (existing check, rerun) |
| Q16 | Storage blocked from the first page load: the page says it cannot check, shows no zero count, and a direct answer counts only when confirmed | Chrome |
| Q17 | Two tabs keep operations at the same moment, many times: order numbers never repeat, and both pages send in the same order | Chrome |
| Q18a | Control: a retry kept before the "finished" is stored before the "finished" is sent | Chrome and API |
| Q18b | **All first tries stored; tab 1's sender is stopped after its "is anything waiting" read and before it sends the "finished"; tab 2 then tries to keep a valid retry.** The retry is not admitted: it is never sent, never shown as waiting, shown as not counted; the server receives no attempt after the "finished" | Chrome, two tabs, tab 1 under the debugger; API log |
| Q18c | Tab 2 keeps the retry and tab 1 keeps the "finished" at the same moment, many times: in every run the retry is either stored before the "finished" or not admitted. Never admitted and then refused with `session_completed` | Chrome and API |
| Q18d | **Old page:** an old tab adds a retry after the new sender's read. The outcome is the stated limit and is recorded as such: the "finished" is stored, the retry is refused by the server, the new code keeps it as not counted if it is still in the old list, and no page shows it as saved | Chrome, old tab under the debugger |
| Q18e | A "finished" kept while answers of its session wait (no connection, and lesson unavailable): not sent before them | Chrome and API |
| Q18f | **Codex's interleaving.** Both tabs send the first "finished" and are refused; tab A applies its refusal; the missing answers are kept and stored; tab A keeps a second "finished" and reads that nothing waits; tab B's held refusal is released; tab B tries to keep a retry. The late refusal changes nothing, the retry is not admitted, the second "finished" is stored, and the server receives no attempt after it. Control: both refusals applied before the second "finished" | Chrome, two tabs, one reply held; API log |
| Q18g | A refusal of an earlier "finished" released after a later one was stored: the session stays closed; nothing is reopened or removed | Chrome and API |
| Q18h | The same "finished" sent by two tabs, replies applied in both orders, for two refusals and for two successes: one outcome, one session state, no second notice; a newer waiting operation is never dropped | Chrome and API |
| Q18i | **Codex's fourth case, against the real server.** Two tabs send the same "finished"; the second request is paused inside the server before its decision; the first is refused `stage_incomplete` and admission reopens; the missing answers are stored and a retry is admitted and left waiting; the paused request is released. It is refused `session_changed`, the session is still in progress, the retry is then stored (one row), and a new "finished" completes. Control: both requests decided before the missing answers | Chrome, two tabs; a test-only pause in the server's database layer; API log |
| Q18j | The same as Q18i with the first reply lost, and with the second tab closed while its request is paused: same result | Chrome and API |
| Q18k | Another device stores an answer while a "finished" waits: the "finished" gets `session_changed`, is sent again with the new number and completes; the page never shows it as refused | Chrome and API |
| Q18l | **Codex's fifth case.** A "finished" is sent with count 1 and refused `stage_incomplete`; that reply is held. Another device stores the missing answers. A second request with count 1 gets `session_changed` and is applied; the refreshed request with count 5 is paused inside the server. The held refusal is released; a tab tries to keep a retry; the paused request is released. The old refusal changes nothing, the retry is not admitted, the session ends closed on the device and completed on the server. Also: an old `session_changed` released late does not lower the count. Control: the old refusal applied before the refresh | Chrome, two tabs and a second signed-in device context; test-only pause in the server's database layer |
| Q18m | A "finished" found in an old list is sent by the new code with `seen`, follows the same rules, and the old list's bytes do not change | Chrome and API |
| Q19 | A "finished" refused for good (`stage_incomplete`): the page says not finished; a reload still says so; answers are admitted again; a second "finished" after the missing answer succeeds. With a refused answer in the session, the not-counted notice remains and the page never says everything is saved | Chrome and API |
| Q20 | The read of waiting operations fails, and one record cannot be read: nothing is sent from a partial picture; the unreadable record is reported | Unit and Chrome |
| Q21 | Old page and new page send the same entry at the same moment: one row, same outcome to both | API, two requests released together |
| Q22 | Parent's view: uncounted records of the parent's own children are listed with the "this device only" wording; another family's are not; a sign-in change clears the view; hiding one line leaves every other line, child and family as it was; the hide text for an old entry says what it does not erase | Chrome |
| Q22b | A refused new-form record is hidden while a duplicate send of it is held; the reply is released; reload and send: no record and no notice return | Chrome, one reply held |
| Q14 | Everything that passed before still passes: `npm test`, all browser checks, clean copy, `check:scope`, `check:publish` | Scripts |
| Q15 | Each new protection removed in turn makes its check fail, including the closing rule, the digest match, the check-before-apply rule for replies (answers, "finished" and old entries each), the request version check, and the server's count condition | Removal runs |
| Q23 | Scanner 0.16.1 scores 90 or higher on each required scope | Raw reports kept |

**How the old page is tested.** The site as it is before this repair is preserved in
`tests/fixtures/site-before-queue-repair/`, with the SHA-256 of every file pinned in the test,
including `outbox.js` at `ee723ce3…724f4e`. The test server serves those files, a tab is opened and
signed in, the server is switched to the new files, and a second tab is opened: the first tab is
a real page still running the exact old code. Its timing is controlled with Chrome's debugger, so
the old code runs unmodified. Nothing re-implements the old writer.

## Proposed wording for CONTRACTS section 6

For Codex to place or change, marked proposed until the application passes its audit:

> An attempt id sent again is answered with the stored outcome only when its session, item and
> validated answer are the same as the stored attempt; the comparison does not depend on the order
> of an answer's fields or on `clientAt`. Anything else is refused with `attempt_id_conflict` and
> the stored attempt is unchanged. This check comes before the checks for a completed session and
> for unavailable content. A completion request may name the number of attempts the server held
> for the session when it was sent; the session is then completed only if that is still the
> number, and otherwise the request is refused with `session_changed` and nothing changes. A
> completion request without that number is handled as before. An answer that the server refuses for good, or that a device does not
> admit because its session was already being finished there, is not an attempt: it is kept only
> in the browser that held it and shown to the child and the parent on that device as not
> counted. A parent can hide such a notice on that device; hiding is not part of the learning
> record and does not erase what an older page may still hold in that browser.

## What this will not establish

- How often the overwrite or the overtaking could happen in real use. Both were shown only by
  arranging them.
- Anything about pages still running the old code, beyond not making them worse and the limit
  stated in deliverable 4.
- Anything about games in the real application. Joining a game to this queue is integration,
  after this repair is audited.
- Other browsers than Chrome on this computer. The closing rule rests on the browser running
  database write transactions one at a time across tabs, which the web standard requires; only
  Chrome is tested.

## Human checkpoint

After Codex's audit: the parent stops the server, starts the new version, reloads or closes any
open GEK tabs, and has a child (or the parent, as a child) answer a few lesson questions,
including one with the network switched off and on again, to see that waiting and saved read
correctly, and looks at the parent's learning record. No upgrade of the server's database is
expected, so no backup step is added; if that changes, the plan is revised first.

## Settled with Codex

- The limit for old pages in deliverable 4 is accepted for this repair. The acceptance record
  will carry the warning that an old page may remove an answer the server refused before the new
  code can keep it, and Q18d stays. Asking the parent to reload tabs is a human step, not proof.
- An answer that is not admitted is kept as a not-counted record, never shown as waiting, saved
  or graded.
- Old-list entries stay; step A then step B; the scan scope above; a refused "finished" is not
  kept as an answer.

- The server change is part of step B. Within B the server checks are established first
  (right, wrong, missing and invalid counts; missing first tries; replay after completion;
  writes at the same moment; requests without `seen`; recovery after a lost reply or a closed
  sender), then the device and server together. That is an order of work, not another approval.

There are no open questions for Codex in this revision.
