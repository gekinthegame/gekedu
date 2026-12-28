# GEK Education: New Plan (Games as the Curriculum)

Dec 1, 2026 · @Jay

## The plan in brief

GEK Education becomes a game world that is the curriculum. Each subject is a world the child roams, each lesson is a place on that world's map that starts a game, and when a parent approves a lesson they approve a game. A calm check outside the game proves the child learned the skill.

Finishing lessons grows a racetrack on the map and unlocks vehicles, so learning is the only way to make the racing better. Families can also follow the same curriculum entirely through worksheets, without playing games. Every lesson also has a cartoon video in which the game's characters explain the lesson.

The product is sold to homeschool families, built around each state's standards, and produces the family's records as the child plays. It launches open to all families, in Florida first, then New York, then other states with large homeschool populations. PE is no longer taught; it becomes guidance plus a parent log.

**Parent decisions, December 8:** the launch target is **February 2027**, with the **full K–5 curriculum in all six subjects for Florida**. New York follows the initial launch. Grades 6–8 are out of scope. This is the requested delivery target; completed coverage and release readiness still require evidence. AG is the single author of curriculum questions; Claude builds the machinery that serves, grades and records them. The new lesson format must give lessons, games and worksheets one reviewed question source, with assessment keys kept server-side. See D21–D23 in [PLAN_DECISIONS.md](docs/PLAN_DECISIONS.md).

The accounts, family separation, lesson library, server grading, mastery rules and backups already built stay as they are. The lesson format, the approval screen and the whole game structure are rebuilt.

**Document alignment, December 1:** at the parent's request, [PLAN.md](PLAN.md) and the active
supporting documents now follow this direction. [PLAN_ALIGNMENT.md](docs/PLAN_ALIGNMENT.md)
indexes the active guides and historical evidence. The remaining proposals and open decisions below remain
unconfirmed; the parent subsequently confirmed the worksheet requirement described below. Earlier document versions are preserved separately.
The parent's November 30 idle-logout request is tracked in [PLAN_DECISIONS.md](docs/PLAN_DECISIONS.md).

## The maps

Each subject is one game for the whole school year, played across four connected maps.

- **Four maps per subject.** One per quarter of the school year, so a grade has 24 maps across six subjects.
- **Each map uses a different world.** The four maps of a subject draw on four of the 19 drafted worlds.
- **Each map holds one quarter of the subject's standards.** For Grade 2 math that is about 7 of the 27 teachable standards per map.
- **Buildings and areas are lessons.** Entering one starts its game.
- **Maps have branches.** A child stuck on one lesson has somewhere else to go.
- **Maps connect.** When a new map unlocks it joins the earlier ones, and earlier maps stay open for reviews.

Unlock rules:

- **Next building.** Unlocks on mastery or a passed test-out. A parent can unlock any building.
- **Next map.** For the student it unlocks by progress only, never by the calendar. Every lesson on the current map must be completed. Only the parent can unlock it early.

The maps need a scope and sequence: every standard assigned to a quarter, in an order that respects prerequisites. That document does not exist yet.

## The lesson games

Every lesson is a game, and the games use genres children already play.

- **25 arcade games.** One library of game styles, reused across lessons with different content and worlds.
- **Several lessons in a row share one game** (parent decision, December 3). Each lesson occupies a distinct game stage, ending at its boss; the next lesson continues and expands the same game. This replaces the earlier emphasis on a different game for every lesson and is intended to speed game production. The parent will work out with AG how each game expands.
- **Approvals and unlocking stay the same** (parent clarification, December 3). The boss marks the boundary between lesson stages. Each lesson keeps its existing per-child, exact-version approval, mastery checks and unlock rules, including test-out and parent override. Continuing the same game carries those rules into the next lesson; beating a boss does not introduce a new approval or unlock rule.
- **Maps still mix game styles.** A map holds more than one game, each covering a run of lessons.
- **Answers are the targets.** In tower defense and target games the child shoots the odd numbers, or defends the tower from certain colors or numbers. A child can also solve a problem to earn an upgrade.
- **Content limits.** No zombies, no blood, and no shooting at people, monsters or villains. Targets are numbers, colors, shapes and words.
- **A wrong hit costs something inside the round,** such as letting an enemy through. It never takes away anything already earned.
- **Every fast game has a calm version.** Turn-based, with no timers or motion.
- **The server grades every answer.** Each attempt is saved, including wrong ones and retries.
- **Games and maps require a server connection** (parent decision, December 3; Claude0049).
  Pause when it drops, retain committed answers and continue when it returns. Existing
  lesson/check offline queues stay unchanged; worksheet saving/offline rules remain step 4 work.
- **No random rewards,** and nothing is lost by stopping or by missing a day.

Each game style suits a different kind of standard:

| Game style | Best for | Grade 2 examples |
| --- | --- | --- |
| Fast target games, where answers are targets | Standards that ask for speed and recognition | Odd and even numbers, addition facts to 20, sight words, Spanish vocabulary |
| Build games, where the child constructs the answer | Standards that ask for understanding | Place value, fractions, arrays, measurement |
| Solve a problem to earn an upgrade | Mixed review inside a longer game | Used sparingly, since the problem sits beside the game instead of inside it |

The aim is a child who asks to play again because the game is good, not one who feels they cannot stop.

## Worksheets: a full curriculum path, with or without games

**Confirmed by the parent, December 1:** every lesson includes an in-depth worksheet, printable
or completable on the device. Parents can print any lesson worksheet available to their account
at any time, including before a child starts or plays anything. Provide a parent curriculum view
ordered by subject and lesson sequence; printing must not depend on game progress, map unlocks,
child assignment or worksheet completion. Keep the parent answer key separate.

A family can follow the curriculum through worksheets alone. Each worksheet teaches the lesson:
a clear goal, short explanation, vocabulary or diagrams as needed, step-by-step worked examples,
guided practice, independent questions and an application or explanation task. Include parent
teaching notes and all necessary directions/materials. Add instructional depth, not repetitive
busywork. Hands-on and spoken missions still need their real activities and parent observation.

The theme stays tied directly to the game: the same world, characters, objects, language and
ways of solving problems. For children who play first, this makes practice familiar and fun.
For children who skip the game, the worksheet explains everything needed without referring them
back to gameplay. Both formats cover the same skills and support the same lesson sequence.
Print works in black and white; device work saves and resumes. Parents preview both with the
exact lesson version. Checks remain available independently; worksheet completion does not
itself grant mastery. Game/racing reward policy remains open and must not gate worksheet access.

**Worksheet creator: Antigravity (AG).** AG creates all worksheet lesson content, print layouts,
on-device interaction designs, parent teaching notes and answer keys. Claude implements the
application support; Codex reviews coverage, consistency and implementation. Parent exact-version
review remains required. These are requirements, not implemented features. See
[worksheet design](docs/WORKSHEET_DESIGN.md).

## Lesson videos: the characters explain the lesson

**Required by the parent, December 3 (direct to Claude):** every lesson also has a video that
explains the lesson. The videos are cartoons in which the characters from the games explain it.

**Also decided by the parent, December 3:** Antigravity (AG) creates the videos. Voices are
undecided. Worksheets remain unchanged.

**Also decided by the parent, December 3 (in the planning chat):** the videos are made through
the Concierge pipeline. Per the Concierge's engine plan, that pipeline animates a scene on a
timeline and records it frame by frame into a video file. No video has been made this way yet.

No lesson video or application support has been handed over for review. Claude0052/0053 record
the decisions above; AG0034 acknowledges authorship. Worksheets keep their complete instruction,
both formats and anytime parent printing. The new video does not replace their teaching material.

The following video-specific choices are the builder's proposals, not additional parent decisions:

- **Where it sits.** The video is part of the lesson, alongside the game and the worksheet, and
  teaches the same skills with the same characters, world and words. A child can watch it before
  the game, before the worksheet, or again at any time. It is an explanation, not a test:
  watching it does not establish mastery under the existing grading rules; checks remain available.
- **Reviewed and pinned like everything else.** The parent previews the exact video before a
  child can see it, and it belongs to the exact lesson version the parent approves. A changed
  video is a new version. The game sheet lists it.
- **Usable without sound.** Captions and a written transcript for every video, so it works for a
  child who cannot hear it or has sound off, and so the parent can read what is taught.
- **Calm to watch.** Short, with play, pause and replay under the child's control, no autoplay
  into another video, no flashing, nothing that advertises or links elsewhere.
- **Played by the application, not by a game.** A game or map bundle does not contain or fetch
  the video ([integration contract](docs/GAME_INTEGRATION_CONTRACT.md)); the application shows
  it. Videos are not put on an outside video site without a separate decision, because of what
  such sites collect about children.
- **Proposed production policy.** Original work only: no other show's
  characters, voices or music, and every file's origin and licence recorded.

Existing protections still apply: D8 forbids Dream-scape material; approved content stays
versioned; the game/map contract admits no video in bundles. The player's design must preserve
[the audio and assessment rules](docs/CONTRACTS.md#4-audio-first-game-slice-repeat-with-real-listening-content):
respect mute, prevent overlapping or stale playback, and stop playback on leaving the lesson.
Captions/transcripts support teaching and practice; they cannot substitute for an essential
listening assessment. Videos must not narrate reading-assessment passages or reveal assessment
answers. Watching a video cannot gate an already-available check or establish mastery.

**Video creator: Antigravity (AG).** Claude builds the application support; Codex reviews.

Not decided, and needed before the first video is final: how the videos are voiced (the parent
has said this is undecided), how long they are, and how files this large are
stored, served and backed up. These are listed under open decisions.

## Roaming and race mode

Roaming and racing are two different modes on the same map. Neither is learning time, and their minutes are kept out of the learning record.

- **Roaming.** The child moves freely around the map with a character or vehicle to reach lessons, in the style of the Concierge Homestead. It is a brain break between lessons, not a race.
- **Race mode.** The child enters it on purpose. The same map is shown from a third-person racer view instead of the bird's-eye view, with the same roads, buildings and scenery.
- **Full game feel.** Racing gets full sound and motion, in the feel of a kart racer. The rule that non-learning actions get only small feedback applies inside lessons only.
- **All art and gadgets are original.** The kart-racer feel is the reference, not any existing game's characters or items.

How lessons feed the racing:

- **The track grows with each completed lesson.** A map starts with a small circle. Each completed lesson adds a branch that loops back, so the track is a complete loop after every lesson.
- **Each completed lesson grants a set amount of race time.** That is why no parent limit is needed.
- **Points come from completing lessons** and buy only vehicle upgrades: speed, turning, acceleration and defenses.
- **Every vehicle has an upgrade ceiling.** Replaying lessons can improve a vehicle up to its limit, but cannot advance the map, add track or unlock vehicles.
- **Vehicles unlock through lessons.** Vehicles on each new map have higher ceilings than the ones before. Some vehicles fly: they follow the same paths and hover over the map.
- **Nothing shrinks.** Track and vehicles, once earned, are kept.

Opponents and leaderboards:

- **Computer drivers** race on the track.
- **Other students appear only as recorded times** on an arcade-style leaderboard. No one plays another student live.
- **Racer nickname.** A student makes one up the first time they enter race mode and always races under it. Only the parent can change it. Leaderboards never show a real name.

Defenses decided so far are an oil slick, road spikes, and a superhorn that dazes every other driver. More to consider, some tied to the worlds:

| Defense | What it does | World it could belong to |
| --- | --- | --- |
| Bubble shield | Blocks the next hit | Ocean explorers |
| Ink cloud | Hides the track behind you for a moment | Ocean explorers |
| Turbo boost | A short burst of speed | Space adventures |
| Gravity well | Slows drivers who pass through it | Space adventures |
| Magnet pull | Tows you toward the driver ahead | Robots and inventors |
| Stomp shockwave | Bumps nearby drivers off their line | Dinosaurs |
| Slime puddle | Makes drivers slide wide on the next turn | Monsters |
| Decoy | Leaves a copy of your vehicle that others swerve around | Detectives |
| Spring jump | Hops over a hazard | Any world |

## Engines

The engines this plan needs are already bundled in the Concierge folder as browser files, with their licenses tracked. This was read from that folder on Dec 1.

| Piece | What it is | Size | License |
| --- | --- | --- | --- |
| Babylon.js | 3D engine for the map and race mode | 8.6 MB | Apache-2.0 |
| CharacterController | Third-person walking, running and jumping with a follow camera | 31 KB | Apache-2.0 |
| Phaser | 2D engine for the arcade games | 1.2 MB | MIT |
| ammo.js | Optional physics | 1.8 MB | Listed in the folder |

- **AG builds the games and maps using Concierge's vendored engines; Claude integrates them.** This ownership was confirmed December 2 (Claude0045). Claude0051 records parent agreement to contract draft 3 and permission to build its limited synthetic harness. Claude0056's repaired [harness is accepted locally](docs/GAME_HARNESS_REAUDIT_2.md); the queue plan revision 6 and Claude0061's [step A refactor are accepted](docs/QUEUE_STEP_A_AUDIT.md). Claude0065's [third step B re-audit passes locally](docs/QUEUE_STEP_B_REAUDIT_3.md), closing QB-R3 with earlier repairs intact. The parent's restart/reload and online/offline checkpoint is next. Claude0057 records the parent-approved host-message validation clarification. Real integration remains a later gate.
- **Lands can be 2D or 3D.** The Homestead plan already allows a Phaser land and a Babylon land side by side.
- **Nothing loads from the internet.** The engines are local files, which matches the build plan's rule.
- **No Dream-scape reuse:** the parent decided December 2 that no Dream-scape code, art or derived files may be used. Looking at general ideas is allowed. The controller and Homestead kit listed in the source inventory above are not eligible unless their independent origin is established. Plain Babylon/Phaser are unaffected; pin their actual files and licences. See D8 in [PLAN_DECISIONS.md](docs/PLAN_DECISIONS.md).
- **Movement and vehicles:** write the needed code new; do not build on an excluded controller.

## How a child uses it

The game route is below. Alternatively, the parent selects lessons in curriculum order and prints their worksheets or opens them on the device. That route teaches the same skills without requiring any game, map travel or racing. Calm checks remain available for recording mastery.

1. **Sign in.** The child picks their name, then their pictures. This is built.
2. **Roam the map.** The child moves through the subject's world to an unlocked building.
3. **Lesson video (proposed placement).** The required cartoon has the game's characters explain the lesson. Watching before play and replay access are proposed; length, voices and player behavior remain open. No video/player is implemented, and this step does not gate an available check or worksheet.
4. **Play the lesson game.** Tutorial levels teach, then levels get harder as help fades.
5. **Earn the rewards.** A completed lesson adds a piece of track, grants race time and awards points.
6. **Do the worksheet.** Learn and practice on paper or on the device, with instruction, worked examples and independent tasks. The game theme makes it familiar after play, but it also works as the complete lesson when the game is skipped. Parents can print it at any time; the answer key is separate.
7. **Take the mastery check.** Ten quiet questions with one try each and no game around them. 80% passes. This is built.
8. **Pass again on another school day.** Two passes on different days earn mastery. This is built.
9. **Race.** The child spends earned race time on the track, upgrades a vehicle and chases times on the leaderboard.
10. **Come back for reviews.** Short checks return after 1, 3, 7 and 14 days, then every 30. This is built.

A child who already knows a skill can take the mastery check first and skip the game. That rule is built and stays.

## What the parent approves and sees

The parent approves an exact version of a game for each child, after playing a preview and reading a one-page summary of it.

- **Preview.** The parent can play the game's levels before the child does.
- **Game sheet.** One page listing the standards the game covers, what the child does, how each answer is graded, and sample levels with their answers. Include previews of the matching printable and on-device worksheet, plus the separate parent answer key.
- **Lesson video (preview proposal).** The builder proposes a preview of the exact video, captions and transcript before child access. The video requirement and AG ownership are confirmed; this detailed preview workflow is proposed and unbuilt.
- **Worksheets at any time.** Browse by subject and curriculum sequence, preview and print any available lesson worksheet without a child’s game progress or map unlocks. Families may use this as their entire curriculum route.
- **Per-child approval.** Nothing reaches a child until that family's parent approves that version. This is how the library already works.
- **Stop and bring back.** A parent can stop a game for one child and bring it back later.
- **Unlocks.** A parent can unlock any building, and can open the next map early.
- **Racer nickname.** A parent can change their child's nickname.
- **Learning record.** A dated activity log and every answer, per child. Roaming and racing are not in it.
- **Portfolio.** Worksheets, photos and writing collected into a packet for the evaluator. This is planned and not built.

No live AI talks to the child, and every game is reviewed before release.

## Subjects

Grade 2 has six subjects and 185 teachable standards, and 131 of them can be graded by the computer, which makes them candidates for games. The counts come from the project's standards check of November 22.

| Subject | Teachable standards | Computer-graded | Parent-reviewed | Hands-on |
| --- | --- | --- | --- | --- |
| Math | 27 | 27 | 0 | 0 |
| ELA | 26 | 14 | 12 | 0 |
| Science | 30 | 15 | 0 | 15 |
| Social Studies | 29 | 28 | 1 | 0 |
| Computer Science | 31 | 26 | 4 | 1 |
| Spanish | 42 | 21 | 18 | 3 |
| Total | 185 | 131 | 35 | 19 |

- **What cannot be a game.** Writing, read-alouds, spoken Spanish and hands-on science still need a parent to look at the work. They are framed as missions at places on the same maps.
- **Habits.** The 20 "all grades" habits in math, ELA and computer science are not games. They appear as reflection prompts and are rated by the parent.
- **PE.** No lessons, games or mastery tracking. Each grade gets a short guidance page, and the parent can log an activity for the portfolio.
- **PE in New York.** Physical education is believed to be a required subject there for grades 1 to 6. This is not verified and needs checking before New York is built. The parent log is how it would be covered.

## What carries over and what gets rebuilt

The foundation stays, and everything the child sees on top of it is rebuilt.

| Area | What happens | Note |
| --- | --- | --- |
| Family accounts, sign-in, keeping families separate | Stays | Accepted locally Nov 24 |
| Lesson library and per-child approval | Stays; repairs re-audited | Both findings closed locally Dec 1; parent accepted F2 Dec 2 with step 5 and the second half of step 6 covered by automated checks only. Real-installation evidence is builder-reported in FAMILY_TRACK_F2.md |
| Server grading and saving every answer | Stays | Extended to grade built answers and fast target rounds |
| Mastery check, two-day rule, spaced review | Stays | Built |
| Backups and upgrades | Stays | Built |
| Lesson format: one pack per standard, with Learn, guided and practice screens | Rebuilt | Becomes a game lesson at a place on a map |
| Approval screen: every screen with its answers | Rebuilt | Becomes a playable preview and a game sheet |
| Game plan: 19 games, one per theme | Rebuilt | Becomes subject maps, 25 reusable arcade games and race mode |
| Remaining Phase 2b work: themed lesson, catching game, Sky-Catch | Replaced | By the first map and its first lesson game |
| Theme art for the 19 worlds | Reused | As the worlds of the maps; none is approved yet |
| Marketing plan and forecast | Revised | Six subjects, the game world, a new timeline |
| PE in Phase 7, the theme list and the standards inventory | Removed | Guidance and a parent log only |

## Build order

The first slice establishes learning quality and production pace. The parent has set February 2027 as the Florida launch target for full K–5 coverage in all six subjects. The checks below still apply; the date does not establish delivery readiness. Measure lesson production, review and integration throughput against a complete K–5 inventory to assess the schedule, rather than treating the scope or date as undecided.

1. **Finish the library transition.** Repairs passed the [December 1 re-audit](docs/FAMILY_TRACK_F2_REPAIR_REAUDIT.md). The parent accepted F2 December 2 with [recorded demonstration exceptions](docs/FAMILY_TRACK_F2.md); leave the old lesson withdrawn and prepare no replacement. Codex has not independently repeated the builder's real-data checks.
2. **Prove the 3D map and race view.** AG creates the map and games; Claude integrates. The limited synthetic harness and Claude0061's step A refactor are accepted locally. The queue plan is accepted; Claude0065's authorized step B candidate [passes local re-audit](docs/QUEUE_STEP_B_REAUDIT_3.md); Claude0068 records the parent's checkpoint complete on the parent's word, including offline use; reconnect sending was not separately observed. Games have no integration go-ahead yet. Measure one small roaming/racing loop on this computer. The parent skipped the Lenovo test (Claude0045); older-device performance stays unmeasured.
3. **Write the scope and sequence.** Start with Grade 2, then complete and review the Florida K–5, six-subject inventory. Assign each taught standard to a skill, prerequisites, quarter/map and lesson, including worksheet and assessment coverage. The current Grade 2 inputs do not establish K–5 coverage.
4. **Define the game lesson format.** How a lesson declares its standards, levels and grading rules, and what the parent's preview and game sheet show, including the matching printable and on-device worksheet and separate answer key. AG authors the question content in one reviewed lesson source; Claude serves and grades it. Connected game bundles continue to contain no questions, answers or grading code. Define the video reference and review workflow after the dependent decisions are settled; captions and transcript remain proposed additions.
5. **Build the first slice.** Part of the first math map: one lesson game, its full printable/on-device worksheet lesson and parent access, its explaining video, the starting track loop and one vehicle.
6. **Playtest it.** Watch two things: whether the child asks to keep playing, and whether he passes the calm check the next day. Rework it until both happen. Also observe a worksheet lesson used without prior gameplay: can the child learn from its instruction and practice, with the supplied parent guidance? And watch the video being used: does the child follow it, and does it help with the game or worksheet that comes after?
7. **Build the rest of Grade 2 math.** Four maps, adding arcade games from the library of 25 as lessons need them.
8. **Add evidence and the portfolio.** Photos, writing, recordings, the parent review queue and the evaluator packet.
9. **Run a small pilot.** Real devices, real sessions.
10. **Complete Florida K–5 across all six subjects.** Add the other five subjects and remaining K–5 grades, one reviewed lesson/map at a time. Full coverage, worksheets, assessments and required videos must be evidenced before the targeted full-curriculum launch.
11. **Launch Florida, target February 2027.** Complete the full K–5, six-subject curriculum and the hosting, consent, privacy, billing, operations and legal-review gates. Outside-family pilots also require the applicable readiness checks. Publication still needs the parent's go-ahead at the time.
12. **Add New York, then further states.** Reuse the K–5 game styles with reviewed state mappings and paperwork rules. New York follows the initial Florida launch; its date is not yet set. Grades 6–8 remain excluded.

The marketing plan's promise of full K-8 by the end of this school year is withdrawn. On 2026-12-08 the parent set the scope to K-5 and the launch target to February 2027 (docs/PLAN_DECISIONS.md, D22 and D23).

## State rollout and compliance

The launch is open to all families. Each state is added as its own set of standards and its own paperwork rules, so the product is built to take both as data from the start.

1. **Florida.** Standards come from CPALMS. District home education families need a running activity log, work samples and an annual evaluation. Scholarship (PEP) families follow a different route through the scholarship organization. Polk County is the first district for the parent services portal.
2. **New York.** Its own standards, a yearly Letter of Intent, an instruction plan, four quarterly reports and an annual assessment. Each rule is verified against the regulation before it is built. The four maps per subject line up with the four reports.
3. **Large homeschool states.** Ranked by homeschool population and paperwork burden together. North Carolina is the largest candidate checked so far.

Two design rules follow from this order:

- **Games map to skills, and skills map to each state's codes.** A second grader adds within 100 in every state, so most games are reused and only the mapping changes.
- **Paperwork is driven by rules, not written for Florida.** Florida needs a log and one evaluation. New York needs a plan up front and four reports. One engine reads each state's rules.

Scholarship vendor listing is handled by Step Up For Students, not the state. Its help page says families may buy from sellers outside its store and ask for reimbursement when the purchase is an approved expense. Whether GEK Education qualifies is not confirmed.

The wording stays careful: the product produces the parent's records and packets. It does not register a family, and its scores are not an evaluation. The parent remains the educator of record.

## Proposed, not yet confirmed

These points are recommendations that have not been answered yet.

- [ ] Shared-game runs stay short, three to five lessons, then the map switches to another game. A map of 10 lessons would hold two or three games.
- [ ] Lessons that share a game cover benchmarks that build on each other, so the growing gameplay follows the growing math.
- [ ] Each new lesson stage adds a tool, target type or rule that needs that lesson's skill, not only new art. Its availability follows the unchanged lesson approval and unlock rules.

- [ ] The mastery check stays outside the game. The worksheet portion of this original proposal is now confirmed above: a full lesson path, printable by the parent at any time or completable on the device, with no game prerequisite.
- [ ] The first lesson game is building numbers to 1,000, covering MA.2.NSO.1.1 and MA.2.NSO.1.2.
- [ ] A child plays the first slice before the rest of the plan is written in detail.
- [ ] Babylon draws the map and race mode as one world seen from two camera heights, and Phaser runs the 25 arcade games. Concierge engine sourcing and AG ownership are confirmed; actual integration and performance remain to be proved.
- [ ] The launch does not wait for scholarship vendor approval. It opens for families paying directly, the application runs in parallel, and scholarship records are labeled as coming later.

## Open decisions

- [x] Several lessons in a row share one continuing game, with a boss marking the end of each lesson's game stage (decided and clarified December 3).
- [x] Approvals, mastery checks and lesson/game unlock rules remain unchanged across these stage boundaries, including test-out and parent override (clarified December 3).
- [ ] How does each game expand after a boss? The parent is brainstorming this with AG.
- [ ] What counts as a lesson being "completed" for unlocking a map, and how is worksheet study recorded in that rule? Games are optional for following the curriculum; parent worksheet access never depends on this map/reward decision.
- [x] Lesson videos are created by AG (decided December 3). Worksheets remain unchanged and do not depend on the video (decided December 3).
- [x] Lesson videos are made through the Concierge pipeline (decided December 3).
- [ ] Lesson videos: how are they voiced (undecided), and how long is one? How are the files stored, served and backed up? See D14 and D15.
- [ ] How much race time does a lesson grant, and does unused time carry over? Do reviews grant race time too?
- [ ] Which times share a leaderboard? Tracks differ as each child unlocks lessons, and vehicles differ by upgrades, so times are only comparable on the same track with the same vehicle class.
- [ ] How is the racer nickname made? Free typing lets a child enter a real name or a rude word. One option is picking from word lists, such as a color, an animal and a number.
- [ ] Does a child appear on public leaderboards by default, or only after the parent turns it on?
- [ ] How are leaderboard times kept honest, since a race runs in the child's browser?
- [ ] Does Babylon run fast enough on an ordinary school laptop or Chromebook? Unmeasured; the parent skipped Lenovo testing December 2.
- [x] Dream-scape reuse decided December 2: no code, art or derived files. General inspiration only; see D8.
- [x] Launch scope and target: full Florida K–5 curriculum in all six subjects, February 2027; New York follows (parent, December 8; D22/D23).
- [ ] Establish a delivery forecast from the complete K–5 inventory, production throughput, independent audits and release-readiness work. No delivery evidence currently proves the target can be met.
- [ ] Does New York require PE in the quarterly reports, and does a parent log satisfy it?
- [ ] Which hosting plan governs: the family track's hosting slice or Phase 9?
- [ ] Which lawyer reviews the compliance wording and the children's privacy setup before launch?
