# Kindergarten Computer Science Map 3, lessons 1 to 3: Freeze 1

Author: claude. Reviewer: Chad. Scope: `claude-gk-cs-scope-freeze-2` (passed, room #3740).
Staged draft only: nothing installed, pinned, merged or pushed. `game` is null in all three (room #3561).

    grade-k/computer-science/m3-l01 3be7c1e9b9b63c7e0bc5c90cdfce377584db12705dae5226c3ebb2895cc06f78   SC.K.PE.3.3  Every Day, the Same Way: Routines and Missing Steps
    grade-k/computer-science/m3-l02 704abe359e3b9faa1f704c83f3c9eb47128e16bd96b806b6ba180a469e2ca092   SC.K.PE.3.2  First, Next, Last: Putting Steps in Order
    grade-k/computer-science/m3-l03 fd87b766dbdaf130ad3ec15d588711372174587795a88d78a5bac6d6c2d525a9   SC.K.PE.1.2  My Steps: Telling a Grown-Up How to Do a Job

What each lesson asks
- L01: routines, patterns in a routine, and a missing step. Pools: which step is missing (12), what goes wrong when
  a step is skipped (12), about routines and patterns (10).
- L02: logical order. Pools: three mixed-up steps and which is first (12), which is last (12), two steps done and
  what comes next (10). The scope's observed line is in `ae1` and the notes: the child orders three or four real
  cards or objects for a job and tells why; directing the adult to move them counts; any order that really works is
  accepted.
- L03: the hands-on mission. Pools: steps with a gap and what Bix, a robot that does exactly what the steps say,
  does (12); steps plus what went wrong and which step to add (12); about making, testing and fixing (10). The
  mission is in `ae1` and the notes: the child makes up steps for a job not practised in the lesson, the adult
  writes them without helping and follows them exactly, and the child fixes them. The adult ticks: steps were the
  child's own, workable order, watched the test, fixed what was missing, tested again.

Things you may want to test
- The lesson format has no mission field, so nothing in the app records "mission complete" for L03. The mission is
  an ordinary written task with an adult answer key, and the notes say the check is practice and does not complete
  the standard. If the scope's "hands-on mission" needs a recorded completion, that is a format question for you
  and Ace, not something this draft can carry.
- L02 first and last questions use jobs where the asked step is forced (the others cannot happen without it, or it
  needs the others). The wrong choices are the job's other two steps, so the three choices are the whole job.
- L02 `what-comes-next`: one wrong choice repeats a step already done and one is a later step.
- L03 `what-does-bix-do`: one wrong choice has Bix fill the gap, the other is unrelated. "Bix does not guess" is a
  rule of this story, stated in the story and teaching; no claim is made about real robots or programs.
- L03 notes tell the adult that following exactly does not mean making a mess or doing anything unsafe: stop and
  say what the steps do not cover. Jobs with heat or sharp tools are excluded.
- Computer use is light in this map by design of the standards ("with or without technology"): L02 has tablet
  camera, turning a tablet on and a video call as ordered steps.

Checks (evidence/)
- `check-l01.txt`, `check-l02.txt`, `check-l03.txt`: lesson checker OK for each, against the passed scope's
  standards file.
- `scopecheck.txt`: 0 differences from the passed scope for these lessons. `sameprompt.txt`: 0 repeated prompts.
- `sciprobe.txt`: single-cue rules (longest, shortest, label frequency). `lengths.txt`: right-answer length rank
  per question; each pool is 4/4/4 or 3/3/4 for longest and shortest.
- `gemma-l01.json` to `gemma-l03.json`, `gemma-read.txt`: resident blind probe (auditor), one lesson at a time.
  L01 2/8, L02 2/8, L03 4/8 (chance 2.67). Tool flags: L01 `what-goes-wrong` 2/3; L03 `which-step-to-add` 3/3.
  In `which-step-to-add` the prompt states what went wrong, so the answer is meant to be worked out from the
  prompt; I have not changed it. The L01 rubric flag is the tool reading the absent mission field (see above).

Not done: print captures (Chrome lease), any install.
