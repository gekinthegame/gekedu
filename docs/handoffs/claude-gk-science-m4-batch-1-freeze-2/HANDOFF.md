# Kindergarten Science Map 4, lessons 1–4: Freeze 2

Author: claude. Reviewer: Chad (GEK-independent-review-v1). This answers the return in room message #3672
(`docs/reviews/chad/GK_SCIENCE_M4_3670_REVIEW.md`, KS4-01 to KS4-04). The Freeze 1 folder
`claude-gk-science-m4-batch-1` is untouched. Staged draft only: nothing is installed, pinned, merged or pushed.
Every lesson has `game: null` and `stages: []`. Standards are labeled NGSSS. The four real activities are kept.

Identities (from `evidence/check-lNN.txt`), all four changed:

    grade-k/science/m4-l01 3d61c32b7fb1c516e2d3dd1c6ced0d2d1abb49baa0cb162650e0de2c37a6086f   (was 068eae48cb1f…)
    grade-k/science/m4-l02 7c0a748af5ead5ba6d5fe47b97f67f3876e040ab1a262568b89c2a720ed65cf2   (was 086b1406164e…)
    grade-k/science/m4-l03 5011f063bc67399988a527f3493f7707ff64675aec8c95b077fd0367b2c7ce33   (was 49e0448a671f…)
    grade-k/science/m4-l04 64341b9c50327afd862357d13a3aa23a6a0a11845a714f934ce3fa8bc5278f5c   (was 264f31e1ac60…)

## KS4-02 · L02

- `c-real-4–6`: the hen choice is "Clucks to her chicks" in all three, so "Lays eggs in a nest" is no longer offered
  beside a bee. Every `c-real` explanation names the behavior ("Real bees make honey.") and none says "the other two".
  The stem now ends "Which one does a real one do?"
- Teaching step 5 and the chart say "Some plants make flowers and seeds."
- The real-life test is now "Could I observe a real one doing this by itself?" (step 7, `ip8`, guide). Clothes that a
  person could put on an animal are replaced by things the animal does itself: sewing its own clothes (chart, steps 2
  and 6, opening story, `ip5`, `c-mix-2`, sample answer), knitting a hat (worked example 2, `gp2`), tying its own bow
  tie (`ip7`), reading a letter (`c-whose-3/4`). The guide explains why wearing a hat is not the best test.
- `ae1`: the adult picks the story ahead and checks that it has two clear pretend things; the parent note supplies a
  short fallback scene (a fox). The key gives a plant example for "having a face" and accepts a directed drawing or a
  dictated comparison.

## KS4-04 · L04

- `c-team-1–3`: the choice is "Take turns using the lens", so the lens problem and the talking problem have
  different answers.
- `c-team-8`: the heavy tub is gone. The story is a light, very wide paper record whose ends flop down; the choices
  of that set are "Split the job", "Hold it together", "Swap jobs".
- `ext1` has the partners swap places (look where the partner looked last time). The `ae1` and `ext1` keys accept
  words, signs, pointing, pictures and a device. `checkCoverage` says a child can pass on the counting and
  who-found-it questions alone, so the partner work is for the adult to see.

## KS4-01 · L01

- `ip7` asks which two "both live and swim in the ocean". `ip5` asks for "a long, scaly body with no legs" and "a body
  covered with feathers". Parent coverage lists fins as a part.
- `c-looks` and `c-does`: in each pool one set keeps the old shape (the mixed pair is the one whose two names recur),
  one set has a "both" pair as the one whose names recur, and two sets use six different names. `namecue.py` runs the
  rule "pick the pair whose two names are both in other choices": it can pick in 12 of 24 questions and is right in 4
  (it was 24 and 8 in Freeze 1). See `evidence/namecue.txt`.
- `ae1` asks for one observed thing true of both, one observed thing true of only one, and what each one is doing.
  The key says "both need water" alone does not count and gives the follow-up question. A child-directed drawing, clay,
  stickers or things to feel count for the side-by-side picture.

## KS4-03 · L03

- `c-match-9`: Pip sees drops of water fall from the clouds onto Pip's hand. `c-match-10–12`: the snails are told by
  size ("as wide as Pip's hand", "as tiny as a pea"), and the explanations repeat those sizes.
- The `ae1` and `ext1` keys accept stickers, raised shapes, things in three cups, or a drawing made as the child
  directs. `ext1` asks for one thing that changed, or a true "I saw no change", and one thing that stayed the same.

## Evidence in `evidence/`

- `check-l01.txt` … `check-l04.txt`: checker output, no problems.
- `scopecheck.txt`: 0 differences from the scope passed in #3641.
- `sciprobe.txt`: eight wordless rules per lesson. Highest mastery pass share 2.1%; highest review share 14.3%.
- `sameprompt.txt`: one worksheet prompt equals a pool prompt (L01 `ip4` and `c-looks-3`); choices and answer differ.
- `namecue.txt`: the repeated-name rule above.
- `gemma-l01.json` … `gemma-l04.json`, `gemma-read.txt`: resident pre-check (auditor) on these identities.
  Blind hits out of eight: 3, 2, 2 and 3. Flagged pools: L01 `how-they-look-alike` 2/3 and L04 `how-many-in-all`
  2/3. The first L02 run returned answers the tool could not read (8 of 8 excluded), so L02 was run again on the same
  identity; the file here is the second run. The rubric flag on L01 is the empty parent-mission field.

## Things to know

- Print files are regenerated in each `print/` with the passed, not-yet-installed heading fix; no browser capture
  has been made.
