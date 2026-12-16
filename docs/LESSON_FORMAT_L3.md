# Lesson format part L3: the worksheet on the device

**Started on the parent's direct word, 2026-12-10 ("Ready to realease and start L3").** This is
part L3 of [LESSON_FORMAT.md](LESSON_FORMAT.md) section 6: "the on-device worksheet in the
application: server marking, drafts, stop and resume, honest save failures, written work kept
for the parent". It is built in two slices, each audited by Codex. **L3a passed Codex's
review on 2026-12-10 (`docs/CLAUDE_0101_L3A_REAUDIT.md`). L3b is built (section 4) and awaits
audit.**

Sources: [WORKSHEET_DESIGN.md](WORKSHEET_DESIGN.md); [LESSON_FORMAT_SPEC.md](LESSON_FORMAT_SPEC.md);
the author's on-device previews (`assets/previews/first-slice/worksheet-studio-runtime.js`), read
on 2026-12-10 for how the worksheet behaves; family slice F2 for how a parent gives a lesson to
a child.

## 1. What the parent decided, and what is the builder's choice

Decided by the parent: start L3. Decided earlier and kept: the author (Clapp) owns how the
worksheet behaves on a device (D24); the key never reaches a child's browser; a parent reads the
exact version before a child uses it; printing is L4; games are L5.

Everything in section 2 marked **(choice)** is the builder's and can be changed. Where the
author's preview already shows a behaviour, the application follows the preview and says so.

## 2. The whole of L3

### 2.1 Giving a lesson to a child (L3a)

- A parent gives one **released** lesson version to the children they tick, from the page where
  they read its reading sheet. The request names the identity (SHA-256) the parent was shown;
  a request naming another identity changes nothing.
- It is per child. A parent can **stop** a lesson for one child and **bring it back**, as with
  the earlier lessons. A child's row is never deleted and never changes owner or version.
- A version the operator has **withdrawn** cannot be given, cannot be brought back, and is not
  opened by a child, even one it was given to.
- An invented TEST lesson cannot be given or opened on a server that does not allow test lessons.
- Each change is written to the family's record once, and only if it changed something.
  Sending the same request again changes nothing and records nothing.

### 2.2 What a child receives (L3a)

- The child's home lists the lessons given to that child. Opening one shows **one long page, in
  the author's order** (as the preview does): goal and preparation, the idea, worked examples,
  guided practice, on your own, apply and explain, and the extension if there is one.
- The server builds what it sends from the stored `lesson.json` of that exact version: the
  title, the teaching blocks, and **only the questions the worksheet lists**, each with its
  prompt, hint, figure and the data its control needs. A row of a family is sent with its
  placeholders filled in.
- **Never sent to a child:** anything from `key.json`; any question that only a check or a game
  stage uses; pools, checks, stages, the print list, the theme pin, the standard's code.
  Check questions are an assessment and stay unseen until a check is sat.
- Figures are drawn on the device from the lesson's figure data (number line, ten-frames,
  pairs, base-ten), each with the author's description as its text alternative.
- Hints are always visible, as in the preview.
- **In L3a the child reads and cannot answer.** The page says so in plain words. **(choice)**
  The alternative was to hold all of L3 back until answering works; reading the teaching and the
  worked examples on the device is useful by itself, and the delivery rules above can be audited
  before answers add to them. The parent decides whether to give a lesson before L3b.

### 2.3 Answering (L3b; as built, see section 4)

Following the author's preview unless marked:

- Each question has its own **Check my answer**. The server marks it with the lesson checker's
  own marking rules (`tools/lesson/marking.mjs`), the same code that accepted the key. The
  application must still start when the checker cannot be loaded (LESSON_FORMAT.md check K12),
  so the marking rules are handed to it at start, as the checker's name is; a server without
  them lets a child read and takes no answers.
- Right: "Correct." Wrong: "Not yet", naming the boxes to look at again for a question with
  several boxes. **The right answer and the explanation are never shown to the child**, and the
  child may try as often as they like. Something that is not an answer at all (blank, letters in
  a number box) is not a try; the page says what to fix.
- Written work is kept for the parent and never marked. For a number with an explanation the
  number is marked and the words are kept beside it.
- Every try is kept, append-only, with its number. The parent sees first tries and later tries
  apart. **(choice)** The preview keeps no tries; the application keeps them because the plan
  asks for records.
- **Drafts:** what the child has typed and not yet checked is saved to the server as they go,
  and restored when the worksheet is opened again on any approved computer. **(choice)** The
  preview saves to the one browser.
- **Honest saving:** the page always says whether the latest work is saved. If the server cannot
  be reached, the work stays on the screen, the page says it is not saved, and it offers to try
  again. A check that could not be sent is never shown as checked. Sending the same try twice
  stores it once.
- There is no score, no timer and no finish screen, as in the preview. **(choice)** The
  worksheet counts as done for the parent's record when every question has a try or, for
  written work, some words. It is study: it never counts toward mastery.
- "Clear my answers" clears what is typed on the screen; it never deletes a kept try.
- The parent sees each child's worksheet: every question, the child's tries, and the written
  work beside the key's "the parent looks for" list.
- A lesson stopped for a child, or withdrawn, takes no new tries; what was kept stays for the
  parent.

### 2.4 Not in L3

The lesson's mastery check and review on the device; printing from the application (L4); games
(L5); theme pictures on the page; the map and rewards (D1); certificates. A child's work
offline beyond "the page keeps what is on it and says it is not saved".

## 3. Slice L3a as built

### 3.1 The database (migration `0009_child_lessons.sql`)

`child_library_lesson`: family, child, lesson id, version, the identity given, state
(`approved` or `stopped`), when given, when changed, a change id. The database itself refuses:
a row for a version that is not released with exactly that identity; bringing back a row whose
version is no longer released; any change of owner, lesson, version, identity or first date;
any deletion. No earlier table is changed and no earlier migration file is edited.

### 3.2 The server (`api/src/child-lessons.js`)

| Route | Who | Does |
| --- | --- | --- |
| `GET /api/parent/child-lessons` | parent | Each child's lessons in the new format and their state |
| `POST /api/parent/child-lessons/give` | parent | `{ lessonId, version, sha256, childIds }`: gives that exact released version to those children of this family |
| `POST /api/parent/children/:id/child-lessons/:lesson/:version/stop` | parent | Stops it for that child |
| `POST /api/parent/children/:id/child-lessons/:lesson/:version/bring-back` | parent | Brings it back, if the version is still released |
| `GET /api/student/worksheets` | child | The lessons this child may open now |
| `GET /api/student/worksheets/:lesson/:version` | child | That worksheet, as section 2.2 says |

Family data is reached only through the request's scoped doorway; the table is on the list of
tables that must name their child. The library tables are only read here.
`api/src/worksheet-view.js` builds what a child is sent, from `lesson.json` alone: it is never
handed the key, and the route asks the database for that one file by name. It loads nothing of
the lesson checker (check K12), so the filling of a family's row is written out again there and
a test holds it to the checker's own.

### 3.3 The pages

- Parent: under a released lesson's reading sheet, "Give this lesson to a child": a tick box per
  child, the button "I have read it. Give it to the children I ticked.", and for each child
  that has it, Stop or Bring back.
- Child: "Worksheets" on the child's home, and the worksheet page (`site/js/worksheet.js`),
  with figures drawn by `site/js/worksheet-figures.js`.

### 3.4 Acceptance checks

| Check | Passes when |
| --- | --- |
| W1 | A parent gives a released version to chosen children of their own family; another family's child, an unknown child, a draft, a withdrawn version, a wrong identity and a test lesson where not allowed are each refused and nothing is written |
| W2 | Giving twice, stopping twice and bringing back twice change nothing the second time and record nothing; the family's record has one entry per real change |
| W3 | The database refuses a row for an unreleased version or another identity, a bring-back after withdrawal, a change of owner or version, and a deletion, even when asked directly |
| W4 | A child sees only their own given lessons; a stopped or withdrawn lesson, another child's lesson, a draft and a missing one all answer "not found" |
| W5 | What a child is sent holds every teaching block and worksheet question in order, family rows filled in, and **nothing else**: no key text, no check or game-only question, no pools, checks, stages, print list, theme or standard. Tested by comparing with the lesson's files and by searching the reply for every explanation, guide line, sample and check prompt of the key |
| W6 | Operator and parent cannot use the child routes; a child cannot use the parent routes; no route exposes `key.json` to a child |
| W7 | In real Chrome: a parent reads a released lesson, gives it to one of two children, that child opens it and sees every section, figure and hint and is told answering is not ready; the other child does not see it; after Stop the first child no longer sees it; nothing is wider than a phone screen |
| W8 | An installation at migration 0008 with families and lessons upgrades with a checked backup; nothing a family had changes |
| W9 | Removing any one safeguard makes a named test fail (`npm run test:worksheet-removals`: 20 removals). The pages' part is W7 |
| W10 | Every existing suite still passes; the scanner gives 90 or better on each scope of the new code; Codex audits |

### 3.5 After Codex's review of 2026-12-10 (`docs/CLAUDE_0100_L3A_REVIEW.md`)

| Finding | What changed |
| --- | --- |
| L3a-R1 an earlier worksheet's late reply replaced the one opened after it | Each tap on "Open the worksheet" supersedes what was asked before, as opening a lesson does on the parent's and operator's pages. W7 now gives one child two worksheets and holds the replies in both orders; with the repair taken out, by hand, that step fails |
| L3a-C1 the operator's release card said nothing could be given to a child | It now says a release reaches no child by itself, each parent chooses, and a child can read but not answer yet. W7 reads it |
| L3a-V1 number-line labels were about 5 pixels on a phone | A number line keeps a readable width and slides sideways inside its own box, which the keyboard can reach; the page itself still never scrolls sideways. W7 measures the drawn label size at 390 and 320 pixels (at least 11); with the repair taken out, by hand, it measures 7.1 and fails |

For L3b, from the same review: order concurrent drafts, say what "Clear my answers" does to the
saved draft, keep retries idempotent, keep earlier work when a lesson is stopped, show that a
server without the marking rules still lets a child read and says so, and keep the Back and
change-of-child checks for the worksheet page. These will be written as checks before L3b is built.

### 3.6 Limits of L3a

- A child cannot answer; nothing a child does is recorded.
- The figures on the device are the builder's drawing of the lesson's figure data. The print
  verifier holds the author's print drawings to the same data; nothing compares the two
  drawings with each other. A person looks.
- Tests use invented TEST lessons. The author's real lessons were not used.
- A child's home asks the server for the worksheets each time it is drawn. With the server out
  of reach the child's home shows what it did before this slice; worksheets are not listed.
- The parent's page shows a child's lesson only under that lesson's reading sheet; there is no
  one list of every child's new-format lessons on the parent's home yet.
- `site/js/lesson-home.js` gained the worksheet cards. It is page code for every lesson, not an
  early lesson pack or generator, so D28 does not cover it; nothing under `api/src/packs.js`,
  `api/src/generators.js` or `content/packs/` was touched.
- A hosted deployment is not part of this step.

## 4. Slice L3b as built: answering

Built on the parent's word of 2026-12-10 after L3a was accepted. Section 2.3 is the intent; this
section is what exists.

### 4.1 The database (migration `0010_worksheet_work.sql`)

- `worksheet_try`: one row for each press of "Check my answer" (or "Save my answer for my
  grown-up"): the child, the lesson version and its identity, the question, the try's number,
  the answer as the server accepted it, the result (`right`, `wrong`, or `kept` for written
  work), and for a question with several boxes the boxes that were wrong. Append-only. The
  database refuses a row unless that child has that lesson now (given, not stopped, still
  released, the same identity).
- `worksheet_draft`: one row for each question a child has typed into: the typed values and a
  revision. A revision can only go up. A draft is cleared (no value), never deleted.

### 4.2 The save protocol

| Request | Body | What happens |
| --- | --- | --- |
| `GET …/worksheets/:lesson/:version/work` | | Every draft with its revision, and the latest try of each question. Nothing of the key |
| `POST …/drafts` | `{ questionId, value, base }` | Saved only on top of revision `base` (0: no draft yet). The reply is the new revision. The same save again gets the same reply. Anything else: `draft_changed` with the revision now held, and nothing written |
| `POST …/clear` | `{}` | Every draft of this worksheet is emptied and moves on one revision, and every question that had no draft gets an empty one at revision 1. No try is touched |
| `POST …/tries` | `{ tryId, questionId, answer, clientAt }` | Marked and kept. The reply: `{ result, tryNumber, wrongFields? }`, never the answer or the explanation |

- **Order.** One page sends one draft save at a time, so its own saves arrive in order. Two
  screens are ordered by the revision: a save typed on an older revision is refused and writes
  nothing.
- **A refused save (the builder's choice of what the child sees).** A refusal does not say whose
  typing is newer, so the page does not send that typing again by itself. What was typed stays
  on that screen; the bar says "Not saved yet: an answer was changed on another screen. Look for
  the message under that question."; and under the question the child is asked "This answer was
  changed on another screen, so what is here is not saved. Which one do you want to keep?" with
  "Keep what is on this screen" (saved on top of what the server holds now, as the child's own
  choice) and "Use the other one" (the boxes show what the server holds). Until the child
  chooses, nothing more is sent for that question, and Back warns that work is not saved.
- **A choice answered late.** "Use the other one" asks the server what it holds. If the child
  types in that question, clears the worksheet, or chooses again before the reply comes, the
  reply is not used: what the child did last stands. After typing the question still asks;
  after a clearing it has been answered (audit finding L3b-R5).
- **What kind of failure.** The child is told only "Not saved yet". The page also notes, unseen
  on the save bar (`data-why`), whether there was no reply, which status the server gave, or
  that the page itself failed, with nothing the child typed. It is there for whoever looks
  into a failure (audit finding L3b-T2).
- **A lost reply.** A save that got no reply is sent again first, exactly as it was (the server
  answers the same save the same way), and newer typing goes on top of it. So this page's own
  lost reply is not taken for a change on another screen.
- **Clear my answers** takes two presses. The boxes are emptied on the screen only after the
  server has emptied the drafts, and every time it is used. Every question of the worksheet then
  has a draft row, so a save that was on its way from before the clearing is refused whether or
  not that question had been saved before. A cleared question shows empty boxes when the
  worksheet is opened again, not its last checked answer. Tries already kept stay in the
  parent's record.
- **A verdict is for the answer that was sent.** If the boxes were changed or cleared while the
  check was on its way, the reply is not shown under them; the try is kept as it was sent.
- **Retries.** `tryId` is made once for one press with one answer. Sent again, it is the same
  try and gets the same reply, even if the lesson has since been stopped. The same id with
  another question or answer is refused.
- **Not an answer.** A blank, letters in a number box, a missing box: the page says what to fix
  and sends nothing. If such a thing reaches the server it is refused and is not a try.
- **Marking.** `tools/dev-server.mjs` loads `tools/lesson/marking.mjs` at start and hands its
  rules to the application. `api/src` imports nothing of the checker. If the rules cannot be
  loaded the server says so at start, the worksheet says `canAnswer: false`, the child's page is
  the reading page with "Answers cannot be checked on this screen right now", and a try is
  refused (`answering_unavailable`).
- **Stopped or withdrawn.** The child can no longer open the worksheet; drafts, clearing and new
  tries are refused. Everything kept stays, and the parent still reads it.
- **Limit.** 200 tries are kept for one question; then the child is told to ask their grown-up.

### 4.3 The pages

- Child (`site/js/worksheet.js` with `worksheet-answers.js`, `worksheet-controls.js`,
  `worksheet-save.js`): labelled boxes, choices as buttons that stay pressed, a larger box for
  words; one button per question; what the child is told follows the author's preview. A bar at
  the top always says "Your work is saved.", "Saving…" or "Not saved yet: the server cannot be
  reached. Your work is still on this screen." with "Try saving again". A check that could not
  be sent says it has not been checked. Back sends what is waiting first. If that fails, Back
  does not leave, however often it is pressed (`worksheet-leave.js`): beside the Back button that was
  pressed stands what is not saved, "Try saving again" (or, after a change on another screen, "Show
  me that question") and a separate "Leave without saving". Changing any answer closes that message.
- Parent (`site/js/child-work.js`): "See their work" beside each child under a lesson: every
  question with the key's answer and why, what to look for in written work, and every try in
  order with its time. Only checked or handed-in answers are there; a draft is not.

### 4.4 Acceptance checks

| Check | Passes when |
| --- | --- |
| A1 | Every item type is marked by the server, right and wrong, by the checker's own rules; several boxes name only the wrong boxes; written work is kept and not marked; no reply to a child holds any text of the key |
| A2 | Something that is not an answer is refused and is not a try; a question only a check or a game uses, or none, cannot be answered |
| A3 | Tries are numbered in order, two together get different numbers, the same press again is the same try, the same id with other contents is refused, a try cannot be changed or deleted, and the limit holds |
| A4 | A draft is saved only on top of the revision named; the same save again is the same save; an older save is refused and writes nothing; size and shape are bounded; the database refuses a revision going back and a deletion |
| A5 | Clearing empties every draft and moves it on, and gives every other question an empty draft; a save from before cannot put an answer back, also for a question nothing had been saved for; no try is touched; typing afterwards is saved; clearing again keeps one draft per question |
| A6 | A sibling sees and changes none of it; after Stop and after withdrawal nothing new is taken, a retry of an earlier press still gets its reply, the database refuses a try for a stopped lesson, and the parent still reads the work |
| A7 | Without the marking rules the worksheet is read, says answers cannot be taken, and no try is stored; a test lesson where they are not allowed takes nothing |
| A8 | The parent reads every worksheet question with the key and every try in order; another family's parent, another family's child, and any child are refused; the tables must name their family or child |
| A9 | In real Chrome (`tests/browser/worksheet.e2e.mjs`): a child answers every kind of control and is told right or not yet and which boxes; nothing of the key is in the page or in anything sent to it; work is there after a reload; with the server out of reach the page says not saved, checks nothing, warns on Back, and saves when it is back; Clear takes two presses and a cleared answer does not come back; the parent reads the tries and the written work |
| A10 | The page's answer logic (`tests/unit/worksheet-answers.test.mjs`): an empty draft is never sent; every answer the page makes is one the marking rules take; a damaged draft cannot break the boxes; nothing the child is told holds an answer |
| A11 | In real Chrome on a server started without the marking rules: the child reads the whole worksheet, is told answers cannot be checked, and has nothing to type into (`tests/browser/worksheet-read-only.e2e.mjs`) |
| A12 | The upgrade from before 0009 applies 0009 and 0010 with a checked backup, changes no earlier row, and a failed upgrade changes nothing |
| A13 | Removing any one safeguard makes a named test fail (`npm run test:worksheet-removals`: 56 removals, 4 controls; sixteen of them are run in real Chrome against A15 and A16) |
| A15 | In real Chrome with one child on two screens (`tests/browser/worksheet-two-screens.e2e.mjs`): a save on its way when the other screen typed or cleared replaces nothing and puts nothing back, also for a question never saved; the child is told, the typing stays on that screen, and either answer can be kept; a lost reply of the page's own is not taken for another screen; Clear empties the boxes every time and keeps the tries; a verdict arriving after the answer was changed or cleared is not shown, one arriving for an answer changed and changed back is; an answer sent again after a lost reply is one try; "Use the other one" whose reply comes after the child typed again, cleared, or chose to keep this screen's answer changes nothing (L3b-R5). When a step fails the check prints both screens' last requests with status, failure and whether the reply was readable, the kind of failure the page noted, and the end of the server's output (L3b-T2) |
| A16 | In real Chrome (`tests/browser/worksheet-leave.e2e.mjs`): with answers that could not be saved neither Back button leaves, however often it is pressed; the message and its buttons stand beside the one that was pressed, take the focus, and can be seen and pressed at 320 to 1100 pixels wide, also with doubled text; there a row of four squares to count stays one row and the save bar covers no control; a new edit closes them and the next Back asks again; trying again keeps the work; a try that fails after its message was closed by a new edit leaves a working button for the next Back (WL-R1); leaving without saving loses only what was not saved; after a change on another screen the message leads to that question (SITE-MATH-2, SITE-MATH-3) |
| A14 | Every existing suite still passes; the scanner gives 90 or better on each scope of the new code; Codex audits |

### 4.5 Limits of L3b

- Work typed while the server is out of reach lives only on the open page. Closing the page
  then loses it; the page says it is not saved, and warns on Back, but cannot stop a closed tab.
- Two screens of one child: after "Keep what is on this screen" the other screen still shows
  its own answer as saved until it is typed in or opened again; its next typing is then refused
  and the child is asked there. A screen does not watch for changes made on another.
- The wording and the two buttons for a refused save are the builder's choice; the author's
  preview has one screen and no such case. Clapp may change them.
- The marking of `value-and-written` needs some words before the number is checked; the
  author's preview checks the number first. The page asks for the words.
- "Done" is not recorded. The parent's page counts questions tried.
- What the child is told is fixed wording after the author's preview defaults; a lesson cannot
  yet supply its own (the preview's `deviceFeedback`), because `lesson.json` has no place for it.
- The Back and change-of-child cases for the worksheet page rely on the shared request helper
  (a reply for a screen or child that has changed is dropped); they have no worksheet-specific
  browser step.
- The lesson's mastery check and review are still not on the device.

### 4.6 After Codex's review of 2026-12-11 (`docs/CLAUDE_0102_L3B_REVIEW.md`)

| Finding | Repair |
| --- | --- |
| L3b-R1: a refused save was sent again by itself, so an older tab replaced newer typing and brought cleared work back | The page no longer sends a refused save again. The child is told and chooses (section 4.2) |
| L3b-R2: Clear left no mark on a question with no draft, so its first save from before the clearing landed | Clear gives every question of the worksheet a draft row |
| L3b-R3: a second Clear emptied the server and left the boxes filled | The reset of each question is kept and used every time, and always acts on the boxes now shown |
| L3b-R4: a late "Correct." was shown under an answer changed meanwhile | A verdict is shown only if the boxes still hold the answer that was sent |
| L3b-T1: check K12 waited for words an earlier start-up notice also has | It waits for its own notice; `tests/clean-checkout.mjs` prints the failed run's output |
