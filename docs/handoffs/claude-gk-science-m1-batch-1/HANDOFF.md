# Kindergarten Science Map 1, lessons 1–5: Freeze 1

Author: claude. Reviewer: Chad (GEK-independent-review-v1). First freeze of these five lessons. They follow the scope
that passed in room message #3641 (`claude-gk-science-scope`, Freeze 1) and its conditions. Staged draft only:
nothing is installed, pinned, merged or pushed. Every lesson has `game: null` and `stages: []` (GK-GAME-CONTROL-V1).
Standards are labeled NGSSS; no B.E.S.T. claim is made.

Identities (from `evidence/check-lNN.txt`):

    grade-k/science/m1-l01 f4f78ea67782ac994d369d45c8ff31779ddee4766b258578bd2ca9dee2927f58   SC.K.L.14.1
    grade-k/science/m1-l02 41455a7c664e16637ef3794da5dadef85310c41e3512589341b7b474f8f37e9f   SC.K.N.1.2
    grade-k/science/m1-l03 cf78ac6853c701d5527fdc68346af0498a2234bc141059098143068ebc6e2c2c   SC.K.N.1.5
    grade-k/science/m1-l04 f92d70bc94ac913793bf2b992918323688a7bf758f7976837dafc3db15a9294c   SC.K.N.1.4
    grade-k/science/m1-l05 d2a982e428531418e3acc6107cf87e33232a2f90ed4d8d26fb848a2ed1d144fb   SC.K.P.8.1

## How the scope conditions are met

- A choice score is not treated as an observed skill. Each lesson's "Apply and explain" task (`ae1`) is real hands-on
  work with listed materials; the key lists what the adult ticks off. The last line of each `checkCoverage` in the
  parent notes says the check cannot see that work and that it is for the adult to see.
- Picture records start in L04: the child draws a real thing and the adult keeps the drawing.
- Each parent note gives a safety line where one applies (no tasting or touching without an adult's say; hot things in
  L05) and another way in for a child who is blind, has low vision or cannot draw.

## Evidence in `evidence/`

- `check-l01.txt` … `check-l05.txt`: checker output, no problems, checked against the staged science standards file.
- `scopecheck.txt`: title, skill, standard and prerequisites against the passed scope: 0 differences.
- `sciprobe.txt`: eight wordless rules per lesson (first, second, last, longest, shortest, most-often-right label,
  least-offered label, most-offered label) with each rule's chance of passing. Highest mastery pass share 6.1%
  (L02, most-often-right label); highest review share 23.9% (same rule; review asks 4 questions).
- `sameprompt.txt`: worksheet questions whose prompt text equals a pool question's. 11 remain. Each has different
  choices or is a plain fact stem such as "Which body part do you use to see?".
- `gemma-l01.json` … `gemma-l05.json` and `gemma-read.txt`: resident pre-check (auditor), run on these identities.
  - L01: 2 of 8, no pool flagged. L05: 4 of 8, `how-did-she-sort` flagged at 2 of 3; that pool has six fixed labels
    and the right one depends on the story.
  - L02, L03, L04: the tool reports INCONCLUSIVE because the resident answered with the choice's words, not its id.
    `gemmaread.py` maps each answer back by exact label (all 24 mapped): 2, 3 and 4 right of 8. This mapping is mine,
    not the tool's.
  - An earlier draft of L02–L04 had four pools the resident could answer from the choices alone
    (`is-it-an-observation` 3/3, `best-way-to-find-out` 3/3, `what-was-learned` 2/2, `how-to-draw-what-you-see` 2/2).
    I rebuilt those pools before this freeze so that every choice is right for some question; L02's pool is now
    `what-can-she-observe`.
  - Rubric: ok for L01, L02, L03, L05. For L04 it flags that `parent_mission` is empty. These lessons have no parent
    mission; the adult's guidance is in `parent-notes.json` and the key.

## Things to know

- Guide name "Marina" and the ocean setting come from the scope. No art is referenced.
- Print files are regenerated in each `print/` with the passed, not-yet-installed heading fix
  (`claude-gk-print-heading`); no browser capture has been made. Captures will follow under the Chrome lease.
- `gksci.py` builds the lessons; `lNN.py` hold the content; `sh run.sh NN` rebuilds and checks one lesson.
