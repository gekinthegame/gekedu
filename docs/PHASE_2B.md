# Phase 2b — The playful layer on the same lesson: deliverables and checks

First written 2026-11-23, before any Phase 2b code (PLAN.md §2 rule 1). Revised the same day after
Codex's plan audit ([docs/PHASE_2B_PLAN_REVIEW.md](PHASE_2B_PLAN_REVIEW.md), findings P2B-P1 to
P2B-P7) and its re-review ([docs/PHASE_2B_SLICE_0_PLAN_REVIEW.md](PHASE_2B_SLICE_0_PLAN_REVIEW.md), which
accepted slice 0 and added P2B-P8). **Status: slice 0 is built, was tried by the parent, and was
accepted by Codex on 2026-11-23 as a local result (see "Results"). Slices 1 to 5 are not started;
they follow the family slices F1 and F2.** Results are
recorded only from evidence that was actually produced.

The lesson is still `math/MA.2.NSO.1.1` (read and write numbers to 1,000). Phase 2b makes it fun,
opens the mastery check, and adds the worksheet, without changing what a mastery pass means.

## Decided by the parent (all on 2026-11-23, said to the builder directly)

| Decision | Answer |
| --- | --- |
| Theme for the first lesson | `superheroes` version 1 ("Skybridge Helpers", guide character Nova) |
| Narration | Text-to-speech, using the voice built into this Mac, built so the voice can easily be changed to anything else |
| Rewards | Celebrations only (momentary); nothing collected or kept in this phase |
| Printable worksheets | Yes, as part of the lessons |
| First fast game | A catching game: catch the falling card that matches the question |
| Game timers | On by default; the parent can turn them off |
| Mastery check | Can be tried and completed at any time. A student who passes it right away does not have to do the lesson |
| Mastery still needs two days | Yes. Passes on two different school days, even when the lesson is skipped |
| Tries at the check | Two a day |

Choosing the theme is not approving the kit. The parent approves the exact kit version in the
studio (slice 1), seeing every picture and line of wording. I will not approve it on the parent's
behalf.

## How the phase is divided

Six slices, 0 to 5. Each ends with its checks run, a demonstration for the parent, and a handoff to
Codex. The Phase 2b exit gate is claimed only after all six.

| Slice | What the parent can see at the end | Lesson version |
| --- | --- | --- |
| 0. Open mastery check | On the existing plain lesson, the check can be started at any point; a pass makes the lesson optional; two tries a day. | v1 (unchanged) |
| 1. Kits in the studio | The parent reviews the superheroes kit (every picture and line) and approves that exact version. No change for the student yet. | none |
| 2. Themed lesson with its worksheet | The lesson in the Skybridge Helpers theme, a build-the-number activity, celebrations, and the worksheet step with a printable sheet and answer key. This is the first version released to the student. | v2 |
| 3. Sound | Recorded narration and sound cues in order, mute and reduced-motion settings, the mastery check kept neutral in sound. | v3 |
| 4. Catching game | Practice played as the catching game, with a calm mode, and the plain screens as fallback. | v4 |
| 5. Complete superheroes game (added 2026-11-23, outline below) | The three-stage story game with its finale and its own art pack. | to be set |

**Why the worksheet moved (P2B-P3).** The parent's rule is that a lesson released to the student
has a worksheet. The first released version is v2, so the worksheet is built with it. No version
without a worksheet is released, and no exemption is added to make an early slice pass.

---

## Slice 0 — Open mastery check

This changes rules Codex audited in Phase 2a (steps in order; practice after a failed check), so it
is built and audited by itself, on the plain lesson, before anything else.

### Rules

**What the student is offered** for a lesson that is not mastered:

- *The lesson's next step* (Learn, then guided practice, then practice, in that order the first
  time through). A finished step can be done again.
- *"Try the check"*, whatever steps have or have not been done, when the rules below allow it.

**The check, exactly:**

| Situation | What happens |
| --- | --- |
| An unfinished check exists for this standard | "Try the check" returns to it: the same questions, the same answers so far. It is never replaced by a fresh one. This does not use a try. |
| No unfinished check, fewer than two checks started today, no pass counted today | A new check can be started. Starting it uses one of today's two tries. |
| Two checks already started today | The check opens again the next school day. The lesson stays available. |
| A pass was counted today | The next check opens the next school day (only one pass counts per day, as now). |
| The standard is mastered | No check. Reviews follow their schedule, unchanged. |

- **What uses a try:** the server creating a new check. Not resuming, not reloading, not a repeated
  or duplicate request for the same check.
- **Which day:** the school-time-zone date on the server's clock when the check is created. A pass
  still counts for the date the completed check reaches the server (unchanged from Phase 2a), so a
  check begun before midnight and finished after counts for the new day.
- **Across versions and computers:** the limit is per standard, counted on the server, whatever
  pack version or computer started the check. It is enforced inside the write that creates the
  check, not by the browser.
- **A check that is not passed costs nothing.** It never removes an earlier pass day, never makes
  optional steps required again, and loses no work.
- **A pass makes the lesson optional.** Once one pass is counted, Learn, guided practice, practice,
  and (from slice 2) the worksheet are no longer required. They stay available then and after
  mastery, and doing them changes neither mastery nor the review schedule.

**One piece of work open at a time, with unfinished work set aside:**

- A session is `in-progress` (the open one), `set-aside`, or `completed`. At most one session per
  lesson is open (the existing rule and index). In addition there is at most one unfinished session
  per step of a lesson, so "set aside" can never pile up fresh copies.
- **Switching** (starting or returning to one piece of work while another is open) is one request
  and one atomic write: the open session becomes set aside and the destination becomes open, or
  neither happens. The request names the session it expects to be open, so two switches at once
  cannot both win; the loser is told the current state and nothing is changed. Repeating a switch
  after a lost reply returns the same result. Switching needs the server, like starting a step.
- **Answers are never refused because a session was set aside.** An answer for a set-aside session
  is stored exactly as for an open one (same idempotency, same try numbering), and a set-aside
  session whose every question is answered can be completed. So an answer arriving late from
  another tab, another computer, or the offline queue is kept, not discarded. The reply says the
  session is set aside, and that screen then tells the student and returns to the lesson list.
  This is the answer to P2B-P1's lost-answer risk: there is no new refusal for the browser's queue
  to throw away. The only refusals remain the Phase 2a ones (the session is already completed, or
  too many tries).
- **Before switching, the browser sends what is waiting.** If answers are still queued and cannot
  be sent, the switch is not attempted and the student is told why.
- **Returning to set-aside work** reopens the same session: same id, questions, answers, and pinned
  version, including after its pack has been retired (started work may always be finished).
- **Nothing is invented.** A set-aside step has no completion and no "finished" log entry. A step
  never started has no record at all; the parent's view shows it as not done. Passing a check
  creates no "skipped" or "done" records for lesson steps.

**Database change (as built).** A new migration (`0003`) adds a "set aside" flag and the start day
to each session, the one-unfinished-per-step rule, and a record of every switch. Migration `0002`
is not edited. The plan expected to rebuild the session table; that turned out to be unnecessary
and riskier than adding columns, so nothing is rebuilt or copied. A set-aside session keeps the
stored status `in-progress`, which is why every existing rule about unfinished work (answers
accepted, completion allowed, a completed result final) applies to it without a second code path.
The API reports the three states as `open`, `set-aside`, and `completed`. Sessions completed before
the migration have no start day and cannot be given one (a completed session is final); when tries
are counted, their completion day stands in. Checked directly (O15).

### Deliverables

| # | Deliverable |
| --- | --- |
| D0.1 | The offer rules above, decided by the server and returned to the student's lesson list (the lesson's next step and the state of the check, separately). |
| D0.2 | The two-a-day limit and the unfinished-check rule, enforced in the write that creates a check. |
| D0.3 | Sessions that can be set aside and returned to, with the atomic, idempotent switch. |
| D0.4 | Answers and completion accepted for a set-aside session; the reply reports the session's state. |
| D0.5 | The browser: "Try the check" beside the lesson step; sends waiting answers before a switch; handles "this was set aside elsewhere". |
| D0.6 | The parent's record: each check tried and its day; a check taken without the lesson; steps shown as done, set aside (with their answers), or not done. |
| D0.7 | Migration `0003`, preserving existing data. |
| D0.8 | `docs/PHASE_2A.md` marks the two superseded decisions; its evidence stays as the record of what was true then. |

### Checks

| ID | Check | Kind |
| --- | --- | --- |
| O1 | A student who has done nothing can start the check; so can one partway through the lesson | HTTP + Browser |
| O2 | A first-day pass without the lesson counts as one mastery day; lesson steps are then optional and still startable; the next check is offered the next school day | HTTP |
| O3 | Passes on two different days with no lesson steps give mastery and start the review schedule; two passes on one day do not | HTTP |
| O4 | Two tries a day: a third new check the same day is refused; it opens the next school day; the count is per standard across pack versions and across two computers; many simultaneous start requests create at most the allowed number | HTTP |
| O5 | An unfinished check is resumed with identical questions and answers, never replaced, and resuming (including after reload, on another computer, or the next day) uses no try | HTTP + Browser |
| O6 | A check created just before midnight and completed after counts its try for the first day and its pass for the second | HTTP |
| O7 | A later check that is not passed removes no pass day and leaves optional steps optional | HTTP |
| O8 | After mastery, lesson steps can still be done; doing them changes neither mastery nor the review schedule | HTTP |
| O9 | Switch is all-or-nothing: with a failure forced at each statement of the switch, the previously open session is still open and usable, and no destination exists; retry succeeds once | HTTP |
| O10 | Two switches at once (paused mid-write): exactly one wins; the other changes nothing and reports the current state. A repeated switch after a lost reply returns the same sessions | Unit (controlled overlap) |
| O11 | An answer racing a switch, and an answer arriving after the switch from a second tab, a second computer, and the offline queue, is stored exactly once and never refused; the browser's queue discards nothing; "saved" is not claimed early | Unit (controlled overlap) + Browser |
| O12 | Completion racing a switch: one consistent outcome, one result, one log entry. A set-aside session with every question answered completes once | Unit (controlled overlap) |
| O13 | Returning to set-aside work gives the same session id, seed, questions, answers, and pinned version; also after the pack is retired | HTTP |
| O14 | A set-aside step has no completion and no finished log entry; a step never started has no session record; passing a check creates no lesson-step records. The parent's view shows done, set aside, and not done correctly, including after set-aside work is later resumed and completed | HTTP + Browser |
| O15 | Migration `0003` applied to a database holding Phase 2a sessions and attempts: every row and column value preserved, completed sessions still immutable, attempts still append-only, foreign keys intact, start days filled in | Unit |
| O16 | Every Phase 2a protection holds for a check started this way: forged `correct: true`, unknown or repeated questions, a short check, an unapproved version earn nothing; no answers or hints in the payload; replies do not reveal correctness | HTTP |
| O17 | A1 again for completion from both open and set-aside states: a failure at each statement leaves nothing; retry gives one result; overlapping completions give one | HTTP + Unit |
| O18 | All remaining Phase 2a checks (C1–C17) and the Phase 1 checks still pass, with the two changed rules updated in the tests and the change recorded | Script |
| O19 | Removing each new safeguard in a scratch copy makes a test fail | Script |

---

## Slice 1 — Kits in the studio

**Added by family slice F2 (Codex's ruling of 2026-11-25).** F2 built the lesson library for lesson
packs only, and a pack that pins a theme still cannot be released (`themes_not_available`). Before
any themed pack is released, this slice must put theme kits into the same library with the same
rules: the operator releases an exact kit version by its manifest hash and may withdraw it; each
parent approves it per child with a full preview; a withdrawal stops new work on that exact kit
everywhere and lets started work finish. Where the deliverables below say "the studio ... approves
or retires", read that as those two steps. F2's acceptance approves no theme and no game.

### Deliverables

| # | Deliverable |
| --- | --- |
| D1.1 | **One immutable store for files, addressed by hash.** Every picture, vector, and sound the lessons use is stored once under its SHA-256, in the private data area. The bytes are checked against the hash when stored and again each time they are served. |
| D1.2 | **Kit import.** At start-up the server reads the kit folders in `assets/themes/` and the shared vectors in `assets/shared/v1/`, as drafts. All 19 kits are listed for the parent to look at; listing a kit approves nothing. A kit is refused if a file is missing, altered, unlisted, of a type other than WebP, PNG, SVG, or (from slice 3) the chosen audio type, reached through a link, or named with a path outside its own folder. |
| D1.3 | **Vector safety.** An SVG is accepted only if it uses an allowed list of drawing elements and attributes: no scripts, no event handlers, no embedded pages, no references to anything outside itself. The lesson builds the picture from that allowed list, never by pasting the file's text into the page. |
| D1.4 | **Kit review and approval.** The studio shows every picture with its description and every line of wording, and approves or retires an exact kit version by its manifest hash. An approved version cannot be changed. A kit that needs an accuracy review cannot be approved for use until that review is recorded. |
| D1.5 | **Who may fetch a file** (below), enforced by the server on every request. |

**Who may fetch a file.** Knowing a hash is an address, not permission.

| Who | May fetch |
| --- | --- |
| Signed-in parent | Any stored file that belongs to an imported kit, the shared vectors, or a pack, whether draft, approved, or retired (for review and for history) |
| Signed-in student | A file in the dependency set of a pack version that is approved and usable now, or of the pack version pinned by one of the student's unfinished sessions (open or set aside), even if that version or its kit has since been retired |
| Recovery session | Nothing |
| Anonymous | Nothing |
| Anyone, for an unknown hash or a file outside those sets | The same "not found" answer as for no permission, so the reply does not reveal whether a file exists |

Retiring blocks new work but deletes nothing: files stay for sessions already started and for the
parent's history.

**How the browser loads files.** The page fetches each file from the API with the signed-in
session, checks its hash in the browser, and shows it from memory. The site's security policy is
widened by exactly one thing: pictures and sound may come from data the page itself has checked
(`blob:`). The API's address is not added as a picture source, and nothing is copied into `site/`.

### Checks

| ID | Check | Kind |
| --- | --- | --- |
| T1 | Import refuses a kit with a missing, altered, or unlisted file, a disallowed type, a linked file, a path outside its folder, "latest", or a web address in place of a version | Unit |
| T2 | An SVG containing a script, an event handler, an embedded page, or an outside reference is refused | Unit |
| T3 | Kit list, review, approve, and retire: anonymous, student, recovery session, and wrong or missing Origin are refused | HTTP |
| T4 | File fetch follows the table above for parent, student, recovery, and anonymous; an unknown hash and a real but unpermitted hash give the same answer | HTTP |
| T5 | Bytes are checked when served: a stored file altered on disk is not served | HTTP |
| T6 | An approved kit version cannot be overwritten or re-imported with different bytes | Unit + HTTP |
| T7 | In real Chrome, a picture and a shared vector load through the signed-in session under the site's security policy with no violation, and are refused when signed out | Browser |
| T8 | Nothing from `assets/` or the file store is eligible for publishing | Script |
| T9 | The kit's pictures and wording are acceptable | Parent |

---

## Slice 2 — Themed lesson with its worksheet

### Deliverables

| # | Deliverable |
| --- | --- |
| D2.1 | **Pack version 2** pins the theme (`superheroes`, version 1, manifest hash), the shared vectors (manifest hash), and nothing by "latest". Story wording comes from the kit by slot name. Version 1 stays as the plain test lesson with its attempts attributed to it. |
| D2.2 | **The dependency set.** When a pack version is approved, the server records every file hash it depends on: the kit's files, the shared vectors it uses, and (later) its own audio. A session fixes this set when it starts. |
| D2.3 | **Approval rules.** A pack is refused if its kit version is not approved, a pinned hash does not match, a dependency is not in the store, the theme is not on the subject's list (`content/theme-lists.json`), or it has no worksheet. |
| D2.4 | **Ready before it starts, and it stays ready.** When a step starts, the browser downloads every file that step needs, checks each hash, and keeps them in its storage; the step begins only when they are all present. Reloading with the server unreachable resumes from the kept files, checked again. A kept file that no longer matches is thrown away. |
| D2.5 | **Missing or altered files pause, never substitute.** If a needed picture cannot be had, the lesson pauses with a plain message and keeps every answer. It never shows another theme or no theme. If the browser cannot keep files, the lesson still runs from memory and says that reloading without the server may pause it. |
| D2.6 | **Retirement.** Retiring a kit version blocks new sessions on every pack that pins it; open and set-aside sessions resume. Before confirming, the parent sees the lessons and due reviews it will block. Blocked reviews show as waiting on content, not missed. |
| D2.7 | **Themed screens.** Backdrop, Nova in three poses, the kit's colors, mission framing, and celebrations on Learn, guided practice, and practice; one task per screen; text contrast kept. |
| D2.8 | **A manipulative.** In Learn and guided practice the child builds a number from hundreds, tens, and ones with mouse, touch, or keyboard. |
| D2.9 | **The worksheet is written in the pack**, so it is reviewed and approved with the lesson and pinned to that version. |
| D2.10 | **Printable sheet and answer key.** The student's sheet, themed but printable in black and white, has no answers. The answer key is a separate page for the signed-in parent only. Both state the lesson and version. |
| D2.11 | **The worksheet step.** After practice the lesson shows "Worksheet" as its own step. The parent prints the sheet and marks it done with the date; the activity log records it. It never holds back the mastery check, is optional once a check is passed, and earns no score or mastery. |
| D2.13 | **Safe narration in the check before the first release (P2B-P8).** Pack v2 uses new generator versions whose instruction narration never says the number being converted and never contains an answer; generator v1 and pack v1 are not edited. If a question has no narration, nothing is read aloud: the app never falls back to reading the question text in a check. This applies to automatic narration and to "Hear it". Slice 3 adds recorded audio on top of this rule. |
| D2.12 | **Mastery check, themed but protected on screen.** The kit's acknowledgement line appears only once the server has confirmed the answer. While an answer is waiting, the app's own "not saved yet" wording is used and a kit cannot change it. No story clue or right/wrong animation before the check is submitted. |

### Checks

| ID | Check | Kind |
| --- | --- | --- |
| L1 | A pack cannot be approved with an unapproved kit, a wrong kit or shared-vector hash, a dependency missing from the store, a theme not on the subject's list, a kit awaiting accuracy review, or no worksheet | HTTP |
| L2 | A2, theme part: a session started on pack v2 with kit v1 keeps both after a kit v2 exists; adopting kit v2 needs a new pack version and approval; nothing approved can be overwritten | HTTP |
| L3 | Retiring kit v1 lists what it will block, blocks new sessions, lets open and set-aside sessions finish with their files still served, shows blocked reviews as waiting on content, and leaves mastery unchanged | HTTP |
| L4 | Attempts made on pack v1 remain attributed to v1 after v2 is approved | HTTP |
| L5 | Start a themed step, make the API unreachable **before** a later pose or picture has been shown, reload: the step resumes with the same files, the same questions, and every answer | Browser |
| L6 | A kept file altered in the browser's storage is rejected and the lesson pauses with the plain message, answers intact; with browser storage failing, the lesson runs and gives the stated warning | Browser |
| L7 | A pinned file removed from the server pauses a new step with the plain message; no other version and no unthemed fallback appears | HTTP + Browser |
| L8 | The themed lesson completes in Chrome by keyboard alone, one task per screen; text meets contrast on the themed background | Browser |
| L9 | The manipulative builds the right number by mouse and by keyboard; the answer is graded by the server | Browser |
| L10 | The student sheet contains no answers; the answer key is refused to anonymous and student sessions; both come from the approved version and state it; editing the draft after approval changes neither | HTTP + Browser |
| L11 | Only the signed-in parent can mark a worksheet done; that writes one dated log entry and changes no score or mastery; repeating it writes nothing more | HTTP |
| L12 | **The first release path, end to end:** the parent approves kit v1, reviews and approves pack v2 including its worksheet, and the student plays it. The worksheet step appears after practice, never holds back the check, and is optional once a check is passed | Browser |
| L13 | The kit's acknowledgement appears only after the server confirms; with the server unreachable the app's "not saved yet" wording appears regardless of the kit; no right/wrong signal before the check is submitted | Browser |
| L14 | Slice 0's checks pass on the themed pack | Script |
| L16 | For every assessment generator in pack v2, across many seeds, the narration contains neither the number shown in another form nor the answer; in Chrome, both automatic narration and "Hear it" in a check speak only that narration; a check question with no narration speaks nothing | Unit + Browser |
| L15 | The lesson feels playful and uncluttered; the sheet prints cleanly on one or two pages in black and white | Parent |

---

## Slice 3 — Sound

### How narration is made and pinned

- **Nothing is generated while a child is using the lesson.** A tool the parent runs makes the
  audio beforehand. The files are added to the pack's dependency set by hash, so the parent hears
  them in the preview and approves them with the lesson.
- **The voice is swappable.** One settings file names the voice source, the voice, and the speed.
  The first source is this Mac's built-in voice: no account, nothing sent anywhere. Another source
  is one small module. The settings used are recorded in the pack. A new voice means new files, new
  hashes, a new pack version, and a new approval.
- **Questions with changing numbers (P2B-P6).** The practice and check questions are generated with
  different numbers each time, so their narration cannot be recorded line by line. Instead the pack
  carries a **fixed, approved set of short recordings**: the carrier phrases ("What number is",
  "plus", "Which one shows", "in expanded form") and the number parts needed to say any number from
  0 to 1,000 (the hundreds, the tens, and one to ninety-nine). A question's narration is an ordered
  list of those recordings. Each recording is tied to its exact wording and file hash in the pack.
  A question whose narration cannot be built entirely from the approved set is a validation error;
  there is no fallback to live speech.
- **Narration must not do the child's work.** Instruction narration never contains the answer, and
  never says a number in a different form from the one on screen when converting between forms is
  what the question asks. The Phase 2a generators are reviewed against this rule and re-issued as
  new generator versions where needed. *(Found while planning: one Phase 2a question, "Which one
  shows 608 in expanded form?", is read aloud by the browser's voice as "six hundred eight", which
  gives away the hundreds. That plain lesson is a test lesson, but the check in it is affected.
  Codex confirmed it from the payload and raised it as P2B-P8: the fix and its checks are in
  slice 2 (D2.13, L16), before the first version is released to the student.)*
- **Reading passages are never narrated** during reading assessment; validation refuses it.

### Deliverables

| # | Deliverable |
| --- | --- |
| D3.1 | The narration tool and settings file, with the Mac voice as the first source. |
| D3.2 | The approved recording set and the per-question recording lists, pinned in pack v3. |
| D3.3 | **One sequencer.** Narration, sound cues, and any listening stimulus play in a declared order; nothing overlaps or cancels another sound; replay works; nothing from a previous screen starts after moving on. |
| D3.4 | **Controls.** Optional sound (narration and effects) muted separately from essential listening audio; a reduced-motion setting; text always on screen. |
| D3.5 | **Listening fixture**, used only by tests: an item whose audio is the thing assessed, with play, replay, and "I can't hear it"; if muted, missing, or failing, the item pauses without using an attempt or giving credit. Real Spanish listening is Phase 7. |
| D3.6 | **Mastery check protected in sound:** no hint, clue, or right/wrong sound before submission; celebration after submission changes no score. |

### Checks

| ID | Check | Kind |
| --- | --- | --- |
| S1 | A9, general part: instruction → cue → stimulus in order; with one sound made slow to load, the next waits; nothing overlaps | Browser |
| S2 | Replay plays the instruction once more, in order; moving on during playback stops it and nothing from the old screen starts afterwards | Browser |
| S3 | Muting optional sound silences narration and effects and leaves the listening stimulus playable through its own control | Browser |
| S4 | Listening fixture: muted, missing, or failing essential audio pauses the item; no attempt used, no credit, earlier attempts intact; replay lets it resume; "I can't hear it" does the same | Browser + HTTP |
| S5 | Across many seeds and the boundary numbers (0, single digits, teens, round tens, round hundreds, numbers with a zero in the tens, 1,000), the recordings listed for a question spell out exactly the wording shown for that question, and every recording exists in the approved set | Unit |
| S6 | No code path asks a voice source or the browser's speech for anything during a lesson; a question that cannot be covered by the approved set fails validation | Unit + Browser |
| S7 | Narration files match the hashes in the approved pack; an altered file is refused like any other dependency; audio is preloaded and survives the offline reload of L5 | HTTP + Browser |
| S8 | Assessment narration contains no answer and no practice feedback; no narration says a number in a different form from the one shown where that conversion is the question | Unit |
| S9 | Mastery check: wrong answers produce no hint, clue, or right/wrong signal in sound before submission | Browser |
| S10 | Score and mastery result are identical with sound and animation on and with both off | HTTP + Browser |
| S11 | Swapping the voice: with a stand-in source named in the settings file, the tool produces a new set and hashes with no change to lesson or player code; the tool hands a source only lesson and kit wording; no key or account detail is written into the repository or site | Unit + Script |
| S12 | The lesson completes by keyboard alone with sound muted and reduced motion on | Browser |
| S13 | Validation refuses narration on a reading-assessment passage | Unit |
| S14 | The voice is clear and lively enough | Parent |

---

## Slice 4 — Catching game

### Rules

- **Questions the game can show (P2B-P7).** A catching game needs answer cards. Four of the eight
  practice questions today ask the child to type a number. Pack v4 re-issues practice with new,
  versioned generators that produce answer cards for those four kinds as well, with the wrong cards
  chosen by fixed rules from the seed. This is a content change, approved by the parent in v4. The
  mastery check is not changed and keeps its typed answers.
- **Same questions in every mode.** The game, the calm mode, and the plain screens show the same
  questions from the same session and seed. Changing mode gives no new questions and no new first
  try.
- **One catch, one answer.** Each try at a question has one id, made when the question is put on
  screen. Whatever the engine does (the collision reported twice, two cards touched at once), at
  most one answer with that id is sent, and the server stores it once. A catch is sent through the
  same path as the plain screens.
- **A miss is not an answer.** Cards that fall past record nothing and come again.
- **Calm mode.** With timers off or reduced motion on, the cards do not fall: they wait in a row and
  the child moves Nova to one and chooses it. No timing is needed to answer.
- **Play is not a grade.** Stars, streak, and time stay in the game and are never sent.
- **The game ends cleanly.** Leaving practice stops the game loop, input handlers, timers, and
  effects before anything else is shown. The mastery check and reviews never load the engine.
- **Game code is pinned like content.** The pack names the game and its version. Each game version
  is a folder that is never edited, with a manifest of its files' hashes including the engine;
  older versions are kept for sessions that pin them.
- **The engine is proven before it is used.** Its exact file, source, version, license notice, and
  any change made to it are recorded. It is then run in a themed scene, loading pictures the way
  slice 1 defines, under the site's security policy, with no request to any other origin. Its size
  and speed are measured, not assumed. If it cannot run that way, I stop and report; the policy is
  not loosened.

### Deliverables

| # | Deliverable |
| --- | --- |
| D4.1 | The engine brought in, recorded, and proven as above, before any game code. |
| D4.2 | New versioned practice generators with answer cards; pack v4. |
| D4.3 | The catching game for practice, themed from the pinned kit; keyboard, mouse, and touch. |
| D4.4 | Calm mode, the timers setting (on by default), and the plain-screen fallback when the engine cannot load or games are off. |
| D4.5 | The parent can try the game in the studio with sample questions. |

### Checks

| ID | Check | Kind |
| --- | --- | --- |
| G1 | Engine and game files match their recorded hashes; an edited file in a released game version is detected; the license notice is present | Script |
| G2 | In a themed scene the engine runs with no security-policy violation and no request to another origin, and starts with the network off once the site is loaded; size and load time are recorded | Browser |
| G3 | A full practice stage in the game: every catch stored once, graded by the server, first try scoring; the parent's view matches what was played | Browser + HTTP |
| G4 | A collision reported twice, two cards touched together, and a slow save each produce exactly one stored answer | Browser |
| G5 | Changing mode mid-question, including with an answer still waiting to be saved, keeps the same question, seed, and try count, and stores the answer once | Browser |
| G6 | Reload mid-game and server unreachable mid-game: play resumes at the same question; answers wait and are stored once; "saved" is never claimed early | Browser |
| G7 | Cards falling past record no attempt and change nothing stored | Browser + HTTP |
| G8 | The server accepts no game score; a forged "game result" request earns nothing | HTTP |
| G9 | Going straight from a running game into the mastery check: no game loop, timer, input handler, or effect remains, and the check loads no engine | Browser |
| G10 | Calm mode completes the stage with no timed action; it is used when timers are off or reduced motion is on | Browser |
| G11 | Engine blocked or games off: the same questions appear on the plain screens | Browser |
| G12 | The game is playable by keyboard alone | Browser |
| G13 | The studio preview works for the parent; anonymous and student cannot reach its answers | HTTP + Browser |
| G14 | A session pinned to game v1 still runs v1 after a v2 exists | HTTP + Browser |
| G15 | The game holds attention without stress | Parent |

---

## Slice 5 — The complete superheroes game (outline; detailed before it is built)

Decided by the parent on 2026-11-23, said to the builder directly, after Antigravity's
[GAME_DESIGN_PLAN.md](GAME_DESIGN_PLAN.md): slice 4 proves the game engine on stage 1 with the
existing superheroes art; the full three-stage game with its boss or finale and its own art pack
is this separate slice; and the superheroes game is finished and tried with the student before
any of the other eighteen is made.

- Slice 4 is therefore an engineering proof, and its deliverables above are unchanged. The first
  game the parent asked for is complete only at the end of this slice.
- Before this slice is detailed, Antigravity's plan is to answer Codex's review
  ([GAME_DESIGN_PLAN_REVIEW.md](GAME_DESIGN_PLAN_REVIEW.md), GD1–GD6). The points that become
  deliverables and checks here: the three stages are chapters of one practice session (3/3/2 or
  3/3/3 questions) and the finale resolves when the practice questions resolve, help included;
  results shown are for the current run only, nothing retained; a miss never removes anything
  earned; calm mode covers every timed or moving element; every part the game depends on (engine,
  game code, art pack, story text, sound) is pinned to the session; game art packs get the same
  import, approval, and retirement rules as kits.
- The other eighteen games are made on demand, each with its own checks. None is scheduled.

## Whole phase

| ID | Check | Kind |
| --- | --- | --- |
| R1 | Every Phase 2a check (C1–C17), including A1, A2 grading, A3, and A8, re-run against the final released pack (v4), and sessions pinned to v1, v2, and v3 still resume and complete | Script |
| R2 | Phase 1 tests and Chrome check pass; the clean-copy check passes; the publish check lists only `site/` | Script |
| R3 | Removing each new safeguard in a scratch copy makes a test fail | Script |

A check that cannot be run stays **Pending**. Parent checks are recorded only from what the parent
says.

## Decisions made here (the parent may change them)

- **Order within the lesson.** Learn, guided practice, practice the first time through; any
  finished step can be repeated; after a pass, any step can be started.
- **Two tries a day counts checks started, per standard.** An unfinished check is returned to, not
  restarted.
- **Theme files are private and served by the API**, never copied into `site/`.
- **Narration audio belongs to the pack, not the kit**, pinned and approved separately. The kit
  stays at version 1.
- **Each slice from 2 on re-issues the lesson** as a new version the parent reviews.
- **The game replaces the practice screens only.** Guided practice keeps the step-by-step screens
  and the manipulative.
- **Tries in the game** follow the practice rule: a wrong catch shows the hint and the question
  comes again; after the third try the answer is shown. All tries are kept; the first one scores.
- **The game is site code, not content.** It contains no lesson content or answers.
- **This is the site's first outside code.** The engine loads only when a game starts.

## Not in this phase

- Using the other 18 kits in lessons. They can be looked at in the studio; none is used until a
  lesson needs it and the parent approves it. The nine history and world-culture kits also wait for
  their accuracy review.
- More lessons, more game types, rewards the child keeps, photographed worksheets (Phase 3).
- A service worker, or loading the site itself with no network.
- Anything on the domain. The site and server stay on this computer.
- Whether the child actually enjoys it and stays engaged: that is the Phase 4 pilot.

## How Codex's plan findings were answered

| Finding | Where |
| --- | --- |
| P2B-P1 Switching needs atomicity and a pending-answer rule | Slice 0 rules ("One piece of work open at a time"); O9–O13, O15, O17 |
| P2B-P2 Check eligibility, resumption, counting, optional work | Slice 0 rules (the table and the bullets under it); O2–O8, O14 |
| P2B-P3 Worksheet gate contradicted the slice order | Worksheet built with the first released version (slice 2); L1, L12 |
| P2B-P4 Pin and authorize the whole dependency set | D1.1–D1.5 and the fetch table; D2.2; T1–T7, L1–L3 |
| P2B-P5 Loaded media is not an offline contract | D2.4, D2.5; L5–L7, S7 |
| P2B-P6 Narration for generated questions | "How narration is made and pinned"; S5, S6, S8 |
| P2B-P7 Question adaptation, one catch one answer, pinned game code | Slice 4 rules; G1, G4, G5, G9, G10, G14 |
| P2B-P8 Unsafe narration in the check, before first release | Moved into slice 2: D2.13, L16; known v1 limitation recorded in docs/PHASE_2A.md |
| Cleanup | Five slices stated; R1 names the final pack and older pinned sessions; D1.2 says all kits are listed and none approved by listing; PLAN.md header and audio step updated |

## Results

### Slice 0 — recorded 2026-11-23

From runs on this computer (macOS, Node 25.9.0, Chrome 157), with synthetic families. "Passed
(automated)" means the named command ran and succeeded. **Not yet audited by Codex or demonstrated
to the parent, and no child has used it.**

| ID | Result | Evidence |
| --- | --- | --- |
| O1 Check startable with nothing done, and partway through | Passed (automated) | `tests/api/open-check.test.mjs` (two O1 tests); open-check Chrome check steps 2–3 |
| O2 First-day pass without the lesson | Passed (automated) | `open-check.test.mjs` "O2, O3" |
| O3 Two days without lesson steps give mastery | Passed (automated) | same test |
| O4 Two tries a day | Passed (automated) | `open-check.test.mjs` (three O4 tests: across two computers, eight at once, flood after two); `tests/unit/switch-race.test.mjs` (two O4 tests: limit and pass-today held inside the creating write) |
| O5 Unfinished check resumed, never replaced, no try used | Passed (automated) | `open-check.test.mjs` (two O5 tests, including a second computer and the next day); Chrome step 4 |
| O6 Midnight | Passed (automated) | `open-check.test.mjs` "O6" |
| O7 A later failed check removes nothing | Passed (automated) | `open-check.test.mjs` "O7" |
| O8 Lesson still available after mastery | Passed (automated) | `open-check.test.mjs` "O8" |
| O9 Switch is all-or-nothing | Passed (automated) | `open-check.test.mjs` (three O9 tests: failure at each of four statements for a new destination and each of three for an existing one; no try used; out-of-date request refused) |
| O10 Two switches at once; repeated and stale switches | Passed (automated) | `switch-race.test.mjs` (three O10 tests) |
| O11 Answers racing or following a switch | Passed (automated) | `switch-race.test.mjs` (two O11 tests); Chrome step 5 (second tab) |
| O12 Completion racing a switch | Passed (automated) | `switch-race.test.mjs` (two O12 tests) |
| O13 Returning to set-aside work, also after retirement | Passed (automated) | `open-check.test.mjs` "O13" |
| O14 Nothing invented; parent's view | Passed (automated) | `open-check.test.mjs` "O14"; Chrome step 7 |
| O15 Migration keeps existing data | Passed (automated) | `tests/unit/migration-0003.test.mjs`; also a dry run on a scratch backup copy of the local development database (2 sessions, 6 answers, 1 log entry before and after; 1 unfinished session given its start day) |
| O16 Phase 2a protections on an early check | Passed (automated) | `open-check.test.mjs` (two O16 tests) |
| O17 A1 for completion from open and set-aside | Passed (automated) | `tests/api/learning.test.mjs` (open); `open-check.test.mjs` "O17" (set aside, each of five statements); `switch-race.test.mjs` "O17" (true overlap) |
| O18 Phase 2a and Phase 1 checks still pass | Passed (automated) | `npm test`; `npm run test:browser`; `npm run test:clean`; `npm run check:publish` |
| O19 Removing each safeguard fails a test | Passed (automated), with two notes below | scratch copy, 20 safeguards |

Totals after the audit and re-audit fixes below: `npm test` 128 tests, 0 failures. `npm run test:browser`:
sign-in 14 steps, lesson 11, open check 8, open-check states 7, 0 failures. `npm run test:clean`
passed (128 in the clean copy). `npm run check:publish` passed, `site/` only. At the first handoff
the totals were 119 tests and 33 Chrome steps.

**Do the tests guard anything (O19)?** In a scratch copy, 18 safeguards were removed one at a time.
Sixteen removals made a test fail straight away. Two did not, and led to the two notes below. The
two refusals added as a result were then removed in turn as well, and both removals fail a test,
making 20 safeguards in all.

- *The early "this tap was already carried out" return.* It is backed by a second guard (the switch
  record's id is unique, so a repeat cannot be written twice). Removing both is caught. The early
  return stays as the cheaper path.
- *Refusing a request from a screen that does not know what is open.* This was a real gap: the
  server would have set aside the open work on behalf of an out-of-date screen. The server now
  refuses such a request with the current state, and two tests cover it.

Not individually removable without breaking the database rules they duplicate, so not counted:
two conditions inside the switch statements that repeat what the unique indexes already enforce.

**What changed from the plan while building**

1. No table rebuild (see "Database change (as built)").
2. A request from an out-of-date screen for *different* work is refused with the current state. A
   request for the *same* step that is open continues it, as in Phase 2a.
3. When a switch finds that the work it meant to set aside was completed a moment earlier, and
   nothing else is open, the destination simply starts. Nothing is set aside, nothing is lost, and
   one piece of work is open. Covered by an O12 test.
4. The activity log notes a check "taken before the lesson was finished".
5. Two Phase 2a tests were updated for the two changed rules, each marked in place:
   `learning.test.mjs` no longer expects the check to be refused before the lesson, and expects
   practice to remain available after a pass. Three stale "two migrations" expectations were
   updated to three.

**Mistakes I made while building slice 0**

- The first server change crashed at start-up (a value used before it existed). Every test failed
  at once and showed it.
- Two test runs hung because a failing start-up expectation left a test server running. No project
  data was involved; I stopped the leftover servers.
- My first version of two overlap tests asserted the wrong outcome. In both cases the server's
  behavior was sound and the expectation was corrected; item 3 above is one of them.

### Codex's audit of slice 0, 2026-11-23: four findings

Codex's audit ([PHASE_2B_SLICE_0_AUDIT.md](PHASE_2B_SLICE_0_AUDIT.md), with runnable probes in
`docs/audits/phase2b-slice0-2026-11-23/`) confirmed the recorded results and found four problems.
All four were real. O10 and O11 were recorded above as passed; the tests that passed did not cover
these cases.

| ID | Finding | Fix | Regression check |
| --- | --- | --- | --- |
| S0-F1 (high) | A request that lost a race for the same step was answered "here is the check" but nothing recorded that. Sent again later, after the student had gone back to Learn, it set Learn aside again: an old tap undoing a newer choice. | Every answer to a request that carries a switch id is now recorded under that id before it is given: a session handed back, even when nothing changed, and a refusal (new table, migration `0004`). The same request sent again can only describe that outcome; a refused request stays refused even if it would now succeed. | `tests/unit/switch-race.test.mjs`: the audit's own sequence added to the first O10 test, plus three S0-F1 tests ("already open" answer, a refusal that would later succeed, a daily-limit refusal) |
| S0-F2 (medium) | After mastery, with optional lesson work open, a due review and a set-aside review had no button. The child had to finish the optional work to reach the review. | The lesson list offers "Do your review" or "Go back to your review" beside other open work. The daily-tries text stays with the mastery check only. | `tests/browser/open-check-states.e2e.mjs`, three steps: due review offered and started; set aside; offered again and resumed at the same question with its two answers, same session |
| S0-F3 (medium) | A review-start request that saw "due", then was delayed until after that review was finished, created a second review; completing it moved the schedule twice in one day. | The write that creates a review now requires a review to be due at that moment, as the mastery limits already did. Returning to an unfinished review is unaffected. | `switch-race.test.mjs`, two S0-F3 tests (delayed start creates nothing, schedule and log unchanged, repeat also refused; unfinished review still resumable) |
| S0-F4 (medium) | If the browser could not read its own queue of waiting answers, that was treated as "nothing waiting", and the switch went ahead with an answer still unsent. | A switch is refused unless the queue was actually read and emptied, with a plain message for the storage case. | `open-check-states.e2e.mjs`, three steps: unsent answer blocks the switch; unreadable queue blocks it with the storage message and the answer stays waiting; once readable, the answer is saved first and then the switch happens |

- Codex's four probes, which failed against the audited code, pass against the fixes (run with a
  separate output folder so its evidence was not overwritten).
- Undoing each fix in a scratch copy made a regression check fail (8 removals, 8 caught).
- **S0-F3 was not introduced by slice 0.** The same gap was in Phase 2a's review start; neither my
  tests nor the Phase 2a audit exercised it.
- **S0-F4 corrects something I wrote in the first handoff**: that I "could not construct a case"
  reaching the save-before-switch guard. Codex constructed one, and it showed the guard was wrong.

### Codex's re-audit, 2026-11-23: three findings closed, S0-F1 still open, then fixed

Codex's re-audit ([PHASE_2B_SLICE_0_REAUDIT.md](PHASE_2B_SLICE_0_REAUDIT.md), probe in
`docs/audits/phase2b-slice0-reaudit-2026-11-23/outcome-race.mjs`) closed S0-F2, S0-F3, and S0-F4
and showed that my fix for S0-F1 was incomplete.

- **What was still wrong.** The first fix recorded a request's outcome in one of two tables, each
  of which allowed an id once. Nothing stopped one id from being in both. With two copies of the
  same request overlapping, one copy was refused and acknowledged while the other was still
  waiting to write; a newer tap then went back to Learn; the waiting copy was then carried out,
  setting Learn aside and using a try. The request was recorded as both refused and accepted.
- **The fix.** Migration `0005_one_switch_outcome.sql` adds two triggers so a request id can have
  only one outcome, decided inside the write. A switch for an id already refused fails, which
  undoes the whole write (no session, nothing set aside, no try). A refusal for an id already
  answered with a session is not recorded. In both cases the request is then answered with the
  outcome that was recorded. The "nothing changed" answer follows the same rule.
- **Regression checks** (`tests/unit/switch-race.test.mjs`, four new tests): Codex's sequence;
  the other order (a copy about to record a refusal after its twin was carried out); a "nothing
  to do" answer overtaken by a refusal; the two triggers directly, in either order.
- **Results.** Codex's new probe passes; its four original probes still pass. `npm test` 128/128.
  Chrome 14 + 11 + 8 + 6. Clean copy 128. Publish check passed. Five removals of parts of the fix
  in a scratch copy, five caught. The migration was dry-run on a scratch backup of the local
  data: row counts unchanged, integrity check ok.
- **One line of the fix is not separately proven.** The explicit "was this refused?" look-up after
  a failed write has the same result as the code after it, so removing it alone fails no test. It
  is kept because it states the rule directly.
- **Why my first fix missed it.** I tested a repeated request arriving after the first had been
  answered. I did not test two copies in flight at once.

### A damaged answer queue, 2026-11-23 (raised by Codex's source scan, fixed)

Codex's scan baseline ([AISLOP_BASELINE.md](AISLOP_BASELINE.md)) pointed at `site/js/outbox.js`:
if the stored queue of waiting answers was damaged (cut off mid-write, or not a list), it was read
as an empty queue. That is the same mistake as S0-F4 by another route: a switch could go ahead
while answers might still be unsent, and the next answer would have written over the damaged queue.
Codex flagged it for review and did not claim it as a formal finding; I checked it and it was real.

- **Fix.** A damaged queue is now a storage failure. A switch is refused with the same message as
  S0-F4, and the stored queue is left exactly as it is. New answers go straight to the server, as
  they already do when storage is unavailable.
- **Check.** `tests/browser/open-check-states.e2e.mjs`, one new step (7 in all) with three kinds
  of damage. Putting the old behaviour back in a scratch copy made the step fail.
- **Limitation.** A damaged queue stays damaged: this page cannot repair it, and switching stays
  refused on that browser. There is no recovery screen. Clearing the site's stored data ends the
  refusal but is **not** a repair: it destroys whatever unsent answers the damaged queue held. The
  damaged value should be copied out first if those answers matter. Answers the server confirmed
  are unaffected.

**S0-F4b (medium), Codex's combined re-audit
([PHASE_2B_SLICE_0_COMBINED_REAUDIT.md](PHASE_2B_SLICE_0_COMBINED_REAUDIT.md)).** That audit
closed S0-F1 and found the check above too weak: it looked only for two id fields. An entry with
no body was dropped as if sent, and the switch went ahead. An entry with no kind was sent as
"finish", which completed Learn without the child pressing Finish.

- **Fix.** The queue accepts exactly the two operations the page writes, an answer and a finish,
  each with its full expected shape. Anything else is damage: the whole stored value is kept and
  the switch is refused. The same check runs again at the point of sending, and an unknown kind
  has no route at all; nothing defaults to "finish".
- **Check.** The damaged-queue step now tries thirteen kinds of damage, including both of Codex's,
  and asserts after each that nothing reached the server. Codex's two probes pass. Valid answers
  and finishes are still exercised by the lesson and open-check Chrome checks, online and offline.
  Ten removals of validation rules in a scratch copy, ten caught (one was missed on the first run;
  a case was added for it).
- Totals: `npm test` 128, Chrome 14 + 11 + 8 + 7 (Chrome 158), clean copy and publish check passed.

**Pending for slice 0: not checked, and not claimed**

- **Codex accepted slice 0 on 2026-11-23** ([PHASE_2B_SLICE_0_FINAL_REAUDIT.md](PHASE_2B_SLICE_0_FINAL_REAUDIT.md)):
  all findings closed, as a local result with the limits listed here. It is not approval of a
  hosted service, a child pilot, or the first release to the student. Codex did not repeat my
  mutation runs or the dry run on a copy of the real data.
- **Parent demonstration: done.** The parent tried the open mastery check and said on 2026-11-23:
  "The open mastery check works." What exactly was tried was not itemised to me, so this records
  the parent's statement, not a list of cases.
- Truly simultaneous requests on hosted D1. Overlap is tested by pausing the handler locally.
- Safari, Firefox, phone-sized screens, anything hosted.
- Whether an 8-year-old understands "Try the check" and "Go back to: Learn". The wording is mine.
- The narration issue in the plain lesson's check (P2B-P8) is still present in pack v1. It is fixed
  in slice 2, before any version is released to the student.
