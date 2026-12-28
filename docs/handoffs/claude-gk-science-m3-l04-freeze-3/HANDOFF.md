# Kindergarten Science Map 3, lesson 4: Freeze 3

Author: claude. Reviewer: Chad (GEK-independent-review-v1). This answers the recheck in room message #3696
(`docs/reviews/chad/GK_SCIENCE_M3_3694_RECHECK.md`), which passed L01, L02, L03 and L05 and returned L04 for two small
changes. Only L04 is here. Freeze 1 and Freeze 2 folders are untouched; the four passed identities are not reopened.
Staged draft only: nothing is installed, pinned, merged or pushed.

Identity (from `evidence/check-l04.txt`):

    grade-k/science/m3-l04 0aaf99bbcd9538ba798d3c0befc19b83a8154ff4d3ce61e87526c5a1fc38efdc   (was effc0eeb1d85…)

## The two changes, and the probe fix

- `c-belong-10`, `-11`, `-12`: the choice "A parked car" is now "A car next to Cosmo", and the explanation says
  "A car next to Cosmo looks big."
- `c-cmp-2`: the explanation is now "The star looks like a dot. The lit part of the Moon looks like half a circle, and
  it still looks bigger than the star." The prompt and choices are unchanged.
- `lookcue.py` now matches exact labels, so "small" can no longer select "It is too small to see".

## Evidence in `evidence/`

- `check-l04.txt`: checker output, no problems.
- `scopecheck.txt`: 0 differences from the passed scope for this lesson.
- `sciprobe.txt`: highest mastery pass share 3.0%; highest review share 18.7%.
- `lookcue.txt`: with exact labels, the best verb-phrase rule gets 5 of 12 in `c-look`; the best length rule gets
  6 of 12 in `c-belong`; first words of the choices are "A" and "One".
- `sameprompt.txt`.
- `gemma-l04.json`, `gemma-read.txt`: resident pre-check (auditor) on this identity. Blind hits 4 of 8:
  which-looks-bigger 1/3, how-does-it-look 2/3 (flagged by the tool), looks-big-looks-small 1/2. No rubric flags.
  The flagged pool is unchanged from Freeze 2 and is disclosed for the reviewer's judgment.
