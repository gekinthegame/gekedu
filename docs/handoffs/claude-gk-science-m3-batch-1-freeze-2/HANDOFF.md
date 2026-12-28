# Kindergarten Science Map 3, lessons 1–5: Freeze 2

Author: claude. Reviewer: Chad (GEK-independent-review-v1). This answers the review in room message #3690
(`docs/reviews/chad/GK_SCIENCE_M3_3680_REVIEW.md`), which returned all five lessons for targeted changes. The Freeze 1
folder is untouched. Staged draft only: nothing is installed, pinned, merged or pushed. `game: null` and `stages: []`
in every lesson. The five real observation tasks are kept.

Identities (from `evidence/check-lNN.txt`):

    grade-k/science/m3-l01 02dda3d098ecaa73fa1b706307f01816285a02baff866baa0f1c11e528b87af0   (was 21e5dc5a4d5f…)
    grade-k/science/m3-l02 b88288904ee4fc035b3979c29d61069e003ae2b4755d1d36626dc1ddbae6005d   (was a6033a59f3a6…)
    grade-k/science/m3-l03 d4f4d78a90fc5ab3613776990fdbd0aee1629318c0620b7ed0e3842c9774c8b0   (was 2d2f306a3777…)
    grade-k/science/m3-l04 effc0eeb1d85cb35a47d17d5c66d770e0983ce26a5040e2929729e92ce766989   (was 202bcc4fc639…)
    grade-k/science/m3-l05 8e00fba27901841d18f543314fe67cb3aa927171bfd2fd6852939be6b7c8ce65   (was 87afee4f10bd…)

## KS3-03 · L03 (asked for first)

- The coaching prompt for a child who may be mixing up the Moon and the Sun is now "Stop and look down. A grown-up will
  choose a safe spot with the Sun behind a building. We can use a Moon picture if we are unsure." "Watch it for a
  minute" is gone. The adult positioning rule is kept.
- "All over" is gone from daytime looks: in `ip6` and `c-draw-12` a grown-up picks a spot with the Sun behind a
  building, and `c-draw-3` says only that Cosmo looked.
- Every notebook story (`gp3`, `ip5`, `c-draw-1` to `c-draw-12`) states what the sky is like, and each explanation
  points to that and to whether Cosmo found the Moon. Breakfast, shadow and flashlight are no longer the evidence.
- `c-saw-4` is a new scene (a round shape with gray patches coming up over the hill); `c-draw-2` is a late ride home.
- Coverage says "in the bank of twelve" and that a check takes three.

## KS3-01 · L01

- The two-day record (`ext1`) no longer assumes a dark bedtime: the adult picks a light time and a dark time, may look
  later or use another day, and the key credits what the record really shows, including four light pictures. The parent
  note says the same. The six-box strip and the seventh-box prediction stay in `ae1` as the model.
- `ae1` asks for two clues "in the sky or outside".
- `c-sky-2` is a new situation (long after bedtime, overhead) and no longer repeats `gp3`.
- Coverage says the banks are split six and six, and five and five, and that a draw of three is never half and half.

## KS3-02 · L02

- First pool rebuilt as `what-cosmo-can-see`: the story gives the time and the clouds, and the question is what Cosmo
  can see, with the same three choices throughout: sunshine and sharp shadows, stars in a dark sky, a gray sky and no
  sharp shadows. Four of each in the bank. "The Sun and many stars together" is gone. `gp1`, `ip1` and `ip2` use the
  same question. Step 3 and the explanations say the stars are still there in the day and the bright sky hides them.
- `ae1`: a cloudy look counts, a later sunny try is allowed, and the prompt and the key now agree (sunshine or a
  shadow; on a cloudy day, say clouds hide the Sun and the sky is still light).
- `c-pair-5` is shadow shapes on a sidewalk, not socks.

## KS3-04 · L04

- `c-look` rebuilt, twelve items, four of each answer. "Cosmo stands", "looks up at", "looks for one" and "looks at"
  each go with more than one answer. The question names the thing.
- `c-belong` choices all start with "A" or "One", and which choice is longest or shortest changes by set.
- `lookcue.py` (new): the best rule mapping the story's verb phrase to an answer gets 6 of 12 in `c-look`; the best rule
  mapping the group to the shortest, middle or longest choice gets 6 of 12 in `c-belong`.
- `c-cmp-1` and `c-cmp-2` are new scenes (full Moon low over the sea; a bright star and a half Moon before sunrise).
- Coaching asks which looks like a disk and which like a dot. The parent note says the Moon looks bigger than a star
  and still small against a thumb. The accessible route is a partner at the same spot and tokens for how big things
  look, and says touching the real thing tells real size.

## KS3-05 · L05

- `c-why-9` says "a huge ball of very hot gas".
- The rule is worded as "a thing looks smaller when it is farther away" (heading, goal, explanations, notes). The
  "near" stories in the why pool are about one object each; the leaf, toy boat, hand and penny no longer hide a
  different, bigger thing.
- The `ae1` key allows a far ball that a thumb still cannot cover.
- The guide says the sound route shows near and far only, and gives a partner report or two tokens for how big a
  thing looks.
- `c-change-1` is a train coming to a platform.

## Evidence in `evidence/`

- `check-l01.txt` … `check-l05.txt`: checker output, no problems.
- `scopecheck.txt`: 0 differences from the passed scope.
- `sciprobe.txt`: eight wordless rules per lesson. Highest mastery pass share 5.5%; highest review share 23.3%.
- `lookcue.txt`: the L04 cue test above.
- `sameprompt.txt`: in L04 the three grouping prompts are each used four times by design.
- `gemma-l01.json` … `gemma-l05.json`, `gemma-read.txt`: resident pre-check (auditor) on these identities.
  Blind hits out of eight: 1, 3, 3, 2 and 2. Flagged pools, both 2/3: L03 `what-did-cosmo-see` and L05
  `nearest-and-farthest`. The rubric flags are the empty parent-mission field (L02) and the tool's cut of the `ae1`
  prompt (L05); the prompt in `lesson.json` is whole.
