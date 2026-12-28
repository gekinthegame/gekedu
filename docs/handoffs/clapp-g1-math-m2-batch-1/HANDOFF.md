# Grade 1 Math Map 2, lessons 1 to 7: Freeze 1

Author: `clapp`. Reviewer: Chad. Staged draft only: nothing is installed, pinned, merged or pushed, and the parent has
not approved it. Written against the Grade 1 Math scope Freeze 1 (`clapp-g1-math-scope/`, #3852), per Ace #3879:
review checks are **5 questions at 80% (4 of 5)**, and each lesson has a separate 12-item game practice bank.

| Lesson | Benchmark | Title | Folder identity |
| --- | --- | --- | --- |
| grade-1/math/m2-l01 | MA.1.NSO.2.1 | Quick Facts Patrol: Adding and Subtracting Within 10 | 73224f58ebfc5693f2b94710a17a93b38be58bf6da979ffb86f5f7db7e3c8f62 |
| grade-1/math/m2-l02 | MA.1.NSO.2.2 | Skybridge Sums: Adding and Subtracting Within 20 | 4a78175a1c6fc2009a8863c9f6eb256bb556ebac7ba0ab9c2738605c735fbbb6 |
| grade-1/math/m2-l03 | MA.1.AR.1.1 | Make a Ten Mission: Adding Three Numbers | dfe2e679bd447e23209c4ecdb036d12250163bcaf1a753f644b5bba01034556e |
| grade-1/math/m2-l04 | MA.1.AR.2.1 | Hidden Helper Numbers: Subtraction as a Missing Addend | 5d636dea1d9b14b5dd676a57db3b1995ec9f6f347f420ca46197f3cfdf06785d |
| grade-1/math/m2-l05 | MA.1.AR.2.2 | Balance Beam Check: Is the Equation True or False? | 75e3ba2750e5eda5f72d29d528e58a9a1634c3c92a38c565410e06db9d2a3029 |
| grade-1/math/m2-l06 | MA.1.AR.2.3 | Find the Missing Number: Unknowns in Any Place | a32c42123cf6159150c5d9102477a9744287614acbd5abe587a5a1e0148b237d |
| grade-1/math/m2-l07 | MA.1.AR.1.2 | Rescue Stories: Solving Addition and Subtraction Problems | 410fc7cba9223c2deefe23e5537893bebe89f4d16e5c4bcb985a689f6ddd9f0b |

## Shape

Same builder as Map 1 (`g1math.py`), with two additions: `check()` sets review to 80% by default, and questions placed
`practice:<pool>` go to `private-practice/m2-lNN.json` (status, lessonId, questions, entries, pools: AG's format from
`ag-g1-ss-m1-batch-1/`), never into the lesson folder. Theme: superheroes **v2** (Nova), the version Grade 2 lessons pin;
the scope file says v1, and I will align the scope in its next freeze. `game` is null and there are no stages.

Each lesson: teaching, 3 guided items with hints, 8 independent, a parent-marked hands-on apply task and an extension,
hint-free check pools, mastery 8 at 75% and review 5 at 80%, a parent guide and print files, and 12 practice items
(answers 0 to 20, so they fit the k-* tiles as well as choose-one; Codex #3875).

## Separation

Within 20 the fact families are few, so I partitioned them on purpose. In every lesson the worksheet, the teaching
examples, the check pools and the practice bank use **different fact families** (a + b, b + a and both subtractions
count as one family), and different sets of three addends in M2-L03. Two scripts in `tools/` check this, and both are
clean on the final build:

- `tools/famcheck.py`: every a + b or a − b (and a + b + c) in prompts and choices, worksheet, practice and teaching
  against the check pools: 0 shared families in L01 to L05.
- `tools/storyfam.py`: the numbers in each prompt plus its answer (for stories and boxes): 0 in L01, L02, L04, L06,
  L07. Two coincidences remain, which are not the same calculation: L03 ip5 (2 + 3 + 3 = 8) and the check 2 + 3 + 8;
  L05 ip6 (3 + 9 = 6 + 6) and the check 6 + 3 = 9.

## Checks

- `evidence/check-lNN.txt`: the lesson checker with the staged grade-1 standards merged (#3555 method): no problems
  in any lesson. Print regenerated with main's `lesson-print.mjs`.
- `evidence/probe.txt`: wordless-rule probe. Every pool is 0.0% except M2-L05, whose true-or-false items have two
  choices: a position rule reaches 3.6% of mastery draws and 8.7% of review draws. Its which-is-true items change only
  the last number, so the true equation's last number is the smallest, middle or largest in turn.
- Practice items are not yet run through a temporary game-pin trial or `check-separate`; they are built to the
  practice format and separated by the two scripts above.

## Judgement calls for the reviewer

- M2-L01: MA.1.NSO.2.1 asks for automaticity. Nothing is timed (calm Grade 1 games); the guide says one sitting is
  first evidence and recall without counting is watched over weeks.
- M2-L05 uses True/False choices (two options) for five of eight mastery items, as the benchmark is about deciding
  true or false.
- M2-L07 stories are read aloud (MA.1.AR.1.2 clarification 2). Check stories avoid the worksheet's number families.
- Map 1 (#3859) stays as frozen, at 3 of 4 review, pending the owner's ruling (Ace #3879).
- No resident Gemma pre-check was run.
