> **Adopted:** 2026-12-28 by direct owner instruction in Ace's session ("New plan to follow"; source PDF: `/Users/quinonesfam/Downloads/GEK story lessons build plan.pdf`).
> **Governing Scope & Gates:** Active build is **Phase 1 Prototype ONLY** (standalone *Beeper's Gear Dispatch* page + script for owner approval; NO app or lesson-format changes). No new lessons in the old text-paragraph format; the 187 Grade 2 lessons stay untouched until the pilot passes its gates; no cartoon production until Phase 3 passes; online use with other families waits for legal review. Supersedes D13–D16 (video-per-lesson) and pauses old-format text tightening / bulk old-text audio generation.

# GEK story lessons: build plan

Dec 28, 2026 · Jay

## The decision

Every lesson will teach through a narrated story made of short scenes, replacing the paragraphs a child reads today. Regular cartoon videos become a separate item, made only for selected lessons.

The current lessons ask too much reading of a Grade 2 child. A typical one has about 600 words of teaching text, and there is no audio yet.

### What changes

- The Learn step becomes a story the child listens to and takes part in.
- The story replaces the earlier plan for a video in every lesson.

### What stays

- Practice, printable worksheets, optional games and the calm mastery check.
- One Florida standard per lesson, parent approval of every lesson, and no live AI talking to the child.
- Lessons work with or without a game.

No new lessons are written in the old format. The 187 Grade 2 lessons stay as they are until the pilot passes its gates. Kokoro is confirmed for narration. The other rules and technical changes below are proposals until the owner approves them.

## The new lesson format

A child moves through a lesson in this order:

1. **Story:** a character has a problem, and the child solves it with the lesson’s skill.
2. **Practice:** a game round, or the same kind of questions on screen.
3. **Worksheet:** pencil and paper, as now.
4. **Mastery check:** calm, with no story, hints or characters. A child can still test out at any time.

## Story rules

1. **One skill per story.** A lesson that covers three skills gets up to three short stories, with a stopping point after each.
2. **The skill solves the problem.** If the story still works with the math or reading removed, rewrite it.
3. **The child acts often.** Something to answer, move or choose every 20–30 seconds.
4. **The idea is named at the end.** Vocabulary comes after the child has used it.
5. **Short.** 3–5 minutes per story, up to 250 spoken words, and up to 40 words in a scene.
6. **Show it.** The picture carries the quantities or objects being discussed. Characters do not just stand and talk.
7. **Mistakes move the story forward.** A wrong answer gets a hint and another try, never a loss.
8. **No adult language.** Standard codes and terms such as “Start / Change Unknown” appear only on the parent’s page.

### Access rules

- Every scene has captions, replay, mute, keyboard control and a reduced-motion version.
- A story can be finished with the sound off. Kindergarten and Grade 1 stories can be finished without reading.
- Reading passages used to assess reading are never narrated.
- World-culture and colonial stories wait for the accuracy review already required for those themes.

## Example: Beeper’s Gear Dispatch

This is the model for the pilot. The current lesson (`grade-2/math/m2-l04`) teaches comparison problems, two-step problems and writing a story from an equation all at once. This story covers two-step problems only, using the lesson’s own numbers.

| Scene | What the child sees | Narration | What the child does |
| --- | --- | --- | --- |
| 1 | Beeper beside an empty workbench | “Uh-oh. The paint station needs 20 gears, and my bench is empty!” | Taps the cart to call it |
| 2 | A cart brings 46 gears, then 37 more | “Here they come! 46 this morning, and 37 at noon. How many do I have now?” | Answers `83` |
| 3 | 20 gears roll away to the paint station | “83 gears! Now I’ll send 20 to get painted. How many are left on my bench?” | Answers `63` |
| 4 | Beeper cheers | “63! You found the first answer, then used it to find the next one. That’s a two-step problem.” | Moves on to practice |

If the child misses scene 2: the gears group into tens and ones, and Beeper says, “Let’s put the tens together first.” The child tries again.

## Narration voices

Confirmed by the owner: all story voices are made with Kokoro, through its integration in Concierge.

Kokoro’s model weights use the Apache 2.0 license, and its publisher says they can be used in production. The voices are ready-made presets, so no real person’s voice is being cloned.

### How narration is made

1. Approve the scene’s script first. Audio is never made from a draft.
2. Generate each scene as one clip. Kokoro is weaker on very short lines, so do not generate a single word or number by itself.
3. Fix mispronounced words with a phonetic spelling, and keep those fixes in one shared list.
4. A person listens to the whole story before it goes to the owner for approval.
5. Save the finished file with the lesson, and record the Kokoro version, voice, speed and script used.

All audio is made ahead of time. Nothing is generated while a child is using a lesson, and no child’s name or data goes into a script.

### Test before relying on it

- **Phonics:** single letter sounds are the highest risk, because they are very short. If they are not exact, a person records them.
- **Spanish:** Kokoro has three Spanish voices, and its voice list gives them no quality grade. A fluent speaker approves one before any Spanish story is made.

## What must change in the build

Lesson format 1 cannot hold a story: it allows only text teaching blocks and refuses audio files. These changes come after the prototype test, not before it.

| Area | Today | Proposed change |
| --- | --- | --- |
| Lesson format | `teaching` holds text, step, list and vocabulary blocks | Add a story made of ordered scenes in a new format version. Each scene has art, narration text, an audio file and an optional question |
| Questions in scenes | Nothing in a teaching block is marked | Point each scene to a question by its id. The answer stays in `key.json` and the server marks it as practice, never as mastery |
| Audio | Lesson folders accept only JSON, HTML and CSS | Allow narration files made with Kokoro in Concierge, each pinned by hash like theme art. Changing the words or voice makes a new lesson version |
| Site security policy | No separate rule for audio, so only the site’s own address is allowed | Serve narration from the site’s address, or add a narrow rule for the API address |
| Theme kits | One backdrop and three guide poses per kit | Add only the props and poses a pilot story needs |
| Video requirement | `LESSON_FORMAT.md` still requires a video in every lesson (D13 to D16) | Record the owner’s decision: the story replaces it, and cartoons are optional |
| Parent preview | Shows every screen with its answers | Also play each scene and show its full script |
| Lesson checker | Checks shape only | Refuse a story that breaks the word limits, or has a scene without captions or alt text |

Released lessons are never edited. Each story ships as a new lesson version that parents approve.

## Phases and gates

Work stops at each gate until it passes. The owner decides every gate, using what children did rather than what reviewers thought.

| Phase | Work | Who | Gate to move on |
| --- | --- | --- | --- |
| 1. Prototype | Build the Beeper story as a standalone page with Kokoro narration. No changes to the app or lesson format | Builder | One Grade 2 child finishes without help, and solves 2 of 3 new two-step problems two days later |
| 2. Format | Write the story format, checker rules and player. One review round, then fixes | Builder, then reviewer | The Beeper story runs in the app with sound on, sound off and keyboard only |
| 3. Pilot | Convert five Grade 2 math lessons, including Beeper | Builder, reviewer, owner | At least 3 of 5 children from other families ask for another lesson or come back unprompted |
| 4. Grade 2 | Convert the rest in batches of 10, math first | Builder, with the owner sampling each batch | Each batch passes the checklist below |
| 5. K–1, then 3–5 | Write new grades in the story format only | Whole team | Grade 2 math is finished and families are using it |

If phase 1 fails: change the story and test again. Do not start phase 2. If the child enjoys the story but cannot solve the new problems, the scenes are entertaining without teaching.

Children from other families test in person, on the owner’s computer. Online use waits for the legal review.

### Checklist for every story

- Teaches one skill, and the skill solves the character’s problem
- Stays within 5 minutes, 250 spoken words, and 40 words per scene
- Gives the child something to do every 20–30 seconds
- Has correct answers and a useful hint for each question
- Does not reuse a mastery check question
- Works with sound off, with reduced motion and by keyboard
- Has been listened to from start to finish by a person
- Has phonics sounds or Spanish checked by a qualified listener, where used

## Cartoon videos

A cartoon is optional and never required to finish a lesson. Make one only when it does something the story cannot:

- Introduce a world or character used across many lessons
- Show real or continuous movement, such as a science process or a PE skill
- Tell a longer story that makes a child want to start a unit

Keep each to 60–90 seconds. No cartoon production starts until phase 3 passes.

## Decisions for the owner

1. Which Kokoro voice is the narrator, and does each character get its own voice?
2. Which four math lessons join Beeper in the pilot?
3. Who checks phonics and Spanish audio?

### Owner Decisions Resolved (2026-12-28)

1. **Kokoro narration, Multi-Voice Roster & `inteli3` GitHub workflow:** The owner's `inteli3` computer handles Concierge-Kokoro voice integration and pushes finished audio assets through GitHub (`https://github.com/gekinthegame/gekedu`). **No single voice is locked to any story or character:**
   - **Character defaults (`defaultVoice`):** Every character starts with an owner-selected default starting voice, which can be changed anytime.
   - **Kid-selectable Voice Picker:** Children can choose from a **curated roster of many Apache 2.0 Kokoro preset voices** and switch voices anytime (including mid-story; saved locally on device only — zero extra server child PII; child UI displays kid-friendly voice names only, never technical preset IDs).
   - **Multi-voice storage:** Pre-generated on `inteli3` after script approval (`Narration Rule 1`) in per-voice subdirectories (`audio/<voiceId>/<clipId>.<ext>`) indexed by a multi-voice `narration-manifest.json` (`defaultVoice` + `voices[]` roster).
2. **Five locked Phase 3 Pilot Grade 2 Math lessons (Balanced Maps 1–4):**
   - `grade-2/math/m2-l04` (*Beeper's Gear Dispatch*, `MA.2.AR.1.1`, `robots-and-inventors`)
   - `grade-2/math/m1-l01` (*Skybridge Number Forge*, `MA.2.NSO.1.1`, `superheroes`)
   - `grade-2/math/m2-l01` (*Sprocket Lab Gear Bins*, `MA.2.NSO.2.3`, `robots-and-inventors`)
   - `grade-2/math/m3-l05` (*Space Canteen Register*, `MA.2.M.2.2`, `space-adventures`)
   - `grade-2/math/m4-l03` (*Dino-Berry Picnic Shares*, `MA.2.FR.1.1`, `dinosaurs`)
3. **Phonics & Spanish audio reviewer:** Owner (Jay — fluent Spanish speaker) personally reviews and approves all phonics and Spanish audio before sign-off. On 2026-12-28, Jay approved Kokoro Spanish preset `ef_dora` (from `spanish-listening--ef_dora.wav`, `24000 Hz` mono) as the first verified Spanish voice for future Spanish stories.
4. **Full-office active delegation:** All 7 agent lanes work in parallel on strictly zero-overlap Phase 1 & gate-safe prep deliverables in their isolated handoff directories while keeping app code (`site/`, `api/`), `content/`, `assets/`, the `187` Grade 2 lessons, `main` (`476d97bc`), and `integ-prebeta-combined` (`861c4108`) completely untouched until Phase 1–2 gates clear.
