# Kindergarten Science Map 2, lessons 1–5: Freeze 1

Author: claude. Reviewer: Chad (GEK-independent-review-v1). First freeze of these five lessons. They follow the scope
that passed in room message #3641 (`claude-gk-science-scope`, Freeze 1) and its conditions. Staged draft only:
nothing is installed, pinned, merged or pushed. Every lesson has `game: null` and `stages: []` (GK-GAME-CONTROL-V1).
Standards are labeled NGSSS; no B.E.S.T. claim is made. Guide name "Beeper" and the robots setting come from the scope.

Identities (from `evidence/check-lNN.txt`):

    grade-k/science/m2-l01 a03052b76370b85b37e5db179668d4bf3e164a40a1b9121144af61dd4ec35bee   SC.K.P.9.1
    grade-k/science/m2-l02 ad7f1b5c059c55fbdb002588429e7d60b210381e69667b44b1c585412a0a7d21   SC.K.P.12.1
    grade-k/science/m2-l03 a364d27af9443335d8cacf02dc53f0a08e8588a98f990729a3f2de012b5b2193   SC.K.P.13.1
    grade-k/science/m2-l04 f5598c35e4c863ffa82d831200439da99c9fcba34e2fa08deea5dff580973fbf   SC.K.E.5.1
    grade-k/science/m2-l05 961426e51eff87818eafc0cacf18d23e0a7079a724d4e53132d3da4ac15e773b   SC.K.P.10.1

## How the scope conditions are met

- A choice score is not treated as an observed skill. Each `ae1` is real work the adult watches: changing the shape of
  paper and clay (L01), moving a ball or toy car and the child's own body (L02), pushing and pulling real things
  (L03), letting go of three soft things and sliding one off a table (L04), and a rubber band, a ruler and the child's
  own throat (L05). The key lists what the adult ticks off, and the last `checkCoverage` line of each parent note says
  the check cannot see that work.
- Safety lines are in the parent notes that need them: an adult stays while the scissors are out (L01); roll, do not
  throw, and push toys, not people or pets (L03); drop only soft things from standing height (L04); keep rubber bands
  away from faces and loud sounds away from ears (L05).

## What was changed before this freeze, after your Map 1 and Map 4 returns

- Pool questions that repeated a worked example word for word were given new stories (L01 `c-did-3`, L02 `c-speed-7`
  and `c-same-2`, L03 `c-kind-2`).
- L01 `checkCoverage` says the bank covers five actions and each check samples them.
- Choices that were also supportable were replaced: "smash" is no longer offered against crumpling paper, and "roll"
  no longer against flattening clay (L01); the bat that both turned and sped up a ball is now a boat nudged on its
  side "no faster and no slower", and "made it go faster" is not offered for a boat that starts from still (L03); the
  rug under the chair and under the bed is now beside them, so only one thing holds the cat up (L04); the wooden table
  under the rubber-band box is gone (L05).
- L02 no longer says "How does it move?" of a child or a skier; those stories use a toy frog and a toy race car, and
  the fan, seesaw and wiper stories are singular.
- L04 `what-holds-it-up` is four sets of three stories with the same three holders, each right once, and
  `why-it-falls-or-stays` is five pairs with the same three choices. An earlier draft of L04 scored 8 of 8 in the blind
  pre-check; these two pools replaced the ones that allowed it.

## Evidence in `evidence/`

- `check-l01.txt` … `check-l05.txt`: checker output, no problems, against the staged science standards file.
- `scopecheck.txt`: 0 differences from the passed scope.
- `sciprobe.txt`: eight wordless rules per lesson. Highest mastery pass share 6.0%; highest review share 18.5%.
- `sameprompt.txt`: worksheet prompts that equal a pool prompt; the choices or the right answer differ.
- `gemma-l01.json` … `gemma-l05.json`, `gemma-read.txt`: resident pre-check (auditor) on these identities: 1, 0, 1, 2
  and 1 of 8, no pool flagged. The rubric flags on L02, L03 and L04 are the empty parent-mission field; the materials
  are in the parent notes and the "before you start" list.

## Things to know

- Print files are regenerated in each `print/` with the passed, not-yet-installed heading fix; no browser capture
  has been made.
- `gksci.py` builds the lessons; `lNN.py` hold the content; `sh run.sh NN` rebuilds and checks one lesson.
