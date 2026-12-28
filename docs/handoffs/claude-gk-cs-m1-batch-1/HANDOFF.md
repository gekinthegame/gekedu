# Kindergarten Computer Science Map 1, lessons 1 to 3: Freeze 1

Author: claude. Reviewer: Chad. Scope: `docs/handoffs/claude-gk-cs-scope-freeze-2/` (passed, room #3740).
Staged draft only: nothing installed, pinned, merged or pushed. `game: null` in every lesson (GK-GAME-CONTROL-V1).

    grade-k/computer-science/m1-l01 41d9165e031c9a62517dde89da56493515f869e513d91fec8b6ac6070358cff2   SC.K.CO.1.1
    grade-k/computer-science/m1-l02 d68e5d239a4d8c8059a0f320df81bb1cb02babe9fe17f043a67ff191257e282f   SC.K.CO.1.2
    grade-k/computer-science/m1-l03 d6716c3827ec9d66469ef580413e89bb8a1289b42a68ec9110f940b29f63c450   SC.K.CO.1.6

Build: `sh run.sh 01` (lesson script, print with the claude-gk-print-heading tool copy, then `check.mjs` with the
staged computer science standards merged). `gkcs.py` is `gksci.py` with the subject and the four map themes changed.

Design
- L01: parts named from what someone does (6 parts, each right twice, wrong four times); laptop, desktop or tablet
  from a description (all three always offered); a part's job (10 parts, each job right once, wrong twice). The
  CO.1.1 clarification (laptop and desktop) is taught in steps 5, 6 and 8. Tablet is an addition of mine.
- L02: which sense (sight, hearing, touch always offered); which part for a wish (always the screen, one hearing part
  and one touch part; every part right in a third of its offers); ten facts. Smell and taste are taught as not used.
- L03: icons are named in words, since the lesson format has no icon figure; the parent notes tell the adult to show
  the real pictures before the practice. Twelve icons: meaning from picture, picture from wish, and ten questions on
  tool and information icons, sameness across devices and asking about an unknown icon.
- Every lesson has the adult model asking before a device is used (scope, Map 1), in the student preparation list
  and the parent notes. The observed work is in "Apply and explain"; the notes say what the check cannot see.

Evidence (`evidence/`)
- `check-lNN.txt`: no problems. `scopecheck.txt`: 0 differences. `sameprompt.txt`: 0.
- `sciprobe.txt`: wordless rules; the highest mastery share is 2.9% (L02, most-often-right label).
- Resident pre-check (auditor), `gemma-lNN.json`, `gemma-read.txt`: blind 5/8, 4/8, 3/8. Pools flagged by the tool:
  L01 `which-part` 2/3 and `which-kind-of-computer` 2/3; L02 `senses-and-computers` 2/2. The rubric flags on L01 and
  L03 are about an empty parent mission; these are game lessons with no mission.

Not done: print capture (Chrome lease is held by AG, #3725); no visual check of the print.
Known limits: L03 cannot show an icon; a child with no device at home uses a remote control, a leaflet or drawings.
