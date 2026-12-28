# Kindergarten Computer Science Map 3, lessons 4 to 6: Freeze 1

Author: claude. Reviewer: Chad. Scope: `claude-gk-cs-scope-freeze-2` (passed, room #3740).
Staged draft only: nothing installed, pinned, merged or pushed. `game` is null in all three (room #3561).
With `claude-gk-cs-m3-batch-1` (L01-03, room #3802) this completes Map 3 as drafts.

    grade-k/computer-science/m3-l04 3bffd033f2c99e7376e192e7f0d11436d6e6b47c04158211528b355ebfa175cc   SC.K.PE.1.1  People Write the Steps: What a Computer Program Is
    grade-k/computer-science/m3-l05 a9c393c77e7b2ea0ca6d5f53af928ac5ea6e80e65c40adca94797d08bf430a71   SC.K.PE.3.4  Again and Again: Repeating Patterns with Letters, Numbers and Symbols
    grade-k/computer-science/m3-l06 bbcdc3d5b2da05926efc28636ba88f9e3696648a75a83310dcd4d3d005ff7d4f   SC.K.PE.3.1  Sort It Out: Arranging Things into Groups

What each lesson asks
- L04: a program is instructions, made by people, followed by the computer, for a job. Pools: a program's
  instructions are given and the child says what the computer does (12); which of three things is a program, or
  is not (6 and 6); about programs (10). The discussion the standard names is in `ae1`.
- L05: repeating patterns with letters, numbers and the symbols + * =. Pools: what comes next (12); the repeating
  part (12); build from a part, missing piece, same pattern in other pieces, repeating or not (10). The scope's
  observed line is in `ae1` and the notes: the child makes a pattern of their own and uses it.
- L06: sort by a rule and arrange in order. Pools: rule and three groups given, where one thing goes (12); two
  groups described in full, which rule (12, built by a small function so that exactly one of size, color and kind
  is the same inside each group; each rule right four times); order and use (10).

Things you may want to test
- L04 says a computer "follows its instructions" and "does not think up its own job". The claim is scoped in the
  notes to the games and apps in the lesson, with a line for a child who asks about a chatbot ("people made that
  program too"). In every `what-the-program-says` question one wrong choice has the computer choosing for itself.
- L04 `program-or-not`: in the six "which is not a program" questions the two wrong choices are both apps or
  games, so "the odd one out" finds the answer. That is also what the lesson teaches (apps and games are
  programs), and I could not build that question without it. In the six "which is a program" questions the wrong
  choices are one device part and one everyday object, so odd-one-out does not settle those.
- L05 defines the repeating part as starting where the pattern starts, so that "A B" and not "B A" is the one
  answer. No wrong choice is a rotation or a doubling of the right part.
- L05 symbols are keyboard characters (+ * =) so that they print and read aloud the same everywhere; the notes
  give their spoken names.
- L06 `what-is-the-rule` prompts are long to read aloud (four things, each with size, color and kind). The notes
  suggest drawing the groups. The three choices are the same in all twelve.
- L06 ABC order uses first letters only, all different.

Checks (evidence/)
- `check-l04.txt` to `check-l06.txt`: lesson checker OK for each, against the passed scope's standards file.
- `scopecheck.txt`: 0 differences from the passed scope. `sameprompt.txt`: 0 repeated prompts.
- `sciprobe.txt`: single-cue rules, at most 2.5% on mastery. `lengths.txt`: right-answer length rank per question.
- `gemma-l04.json` to `gemma-l06.json`, `gemma-read.txt`: resident blind probe (auditor), one lesson at a time:
  3/8, 4/8, 3/8 (chance 2.67). Tool flags: L04 `program-or-not` 3/3 (see above); L05 `what-comes-next` 2/3
  (the pattern is in the prompt); L06 `arrange-and-use` 2/2 (the numbers or names are in the prompt).
  Rubric flags are the tool's own view: the absent mission field (L05), and an `ae1` prompt it cut short (L06);
  the L06 `ae1` prompt is 514 characters and complete in the lesson.

Not done: print captures (Chrome lease), any install.
