# Phase 2a — One trustworthy math lesson: deliverables, checks, and results

Written 2026-11-22 before coding began (PLAN.md §2 rule 1). The results section is filled in only
from evidence that was actually produced.

Standard: `math/MA.2.NSO.1.1` — "Read and write numbers from 0 to 1,000 using standard form,
expanded form and word form." Presentation is plain; story, sound cues, and celebrations are 2b.

## Deliverables

| # | Deliverable | Where |
| --- | --- | --- |
| D1 | One lesson pack for the standard, with fixed teaching items and versioned question generators | `content/packs/` |
| D2 | Pack validation; the exact approved bytes and hash kept on the server; immutable versions | `api/src/packs.js`, `api/migrations/0002_learning.sql` |
| D3 | Parent-only studio: list drafts, preview, approve, retire | `api/src/learning.js`, `site/js/` |
| D4 | Student lesson: Learn, guided practice, practice, mastery check, and review, one task per screen, with instruction narration and replay | `site/js/lesson.js` |
| D5 | Every answer saved as it happens (later tries too); stop, reload, and offline all resume the same work | API attempts + browser outbox |
| D6 | Server grading; generated questions rebuilt from generator, version, parameters, seed, index | `api/src/packs.js`, `api/src/generators.js` |
| D7 | Atomic stage completion: stage result, mastery day, mastery, review schedule, activity log | `api/src/learning.js` |
| D8 | Two-day mastery rule and spaced reviews, scored on first tries only | `api/src/learning.js` |
| D9 | Parent view of attempts and the dated activity log | `site/js/` |

## Decisions made here (the parent may change them)

> **Superseded on 2026-11-23 (Phase 2b slice 0), at the parent's request.** Two rules below no
> longer hold: the mastery check can now be started at any time, without doing the lesson's steps
> first; and after a check that is not passed, practice is suggested but not required before
> another try (two tries a day). The current rules are in [PHASE_2B.md](PHASE_2B.md). The results
> further down remain the record of what was true and tested on 2026-11-22.
>
> **Known limitation of this plain lesson (found 2026-11-23, Codex finding P2B-P8).** In the
> "Which one shows 608 in expanded form?" questions, the instruction is read aloud by the browser's
> voice, which says the number in words. That helps with the answer, including in the mastery
> check. C16 below tested that the check's payload carries no answers or hints and that replies do
> not reveal correctness; it did not test what the narration says. The fix is in Phase 2b slice 2,
> before any version is released to the student. This lesson is a test lesson.

- **Stage sizes:** Learn 4 screens, guided 5 questions, practice 8, mastery check 10, review 5.
- **Pass mark:** 80% of first tries, as the plan states.
- **One counted mastery check per school day.** A second pass on the same day is kept as a record
  but does not count as a second day. The day is the school-time-zone date when the server
  receives the completed check.
- **After a failed mastery check** the next step is practice again, then another check (allowed the
  same day).
- **Spaced reviews** come due 1, 3, 7, 14, then every 30 school-calendar days after mastery. A
  passed review moves to the next gap; a failed review goes back to the 1-day gap. A failed review
  does not remove mastery in this phase (withdrawing mastery is the parent's redo, Phase 3).
- **Tries:** in guided practice and practice a wrong answer shows the hint and lets the child try
  again; after the third try the answer is shown. All tries are kept. In a mastery check or review
  there is one try per question and only a neutral "saved" message.
- **Minutes in the activity log are an estimate of active time** (changed after the audit, P2A-2).
  The gaps between one answer and the next are added up; any gap longer than 5 minutes is treated
  as a pause and left out. The log labels the figure "Active minutes (estimate)". Known
  undercount: the time before the first answer of a stage worked entirely offline.
- **Narration** uses the browser's built-in speech for now; the voice source is still an open
  decision (PLAN.md §6). Text is always on screen.
- **Test packs:** this pack has no theme, so it is marked `themeExempt: "phase-2a-test"`. The local
  server allows such packs; the hosted configuration will not, by default.
- **Starting a stage needs the server.** Work already started continues offline; a new stage cannot
  be started offline, because the server pins the version and chooses the questions.
- **Offline here means the API cannot be reached while the page is open or reloaded.** Loading the
  site itself with no network (a service worker) is not built in this phase.

## Acceptance checks

"HTTP" = test against a separately started server over real HTTP. "Browser" = real Chrome.

| ID | Exit-gate line / audit check | Check | Kind |
| --- | --- | --- | --- |
| C1 | One complete lesson works in the browser and produces inspectable attempts and a dated activity log | Student completes Learn → guided → practice → mastery in Chrome; parent sees every attempt and dated log entries | Browser |
| C2 | Forged `correct: true` cannot earn mastery (A2) | All-wrong mastery answers sent with `correct: true` fail the check | HTTP |
| C3 | Unknown item, wrong pack version, duplicate item, short assessment cannot earn mastery (A2) | Each is refused or does not count; completion with missing questions is refused | HTTP |
| C4 | Approved content supplies the title and grading rules (A2) | Changing the draft file after approval changes nothing; client-supplied title, pass mark, or counts are ignored | HTTP |
| C5 | Generated questions are reproducible (A2) | Same generator, version, parameters, seed, and index rebuild the same question and answer; a different seed differs | Unit + HTTP |
| C6 | A forced write failure leaves no partial completed stage; retry gives exactly one result (A1) | Fail each statement of the completion write in turn; verify nothing committed; retry; verify one stage result, one mastery day, one log entry | HTTP |
| C7 | Duplicate and concurrent completion (A1) | Repeat and parallel completion requests give one result and the same response | HTTP |
| C8 | Two valid checks on different school days earn mastery; two on one day do not | Clock moved between checks; same-day second pass does not master | HTTP |
| C9 | Wrong → retry → correct keeps both answers and the first-try score (A8) | Both attempts stored in order; score counts the first | HTTP + Browser |
| C10 | Reload, stop/resume retain work (A8) | Mid-stage reload and "Stop for now" then "Keep going" return to the same question with earlier answers | HTTP + Browser |
| C11 | Offline/reconnect without duplicate credit or false "saved" | API made unreachable mid-stage: answers queue, the page says they are waiting, reload keeps them; on reconnect each is stored once | Browser |
| C12 | A browser storage failure produces an actionable error | With browser storage failing while offline, the page says so plainly and does not claim the answer is saved | Browser |
| C13 | Anonymous or student cannot preview, approve, or retire (A3) | Every studio route as anonymous, student, recovery session; mutations without or with a wrong Origin | HTTP |
| C14 | Approved versions are immutable; retirement blocks new sessions only | Re-import of changed bytes for an approved version is refused; a retired pack starts no new session; a started one resumes | HTTP |
| C15 | Spaced review | Review comes due on the scheduled day, not before; pass and fail move the schedule as decided above | HTTP |
| C16 | Fun never leaks into assessment (mastery portion) | The mastery payload contains no answers or hints; responses do not reveal correctness | HTTP |
| C17 | Phase 1 still holds | All Phase 1 tests and the Phase 1 Chrome check still pass; clean-checkout check passes | Script |

A check that cannot be run stays **Pending**.

## Results

Recorded 2026-11-22 from runs on this computer (macOS, Node 25.9.0, Chrome 157). "Passed
(automated)" means the named command ran and succeeded with a synthetic family. Codex's audit and
the parent's walkthrough came afterwards and are recorded below. **No child has used the lesson.**

| ID | Result | Evidence |
| --- | --- | --- |
| C1 Complete lesson in the browser; inspectable attempts; dated log | Passed (automated) | `npm run test:browser`, lesson check: 11 steps |
| C2 Forged `correct: true` | Passed (automated) | `tests/api/learning.test.mjs` "a mastery check reveals nothing…" |
| C3 Unknown item, wrong stage, duplicate item, short assessment | Passed (automated) | same file, that test and "a short check, or one padded with repeats…" |
| C4 Approved content supplies title and rules | Passed (automated) | `learning.test.mjs` (client-sent title, pass mark, counts ignored); `tests/unit/packs.test.mjs` (approved text cannot change) |
| C5 Reproducible generated questions | Passed (automated) | `packs.test.mjs`: rebuilt identically; 150 seeds checked for correctness and no repeats |
| C6 Forced write failure leaves nothing; retry gives one result | Passed (automated) | `learning.test.mjs`: each of the 5 statements of the mastery completion failed in turn |
| C7 Duplicate and overlapping completion | Passed (automated) | `learning.test.mjs` (6 at once); `tests/unit/completion-race.test.mjs` (true overlap, paused mid-write) |
| C8 Two school days for mastery; one day is not enough | Passed (automated) | `learning.test.mjs`: second check refused the same day; a second pass landing on the same day does not count; passes on two days master |
| C9 Wrong → retry → correct keeps both; first try scores | Passed (automated) | `learning.test.mjs`; lesson check step 5 and the parent's answers view |
| C10 Reload and Stop/Keep going retain work | Passed (automated) | lesson check step 6; `learning.test.mjs` |
| C11 Offline/reconnect, no duplicate credit, no false "saved" | Passed (automated) | lesson check step 7: answers wait, reload keeps them, each stored once; finishing while unreachable says "not saved yet" |
| C12 Storage failure gives an actionable error | Passed (automated) | lesson check step 8 |
| C13 Studio is parent-only | Passed (automated) | `learning.test.mjs` first test: anonymous, student, recovery session, wrong and missing Origin |
| C14 Approved versions immutable; retirement blocks only new sessions | Passed (automated) | `packs.test.mjs` (import and database rules); `learning.test.mjs` last test |
| C15 Spaced review | Passed (automated) | `learning.test.mjs` "reviews come due on schedule…" |
| C16 Mastery check reveals nothing | Passed (automated) | `learning.test.mjs`, `packs.test.mjs`; lesson check step 9 (identical words right or wrong) |
| C17 Phase 1 still holds | Passed (automated) | all Phase 1 tests; Phase 1 Chrome check, 14 steps; `npm run test:clean` |

Totals after the audit fixes below: 89 unit and HTTP tests, 0 failures; 25 Chrome steps (14 sign-in,
11 lesson), 0 failures; clean-copy check passed (89 tests). At the first handoff the total was 82.

### Do the tests guard anything?

In a scratch copy, 25 safeguards were removed one at a time and the tests re-run. 24 removals made
tests fail. One did not at first ("the activity log is written only by the request that completed
the stage"), because the local server never truly overlaps two requests; a controlled-overlap test
was added and now catches it. The one that still passes is harmless: writing the mastery day from a
late duplicate request stores the identical row.

### Problems found while building

1. **Answers were never sent after the first screen.** The routine that sends waiting answers kept
   its first, empty result and returned it forever. The Chrome check caught it; fixed, with the
   cause noted in the code.
2. **The save message said nothing after the first answer** (it was written before the answer was
   counted). Caught by the Chrome check; fixed.
3. **A failing startup test left a server running and hung the test run.** The test's expectation
   was out of date (one migration instead of two). Fixed the expectation.
4. **I overwrote the recorded CPALMS comparison** by running the standards check without `--live`.
   Re-ran it live (249 of 249 compared, none failing) and changed the tool so an offline run no
   longer replaces the recorded report.

### Codex's audit, 2026-11-22: three findings, all fixed; re-audit passed

Codex's review (`codex-auditor-gek1-phase2a-review-20261122-0006`, CID
`bafyreicmnlifelyxryd5nymjwsrljmubznkd2wagcpmshqizdhvjgehlii`) confirmed the recorded test results
and found three medium problems. All three were real. C11 and C1 were recorded above as passed
before these were found; the checks that passed did not cover these cases.

| ID | Finding | Fix | Regression check |
| --- | --- | --- | --- |
| P2A-1 | In a mastery check or review with the server unreachable, the page said "Answer saved." while the status line said "Not saved yet". | The acknowledgement now depends on whether the server confirmed the answer: "Answer saved." or "Answer kept on this computer. It is not saved yet." Neither depends on right or wrong. | Lesson Chrome check, mastery step: question 3 is answered with the server blocked; both messages and the waiting queue are checked; the parent's view later shows exactly 10 stored answers. |
| P2A-2 | The log's minutes were completion time minus start time, so a three-hour pause was logged as 120 minutes of learning. | Minutes are now an estimate of active time (see the decision above). A repeated completion does not change them. | `tests/unit/active-minutes.test.mjs`, 7 tests through the full API handler with a controlled clock: steady work, pause before any answer, pause in the middle, offline answers arriving together, missing or backwards browser times, a browser claiming too much, and the limit itself. |
| P2A-3 | The parent's approval preview described each picture in words instead of showing it. | The preview draws every picture with the same code the student's screen uses, and still states its value. | Lesson Chrome check, preview step: every picture is drawn, visible, and has as many unit squares as its stated value. |

Undoing each fix in a scratch copy made its regression check fail (3 of 3).

One mistake of mine while fixing P2A-2: the first version discarded a real gap whenever the
browser's clock had jumped on the previous answer. My own test caught it before the handoff.

### Re-audit and parent walkthrough, 2026-11-22

- **Codex's re-audit passed** (`codex-auditor-gek1-phase2a-reaudit-20261123-0007`, CID
  `bafyreiabbtx4c7t3qlfr4dh5si7c6ycyyu2iynl6m7pfv5jnyzy6h6uyny`): P2A-1, P2A-2, and P2A-3 closed
  for the hashed snapshot; no new blocking finding. Codex re-ran every command (89 tests, 14 + 11
  Chrome steps, clean copy, publish check) and extended the browser flow itself to a second-day
  mastery check and an offline review.
- **Limit Codex attached to the minutes, kept here:** "Active minutes (estimate)" is not measured
  engagement. Gaps of five minutes or less can include short interruptions, slower gaps are left
  out, and the figure has a one-minute floor. It must not be used as verified attendance or as
  mastery evidence.
- **Parent walkthrough, by the parent's report to the builder:** "I was able to play as the
  student and it all seems to work." This was the parent playing the student's part on the parent's
  computer, after approving the lesson in the studio. It is not a child using it.
- **Reported through Codex, not said to the builder directly:** that the parent's learning record
  works and that the lesson decisions listed above are accepted. Recorded as relayed (Codex message
  `…-parent-acceptance-20261123-0009`, CID
  `bafyreihf5ix2dhkb3i6m7giuc6kkrfo4gtqndw5tx73jpmaqueri6xqbsu`).
- **Not yet answered:** where printable worksheets belong (PLAN.md).

Phase 2a's local audit and parent walkthrough are complete. Phase 2b has not started; it waits for
the theme kits (Antigravity's work, unfinished) and their review.

### Pending: not checked, and not claimed

- **A child using it.** Whether the screens are clear to an 8-year-old is unknown.
- **Narration by ear.** The page calls the browser's speech and offers "Hear it"; no test listens.
- **Truly simultaneous requests on hosted D1.** Overlap is tested by pausing the handler locally.
- **Loading the site with no network at all.** Offline here means the API is unreachable.
- **Safari, Firefox, phone-sized screens, anything hosted.**
- **Numbers below 100 in guided practice**, and standards other than this one.
