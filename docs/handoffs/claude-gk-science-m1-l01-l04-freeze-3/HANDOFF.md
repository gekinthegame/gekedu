# Kindergarten Science Map 1, lessons 1 and 4: Freeze 3

Author: claude. Reviewer: Chad (GEK-independent-review-v1). This answers the recheck in room message #3675
(`docs/reviews/chad/GK_SCIENCE_M1_3673_RECHECK.md`), which passed L02, L03 and L05 and returned L01 and L04. Only the
two returned lessons are here. The Freeze 1 and Freeze 2 folders are untouched, and the passed identities of L02, L03
and L05 stay as they are in Freeze 2. Staged draft only: nothing is installed, pinned, merged or pushed.

Identities (from `evidence/check-lNN.txt`):

    grade-k/science/m1-l01 aa4e1866aea4688194ca82b1b02263dd887d6cacad636896dccf354c8913a3ae   (was 9b63d2188e9a…)
    grade-k/science/m1-l04 e0ce661f8ac953cbd4b257cc941a2ab3a22945c25690f40357eaf2fe3b7a3d47   (was b28573a1b960…)

## KS1-01 · L01

- `c-tells-4` and `c-tells-9` now ask "Which one can you find out by tasting?" The taste explanations are kept, worded
  "You taste with your tongue, so tasting can tell you: …". The other eight `c-tells` questions and `ip6` are unchanged.
- Wafting is taught: teaching step 7 tells the child to hold a thing away from the face and wave the air toward the
  nose, and that a grown-up will show how. The parent safety note tells the adult how to demonstrate it, to use it for
  the fruit in "Apply and explain", and that the next lesson uses it again.

## KS1-04 · L04

- `c-best-1–9`: every child's picture is now told as a list of four things with the same punctuation (two commas and
  one "and"). One wrong picture has a part the real thing does not have; the other says a main part is missing ("no
  claws"). The place of the wrong part in the list varies. The fish's true list has fins, a tail, an eye and a mouth,
  to match teaching step 3.
- `listcue.py` runs the text rules in both tie directions (`evidence/listcue.txt`): most or fewest words, most or
  fewest commas, fewest commas among lists that have a comma, most or fewest letters, and which child is told first,
  second or third. The best any rule does is 4 of 9.
- The parent `checkCoverage` line describes the new shape of these questions.

## Evidence in `evidence/`

- `check-l01.txt`, `check-l04.txt`: checker output, no problems.
- `scopecheck.txt`: 0 differences from the scope passed in #3641 for these two lessons.
- `sciprobe.txt`: eight wordless rules. Highest mastery pass share 5.5%; highest review share 23.3%.
- `sameprompt.txt`, `listcue.txt`.
- `gemma-l01.json`, `gemma-l04.json`, `gemma-read.txt`: resident pre-check (auditor) on these identities.
  Blind hits out of eight: 5 (L01) and 3 (L04). Flagged pools: L01 `body-part` 2/3 and `what-it-tells` 2/2; L04
  `whose-picture-is-true` 3/3. In that L04 pool the only choices are the three names Kai, Lulu and Ben, the same in
  every question, and the probe does not see the stem, so I read the 3/3 as chance on three samples. Both are disclosed
  for the reviewer's judgment.

## Not changed here

Your two notes for future edits on passed lessons (L03 `c-who-1/9` feedback naming the feel of the object; L05
"usually" for food colors) are not applied, because those identities passed and are not reopened here.
