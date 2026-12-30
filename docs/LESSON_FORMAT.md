# The lesson format (plan step 4): deliverables and checks

**Draft 4 design accepted for L1; implementation checkpoint updated December 16, 2026.** L1 software [passed review](CLAUDE_0091_L1_REAUDIT.md); the formal F12 exit entry remains separate from recorded parent content approvals. L2 [passed review](CLAUDE_0095_L2_REAUDIT.md), and L3a [passed review](CLAUDE_0101_L3A_REAUDIT.md). [The latest L3b review](CLAUDE_0475_L3B_REAUDIT.md) closes R5 and verifies T2 diagnostics, while the historical failure cause remains unknown. [T3 full failed-run output passes review](CLAUDE_0566_T3_REVIEW.md) at `891cdc5`. [L4a printing is accepted](CLAUDE_0542_L4A_REAUDIT.md) on `7540162`.

[L4b, the parent curriculum view, is accepted](CLAUDE_0623_L4B_REVIEW.md) at `f1fffd2` and merged locally at `551bbda`. [L5a's server and discovery implementation is accepted](reviews/codex/L5A_1145_DIRECTORY_RECHECK.md) at `b766444` and merged locally at `3bfdf99`. The [checker-3 format changes are accepted](reviews/codex/L5_FORMAT_1169_REVIEW.md) at `4ba9dcb` and merged locally at `e3c5707`: stage answers fit the game's 200-character limit, the reading sheet accepts a bundle, and L5A-N1 is closed. Game pages, preview and child play remain unbuilt; the two proposals in [L5 section 13](LESSON_FORMAT_L5.md#13-after-the-first-lesson-for-a-game-was-written-2026-12-16) also remain unbuilt. These scoped reviews do not approve a game release or a later phase.

The owner directly confirmed that GEK continues while Homestead Office development is paused as separate UCP work. Dated audit reports retain their original scope and results.

Draft 3 answered Codex's review of draft 2 ([LESSON_FORMAT_REVIEW.md](LESSON_FORMAT_REVIEW.md),
findings LF-P1 to LF-P5); section 9 lists what changed. Draft 4 answers the review of draft 3
([LESSON_FORMAT_REVIEW_3.md](LESSON_FORMAT_REVIEW_3.md), findings LF3-P1 and LF3-P2) and
changes only section 3.8 rules 3 and 4 and check F8; section 10 lists it. The parent said directly "Yes" to
writing these deliverables. Building any part needs the parent's word at that time.

The Format 2 checker and reading sheet are under review. Section 3.10 records the story, teaching and voice pack contract for those tools.

Sources: [NEW_PLAN.md](../NEW_PLAN.md) build order step 4; decisions D1, D13 to D17, D21 and
D24 to D26 in [PLAN_DECISIONS.md](PLAN_DECISIONS.md); [WORKSHEET_DESIGN.md](WORKSHEET_DESIGN.md);
[GAME_INTEGRATION_CONTRACT.md](GAME_INTEGRATION_CONTRACT.md) sections 2, 7, 9 and 11; the
existing packs (`api/src/packs.js`); the worksheet packages under
`content/worksheets/grade-2/math/`.

"The author" is the curriculum and worksheet author: **Clapp** (D24). AG keeps games and art.

**Already decided by the parent, directly, 2026-12-08:** Clapp is the author (D24); a lesson
may be released before its game exists (D25); the author's print pages travel with the lesson
as plain pages with no script (D26). The implementation status above supersedes the original
draft-only status; exact content approval/release and later game integration remain separate.

## 1. What this step is for

Today the same lesson exists in unconnected pieces: the builder's early pack, the questions
inside a game preview, and a worksheet package. D21 asks for **one reviewed source per lesson**
from which the application serves the game's questions, the worksheet in print and on the
device, the checks, and the parent's key. This step defines that source, and the tool that
refuses a source which breaks its rules.

## 2. What was found in the existing files

Read on 2026-12-08. Observations for the format, not audit findings.

1. **The seven older worksheet packages do not share one shape.** "Apply and explain" is an
   object in three and a list in four; older items carry a `deviceControl` and the Map 2 items
   none; the keys use at least six shapes. A server cannot mark from that without one rule
   per shape.
2. **The on-device worksheets mark in the page.** Right for a preview; in the application the
   key stays on the server.
3. **The game previews hold their own questions.** A connected game holds none.
4. **Print pages kept by hand beside the data drift.** Codex's QG-R1 (12 of 39 tasks missing
   on the device) is the example. Clapp's M1-L04 package already generates its pages from its
   data with the author's own tool, and Codex confirmed they rebuild byte for byte.
5. **The old pack format uses generated questions written by the builder.** Under D21 the
   builder writes no new question content.

## 3. What one lesson version contains

One folder per lesson version, server-side only, never in `site/` and never in a game bundle.

| Part | Holds | Who may ever see it |
| --- | --- | --- |
| `lesson.json` | Identity, the standard, world, teaching blocks, every question without its answer, the worksheet's order, the game stages, the checks | Parent and operator in full. A child receives it one screen or one question at a time |
| `key.json` | For every question: the answer rule, accepted alternatives, the explanation, and for written work the parent's review guide | Server, parent and operator. Never a child's browser, never a bundle |
| Print pages | The student sheet(s) and the parent guide, as plain pages with no script (D26) | Student sheets: parent, and the child once approved. Guide: parent only |
| Pictures | Only by reference to a pinned theme kit (id, version, hash), as packs do today | As the theme kit allows |

**3.1 Identity and place.** `lessonId`, `version`, grade, subject, map and position in the
sequence, title, skill id, prerequisites. A version is never edited after release; a change is
a new version that each parent approves again, as today.

**3.2 One assessed standard per lesson (LF-P5).** A lesson in this version of the format
declares **exactly one** standard, which must exist in `inputs/standards/standards.json`. Every
question gives evidence for that standard, and the mastery check's pass mark decides mastery
of that standard and nothing else. A lesson declaring two is refused. Every existing lesson and
worksheet package is already one standard. Assessing several standards in one lesson needs its
own rules (how many questions each, what is recorded when one fails) and is not designed here;
until it is, such a lesson cannot be released. Thinking-habit codes (MTR) may be listed for
the parent's reflection; they are never assessed.

**3.3 Teaching blocks.** The worksheet's first three sections (goal and preparation, teach the
idea, worked examples) are lists of **teaching blocks**: each has an id, a kind (text, list,
worked step, vocabulary entry) and its words, and may show a figure. Worked examples show
their solutions on purpose. Teaching blocks hold no questions and nothing is marked.

**3.4 Questions: one list, each written once.** Every question has a stable id, an **item
type** from the register in 3.5, its prompt, and the data its type needs (options, field
labels, units, a figure). Its answer is in `key.json` under the same id. A question is then
*used* by reference: in a worksheet section, a game stage, a check. The device worksheet and
the game are drawn from this list and hold no copy. The print pages are a second copy by
nature (D26); section 4 says how they are held to the list.

**3.5 Item types are registered, with the server's marking rule written and tested first.**
The register starts with the three types the game contract accepts (`number-entry`,
`choose-one`, `build-number`). Proposed additions for the first version:

| Type | Needed by | Marked by |
| --- | --- | --- |
| `choose-many` | "select ALL expressions that equal 64" | Server: exactly the right set |
| `multi-field` | several answers to one prompt | Server, field by field, each with its own rule |
| `equation` | a field inside `multi-field` | Server: the equation is true and uses the required numbers; order of addends free |
| `number-words` | word form | Server, by the five rules below |
| `written` | "explain why…" | **Parent only.** The server keeps the child's words and never marks them |
| `value-and-written` | "find the true answer and explain" | Server marks the value; the parent reviews the explanation; recorded separately |

A `number-entry` rule is one value, a written set of values, or an inclusive range ("any whole
number from 35 to 39"). The reading sheet shows the rule as written.

**Numbers written in words** (decided by the parent directly on 2026-12-08, D27; proposed by
Clapp):

1. Capital letters, extra spaces, spaces at the ends and commas are ignored.
2. A hyphen or a single space between the tens word and the ones word are both right.
3. "and" straight after "hundred" is accepted; the key shows the form without it.
4. Any digit in the answer makes it wrong.
5. A misspelling is wrong ("fourty").

Each rule gets an accepting and a refusing test (F5).

Not in the first version: number-line, ordering and comparison controls, and `pick-target`
(contract section 9). A lesson that needs one cannot be released in this format yet, and
that limit is stated in the lesson's review.

**3.6 Figures.** A figure is looked at, not operated: a number line, a base-ten picture. It is
data of a **registered kind** (for a number line: lowest, highest, step, which marks carry a
label, where a point sits). `lesson.json` holds only what is drawn; a label the child must
supply is the answer and lives in `key.json`. Where a point sits is necessarily visible, since
reading it is the task. Every figure also carries a **description in words** that gives the
same information as the drawing without the withheld label, for example "the point is six
one-unit jumps to the right of 20" (Codex's M1L04-I2). A kind is registered with three things:
its data rules, its description rule, and a **print verifier** (section 4).

**3.7 Where questions are used, and which host must support them (LF-P2).**

- **Worksheet.** Six sections in order: three of teaching blocks, then guided practice,
  independent practice and apply-or-explain as lists of question ids, plus an optional
  extension. Print and device numbering both come from these lists. Every type used here
  must be one the worksheet host supports (all registered types).
- **Game stages.** A stage is an ordered list of segments (AG0052), each with a decoration
  role from the bundle's list (`tutorial`, `main`, `bonus`, `boss`) and a draw (3.8). A stage
  may carry one `scene` tag. Roles and scene change nothing that counts. **Only the types a
  game stage can reach, by name or through a pool, must be on the pinned bundle's list.** A
  worksheet may hold `written` work beside a game that only shows `number-entry`.
- **Checks.** The mastery check and the review, as the calm screens of today: at least 8 and
  4 questions, a pass mark, no hints, answers never sent. Types here must be ones the check
  screens support; `written` is never in a check. Presentation (P1) is unchanged.

**3.8 Pools and draws: the exact rules (LF-P4).**

1. **Identity.** A question's identity is its id. A **family** is one prompt pattern with a
   table of rows; each row has its own id, and its identity is `family/row`. Two identities
   whose prompt and data come out the same are refused as duplicates.
2. **A pool** is a named list of identities. A **draw** is "these named questions" or
   "N from pool P".
3. **No repeats in one sitting.** Within one game stage or one check, an identity can be
   asked once. To keep that checkable by counting, an identity may be reachable from only one
   place in a stage: pools used in the same stage may not overlap each other or the named
   questions, and when one pool is drawn from more than once the counts are added. A stage
   that asks for more than its pools hold is refused.
4. **One order per pool for the whole sitting; each question is handed out once (LF3-P1).**
   For each stage or check, each pool is put in a starting order by identity, then shuffled
   **once** by a number worked out from the lesson version's hash, the stage or check name,
   the pool's name and the session's seed. The segment's position is not part of that number.
   Segments that draw from the pool take turns in the order they appear in the stage: the
   first takes the first N of the shuffled order, the next takes the N after those, and so
   on. Nothing is handed out twice, and rule 3 guarantees the order never runs out. The same
   session is rebuilt by the same steps, so each segment gets back exactly its own questions.

   This is the idea in AG's Number Forge preview, which keeps one list of used targets for a
   whole run, shared by every wave and the boss (`createRunClaimer` in
   `assets/previews/first-slice/skybridge-number-forge.js`); the parent suggested matching it
   (direct, 2026-12-08). Two things differ on purpose. The preview picks with the browser's
   random numbers, which cannot be rebuilt later, so here the order comes from the seed. And
   the preview lets a repeat through after 60 failed tries, so here a stage that could run
   out is refused before release (rule 3) and no repeat is possible.

   **The draw is promised only within one lesson version (LF3-P2).** The same lesson version
   and seed always give the same questions in the same order. Retyping a pool in another
   order changes the file, so it is a new lesson version with a new hash (F9) and may draw
   differently. Sittings already begun stay on the version they started with.
5. **Checks do not reuse taught questions.** An identity used by a check may not be used by
   the worksheet, a story or a game stage of the same lesson. The mastery check and the review may
   share a pool.
6. **Retakes are not promised to be different.** A new sitting has a new seed, but a pool of
   10 asked 10 at a time gives the same questions. The reading sheet states, for each check,
   how many it asks of how many, so the reviewer sees how fresh a retake can be.

There are no builder-written generators in this format. Every question a child can meet is a
written question or a written row that a reviewer can read.

**3.9 The paired game is pinned, and optional (D25).** If present: bundle id, version and
manifest hash. If absent, the lesson is a worksheet-and-check lesson. Adding the game later is
a new lesson version.

**3.10 Story and cartoon.** The story lessons plan of December 28, 2026 supersedes
the earlier video requirement in D13 to D16. Format 1 keeps its optional, empty
`video` field. In Format 2 a narrated story teaches the Learn step. The optional
`cartoon` field must be omitted or null until Phase 3 passes. A future cartoon
runs 60 to 90 seconds and is always optional. Kokoro narration is prepared from
approved scripts ahead of time. Nothing generates speech during a child's session.

### Format 2 authoring and review

Use a new version folder. Keep the earlier approved version intact. Set `format`
to `2` in **both** `lesson.json` and `key.json`, with the same lesson ID and new
version in each. Keep the other Format 1 requirements, including a pinned theme,
answer rules, questions, worksheet, checks, game pins and print parity. Remove
`video`. Add `stories`. The checker reads the exact theme manifest in
`assets/themes/<themeId>/v<version>/theme.json`. Test exemptions cannot supply art.

```sh
npm run lesson:check -- <v3-folder> --draft-unheard
npm run lesson:sheet -- <v3-folder> --draft-unheard
npm run lesson:check -- <v3-folder> --release --voice-pack <external-pack-folder>
```

Both commands accept `--baseline <Format-1-folder>` for a source elsewhere
(default sibling `v<version-1>`) and `--bundle <game-folder>`. Use exactly one
audio mode for Format 2. From Node use `checkLesson(dir, { draftUnheard: true })`
or `checkLesson(dir, { release: true, voicePack })`, with optional `baseline`
and `bundle`. The default import path cannot silently accept an unheard draft.
`--release` checks the files locally. It grants no permission to sign, upload,
approve, publish or change a family's selected version.

**Q1.** Keep the shortened teaching blocks for print and parent review. Count
whitespace-separated words in `text`, each `items` entry, or `term` and `meaning`
in goal, teach and worked. The total must be at most half the earlier Format 1
count. There is no separate 100-word ceiling. Keep all three arrays. A worked
example may sit in teach with `worked: []`. Update every student print page
to match the new blocks. The parent guide still covers worksheet answers only.

On the blocks that prepare the child, use `covers` to name worksheet identities
(including extension), named check identities and check pool names. A family
row uses `family/row`. Across blocks cover every item and group at least once.
For worked number examples give `examples` as lists of numbers that appear in
the block, including results. The checker also scans written addition and
subtraction equalities. Use fresh examples. Compare the coverage links and the
actual tasks, numbers, pictures and wording in the reading sheet. The checker
can detect repeated prompts and matching number sets. It cannot certify that
a paraphrase is fresh or that the explanation teaches the skill. Disclose
unavoidable small fact echoes for review. A repeated full check task fails.

```json
{"id":"sample","kind":"step","text":"We put 35 and 26 together. 35 + 26 = 61.","examples":[[35,26,61]],"covers":["compare-add","gp1"]}
```

**S1 to S5, S8, S11 to S14 and S17.** A lesson has one to three stories
with different short ids. Each has two to eight scenes in order. This example
shows one story and its separate question. The asset names use the robots and
inventors kit. Use the appropriate keys for each theme.

```json
{
  "id": "gear-cart",
  "title": "The cart",
  "skill": "Find one more by adding a single object",
  "namedIdea": "counting on",
  "grownupTip": "Move a button onto the tray and say the next number together.",
  "calmLine": {
    "speaker": "narrator", "clip": "calm",
    "text": "Take all the time you need. Now you can move things in the picture."
  },
  "scenes": [
    {
      "id": "scene-1",
      "art": {"backdrop":"backdrop","layers":["guideIdle"],"description":"Two gears sit on the tray. One more rolls over."},
      "narration": {"speaker":"guide","clip":"scene-1","text":"2 gears sit here. One rolls over. How many now?","spoken":"Two gears sit here. One rolls over. How many now?"},
      "action": {"kind":"question","questionId":"story-gears"},
      "miss": {
        "art": {"backdrop":"backdrop","layers":["guideEncourage"],"description":"The new gear glows beside the tray."},
        "narration": {"speaker":"guide","clip":"scene-1-hint","text":"Touch each gear once."},
        "pictureAfterMiss": "The new gear glows.",
        "pictureThatStays": "Keep the tray beside the new gear.",
        "labels": ["Tray", "New gear"],
        "childCanMove": "Slide the new gear onto the tray."
      }
    },
    {
      "id": "scene-2",
      "art": {"backdrop":"backdrop","layers":["guideCelebrate"],"motion":"gentle-hop","description":"Three gears sit on the tray together."},
      "narration": {"speaker":"guide","clip":"scene-2","text":"Three gears! You tried counting on."},
      "action": {"kind":"continue","label":"Go to practice"}
    }
  ]
}
```

```json
{"id":"story-gears","type":"number-entry","prompt":"How many gears are on the tray now?","data":{"maxDigits":2}}
```

Put the question in `questions`. Only `key.json` holds its answer, here
`"story-gears":{"answer":{"is":3},"explanation":"Two and one make three."}`
inside `entries`. Every story has a question. Each scene has one action.
`{"kind":"tap","label":"Call the cart"}` may precede a question. Never put two
taps together. Only the final scene uses `continue` and it must do so.

* Scene IDs are `scene-1` through `scene-N`. Clip IDs match them, with `-hint`
  for a miss and `calm` for the shared cue. In a multi-story lesson prefix
  **every clip** with the story ID and a dot, e.g. `gear-cart.scene-1-hint`.
  The local scene ID stays `scene-1`. Use `narrator` or `guide`.
* The caption is `narration.text`. An optional `spoken` records the exact
  approved expansion for speech, including pronunciation changes. The caption
  and spoken form are both part of the lesson identity. Each scene or hint
  caption has at most 40 words. Each story has at most 250 main words,
  excluding hints and the calm cue (Q6). The sheet also counts each scene
  with its hint and flags combined counts above 40. A lone word or formatted
  number cannot be a clip.
* Save the named idea for the final narration in both forms. Match complete
  words after Unicode, case, dash and space normalization. Keep adult terms
  and standard codes out of child copy, including `pictureAfterMiss`,
  `pictureThatStays` and `childCanMove` in retry help. `skill` and `grownupTip`
  are adult text. Art uses theme asset keys. Optional `roll-in`, `roll-away`
  and `gentle-hop` use the same static layers with motion off. Each description
  needs at least 20 characters. Compare quantities, groupings and direction
  against the picture and caption. A quantity mismatch is advisory. A1 and A2
  flag possible answer cues and scenes without a clear quantity for review.

**Q2, S9 and S10.** Practice questions are direct `number-entry` or `choose-one`
items. Reserve them for the story. The checker compares normalized prompts
with all worksheet, stage, bonus, mastery and review draws, expanding family
rows and pools. Changing ids, punctuation or the order of alternatives does
not make a task fresh. The parent sheet identifies where each question appears.

**Q3.** Keep the question open until right. On miss one, play the hint over
`pictureAfterMiss`. On miss two, replay it with `pictureThatStays` and `labels`, an array of short strings
(null retains the picture's existing labels). On miss three, enable
`childCanMove` and play `story.calmLine` once. On later misses keep the support
and add no new line. The approved six caption and spoken pairs for
`grade-2/math/m2-l04`, story `two-step` or `beeper-gear-dispatch`, use
`"calmLine": null` and unlock the pieces silently. Never fill in the answer, auto-skip,
lock, impose a wait, reorder or remove choices, show a try count, or use story
tries for mastery. Keep **Hear it again** and **Go to the check** available
throughout. From miss three offer **Take a break** and **Ask a grown-up**.
The player and API handle this behavior, account save and resume of position
and try counts, and family export and deletion (Q7). The checker validates
the data they receive.

**S18 and S19.** Mark independent reading with a teaching block such as
`{"id":"bird","kind":"passage","text":"A small bird flew."}` and use
`data-part="passage"` in print. A question or family may name that
`passageId`. Never use it in a story question. A protected passage or any
sentence of it in a clip, spoken override or option label fails. This includes
sentences inside quotation marks or brackets. Decimal points stay inside a
number. A sentence split across successive reachable clips is flagged for human
review, checking captions and spoken forms separately.

For K
and Grade 1 require `choose-one` and add `optionPictures` on the question,
an array of theme keys in `data.options` order. Each option still has `id`
and `label`. Speak every complete label in the scene. The checker uses
`spoken` when present and falls back to `text`. Arithmetic choices must be
distinguishable by ear. For example, for `2 + 1` and `2 − 1`, “Is it two plus
one or two minus one?” covers both. Saying only “two plus one” fails even if
both choices are in the caption. Whole numbers can use English number words.
Use “times” for `×` and “divided by” for `÷`. Check with a person that the
child can choose, retry and finish without reading.

### Narration packs and release checks

**Q4, Q5, S6, S7, S15 and S16.** Leave the lesson folder at 40 files or
fewer. No audio file or manifest goes inside. Its SHA-256 identity covers the
authored lesson, key and print bytes. A separate pack pins that identity.
One story uses `<pack>/narration-manifest.json`. For several stories, each
uses `<pack>/<storyId>/narration-manifest.json`. Paths below are relative to
the manifest directory.

* Use `schema: 2`, `lessonId`, `version`, `identity` (lesson folder hash),
  `storyId`, `engine: "kokoro"`, `defaultVoice`, `voices[]` and optional
  `clipsPending`. For finished recordings include `kokoroVersion`,
  `modelSha256`, `lexiconSha256` and `generatedOn`.
* Each voice has a unique `voiceId`, unique `displayName`, `kokoroVoice`
  and `clips[]`. Each finished voice requires positive integer `revision`,
  positive `speed`, `listenedBy` and `listenedOn` covering the entire story
  and hints. Dates use YYYY-MM-DD or UTC timestamps. Every submitted voice
  must include the default or accompany it in the same manifest.
* Every voice has exactly one clip per scene, hint and applicable calm cue.
  Each clip has `id`, exact `script` matching `text` and exact `spokenText`
  matching `spoken` (otherwise `text`). Optional `phoneticOverrides` record
  word and spokenAs pairs already in those strings. Finished clips require
  `scriptApprovedBy: "owner"`, `file: "audio/<voiceId>/<clipId>.mp3"`,
  `sha256`, `bytes`, `durationMs`, `sampleRate`, `channels: 1` and the
  external WAV `masterSha256`. Use plain files up to 1,000,000 bytes each.
  No links, missing clips, extra files or unused clips. Limit each clip
  to 30 seconds and each voice's story to five minutes including hints.
* In `--draft-unheard` mode a pack may be absent. The result has
  `clipsPending: true` and uses captions. Keep the 40 pinned English slots
  (default `af_heart`), or `ef_dora` for Spanish. An optional draft manifest
  lists every slot. It may use `voice: "OWNER_PENDING"` in place of a preset.
  Omit or null out generation, recording, revision and listening fields.
  A draft may reserve the corresponding MP3 or WAV filename. No actual media
  belongs there. Time estimates use 2.5 spoken words per second.
* The release check compares files, metadata, frame lengths, script pairs
  and pins. The parent reading sheet includes each manifest digest and voice
  review record. A person must listen to the recordings, check the external
  masters and review phonics and Spanish with the owner. The operator signs
  each voice revision separately. For the operator payload strip the story prefix from each clip id. The API prefixes the local clip id once with the story id in the media route. The signed-in API serves the approved
  revision and digest with private, no-store caching. Neither signing nor
  serving occurs in these commands.

**S20.** A theme marked `requiresAccuracyReview` needs
`accuracyReview: { reviewedBy, reviewedOn, manifestSha256 }` in the lesson,
bound to the pinned theme manifest, before release checks can pass.

**3.11 Not decided here.** Map and reward completion (D1), race time (D2), certificates
(D19), the release system for game bundles, and how the on-device worksheet looks.

## 4. Print pages and how they are held to the lesson (LF-P1)

D26 stands: the author's own layout, as plain pages with no script, no outside addresses and
no inline handlers; the application supplies the print button. The author is free to generate
the pages from `lesson.json` with the author's own template tool, as Clapp already does.
However they are made, the checker treats them as a second copy and compares content, not
only ids:

- **Every block is marked** with the id of its teaching block or question, and its parts are
  marked by role: prompt, each option, each field label, unit, each worked step.
- **Words must match.** The text of each marked part must equal the lesson's text for that
  part (differences in spacing and line breaks aside). Options must be the same options in
  the same order. A page whose question 3 says 54 where the lesson says 53 is refused.
- **Completeness and order.** Every teaching block and worksheet question appears exactly
  once, in the lesson's order, with the lesson's numbering. The parent guide's answers are
  compared with `key.json` the same way.
- **Figures.** Each drawn figure is marked with its kind, and its marks carry their values
  (each tick, each label, the point). The kind's **print verifier** reads the drawing and
  confirms it shows the lesson's data: the same ends and step, the same labels and no
  others, the point at the right place between its neighbours. The figure's description in
  words must be on the page as the drawing's text alternative and match the lesson's. A
  figure kind with no verifier cannot be used.
- **Answer spaces are empty.** The places where a child writes are marked and must contain
  nothing.
- **Unmarked text** (titles, name line, decoration) is allowed and is listed on the reading
  sheet for a person to read.

Limit, stated plainly: the verifier reads the marked structure of the drawing, not its
pixels. A reviewer still looks at the printed page.

**Added 2026-12-15 with part L4a (checker `gek-lesson-check/2`).** A print page must also be
one the application's print screen will show whole: only the elements and attributes on the
screen's own list (`site/js/print-rules.js`), a `<link>` or `<style>` that carries nothing
but `media` and `type`, and stylesheet text that fetches nothing however it is spelt (CSS
escapes are read). The rule is `print-showable`; see
[LESSON_FORMAT_L4.md](LESSON_FORMAT_L4.md) section 3.7.

**Added 2026-12-16 with part L5 (checker `gek-lesson-check/3`).** A question a game stage can
reach must have an answer of at most 200 characters, written out, because the game is told it in
one message. The rule is `game-answer`; see [LESSON_FORMAT_L5.md](LESSON_FORMAT_L5.md) section 13.

## 5. What "no answer reaches a child" means in L1 (LF-P3)

L1 is a checker of files. It can enforce structure; it cannot test delivery, which does not
exist until L2 and L3 and gets its own tests there.

**Enforced (refused if broken):** `lesson.json` holds no key field; a check question has no
hint; answer spaces on student pages are empty; a figure holds no withheld label; a student
page contains no block from the parent guide.

**Advisory (listed for a person, never refused):** a practice or check question whose prompt,
hint, placeholder or figure description contains one of its own accepted answers. A rounding
lesson rightly has 50 on its number line and among its choices, so a match is a thing to
read in context, not a fault. Worked examples are expected to show their answers and are not
listed.

## 6. The work in parts (one at a time; each needs the parent's word)

| Part | Delivers | Touches the application |
| --- | --- | --- |
| **L1** | The format written out exactly, the checker (`npm run lesson:check <folder>`), the type and figure registers with their rules, and the reading sheet | No |
| L2 | The library takes a lesson version as a draft; operator and parent preview; release and withdrawal as today | Yes |
| L3 | The on-device worksheet in the application: server marking, drafts, stop and resume, honest save failures, written work kept for the parent | Yes |
| L4 | Parent's curriculum view and printing at any time | Yes |
| L5 | A connected game draws a lesson's questions | Yes; needs the game go-ahead |

L1 is specified in section 7 and L2 in section 11.

## 7. Part L1: acceptance checks

L1 changes nothing under `site/` or `api/` that the running application uses.

| Check | Passes when |
| --- | --- |
| F1 | A complete lesson folder is accepted, and the checker says what it read: questions by type, by section, by stage, by check |
| F2 | Each rule has a test folder that breaks only that rule and is refused with a plain sentence naming the place. Removing any one rule from the checker makes a test fail |
| F3 | Structure of section 5: each enforced rule has a refusing fixture. Controls that must be **accepted**: a worked example showing its answer; a choice list that contains the right answer; a number line labelled with a multiple of ten that is also an answer. A prefilled answer space is refused |
| F4 | **Print parity (section 4).** With ids and order left intact, each of these is refused: one changed prompt word or number; one changed, missing or reordered option; one changed field label; one changed worked step; one changed figure value, label or point position; a missing or changed figure description; a changed answer in the parent guide |
| F5 | Every item type's marking rule has tests for right, wrong, malformed and every accepted alternative; each of the five number-words rules has an accepting and a refusing case; set and range rules are tested at both ends |
| F6 | **One standard.** A lesson with one existing standard is accepted; an unknown standard, two standards, or a prerequisite that does not exist is refused |
| F7 | **Hosts.** Accepted: a worksheet with `written` work beside a game stage that draws only `number-entry`. Refused: a game stage that can reach, by name or through a pool, a type its bundle does not list; a check containing `written`. Pins name an exact version and hash; "latest" is refused |
| F8 | **Pools (3.8).** Refused: overlapping pools in one stage; a stage asking more than its pools hold; a pool that exactly meets the count is accepted and yields every member once; duplicate rows; a check identity also used by the worksheet or a game stage. **One pool drawn by several segments:** a pool of 8 drawn 4 and 4 gives all eight once; a pool of 8 drawn 3 and 3 gives six different questions; in both, no identity appears in two segments, over several thousand seeds, and rebuilding the sitting gives each segment back the same questions in the same order. **Same version:** the same pinned lesson version and seed give the same questions in the same order. **Different versions:** a pool retyped in another order is a different lesson version (F9) and is not required to draw the same; a sitting begun on the earlier version still rebuilds from that version. Over several thousand seeds no sitting repeats an identity |
| F9 | One folder always has one identity (a hash over its files); changing one byte changes it |
| F10 | **The reading sheet.** One command prints every question a child could meet with its answer rule and where it is used, every pool member and family row, each check's "asks N of M", the advisory list of section 5, and the unmarked print text. It lists; it does not judge. The parent's rule that questions make sense and teach is met by people reading it |
| F11 | Every existing suite still passes; the scanner gives 90 or better on each scope of the new code with nothing excluded; Codex audits |
| F12 | **Human checkpoint, not mine to pass:** the author converts one real lesson (M1-L04 is the candidate) and the checker accepts it; the parent reads its reading sheet |

Test folders use invented, plainly labelled content ("TEST QUESTION 3"), which the real server
will refuse to import, as it refuses test packs today. The builder writes no curriculum
question.

## 8. Open points and limits

- **Not taken in:** AG's optional starting pieces for `build-number`. It changes the game
  contract's item data, agreed as draft 3, so it needs its own small contract change when a
  lesson needs it. No Map 1 lesson does.
- Written work needs a parent review screen, which does not exist. Until L3 defines it,
  `written` answers are kept, shown to the parent, and count toward nothing.
- The existing packages do not fit this shape. Converting them is the author's work and
  makes new versions; accepted files stay as they are.
- The marked-up print page asks more of the author's template than the M1-L04 preview has
  today. Clapp has said the scriptless conversion comes when the lesson moves to this format.
- A checker proves shape and parity. It cannot prove a lesson teaches well.

## 9. What changed from draft 2 (answers to Codex's review)

| Finding | Answer |
| --- | --- |
| LF-P1 print parity was ids and order only | Section 4: marked parts, word-for-word comparison, figure verifiers, descriptions, and the F4 fixtures Codex named. The sentence that no format holds a copy is corrected (3.4) |
| LF-P2 game compatibility checked against every item | 3.7 and F7: only what a game stage can reach; worksheet and check types judged against their own hosts; both fixtures added |
| LF-P3 answer-text rule against teaching | Section 5: enforced structure separated from advisory matches; F3 narrowed to what L1 can show, with the accepted controls |
| LF-P4 pool sampling unspecified | 3.8 and F8: identities, no overlap in a stage, capacity by counting, fixed order then seeded shuffle tied to the lesson version, checks apart from taught questions, retake freshness stated and reported |
| LF-P5 several standards under one pass mark | 3.2 and F6: exactly one assessed standard per lesson; more is refused until its own rules are written |
| Sections 3.2 and 3.5 disagreed about the first three worksheet sections | 3.3 and 3.7: they are teaching blocks; the last three are question lists |
| Accessible position for a figure's point | 3.6 and section 4: a required description in words, verified on the print page |
| Empty video field | The original placeholder is retained for Format 1. Section 3.10 records the later story decision. |
| "Nothing approved" | The header separates D24 to D26 (decided) from building (not approved) |

## 10. What changed from draft 3 (answers to Codex's second review)

| Finding | Answer |
| --- | --- |
| LF3-P1 several draws from one pool could repeat a question | 3.8 rule 4: each pool is shuffled once for the sitting and segments take successive, separate slices of that order. This follows the run-wide used list in AG's Number Forge preview, as the parent suggested, made rebuildable from the seed and with no fallback that allows a repeat. F8 adds one pool drawn by two segments, at capacity and below it, with repeat and rebuild checks |
| LF3-P2 the hash-based seed contradicted "retyping a pool changes nothing" | The promise is narrowed: the draw is stable within one lesson version. A retyped pool is a new version and may draw differently. F8 now says which comparisons are same-version and which are not; F9 is unchanged |

Nothing else changed. The four findings closed in the second review and decisions D24 to D27
are as they were.

## 11. Part L2: the library takes a lesson version as a draft

Built 2026-12-09 on the parent's direct word ("Start L2"). No design review came first: this
section was written with the build, and Codex audits both together. L1's check F12 (the parent
reads a real lesson's reading sheet) was still open when L2 started; L2 gives that reading a
place in the application but does not close it.

### 11.1 What it does

1. **Folders arrive as drafts.** Each time the local server starts, every folder under
   `content/lessons/` that holds a `lesson.json` is checked by the L1 checker. A folder it
   accepts is stored in the library as a draft, with every byte of its files, its identity
   (F9), its reading sheet (F10) and the checker's name. A folder it refuses is not stored; the
   operator sees why, with the rule's name. A lesson's theme pin is held to the theme kit in
   `assets/themes/` on the same computer: the kit must be there, its `theme.json` must have the
   pinned hash, and it must say it is that theme and version. Otherwise the folder is not stored.
   A kit still marked for an accuracy review is accepted, and the reading sheet carries a note.
2. **The operator reads and releases.** The operator's page lists the drafts, shows a draft's
   reading sheet and file list, and releases those exact files. A release is refused unless the
   request names the draft's identity, the stored files still give that identity, and the draft
   was accepted by the checker this server ran.
3. **Withdrawal** works as for the earlier packs: a reason, once, and it cannot be undone.
4. **A parent reads released lessons:** the list, and each one's reading sheet with every
   question and its answer rule. Drafts and withdrawn versions are not shown.
5. **Nothing reaches a child.** No child or family is named anywhere in this part, there is no
   student route to these tables, and a parent cannot approve a new lesson for a child.

### 11.2 Choices made in the build (each can be changed; none was the parent's decision)

| Choice | Why |
| --- | --- |
| A parent can read a released lesson but cannot give it to a child | A child has nothing to open until the worksheet exists (L3). Approval for a child comes with the thing it approves |
| A lesson that names a game can be a draft but cannot be released | The game's real bundle is not checked here, and no game draws a lesson's questions until L5. D25 already lets a lesson be released with `game: null` |
| A pinned theme does not stop a release (changed after audit finding L2-P1) | Every real lesson must pin a theme (L1), so blocking themes left no real lesson releasable. This part draws nothing of a theme; what it can check is that the pin names a real kit exactly, and the import checks that |
| A kit marked for an accuracy review gives a note, not a refusal | Whether a lesson on such a theme is ready is for the person reading it. The note is on the reading sheet they read |
| The print pages are not shown in the application (ended by part L4a, [LESSON_FORMAT_L4.md](LESSON_FORMAT_L4.md): they are now shown and printed) | The site's security policy forbids the inline styles a preview would need, and showing an author's page safely is part of L4 (printing). The checker already holds each page's words and drawings to the lesson; the operator can open the files on this computer |
| The checker runs in the local server at start, not inside a request | It reads folders from disk. A release then trusts three things it can verify itself: the identity, the stored bytes, and the checker's name |
| A draft accepted by an older checker cannot be released until it is checked again | The checker's rules changed four times during L1's audit. `CHECKER` in `tools/lesson/check.mjs` names the rule set and must be raised whenever a rule changes what is accepted |
| If the checker or the standards list cannot be loaded, the server still starts | Families must not lose the application over a lesson tool. The operator is told, no folder is read, and nothing can be released |
| Only folders the checker accepts are stored | Every draft in the library is then one a person may sensibly read |
| Test lessons (`themeExempt`) are refused unless the server allows test packs | The same rule as the earlier packs |
| The earlier packs, their generators and their library are untouched (D28) | The two libraries sit side by side until the new curriculum replaces the old |

### 11.3 What changed in the application

- `api/migrations/0008_lessons.sql`: tables `library_lesson`, `library_lesson_file` and
  `library_lesson_event`, with database rules: a version that has left draft cannot change, nor
  can its files; state only moves draft, released, withdrawn; the record is append-only. No
  family or learning table is touched. **The real installation is upgraded the next time the
  parent starts the server**, after the usual checked backup.
- `api/src/lessons.js` (the import and the operator's routes) and `api/src/lesson-library.js`
  (the parent's two read routes). `tools/lib/lesson-folders.mjs` and four lines of
  `tools/dev-server.mjs` find and check the folders.
- `site/js/lessons.js`: a card on the operator's page and a card on the parent's page. A tap
  that opens a lesson makes everything the page asked for earlier out of date, so a slower reply
  for a lesson opened before cannot replace the one opened after it (audit finding L2-I1).
- `tools/check-scope.mjs` rule 4: only `lessons.js` may write the three tables, and it may
  register operator routes only.
- One line in L1's `tools/lesson/check.mjs` (`CHECKER`). No checker rule changed.

### 11.4 Acceptance checks

| Check | Passes when |
| --- | --- |
| K1 | An accepted folder becomes a draft holding every byte; the identity worked out from the stored files is the checker's |
| K2 | Not stored: a folder the checker refuses; a test lesson on a server that does not allow them; files that do not give the checked identity; a file name that is not a lesson file |
| K3 | The same folder again changes nothing. A changed draft is replaced whole, old files gone. Two folders with one number: the first is kept and the second reported. A draft from an older checker is checked again |
| K4 | The operator sees the reading sheet, the files and why a draft cannot be released yet; the list holds no lesson text |
| K5 | A release is refused, and nothing written, for: a wrong or missing identity; a blocked draft; stored files that no longer give the identity; a draft replaced between the check and the write. A release is recorded once |
| K6 | A released version does not change: a changed folder is refused, and the database itself refuses a change to the row, its files or the record |
| K7 | Withdrawal needs a reason, works once on a released version only, and cannot be undone |
| K8 | A parent reads released versions and their sheets; a draft, a withdrawn version and a missing one all answer "not found" |
| K9 | Only the operator can read drafts or change anything; a child and a signed-out caller get nothing from any of the routes; nothing of a new lesson is in a child's day. The six new routes are in the written list of who may call each route (check X1), which tries every kind of caller against every route |
| K10 | Importing, releasing and withdrawing change no row of any family and no row of the earlier packs' library |
| K11 | The ownership check fails if another file writes the lesson tables or `lessons.js` gains a parent or student route |
| K12 | Upgrade: a database from before 0008, in use by families, gains the tables after a checked backup with every earlier row unchanged; a failed upgrade leaves it as it was; starting again imports nothing twice. A server that cannot load the checker still starts and says so |
| K13 | In real Chrome: the operator sees drafts and the refused folder, is told why a game lesson cannot be released, reads a sheet and releases; a lesson with a pinned theme and no game is released too; the parent then reads it and has no way to give it to a child; after withdrawal the parent no longer sees it; for the operator and for the parent, a lesson opened earlier whose reply comes late never replaces the one opened after it (late reply, both replies late with the earlier first, and a late reply after Back); no script error or security-policy report |
| K14 | Removing any one safeguard makes a named test fail (`npm run test:lessons-library-removals`). The late-reply safeguard is in the page, so it is checked by hand: with it removed, K13 fails |
| K16 | On a server with normal settings (test lessons not allowed), a lesson with a pinned theme and no game is imported, read by the operator, released, read by a parent and withdrawn. With a game as well it is still not released |
| K17 | A folder is not stored if its theme pin names a kit that is not on this computer, a hash that is not the kit's, or a kit that says it is another theme; a theme id is never used as a path. A kit marked for an accuracy review puts a note on the reading sheet. A draft accepted before this rule is checked again before it can be released |
| K18 | A theme kit file that is not JSON, is not a manifest object, or cannot be read refuses the one lesson that pins it, by name; the other folders are still checked, stored and releasable |
| K15 | Every existing suite still passes; the scanner gives 90 or better on each scope of the new code; Codex audits |

### 11.5 Limits

- "No answer reaches a child's browser" is shown here only by absence: there is no route. The
  real delivery tests belong to L3, when a child first receives questions.
- The reading sheet is plain text made by the checker's own code at import. It is stored with
  the version and is not remade when the checker changes after release.
- A hosted (Worker) deployment has no checker and so releases nothing. Online use is not part
  of this step and needs its own go-ahead.
- A draft whose folder is removed from disk stays a draft; there is no way to delete it yet.
- The theme kit is checked when the folder is imported, not again at release. A kit removed
  from this computer afterwards does not stop the release of a draft that was checked against it.
- The theme-kit check is one file's hash and its two names. The kit's pictures are not looked
  at, and a theme accuracy review is recorded nowhere in the application yet.
- Tests use invented TEST lessons and an invented TEST theme kit. The author's real M1-L04 folder
  was only read: on 2026-12-09 it was accepted, with its pin matching the superheroes version 2
  kit, and under normal settings nothing blocked its release. It arrives as a draft on the real
  installation's next start. Whether it should be released is for the parent's reading (F12).

### 11.6 After the audit of 2026-12-09 (`docs/CLAUDE_0093_L2_AUDIT.md`)

| Finding | What changed |
| --- | --- |
| L2-P1 no real lesson could be released | The theme blocker is gone; the theme pin is checked against the kit at import (11.1, K16, K17). The first report to the parent said M1-L04 would be releasable; as built then, it was not |
| L2-I1 an older opening replaced the newer lesson | Each opening supersedes what was asked before (11.3, K13), for the operator and the parent |
| L2-S1 the scanner on every changed file scored 69 | The section-divider comments in `api/src/app.js`, `site/js/app.js` and `tools/dev-server.mjs` are plain comments, the local server's file-path parsing uses its own address, and an unreadable test-control file is reported. That scope now scores 90. What remains is the size of two older files and two older page functions; splitting them is a change to accepted code that was not made here |
| L2-R1 (re-audit `docs/CLAUDE_0094_L2_REAUDIT.md`) a theme kit file that could not be read or parsed stopped every folder's import | The read, the parse and the shape of the manifest are each handled in the theme-kit check and become that one folder's problem (K18). A failure of the checker itself still stops the whole import and every release |

### 11.7 The reading sheet laid out to read (2026-12-10)

The parent read the real lessons on the operator page on 2026-12-10 and said the sheet was not
in an easy to read format: it was one block of fixed-width text. The page now lays the same
sheet out to read. Nothing on the server changed: the stored sheet, the routes, what a release
is bound to and the database are as accepted at `927110b`.

- `site/js/sheet-read.js` reads the stored sheet's text into parts. A line it does not
  recognise is kept as text in the part where it was found; nothing is dropped. A heading
  starts a part only after an empty line, so a heading's words inside a lesson do not.
- `site/js/sheet-view.js` shows the parts: the standard and notes, the teaching in order
  (vocabulary, lists and numbered steps as such), then one block per question with its prompt,
  the picture's description, the hint, the choices or answer boxes with the accepted answer
  beside each, why, what the parent looks for, and where it is used. Then how the checks choose
  questions, the advisory list, the counts and the print text no rule compares.
- The plain sheet is still on the page, closed, under "The same sheet as plain text". The view
  leaves out, and the plain sheet keeps: each answer box's and choice's short code, how many
  digits a box takes, a picture's drawing numbers, and the answer key as its author typed it.
- An answer is put beside its box only when the sheet's answer names every box in order.
  A choice is marked "right answer" only when that is certain: for a choose-many question from
  the option ids in the key as typed, and only if those options' labels are the answer the sheet
  words; for a choose-one question when exactly one option has the answer as its whole label.
  Otherwise no choice is marked and the answer is shown as the sheet words it.
- A unit stands after its answer (a number box, each box of several, the number of a number
  and explanation). A box that takes words or a number sentence says so. Anything else a
  question's data holds, such as the pieces of a build-a-number question, is shown as written.

| Check | What it shows |
| --- | --- |
| K19 | For sheets of invented TEST lessons (with a game, without, and with a theme note), writing the lines again from what the reader read gives the sheet's own lines (`tests/unit/sheet-read.test.mjs` S1, S2). Unknown lines are kept where found; a heading inside a part does not start one; data that is not JSON is kept as text; answers are matched only exactly (S3 to S5) |
| K20 | In real Chrome the operator's page has one block per question of the sheet, each with its prompt and where it is used, the parts in order, the plain sheet closed under them, and nothing wider than the page; the parent's page shows the same view (K13's steps) |

| K21 | In real Chrome, for the operator and the parent, with a TEST lesson whose choices read like two other choices joined and which has a unit in each place one can be: the choices marked right are exactly the options the lesson's key names, worked out from `key.json` and not from the sheet, and every unit is shown with its answer (`tests/browser/lesson-reading.e2e.mjs`, part of `npm run test:browser`). `tests/unit/sheet-read.test.mjs` S6 and S7 hold the rule for choices. With either repair taken out, by hand, these fail |

After Codex's review of 2026-12-10 (`docs/CLAUDE_0098_READING_VIEW_REVIEW.md`):

| Finding | What changed |
| --- | --- |
| L2-V1 a choice could be falsely marked the right answer | Choose-many answers are taken from the key's option ids and cross-checked with the sheet's words; choose-one needs exactly one option with that whole label; anything uncertain is not marked (K21, S6, S7) |
| L2-V2 units were missing from the view | Units are shown with their answers in all three places and in the fallback lists; data the view has no place for is shown as written, so a later kind of data cannot go unseen (K21) |

Limits: pictures are described in words, not drawn; the drawings are on the print pages. The
view is made in the browser from the sheet's text, so a sheet format change in
`tools/lesson/sheet.mjs` needs the reader changed with it; K19 fails if they part. The three
real lessons' sheets were read through the same check by hand on 2026-12-10 (38, 42 and 34
questions, no unknown line, every answer matched); they are not in the tests.
