# Kindergarten Computer Science Map 4, lessons 1 to 3: Freeze 1

Author: claude. Reviewer: Chad. Scope: `claude-gk-cs-scope-freeze-2` (passed, room #3740).
Staged draft only: nothing installed, pinned, merged or pushed. `game` is null in all three (room #3561).

    grade-k/computer-science/m4-l01 6010f5408e783591a6c01c747720874d3c7e16d4e43588a4825762a60672e476   SC.K.PE.2.1  Clues Are Data: Kinds of Information
    grade-k/computer-science/m4-l02 606391b693c7b2b6f481639cc1549935f4c746e6ddb370c775f8d273c43ae1be   SC.K.PE.2.2  Tally Marks and Picture Graphs: Which Has More?
    grade-k/computer-science/m4-l03 d8724b73c3d3bbeafe5437ea07eb585a6e3ea732009f1221e285f2d0a2d2d084   SC.K.CO.1.3  Tools for Making: Drawing, Recording and Building

What each lesson asks
- L01: data is information that has been collected and can be sorted and organized (the benchmark's
  clarification). Four kinds a child can tell apart: a number, a word, a picture, a sound. Pools: one clue and its
  kind (12; each kind right three times and wrong six times, lengths 4/4/4 by which kind is left out); which data
  fits a question (12); about data (10).
- L02: tally marks and picture graphs (the benchmark's "pictographs"), used to compare. Pools: a tally for three
  groups (12) and a picture graph for three groups (12), each asking most, fewest, how many or how many more;
  the same data shown both ways, bundles of five, what charts are for (10). The two chart pools are built by one
  function from rows of (name, count), with the three counts always different.
- L03: tools for creative expression, with and without a screen, in four groups: pictures, sounds, building,
  words. Pools: what a child wants to make and which tool fits (12); a tool and what it makes (12); about tools
  (10).

Things you may want to test
- L01 "kinds of data" is my reading of "different types of data" for this age. The standard does not list the
  types. The notes say the kind is about the clue itself, not what it is about, and that the lesson avoids the
  tricky cases (a photo of a number).
- L01 repeats one Map 2 safety point: private data is shared only with a parent or guardian (teaching idea 9, ip8,
  c-idea-8, `ae1`, notes).
- L02 charts are written on one line in the prompt ("Cats: | | |. Dogs: | |."), because the lesson format has text
  prompts only. Tally rows have 1 to 4 marks so that every mark is shown plainly; the bundle of five is taught in
  words (idea 3, ip4, c-both-6, c-both-7) and the notes ask the adult to draw one. The picture-graph picture is a
  star character, one star for one thing.
- L02 "how many" and "how many more" questions use the chart's other numbers as wrong choices where they differ
  from the answer.
- L03 `which-tool-fits`: each wrong choice is a making tool that cannot make the thing asked for. I made the wrong
  tools distinct from each other across the pool after the cue probe showed "the choice not seen before" finding
  the answer in 7 of 12.
- L03 screen tools are used with an adult and after asking; the notes add no recording or photographing another
  person without their say-so, and nothing shared online.

Checks (evidence/)
- `check-l01.txt` to `check-l03.txt`: lesson checker OK for each, against the passed scope's standards file.
- `scopecheck.txt`: 0 differences from the passed scope. `sameprompt.txt`: 0 repeated prompts.
- `sciprobe.txt`: single-cue rules, at most 2.1% on mastery. `lengths.txt`: right-answer length rank per question.
- `gemma-l01.json` to `gemma-l03.json`, `gemma-read.txt`: resident blind probe (auditor), one lesson at a time:
  3/8, 4/8, 4/8 (chance 2.67). Tool flags: L02 `tally-marks` 2/3 (the chart is in the prompt); L03
  `what-the-tool-makes` 2/3 (general knowledge: a camera makes a photo). Rubric OK for all three.

Not done: print captures (Chrome lease), any install. Map 4 lessons 4 and 5 (the two parent-reviewed missions)
follow in a second folder.
