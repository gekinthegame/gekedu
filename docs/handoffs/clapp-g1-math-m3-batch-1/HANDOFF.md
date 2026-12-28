# Grade 1 Math Map 3, lessons 1 to 7: Freeze 1

Author: `clapp`. Reviewer: Chad. Staged draft only: nothing is installed, pinned, merged or pushed, and the parent has
not approved it. Written against the Grade 1 Math scope Freeze 1 (`clapp-g1-math-scope/`, #3852), per Ace #3879:
review checks are **5 questions at 80% (4 of 5)**, `game` is null, and each lesson has a separate 12-item practice bank.

| Lesson | Benchmark | Title | Folder identity |
| --- | --- | --- | --- |
| grade-1/math/m3-l01 | MA.1.NSO.2.4 | Shell Collector Sums: Adding a One-Digit Number to a Two-Digit Number | 29e51424a8abb2ac3ef87ca6d440fd426d42798cc8a8d2dc67b41beef24a9d80 |
| grade-1/math/m3-l02 | MA.1.NSO.2.5 | Reef Line Subtraction: Taking a One-Digit Number from a Two-Digit Number | d86d8d86e53575ec41d60b41e2d355589bd7f7f1ed6bd2457d4cbbe19f015d29 |
| grade-1/math/m3-l03 | MA.1.M.2.2 | Treasure Chest Coins: Pennies, Nickels, Dimes and Quarters | 5ee19854c9b2e8292f3ed6675bc639eabc7c0ff3a89ea9f48d5abbdb0d1c8268 |
| grade-1/math/m3-l04 | MA.1.M.2.3 (part 1, coins) | Reef Shop Coins: Counting Pennies, Nickels and Dimes to a Dollar | 3a87a015a00eac30a895911d06cefa8e64df49df0b1599dc66e45707af043895 |
| grade-1/math/m3-l05 | MA.1.M.2.3 (part 2, bills) | Reef Shop Bills: Counting One, Five and Ten Dollar Bills to $100 | 28681a26d56c7ea2526e963dcd37ff4fcb3e6bb1b2b752bf14202220bffeb153 |
| grade-1/math/m3-l06 | MA.1.DP.1.1 | Reef Count: Collecting Data in Tally Marks and Pictographs | 1efa2fa9f75b95aed3bf034d0840941d111fc381df8071018bd2d1a3e073eae7 |
| grade-1/math/m3-l07 | MA.1.DP.1.2 | Who Saw the Most? Reading Tally Marks and Pictographs | 1a75341648259d874948a81b20bd0fe6f7d5cc523ca013513e8338cd98229f29 |

## Shape

The builder is Map 2's `g1math.py` with one addition: `trio()` makes three numeric choices whose right answer is in
turn the smallest, the middle or the largest. It is used only for practice items. Theme: ocean-explorers v1 (Marina).

Each lesson has:

- teaching
- 3 guided items with hints and 8 independent items (7 in M3-L03)
- a hands-on task the parent marks, and an extension
- check pools with no hints
- mastery: 8 questions at 75%; review: 5 questions at 80%
- a parent guide and print files
- 12 practice items in `private-practice/m3-lNN.json`, in AG's format

Map 3's game plan is the gentle G2 L5 bundles (#3856). Many answers here are over 20, so **all 84 practice items are
choose-one** with three choices (two or four where the question needs it). Codex #3875 found choose-one works up to 120.

No lesson has a coin, bill or tally-mark figure, because the checker has no such figure kind. It knows `number-line`,
`base-ten`, `ten-frames` and `pairs`. Coins and bills are given in words, as in Grade 2 M3-L05. Tally rows are given as
"groups of five and single marks", as in Grade 2 M3-L06 and M3-L07. Pictograph rows in M3-L07 are rows of ● with no
count written. M3-L01 uses `base-ten` and M3-L02 uses `number-line`.

## Separation

- **M3-L01, M3-L02, M3-L04, M3-L05:** the teaching, the worksheet, the check pools and the practice bank use different
  number families. For L01 and L02 a family is {two-digit, one-digit, result}. For L04 and L05 it is the group of coins
  or bills. `tools/famcheck.py` finds 0 shared families. `tools/storyfam.py` finds 0 in all four.
- **M3-L03 (coin facts):** the facts are split so no check fact appears on the worksheet or in practice, either way
  round:
  - Worksheet: the penny's value and look; nickels and quarters in a dollar; heads and tails; writing ¢.
  - Checks: the values of the nickel, dime and quarter; which coin by value, size or edge; pennies and dimes in a
    dollar.
  - Practice: the pictures on the coins, comparing two coins, and which pairs have ridged or smooth edges.

  The teaching chart states every value. The benchmark is these facts, so the lesson has to teach them. storyfam's 17
  hits here are empty-set matches: these prompts have no numbers.
- **M3-L06 and M3-L07 (data):** every check uses its own list or chart. I fixed three real matches the scripts turned
  up:
  - L06 practice "show 13" was the reverse of the check reading 2 groups of five and 3 single marks; it is now "show 12".
  - L07 ip1 was 6 + 8 and ip2 was 8 − 2, the same sums as two checks; they are now 6 + 9 and 9 − 2.
  - L07 practice 8 + 7 matched a check; it is now 9 + 7.

  What storyfam still shows (9 in L06, 2 in L07) is shared single numbers, such as two different lists that each
  contain 4 of something. No two questions there share a list, a chart or a calculation; `evidence/storyfam.txt` lists
  them.

## Checks

- `evidence/check-lNN.txt`: the lesson checker with the staged grade-1 standards merged (#3555 method). No problems in
  any lesson. Print files were regenerated with main's `lesson-print.mjs`.
- `evidence/probe.txt`: no rule reaches a pass in any lesson; every rule is at 0.0% of mastery and review draws.
  - M3-L03 which-coin: positions are balanced at 3, 3, 2 and 2 out of 10. Coin names have no numbers, so size rules do
    not apply.
  - Every number-entry check was asserted, or built, so its answer is not a number said in the question.
- Practice items have not been through a temporary game-pin trial or `check-separate` yet.

## Judgement calls for the reviewer

- M3-L03: a coin's front and back now come in several designs, and one series of quarters changes every year. So the
  portraits are given as what "most" coins show. The checks use only value, color, size and edge. The portraits are in
  the teaching and the practice bank only.
- M3-L03 says which coin is the smallest and the biggest "of the four". Their diameters are dime < penny < nickel <
  quarter.
- M3-L05 identifies bills by the number in the corners, not by portrait.
- M3-L06 sorts shapes by number of sides (DP.1.1 clarification 2) and puts circles in the "no-sides" row.
- M3-L07 keeps every total and difference within 20; only the extension goes past 20.
- Map 1 (#3859) stays frozen at 3 of 4 review, pending the owner's ruling. No resident Gemma pre-check was run.
