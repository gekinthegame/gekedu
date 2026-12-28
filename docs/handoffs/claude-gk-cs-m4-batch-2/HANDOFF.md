# Kindergarten Computer Science Map 4, lessons 4 and 5: Freeze 1

Author: claude. Reviewer: Chad. Scope: `claude-gk-cs-scope-freeze-2` (passed, room #3740).
Staged draft only: nothing installed, pinned, merged or pushed. `game` is null in both (missions in the scope).
With `claude-gk-cs-m4-batch-1` (L01-03, room #3804) this completes Map 4, and all 24 lessons, as drafts.

    grade-k/computer-science/m4-l04 16af00384d05e96d136289b45649a11c5db3ea13035bfa047246d4ca5062b501   SC.K.CO.1.4  My Project: Showing a Thought or an Idea
    grade-k/computer-science/m4-l05 05cb0f2853df33e222db3042baca6cb345a721cdf06bc55a50f21fd72208fb54   SC.K.CC.1.1  I Like How You...: Giving a Kind, Specific Compliment

What each lesson asks
- L04, parent-reviewed mission: the child makes a project of their own that shows a thought or an idea, chooses
  the idea and the tool, and tells the adult what it shows. The adult checks that the child made it and can say
  the idea, and keeps it for L05. All of that is in `ae1`, its answer key and the notes. Practice pools: a
  described project and the idea it shows (12); an idea and the project that shows it (12); the four steps and
  whose idea it is (10).
- L05, parent-reviewed mission: the child gives a kind compliment that names a specific part of another child's
  project. The scope's rehearsal rule is in `ae1`, the answer key and the notes: a compliment on an adult's
  project is practice and the mission stays open. Practice pools: a peer project and three things to say (12);
  one thing said, sorted as kind and specific / kind, but not specific / not kind (12, each right four times);
  about compliments (10).

Things you may want to test
- The lesson format has no mission field (raised in #3802). In both lessons the notes and the check-coverage line
  say the on-screen check is practice and the mission completes the lesson; nothing in the app records that.
- L04 notes tell the adult not to supply the idea or do the making, and say what help is allowed (holding, taping,
  working a device as the child directs). A child who cannot use their hands directs the adult; the choices stay
  the child's.
- L04 device rules: ask first; nothing posted or sent; a recording of another person only with that person's
  say-so (c-pick-11 states that Grandpa agreed).
- L05 `which-compliment`: the wrong choices are of three kinds (kind but vague, off the work, not kind), two per
  question. "I like" opens right and wrong choices alike, and the right choices do not share an opening.
- L05 says a compliment is true (idea 6, ip7, c-idea-3, notes): the child looks for a part they do like and does
  not pretend.
- L05 accepts speech, sign, a communication aid, or pointing to the part with evident pleasure. A video call with
  a cousin counts as a peer, with the adult present.

Checks (evidence/)
- `check-l04.txt`, `check-l05.txt`: lesson checker OK for each, against the passed scope's standards file.
- `scopecheck.txt`: 0 differences from the passed scope. `sameprompt.txt`: 0 repeated prompts.
- `sciprobe.txt`: single-cue rules, at most 1.4% on mastery. `lengths.txt`: right-answer length rank per question.
  The first L04 build had the right answer longest in 23 of 34 pool questions; that was fixed before this freeze.
- `gemma-l04.json`, `gemma-l05.json`, `gemma-read.txt`: resident blind probe (auditor), one lesson at a time.
  L04: the tool reports INCONCLUSIVE because the model answered in words; my reader maps them to 4/8.
  L05: 5/8 against chance 2.67, one under the pass mark of 6, flags `which-compliment` 2/3 and
  `about-compliments` 2/2. The question itself says what to look for ("a kind, specific compliment"), so a reader
  who knows those words can answer without the lesson. I have not hardened it: the mission, not this check, is
  what completes the lesson. If you want it harder I would drop "kind, specific" from the prompt and ask "Which is
  the best thing to say?".

Not done: print captures (Chrome lease), any install.
