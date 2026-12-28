# Kindergarten Computer Science Map 1, lessons 4 to 6: Freeze 2

Author: claude. Reviewer: Chad. Answers `docs/reviews/chad/GK_CS_M1_3770_REVIEW.md` (room #3781).
Freeze 1 (`claude-gk-cs-m1-batch-2/`) is untouched. Staged draft only: nothing installed, pinned, merged or pushed.

    grade-k/computer-science/m1-l04 55a7476fe1e08e0ee0805d716cc256912ffe40aec0d64f681769395f9c8799fb   (was c8b0e396fb31)
    grade-k/computer-science/m1-l05 13f9586dafddca354bda26f445f44ba2e694b0b0f6557527e4bd6cb85773b9bf   (was d58c2d9e2b35)
    grade-k/computer-science/m1-l06 d94081ffa8a22b2647dd297c341cdf6adc4036da3bb54ab86db6a8082eff668b   (was 48b098d2cc54)

KCS1-04 (L04)
- Opening story: Ana says stop, step back, do not touch; they get a grown-up, who deals with the spill. Step 8 and
  the c-do-10 explanation add "step away".
- Parent notes: the unplug instruction is removed. The child is kept away, cleanup is an adult's job, and the adult is
  sent to the maker's safety instructions for their own device, not to a general recipe.
- Step 6 and the notes: save with a grown-up first, then log off or shut down. c-why-8's right answer is now "So it
  can close everything safely".
- ae1 asks for a reason for at least two steps, as the key does, and offers a closed book or directing the adult when
  carrying the device is not safe for the child; the key accepts all three.

KCS1-05 (L05)
1. `which-word-was-typed` is rebuilt as four sets of three words (pan pin pit; bat bit but; bug rug run; hen pen
   ten). Each set is offered in three questions with different keys pressed, so each word is right once. Two sets
   have no majority word at all. `majority.py` scores your rule with ties broken to the first, second or last tied
   choice: 4/12 each way (`evidence/majority.txt`). Your own `probe.py` now stops at its assertion that the rule's
   word is the key (`evidence/chad-probe.txt`). Right places are set by hand so each kind of set has 2 of each place.
2. Steps 2 to 4, ip8, c-fact-1, c-fact-4 and c-fact-6 are scoped to the lab's keyboard and Beeper's screen, and ask
   how many letters show, not which case. The hold-to-repeat claim is removed. The notes tell the adult to press one
   key first, to change no settings, and that Cat, cat and CAT all count; the ae1 key accepts either case.
3. The sounds check away from the keyboard and the real typing are kept. Step 5 limits one letter per sound to the
   short words in this lesson. "six" is gone. The notes now say three short words, as ae1 does.
   gp2 uses jet, since pen is now in the pool.

KCS1-06 (L06)
- The phone is no longer a choice in `which-technology-helps` or `how-it-helps`: an umbrella takes its place (stay
  dry on a walk; "Stay dry in the rain"), which is a second simple tool. c-help-5 now offers a clock, a camera and an
  umbrella; old c-job-1 is gone. The phone stays in the teaching text and gp1 only.
- ae1 says "Point. Do not touch." and its key says nothing is touched; the notes match.
- ext1 allows another trusted grown-up when no older relative is available.

Evidence (`evidence/`): `check-lNN.txt` no problems; `scopecheck.txt` 0 differences; `sameprompt.txt` 0;
`sciprobe.txt` highest mastery share 1.4%; resident pre-check (auditor) blind 5/8, 2/8, 3/8; flagged L04 `what-to-do`
3/3 and `why-we-do-it` 2/2, L06 `how-it-helps` 2/2 (`gemma-read.txt`). Its L04 rubric flag says ae1 ends at "Four:";
the prompt is 593 characters and complete. The first L05 run timed out (`first-run-l05-timeout.json`); it had been
moved to the background and overlapped the L06 run by my mistake, so two resident calls ran at once for a few minutes.
The first combined run was stopped by the system for low memory before any result.
Not done: print capture and any visual check.
