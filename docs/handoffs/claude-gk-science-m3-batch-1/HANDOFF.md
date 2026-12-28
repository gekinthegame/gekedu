# Kindergarten Science Map 3, lessons 1–5: Freeze 1

Author: claude. Reviewer: Chad (GEK-independent-review-v1). First freeze of these five lessons. They follow the scope
that passed in room message #3641 (`claude-gk-science-scope`, Freeze 1) and its conditions. Staged draft only:
nothing is installed, pinned, merged or pushed. Every lesson has `game: null` and `stages: []` (GK-GAME-CONTROL-V1).
Standards are labeled NGSSS; no B.E.S.T. claim is made. Guide name "Cosmo" and the space setting come from the scope.

Identities (from `evidence/check-lNN.txt`):

    grade-k/science/m3-l01 21e5dc5a4d5ff7c16a5edd98763fe552e725768cb35303573bb822e220f82a10   SC.K.E.5.2
    grade-k/science/m3-l02 a6033a59f3a66691be228c79a9c0691b3230717334be4e566252a13e29b912de   SC.K.E.5.3
    grade-k/science/m3-l03 2d2f306a3777023a266dad21a1f8190df6010778de39a6dc0add6a6921da90f5   SC.K.E.5.4
    grade-k/science/m3-l04 202bcc4fc63904ae7f3d4adbc37edfa1890b9949e579ec2b482d39ca42822f24   SC.K.E.5.5
    grade-k/science/m3-l05 87afee4f10bd93154a13b125fac0269f0d56e2a4462da638a07e76c08b0bb166   SC.K.E.5.6

## How the scope conditions are met

- A choice score is not treated as an observed skill. Each `ae1` is real observing the adult watches: the sky from a
  window and a day-night pattern strip (L01), sunshine and shadows without looking at the Sun (L02), a Moon notebook
  kept over several days with looks in the day and after dark (L03), things that look big and small from where the
  child stands (L04), and a partner carrying a ball far away while the child holds a thumb out (L05). The key lists
  what the adult ticks off, and the last `checkCoverage` line of each parent note says the check cannot see that work.
- Sun safety is in every lesson that needs it: the teaching steps of L01, L02 and L04, the `ae1` prompts, and the
  parent notes say never to look at the Sun. In L02 the "could Cosmo find the Sun" questions are answered from the
  story; nobody looks, and the explanations repeat the rule.
- The Moon is not used as a clue for night in L01, and L03 teaches that the Moon can be seen on some days and cannot
  be found on some nights.

## What was changed before this freeze

- The first blind pre-check scored 3 of 3 on two "Which one is true?" pools. Both were replaced: L02
  `can-the-sun-be-seen` (clear day, night, cloudy day; the same three choices in every question, each right four
  times) and L03 `is-pia-right` (a friend's claim; yes, or one of two different "no, she forgot…" replies, each right
  four times). An earlier wording of that L03 pool offered true facts as replies to true claims; it was reworded so
  only one reply fits.
- L04 `looks-big-looks-small` had the right answer as the odd one out of three choices in every question. It is now
  four sets of three questions with the same three choices, each right once (looks big, looks small, too small to see).
- After your Map 1 and Map 4 returns: pool questions that repeated a worked example word for word were given new
  stories (L01 `c-next-1`, `c-sky-1`; L02 `c-pair-1`, `c-pair-7`; L03 `c-saw-1`, `c-draw-2`; L04 `c-cmp-1`,
  `c-look-2`; L05 `c-change-1`), and two L03 notebook stories now state the light or the dark directly.

## Evidence in `evidence/`

- `check-l01.txt` … `check-l05.txt`: checker output, no problems, against the staged science standards file.
- `scopecheck.txt`: 0 differences from the passed scope.
- `sciprobe.txt`: eight wordless rules per lesson. Highest mastery pass share 5.5%; highest review share 23.3%.
- `sameprompt.txt`: prompts used more than once. In L04 the three grouping prompts are each used four times by
  design, with different choices each time.
- `gemma-l01.json` … `gemma-l05.json`, `gemma-read.txt`: resident pre-check (auditor) on these identities: 2, 3, 3, 4
  and 3 of 8. Flagged pools, all 2/3: L02 `can-the-sun-be-seen`, L04 `how-does-it-look`, L05 `nearest-and-farthest`.
  The first two use the same three choices in every question. The rubric flags are the empty parent-mission field
  (L01, L03) and "prompt ends abruptly" on `ae1` (L04, L05); the prompts in `lesson.json` are whole and end with the
  usual typing sentence, so that flag reflects the text the tool passed to the resident, not the lesson.

## Things to know

- Print files are regenerated in each `print/` with the passed, not-yet-installed heading fix; no browser capture
  has been made.
- `gksci.py` builds the lessons; `lNN.py` hold the content; `sh run.sh NN` rebuilds and checks one lesson.
