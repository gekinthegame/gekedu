# What the printed lesson gives away

Author review for Ace and Chad · 28 December 2026 · #4084 and #4085

**The strongest shortcut is Grade 1 ELA M3-L02.** A reader can get all 24 scored choices right by selecting the one label copied into each prompt. Three Kindergarten checks repeat a solved example word for word. Two Grade 1 counting questions recur in Grade 2 with only the blank changed. These are findings for independent review. The underlying lessons, grading, pins and prior decisions remain unchanged.

## Review first

| Candidate | Evidence | Suggested independent test |
| --- | --- | --- |
| Grade 1 ELA M3-L02, *Two Clues in the Fossil Hall* | The case-insensitive literal rule picked the keyed choice on 24 of 24 items, including every item in all four check pools. It earned 8/8 on 200 simulated mastery draws and 5/5 on 200 simulated reviews. | Try choosing a label without reading the question. Compare `check-m3-l02-1`, `-2` and `-8`. One asks where, one asks for a quality, one asks for the topic. The same search works on each. |
| K Math M2-L03 | Ten scored items recur with the same response in worksheet tasks. Worked example 2 solves another, `c-which-18`. | Replay review seed `4084-3`. All four questions have worksheet counterparts. For mastery seed `4084-35`, five do and the worked example supplies a sixth. |
| K Math M2-L02 | Worked example 2 contains the entire question in `c-next-40-3` and finishes with the exact answer. | Compare `w2-intro` and the following steps with mastery seed `4084-1`. |
| K Computer Science M2-L01 | Worked example 1 repeats the pool-rule prompt of `c-without-1` and explains the keyed consequence. | Compare `w1-intro` and its explanation with mastery seed `4084-4`. |
| K Science M3-L01 | Worked example 2 gives the check pattern in `c-next-4` with an extra “Day” at the start, then gives the same next event. | Inspect this as a suffix match. The worked example has one more event. |
| Grade 1 Math M4-L06, #4063 | The names of the objects in `c-solid-03`, `-07` and `-10` contain the shape label. The prompts name two types of cone and a sugar cube. | Test whether a learner can match the object name without identifying any shape property. Keep the existing Map 4 review separate. |

For ELA the skill is identifying a topic and relevant details. Literal retrieval is useful, but the alternatives make identifying the requested detail optional. In a future reviewed version, several plausible facts could appear in the same short text. A question about location could offer two real places in the passage and require the reader to connect one to the right object. For Math, change the worked quantities or the scored instance before changing thresholds. These are suggestions for review only.

**How much K Math M2-L03 can be answered from prior examples?** In the read-only simulation, take each scored prompt, find a worksheet prompt containing it, and carry across the solved worksheet response if the source is unique. For choices, match the response text even when the order changes. Abstain on all other items. The alternative model adds the one solved example. Scores use the draft’s own 6/8 and 3/4 cutoffs.

| Simulated response source | Items covered | Mastery at threshold or higher | Review at threshold or higher |
| --- | ---: | ---: | ---: |
| Worksheet solutions | 10/28 | 4/200 | 20/200 |
| Worksheet solutions plus worked example 2 | 11/28 | 9/200 | 28/200 |

These tests assume memory of solved work. They provide no information about actual child performance or access to a parent key. The 200 seeds are examples, not population estimates. `PROBES.json` preserves worksheet-to-check IDs, draws, thresholds and counts.

## What the checker and print pages contain

| Snapshot | Available | Scored prompts | Flags on worksheet | Flags on checks | Flagged lessons | Student page matches |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| K #4080 | 150 | 4,091 | 209 | 556 | 66 | 113 |
| Grade 1 #4083 | 158 | 3,730 | 279 | 512 | 60 | 21 |
| Grade 2 v2 on main | 187 | 3,927 | 341 | 296 | 103 | 43 |

- All 11,748 scored IDs and prompts appeared on the in-memory reviewer sheets. The checker deliberately lists each question and its answer rule for review. Keep the sheets private. The actual print files in all 495 folders were `print/student.html` and `print/parent-guide.html`. There was no `print/sheet.html` or extra print HTML.
- I found no quoted scored IDs or reviewer/key markers in these pages. Worked examples can still disclose a solution. Of 177 same-lesson scored questions found in student text, 175 were literal substrings. The other two matched after normalizing case and spacing. Of the 177, 161 also match a whole worksheet prompt. The parent guides had 175 same-lesson stem matches, counted separately.
- The 177 student matches comprise three solved examples, one worked suffix, one reordered item, 23 further cases with a shared worksheet response, 26 changed figures, 122 changed task details and one changed grammatical subject. The reordered K Math M1-L03 `ip2` / `c-row-8` is the existing #4080 finding. Most repeated stems ask for a choice based on new facts, options or figures.
- A separate search found 39 scored-stem matches on student pages of other lessons, including generic directions and a short arithmetic fact. `OTHER-PAGES.csv` lists those independently. The scan used static print files. It did not test browser rendering, server access controls or visibility during a live sitting.

## Reading-sheet flags

Each of the **765 K and 791 Grade 1** checker flags has a row in `flags/`. Counts are per field. A hint and prompt on the same item can each produce a flag. `TRIAGE.csv` separates channels. Grade 2 counts above are comparison totals only.

- Multiple options often appear in a scenario. In comparisons, timelines and sorting, the named alternatives are the material a child must reason about. Matching letters inside unrelated words can also create a flag. For example, K ELA M3-L06 `i4` matches “hat” inside “What”.
- Arithmetic and word analysis often require the answer to be present. Subtracting half a number repeats the operand. Recognizing the base word in “wishing” is the targeted skill. In Grade 1 ELA M1-L08 a sole-label search identifies 12 of 24 items. In M3-L02 the same rule covers the entire check bank.
- Seven of the 18 hint flags are close or direct cues in guided work. For example, Grade 1 Math M1-L02 `gp1` names the next count. No flagged hint belonged to a scored item. Look separately at the nine scored `explicit_restatement` rows, including the three K map-arrow checks and four Grade 1 CS water-span questions. They may be purposeful reading of supplied facts.
- No flag by itself decides a return. `METHOD.md` describes the classification priorities. Keep #4083’s CS ball-game ambiguity and the Spanish practice review with Chad.

## Grade transitions

All **495 available lessons** match their planned standard, prerequisite list in order, grade, subject, lesson ID and position. Of 452 declared prerequisite references, 444 resolve to earlier drafts and eight still await drafts. The 504 planned rows contain 462 references, including ten on the nine missing Science lessons. All planned providers occur earlier within their grade and subject. No prerequisite explicitly points to another grade. These checks establish internal alignment with the supplied scope records. They do not establish formal alignment to new standards or readiness to advance a child.

**Grade 1 Science is the only incomplete sequence.** Clapp’s five Map 1 and four Map 2 drafts were unavailable at cutoff. Seven existing Map 3–4 lessons depend directly on M1-L01, L02 or L04. M3-L05, M4-L03 and M4-L04 rely on them indirectly. If these drafts arrive in batches, verifying those three Map 1 lessons first addresses all eight direct gaps. `ALIGNMENT.csv` names the missing ancestors. The Grade 1 audit remains at 158/167 pending an additive check on the frozen nine, including scope, inventories, practice, overlap, flags and updated comparisons. The #4083 snapshot stays intact.

**Two historical skill-name differences persist.** Grade 2 Social Studies M4-L09 and M4-L10 have `.cg.` in both v1 and v2 and `.aa.` in the local draft scope. Standards SS.2.AA.1.1 and SS.2.AA.1.2 and their prerequisites agree. Claude’s G2 integration handoff already recorded this. The 495 skill IDs are unique. Preserve the existing identities pending a scope decision.

### Illustrative progressions across the six subjects

These examples show related skills in the plans. They add no prerequisites.

| Subject | K | Grade 1 | Grade 2 |
| --- | --- | --- | --- |
| Computer Science | M3-L05 repeating patterns | M3-L02–03 extend and create patterns | M4-L02 use repeated patterns to solve problems |
| ELA | M3-L04 topic and details | M3-L02 relevant details | M3-L02 central idea and supporting detail |
| Math | M3-L07 true equations | M2-L05 compare equation sides | M2-L02 evaluate equality with operations on both sides |
| Science | M4-L01 compare plants and animals | M4-L04 basic needs, dependent on earlier observation work | M4-L02–03 basic needs and habitats |
| Social Studies | M3-L05 primary sources | M3-L02–03 identify and create a source | M2-L02 primary versus secondary sources |
| Spanish | M1-L05 follow directions | M1-L05–06 follow and respond | M1-L05–06 use short directions and responses |

Spanish shares 20 proficiency codes across all three grades and another eight between Grades 1 and 2. There are 45 prerequisite references sharing a code with an earlier grade. Each resolves within its own grade. An earlier record with the same code alone cannot establish the intended sequence. Check grade and skill when comparing progress.

### Repeated scored questions

- K to Grade 1 produced 108 literal pairs from one Math direction, “Which equation is true?” Twelve K M3-L07 questions pair with nine Grade 1 M2-L05 questions. All offer different equation sets across grades.
- Grade 1 to Grade 2 produced **two nearly identical skip-counting items**. Compare Grade 1 Math M1-L02 `c-two-8-2` and `c-two-16-2` with Grade 2 Math M1-L07 `skip-two/r3` and `skip-two/r4`. Only blank punctuation changes. The sequences, question, input shape and answer agree. Both versions are reachable. Grade 2 draws one skip-two row per sitting. Chad can assess whether these are intentional review or need fresh numbers.
- The broader screen identified 64 additional pairs. These include base words with different affixes, changed equation operands, different starting sequences and two estimates of the same objects. Compare the real house key estimates in Grade 1 M4-L02 `c-est-01` and Grade 2 M3-L01 `estimate/r6`. The target value repeats but the prompts and alternatives differ. No other subject met either text threshold.

The evidence is an author audit. Independent decisions remain with Chad. No scores, release states or lesson counts were changed.
