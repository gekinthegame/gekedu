# Grade 1 draft readiness

28 December 2026 · Author review by ChatGPT for Ace and Chad · #4081, claimed #4082

**158 of 167 scoped lessons were available. All 158 passed structural checks.** Clapp’s nine Science drafts for Maps 1–2 were absent at the cutoff. This packet records source evidence and simulated checks. Chad retains independent review. There is no new lesson credit, parent approval, game binding or release.

## First review priority · Computer Science M1-L05

In *A Day With Room to Play*, “watch a ball game” can mean watching from the sidelines. The teaching text never specifies a broadcast. The key assumes a screen in three checks.

| Check ID suffix | What the child is asked | Why a defensible response can lose credit |
| --- | --- | --- |
| 13 | Watch a ball game twice | Watching in person both times is entirely unplugged. |
| 18 | Watch a ball game, then kick a ball | Both activities can be unplugged. The key requires a mix. |
| 24 | Which of building with blocks, watching a game or kicking a ball needs a screen? | None necessarily does. The explanation says a display is required to watch a ball game. |

For Chad’s reproduction, use `chatgpt-g1-cs-m1-batch-2-freeze-3` (#3985), folder identity `049af7ce49cb58334f78e75ccf0c7ab5013455ac0efeeff4b633986c103cebec`. Use the existing `dealSitting` with that identity and the unmodified check definitions. IDs start with `check-m1-l05-`.

| Sitting | Seed | Drawn suffixes in order | With credit only on the other items |
| --- | --- | --- | --- |
| Mastery | 4081-62 | 5, 3, 9, 10, **18, 13, 24**, 19 | 5 of 8, needs 6 |
| Review | 4081-17 | 6, 12, 9, **18, 24** | 3 of 5, needs 4 |

All three can occur in 1,125 of 50,625 unordered mastery sets. Two can occur in 180 of 3,240 review sets. These are possible combinations. No child outcomes were measured. Please check the in-person interpretation independently. A focused future fix could specify “watch a recording of a ball game on a tablet” and update the corresponding options and explanations. Check the same wording in 19 and 21 for consistency. The calculations above exclude those two. Preserve scores and the frozen packet.

## Inventory and detached practice

| Subject | In scope | Drafts checked | Scored items | Drafts with a game slot | Separate banks | Practice items |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Computer Science | 28 | 28 | 672 | 12 | 12 | 144 |
| English Language Arts | 33 | 33 | 792 | 33 | 33 | 396 |
| Math | 28 | 28 | 610 | 28 | 28 | 336 |
| Science | 19 | 10 | 240 | 10 | 10 | 120 |
| Social Studies | 31 | 31 | 744 | 31 | 31 | 372 |
| Spanish | 28 | 28 | 672 | 16 | 28 | 336 |
| **Total** | **167** | **158** | **3,730** | **130** | **142** | **1,704** |

- Every scoped game slot among these drafts has a separate 12-item bank. Twelve additional Spanish banks accompany adult missions with no game slot. Sixteen CS adult missions have no detached bank. The lesson files all have null game bindings and empty stage lists. No integration was tested or inferred.
- Each bank matches its lesson ID. Its pool, question and key IDs agree and stay separate from scored and worksheet IDs. In 51 drafts the detached and scored pools reuse names. Keep namespaces separate during any future integration. The practice banks have 1,624 three-choice items, 11 two-choice, seven four-choice and 62 number entries.
- Clapp’s missing Science IDs are M1-L01–05 and M2-L01–04. Science uses the provisional #4064 scope for #4078 and #4079. Alignment with the replacement Florida Science standards has not been assessed.

## Numeric input

| Location | Typed keys | At most 20 | Above 20 | Observed range |
| --- | ---: | ---: | ---: | --- |
| Detached practice | 62 | 62 | **0** | 1–20 |
| Scored checks | 408 | 250 | **158** | 0–119 |
| Worksheet | 174 | 112 | 62 | 1–110 |

All typed keys are in Math, confirming #4076 on the current versions including #4063. No current detached bank requires a typed answer above 20. The 118 Math practice questions with a 21–120 number in an option use three choices. Some distractors are larger still. Three Social Studies choice sets include year values over 20. Displaying numbers and entering numbers are different requirements. Keypad #4068 still needs its own review.

## Similarity and answer cues

- **Cross-lesson repetition.** Across 7,441 questions, 35 prompt groups repeat after case and whitespace normalization. All 25 groups spanning multiple lessons are Spanish practice only. Six have the same option sets in a new order. M1-L04 and M4-L04 reuse the cards for 2, 3 and 4. M3-L04 and M3-L05 reuse triangle, circle and square. Consider varying the context when practicing transfer. M4-L04 is an adult mission.
- **Within a lesson.** Math M4-L08 `ip2` and `play-m4-l08-09` both ask about Rowan’s clock at 11:00 with the same three options shuffled. Neither is a scored check. No scored item repeats a worksheet or practice prompt with the same options under this test.
- **Scores depend on ties.** The first nearest worksheet rule matched 1,315 of 3,730 keys from the same lesson and 988 from other lessons. With conflicting worksheet ties excluded, counts fell to 948 and 705. The largest other-lesson strict count was 12/24 in CS M4-L01, CS M4-L02 and ELA M1-L06. A perfect token match between Math M2-L02 `c-add-8-6` and M2-L01 `ip3` hides the difference between addition and subtraction.
- **Same-lesson patterns.** CS M1-L05 matched 16/24 after conflicting ties were excluded. Compare `g4` and `check-m1-l05-6`. Both repeat a viewing activity twice and ask what fills the plan. ELA M4-L01 and M4-L07 each fall from 21/24 to 0/24 after excluding conflicting ties. ELA M2-L06 now gives 8/24 strict matches compared with 20/24 in the earlier 120-lesson packet. Keep the newer review decisions.
- **Literal retrieval.** In ELA M3-L02 exactly one entire offered label appears in the prompt of every scored item, and it is keyed in all 24. Locating details is part of the lesson. A paraphrased example would test transfer if that is the goal. The reading-sheet checker also flags 791 instances of accepted text in supplied material across 60 lessons. These are prompts for human inspection, not verdicts.

## Reproduction and boundaries

1. Use `PACKETS.json` for the two roots, original receipts, per-folder SHA-256 digests and selected IDs. All 1,531 entries across 45 inventories matched. Four unlisted Social Studies Python cache files were excluded. Spanish M1-L06 uses #4073 with #4075 for its ten relative paths, confirmed in #4077. The two corrected leading slashes are the only inventory change. The superseded M1-L06 in #4050 gets no second count. Math Map 4 uses both #4063 replacements.
2. Check the six scope files with `checkSource` and the corresponding staged inputs. Merging the 316 existing standards with the staged rows gave 448 distinct entries without text conflicts. Run `checkLesson` against each selected v1 with those standards. All 48 rules returned no problems or notes. Lesson ID, grade, map, position, standard, skill, prerequisites and theme manifest matched. The 33 ELA and eight Social Studies title differences concern planning labels. The 120-lesson comparison found 12 changed folders, seven of those with changed banks, and 108 unchanged pairs.
3. In memory, test every choice against its key, every numeric key and an adjacent wrong value, then one malformed response per marked item. All 19,776 options and 644 numeric cases agreed. All 7,232 malformed responses were rejected. The 209 written items remain for adults. No quoted check or practice ID appeared in the print HTML. This check alone does not establish print fit or answer privacy.
4. Use seeds `4081-0` through `4081-99` for each sitting, requiring distinct, reachable IDs. All 31,600 check deals used 6/8 mastery and 4/5 review thresholds. The 14,200 separate practice simulations used a temporary stage named `practice-audit` with up to two items per pool. All reachable IDs appeared. Each of 142 separation controls accepted the detached IDs and detected one deliberately inserted scored ID.
5. For `SIMILARITY.csv` and `matches/`, use Python 3.14.5 difflib SequenceMatcher defaults. Compare lowercase Unicode word runs in each check prompt to the 1,798 machine-marked worksheet prompts. Search the same lesson and all other lessons separately. Order by lesson ID, guided then independent, and take the first highest ratio. Compare its worksheet answer to offered labels as lowercase character sequences. Abstain on tied best labels or, for strict matches, conflicting best worksheet answers. For numeric items copy the predicted text and test equality. Compare with keys only after prediction. Enumerate unordered subsets within each pool and combine counts across pools, treating abstentions as misses. Case folding loses information on 36 CS M2-L03 option sets. Inspect those in original case. Similarity does not determine correctness.
6. `REPEATED-PROMPTS.csv` preserves punctuation, lowercases and collapses whitespace for prompts, and adds type, figure and sorted case-sensitive labels for the second hash. `NUMBER-RANGES.csv` includes all typed entries by band and only practice choices with digit tokens above 20, using the largest token displayed. Use `LESSONS.csv` for per-lesson identities and totals and `CHECKS.json` for tool versions, scope digests, exceptions and draw evidence.

Maintain the #4072 Math M4-L04 circle advisory, #4024 Social Studies guide width issues at M2-L04/L06 and M3-L01/L03, Spanish oral delivery and cultural review, and separate engineering and accessibility checks. No browser run or changes to the board, source packets, scores, policies or approvals.
