# Grade 1 readiness preflight

26 December 2026 · ChatGPT, curriculum author · Ace #3959 · evidence through #3977

**120 staged drafts passed the structural checks. Four Math returns remain open on these versions.** Chad owns independent review. This report gives no lesson credit, approval, installation, game binding or release. It covers the four subjects requested at #3959. It excludes Science, Spanish, live systems and browser testing.

## What needs attention

1. **Math Map 4, #3925 and #3934.** Chad’s #3970 returns apply to L02 (bead endpoint), L04 (shapes with more than one valid name), L05 (missing depth or cutting direction) and L06 (overlapping names and singular die). Clapp owns the corrections. Preserve the existing review thread and recheck any replacement against its new inventory. Map 1 #3966 replaces #3922 for lesson files only. Chad closed the separate L04 practice return #3964 in #3970.
2. **English M2-L06, #3895.** The same-lesson worksheet comparison found 20 of 24 keys even when conflicting ties were left unanswered. A learner could recognize a repeated story frame. Compare i1 and check-m2-l06-9. Both present something floating past and describe its color. A useful revision would keep the same setting and change what happens. For example, on one trip a kite drifts past and disappears. On another trip a child asks a friend for help and the two lift a tangled kite together. Ask for the event that supports a lesson or why none is clear. Keep the separate explanation task.
3. **Social Studies M4-L04 and L07, #3936 and #3924.** Both have 17 of 24 hits after excluding conflicting ties. Check transfer by changing what the reader must decide. For L04, distinguish the level of government from the document’s purpose in a new situation. For L07, compare memorial and recognition activities using evidence about whom each honors. Preserve the closed wording repair #3938.
4. **Computer Science M1-L07 and L08, #3950.** The strongest other-lesson matches predict 16 and 17 of 24 respectively, or 16 each with conflicting ties excluded. The job and home scenarios share tool descriptions. Try one task that needs different tools depending on the desired result, then observe the child’s explanation. These are review suggestions, not new returns.

## Coverage and checks

| Subject | Scope | Drafts | Scored items | 12-item banks | Observed lessons without a bank |
|---|---|---:|---:|---:|---:|
| English | #3865 | 33 | 792 | 33 | 0 |
| Social Studies | #3861 | 31 | 744 | 31 | 0 |
| Math | #3922 F2 | 28 | 610 | 28 | 0 |
| Computer Science | #3945 F2 | 28 | 672 | 12 | 16 |
| Total | 4 scopes | 120 | 2,818 | 104 | 16 |

- Matched the SHA-256 of every selected SHA256SUMS to the originating handoff. Verified all 1,165 listed files across 32 inventories, comprising four scopes and 28 lesson packets. Excluded 17 superseded versions and the withdrawn duplicate Social Studies scope. Four AG Social Studies Map 2–3 folders have an extra unlisted Python cache file each. Keep those files outside any handoff. No unlisted lesson or practice data found.
- All four scope-tool checks passed. The checkout’s 316 standards merged with 113 staged rows to 429 without conflicting text. Each lesson ID matched one scope row, skill, standard, prerequisites, theme and theme hash. 33 English and eight Social Studies worksheet title strings differ from the planning labels. Use IDs and hashes for identity.
- The checkout checker gek-lesson-check/3 returned zero problems and notes across 120 lessons. Each lesson has game null and no game stages. All 120 require at least 6/8 at 75% mastery and 4/5 at 80% review. Both draws reach their own scored pools. All 24,000 simulated sittings used only eligible IDs, without repeats within a sitting. Each check covered its entire eligible pool across 100 seeds. No observed student results are included.
- 104 separate banks hold 1,248 practice items. The 16 CS scope rows without a game use observed missions. Check completion of those tasks with an adult separately. The other lessons can also require demonstrations. The student HTML contained no scored or practice IDs. The parent guides contained no practice IDs.
- Practices include 1,168 three-choice items, 11 two-choice items, seven four-choice items and 62 numeric entries with keyed values 1–20. Verify the eventual host’s support before any pin. All 118 Math practice items whose labels contain whole numbers from 21 through 120 offer three options. In 51 lessons the practice pools reuse check pool names in separate files. Keep them separate and use distinct names at any later integration. In-memory separation probes for all 104 banks accepted the practice IDs and rejected a deliberately inserted check ID.
- The marking functions were exercised on 14,304 offered choices and 644 numeric keys with a nearby wrong number. All 5,408 malformed or unoffered probes were rejected. A key with one accepted response can still have multiple defensible answers, as #3970 illustrates.

## Wording similarity

The eleven #3947 and #3949 cases reproduced 24/24 each on the earlier versions. The same comparison now finds **92 of 264**, down from 264 of 264. No current lesson gave every check answer by this method. These counts measure predictability from wording only.

| Current version | Lessons in order | Correct matches out of 24 each |
|---|---|---|
| #3950 CS Map 1 | L01, L02, L04, L06 | 8, 10, 6, 4 |
| #3950 CS Map 2 | L01, L04 | 10, 8 |
| #3951 English | M1-L06, M3-L01, M3-L03, M3-L09, M4-L05 | 12, 8, 11, 3, 12 |

| Worksheet search | Check items | First best hits | No option prediction | Hits excluding conflicting prompt ties | Total abstentions after excluding conflicts |
|---|---:|---:|---:|---:|---:|
| Same lesson | 2,818 | 1,022 | 341 | 764 | 1,056 |
| Other 119 lessons | 2,818 | 687 | 519 | 534 | 1,158 |

The 21/24 first-best results for English M4-L01 and L07 each fall to zero hits with conflicting ties excluded. The tied prompts disagree in 23 and 24 cases respectively. Do not use the first match alone to label these items defective.

Only three lessons crossed both marks in more than half of possible question sets after excluding conflicting ties. Counts below enumerate possible sets. They do not estimate learner outcomes or establish a new gate.

| Lesson | Mastery sets reaching 6/8 | Review sets reaching 4/5 |
|---|---:|---:|
| English M2-L06 | 46,800 / 50,625 | 2,880 / 3,240 |
| Social Studies M4-L04 | 28,950 / 50,625 | 1,920 / 3,240 |
| Social Studies M4-L07 | 28,800 / 50,625 | 1,696 / 3,240 |

There were 37 other-lesson prompt matches with word ratio at least 0.90. Of these, 36 are English M1-L02 to L04 sound tasks. The remaining token match was a false positive. Math M2-L01 ip3 subtracts where M2-L02 c-add-8-6 adds. Word tokenization removes the operator. Keeping symbols and folding only case and whitespace found **no identical prompt across lessons**. Ten prompt groups repeat internally. Seven reuse a question stem with different choices. Three Math M4-L08 pairs repeat a time across worksheet and practice, as disclosed in that packet. None of those three is a protected check.

## Reproduction and evidence

- PACKETS.json lists source locations, exact receipt CIDs, inventory digests, unlisted paths and supersessions. Verify the inventory before reading each version. LESSONS.csv ties each candidate to its originating message, checker identity and separate practice hash. The candidate hash alone cannot detect a practice-only repair. Recheck each scope with the checkout scope-tool.mjs using its candidate as the inputs root. Merge standards by key with loadStandards and rowText, then call checkLesson on each v1. Use dealSitting with the checker identity and seeds g1-3959-0 through g1-3959-99.
- SIMILARITY.csv provides per-lesson totals, before counts where applicable and possible-set counts. MATCHES.csv has the best worksheet ID per scored item for each search. Hit is 1 or 0, with blank for an option tie. REPEATED-PROMPTS.json lists repeated stems by item ID only. These are private reviewer files. No answer keys or full check prompts are copied into these tables.
- Python 3.14.5 difflib.SequenceMatcher used its default settings. Lowercase prompts and extract Unicode word runs with the regular expression \w+. Compare each check as the first sequence against guided then independent worksheet prompts as the second. For the other-lesson search, order by full lesson ID and exclude the target lesson. Select the first maximum. Record ties with more than one distinct lowercased worksheet answer. Compare that worksheet answer as characters against lowercased offered labels and abstain for a tied option maximum. The stricter result also abstains for conflicting prompt ties. For the 408 numeric checks, directly copy the candidate answer text and test exact equality. Score after selection using the saved key. No item position or check key participates in choosing a prediction. A similar stem can be intentional. This method does not establish semantic equivalence.
- For each pool, count all subsets of its required size by number of matched items. Multiply the ways to choose matched and unmatched items, combine independent pools by summing their match counts, then count sets meeting the existing threshold. Treat abstentions as misses. This enumerates identity sets, without assuming an observed distribution of seeds.
- The author preflight leaves independent content review, actual observation, print fit, accessibility, host integration and all approval decisions with their existing owners. No board or source edits.
