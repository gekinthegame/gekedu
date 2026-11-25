# GEK Education — Phased Rebuild Plan

Updated: 2026-11-25

**Status: restarted. Phase 0 is complete. Phase 1 is built, demonstrated, and signed off by the
independent audit on 2026-11-22 ([report](docs/PHASE_1.md)). Phase 2a passed its local audit and
the parent's walkthrough on 2026-11-22 ([report](docs/PHASE_2A.md)). Phase 2b began on 2026-11-23
([docs/PHASE_2B.md](docs/PHASE_2B.md)); its first slice, the open mastery check, was accepted
locally on 2026-11-23. Family slice F1 was [accepted locally](docs/FAMILY_TRACK_ACCEPTANCE.md)
on 2026-11-24 after its repairs, real upgrade and parent walkthrough. F2 (the lesson library and each child's approvals) was built on 2026-11-25
from its [accepted plan](docs/FAMILY_TRACK_F2_PLAN_ACCEPTANCE.md); it awaits Codex's audit, the parent's
demonstration and the real upgrade ([results](docs/FAMILY_TRACK_F2.md)).
All 19 theme kits exist as drafts; none has parent approval.
Nothing is hosted or published.**

The previous implementation is superseded. Its code, draft content, tests, and plan are archived in
`.archive/2026-11-19-before-rebuild/`. None of its completed-phase claims carry over to this build.
The interrupted audit fixes are archived with it and are not considered finished or verified.

## 1. Goal and retained requirements

Build a fun, engaging guided Grade 2 learning site for families, each with its own parent sign-in
and one or more children. Each child learns, practices, demonstrates understanding, and returns
for review through playful, age-appropriate activities. Each parent plans their children's work,
reviews their evidence, and exports a useful activity log and portfolio with actual work samples.
The local F1 implementation keeps families and their children's records separate; hosting and
public joining remain later gates.

Retain these requirements from the original plan unless the parent changes them:

- The initial learning target is an 8-year-old student reading at Grade 2 level. Accounts support
  multiple families, each with its own parent sign-in and one or more children (F1 accepted locally).
- Laptop learning with keyboard, mouse/trackpad, microphone, and camera; parent phone capture.
- Florida standards across math, ELA, science, social studies, computer science, PE, and Spanish.
- School year: August 11, 2026–May 27, 2027. Recalculate pacing from actual progress and dates.
- Learn → guided practice → independent practice → mastery check → spaced review.
- **Fun, engaging guided learning across every subject:** every subject's guided learning (Learn,
  guided practice, practice, and review) must be entertaining enough to hold an 8-year-old's
  attention—using playful story or mission framing, interactive visuals and manipulatives, varied
  game-like interactions, lively voice narration and sound cues, bite-sized steps, and encouraging
  celebrations—without cluttered screens, stressful countdowns, punitive mechanics, or weakened
  mastery standards.
- **Reusable mission themes:** lessons draw their story framing from a shared catalogue of themes
  chosen by the parent for this child, rather than a bespoke story per standard. Each theme is a
  reusable kit (setting, a few characters, mission wording, celebration, sound set) that any subject's
  pack can reference, which keeps authoring and parent review manageable across 229 standards.
  - **Adventure themes (any subject):** superheroes, monsters, animals, space adventures, dinosaurs,
    medieval times, western cowboys, ocean explorers, robots and inventors, and detectives.
  - **History theme (reviewed first):** colonial times. Because it is teaching content, it is not
    available to any lesson, including the Phase 4 pilot, until its kit has passed the Phase 6 source
    and accuracy review. After that it may be used in other subjects where it fits.
  - **World-culture themes (social studies first):** Native American, South American, Japanese,
    Egyptian, European, Spanish-speaking cultures (for example Mexico, Peru, and Spain), and other
    cultures added over time. Like colonial times, none is available until its kit has passed the
    Phase 6 review, with one exception: a Spanish-speaking culture kit needed for Spanish lessons is
    reviewed to the same standard in Phase 7. These teach as well as decorate, so they are held to a
    higher standard: accurate and specific (a named country, people, or period rather than a continent-wide
    blend), respectful, free of stereotypes and costume caricature, and reviewed like any other
    social-studies content before release. Each is used mainly where it fits the standard being taught.
  - **Native American and colonial themes:** these match the Grade 2 Florida social-studies standards on
    Native American peoples and colonial America, so they are teaching content first. Native American
    lessons name specific nations and regions (including Florida's, such as the Seminole and
    Miccosukee), show them as living peoples today as well as in the past, and never use them as
    costumes, mascots, or a cowboy story's opponents. Colonial lessons are honest at an age-appropriate
    level about daily life and about how colonists and Native peoples met, traded, and came into
    conflict. Sources are checked in the Phase 6 review.
  - **Rules for every theme:** original characters and art only, with no licensed or trademarked
    characters on the public site; friendly and non-frightening; no weapons used on people or other
    violence (knights, cowboys, and superheroes solve problems, rescue, build, and explore); historical
    themes do not demean any group; no student information.
  - **Every lesson has a theme:** each lesson released to the child carries one theme that suits its
    subject and the standard being taught; no lesson ships as an unthemed worksheet. A pack names its
    theme, and validation rejects a pack without one. The only unthemed lesson is the Phase 2a test
    lesson, which the child never uses.
  - **Every subject has fitting themes:** each subject has its own short list of suitable themes, and
    lessons rotate through that list so a subject does not feel the same every day. A theme is chosen
    because it helps the idea land, not at random. Starting suggestions, which the parent may change:

    | Subject | Suggested themes |
    | --- | --- |
    | Math | superheroes, space adventures, monsters, robots and inventors |
    | ELA | medieval times, detectives, animals, monsters |
    | Science | dinosaurs, space adventures, animals, ocean explorers |
    | Social studies | Native American and other world-culture themes, colonial times, western cowboys, medieval times |
    | Computer science | robots and inventors, space adventures, superheroes |
    | PE | superheroes, animals, western cowboys |
    | Spanish | Spanish-speaking cultures (for example Mexico, Peru, and Spain), animals |

  - **Built on demand:** the catalogue is a list to draw from, not a backlog. A theme kit is built only
    when an upcoming batch will use it, and each kit version gets parent review before its first use. The
    parent may add, reorder, or retire themes at any time.
  - **Approved versions are immutable:** every approved themed pack pins a theme ID, an exact theme
    version, and an asset manifest with content hashes for its wording/templates, art, and audio. References to
    "latest" or replaceable asset URLs are not accepted. Changing a kit or any asset creates a new
    theme version; adopting it requires a new pack version and parent approval of the resulting lesson.
    Approval of a theme alone never updates previously approved packs. A session fixes this dependency
    set when it starts, and its attempts remain linked to that exact pack/theme/asset snapshot.
  - **Retirement preserves work:** retiring a theme version blocks new assignments and new sessions
    using any pack that depends on it; retiring a whole theme applies to all its versions. Already-started
    sessions resume their pinned versions, and historical snapshots and assets remain available for
    review and restore. Retirement does not delete assets or silently substitute another theme. Cached
    files alone do not authorize a new session. Missing or hash-mismatched dependencies pause the lesson
    with a recovery message rather than falling back to a different version.
  - **Retirement shows its cost first:** because every lesson pins a theme, retiring a theme also
    stops new sessions on its lessons, including spaced reviews of standards already mastered. Before
    the parent confirms a retirement, the screen lists the lessons and due reviews it will block. Those
    reviews are shown as waiting on content, not as missed, and they never count against mastery. A
    blocked lesson returns once it is re-issued with another theme and approved.
- **Fun never leaks into assessment:** during a mastery check the child gets a neutral acknowledgement
  only. Hints, story clues, and right/wrong celebrations wait until the check is submitted, and nothing
  in the theme, instruction narration, or feedback may reveal an answer. The question's approved
  listening stimulus remains available when listening is the skill being assessed.
- **Optional audio and motion:** sound effects and instruction narration can be muted independently
  of essential listening audio; instructions also have readable text. Animation honors a reduced-motion
  setting. Lessons remain usable with optional audio and animation off; the fully silent completion
  requirement applies only to activities that do not assess listening.
- **Essential listening audio:** listening checks require their approved stimulus, with explicit
  play/replay and mute controls. Never override mute. If the stimulus is muted, blocked, missing, or
  fails to play, pause the item, retain work, and offer unmute/replay, retry, or stop/resume. Also provide
  an "I can't hear it" action. A playback problem does not consume a scored attempt, count as a wrong
  answer, or grant completion/mastery; prior attempts remain intact. Text alternatives may support
  teaching and practice, but a transcript-only substitute cannot earn listening mastery.
- Mastery: at least 80% on two different school-calendar days; parent sign-off where required.
- **The mastery check is open at any time (added 2026-11-23 at the parent's request).** The student
  can try and complete a lesson's mastery check whenever they like, without doing the lesson first.
  A student who passes does not have to do that lesson's Learn, practice, or worksheet steps; they
  stay available. The check itself is not made easier: the same questions rules, server grading,
  and neutral acknowledgement apply. **Decided by the parent on 2026-11-23:** mastery still needs
  passes on two different school days, even when the lesson is skipped; and the student has two
  tries at the check per day. An unfinished check is returned to, not restarted, and returning to
  it uses no try. The exact rules are in [docs/PHASE_2B.md](docs/PHASE_2B.md), slice 0.
- School timezone defaults to `America/New_York` and is configurable.
- Every submitted answer is retained, including incorrect answers and retries. First attempts determine
  assessment scores; assisted retries remain visible without inflating those scores.
- Reading passages are not narrated during reading assessment. Instructions have narration and replay.
- **Printable worksheets (added 2026-11-22 at the parent's request).** Each lesson can produce a
  printable worksheet for pencil-and-paper practice, with a separate answer key for the parent. A
  worksheet is built from the lesson's approved content, so it is reviewed with the lesson and pinned
  to the same version. The student's sheet never shows answers. Paper work is practice and evidence:
  it does not earn mastery by itself, because the server cannot grade it; a completed sheet can be
  photographed and reviewed by the parent like any other work sample. **Decided by the parent on
  2026-11-23: yes, and worksheets are part of the lessons.** Every lesson released to the student
  has a worksheet written in its pack, and the lesson shows it as its own step after practice,
  which the parent marks done. The worksheet and answer key are built in Phase 2b for the first
  lesson; the photograph-and-review step arrives with evidence in Phase 3. The worksheet never
  holds back the mastery check (settled by the open-check rule above).
- **Interactive games, including fast ones (added 2026-11-23 at the parent's request).** Lessons
  include games to hold the student's attention, and some of them are fast: movement, quick choices,
  timers, streaks, and scores are allowed inside a game. The rules that keep them trustworthy:
  - A game is another way of showing practice questions. The server still chooses the questions and
    grades every answer; each answer is saved, retried, resumed, and shown to the parent exactly as
    on the plain screens. A game's own score, streak, or time is play: it is never a grade and never
    counts toward mastery.
  - Games appear in Learn, guided practice, and practice. The mastery check and reviews stay calm
    and untimed, with no game mechanics.
  - Speed must stay friendly: running out of time or missing never takes anything away, and the
    question can always be tried again. The parent can turn timers off; reduced motion and the
    keyboard still work; every game has the plain question screen as its fallback.
  - A game type is reviewed by the parent in the studio before the student sees it, and a pack pins
    the game version it uses, like a theme.
  - Games use the approved theme kits for their art. The game engine is Phaser (2D), supplied by the
    concierge as self-contained files kept in the project: nothing is loaded from the internet. This
    is the first third-party code in the site; it loads only when a game starts, and whether it runs
    under the site's security policy is checked before anything is built on it.
  *Placement: the first game is built in Phase 2b on the existing lesson; more game types are added
  with later lessons.* **Decided by the parent on 2026-11-23:** the first game is a catching game
  (catch the falling card that matches the question), and timers start on; the parent can still
  turn them off.
  - **Design principle from the parent (2026-11-23): the journey is what should be compelling, and
    its rewards are the learning acts themselves.** Each lesson has a clear goal (mastery). The game
    is the environment for reaching it. The pleasure in a game is not beating it; it is the short
    bursts of satisfaction during play, and those bursts are to be caused by working with the
    lesson's material. (By "bursts" the parent means the brain's own reward response; the rules
    below are how a game produces it.) Rules confirmed by the parent on 2026-11-23:
    1. The strongest sound, motion, and escalation in a game fire at the moment of a right answer
       to a lesson question, biggest on the first try.
    2. Nothing that is not a learning act (dodging, collecting, dashing, moving fast) gives a
       comparable burst; such actions get only small feedback.
    3. The mastery check and reviews stay quiet, so they still measure what the child knows.
    4. A burst rewards getting it right, not answering quickly, so guessing does not pay.
    5. A wrong answer or a miss leaves a combo where it is: it does not grow, and it does not reset.
    6. No random rewards, and nothing that is lost by stopping or by missing a day. Rounds are
       finite with a clear end.
- Large controls, one task at a time, keyboard/click alternatives to dragging, and encouraging,
  kid-friendly progress feedback.
- No live AI interaction with the child. Content must be reviewed before release.
- Public publishing contains no student information, family records, credentials, or draft packs.

**Carried-forward hosting direction:** vanilla HTML/CSS/ES modules for the public site, UCP/IPFS
publishing, and a private Cloudflare Worker with D1 and R2. The target domains remain
`gekeducation.ninja` and `api.gekeducation.ninja`. This is a direction to validate in Phase 1 and exercise
in Phase 9, not a claim that the old deployment assumptions have been verified.

**Domain (2026-11-22):** the parent reports having bought `gekeducation.ninja`. Nothing has been set
up on it: no DNS records, no hosting, no publish. Buying it removes the reason the internet steps
were deferred; it does not move them earlier. Hosting is still Phase 9, and each online step still
needs the parent's go-ahead when it is reached.

## 2. How we will build

1. Work on **one phase at a time**, in order. List its deliverables and acceptance checks before coding.
2. Build the smallest complete behavior needed for that phase. Do not implement later subjects,
   components, or administration screens early merely because they appear in the overall plan.
3. Test each important behavior through the real application boundary. Pure function tests alone do
   not establish that authentication, browser persistence, uploads, or exports work together.
4. Demonstrate the phase, record results, and report remaining limitations before beginning the next.
   A blocked manual/device check stays pending; it is never recorded as passed.
5. Use synthetic data for development. Real student use begins only at the pilot gate in Phase 4.
6. Parent content approval and student/device observations are real human checkpoints. Code validation
   cannot substitute for either one.
7. Finish a phase only when its exit gate passes. New feature requests go into a later phase unless
   they are necessary to meet the current gate.

At each checkpoint report: deliverables, automated results, browser/device results, open issues, and
the next phase. Keep the status table below current. Do not run the entire plan in one pass.

## 3. Phase order and status

| Phase | Deliverable | Status |
| --- | --- | --- |
| 0 | Preserve the old work and establish the restart plan | Complete |
| 1 | Secure foundation and an independently runnable development environment | Built and demonstrated 2026-11-22; audit findings F1–F5 fixed; Codex signed off the technical audit 2026-11-22 |
| 2a | One trustworthy math lesson from start through mastery (plain presentation) | Local audit passed and parent walkthrough done 2026-11-22: Codex found three problems, all fixed and re-audited; the parent played the lesson as the student. Not tested: a child using it, narration by ear, other browsers, anything hosted ([report](docs/PHASE_2A.md)) |
| 2b | The playful layer on that same lesson, with audio ordering and assessment protection | Started 2026-11-23. Slice 0 (open mastery check) built; Codex's audit found four problems; its re-audit closed three and found the fix for the fourth incomplete, which was fixed again 2026-11-23; all fixed; the parent tried it and said it works; **Codex accepted slice 0 locally on 2026-11-23** ([final re-audit](docs/PHASE_2B_SLICE_0_FINAL_REAUDIT.md)). Not covered: hosted service, a child using it, first release to the student. Slices 1–4 not started ([docs/PHASE_2B.md](docs/PHASE_2B.md)) |
| F | Family track: many families, kept apart ([docs/FAMILY_TRACK.md](docs/FAMILY_TRACK.md)) | Started 2026-11-23 at the parent's request. **Slice F1 is accepted locally on 2026-11-24** after the implementation repairs, real stopped-server upgrade and parent demonstration ([acceptance](docs/FAMILY_TRACK_ACCEPTANCE.md)). **Slice F2 (lesson library, per-child approval, stop and bring back, withdrawal) was built on 2026-11-25** from its [accepted plan](docs/FAMILY_TRACK_F2_PLAN_ACCEPTANCE.md), starting at the Git tag `pre-f2`; its automated checks are recorded in [docs/FAMILY_TRACK_F2.md](docs/FAMILY_TRACK_F2.md). It is not yet audited by Codex, demonstrated, or run on the real installation. F3 to F5 are not built. Sign-up is off by default; the parent enabled it on this local installation only |
| 3 | Evidence review, complete portfolio export, and tested restore | Not started |
| 4 | A small family pilot with 3–5 approved math lessons | Not started |
| 5 | Expand math and ELA in reviewed batches | Not started |
| 6 | Add science and social studies | Not started |
| 7 | Add Spanish, computer science, and PE | Not started |
| 8 | Complete planning, placement, pacing, and parent administration | Not started |
| 9 | Validate deployment, migration, and operational handoff | Not started |

### Phase 0 — Restart and preserve

Steps:

1. Stop repairs to the old implementation.
2. Move the old source, tests, tools, drafts, README, and plan into a dated local archive.
3. Verify the archived files against SHA-256 hashes and preserve the existing `.local-data/` directory.
4. Copy the standards data into `inputs/standards/` as reference material, not accepted implementation.
5. Replace the build plan and carry the audit failures into explicit acceptance checks.

Exit gate and evidence:

- **Passed:** 408 archived files verified against their original hashes; inventory in
  `.archive/2026-11-19-before-rebuild/MANIFEST.json`.
- **Passed:** local data left in place; no old data migration or deployment performed.
- **Passed:** four standards reference JSON files retained separately.
- **Passed:** phased plan and [regression requirements](docs/REGRESSION_CHECKS.md) written.
- The current workspace has no runnable replacement application yet. Old tests are historical evidence,
  not validation of this rebuild.

### Phase 1 — Secure foundation

Steps:

1. Validate the retained requirements and standards inventory. Check subject/code keys, source
   provenance, counts, habit classification, and prerequisite assumptions before using them in lessons.
2. Establish a clean layout for public site, private API, content, tools, and tests. Use a new local data
   directory (`.local-data-v2/`); never automatically open or migrate the old data.
3. Create the local development server, database migrations, configuration validation, and test harness.
   Document how the same application logic will run locally and in the intended hosted environment.
4. Build parent setup, passkey sign-in, recovery, approved-device management, student picture sign-in,
   logout, and role enforcement. Add only the screens necessary to exercise those flows.
5. Define the content/version, attempt, session, evidence, and export contracts that later phases use,
   including content-schema support for playful lesson framing, a pack's required reference to a shared
   mission theme and each subject's list of fitting themes, interactive visuals, audio cues, and
   kid-friendly celebrations. Specify immutable theme versions, hashed asset manifests, session pins,
   approval/retirement rules, and preservation of dependencies in backups. Distinguish optional audio
   from essential listening stimuli in the content contract. Establish an explicit allowlist for any
   future public publishing tool.

Exit gate:

- A clean checkout starts using documented commands and a fresh database.
- Parent setup and recovery work; student sign-in requires an approved device.
- Anonymous/student requests cannot read parent records or perform parent operations.
- Invalid origins, revoked devices, and expired sessions are rejected by the API.
- No private file is eligible for public publishing. Browser authentication has been exercised.
- The standards inventory has a recorded validation result; source uncertainties are identified.

Scope boundary: no full lesson engine, media pipeline, planner, or bulk pack generation yet.

### Phase 2a — One trustworthy math lesson (core)

Phase 2 is split so that correctness is proven before presentation is added. 2a uses a plain,
clear presentation; story framing, sound cues, and celebrations belong to 2b.

Steps:

1. Choose one suitable math standard and author one small pack with accurate content and a plain
   presentation. Implement only its required visuals and input components. Preserve its exact approved
   content and version on the server.
2. Add parent-authenticated draft preview, approval, and retirement. A student or anonymous loopback
   request must not be able to preview private drafts or change approvals.
3. Build Learn, guided practice, practice, and mastery screens with instruction narration and replay,
   keeping each screen focused on one clear task.
4. Save each answer durably as it happens, including later tries. Resume the same stage after stopping,
   reloading, or losing connectivity. "Keep going" must preserve the current work.
5. Grade canonical items on the server. Reconstruct generated questions from a versioned generator,
   seed, and parameters. Verify item identity, distinct-item counts, and stage completeness.
6. Commit the completed stage, attempts, mastery, schedule, review links, and activity log atomically.
   Define how retries, duplicate requests, and concurrent submissions behave.
7. Implement the two-day mastery rule and spaced reviews; score first attempts only.

Exit gate:

- One complete lesson works in the browser and produces inspectable attempts and a dated activity log.
- A forged `correct: true`, unknown item, wrong pack version, duplicate item, or short assessment cannot
  earn mastery. Approved content supplies the title and grading rules.
- A forced write failure leaves no partial completed stage; retry produces exactly one complete result.
- Two valid checks on different school-local days earn mastery; two checks on one day do not.
- Wrong → retry → correct preserves both answers and the first-try score.
- Reload, stop/resume, and offline/reconnect tests retain work without duplicate credit or false "saved"
  messages. A browser storage failure produces an actionable error.
- Audit checks **A1, A3, and A8**, plus the grading portion of **A2**, pass. A2's theme-dependency
  checks remain pending until Phase 2b.

Scope boundary: no story framing, sound cues, celebrations, or manipulatives beyond what the chosen
standard needs to be answered.

### Phase 2b — Playful layer on the same lesson

Steps:

1. Build the first reusable mission theme (one adventure theme from the section 1 catalogue; the
   parent picks which) as a kit separate from the pack. Revise the Phase 2a pack to pin that theme's
   version and hashed assets so the lesson feels fun for an 8-year-old: playful story/mission framing,
   an interactive visual manipulative, and lively examples. Release it as a new approved version through
   the same preview/approval path, so content and dependency versioning are exercised by a real revision.
2. Add interactive step-by-step teaching and encouraging celebrations/feedback to the Learn, guided
   practice, and practice screens, still one clear task per screen.
3. Add sound cues and a single audio sequencer. Narration, sound cues, and any stimulus audio play in a
   defined order; none may cancel or talk over another; replay works; nothing from a previous screen
   starts after navigation. Add separate optional-audio and essential-listening controls, the
   paused-item behavior for unavailable listening audio, and the reduced-motion setting. Use a synthetic
   listening fixture for the general control checks; real Spanish content remains in Phase 7.
4. Protect the mastery check: neutral acknowledgement only while it is in progress; hints, story clues,
   and right/wrong celebrations are withheld until it is submitted. The theme, instruction narration,
   and feedback never reveal an answer; the approved listening stimulus remains available where needed.
   Celebration after submission does not alter the recorded score.
5. Narration is recorded ahead of time with the voice built into the parent's Mac (decided
   2026-11-23), through a voice source that can be swapped; nothing is generated during a lesson.
   Whether the voice is lively enough is the parent's judgment and stays pending until they hear
   it. The sound-effect source is still open (section 6).
6. Add the lesson's worksheet step (confirmed by the parent 2026-11-23): a printable worksheet and a separate parent
   answer key for the lesson, generated from the approved pack version and printable from the parent
   studio. The student's sheet carries no answers. Printing a worksheet records nothing and earns no
   credit.
7. Add the first fast game, a catching game with timers on by default, to practice on this lesson, following the section 1 game rules. Before
   building the game: bring the Phaser engine files into the project, record their source, version,
   and hashes, and prove they run under the site's security policy and offline; if they cannot,
   stop and report instead of loosening the policy. The game is themed from the pinned kit, sends
   every answer through the same attempt path as the plain screens, and has a timers-off setting
   and a plain-screen fallback. It never appears in the mastery check or review.

Exit gate:

- **The parent judges engagement at the Phase 2b demonstration:** the lesson feels playful rather than
  a static worksheet, without clutter or punitive mechanics, and the fast game holds attention
  without stress (timers appear only inside a game). This is a parent checkpoint;
  the builder cannot certify it. Whether the child actually stays engaged and enjoys it is a Phase 4
  pilot observation and is not claimed here.
- The theme is a separate kit that the pack references, not story text baked into the pack, and it
  follows the section 1 rules for every theme. A2's theme-dependency checks pass: revisions cannot
  mutate an approved lesson, resumed sessions retain their original dependencies, and retirement
  blocks new sessions without changing existing work. Missing or tampered assets cannot silently load.
  The retirement confirmation lists the lessons it will block before the parent confirms.
- Every Phase 2a exit check is re-run against the revised pack and still passes, including A1, A2, A3,
  and A8. A2 is complete only when both its grading and theme-dependency checks pass. Attempts made on
  the earlier pack version remain attributed to that version.
- The game cannot weaken the record: answers given in the game are graded by the server and stored
  once each, including through reload and offline; the game's score, streak, and time change no
  stored score or mastery result; forged game results earn nothing; the mastery check and review
  contain no game and no timer; with timers off, or with the engine unavailable, the same questions
  are answerable on the plain screens. The engine files match their recorded hashes and load nothing
  from another origin.
- The general audio-ordering part of **A9** passes: instruction → cue/stimulus order, delayed loading,
  replay, mute, and navigation away during playback, with no stale or cancelled audio.
- Submitting wrong answers in a mastery check produces no hint, clue, or right/wrong signal before
  submission, on screen or in audio. Score and mastery results are identical with sound and animation
  on or off for this math lesson, which does not assess listening.
- The math lesson completes by keyboard alone with sound muted and reduced motion enabled. In the
  listening fixture, muted or unavailable essential audio pauses the item without losing attempts or
  earning credit; explicit replay permits resumption. Muting optional effects leaves the stimulus usable.

### Phase 3 — Evidence, portfolio, and recovery

Steps:

1. Add typed writing, photo attachment, recording, and upload contracts with private storage and
   authenticated access. Use one small review activity and one hands-on activity as integration fixtures.
2. Add the parent review queue and explicit approve/redo transitions. A redo revokes mastery where
   necessary, clears the old review schedule, and routes the child to new work.
3. Record every distinct reading title actually encountered, alongside the activity and work samples.
   Add a simple off-site reading entry.
4. Build a date/subject-filtered portfolio. Its downloadable packet must contain the actual selected
   photos, writing, PDFs, and other attachments plus a readable index; temporary viewing URLs alone
   are insufficient. Define which media can appear in a printed document and include the originals.
5. Implement a versioned backup containing the database and all referenced stored media, with integrity
   checks, explicit authentication recovery behavior, and a restore command. Include the immutable pack
   and theme versions, manifests, and asset bytes needed by current and historical sessions, including
   retired versions; a reference to a live catalogue or an external URL is not a backup of those assets.
6. Restore that backup into an empty environment and verify the restored activity, samples, approvals,
   and account recovery. Keep archive/backup operations separate from public publishing.

Exit gate:

- Unauthorized users cannot retrieve evidence; accepted uploads retain their metadata and relationships.
- Approve → mastered → redo results in a non-mastered standard requiring fresh review.
- A session showing two reading passages logs both titles exactly once.
- A filtered evaluator packet works offline and contains the selected original files, including PDFs.
- Backup → empty environment → restore recovers both database records and matching media bytes;
  missing/corrupt files fail verification instead of producing a successful restore message.
- Restored sessions resolve their original pack/theme snapshots and hashed assets, including retired
  versions, without upgrading to the current catalogue.
- Restored accounts have a tested way to sign in. No stale sessions are silently revived.
- Audit checks **A4, A5, A6, and A7** pass. The parent checks that the portfolio is useful for their
  evaluator; current recordkeeping requirements are verified before real student use.

### Phase 4 — Small family pilot

Steps:

1. Add enough approved math content for a 3–5 lesson pilot with interactive visuals, using only the
   components those lessons need. Add two more adventure themes of the parent's choosing (not the
   history or world-culture themes, which wait for their review) so the
   pilot exercises three and shows which kinds the child prefers; that preference orders later kits.
2. Add a minimal, inviting Today screen and parent progress view. Keep the schedule simple for the pilot.
3. Have the parent preview every pilot pack, including explanations, visuals, fun/engagement appeal,
   answer keys, and audio.
4. Observe real laptop use: engagement and attention, enjoyment, controls, narration speed, reading
   load, pacing, retries, and interruption.
5. Exercise parent phone capture and real microphone/camera capture. Verify that recordings play on
   the actual parent device. Review the resulting portfolio and perform a backup/restore rehearsal.
6. Correct pilot issues—including any dry, confusing, or overly long guided stages—within this phase
   and repeat affected checks before expansion.

Exit gate:

- The parent has approved the pilot content and reviewed real device results. Every pilot lesson has a
  theme, and the parent agrees each one suits its lesson.
- The child stays engaged, enjoys the guided lessons, and can complete the flow with an appropriate
  level of assistance and a suitable session length.
- Attempts, mastery, samples, and reading records match observed work.
- No unresolved issue can lose work, expose private data, or award incorrect mastery.
- Record actual engagement and usability observations. Automated browser tests do not count as a
  student pilot.

### Phase 5 — Expand math and ELA

Steps:

1. Expand math generators, playful visuals, manipulatives, and puzzle interactions only as the next
   reviewed batch requires them. Test answers independently, including boundaries, varied seeds, and
   difficulty settings.
2. Add engaging ELA phonics, comprehension, vocabulary, conventions, fluency, handwriting, and writing
   flows using lively stories, word-play activities, and kid-friendly creative prompts.
3. Exercise multiple passages per session, parent-reviewed fluency/writing, and off-site reading logs.
4. Produce rolling two-week content batches matched to the teaching order, framed with the shared
   mission themes and adding a new theme kit only when a batch will use it; preview and approve each for accuracy, clarity, and 8-year-old engagement.
5. Track coverage as missing → drafted → validated → parent-approved → available. Distinguish component
   support from actual approved coverage; never label a subject complete because its engine exists.

Exit gate:

- Every released standard has reviewed, engaging, age-appropriate content, valid grading/evidence
  rules, and appropriate interactive visuals. Every released lesson has a theme from its subject's
  list, and math and ELA each use more than one theme.
- Reading assessments do not narrate the passage. Review standards cannot bypass parent sign-off.
- The next teaching batch works end to end; the inventory states exactly what remains missing.
- No old draft is automatically treated as correct or approved. Reuse requires fresh review.

### Phase 6 — Science and social studies

Steps:

1. Add the needed investigation, sorting, observation, and map activities in small batches, framed as
   curious, hands-on detective/explorer missions and interactive stories that keep an 8-year-old
   entertained.
2. Provide materials, playful step-by-step prompts, relevant safety guidance, and clear evidence
   expectations for hands-on work.
3. Connect phone-captured work to the correct activity and parent review decision.
4. Introduce world-culture, Native American, and colonial themes here, starting with the ones the next
   social-studies batch needs.
   Each names a specific country, people, or period and is checked for accuracy and respect.
5. Review explanations, sources, maps, historical/cultural descriptions, culture-theme content, and
   child engagement before release.

Exit gate:

- One complete, engaging science investigation and one complete social-studies lesson work on actual
  devices.
- Evidence belongs to the correct standard/session, and redo produces the intended next activity.
- Every released science and social-studies lesson has a theme that suits it, and each subject uses
  more than one theme.
- The next approved teaching batch is ready; coverage gaps remain visible in the inventory.

### Phase 7 — Spanish, computer science, and PE

Steps:

1. Add playful Spanish listen-and-select and speak-and-record games/dialogues, with reviewed language
   and lively audio. Review any Spanish-speaking culture kit they use to the Phase 6 standard for
   accuracy and respect before release.
2. Sequence instruction narration before the listening stimulus; keep a working stimulus replay control.
   Apply the essential-audio policy: optional sounds can stay muted while the stimulus plays; muted or
   unavailable stimuli pause the check, and transcript-only alternatives cannot earn listening mastery.
3. Add the specific game-like computer-science interactions needed by the next batch, including block
   puzzles and creative challenges.
4. Add fun PE movement games and challenges with clear instructions, off-screen practice, and
   parent-reviewed evidence.
5. Exercise keyboard/click alternatives and cross-device recording playback for these activities.

Exit gate:

- Instruction audio cannot cancel the Spanish listening stimulus; replay works and reading-assessment
  passages remain silent. The audio sequencer from Phase 2b is reused, and the Spanish listening part
  of audit check **A9** passes, completing A9.
- Real-device checks cover optional-audio mute, essential-audio mute, playback failure, and "I can't
  hear it" → pause → replay/resume. No unavailable-audio state consumes an attempt or awards mastery,
  and switching to transcript-supported practice cannot count as a passing listening assessment.
- One engaging, age-appropriate lesson in each subject completes with the correct grading or
  parent-review path. Every released Spanish, computer-science, and PE lesson has a theme that suits
  it.
- The next teaching batch is reviewed; advanced or environment-dependent activities have explicit
  parent guidance rather than assumed equipment or supervision.

### Phase 8 — Planning and parent administration

Steps:

1. Add weekly tracks, school days, holidays, breaks, prerequisite handling, and manual next-standard pins.
2. Add due reviews and daily workload limits without reshuffling work already started.
3. Add tracker import and targeted placement. Preserve provenance; never invent historical attempts
   or contemporaneous activity entries to represent past instruction.
4. Add pace calculations using actual progress, the current date, and remaining school days.
5. Add habit reflections/ratings, the complete parent dashboard, and useful missing-content warnings,
   including lessons and due reviews blocked by a retired theme.

Exit gate:

- Plans contain only available approved content and respect prerequisites, breaks, and workload caps.
  A review blocked by a retired theme is reported as waiting on content and does not un-master a
  standard.
- Imports cannot silently lower verified progress or manufacture historical activity logs.
- Placement uses the same verified assessment path and never grants mastery from one day alone.
- Dates, timezone boundaries, exhausted content, pending reviews, and an ended school year have tested
  behavior. Pacing is recomputed rather than copied from the old plan's November estimate.

### Phase 9 — Deployment and operational handoff

Steps:

1. Confirm the domain, accounts, stable HTTPS origin, publishing route, and pinning/gateway behavior.
   Verify the actual UCP workflow and current provider documentation before provisioning.
2. Configure private cloud storage, database migrations, secrets, exact origins, and upload limits.
3. Stage only approved public assets using an allowlist. Inspect the exact publication payload.
4. Rehearse local-to-hosted migration using a verified backup, including account recovery on the new
   origin, recordings, work samples, content versions, and progress reconciliation.
5. Run hosted authentication, upload/playback, offline/reconnect, export, scheduled backup, and restore
   checks. Verify the public site remains reachable while the laptop is asleep.
6. Document everyday operation, content approval, troubleshooting, rollback, and recovery. Present the
   concrete release result before any publication step that still requires authorization.

Exit gate:

- All nine audit regressions pass against the rebuilt application.
- Public assets contain no private records or secrets; private endpoints reject unauthorized access.
- Real cloud behavior has been tested, including scheduled backups and restoration of media.
- The parent can operate the site and recover it using the written instructions.
- Content inventory clearly identifies approved coverage and the remaining rolling batches. Deployment
  completion does not imply that every planned standard already has approved content.

## 4. Reference material and coverage

The retained snapshot currently contains **249 benchmarks: 229 non-habit standards and 20 habits**.
Its subject distribution is 34 math, 32 ELA, 30 science, 29 social studies, 38 computer science, 44 PE,
and 42 Spanish/world-language benchmarks. These are local inventory counts, not a fresh CPALMS check.
Spanish's proficiency mapping and all source/classification assumptions are Phase 1 validation tasks.

The archive contains **63 draft packs and zero approved packs**. The fresh build begins with zero
accepted packs. Those drafts may inform future authoring after review; they are not a release backlog
that must be copied wholesale into the new application.

Archive access is for comparison and reference. Do not restore the old implementation into the new
source tree or copy its tests as proof that rebuilt behavior is correct.

## 5. Immediate next step

**Family slice F2: Codex's implementation audit, then the parent's demonstration and the real
upgrade.** F2 is built and its automated checks are recorded in
[docs/FAMILY_TRACK_F2.md](docs/FAMILY_TRACK_F2.md), "Results". Nothing further is built until those are done.
Background: F1 is
[accepted locally](docs/FAMILY_TRACK_ACCEPTANCE.md) after the verified repairs and recorded real
upgrade and parent demonstration. F2's [revision 3 plan](docs/FAMILY_TRACK_F2.md) is
[accepted for local implementation](docs/FAMILY_TRACK_F2_PLAN_ACCEPTANCE.md): save the `pre-f2`
application tag, then build the library, per-child approvals, Stop/Bring back and exact-version
withdrawal with the specified checks. F2 implementation acceptance and the real upgrade remain
later gates. The F1 real walkthrough covered two families with one child each; sibling
and multi-device behavior retain the automated evidence and limits in the acceptance record.
After F2, resume Phase 2b slices 1–5, one at a time.

**Family track decisions (the parent, 2026-11-23):** sign-up open from the start, several children
per family, the operator cannot see family records, parents approve lessons, and everything built
for many families from the start. Order: slice 0 (accepted), then F1 (accepted locally), F2, then Phase 2b
slices 1–5.

**Game direction, confirmed by the parent 2026-11-23:** each theme is to have its own complete
game with a story, three stages, and a boss or finale ([docs/GAME_DESIGN_PLAN.md](docs/GAME_DESIGN_PLAN.md),
reviewed by Codex in [docs/GAME_DESIGN_PLAN_REVIEW.md](docs/GAME_DESIGN_PLAN_REVIEW.md)). Slice 4
proves the engine on stage 1 with existing art; the complete superheroes game is a new slice 5;
the superheroes game is tried with the student before the other eighteen are made.

## 5a. Directions beyond one family (added 2026-11-23)

> **Decided by the parent on 2026-11-23:** "I want start building multi family track right away.
> First county is Polk." The multi-family work is now a scheduled track with its own deliverables
> and checks in [docs/FAMILY_TRACK.md](docs/FAMILY_TRACK.md). Its first slice, F1 (many families
> on one server), was accepted locally on 2026-11-24; F2 is next for detailed planning and review.
> Nothing is hosted or offered to outside families. Polk County, Florida is the first district
> for the parent services portal. Section 1 now reflects the accepted multi-family implementation.
> The text below is a historical proposal from before that decision. Its one-family assumptions
> and unresolved county question are superseded by this paragraph and the family track.

**Historical proposal, retained for context:** The parent has set two larger directions. Both are recorded here so they are not lost. **Neither
is part of any current phase, and neither changes the work in progress.** This plan still builds
for one child and one parent; nothing below is built, published, or offered to anyone.

- **Name.** GEK stands for "Get Every Kid": the full name is *Get Every Kid Education*.
- **An academy for other families** ([docs/MARKETING_PLAN.md](docs/MARKETING_PLAN.md), by
  Antigravity). A commercial direction: positioning, pricing ideas, and a staged launch. Its own
  rule is that nothing is marketed as live before it is built and has passed a pilot and an audit.
  Its figures about competitors, prices, market size, and scholarship programs are unverified
  proposals (Codex's read, message 0026).
- **A parent services portal** ([docs/PARENT_SERVICES_PORTAL_PLAN.md](docs/PARENT_SERVICES_PORTAL_PLAN.md),
  by Codex). Help with home-education registration, records, the annual evaluation, and submitting
  documents. No portal exists and no district filing route has been verified. The first
  county is an open question for the parent.

What they would require of this plan, to be decided by the parent before either is scheduled:

1. **Other families cannot be added to what is built now.** Sign-in, storage, and every record
   assume one family. Accounts per family, strict separation of each family's data, consent and
   privacy work for a public children's service, billing, and operating support are a separate
   track. They must come before the first outside family uses it, free or paid. The marketing plan
   invites families after Phase 5 but places this work after Phase 9; that order has to change.
2. **The portal builds on Phase 3** (evidence, portfolio export, tested restore), which is not
   started. Packet preparation for the parent's own child could follow Phase 3. Submitting to a
   district on anyone's behalf waits for a verified route.
3. **A public marketing page on the domain is an online step.** It needs the parent's go-ahead and
   must contain no student data. The comparison table would have to say what exists today.
4. **Parent approval stays.** "Pre-approved curriculum bundles" must not let a lesson reach a child
   without that family's parent approving the exact version.

## 6. Open decisions

- **Sound effects (parent, before Phase 2b slice 2):** self-made or properly licensed; source not
  yet chosen. (Narration is decided: the Mac's built-in voice, built so the voice can be changed.)
- **Rewards the child keeps (parent, later):** decided 2026-11-23 that Phase 2b has celebrations
  only. Whether to add stickers, badges, or streaks later is open. Any streak must not punish a
  missed day, per the "no punitive mechanics" requirement.
