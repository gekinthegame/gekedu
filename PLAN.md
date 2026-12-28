# GEK Education — Games as the Curriculum: Build Plan

Updated: 2026-12-25 (owner-confirmed two-step launch, pricing, and domain updates). Product direction: [NEW_PLAN.md](NEW_PLAN.md).

**Current priority — GEK Education continues; Homestead Office development is paused.** The owner confirmed this directly to Codex on December 15: “We need to continue with gekeducation. Building the homestead office is paused as that is a part of UCP but gekeducation moves on.” Office/UCP work does not block GEK. Communications follow-ups stay in [their deferred list](docs/COMMUNICATIONS_OPEN_ITEMS.md).

**Team:** [Responsibilities and Chad's onboarding](docs/TEAM_RESPONSIBILITIES.md). Chad (`chad` in Concierge) handles independent lesson-quality and parent/child experience reviews, starting with Math M1-L02, then M1-L01. Clapp remains the content author; Codex retains platform and integration audits.

The local platform is at accepted **L4a printing**, commit `754016283871b849725ca19b3d14ae633e587e8c` ([acceptance](docs/CLAUDE_0542_L4A_REAUDIT.md)). Main now includes the accepted T3 logging repair at `891cdc5`, independently verified after #571. **L4b, the parent curriculum view, is accepted at f1fffd2 and merged locally at 551bbda.** The [consolidated implementation review](docs/CLAUDE_0623_L4B_REVIEW.md) retains the curriculum and extracted-screen checks by source identity. Chad's [#651 repair review](docs/reviews/chad/L4B_P1_F1FFFD2.md) closes L4B-P1a/P1b after 30 cleanup trials and six timer checks. Codex verified the report, all 74 evidence files and unchanged application/helper identities. Codex verified the merge identity and six evidence files; Claude's post-merge logs show 639 unit/API passes, 10 curriculum browser steps and passing scope/publishability checks. [L3b-T3 log retention passes review](docs/CLAUDE_0566_T3_REVIEW.md) at `891cdc5`; the separate historical T2 cause remains unknown and R5 is repaired. Clapp continues lesson conversions: 16 lessons now pass their scoped reviews for parent reading (eight ELA and eight Math). Chad's final delegated reviews pass [Math M1-L01](docs/reviews/chad/MATH_M1_L01_REVIEW.md) at ae4e6058 and the math/teaching of [Math M2-L01](docs/reviews/chad/MATH_M2_L01_REVIEW.md) at 229a584a. M2-L01's theme binding remains unresolved; shared worksheet CSS findings SITE-MATH-1/2 are assigned to AG. Exact parent approval/release remains separate. Game audits/integration remain on the specific owner playtest hold recorded in #474/#478 until a new post-playtest handoff; general GEK continuation does not silently lift that hold.

GEK Education is being built as a homeschool game world: six subjects, four connected maps per
subject, lesson games at buildings and areas, and racing earned through learning. Grade 2 comes
first. The reusable library targets 25 arcade game styles, added as lessons need them. The 19
worlds supply settings, characters and art; they are not a list of 19 separate games to build.

## 1. Authority and current status

The user requested document alignment with NEW_PLAN.md on December 1. The parent then confirmed a game-themed worksheet for every lesson,
available in print and on the device as a complete curriculum route without games; parents can
print any available lesson at any time. Remaining proposals and open decisions are unresolved. This file translates its build order into checkpoints;
it records the parent's February 2027 launch target without treating that target as completed work or approval to publish. It does not approve a first-game draft or claim new implementation.
See [the document map](docs/PLAN_ALIGNMENT.md) for document roles and historical references.

**Launch scope (updated 2026-12-25, owner-confirmed `#3835`/`#3836`/`#3837`/`#3839`/`#3840`, superseding single-step D22/D23):** Two-step launch, with active curriculum work finishing Kindergarten and Grade 1 first (`#3837`; Grades 6–8 remain excluded; full K–5 remains the multi-step scope). **Step 1 (target February 2027, Florida and New York):** selected free single arcade games (no account, no tracking, no standards, no saved progress) plus a lower-price curriculum generator tier (custom lesson plans and printable worksheets for a parent's child, with no compliance guidance and no state paperwork; generator pricing and the free-game list remain open). **Step 2 (target FPEA convention, May 27–29, 2027):** full suite (game world, racing, lessons, mastery tracking, state paperwork) at **$25/month for every 2 children** (`#3839`). **Domain:** `gekedu.com` is confirmed registered (`#3840`; scoped in [claude-gekedu-switch-scope/SCOPE.md](docs/handoffs/claude-gekedu-switch-scope/SCOPE.md)): serve both `https://gekedu.com` and `https://www.gekedu.com` (`RP_ID=gekedu.com`, API `https://api.gekedu.com`), start fresh on passkeys (all prior `gekeducation.ninja` passkeys were test-only), and drop `gekeducation.ninja` completely with no redirect. Delivery feasibility remains unverified; coverage, audits, hosting and consent/privacy/legal gates still apply. D24, confirmed directly in Claude0079, transfers curriculum and worksheets from AG to Clapp; the coordinator roster and worksheet ownership records are aligned. AG keeps games/art; Claude builds serving/grading/record machinery. No online release is authorized by this target.

| Area | Current evidence and next action |
| --- | --- |
| Math M1-L02 compose/decompose conversion | Clapp's #614 repair at identity 0d8e8a5f… passes for parent reading: [technical re-audit](docs/CLAPP_0614_TECHNICAL_REAUDIT.md) covers reproduction, marking, API persistence, 39 preceding print files unchanged and code scores 92/93; [Chad's #621 content and print review](docs/reviews/chad/MATH_M1_L02_REVIEW.md) closes C55-1/2/3 and inspects every page of both repaired PDF pairs. Original live-browser evidence stays with the [8c985c47 review](docs/CLAPP_0055_TECHNICAL_REVIEW.md). The separate browser-signup investigation is assigned to AG. No parent approval or release |
| Foundation, one plain math lesson, open mastery check | Historical local acceptance in [Phase 1](docs/PHASE_1.md), [Phase 2a](docs/PHASE_2A.md), and [slice 0](docs/PHASE_2B_SLICE_0_FINAL_REAUDIT.md); preserve their protections |
| Multi-family accounts (F1) | [Accepted locally](docs/FAMILY_TRACK_ACCEPTANCE.md) November 24; hosting and public joining remain unverified |
| Lesson library and per-child approvals (F2) | Repairs and reset tool passed independent re-audit. Parent accepted F2 December 2, as recorded in Claude0044, with step 5 and the second half of step 6 covered by automated checks only. Claude records upgrade/reset/withdrawal; Codex has not independently repeated the real-data checks. Leave the old lesson withdrawn; [full disposition](docs/FAMILY_TRACK_F2.md#the-parents-demonstration-2026-12-02-recorded-by-the-builder) |
| Maps, racing, new game lesson format, playable approval preview | Claude0056's repair [passes local acceptance for the limited synthetic harness](docs/GAME_HARNESS_REAUDIT_2.md), closing GH-R1. The queue plan revision 6 is accepted, and Claude0061's [step A refactor passes local audit](docs/QUEUE_STEP_A_AUDIT.md). Claude0065's [third step B re-audit passes locally](docs/QUEUE_STEP_B_REAUDIT_3.md), closing QB-R3 with earlier repairs intact. Claude0068 records the parent's checkpoint complete on the parent's word, including offline use; reconnect sending was not separately observed. Claude0057 records the parent-approved host-message contract clarification. AG owns games/maps; Claude integrates. Target rounds wait for step 4. No real integration acceptance |
| Question quality repair | Direct parent rule: every question must make sense and educate. Claude0069 revision 3 [passes design review](docs/QUESTION_SENSE_REPAIR_REVIEW_2.md) for the scoped repair; QS-P1/P2/P3 closed at design level by preserving existing steps and marking newly created steps. Claude0076 [passes independent re-audit](docs/CLAUDE_0076_REAUDIT.md), closing QS-I1/QS-V1: 266 unit/API tests and all 67 harness checks pass; scanner 99/96. This accepts the scoped question repair, not real game integration |
| Game #2 playable prototype | [AG0037 re-audit](docs/SKYBRIDGE_SIDE_SCROLL_REAUDIT_3.md) accepts its frozen local prototype and closes split-build/replay findings, scores 94/94/90. [Current source check](docs/AG_0072_POST_CHECK.md) finds the Number Forge runtime has since changed; that historical acceptance does not accept the present build. Current gameplay audit, exact-version parent approval and integration remain separate |
| Game #1 Quarry Sandbag prototype | [Clapp0007 re-audit](docs/CLAPP_0005_0007_REVIEW.md) closes QG-R4; the scoped worksheet repair passes with QG-R3/R5 intact, all 27 legacy tasks migrated, and scanner 93/93/91. [AG0060 scoped review](docs/AG_0060_REVIEW.md) closes the later HTML/hash and 20px-label discrepancy. Its new generator has two repetition findings, AG60-R1/R2; one million generated waves pass numeric invariants, ten Calm Mode waves pass grading/replay, and scanner scopes score 94/100. Generator acceptance and the full Game #1 audit remain incomplete; [December 11 source check](docs/AG_0072_POST_CHECK.md) finds both current runtime and HTML changed since AG0060, without establishing repair closure |
| Game #3 UFO Skyline Defense | [AG0071–0072 post/source check](docs/AG_0072_POST_CHECK.md): eight posted source/art hashes match. Skyline UFO redesign and five-bar arcade mothership boss are delivered as prototypes; behavior, Calm completion and 7,000-item checks are AG-reported. Full gameplay/learning/accessibility/performance and integration audit remain pending |
| M1-L03 plot, compare and order worksheet | [Clapp0054 review](docs/CLAPP_0054_REVIEW.md) passes for parent reading; [#582 wording re-audit](docs/CLAPP_0582_TEXT_REAUDIT.md) closes C54-N1/N2 at identity f3b64071…. Prior checks of 14 worksheet tasks, 16 check items, 2,000 draws and actual grading/save/reload remain applicable. Original 7/6-page PDF review is retained; revised guide pagination was not rerun. Parent approval/release and L5 assessment delivery are separate |
| M1-L04 rounding worksheet | [Clapp0012 standalone acceptance](docs/CLAPP_0012_REAUDIT.md) retained. [Clapp0029 re-audit](docs/CLAPP_0029_REAUDIT.md) closes F12-C1/U1: 38 correct keys, guaranteed endpoint coverage, 2,000 draws, exact print regeneration and true phone reflow pass; template scanner 91/92. Conversion accepted; [Clapp0043](docs/CLAPP_0040_0043_REVIEW.md) relays parent approval of unchanged v1 (3df2e958…). The decision log records parent-reported real release; release state was not independently observed |
| M1-L05 mental 10/100 worksheet | [#530 re-audit](docs/CLAPP_0530_TEXT_REAUDIT.md) closes C53-A1 and passes the conversion for parent reading at identity 41b1562f…. Four-field equations work through real grading/save/reload; corrected explanations teach crossings between tens and hundreds. Parent approval/release remains separate |
| M1-L06 facts-within-20 worksheet | [Clapp0012 standalone preview acceptance](docs/CLAPP_0012_REAUDIT.md) retained. [Clapp0031 conversion review](docs/CLAPP_0031_0033_REVIEW.md) passes for parent reading: 42 keys, 2,000 draws, all four declared pools represented, exact 548-line reading sheet, ten-frame accessibility, phone reflow and 5/5-page PDFs. Shared template scanner 91/92. [Clapp0043](docs/CLAPP_0040_0043_REVIEW.md) relays parent approval of unchanged v1 (a5753fb0…); real release is parent-reported in the decision log, not independently observed |
| M1-L07 even/odd worksheet | [Clapp0034 re-audit](docs/CLAPP_0034_0036_REVIEW.md) closes C33-S1: corrected distractor is 16 = 12 + 4; all addends in eight equation choices are within 12. Conversion accepted for parent review at identity 57d229f1…: 34 keys, 2,000 draws, exact 476-line sheet and unchanged/reproducible prints pass. Standalone preview acceptance retained. [Clapp0043](docs/CLAPP_0040_0043_REVIEW.md) relays approval of this unchanged v1; real release is parent-reported in the decision log, not independently observed |
| ELA M1-L01 vowel-team worksheet | [Clapp0052 re-audit](docs/CLAPP_0052_REAUDIT.md) closes C46-A1/A2 and passes the conversion for parent reading. All worksheet teaching/tasks are preserved; rare EA and non-sliding OU are represented in the checks. Exact-version parent approval, release and assessment delivery remain separate |
| ELA M1-L02 syllable worksheet | [Standalone preview acceptance](docs/CLAPP_0029_REAUDIT.md) retained unchanged. [Clapp0046 L1 conversion review](docs/CLAPP_0046_CONVERSION_REVIEW.md): Conversion passes for parent reading. All 14 worksheet items and teaching preserved. Parent conversion go-ahead relayed in Clapp0045; exact-version parent approval, release and assessment delivery remain separate |
| ELA M1-L03 affixes and silent letters | [Standalone preview acceptance](docs/CLAPP_0037_0039_REVIEW.md) retained unchanged. [Clapp0046 L1 conversion review](docs/CLAPP_0046_CONVERSION_REVIEW.md): Conversion passes for parent reading. All 14 worksheet items and teaching preserved. Parent conversion go-ahead relayed in Clapp0045; exact-version parent approval, release and assessment delivery remain separate |
| ELA M1-L04 read-aloud mission | [Clapp0052](docs/CLAPP_0052_REAUDIT.md) closes phone overflow; [#500](docs/CLAPP_0500_PRINT_REAUDIT.md) closes the checklist page split C52-P1. Conversion passes for parent reading at identity e942d09f…; oral fluency remains parent-observed. Parent approval/release remains separate |
| ELA M1-L05 context clues | [Clapp0052 re-audit](docs/CLAPP_0052_REAUDIT.md) closes C46-A2 and passes the conversion for parent reading. Reference lookup is reachable in review; the mixed draw does not guarantee a lookup task in every sitting. Parent approval/release and assessment delivery remain separate |
| ELA M1-L06 story elements | [Standalone preview acceptance](docs/CLAPP_0044_REAUDIT.md) retained unchanged. [Clapp0046 L1 conversion review](docs/CLAPP_0046_CONVERSION_REVIEW.md): Conversion passes for parent reading; future checks must supply the story passage. All 14 worksheet items and teaching preserved. Parent conversion go-ahead relayed in Clapp0045; exact-version parent approval, release and assessment delivery remain separate |
| ELA M1-L07 character perspectives | [Clapp0052 re-audit](docs/CLAPP_0052_REAUDIT.md) closes C46-A3 and passes the conversion for parent reading; replacement checks avoid the reported repeated worksheet reasoning. Parent approval/release and assessment delivery remain separate |
| ELA M1-L08 printing | [Clapp0052](docs/CLAPP_0052_REAUDIT.md) closes phone overflow; [#500](docs/CLAPP_0500_PRINT_REAUDIT.md) preserves the pass at the superseding identity cf038ae4…. Physical handwriting remains parent-observed. Parent approval/release remains separate |
| Lesson format step 4 / L1 | [Draft 4 design accepted](docs/LESSON_FORMAT_REVIEW_4.md); [Claude0091 software accepted](docs/CLAUDE_0091_L1_REAUDIT.md), all recorded L1 code findings closed. [Clapp0029 conversion](docs/CLAPP_0029_REAUDIT.md) accepted for F12 preparation, with 38 correct keys and repaired coverage/phone layout. [Clapp0043](docs/CLAPP_0040_0043_REVIEW.md) relays parent approval of the exact F12 version and the two other math conversions; the formal F12/L1 exit entry remains for the builder to record. The decision log records all three real releases on the parent's word, without independent database observation. Point names A/I are disallowed; every point mention needs a valid placement sentence. D24–D28 and the early-pack/generator freeze stand |
| Lesson format L2 library | [Claude0095 re-audit](docs/CLAUDE_0095_L2_REAUDIT.md): scoped software review accepted at 927110b. L2-R1 closed; L2-P1/I1/S1 closures retained. Seven invalid theme files are isolated while healthy lessons import/release; real-content reading and six response-order cases pass. Fresh base/clean tests 563, L2 removals 42 with two controls, browser steps 92; separate scanner scopes 99/99/90. Parent F12 and L3–L5 remain separate |
| Lesson reading-page layout | [Claude0099 re-audit](docs/CLAUDE_0099_READING_VIEW_REAUDIT.md): scoped update accepted at 73ef683; L2-V1/V2 closed. Choice marks match actual keys in both ambiguity cases and units stay beside their answers. All 114 real questions, mobile/enlarged-text and keyboard checks pass; base/clean tests 570 each, browser steps 96, L2 removals 42, plus both focused regression checks. Native scanner scopes 99/98/99; supplemental four-test-file scope 99. Parent F12 and L3–L5 stay separate |
| Lesson format L3a child worksheets | [Claude0101 re-audit](docs/CLAUDE_0101_L3A_REAUDIT.md) accepts the scoped slice at 19e0391 and closes L3a-R1/C1/V1. [Claude0102 review](docs/CLAUDE_0102_L3B_REVIEW.md) closes dense-label L3a-V2: 22/101 labels remain 12.75px at 320px without page overflow; figure scanner 98. Prior L1/L2 and scoped L3a acceptances stand |
| Lesson format L3b answering and records | [#475 re-audit](docs/CLAUDE_0475_L3B_REAUDIT.md) at a4c4a2e closes R5: late conflict-choice replies no longer replace newer typing/Clear/choices. T2 diagnostics pass, but the historical save-failure cause remains unknown. [T3 complete failed-child-log retention passes review](docs/CLAUDE_0566_T3_REVIEW.md) at 891cdc5; independent forced-output probes cover both failure paths. This is scoped repair acceptance, not unqualified L3b acceptance; existing authorization covers follow-ups |
| Lesson format L4a printing / L4b curriculum view | [#542 acceptance](docs/CLAUDE_0542_L4A_REAUDIT.md) accepts L4a on 7540162; main was verified at that commit. R1–R5 and the scanner gate are closed. All 24 current print pages pass screen/print-media checks; the owner’s trial print remains unverified. L4b is accepted at f1fffd2 under the existing L4 authorization and merged locally at 551bbda; [review checks](docs/LESSON_FORMAT_L4B_REVIEW_CHECKS.md) accompany the builder’s specification. L5 remains outside the game go-ahead |
| Other Grade 2 subject scope drafts | [Clapp0022 re-audit](docs/CLAPP_0022_REAUDIT.md): 160 draft lessons across ELA, science, social studies, computer science and Spanish, covering 158 unique retained benchmarks. ELA has 28 lessons/26 benchmarks, with eight lessons in Map 1; C21-D1's introduction correction is closed. All six AG pairing revisions and the ELA opinion/evidence move are applied; coverage, part ordering and generated documents pass structural checks. Pedagogical review, accuracy-review themes and lesson conversion remain pending; no whole-curriculum approval |
| Communications and Office dependency | Communications is a separate UCP workstream; the owner directed GEK to resume (#446) and directly confirmed that Office development is paused while GEK continues. [Deferred communications items](docs/COMMUNICATIONS_OPEN_ITEMS.md) retain unperformed checks. Historical relay audits do not impose a new GEK work hold |
| Lesson videos | Required for every lesson: cartoons with the game's characters explaining it. AG creates them; Claude builds application support; Codex reviews (Claude0052/0053, acknowledged by AG0034). Voices, production method, length and storage remain open. Worksheets stay unchanged. No video/player candidate reviewed |
| Art | 19 world kits are drafts. Existing game art is reusable source material subject to fit, version and parent review; packaging is not student-use approval |
| Evidence, portfolio, state paperwork, hosted service | Planned; not represented as available |
| Parent idle logout | Requested by the parent November 30; not built. Current default is an absolute 8-hour parent session, not an inactivity limit; timeout duration and warning policy remain open |

## 2. How we will build

1. Work through the numbered steps below in order. Write the current step's deliverables and
   acceptance checks before coding; do not implement the whole roadmap in one pass.
2. Preserve existing family data, approved content, pinned historical sessions and asset versions.
   Use synthetic families for engineering checks and preserve a compatible rollback before migrations.
3. Exercise actual API, database, browser, offline/reconnect and device boundaries. Follow the
   [audit checklist](docs/AUDIT_CHECKLIST.md); passing routine tests never closes a reproduced defect.
4. Record automated evidence, human observations, limitations and next work. An unperformed check
   stays pending; local evidence is not hosted acceptance.
5. Parent approval of exact content versions and real-child observations are separate human gates.
   The first-slice playtest is step 6, before the broader pilot in step 9. The playtest-first policy
   is also listed as a proposal in NEW_PLAN.md; do not infer its confirmation from this sequence.
6. Open decisions block only the implementation that depends on them. Drafts and performance
   prototypes may use explicitly labeled assumptions; they cannot silently become product rules.
7. Publication, public joining, billing and disclosure of family records require their actual
   operational and consent gates. A Concierge preview or a successful file check is not a deployment.

## 3. Product requirements

### Maps and progression

- Six taught subjects: math, ELA, science, social studies, computer science and Spanish.
- Four connected maps per subject, using four different worlds from the drafted catalogue:
  24 maps per grade. The quarter labels organize curriculum; calendar dates never unlock maps.
- Buildings/areas launch lessons. Branches provide other places to work; earlier maps remain
  available for review. Each standard needs a prerequisite-aware assignment in the scope and sequence.
- A next building unlocks on mastery or a passed test-out; the parent can unlock any building.
  The next map requires completion of every lesson on the current map, with a parent override.
  The meaning of completion and its relationship to rewards still need a decision.
- The mastery check remains available before playing a lesson. No worksheet, game, reward or map
  animation may gate an already-available lesson's check. Passing can make learning steps optional;
  mastery still requires passes on two different school days.

### Lessons, assessment and access

- Lesson games teach through tutorial levels and fading help; build mechanics suit understanding,
  target mechanics suit recognition, and separate question-for-upgrade mechanics are used sparingly.
- Several consecutive lessons share one continuing game. Each lesson has its own game stage,
  ending at a boss, and the next lesson expands the game. The parent confirmed December 3 that
  approvals, mastery checks and unlock rules remain unchanged: each lesson retains per-child,
  exact-version approval and existing mastery/test-out/parent-override access. Bosses mark lesson
  boundaries; they introduce no additional unlock requirement. The parent and AG decide how
  each game expands; the proposed three-to-five-lesson grouping remains unconfirmed.
- Every fast game has a turn-based calm version with no timers or motion and equivalent learning
  and rewards. Retain keyboard/click alternatives, readable text, large controls and optional audio.
- The server grades every submitted answer and retains wrong attempts and retries. First attempts
  determine assessment scores. Browser game scores, movement and race results never earn mastery.
- Calm checks and reviews retain neutral feedback and server-only answers. The current math check
  has ten questions, one answer per question, an 80% pass threshold, two new checks per school day,
  and mastery on two separate school days. Reviews follow 1, 3, 7, 14, then 30-day intervals.
- The new mastery-check presentation remains a proposal. Preserve current calm, anytime checks.
- Every lesson includes a reviewed worksheet, printable or completable on the device, with a
  separate parent answer key. Carry the game's world, characters, objects and learning actions
  into familiar learning, with enough explanation, worked examples, guided and independent
  practice to teach the whole lesson without playing. Both formats cover the same skills; device
  work saves and resumes. Parents can print any available lesson at any time from a curriculum
  sequence, independent of games, map locks or child assignments. See [worksheet requirements](docs/WORKSHEET_DESIGN.md).
  Worksheet completion alone does not grant mastery; evidence capture follows the appropriate workflow.
- Every lesson also has a cartoon video in which the game's characters explain the lesson.
  AG creates the videos; Claude builds application support; Codex reviews. Voices, tools,
  animation method, length and storage/serving/backup remain open (D14/D15). Preview workflow,
  captions/transcript and player controls are proposals in [the video plan](NEW_PLAN.md#lesson-videos-the-characters-explain-the-lesson).
  Worksheets retain complete instruction in both formats and anytime parent printing. Preserve
  mute/audio sequencing, assessment confidentiality and anytime checks; watching cannot grant
  mastery. Videos remain outside game/map bundles under the existing integration contract.
- No live AI talks to children. No zombies, blood, or shooting at people, monsters or villains;
  target-game answers are numbers, colors, shapes or words.
- Within lessons, the strongest feedback follows correct learning acts, strongest on first tries;
  navigation gets small feedback and guessing quickly is not rewarded. NEW_PLAN.md permits a wrong
  hit to have a temporary consequence inside the round. Previously earned progress/rewards remain.
  This replaces the old blanket requirement that every miss leave every round meter unchanged.
- Exact-version parent approval remains per child, after a playable preview and one-page game sheet
  showing standards, interactions, grading and examples. An operator release is not parent approval.
- Preserve family isolation, offline queues, immutable attempts, atomic/idempotent completion,
  retirement/withdrawal behavior, version pinning and recovery. [Contracts](docs/CONTRACTS.md) and
  [regression checks](docs/REGRESSION_CHECKS.md) distinguish built behavior from future extensions.
- New games/maps require a server connection (parent decision, December 3). Pause on loss,
  preserve committed answers and resume on reconnect. Existing lesson/check offline queues stay;
  worksheet saving/offline rules remain step 4's. The new runtime is not built yet.

### Roaming, racing and rewards

- Roaming is a brain break. Racing is an intentional separate mode on the same roads and scenery,
  viewed from behind the racer. Both are excluded from learning minutes and the learning record.
- Start with a small closed loop. Each newly completed lesson adds a branch that loops back;
  completed track and earned vehicles are kept. Completion awards set race time and upgrade points.
- Points buy vehicle speed, turning, acceleration and defenses. Vehicles have upgrade ceilings;
  later maps unlock vehicles with higher ceilings. Replays may improve vehicles to their ceiling,
  but cannot advance maps, add track or unlock new vehicles. Hovering vehicles follow the same paths.
- Racing may use full sound/motion; the lesson-only feedback restriction does not apply there.
  Preserve mute and reduced-motion accessibility. No random rewards or loss for stopping/missing days.
- Computer opponents only. Other students appear as recorded leaderboard times, never live racers.
  Nicknames exclude real names and only parents can change them after initial creation. Nickname
  entry method, sharing defaults, comparable race classes and trustworthy times remain open.
- Oil slick, road spikes and superhorn are the decided defenses. Other world-themed gadgets in
  NEW_PLAN.md are ideas, not a required first-slice inventory.
- Reward amounts, unused time, review rewards, completion triggers and test-out reward treatment
  need an explicit contract before production rewards are implemented.

### Worlds, audio and records

- Reuse original world art only after fit and exact-version review. Historical/cultural content
  needs named peoples, places and periods, respectful portrayal and recorded accuracy review before
  release. No child/family information belongs in art, public assets or coordination handoffs.
- Pin the full dependency set: lesson, game code, engine, map/world, assets, audio and grading
  versions. New content gets new versions; missing or altered files pause with recovery, not fallback
  to another version. Preserve pinned historical content and real bytes in backups.
- Optional narration and effects remain separately controllable from essential listening audio.
  One sequencer prevents overlapping/stale playback. Reading assessments do not narrate passages;
  muted/broken essential stimuli pause without consuming attempts or awarding listening mastery.
- PE has no taught lessons, games or mastery. It has grade-level guidance and a parent activity log
  for the portfolio. Keep old source rows and records; removing PE from taught scope is not deletion.
- State-independent skills map to versioned state codes. Reports use dated work and actual files,
  exclude roaming/racing, distinguish parent-entered activity, and never fabricate historic learning.
  Four curricular maps do not imply a child finishes one per reporting quarter.

## 4. Build order and exit evidence

These are planning gates, not completed results. Detailed later steps wait for the first slice's evidence.

| Step | Deliverable | Exit evidence / dependency |
| --- | --- | --- |
| 1 | Finish F2 library transition | Parent accepted December 2 with recorded demonstration exceptions; preserve independent repair audits and builder's real-installation report. Do not mark omitted human checks passed or prepare a replacement old-format lesson |
| 2 | Prove a small 3D map and race view | AG creates the map/games; Claude integrates. Claude0056's limited synthetic harness and Claude0061's step A refactor are accepted locally. The queue plan is accepted; Claude0065's authorized step B candidate [passes local re-audit](docs/QUEUE_STEP_B_REAUDIT_3.md); Claude0068 records the parent's checkpoint complete on the parent's word. Claude0076’s scoped question repair passes independent re-audit; game integration has no go-ahead. Measure this computer; parent skipped Lenovo testing, so older-device performance stays unmeasured. Record engine provenance and actual CSP behavior; no guaranteed FPS claim |
| 3 | Review the K–5 scope and sequence, starting with Grade 2 | Assign the current 185 Grade 2 taught standards, then source and review remaining Florida K–5 coverage across all six subjects. Map skills, prerequisites, quarters/maps, lessons, worksheets and assessments. Keep habits separate and PE as guidance/logging. Grade 2 inputs alone do not establish launch coverage |
| 4 | Define the game lesson format | Reviewed versioned schema, grading rules, level/session mapping, multi-standard assessment rules, dependency manifest, playable preview, game sheet, standalone printable/on-device worksheet lesson, anytime parent printing, separate parent teaching notes/key, save/resume rules and migration path; define video references/review after dependent choices are settled, with captions/transcript still proposed; resolve progression/reward choices |
| 5 | Build the first math slice | Part of one map, one lesson game with its complete worksheet lesson in both formats and anytime parent access, explaining video after dependent decisions, starter loop and one vehicle; calm mode, authenticated assets, review/approval, queue/resume, server grading, rewards and clock separation tested |
| 6 | Playtest and revise | Observe whether the child asks to continue and passes the calm check the next school day. Observe worksheet instruction/practice without prior gameplay or video, and separately whether the child follows the video explanation. Record actual observations; do not convert one child's result into an efficacy claim |
| 7 | Complete Grade 2 math | Four maps; add reusable arcade styles as needed, review each lesson and preserve earlier-map reviews |
| 8 | Evidence and portfolio | Writing/photos/recordings, review queue, PE parent log, dated records and export with actual files; redo, private access and complete backup/restore checks |
| 9 | Small pilot | Real devices and sessions; learning/engagement observations and record checks. Any outside-family participation first needs the privacy, consent, legal and hosting prerequisites described in step 11 |
| 10 | Complete Kindergarten and Grade 1 first, then remaining K–5 | Finish Kindergarten and Grade 1 first (`#3837`), then the remaining K–5 grades across all six subjects with reviewed lessons, worksheets, assessments and required videos. Verify complete coverage before full-suite Step 2; essential listening and culture review remain required |
| 11 | Step 1 launch (FL and NY), target February 2027 | Selected free single arcade games and lower-price curriculum generator tier; still requires verified hosting, public sign-up with parental consent, billing, private storage, operations and lawyer review before outside families join. The mapping of legacy F3–F5 versus Phase 9 remains an explicit open decision |
| 12 | Step 2 full suite (target FPEA May 27–29, 2027) and further states | Full game world, racing, lessons, mastery tracking and state paperwork at `$25/month for every 2 children` (`#3839`); validate each state's skill mappings and paperwork rules beyond FL and NY. Grades 6–8 remain excluded |

The parent-set target is a two-step launch (February 2027 FL and NY Step 1 free arcade + curriculum generator; May 27–29, 2027 FPEA Step 2 full suite at $25/month for every 2 children; finishing Kindergarten and Grade 1 first, superseding D22/D23's single full-K–5 launch). It is a delivery target, not proof that the work or readiness gates are complete. The first lesson, engine combination,
playtest-first policy and direct-pay/vendor timing remain the proposals listed in NEW_PLAN.md.
The [first-slice creative draft](FIRST_SLICE_GAME_AND_MAP_DESIGN.md) does not close those decisions.

## 5. Standards and rollout

Counts below are a planning subset of the November 22 source snapshot, not a new live standards
verification or proof that the state's entire curriculum is covered.

| Subject | Taught standards | Computer-graded candidates | Parent-reviewed | Hands-on |
| --- | --- | --- | --- | --- |
| Math | 27 | 27 | 0 | 0 |
| ELA | 26 | 14 | 12 | 0 |
| Science | 30 | 15 | 0 | 15 |
| Social studies | 29 | 28 | 1 | 0 |
| Computer science | 31 | 26 | 4 | 1 |
| Spanish | 42 | 21 | 18 | 3 |
| Total | 185 | 131 | 35 | 19 |

The retained snapshot has 249 rows: 185 taught standards + 20 habits + 44 PE reference rows.
[Standards scope](docs/STANDARDS_SCOPE.md) explains the difference and retains the source report's
uncertainties. Spanish's proficiency mapping and each grading classification still need review.

Florida is first, with Polk County first for the parent records portal. Keep district home education
and PEP scholarship routes distinct. New York follows with its own verified standards and paperwork
rules; PE obligations and whether a parent log suffices remain unverified. North Carolina is a later
candidate, not a committed third launch. Rules and current official sources must be checked before
implementation; this document is a product plan, not a compliance determination.

GEK produces parent records and packets. It does not register families or perform the annual legal
evaluation. Scholarship eligibility/vendor approval is not established. Pricing, launch channels and
forecasts remain proposals in [marketing](MARKETING_PLAN.md) and [forecast](MARKET_VALIDATION_AND_FORECAST.md).

## 6. Immediate work and decisions

Claude0043/0044 record the parent's recovery, withdrawal and F2 acceptance with two explicit
demonstration exceptions. The [F2 record](docs/FAMILY_TRACK_F2.md) preserves those limits; the
independent repair/reset audits remain valid. No repeat demonstration or replacement withdrawn
lesson is required by this plan. Codex has not independently inspected the real migration/backup.

Claude0060's [queue plan revision 6 is accepted](docs/ANSWER_QUEUE_REPAIR_REVIEW_6.md).
Claude0061 records the parent's direct authorization for step A only; the resulting
[behavior-neutral refactor is accepted locally](docs/QUEUE_STEP_A_AUDIT.md). Independent checks
passed 232 tests, 82 browser steps and the clean-copy check; AIslop scores are 99 for the main
scope and 92 for the separately scanned mutation runner. Claude0062 records the parent's
authorization and completed step B candidate. The [first audit](docs/QUEUE_STEP_B_AUDIT.md)
found QB-I1/QB-I2. Claude0063 repaired those examples; Claude0064 repairs the subsequent
QB-R1/QB-R2 completion findings. Its [second re-audit](docs/QUEUE_STEP_B_REAUDIT_2.md) reproduces
QB-R3: recovering from a damaged completion admitted an answer despite another valid completion
waiting. Claude0065 repairs this ordering defect and clarifies the plan. Its
[third re-audit accepts step B locally](docs/QUEUE_STEP_B_REAUDIT_3.md), with independent real-API
probes, suites, focused removals and scanner scores 100/97 passing.
The [second harness re-audit](docs/GAME_HARNESS_REAUDIT_2.md)
accepts the limited synthetic harness, closes GH-R1 and records 67 checks plus AIslop scores of
99/100 for the harness and 100/100 for the stand-in. No repeat harness authorization is needed.
Claude0057 records parent agreement to the contract's host-message validation rule.
Step A and step B are accepted locally at their audited scopes. Claude0068 records the parent's
checkpoint complete on the parent's word, including offline use; reconnect sending was not
separately observed. Real game integration remains a later gate and has no go-ahead.
Target rounds wait for step 4. The connection requirement is decided and should not be asked again.
AG owns games, the map, art and lesson videos; Clapp owns curriculum and worksheets (D24); Claude integrates; Codex audits. The older Claude map-proof
plan is superseded. D8 forbids Dream-scape reuse; Lenovo testing was skipped, with no older-device
performance claim. The parent reported the side-scroller finished on December 8; its
[three-chapter audit](docs/SKYBRIDGE_SIDE_SCROLL_AUDIT.md) and [AG0037 re-audit](docs/SKYBRIDGE_SIDE_SCROLL_REAUDIT_3.md)
accept the local playable prototype after closing SSR2-01/02; scanner scopes pass at 94/94/90.
Exact hashes are recorded. Parent exact-version approval remains separate, and the parent says
the games are not ready to connect.
Old G-series queue order
does not mandate new runtime games.

**Game build audits, confirmed December 3:** Codex independently audits every game build,
starting with AG and the parent's Skybridge Number Forge. Follow the
[game audit procedure](docs/GAME_BUILD_AUDIT.md): review the playable candidate and worksheet
alignment, report defects to AG/Claude and recheck fixes. Prototype review can proceed alongside
the harness work; integration and parent exact-version approval remain separate gates.
The parent requires **AIslop scores of 90/100 or higher** for all implementation audits and
re-audits, including game prototypes. Scores below 90 block acceptance; missing or unscoreable
results remain incomplete. Functional and security checks must also pass. See the
[audit acceptance rule](docs/AUDIT_CHECKLIST.md).

**Question meaning, direct parent rule December 8:** every question and answer must make sense
and educate, beyond technical correctness. Read generated and written lesson/check/game/worksheet
questions, including edge cases, narration, pictures and actual answer actions. Claude0069's
in-place generator repair [passes scoped design review](docs/QUESTION_SENSE_REPAIR_REVIEW_2.md):
existing steps remain identical; genuinely new steps use a persisted seed marker for corrected
generation. No second generator registration or lesson version. Retain the general approval
rule and the review's implementation checks. Claude0076 closes QS-I1/QS-V1 in the
[independent re-audit](docs/CLAUDE_0076_REAUDIT.md). The required repair checkpoint is locally
complete; later build steps retain their own authorization and acceptance gates. D19, standard/grade checkpoints and certificates, remains an open design decision.

**Worksheet ownership, confirmed by the parent (D24):** Clapp creates every worksheet, including complete
lesson content, printable layouts, on-device interaction designs and separate parent teaching
notes/answer keys. Claude builds the curriculum access, printing, interactive controls and
save/resume support; Codex reviews skill coverage, format consistency and implementation checks.
Create/review the first lesson pair before scaling through the curriculum; ownership does not
skip the current build gates or parent exact-version approval. See [worksheet design](docs/WORKSHEET_DESIGN.md).

The parent's idle-logout requirement is recorded in [the decision register](docs/PLAN_DECISIONS.md):
select a duration/warning policy and specify server enforcement, clearing across parent tabs, sleep,
offline and late-reply behavior before implementation. It is distinct from F2-I1 and is not claimed
as an existing F2 acceptance check or a completed feature.

The [decision register](docs/PLAN_DECISIONS.md) retains the five original proposal IDs and twelve
decision IDs; D8 is settled and D7 remains unmeasured after the Lenovo test was skipped.
P1 is partially settled by the parent's worksheet direction: every lesson has a
standalone worksheet lesson for print or on-device completion, with anytime parent printing and
no game prerequisite for following the curriculum. Mastery-check presentation and the other
proposals remain unresolved; documentation changes do not settle those choices.
