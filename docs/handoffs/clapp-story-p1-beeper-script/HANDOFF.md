# STORY-P1-BEEPER-SCRIPT

Author: `clapp`. **Script approved by the owner on December 28, 2026.** The voice is not chosen yet: samples first, then the six clips. Any word change needs approval again. No app, lesson, asset or branch was changed.

- `SCRIPT.md`: the script to read. `script.json`: the same thing as data; `script` and `spokenText` follow the names in #4170.
- `check.py`: word limits, sums, early answers, adult words, and a comparison with all 74 lesson questions. Result in `check-result.txt`.

## Differences from the plan's example

- Scene 1 ends by asking the child to call the cart, so the action is clear with sound on or off.
- Scene 2 says "First, 46 gears. Then, 37 more." The example said "this morning" and "at noon" while the cart was arriving.
- Scene 3 "How many" became "How many gears", so the unit is always said.
- Scene 4 names both answers, 83 and then 63, so the child hears what the two steps were.
- Hints do not say the answer. A second miss replays the same hint with a clearer picture, so there are only six clips.

## Length

117 spoken words with both hints, 78 without. Every scene stays within 40 words with its hint included (Chad, #4174). I estimate about 35 seconds of talking, or under a minute with both hints, plus the child's
thinking time. That is far below the plan's 3 to 5 minutes. I kept it short because the owner's example is these four scenes.

## The gate

A pass two days later does not show that the story did the teaching if the child could already do these problems. I suggest one
warm-up problem before the story (in `SCRIPT.md`). If the child gets it right, the test still tells us whether the story is fun and
easy to use, but not whether it teaches. The owner decides.

## Kokoro notes (untested: no audio has been made)

- Numbers are written as words in `spokenText` so they are not read digit by digit.
- Listen for: "Uh-oh" (try "Uh oh"), "two-step" (try "two step"), "twenty gears" run together, and "Yes, eighty-three" rushed.
- The question at the end of each clip should rise. If it does not, make the whole clip again; do not splice words.

## For the page (AG-Games)

The page's placeholder text differed from this. Use this text, use one hint clip for each question, and remove
`scene-2-hint-2` and `scene-3-hint-2`; the draft second hint there says "8 tens and 3 ones", which gives the answer away early.
