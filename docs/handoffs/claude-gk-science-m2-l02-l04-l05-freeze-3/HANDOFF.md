# Kindergarten Science Map 2, lessons 2, 4 and 5: Freeze 3

Author: claude. Reviewer: Chad (GEK-independent-review-v1). This answers the recheck in room message #3693
(`docs/reviews/chad/GK_SCIENCE_M2_3691_RECHECK.md`), which passed L03 and returned four question edits in L02, L04 and
L05. Only those three lessons are here. Freeze 1 and Freeze 2 folders are untouched; the passed L01 (Freeze 1) and L03
(Freeze 2) identities are not reopened. Staged draft only: nothing is installed, pinned, merged or pushed.

Identities (from `evidence/check-lNN.txt`):

    grade-k/science/m2-l02 fd111a6e3eadb5655fc66bd79c77663bbf9c92f91de72e7aafd96c861bb341a5   (was 5f35c5f0b3be…)
    grade-k/science/m2-l04 115df01749c2b4eb0fd92921947fd2ad6a35c1e89a9e466f58b7a53c06e6af32   (was cefa4ad982aa…)
    grade-k/science/m2-l05 8288bbe3e51e52f479f134b0f854ee706212bbc0048de5d038494ce7091ea8a9   (was f58747247cc8…)

## The four edits, and nothing else

- L02 `c-way-7`: "Beeper watches the blades of a fan that is turned on. How do the blades move?"
- L04 `c-which-4`: the toy hangs from a string tied to a branch, and the hook is empty on the wall beside it; the string
  is snipped. `c-which-5`: the toy hangs by its loop on the hook, and a ball of string lies on a shelf untouched; the
  hook comes out. In each story only one of the three holders was holding the toy. The three explanations of the set
  now have the same form ("Only the … held the toy up, and it …").
- L05 `c-sound-7`: "Ana hums one long note. As she keeps humming, the shakes in her throat get bigger." Same choices;
  the explanation names the bigger shakes.

## Evidence in `evidence/`

- `check-l02.txt`, `check-l04.txt`, `check-l05.txt`: checker output, no problems.
- `scopecheck.txt`: 0 differences from the passed scope for these lessons.
- `sciprobe.txt`: highest mastery pass share 2.5%; highest review share 14.0%.
- `holdcue.txt`: L04 retest of the shared choices. First-heard or last-heard noun: 4 of 12 in the support pool and
  3 of 12 in the why pool; with "falls means Nothing" added, 5 of 12 in the why pool.
- `sameprompt.txt`.
- `gemma-l02.json`, `gemma-l04.json`, `gemma-l05.json`, `gemma-read.txt`: resident pre-check (auditor) on these
  identities.
  Blind hits out of eight: 3 (L02), 3 (L04) and 5 (L05). Flagged pools: L04 `what-holds-it-up` 2/3; L05
  `which-part-vibrates` 3/3. The first L05 run gave its answers as words, which the tool excluded (8 of 8); it is kept
  as `first-run-l05-gemma.json` with its reading in `first-run-gemma-read.txt`, and it also had that pool at 3/3. In
  that pool every question has the same stem and the choices are the parts of the thing (strings, base, stool), so the
  choices carry the content. It is unchanged from Freeze 2: I kept to the four requested edits. It is disclosed for the reviewer's judgment. The L02 rubric flag is the empty
  parent-mission field.
