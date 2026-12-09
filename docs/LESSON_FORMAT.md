# The lesson format (plan step 4): deliverables and checks

**Draft 2, 2026-12-08 (draft 1 plus the parent's three answers and the replies of Clapp and AG). A plan for review. Nothing is built and no application file changes.**
The parent said directly "Yes" to writing these deliverables. Building any part needs the
parent's word at that time, after Codex's review of this plan.

Sources: [NEW_PLAN.md](../NEW_PLAN.md) build order step 4; decisions D1, D13 to D17 and D21 in
[PLAN_DECISIONS.md](PLAN_DECISIONS.md); [WORKSHEET_DESIGN.md](WORKSHEET_DESIGN.md);
[GAME_INTEGRATION_CONTRACT.md](GAME_INTEGRATION_CONTRACT.md) sections 2, 7, 9 and 11; the
existing packs (`api/src/packs.js`); the seven worksheet packages under
`content/worksheets/grade-2/math/`.

"The author" below is the curriculum and worksheet author: **Clapp**, by the parent's direct
answer on 2026-12-08 (D24), replacing AG in D21. AG keeps games and art.

**Decided by the parent on 2026-12-08, directly (D24 to D26):** Clapp is the author; a lesson
may be released before its game exists; the author's print pages travel with the lesson as
plain pages with no script (choice (a) in section 4).

## 1. What this step is for

Today the same lesson exists in unconnected pieces: the builder's early pack, the questions
inside a game preview, and a worksheet package. D21 asks for **one reviewed source per lesson**
from which the application serves the game's questions, the worksheet in print and on the
device, the checks, and the parent's key. This step defines that source, and the tool that
refuses a source which breaks its rules.

## 2. What was found in the existing files

Read on 2026-12-08. These are observations for the format, not audit findings.

1. **The seven worksheet packages do not share one shape.** In the three oldest, "apply and
   explain" is a single object with `reviewMode`; in the four newer it is a list with
   `gradingMode`. Older items carry a `deviceControl`; the Map 2 items carry none, and their
   controls live in a separate script-side table. The answer keys use at least six different
   shapes (`answer`, `correctIndices`, `difference` with `checkEquation`, `correctValue`, and
   others). A server cannot grade from that without one rule per shape.
2. **The on-device worksheets grade in the page.** That is right for a preview and not for the
   application, where the key stays on the server (WORKSHEET_DESIGN.md, "Assessment and
   records").
3. **The game previews hold their own questions.** The integration contract already says a
   connected game holds none; the lesson must supply them.
4. **The print pages are hand-kept HTML beside the JSON.** Codex's QG-R1 (12 of 39 tasks
   missing on the device) is what happens when two copies are kept by hand.
5. **The old pack format teaches one standard through five fixed stages with generated
   questions written by the builder.** Under D21 the builder writes no new question content.

## 3. Proposal: what one lesson version contains

One folder per lesson version, server-side only, never in `site/` and never in a game bundle.

| Part | Holds | Who may ever see it |
| --- | --- | --- |
| `lesson.json` | Identity, standards, world, teaching text, every question without its answer, the worksheet's order, the game stages, the checks | Parent and operator in full. A child receives it one screen or one question at a time |
| `key.json` | For every question: the answer rule, accepted alternatives, the explanation, the hint policy, and for written work the parent's review guide | Server, parent and operator. Never a child's browser, never a bundle |
| Print pages | The student sheet(s) and the parent guide, as plain pages with no script | Student sheets: parent, and the child once approved. Guide: parent only |
| Pictures | Only by reference to a pinned theme kit (id, version, hash), as packs do today | As the theme kit allows |

**3.1 Identity and place.** `lessonId`, `version`, grade, subject, map and position in the
sequence, title, the Florida standard codes (each must exist in
`inputs/standards/standards.json`), skill ids and prerequisites. A version is never edited
after release; a change is a new version that each parent approves again, as today.

**3.2 Teaching content.** The worksheet's first three sections as the author already writes
them: goal and preparation, teach the idea, worked examples. Text and references to pictures;
no script and no page markup.

**3.3 Questions: one list, each written once.** Every question has a stable id, the standard
and skill it gives evidence for, an **item type** from the register in 3.4, its prompt, and
the data its type needs. Its answer is in `key.json` under the same id. A question is then
*used* by reference: in a worksheet section, in a game stage, in a check. The worksheet on
paper, the worksheet on the device and the game therefore cannot drift apart, because none of
them holds its own copy.

**3.4 Item types are registered, with the server's marking rule written and tested first.**
A lesson that uses an unregistered type is refused. The register starts with the three types
the game contract already accepts (`number-entry`, `choose-one`, `build-number`). The existing
worksheets need more. Proposed for the first version, each to be specified in the build step:

| Type | Needed by (existing worksheets) | Marked by |
| --- | --- | --- |
| `choose-many` | "select ALL expressions that equal 64" | Server: exactly the right set |
| `multi-field` | standard, expanded and word form of one number; "solve, then write the checking equation" | Server, field by field, each with its own rule |
| `equation` | a field inside `multi-field` | Server: the equation is true and uses the required numbers; order of addends free |
| `number-words` | word form | Server: written rules for accepted spellings (hyphen, "and", capitals), agreed with the author |
| `written` | "explain why…" | **Parent only.** The server keeps the child's words and never marks them |
| `value-and-written` | "find the true answer and explain" | Server marks the value; the parent reviews the explanation; the two are recorded separately |

**Marking rules a type must support (from Clapp0008).** A `number-entry` answer rule is one
value, a written set of values, or an inclusive range ("any whole number from 35 to 39"), so a
question with many right answers is marked as the author means it. The reading sheet shows the
rule as written, with every value of a set and both ends of a range.

**Numbers written in words.** Clapp0009 reports the parent's answers to five proposed rules;
the builder has them as relayed until the parent confirms them directly:

1. Capital letters, extra spaces, spaces at the ends and commas are ignored.
2. A hyphen or a single space between the tens word and the ones word are both right
   ("twenty-one", "twenty one").
3. "and" straight after "hundred" is accepted; the key shows the form without it.
4. Any digit in the answer makes it wrong.
5. A misspelling is wrong ("fourty" is wrong), because writing the word is the skill.

These become the `number-words` rule and its tests (F5) once confirmed.

Not in the first version: number-line, ordering and comparison controls (used by M1-L03),
and `pick-target` (game contract section 9). Each is added the same way when a lesson needs
it. Until then a lesson that needs one cannot be released in this format, and that limit is
stated in the lesson's review, not hidden.

**3.4a Figures (from Clapp0008).** A question or a worked example may show a figure that is
looked at, not operated: a number line, a base-ten picture. A figure is data of a registered
kind (for a number line: lowest, highest, step, which marks carry a label, where a point
sits), and the print page and the device both draw it from that data. Rule: `lesson.json`
holds only what is drawn. A label the child is asked to supply is not in the figure; it is
the answer, in `key.json`. Where a point sits is necessarily visible, since reading it is the
task. The checker refuses a figure of an unregistered kind and reports (F9) a figure whose
labels include its own question's answer.

**3.5 Where the questions are used.**

- **Worksheet.** The six sections in order, each a list of question ids. Print numbering and
  device numbering both come from this list.
- **Game stages.** A stage is an **ordered list of segments** (from AG0052). Each segment
  has a decoration role from the bundle's list (`tutorial`, `main`, `bonus`, `boss`) and a
  draw: named questions, or a number taken from a pool by the session's seed. AG's first
  game needs this: one build, then three ring questions, six times over, then six boss
  rounds, 30 questions in one stage. A stage may also carry one decoration tag (`scene`,
  for example `chapter-2`) so a shared game shows the right backdrop without knowing lesson
  ids. Roles and scene change nothing that counts (contract section 7, rule 8). Teaching
  and practice only; a game shows right and wrong per item, so checks are never played
  through it. A continuing game's next lesson is the next lesson's own stage (D17).
- **Checks.** The mastery check and the review, as the calm screens that exist today: at
  least 8 and 4 questions, a pass mark, no hints, answers never sent. Presentation (P1) is
  unchanged.

**3.6 Fresh questions without a builder-written generator.** A stage or check may draw from
a **pool** the author wrote: "ask 10 of these 24". The server picks by the session's seed, so
a session can be rebuilt exactly, as now. A pool may also be a **family**: one prompt with a
written table of values and their answers. Every question a child can meet is therefore one
the author wrote and a reviewer can read. The builder's existing generators stay for the old
pack only. This is how the "What number is 6?" fault is kept out: there is no unread edge of
a range.

**3.7 The paired game is pinned, and optional.** If present: bundle id, version and manifest
hash; the lesson's item types must all be on the bundle's list. If absent, the lesson is a
worksheet-and-check lesson (decided, D25).

**3.8 Video.** One optional reference field, which must be empty in this version. D14 and
D15 are open; no storage or player is designed here.

**3.9 What the format does not decide.** Map and reward completion (D1), race time (D2),
certificates (D19), the release system for game bundles (contract section 11), and how the
on-device worksheet looks. The author keeps the design of both worksheet formats.

## 4. Print pages: the one real choice in this draft

The application must not run an author's script on its own pages, and today's print pages
carry a small print-button script. Two ways to meet both needs:

- **(a) Chosen by the parent (D26): the author's print pages travel in the lesson folder as plain pages.**
  No script at all (the application supplies the print button), no outside addresses, no
  inline handlers. Each question on a page is marked with its id. The checker confirms every
  worksheet question appears exactly once, in order, on the student page, and that the
  student page contains no text from `key.json`'s answer fields. The author keeps full
  control of the layout.
- **(b) The application draws the print page from `lesson.json`.** No second copy can exist,
  but the layout becomes the builder's work, which the parent gave to the author.

The on-device worksheet is drawn by the application from `lesson.json` in either case,
because it must send answers to the server.

## 5. The work in parts (one at a time; each needs the parent's word)

| Part | Delivers | Touches the application |
| --- | --- | --- |
| **L1** | This format written out exactly, the checker (`npm run lesson:check <folder>`), the item-type register with marking rules for the first types, and a reading sheet for reviewers | No |
| L2 | The library takes a lesson version as a draft; operator and parent preview (every question with its answer, the game sheet, the print pages); release and withdrawal as today | Yes |
| L3 | The on-device worksheet in the application: server marking, drafts, stop and resume, honest save failures, written work kept for the parent | Yes |
| L4 | Parent's curriculum view and printing at any time | Yes |
| L5 | A connected game draws a lesson's questions | Yes; needs the game go-ahead |

Only L1 is specified below. L2 to L5 get their own deliverables when their turn comes.

## 6. Part L1: acceptance checks

L1 changes nothing under `site/` or `api/` that the running application uses. It adds a
checker and its tests.

| Check | Passes when |
| --- | --- |
| F1 | A complete, well-formed lesson folder is accepted, and the checker says what it read: counts of questions by type, by section, by stage |
| F2 | Each rule of the format has a test folder that breaks only that rule and is refused with a plain sentence naming the place. Removing any one rule from the checker makes a test fail (a removals run, as for the queue and the question repair) |
| F3 | No answer can reach a child: `lesson.json` with any key field is refused; a hint on a check question is refused; a student print page containing an answer field's text is reported |
| F4 | Every question is used at least once and every use points at a question that exists; print order, device order and numbering are the same list |
| F5 | Every item type's marking rule has tests for right, wrong, malformed and every accepted alternative (for example addends in either order), written before the type is allowed |
| F6 | Standards and prerequisites exist in `inputs/standards/`; every question's standard is one the lesson declares; each declared standard has questions in practice and in the mastery check |
| F7 | Theme and game pins name an exact version and hash; "latest" is refused; a lesson whose game does not list one of its item types is refused |
| F8 | The same folder always gives the same identity (one hash over its files); changing one byte changes it |
| F9 | **The reading sheet.** One command prints every question a child could meet, with its answer and where it is used, every member of every pool and family included. It also lists, for a person to read, each practice or check question whose prompt, hint or placeholder contains its own answer. It lists; it does not judge. The parent's rule (questions must make sense and teach) is met by people reading this sheet |
| F10 | `npm test` and every existing suite still pass; the scanner gives 90 or better on the new code with nothing excluded; Codex audits |
| F11 | **Human checkpoint, not mine to pass:** the author converts one real lesson into the format and the checker accepts it; the parent reads its reading sheet |

Test folders for F1 to F8 use invented, plainly labelled test content ("TEST QUESTION 3"),
which the real server will refuse to import, as it refuses test packs today. The builder
writes no curriculum question.

## 7. Decisions needed

**From the parent: all three answered "yes" on 2026-12-08** (recorded as D24, D25, D26)

- **A. A lesson may be released before its game exists.** Adding the game later is a new
  lesson version that each parent approves.
- **B. Print pages: choice (a) in section 4.**
- **C. Clapp is the author on the record.**

**From the author and AG: answered**

- Clapp0008: M1-L04 needs `number-entry`, `multi-field`, `choose-many`, `choose-one` and
  `value-and-written`, all in section 3.4, plus set and range rules and figures (now in 3.4
  and 3.4a). Clapp will make its print pages plain and mark each question with its id when
  the lesson moves to this format.
- Clapp0008 and Clapp0009: the number-words rules (section 3.4), with the parent's answers
  as Clapp reports them.
- AG0052: the first game to connect would be Skybridge Number Forge, using only
  `build-number` and `choose-one`; no `pick-target`. Its stages need ordered segments and a
  scene tag (now in 3.5).
- **Not taken into this plan:** AG's suggestion of optional starting pieces in `build-number`
  (a pile already on the board for take-away questions). It changes the game contract's item
  data (section 9), which the parent agreed as draft 3, so it needs its own small contract
  change and review when a lesson needs it. No Map 1 lesson does.

**Still needed from the parent**

- A direct word that the five number-words rules in section 3.4 are yours.

**From Codex**

- Review of this plan before any of it is built.

## 8. Limits

- This draft was written from the files as they stood on 2026-12-08; the Map 2 packages are
  still under Codex's re-audit and may change.
- The existing seven packages do not fit the proposed shape as they are. Converting them is
  the author's work and makes new versions; the accepted files stay as they are.
- Written work needs a parent review screen, which does not exist. Until L3 defines it,
  `written` answers are kept and shown to the parent and count toward nothing.
- A checker can prove shape and parity. It cannot prove a lesson teaches well.
- Nothing here is approved by anyone yet.
