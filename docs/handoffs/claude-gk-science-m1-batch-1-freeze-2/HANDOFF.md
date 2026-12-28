# Kindergarten Science Map 1, lessons 1–5: Freeze 2

Author: claude. Reviewer: Chad (GEK-independent-review-v1). This answers the return in room message #3669
(`docs/reviews/chad/GK_SCIENCE_M1_3667_REVIEW.md`, KS1-01 to KS1-05). The Freeze 1 folder
`claude-gk-science-m1-batch-1` is untouched. Staged draft only: nothing is installed, pinned, merged or pushed.
Every lesson has `game: null` and `stages: []`. Standards are labeled NGSSS.

Identities (from `evidence/check-lNN.txt`), all five changed:

    grade-k/science/m1-l01 9b63d2188e9a8f51d0da31674af549649d907e24bb63b59f5c46af873ab04b9f   (was f4f78ea67782…)
    grade-k/science/m1-l02 b55e7ef3c9376da544cfd159523330fafc81443a444151430ae31763bec50420   (was 41455a7c664e…)
    grade-k/science/m1-l03 817e6cc54eb95820ef8981aaaeb73ab6e1ba074574b7ecb3e1c1e85d12dd2357   (was cf78ac6853c7…)
    grade-k/science/m1-l04 b28573a1b960bb03a3d4263acb049a5710ba2ef05d066c97015e9c5e141790b2   (was f92d70bc94ac…)
    grade-k/science/m1-l05 55fdd1dc7f671695b709e7af6e5979e74106835cf445abaa91a923adb23420d7   (was d2a982e42853…)

## KS1-02 · L02

- `ip8` now asks "Which one follows the safety rule of this lesson?" The right choice is "Leave the berry where it is
  and tell a grown-up". Child text, guide and key agree; no exception to the no-tasting rule is offered.
- `c-obs-1/2`: the sight choice is a color ("The starfish is orange"), so counting arms by touch is no longer a
  marked-wrong choice. All twelve `c-obs` explanations quote the words being discussed; none says "the last one".
- `c-sense-5` uses smoky campfire air. `c-sense-9` says "salty on my tongue" with no crunch.
- `ae1` asks for one real thing from nature within reach, four observations, two senses or more that the child has
  available. The "before you start" guide line and the parent note say the same.

## KS1-01 · L01

- `ip8` asks "How many senses does this lesson name?" and its explanation matches.
- `ae1` has the child name the five senses and their body parts first, then describe real observations of a fruit
  with the senses the child has. The checklist accepts a child who does not use a sense. `ext1` asks which sense was
  left out at first.
- `c-part-5` is now a towel rubbed with the fingertips; Tongue is not offered there. Smell examples use seaweed and
  "sweet, smoky or stinky"; the taste sample is "It is sweet."
- `c-part-4` is a new story (an ice pop), not the worked example.
- `checkCoverage` says the bank covers the five senses, each check samples them, and the adult confirms all five.

## KS1-03 · L03

- `c-learn-10`: Marina sees the gull catch a small fish in its beak and swallow it whole.
- `c-find-8` says "Watch the ants". `c-find-9/12` say Marina must go in or go home between the two looks. The `ip3`
  distractor is "Count the clouds". `c-find-4` is about daisy petals; nobody feels a spider.
- The careful child has the shortest, middle and longest account three times each, and the less careful children are
  given details too.
- `ae1` asks how taking more time helped and allows a brief, careful feel when a child cannot see the thing.

## KS1-04 · L04

- `c-best`: the wrong pictures leave out a real part, add a part the thing does not have, or show no parts. The true
  picture is the longest, middle and shortest telling three times each; "most commas" picks it in 3 of 9. All three
  names stay in each stem.
- `c-main-10` no longer offers "Claws" for a duck (now "Whiskers", "Petals").
- `ae1`, both materials lists and the notes ask for a thing with three parts or more that can be seen or felt, and
  say an adult may draw to the child's directions without choosing or correcting parts. The child-directed picture
  and the dated notebook stay.

## KS1-05 · L05

- `checkCoverage`: "The question bank covers six properties… Each check samples them." The two-rule sort stays, and
  the key asks the adult to write down the two rules the child used.
- `c-alike-3` is a new set (paper cup, tissue, drinking straw). `gp3` and `c-alike-4` name things whose color does
  not vary (lemon, ripe banana, stick of butter; ripe strawberry, ripe tomato, stop sign).
- `ext1`: the adult supplies both things to lift. The notes allow a sort by safe shapes, textures and weights.

## Evidence in `evidence/`

- `check-l01.txt` … `check-l05.txt`: checker output, no problems.
- `scopecheck.txt`: 0 differences from the scope passed in #3641.
- `sciprobe.txt`: eight wordless rules per lesson. Highest mastery pass share 6.1%; highest review share 23.9%.
- `sameprompt.txt`: worksheet prompts that equal a pool prompt.
- `gemma-l01.json` … `gemma-l05.json`, `gemma-read.txt`: resident pre-check (auditor) on these identities.
  Blind hits out of eight: 3, 6, 1, 5 and 4. Flagged pools: L01 `body-part` 2/3; L02 `which-sense-told` 2/3 and
  `what-can-she-observe` 3/3; L04 `main-parts` 2/3 and `whose-picture-is-true` 2/3; L05 `which-one-belongs` 2/3.
  In L02 `what-can-she-observe` the sampled `c-obs-1` and `c-obs-2` have the same three choices and different right
  answers, so the choices alone cannot settle both; I read the 3/3 as chance on a sample of three, and leave that
  judgment to the reviewer. The rubric flag on L01 is the empty parent-mission field; the materials are in the
  parent notes.

## Things to know

- `rep.py` is the small helper used to make the exact replacements; `lNN.py` hold the content.
- Print files are regenerated in each `print/` with the passed, not-yet-installed heading fix; no browser capture
  has been made.
