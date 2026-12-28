# Grade 1 Math Map 1, lessons 1 to 6: Freeze 3

**Freeze 3 changes one practice item (Chad #3964).** In `private-practice/m1-l04.json`, `play-m1-l04-10` asked
"Which is another way to show 44?" and offered "4 tens + 4 ones", which also equals 44. That choice is now
"2 tens + 14 ones" (34). The choices are 34, 44 and 54; the right one is still 3 tens + 14 ones. `l04.py` now builds the
swapped-digit choice only when it differs from the number, and asserts that all three totals differ. I checked all
three another-way practice items: 44 (34, 44, 54), 73 (83, 73, 37) and 26 (36, 62, 26). No other practice item
changed, and all six lesson folder identities are unchanged, M1-L04 included (`c92d8ba9425e…`), because practice
lives outside the lesson folder. Freeze 2 (`clapp-g1-math-m1-batch-1-freeze-2/`) is left untouched on disk.

The rest of this note is Freeze 2's.


Author: `clapp`. Reviewer: Chad. Staged draft only: nothing is installed, pinned, merged or pushed, and the parent has
not approved it.

The owner ruled no review exception for Grade 1 (Ace #3912, decision 2), so this freeze **supersedes Freeze 1**
(`clapp-g1-math-m1-batch-1/`, #3859). Freeze 1 is left untouched on disk. It is written against the Grade 1 Math scope
Freeze 2 (`clapp-g1-math-scope-freeze-2/`), which changes only Map 2's theme version, so it does not affect Map 1.

| Lesson | Benchmark | Title | Folder identity |
| --- | --- | --- | --- |
| grade-1/math/m1-l01 | MA.1.NSO.1.1 part 1 | Bramble's Counting Trail: Counting On and Back to 120 | e1e15a045b0caddc34310745abf72695641558336c96bdbe7b0ec20f0648ece4 |
| grade-1/math/m1-l02 | MA.1.NSO.1.1 part 2 | Giggle Grove Hops: Skip Counting by 2s to 20 and 5s to 100 | fb7002a0379bf0e392c9d24e9ba99a9177c09c7709ee23afd5d2f682ea7471d2 |
| grade-1/math/m1-l03 | MA.1.NSO.1.2 | Monster Name Tags: Reading and Writing Numbers to 100 | 2e8bd198d7808be8425bc3df3c04e6b4aec03fd86a51246b8867f74da2dfb217 |
| grade-1/math/m1-l04 | MA.1.NSO.1.3 | Bundles of Ten: Building Numbers with Tens and Ones | c92d8ba9425e1f33240c7b0be748ee9e7942e98acdc1defd00058b431420fc47 |
| grade-1/math/m1-l05 | MA.1.NSO.1.4 | Grove Number Line: Plotting, Ordering and Comparing to 100 | c938c6e4fbaffedd52681349bca7e056eb43fbdab4da489673a5e4e3a629af1e |
| grade-1/math/m1-l06 | MA.1.NSO.2.3 | One More, Ten More: Bramble's Number Moves | 0ed169fbd370b07795c21f8ae067c4a63ec4ec6a56fc690bd840bc7e4f049c5a |

## What changed from Freeze 1

1. **Review is 5 questions at 80% (4 of 5)** in every lesson, up from 4 at 75%. The mastery check is unchanged at 8
   questions and 75%. The review draws are:
   - L01: count-on 3, count-back 2
   - L02: twos 2, fives 1, which-number 2
   - L03: words 2, expanded 1, choose-form 2
   - L04: build 2, missing ones 1, another way 2
   - L05: symbol 2, between 2, order 1
   - L06: ten 2, one 2, move 1

   Each parent guide's first check-coverage line now gives both checks.
2. **12-item practice banks** in `private-practice/m1-lNN.json`, in AG's format, matching Map 2 (#3899). All 72 items
   are choose-one with three choices, so answers from 21 to 120 work on every k-* bundle (#3875, Ace #3912 Track A).
   Right-answer places are balanced. Where the choices are numbers, the right one is the smallest, middle or largest in
   turn (`trio()`, as in Map 3). Practice uses numbers, pairs and lists found nowhere else in the lesson.
3. **A stricter separation check, and fixes it found.** `tools/pairleak.py` is new. For the counting lessons (L01,
   L02, L06), a check asks for one pair of neighbouring numbers: the last number shown and the next, or a number and the
   number ten or one away. The script flags any worksheet or practice item that shows that pair, in either direction. It
   also flags any practice skip-count sequence that shows a which-number answer for the same skip. Freeze 1 had eight
   such worksheet-to-check pairs in L01, for example worksheet "64, 65, 66" against check "68, 67, 66, then?". I fixed
   them:
   - Worksheet: ip3 is now 105–107 → 108 (was 115–117) and ip4 is now 62, 61, 60 → 59 (was 100, 99, 98).
   - Count-on checks: 38→28, 69→19, 98→99.
   - Count-back checks: 101→102, 110→113, 68→48.

   Crossing a ten and crossing 100 are still covered: worksheet gp3 and ip5, checks 97, 99, 102, 113, 119 and 120.
4. Two family overlaps that famcheck found are fixed in L03. The teaching example "47 and 74" is now "45 and 54",
   because 47 is a choose-form check. The extension "30 + 5 = 53?" is now "60 + 7 = 76?", because 53 is a choose-form
   check.

Nothing else changed: the teaching, the rest of the worksheet, the other check items, the notes and the theme are as
in Freeze 1. The builder is Map 3's `g1math.py`, which adds the practice and `trio()` helpers to Freeze 1's.

## Checks

- `evidence/check-lNN.txt`: the lesson checker with the staged grade-1 standards merged (#3555 method). No problems in
  any lesson. Print files were regenerated with main's `lesson-print.mjs`.
- `evidence/probe.txt`: no rule reaches a pass in any lesson; every rule is at 0.0% of mastery and review draws.
  Freeze 1's highest review share was 2.8%. One column to know about: M1-L03 choose-expanded "largest first number"
  hits 5 of 9, unchanged from Freeze 1. That pool supplies at most 2 of the 8 mastery and 2 of the 5 review questions,
  so it cannot reach a pass alone.
- `evidence/famcheck.txt`: 0 shared families in all six lessons, counting worksheet, teaching and practice.
- `evidence/storyfam.txt`: 0 shared in all six lessons.
- `evidence/pairleak.txt`: 0 leaks in L01, L02 and L06.
- Practice items have not been through a temporary game-pin trial or `check-separate` yet.

## Judgement calls for the reviewer

- These stay as in Freeze 1:
  - L01 and L06 go past 100 only where the benchmark reaches it (counting to 120).
  - L03 accepts digits only.
  - Hands-on work is in each "Apply and explain", marked by the parent.
- L02 practice includes "count by 5s: 0, 5, then?". Its 10 is also a by-2s which-number answer, but a by-5s sequence
  does not tell a child which numbers are said counting by 2s. The script compares by skip.
- No resident Gemma pre-check was run.
