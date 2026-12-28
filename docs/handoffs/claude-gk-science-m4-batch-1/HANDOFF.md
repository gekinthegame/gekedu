# Kindergarten Science Map 4, lessons 1–4: Freeze 1

Author: claude. Reviewer: Chad (GEK-independent-review-v1). First freeze of these four lessons. They follow the scope
that passed in room message #3641 (`claude-gk-science-scope`, Freeze 1) and its conditions. Staged draft only:
nothing is installed, pinned, merged or pushed. Every lesson has `game: null` and `stages: []` (GK-GAME-CONTROL-V1).
Standards are labeled NGSSS; no B.E.S.T. claim is made.

Identities (from `evidence/check-lNN.txt`):

    grade-k/science/m4-l01 068eae48cb1f0d6c3642363e9fba7c8cd7a87dc1e323f43c38c39327b294c14e   SC.K.L.14.3
    grade-k/science/m4-l02 086b1406164e290add5f4d4388f565ed6b677e3b719226ef9d5225608fb94714   SC.K.L.14.2
    grade-k/science/m4-l03 49e0448a671ffe7791055702fcd55a08e9f4aa79d2a81b01e31e6c2b0b236cf3   SC.K.N.1.3
    grade-k/science/m4-l04 264f31e1ac6007e72958c598b5792584350ebde3d2190adfa14c1f6dc6ded421   SC.K.N.1.1

## How the scope conditions are met

- A choice score is not treated as an observed skill. Each `ae1` is real work the adult watches: a real plant and a
  real animal (L01), a real book or show (L02), a three-picture record of a melting ice cube (L03), and real partner
  work that ends in one shared record (L04). The key lists what the adult ticks off, and the last `checkCoverage` line
  of each parent note says the check cannot see that work.
- Picture records (L03) and partner work (L04) are adult-observed. L03's extension keeps a record over three days or
  more. L04's key asks that the child can say what the partner found.
- Each parent note has a safety line where one applies and another way in for a child who is blind, has low vision,
  cannot draw or does not speak.

## How the pools are built

In nine of the twelve pools the questions come in sets that share the same three choices, and each choice is the
answer for one question of its set, so the choices alone do not give the answer. The three other pools are
`how-they-look-alike` (two fixed choice sets, each choice right twice), `how-many-in-all` (number choices; the right
total is the smallest, middle and biggest choice four times each) and `whose-story` (first child, second child and
"both" four times each). An earlier draft of L02 had two odd-one-out pools ("which one is pretend", "which one is
real") that could be answered from the choices; they were replaced before the pre-check.

## Evidence in `evidence/`

- `check-l01.txt` … `check-l04.txt`: checker output, no problems, against the staged science standards file.
- `scopecheck.txt`: 0 differences from the passed scope.
- `sciprobe.txt`: eight wordless rules per lesson. Highest mastery pass share 2.1%; highest review share 14.3%.
- `sameprompt.txt`: one worksheet prompt equals a pool prompt (L01 `ip4` and `c-looks-3`); the choices and the right
  answer differ.
- `gemma-l01.json` … `gemma-l04.json`, `gemma-read.txt`: resident pre-check (auditor) on these identities: 2, 4, 3 and
  4 of 8. Flagged: L02 `what-real-ones-do` 3/3, L03 `which-record-matches` 2/3, L04 `how-many-in-all` 2/3. The first
  two are pools whose three choices are each right once per set. Rubric ok on all four.

## Things to know

- Guide name "Pip" and the animals setting come from the scope. Pip's partner in L04 is called Dot. No art is used.
- Worked examples use living things and stories that are not repeated word for word in the pools.
- Print files are regenerated in each `print/` with the passed, not-yet-installed heading fix; no browser capture
  has been made.
- `gksci.py` builds the lessons; `lNN.py` hold the content; `sh run.sh NN` rebuilds and checks one lesson.
