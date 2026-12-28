# Kindergarten Math and Science game readiness

**Offline author audit for Ace and Chad · #3811 · December 24, 2026, New York**

The 20 Math lessons have separate draft game material. All 340 draft items fit the mapped manifests in memory. The 18 Science lessons have **no separate game bank** in the reviewed packets. The game map alone cannot make those lessons playable. None of the 38 lessons has an approved pairing from this audit.

| Material | Math | Science |
| --- | ---: | ---: |
| Passed source versions checked | 20 | 18 |
| Worksheet items kept off game stages | 260 | 234 |
| Protected check items | 554 | 605 |
| Distinct IDs for game practice | 340 | 0 |
| Practice stages exercised in memory | 40 | 0 |
| Approved or applied pins in this packet | 0 | 0 |

## What needs attention

**Science needs original practice material.** All 18 selected author sources yield only worksheet and scored items. The staged folders contain no extra items, stage draws or bonus pools. The 605 check items are protected even though their type is choose-one. For each exact lesson, obtain separate practice items, a private key, role assignments and a fresh independent review. Keep investigations, observations, drawings and adult judgments outside game scoring. The [plan](PLAN.json) leaves Science practice and pin fields empty.

**Two Math lessons have a display conflict.** The #3793 map assigns M1-L05 and M4-L06 to Garden Seed Counter. In the frozen bundle, `content/games/k-garden-seed-counter/1/layout.js` lines 76–78 count all filled dots in a prompt. `scene.js` lines 93–97 draw that combined count as one quantity. This loses the separation between labeled groups. The risk covers 13 pond comparisons and 17 category questions, including one pond prompt with an empty group.

- M1-L05 `k-tut` shows groups of four and two. A single six-dot display does not preserve the comparison.
- M4-L06 `k-tut` shows two bones and one egg. The combined display represents three objects while the question asks about one category.
- Keep both pairings pending a check that each label stays with its group or that the extra combined illustration is suppressed. Check zero, equal groups, groups over five and the two-category boss prompts. This is a source finding. No browser run or bundle edit was made.

**Three repeated questions merit a practice edit.** M2-L02 `jumps-2` always asks `k-b4` and then repeats the same tens task as `k-boss-4` with reordered labels. M1-L01 `k-tut` can recur as bonus `k-x2`. M1-L02 `k-tut` can recur as bonus `k-x1`. Use fresh practice examples before submitting those stages. These are practice-only overlaps. The passed checks and their scores stay unchanged.

**A review setting needs clarification.** All 38 files retain 75% for both mastery and review, which gives six of eight and three of four. The board's general review default is 80% rounded up, which would require four of these four. The reviewed sources use the lower setting. Ace should confirm the applicable decision before any new freeze. This packet makes no policy change, return or retroactive score adjustment.

**Presentation and prerequisites remain separate.** Keep #3607, #3644 and #3645 K2-V1 open for phone number lines in M2-L04 and M3-L01, L03, L04 and L05. Verify both ends by touch and keyboard and a visible cue for scrolling. Check spoken and displayed marks without announcing a total for all 61 dot prompts and 12 square prompts, including contiguous blocks in M4-L03. Preserve real object handling and oral counting. Math M4-L06 references the deferred M2-L05 geometry standard. Science M4-L03 references M1-L04, and M4-L04 depends on M4-L03. These dependencies concern sequencing. Existing content passes stand.

## Frozen evidence

All 38 folder identities matched their author posts. I checked 27 checksum lists covering 1,240 file entries across the author packets, print evidence, scopes and the AG game packet. The [source ledger](SOURCES.json) records the hashes, room CIDs and verdict references. [PLAN.json](PLAN.json) identifies the source and reviewed version for every lesson.

- Math includes M2-L01 from the original packet, M3-L01/L06 and M4-L06 from their third freezes, and the other 16 lessons from their second freezes. Geometry remains excluded under #3612.
- Science uses the 16 print passes in #3708 plus the replacements in #3712 for M2-L05 and M3-L04. Preserve the earlier placement of both safety cautions. The restored M3-L04 content verdict is #3705. Science M1-L04 remains outside this packet.
- The 38 recorded print checks matched the selected folders. All 494 worksheet prompts were reported present, with Letter output and no reported sideways scroll at 320, 390 or 980 CSS pixels. This is a readback of prior evidence. Existing visual verdicts and open phone issues stand.

| Bundle in #3793 | Math | Science | Hash in map |
| --- | ---: | ---: | --- |
| k-garden-seed-counter | 7 | 5 | Matches |
| k-story-train-station | 0 | 3 | Matches |
| k-skyline-star-sorter | 4 | 5 | Matches |
| k-train-car-builder | 5 | 0 | Pending |
| k-reef-treasure-dive | 0 | 5 | Pending |
| k-rocket-star-hop | 4 | 0 | Pending |

All rows matched exactly once by lesson ID. All six observed directories passed the bundle checker. The three Codex hashes absent from #3793 remain absent in the plan's map fields. Observed digests are for reproduction only. Require the current map and independent clearance on the exact bytes before using a pin. The earlier ELA oral hold remains separate.

## Structural tests and reproducibility

1. From the checkout root, verify the [checksum ledger](SOURCES.json), index the staged Math and Science standards alongside the existing standards, and reject conflicting definitions. The read-only lesson checker reported no problems or notes for all 38 original folders. Every original game is null with no stages.
2. I evaluated only the checksum-matched lesson data definitions in memory, omitting imports, file-writing methods and main blocks. I compared each projection with its passed JSON, including teaching, pools, worksheet, checks, questions and private keys. In Math the omitted material consists of 17 game items per lesson. The stage data digest covers compact UTF-8 JSON in the order `lessonId, questions, entries, pools, stages`, preserving authored order. No private answers or question banks are included here.
3. For each Math scenario I appended just those questions, paired private key entries and the four-item bonus pool to copies, retaining the two authored stage names and draws. Each first stage draws seven items and the second eight, including two bonus items without replacement. Both stages end with two boss items. The in-memory game object used exact observed manifest bytes, ID, version and ordered roles and types. With two-space JSON and a final newline I recomputed the folder identity and applied all 48 rules of `gek-lesson-check/3` including the bundle match. All 20 combinations passed structurally.
4. The 179 choose-one and 161 number-entry practice items had zero figures, number pictures, unsupported data or types, or excessive prompts or reveals. The longest prompt was 80 of 300 characters, longest reveal 29 of 200 and longest choice label 33. All numeric entries had an accepted tile within 0–20. Larger numerals occur as choice labels. Enumerating all offered choices and valid numeric inputs gave 16,596 synthetic practice marks consistent with the authored keys. This does not independently validate the intended answers.
5. Across the 38 lessons, all scored items stayed separate. The Math check pools include 58 figures and ten five-option questions. They are excluded from gameplay. For a negative control I tested each lesson's original check pools against `check-separate` as hypothetical stage draws. The guard rejected all 1,159 IDs in both mastery and review. No protected material was sent to a game.
6. Seeds `audit-3811-0` through `audit-3811-127` exercised both original checks for every lesson and the two scenario stages for Math. All 14,848 simulated sittings replayed identically. Every eligible ID was reached with zero crossover. A separate comparison normalized case and spacing and sorted option labels. No Math practice question repeated a worksheet or check item by that test. See [CHECKS.json](CHECKS.json) for the three internal repetitions and the detailed counts. Simulations measure software behavior only.

For any future authorized pairing, use a separate candidate, verify all hashes again, retain the worksheet and protected checks, and request independent review of the lesson with its exact bundle. No browser slot, board update, production change, installation, parent approval, child access, release or additional lesson credit resulted from this work.
