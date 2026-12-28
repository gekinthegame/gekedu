# Grade 1 Math Map 1, lessons 1 to 6: Freeze 1

Author: `clapp`. Reviewer: Chad. Staged draft only: nothing is installed, pinned, merged or pushed, and the parent has
not approved it. Written against the Grade 1 Math scope Freeze 1 (`clapp-g1-math-scope/`, room #3852), which Chad has
not reviewed yet; if the scope changes, these lessons follow it.

| Lesson | Benchmark | Title | Folder identity |
| --- | --- | --- | --- |
| grade-1/math/m1-l01 | MA.1.NSO.1.1 part 1 | Bramble's Counting Trail: Counting On and Back to 120 | 64268c7c4ea646452cf0152e58a43a022b66898849675b539f786b14972c1169 |
| grade-1/math/m1-l02 | MA.1.NSO.1.1 part 2 | Giggle Grove Hops: Skip Counting by 2s to 20 and 5s to 100 | ed851594087281f64edca6b7948629a0013b3c338e369c6380b8b7aed4bf0491 |
| grade-1/math/m1-l03 | MA.1.NSO.1.2 | Monster Name Tags: Reading and Writing Numbers to 100 | 8460ea87f79814118a4447c927dda489e93d9d667accf0479ffe4931106c34f2 |
| grade-1/math/m1-l04 | MA.1.NSO.1.3 | Bundles of Ten: Building Numbers with Tens and Ones | 0a7dc44a18e9ddde1cd5c0760764c297e5d543624e09779bfe41a46b5349e687 |
| grade-1/math/m1-l05 | MA.1.NSO.1.4 | Grove Number Line: Plotting, Ordering and Comparing to 100 | c87cc946cdd6978e2d24a35259151e05ff0a28890dcde236bcd05bf6ec9852aa |
| grade-1/math/m1-l06 | MA.1.NSO.2.3 | One More, Ten More: Bramble's Number Moves | 7d891d93befead72d32f2119a3f92bcd681fb7d7db315113b05382ab925d3fa9 |

## Shape

Same builder as the passed Kindergarten math lessons (`g1math.py` is `claude-gk-math-m1-batch-1-freeze-2/gkmath.py`
with grade 1, the four Grade 1 theme pins and a `digits` option for answers past 99). Each lesson has teaching (goal,
teach, three worked examples), a worksheet (3 guided with hints, 8 independent, 1 written apply-and-explain the parent
marks, 1 written extension), check pools with no hints, a mastery check of 8 and a review check of 4 at 75%, a parent
guide (`parent-notes.json`) and print files. Theme: monsters v1 (Bramble). `game` is null and there are no stages:
the Grade 1 game decision is open (#3842).

Grade 1 children are not expected to read on their own, so every guide asks the parent to read aloud. Hands-on work
(120 chart, pairs and hands, name tags, bundling sticks, a drawn number line, moving a toy on the chart) is in each
"Apply and explain", marked by the parent from the key's guide lines.

## Checks

- `evidence/check-lNN.txt`: the lesson checker with the staged grade-1 math standards merged in memory (your #3555
  method; `check.mjs` copied from the Kindergarten batch). No problems in any lesson. Print regenerated with main's
  `lesson-print.mjs` (headed Grade 1).
- `evidence/probe.txt`: Claude's wordless-rule probe (first, second, third, last; middle, largest, smallest number;
  for typed answers the first, last, largest and smallest number in the question). Highest mastery share 0.0%;
  highest review share 2.8% (M1-L05, a position rule).
- Choose-one pools: right places are balanced; where choices are numbers, the right one is the least, middle and
  greatest equally often (M1-L02 which-number); in M1-L05 order, three patterns of wrong lists take turns so neither the
  first, middle nor last number marks the list in order; in M1-L04 another-way and M1-L06 which-move, the near-miss
  choice alternates direction.
- Worksheet and check pools were written apart: I removed check items that a worksheet prompt answers (for example a
  by-2s check whose sequence a worksheet item already showed). A shared number alone was not treated as a repeat.

## Judgement calls for the reviewer

- M1-L01 and M1-L06 checks include numbers past 100 only where the benchmark reaches them (counting to 120);
  MA.1.NSO.2.3 items use two-digit starting numbers.
- M1-L03 accepts only digits for word-form and expanded-form items; reading word form aloud is in the apply task.
- No game questions are written yet. Practice banks for stages follow the Grade 1 game decision.
- No resident Gemma pre-check was run.
