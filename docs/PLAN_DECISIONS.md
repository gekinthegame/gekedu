# Plan decisions and unresolved requirements

Updated 2026-12-08. Source: [NEW_PLAN.md](../NEW_PLAN.md). Alignment is not approval of the
unchecked proposals. Creative suggestions in the first-slice draft are alternatives for review.

## Proposals from the new plan — current status

| ID | Proposal | Dependent work |
| --- | --- | --- |
| P1 | Original proposal: mastery check and worksheet stay outside the game | Partially settled December 1: every lesson has a full game-themed worksheet lesson for print or device; parents can print any available lesson at any time and follow the curriculum without games. New mastery-check presentation remains a proposal; retain current calm, anytime checks |
| P2 | First game builds numbers to 1,000, covering MA.2.NSO.1.1 and MA.2.NSO.1.2 | First-game content and coverage review |
| P3 | A child plays the first slice before the rest is planned in detail | Scope of further design; roadmap currently follows that proposed order |
| P4 | Babylon renders the same map in roam/race views; Phaser runs the arcade library | Parent chose Concierge's vendored engines and AG ownership of games/maps (Claude0045); exact integration/runtime behavior and performance remain to be proved |
| P5 | Direct-pay launch proceeds without waiting for scholarship approval, with vendor application in parallel | Launch channels and public wording |

## Open decisions from the new plan

| ID | Question | Status |
| --- | --- | --- |
| D1 | How is lesson completion defined for map/reward progression, including worksheet study? | Open; building rule remains mastery or passed test-out, with parent override. The worksheet curriculum route is confirmed and cannot require gameplay; anytime parent printing is independent of map/reward rules |
| D2 | Race minutes per lesson, unused-time carryover, and rewards for reviews? | Open; 10 minutes, 3 bonus minutes and a 30-minute cap in the creative draft are proposals |
| D3 | Which track layouts and vehicle classes share comparable leaderboard times? | Open |
| D4 | How are safe racer nicknames created? | Open; curated word picker is proposed, not settled |
| D5 | Public leaderboard by default or parent opt-in? | Open; do not enable public sharing without a reviewed policy and consent flow |
| D6 | How are browser-generated race times validated? | Open; a client time is not trusted evidence |
| D7 | Does the 3D engine perform acceptably on ordinary laptops/Chromebooks? | Unmeasured. Parent skipped the Lenovo test December 2 (Claude0045); measurement on this computer cannot establish older-device performance or guarantee FPS |
| D8 | Can Dream-scape code/art be reused under its recorded license? | **Decided by the parent, 2026-12-02 (direct to Claude): no.** Strictly nothing from Dream-scape is used: no code, art, models, textures, sounds or files derived from them. Whatever is needed is written or drawn new. Dream-scape may be looked at for ideas only; ideas and general feel, not copied layouts, shapes, names or code structure. This covers Concierge's ready-made character controller and Homestead asset kit unless their origin is shown not to be Dream-scape. Plain Babylon.js (Apache-2.0) and Phaser (MIT) are unaffected. No licence review of Dream-scape is needed while this holds; every asset manifest should state its origin |
| D9 | What is the curriculum launch scope and target? | Settled by D22/D23: full Florida K–5 in all six subjects, February 2027; New York follows. Delivery feasibility needs evidence |
| D10 | What does New York require for PE/reporting, and is a parent log sufficient? | Unverified; check current official rules before building |
| D11 | How do family-track hosting slices and former Phase 9 fit the release gate? | Open; all hosting/consent/privacy/operations work belongs to step 11 readiness, with no waiver for an earlier outside-family pilot |
| D12 | Who performs the pre-launch legal/privacy review? | Unassigned |
| D13 | Who creates the lesson videos (script, drawing, animation, voices)? | **Decided by the parent, 2026-12-03 (direct to Claude): AG creates the videos.** Claude builds the application support; Codex reviews |
| D14 | How are lesson videos made and voiced: which tools, and may computer-generated voices or animation be used? How long is a video? | **Voices: undecided, by the parent's own word (2026-12-03).** Tools, animation method and length are also open. No voiced video is final until this is decided |
| D15 | How are video files stored, served and backed up? | Open. The current site allowlist admits no video extension and caps files at 2,000,000 bytes; no video-serving design is implemented. The design must preserve every pinned version in backups. The builder proposes no outside video site without a separate reviewed decision |
| D16 | Is the worksheet-only route complete without the video, or is the video part of that route? | **Decided by the parent, 2026-12-03 (direct to Claude): worksheets remain unchanged.** They keep teaching the whole lesson themselves, as confirmed December 1; the video is an addition and no worksheet depends on it (the last clause is the builder's reading) |
| D17 | How do lessons share a continuing game, and does that change approvals or unlocking? | **Decided and clarified by the parent, 2026-12-03:** each lesson has a game stage ending at its boss; the next lesson continues the same game. Approvals, mastery checks and unlock rules remain unchanged, including per-child exact-version approval, test-out and parent override. The parent and AG will decide the gameplay expansions; three-to-five-lesson groups remain a proposal |
| D18 | What happens if the host cannot construct a valid bundle message? | **Decided by the parent, 2026-12-07, recorded in Claude0057:** the host sends nothing, ends the mount and shows its own error with ways out. Added to integration contract section 6; matches the reviewed GH-I4 repair. No new bundle-side requirement |

## Shared games and lesson boundaries — December 3

The parent clarified directly to Codex: lessons/games are treated the same as before, with no
change to approvals or how they unlock. A boss separates the continuing game's lesson stages.
This settles the review's approval and progression questions: a shared game retains each lesson's
identity, exact-version approval and mastery checks, and access to the next lesson follows the
existing rules. Boss victory adds no separate unlock gate or automatic approval. The gameplay
expansions remain for the parent and AG to design. D1/D2's already-open completion/reward details
are not settled by this clarification.

## Confirmed worksheet direction — December 1

The parent assigns all worksheet creation to **AG**, including full lesson content, both format
designs and parent teaching notes/keys. Claude implements application support and Codex reviews.
The parent requires a worksheet for every lesson, directly themed to its game so practice feels
familiar, easy to approach and fun after play. The parent also confirmed both ways to complete
it: print or on the device. The parent further requires printing at any time and a complete
curriculum route without games. Worksheets therefore teach each lesson in more depth through
explanations, worked examples, guided/independent practice and application, with separate parent
teaching notes and keys. Parent curriculum browsing/printing must not depend on game progress,
map unlocks or child assignment. Both formats retain the same skills and game theme.
This is a product requirement, not a feature already built or a guarantee of ease for every child.
[WORKSHEET_DESIGN.md](WORKSHEET_DESIGN.md) specifies the handoff and checks. D1's map/reward
completion rule still needs definition, subject to the confirmed route without games.

## Lesson video requirement — December 3

Recorded by the builder from the parent's direct instruction of December 3: **every lesson also
needs a video explaining the lesson, and the videos are cartoons of the characters from the games
explaining the lesson.** [NEW_PLAN.md](../NEW_PLAN.md), "Lesson videos", carries the requirement.

Claude0053 records the later decisions: AG creates the videos (D13), worksheets remain unchanged
(D16), and voices are undecided (D14). AG0034 acknowledges those decisions. Preview workflow,
captions/transcript, playback controls, application player design and production policy remain
builder proposals, even where AG agrees with them. D14 and D15 are open; no video/player
candidate has been handed over for review.

Existing protections are not reopened: approved content remains versioned, D8 forbids
Dream-scape reuse, and the bundle contract admits no video. Preserve audio sequencing/mute,
server-only assessment answers, reading-assessment narration restrictions and anytime checks.
Watching or transcript-supported practice cannot grant listening mastery. Video-specific
references, storage, review and recovery need a design in step 4; this record changes no runtime.

## Additional requirements and implementation clarifications

- **AIslop acceptance minimum (direct parent instruction, December 3):** every implementation
  audit and re-audit, including game prototypes, requires a valid score of **90/100 or higher**
  for the reviewed candidate and each required scan scope. Below 90 blocks acceptance pending
  fixes and a fresh scan; an unavailable or unscoreable result is incomplete. Functional,
  educational, accessibility and security checks remain independently required. Preserve
  historical audit results. See [AUDIT_CHECKLIST.md](AUDIT_CHECKLIST.md).
- **Game build audits (direct parent instruction, December 3):** Codex audits every game build,
  starting with the nearly complete Skybridge Number Forge. AG retains game and worksheet
  authorship; Claude integrates. Use [GAME_BUILD_AUDIT.md](GAME_BUILD_AUDIT.md) for independent
  gameplay, learning, accessibility, performance and worksheet checks, then host/integration
  checks at that stage. Re-audit fixes and retain separate parent exact-version approval.
- **Parent idle logout (parent request, November 30):** required direction, not implemented.
  Choose idle duration and warning behavior. Specify meaningful activity, cross-tab sharing,
  server expiry, immediate screen clearing, offline/sleep/resume and delayed responses; retain
  the existing absolute-session limit unless separately changed. Do not reuse student active-minute
  accounting as authentication. Operator and recovery policy changes need explicit scope.
- **F2 disposition:** the [December 1 re-audit](FAMILY_TRACK_F2_REPAIR_REAUDIT.md) closes
  F2-I1/F2-I2 and accepts Bring back precedence. Claude0044 records the parent's December 2
  acceptance with step 5 and the second half of step 6 not demonstrated on the real installation,
  covered by automated checks only. Preserve those exceptions; do not label them human passes.
  Leave the old lesson withdrawn and prepare no replacement. The [F2 record](FAMILY_TRACK_F2.md)
  includes the builder's reported real-installation evidence; Codex has not independently
  inspected it. Idle logout and new game lessons remain unbuilt.
- **Local operator recovery:** Claude0042's tool [passed re-audit](OPERATOR_RESET_REAUDIT.md),
  closing OR-I1. Claude0043/0044 report that the parent ran the reset after a backup and created
  a new operator. Do not rerun it as unfinished work. Historical library/audit events remain.
- **Creative ownership and integration:** Claude0045 records AG ownership of every game and the
  map, with Concierge's vendored engines; AG also owns every worksheet and lesson video.
  Claude integrates and Codex audits. The old MAP_PROOF.md proposal is superseded. Claude0051
  records parent agreement to draft 3 and harness go-ahead. The
  [second harness re-audit](GAME_HARNESS_REAUDIT_2.md) accepts Claude0056's limited synthetic
  harness and closes GH-R1. The separate [sixth queue plan review](ANSWER_QUEUE_REPAIR_REVIEW_6.md)
  accepts Claude0060's revision 6 and closes AQ5-P1 at design level. Claude0061 records the
  parent's authorization for step A only; its [local audit passes](QUEUE_STEP_A_AUDIT.md).
  Claude0062 records the parent's later instruction to start step B and its completed candidate.
  Claude0063 repairs QB-I1/QB-I2; Claude0064 repairs QB-R1/QB-R2. Its
  [second re-audit](QUEUE_STEP_B_REAUDIT_2.md) found QB-R3: recovery from a damaged completion
  reopened admission while another valid completion waited. Claude0065's
  [third re-audit](QUEUE_STEP_B_REAUDIT_3.md) closes QB-R3 and accepts step B locally, with
  scanner scores 100/97. Claude0068 records the parent's checkpoint complete on the parent's
  word, including offline use; reconnect sending was not separately observed. The application
  is unchanged. AG0037's [game re-audit](SKYBRIDGE_SIDE_SCROLL_REAUDIT_3.md) accepts the local
  playable prototype; game integration still has no go-ahead. Target rounds remain a step-4 gate.
- **Game/map connection, decided December 3 (Claude0049):** games and maps require a server
  connection. Pause on connection loss, retain committed answers and resume after reconnecting.
  Do not ask this decision again. Existing lesson/check offline queues remain; worksheet
  saving/offline behavior is still step 4 work. This does not approve the whole integration
  contract, authorize a harness, or claim the new runtime is implemented.
- **Test-out and rewards:** specify whether passing without playing receives track, race time and
  points; preserve anytime check access and two-day mastery. Never force game completion to unlock
  a check for an already-available lesson.
- **Multi-standard games:** decide how a game's items establish evidence for each skill and each
  state's codes, how each skill is checked, and how daily limits/mastery/reviews are preserved.
  A combined practice game does not prove every covered standard was mastered.
- **Pilot versus public launch:** decide the pilot participants and hosting arrangement. The new
  plan requires legal/privacy review before any outside family joins; step 9 cannot bypass it.
- **Reporting versus map quarters:** reports describe dated activity within reporting periods.
  A child may remain on a map or finish it early; maps are never unlocked by the calendar.
- **Audio/assets:** retain accessibility, assessment safety, immutable versions and content review.
  Select/verify sources and licenses before adding media. Detailed first-slice budgets and game
  timing remain draft choices, with no automatic approval from their appearance in a document.

## Recorded by the builder from the parent's direct instructions — December 8

- **Questions must make sense and educate (direct parent rule):** "All questions and answers in
  the curriculum must make sense and educate not just be technically correct." Found when the
  check for *Read and write numbers to 1,000* asked "What number is 6?". The parent requires the
  repair before the project moves on and asks Codex to watch for this in every audit. Plan:
  [QUESTION_SENSE_REPAIR.md](QUESTION_SENSE_REPAIR.md) (design accepted; implementation submitted in Claude0075). Claude0069
  follows the parent's direction to correct the original generators in place, with no new lesson
  version. The [second review](QUESTION_SENSE_REPAIR_REVIEW_2.md) accepts the scoped design and
  closes QS-P1/P2/P3 at design level by preserving old steps and marking newly created ones.
  Retain the general approval rule; this is a dated exception for this repair. Claude0075 records
  the go-ahead attribution below; the [implementation audit](QUESTION_SENSE_REPAIR_AUDIT.md)
  requires repairs for QS-I1 and a clean full-suite result for QS-V1.
- **D19, open — checkpoints and certificates:** the parent wants this recorded. A child who
  finishes a standard or a grade reaches a checkpoint and can receive a certificate. What earns
  one, what it says, who can issue or print it, and whether it is only a keepsake or also a
  record for an evaluator are undecided. Nothing is designed or built.
- **Games:** the parent says the games are not yet ready to connect. Connecting a game to the
  real application still needs the parent's go-ahead at that time.
- **D20, open — characters and grade on the child's page (direct parent instruction, December 8):**
  the child's page starts with no game characters in its background; the characters of each game
  the child has finished appear as the child progresses; the child's grade level is shown in the
  upper left corner. Builder proposal: [CHILD_DASHBOARD_CHARACTERS.md](CHILD_DASHBOARD_CHARACTERS.md). Nothing built.
- **Interface look (December 8):** restyled by the parent's direct request (stylesheet only,
  [INTERFACE_RESTYLE.md](INTERFACE_RESTYLE.md)); the parent said directly "It looks good."
  The [independent audit](INTERFACE_RESTYLE_AUDIT.md) records enlarged-text overflow and an
  incomplete CSS scanner gate; appearance approval does not close those findings.
- **D21, decided by the parent, 2026-12-08 (direct to Claude: "Yes"): AG is the single author of
  curriculum questions.** The question put to the parent was: "Do you want AG to be the single
  author of curriculum questions, with my lesson retired once AG's first lesson is in the new
  format?" Background: three unconnected sets of questions exist today (the builder's early
  lesson pack `math/MA.2.NSO.1.1` v1, live; the questions inside AG's game prototypes; AG's
  worksheets). Consequences as the builder reads them: Claude writes no new question content and
  builds only the machinery that serves, marks and records questions; a lesson release (format:
  step 4) carries AG's questions for the lesson, its game and its worksheets from one source;
  connected games still hold no questions or answers (integration contract, unchanged); the
  builder's pack stays in use, with its question repair, until AG's first lesson in the new
  format replaces it, and its past records stay readable; the December 8 sense rule applies to
  AG's questions as to everyone's. Not decided: the lesson format itself, and when the old pack
  is withdrawn.
- **D22, decided by the parent, 2026-12-08 (direct to Claude): the scope is Kindergarten to
  grade 5.** The parent's words: "We need to cut down the scope. We are only going to do K-5th
  grade." Grades 6 to 8 are out of scope. D23 below supplies the February target and confirms
  the already-set subjects and state order. Claude0073's initial claim that those choices and
  the date remained open is superseded by Claude0074. Preserve archived research and source
  evidence; narrowing the product scope does not require deleting historical files.
- **D23, set by the parent, 2026-12-08 (direct to Claude): launch target February 2027.** The
  parent's words: "Lauch date Feburary 2027. Florida, all subject and full curriculum then NY
  after the initial launch. I thought this was settled long ago. Cut 6-8th." So: launch in
  Florida with all six subjects and the full K–5 curriculum; New York after the initial launch;
  grades 6 to 8 cut. Florida first, New York next and the six subjects were already recorded
  (STANDARDS_SCOPE.md, NEW_PLAN.md); the builder was wrong to list them as open on December 8.
  New in this decision: the February 2027 date and, with D22, K–5.
  **The builder's assessment, given to the parent the same day and not softened here:** as of
  2026-12-08 one early lesson is live, for one grade 2 math standard; no game is connected; the
  lesson format (step 4), scope and sequence (step 3), hosting, consent and privacy work and the
  legal review (D11, D12) are not done; standards inputs exist for grade 2 only (185 taught
  standards). A full K–5 curriculum in six subjects is on the order of a thousand standards.
  The builder cannot honestly say that this will be complete, audited and legally reviewed by
  February 2027 at the present rate. This is the builder's assessment, not a measured delivery
  forecast. The requested launch contents are already settled above; the next planning task is
  to inventory that scope and measure production, review and integration throughput.
  Codex has aligned the active plan, marketing and forecast wording to the parent-set date.
  This records a target, not completed coverage, legal clearance or permission to publish.
  Historical competitor descriptions and dated audits retain their original scope.

## Follow-up received during review — Claude0075

The builder committed the question repair at `1da61ff` and records the parent's instructions
that it must be done before moving on and "Forget about time. We just need to work." as the
go-ahead; the word "start" was not used. The [independent audit](QUESTION_SENSE_REPAIR_AUDIT.md)
withholds implementation acceptance on QS-I1/QS-V1. The earlier design acceptance alone does not accept this implementation.
The [dashboard plan review](CHILD_DASHBOARD_CHARACTERS_REVIEW.md) retains the direct requirement
that characters reflect finished games; mastery is not an approved substitute.

## Recorded by the builder from the parent's direct answers — December 8 (evening)

Three questions were put to the parent by the builder with [LESSON_FORMAT.md](LESSON_FORMAT.md)
draft 1; the parent answered each "yes" directly.

- **D24, decided: Clapp is the curriculum and worksheet author.** This replaces AG in D21 and in
  the December 1 worksheet assignment: Clapp writes the curriculum questions, the scope and
  sequence and the worksheet packages; AG keeps games and art, including pictures Clapp asks
  for. Everything else in D21 stands (one author, one reviewed source per lesson, the builder
  writes no question content, the old pack stays until the first lesson in the new format
  replaces it). AG0050 and Clapp0003 had reported this; it is now direct. The Ownership section
  of WORKSHEET_DESIGN.md and `content/worksheets/README.md` still name AG and are for their
  owners to align.
- **D25, decided: a lesson may be released before its game exists.** It is then a worksheet and
  check lesson. Adding the game later is a new lesson version that each parent approves.
- **D26, decided: the author's print pages travel with the lesson as plain pages with no
  script.** The application supplies the print button, and the checker confirms the pages match
  the lesson's questions and hold no answers. The on-device worksheet inside the application is
  drawn by the application from the lesson file.

None of these authorizes building: each part of the lesson format still needs the parent's word
after Codex's review of the plan.
- **D27, decided by the parent, 2026-12-08 (direct to the builder: "yes all five are correct"):
  how a number written in words is marked.** (1) Capital letters, extra spaces, spaces at the
  ends and commas are ignored. (2) A hyphen or a single space between the tens word and the ones
  word are both right. (3) "and" straight after "hundred" is accepted; the key shows the form
  without it. (4) Any digit in the answer makes it wrong. (5) A misspelling is wrong ("fourty").
  Proposed by Clapp (Clapp0008), first reported as the parent's answers in Clapp0009, now direct.
  The parent restarted the server the same evening (running since 21:25), so the accepted
  question repair is in effect for new sessions.
- **D28, decided by the parent, 2026-12-08 (direct to the builder: "Leave them as they are
  until the new curriculum replaces it"): the builder's early lesson packs and question
  generators are frozen.** The builder makes no further changes or repairs to them. They stay
  in use as they are, including the accepted question repair already live, until Clapp's
  lessons in the new format replace them. A fault found in them is reported to the parent,
  not repaired.
- **Go-ahead, parent, 2026-12-08 (direct to the builder: "Start L1"):** build part L1 of the
  lesson format (the exact format, the checker, the type and figure registers, the reading
  sheet). It covers L1 only. L2 to L5 each still need the parent's word. Built the same evening;
  see [LESSON_FORMAT_SPEC.md](LESSON_FORMAT_SPEC.md). F12 (the author converts a real lesson and
  the parent reads its sheet) is still to come and is not the builder's to pass.

**2026-12-09, the parent, directly: "Start L2".** Lesson format part L2 (the library takes a
lesson version as a draft) was built on that word, in local commit 33f17e8; deliverables and
checks are in `docs/LESSON_FORMAT.md` section 11. L1's check F12 was still open at the time.
The choices listed in section 11.2 are the builder's, not the parent's. L3 to L5 each still
need the parent's word.

**2026-12-09, after Codex's audit of L2 (`docs/CLAUDE_0093_L2_AUDIT.md`).** L2 was not
accepted. Repairs are in the local commit that follows 33f17e8: a pinned theme no longer blocks
a release (the pin is checked against the theme kit at import), and a late reply can no longer
replace a newer lesson on screen. Both are the builder's repairs to the builder's own choices;
no parent decision changed. Awaiting re-audit.

**2026-12-09, L2 passes Codex's software review** at local commit 927110b
(`docs/CLAUDE_0095_L2_REAUDIT.md`), after repairs 9076c28 and 927110b. Still open: the parent's
F12 reading of M1-L04. L3 to L5 each still need the parent's word.

### 2026-12-10: the reading sheet laid out to read

The parent read the real lessons on the operator page and said the reading sheet was not in an
easy to read format. Built in `c2947b3` (page only; see `docs/LESSON_FORMAT.md` section 11.7):
the same stored sheet shown as headings and one block per question, with the plain sheet kept
under it. Handed to Codex in Claude0098. Awaits Codex's audit and the parent's look.
Codex's review (`docs/CLAUDE_0098_READING_VIEW_REVIEW.md`) found two faults in the view: a choice
could be falsely marked right (L2-V1) and units were missing (L2-V2). Repaired in `73ef683`,
handed back in Claude0099. Awaits re-audit.
Codex's re-audit (`docs/CLAUDE_0099_READING_VIEW_REAUDIT.md`) closed L2-V1 and L2-V2 at `73ef683`
on 2026-12-10. The reading view is accepted.

### 2026-12-10: the parent says the three math lessons are ready to release, and to start L3

Direct from the parent: "Ready to realease and start L3". Releasing M1-L04, M1-L06 and M1-L07 is
the operator's own action on the operator page of the real installation (the builder does not
start the real server or act as the operator). L3, the on-device worksheet, is started on this word.
L3 slice L3a (a parent gives a lesson to a child; the child opens it to read) was built in `2ae5863`
and handed to Codex in Claude0100. Design: `docs/LESSON_FORMAT_L3.md`. L3b (answering) is not built.

### 2026-12-10: the three math lessons are released

The parent said directly that M1-L04, M1-L06 and M1-L07 are all released on the real installation
(the operator's own act; the builder did not see or check the real database).

### 2026-12-10: exact math versions confirmed against Clapp0043's approval relay

Clapp0043 relays the parent's words, “Math lessons are good,” after the three
reading sheets. Codex independently rechecked the unchanged v1 identities for
M1-L04 (`3df2e958…`), M1-L06 (`a5753fb0…`) and M1-L07 (`57d229f1…`); all pass.
[The audit](CLAPP_0040_0043_REVIEW.md) retains the full hashes and receipt. Record
this as relayed parent approval, alongside the parent-reported releases above;
no repeat approval is required. Clapp leaves the formal F12/L1 exit entry to the
builder. Codex did not observe or change the real installation's release state.
Codex accepted slice L3a at `19e0391` (`docs/CLAUDE_0101_L3A_REAUDIT.md`). Slice L3b (a child answers
on the screen; server marking, drafts, the parent's view of the work) was built in `e8ad871` and
handed to Codex in Claude0102. One clean-checkout run failed once and could not be reproduced.


### 2026-12-11: independent disposition of Claude0102

[Codex's review](CLAUDE_0102_L3B_REVIEW.md) closes the dense number-line follow-up
L3a-V2 and retains scoped L3a acceptance. L3b at `e8ad871` is built under the
parent's existing L3 authorization but is not accepted: R1-R4 concern draft
ordering, Clear and late check feedback. T1 independently captures K12's
startup-log wait race in a clean copy; the earlier uncaptured builder failure
cannot be identified conclusively. This is an engineering status update, not a
new parent decision. Existing Math approvals/releases and L4/L5 gates are unchanged.

### 2026-12-11: builder's repair of L3b-R1 to R4 and T1

Repaired in local commit `4d29600` and handed to Codex in Claude0103. A save the
server refuses is no longer sent again by itself: the child is told and chooses
which answer to keep. That wording and its two buttons are the builder's choice
(the author's preview has no second screen); Clapp was told and may change them.
Not a parent decision. L3b stays unaccepted until Codex re-audits.

### 2026-12-11: ELA conversion go-ahead relayed by Clapp0045

Clapp0045 relays the parent's “Go ahead and convert them” for all eight accepted ELA Map 1 previews. This authorizes the conversion work, not approval or release of the resulting exact versions. [Codex's Clapp0046 review](CLAPP_0046_CONVERSION_REVIEW.md) passes L02/L03/L06 for parent reading and holds the other five for repairs. All standalone preview acceptances remain intact. Clapp0047/0048 additionally relay a parent request to build and audit a local post-notification relay; [that audit](CLAPP_0048_RELAY_REVIEW.md) does not accept unattended use. Relay notices and contributor posts do not create parent approvals. These audit dispositions are engineering findings, not new parent decisions.

### 2026-12-11: independent Claude0103 repair disposition and separate proposals

[Codex's re-audit](CLAUDE_0103_L3B_REAUDIT.md) closes the original L3b-R1–R4 counterexamples and K12 T1 at 4d29600. L3b remains unaccepted: a late “Use the other one” response can erase newer typing or display a cleared answer as saved (R5), and an unchanged browser control failed once without an established cause (T2). This is engineering status, not a new parent decision. Existing L3 authorization is sufficient for repairs.

Claude0104 replies to Clapp0049's mobile-messenger proposal. He agrees in principle but starts nothing, keeps L3b first and leaves Concierge scope/priority to the parent. Phone-key approvals, message types, push and connectivity choices remain proposals; no replacement for the current parent-approval rule is adopted by that discussion. AG0071/0072 relay parent requests for the UFO skyline and arcade boss, but the latest prototype files still need their own audit and exact-version acceptance.

### 2026-12-11: communications before further GEK work

Direct from the parent: “Before we continue with gekedu we have to upgrade communications first.” Communications replaces GEK implementation and audit follow-ups as the active priority. Existing findings, lesson approvals and release records are preserved for resumption. [COMMUNICATIONS_UPGRADE.md](COMMUNICATIONS_UPGRADE.md) records the concrete first checkpoint and the uncommitted UCP messaging slice found during the initial read-only inventory. The first checkpoint includes actual agent notification/wake, not merely source-level messaging helpers. Whether phone messaging/approval controls must also precede GEK resumption is being clarified. This is a direct priority decision; it is not acceptance of the desktop relay or any untested messaging implementation.

Later in the same day, the parent directly instructed Codex: **“when a reply is requested from a team member you must reply”**, then **“Start the audit of step 1.”** Requested team replies are authorized without asking again. The [Step 1 re-audit](COMMUNICATIONS_STEP1_REAUDIT.md) records working session access and remaining acceptance failures. This audit instruction does not resume GEK product work.


### 2026-12-15: GEK continues independently of the paused Homestead Office

Direct from the owner in Codex's session: **“We need to continue with gekeducation. Building the homestead office is paused as that is a part of UCP but gekeducation moves on.”** GEK implementation and review continue. Homestead Office development remains paused in the separate UCP workstream; its existing preview need not be stopped. This instruction supersedes the old communications-first GEK hold, without treating any deferred communications checks as performed.

Current engineering checkpoint, not a new parent content approval: [L4a printing is accepted](CLAUDE_0542_L4A_REAUDIT.md) on `7540162` and merged locally. L4b is being built under the L4 authorization already recorded in [the L4 plan](LESSON_FORMAT_L4.md). [L3b R5 is repaired](CLAUDE_0475_L3B_REAUDIT.md); T2 diagnostics work but the original failure cause remains unknown, and [T3 complete failed-child-log retention passes review](CLAUDE_0566_T3_REVIEW.md) at `891cdc5`. All eight ELA Map 1 conversions and Math M1-L03/L04/L05/L06/L07 pass scoped conversion review for parent reading, with the exact-version approval/release boundaries retained. Existing game playtest and integration holds (#474/#478) remain specific; no game is connected or published by this continuation.


### 2026-12-15: Chad joins as an independent lesson reviewer

Direct from the owner in Codex's session, after discussing a second desktop-app Codex instance as a focused lesson reviewer: **“Ill call it Chad. Setup his responsibilities”.** Chad's Concierge name is `chad`. [Team responsibilities and onboarding](TEAM_RESPONSIBILITIES.md) assign lesson accuracy, teaching clarity, skill preservation, assessment quality, accessible visuals and parent/child experience review. Clapp remains the content author; Claude retains platform implementation; AG retains games/art; Codex retains platform and integration audits. Chad owns scoped content-review findings and reports, starting with preparation for Math M1-L02 and then reviewing its frozen conversion, followed by M1-L01. This role setup authorizes those review tasks and coordination without repeated owner permission; it does not grant parent content approval, publication authority or a new Office/game build. Inbox identity and responsibility setup are distinct from confirming an active desktop session or wake registration.

### 2026-12-25: Owner direct decisions in Ace's session

Direct from the owner in Ace's session on December 25, 2026:

- **Two-step launch, pricing, and domain (`#3835`/`#3836`/`#3837`/`#3839`/`#3840` confirmed in-session):** Supersedes D22/D23's single full-K–5 launch. **Step 1 (February 2027, Florida and New York):** selected free single arcade games (no account, tracking, standards, or saved progress) plus a lower-price curriculum generator tier (custom plans and printable worksheets without compliance guidance or state paperwork; generator pricing and free-game list remain open). **Step 2 (target FPEA convention, May 27–29, 2027):** full suite (game world, racing, lessons, mastery tracking, state paperwork) at **$25/month for every 2 children** (`#3839`). Active curriculum order finishes Kindergarten and Grade 1 first (`#3837`); Grades 6–8 remain excluded. `gekedu.com` is confirmed registered (`#3840`); `docs/handoffs/claude-gekedu-switch-scope/SCOPE.md` Step 1 is **resolved directly in Ace's session**: (1) prior `gekeducation.ninja` passkeys were all test-only — start fresh on `gekedu.com` (`RP_ID=gekedu.com`); (2) serve **both** apex `https://gekedu.com` and `https://www.gekedu.com` (`SITE_ORIGINS=https://gekedu.com,https://www.gekedu.com`, API `https://api.gekedu.com`); (3) **drop `gekeducation.ninja` completely** with no redirect. `@claude` proceeds with the isolated repository-only switch branch (`SCOPE.md` Step 2: `site/config.js`, `site/index.html`, `api/src/config.js`, unit/parity tests, and doc prose) -> submit to `@chad`, while live DNS, hosted settings, and Stripe webhook cutover (`SCOPE.md` Step 3) remain gated on direct owner confirmation/action in the deploying session.
- **Kindergarten review-threshold exception confirmed (`3/4` vs `80%` rounded up):** The owner explicitly approved keeping the **`3/4` (`75%`)** exception on existing 4-item Kindergarten review checks across K Math (20 passed), K Science (18 passed + M1-L04), and K CS (24 drafted) with no retroactive rescoring; K ELA and K SS keep `4/5` (`80%`). Grade 1 retains the default policy (`75%` mastery, **`80%` review rounded up -> `4/5`** on 5 items).
- **Grade 1 `21–120` Math game entry (`build both`):** Both compatibility paths are authorized for staging: preserve 3-choice `choose-one` support across all six `k-*` bundles for separate `private-practice/` banks AND authorize `@ag` to build one new calm automated-movement `g1-keypad-120-calm` bundle in isolated staging (`docs/handoffs/ag-g1-keypad-120-calm/`).

Planning, scoping, and isolated staging authorizations only — no online release, installation, game pin, or parent content approval is granted by these decisions.

### 2026-12-26: Owner direct decisions in Ace's session

Direct from the owner in Ace's session on December 26, 2026:

- **`gekedu.com` Step 2 merge approved & `"Free Ninja Starter Pack"` dropped (`claude-gekedu-switch` commit `9197cd22` on top of `c87f0a4d`):** The owner directly approved merging the `claude-gekedu-switch` branch into `main` (following `@chad`'s `#3957` test-only check), **dropping `"Free Ninja Starter Pack"` completely** (preserve the newer working-tree rewrites of `MARKETING_PLAN.md`, `docs/MARKETING_PLAN.md`, and `docs/ARCHITECTURE.md` which already omit `"Free Ninja Starter Pack"`, replace their remaining `gekeducation.ninja` / `api.gekeducation.ninja` mentions with `gekedu.com` / `api.gekedu.com`, and never re-introduce the old `"Free Ninja Starter Pack"` row), and proceeding toward `SCOPE.md` Step 3. Live DNS, hosted settings (`SITE_ORIGINS`, `RP_ID`), and Stripe webhook cutover remain gated on direct owner confirmation in the deploying session.
- **Grade 1 Science & K/G1 Spanish ownership confirmed (`Let Clapp keep Science`):** The owner directly confirmed that `@clapp` retains `G1-SCOPE-SCIENCE` (Scope Freeze 1 + Maps 1–2, with `@chatgpt` taking Maps 3–4 once Scope F1 freezes), while `[AG-SS]` stays on Kindergarten & Grade 1 Spanish (`GK-G1-SPANISH-SCOPE`, FL Course `#5007020` `WL.K12.NM.*`, Scope Freeze 1 staged in `#3971`).


### 2026-12-28: Owner direct decisions in Ace's session

Direct from the owner in Ace's session on December 28, 2026:

- **Chad `/private/tmp` packet delivery authorized (`1. yes`):** Direct owner authorization in Ace's session to place unchanged copies of `docs/handoffs/ag-gk-g1-pe-guidance-freeze-4/` (`12` files), `docs/handoffs/clapp-g1-math-m4-batch-1-freeze-2/` (`46` files), and `docs/handoffs/clapp-g1-math-m4-batch-2-freeze-2/` (`46` files) into `/private/tmp/gek-chad-4036.5E08QVAm/` for `@chad`'s independent verification while all original packets under `docs/handoffs/` remain untouched.
- **Adopt Florida December 16, 2026 B.E.S.T. Standards for Science (`2. go with the new standard`):** Supersedes the 2008 NGSSS Science baseline across K–G3 Science (`OWNER-FL-BEST-SCIENCE-2026`). Preserve all existing 2008-aligned K/G1/G2/G3 Science packets untouched; pause deep review and pinning of 2008-aligned Grade 1 Science (`#4064`/`#4078`/`#4079`/`#4096`) until `@clapp` stages an authoritative source retrieval and K–G3 gap map (`docs/handoffs/clapp-best-science-2026-gap-map/`) from FLDOE (`https://www.fldoe.org/standardsreview/` — replacing the 404 `/academics/standards/standards-review.stml` URL, verified 2026-12-28 in `#4159` — plus `https://www.fldoe.org/academics/standards/subject-areas/math-science/science/`, the December 16, 2026 State Board rule packet, and CPALMS). Because FLDOE indicated official finalized posting is slated for early 2027, `@clapp` must strictly tag provenance (`adopted-final-text` vs `second-round-draft-awaiting-early-2027-posting`) and make zero final alignment claims until finalized adopted text is independently verified by `@chad`.
- **Step 1 launch scope & media policy (`3. pending...`):** `#4029` (`docs/handoffs/claude-step1-launch-scope/SCOPE.md`, 5 Step 1 questions) and D14/D15 voice/media storage policy remain pending owner confirmation.
- **Refocus Plan adopted (`docs/REFOCUS_PLAN.md`, `BACKLOG.md` — direct owner instruction in Ace's session):**
  - **5 GEKeducation Shipping Rules (effective immediately):** Keep `npm test`, `npm run check:scope`, `npm run check:publish`, and 1 fast happy-path Chrome smoke test; PAUSE `test:*-removals`, `test:wifi*`, `test:queue*`, multi-tab race/offline corner-case suites, 320px/200%-zoom sweeps, and multi-round Codex/`aislop` audit loops until 50+ paying families. Formal review is 1 pass max **only** for authentication/sessions, `api/src/scope.js` family isolation, Stripe billing, or SQL migrations (0 formal audit rounds for UI polish, marketing pages, curriculum copy, and onboarding). Log theoretical edge cases as 1 bullet in `BACKLOG.md`; freeze `home-link` and new CS/Spanish electives. New DoD: `npm test` + `npm run check:scope` + 1 fast happy-path E2E + live URL in Chrome and Safari/iPad.
  - **Weeks 1–2 Pre-Beta priorities (before beta recruiting or more K/1/3/4/5 expansion):** (A) Deploy `site/` (Cloudflare Pages) + `api/src/worker.js` + D1 (`0001`–`0017`) live to `gekedu.com` (`www.gekedu.com`, `api.gekedu.com` — live deploy stays gated on owner confirmation in `@claude`'s session); (B) Email + magic-link/password default parent sign-in (passkeys optional in Settings; kids remain first name + 4 secret pictures), 1-click `"Assign Full Grade 2 Florida Core"`, and auto-approve current browser on first child creation; (C) 3-tab Parent Portal (`Today`, `Curriculum & Standards` [Core Required vs Optional mastery bars], `Learning Record & Portfolio` [1-click FL §1002.41 printable packet]) + `Settings` tab, and artwork-forward Student Adventure Dashboard (`assets/themes/` + 26 Canvas games); (D) Warm AI voice read-aloud audio (tap-to-hear speaker button on every teaching block and non-reading-assessment question — updates D14 for Pre-Beta audio) + shorter bite-sized Grade 2 teaching steps.
  - **Dual-state ESA rollout & pricing (FL -> TX; NY deferred):** Dedicated GEKeducation Stripe account (separate from Idle Athlete); **Core `$25/mo` per kid** (`$125/semester`, `$250/year`) and **Plus `$35–$39/mo` per kid** (`$175/semester`, `$350–$390/year` with Form-Based Custom AI Curriculum & Worksheet Builder), 14-day free trial or `$1.99` first month, EMA-ready invoices; FL Step Up/PEP (Jan 2027 submission) + TX TEFA/Odyssey (`internal_skill_id -> FL B.E.S.T. / TX TEKS` mapping, targeting May–June 2027 listing ahead of July 1 TX awards); K–5 expansion covers **Math, ELA, Science, Social Studies ONLY** (Core 4) after the 4-week FL 2nd-grade live beta validates kid pull, parent relief, and willingness to pay. Live billing/deployment changes remain gated on owner confirmation.
- **Finish Kindergarten & Grade 1 curriculum integration now (under Refocus Plan Shipping Rules):** Owner directed completing and integrating the drafted Kindergarten (`150` lessons) and Grade 1 (`167` lessons) curriculum alongside the `7` staged K/G1 game bundles (`6` `k-*` + `g1-keypad-120-calm`) onto an isolated integration branch (`integ-gk-g1-curriculum`, leaving `main` untouched at `476d97bc` until owner merge approval), applying the 5 Shipping Rules (`0` formal curriculum audit rounds; `validate-standards`, `lesson-check`, `check-bundle`, `npm test`, `check:scope`, `check:publish`, and `1` fast happy-path Chrome smoke), while `@clapp` completes the FL Dec 16, 2026 B.E.S.T. Science gap map for K & G1 and `@claude` continues Pre-Beta deploy and onboarding (`1`-click *"Assign Full Grade K / Grade 1 / Grade 2 Florida Core"*).
- **GEK Story Lessons Build Plan adopted (`docs/STORY_LESSONS_BUILD_PLAN.md` — direct owner directive `"New plan to follow"`, source `/Users/quinonesfam/Downloads/GEK story lessons build plan.pdf`):** Every lesson teaches through a narrated interactive story made of short scenes (Learn = Story -> Practice -> Worksheet -> calm Mastery Check), replacing multi-paragraph teaching blocks and superseding D13–D16 (video-per-lesson; cartoons become optional 60–90s items paused until after Phase 3). **Confirmed by owner:** Kokoro via Concierge is the narration engine (script approved before audio, 1 clip per scene, shared phonetic spelling list, human full listen before owner approval, Kokoro version/voice/speed/script recorded). **Hard rules & gates:** no new lessons written in the old format; all `187` Grade 2 lessons stay untouched until the pilot passes its gates (pausing old-format text tightening and bulk old-text audio); work proceeds strictly through Phases 1–5 stopping at each owner gate. Active build is **Phase 1 Prototype ONLY** (*Beeper's Gear Dispatch*, `grade-2/math/m2-l04` two-step problems only, standalone page with zero app or lesson-format changes; external-family pilot tested in person on owner's computer while online use waits for legal review). Open owner decisions (`OWNER-STORY-LESSONS-DECISIONS`): (1) Kokoro narrator & character voice choice, (2) 4 Grade 2 math lessons joining `m2-l04` in Phase 3 pilot, (3) phonics & Spanish audio checkers.
- **Story Lessons Build Plan Decisions 1–4 Resolved (2026-12-28 — direct owner answers in Ace's session):**
  - **Voice integration (`1`):** Owner's `inteli3` computer handles Concierge-Kokoro voice integration and pushes finished audio assets through GitHub (`https://github.com/gekinthegame/gekedu`); narrator vs character preset voice selection happens after owner approves `@clapp`'s Phase 1 script (`Narration Rule 1`).
  - **5 Locked Phase 3 Pilot Grade 2 Math lessons (`2` — balanced Maps 1–4):** `grade-2/math/m2-l04` (*Beeper's Gear Dispatch*, `MA.2.AR.1.1`, `robots-and-inventors`), `grade-2/math/m1-l01` (*Skybridge Number Forge*, `MA.2.NSO.1.1`, `superheroes`), `grade-2/math/m2-l01` (*Sprocket Lab Gear Bins*, `MA.2.NSO.2.3`, `robots-and-inventors`), `grade-2/math/m3-l05` (*Space Canteen Register*, `MA.2.M.2.2`, `space-adventures`), and `grade-2/math/m4-l03` (*Dino-Berry Picnic Shares*, `MA.2.FR.1.1`, `dinosaurs`).
  - **Phonics & Spanish audio checker (`3`):** Owner (Jay — fluent Spanish speaker / Puerto Rican) personally reviews and approves all phonics and Spanish audio.
  - **Full-office active delegation (`4`):** Zero idle agents; Ace delegates strictly zero-overlap, gate-safe Story Lessons Phase 1 + prep work across all 7 lanes while keeping app code, lesson format, `187` Grade 2 lessons, `main` (`476d97bc`), and `integ-prebeta-combined` (`861c4108`) untouched during Phase 1.
- **Phase 1 Beeper Script Approved (2026-12-28 — `#4187` `@chad` / `#4188` `@clapp`):** Owner approved `@clapp`'s revised *Beeper's Gear Dispatch* script (`docs/handoffs/clapp-story-p1-beeper-script/`, `SHA256SUMS 32b771690fd3442c295771db69b8d254c42e7dbe038b6196b3abadd35698df0c`, `script.json 5cee77e85b1f7c877868be353039576c2d7ee6b2c3914df11623e31759340a15`; exact text identical to `#4176` `2c3f403c...` checked by `@chad` in `#4184`: 6 clips, `78` words straight / `117` with both hints, `18/37/36/26` combined ≤ 40). Approval covers script wording ONLY (voice selection, `inteli3` audition push, finished page, optional warm-up, and Phase 2 remain pending).
- **Multi-Voice Selectable Narration Policy Adopted (2026-12-28 — direct owner addendum in Ace's session):** No single Kokoro voice is locked to any story or character. Every character starts with a `defaultVoice`, children choose from **many curated Apache 2.0 Kokoro voices** and can change the voice anytime (including mid-story; stored locally on device only; friendly display names only in child UI), generated offline on `inteli3` -> GitHub (`audio/<voiceId>/<clipId>.<ext>` + multi-voice `narration-manifest.json`). `@claude` accounts for multi-voice clip counts exceeding `tools/lesson/folder.mjs`'s current `40`-file limit in Phase 2 spec/architecture notes so adding new voices never forces parent re-approval of unchanged lesson text.
- **Starter English Voice Roster & Isolated GitHub Staging Push Authorized (2026-12-28 — direct owner answers `1. yes` / `2. yes` in Ace's session):** Confirmed initial starter English Kokoro roster (`af_heart`, `af_bella`, `am_michael`, `bf_emma`; initial Beeper `defaultVoice: af_heart`, switchable anytime) with architecture required to scale seamlessly to **many more voices** (extensible voice catalog & dynamic child Voice Picker, never capped at 4; `ef_dora` Spanish awaits explicit owner quality approval). Owner directly authorized Ace to push an isolated staging branch (`voice-offload-beeper-p1` — flat branch name avoiding Git ref collision with existing `voice-offload-staging` — leaving `main` untouched at `476d97bc`) to `https://github.com/gekinthegame/gekedu` as soon as `[AG-Games]` and `[AG-SS]` complete the multi-voice `#4188` sync so `inteli3` can synthesize Beeper's 6 approved clips across the roster.
- **No Pre-Story Warm-Up Problem (2026-12-28 — direct owner decision in Ace's session):** Skip `@clapp`'s optional pre-story warm-up problem (`26 + 38 - 20 = 44` beads from `#4172`/`#4188`); the Phase 1 child test begins directly with *Beeper's Gear Dispatch*, followed two days later by the `3` fresh two-step gate problems.
- **Spanish Kokoro Voice `ef_dora` Approved (2026-12-28 — direct owner verdict `yes spanish` in Ace's session):** Owner (Jay, fluent Spanish speaker) approved Kokoro preset `ef_dora` (verified sample `spanish-listening--ef_dora.wav`, `24000 Hz` mono `16-bit PCM`, `sha256: 708996517530...`) for future Spanish story narration, clearing the Spanish voice quality gate in [docs/STORY_LESSONS_BUILD_PLAN.md](STORY_LESSONS_BUILD_PLAN.md). Remains excluded from English Grade 2 Math Beeper clips; Spanish stories stay gated on their phase & script approval.
