# Reproducing the audit

**Scope.** Local author evidence, 28 December 2026. Inputs were read without modifying the checkout, prior packets, scores, browser or board. No family data was used. Review sheets and answer keys belong in private review only. This packet stores item references and digests rather than bulk answer keys.

## Version selection

1. Check the two prior inventories in `CHECKS.json` under the author root. The K audit has 19 verified files and the Grade 1 audit has 20. Use their existing `LESSONS.csv` and `PACKETS.json` selections. Resolve K root prefixes with the recorded roots. For Grade 1, use the unique packet whose selected IDs include the lesson and its `candidate/content/lessons/<id>/v1`. Match each folder identity and each Grade 1 advisory count. Preserve Spanish M1-L06 from #4073 with #4075.
2. For Grade 2 use the 187 unique v2 folders on main at `476d97bc32636b31fc9836fdbb13d6c5e9fcaa5e`. Count each lesson once. All 935 v2 files matched the Git objects. The working tree’s standards README differs from the commit. It was excluded from the data comparisons. The Grade 2 local scope drafts are supplemental and outside that commit. Use the five Grade 2 JSON scopes plus the Grade 2 Math Markdown table and the Math graph in `inputs/standards/prereqs.json`. That graph has 20 consumer entries containing 30 prerequisite references. The v1 and v2 standard, skill and prerequisite fields agree, including the two known scope spelling differences.
3. Use the 12 staged K and Grade 1 scopes and their standards files. Run the scope tool’s `checkSource` on the 17 JSON scopes. Compare sorted row fields when loading shared standard keys. The combined reference set including checkout standards had 568 distinct keys and no conflicting definitions. Only 437 distinct keys are represented by these 504 planned lessons. Inputs describe local plans. This audit does not settle the pending Florida Science standards decision.
4. The entry point is `tools/lesson/check.mjs` in the checkout. Run `checkLesson` with the combined standards, then `readingSheet` and `advisoryOf` in memory. Use the `sources/` tables to compare folder identities and SHA-256 values. No structural failures. The Grade 2 game manifest note applies to all 187 v2 lessons. Game behavior, host integration, browser fit, oral delivery and cultural review remain separate.

## What counts as a flag

`flags/` has one row per checker advisory, keyed by lesson, item and field. C denotes an ID reachable in mastery or review. W denotes a worksheet item. A flag means an accepted text or number occurs in an item's own prompt or hint. The rule matches normalized substrings without regard to case and digit-delimited numbers. For choices, the two counts show how many labels matched and how many were offered. Zeroes in those columns for number entry mean there are no offered labels.

The categories below are mutually exclusive. They describe the reason to inspect a match, not the checker's verdict. When several descriptions fit, use the item-specific classification in the CSV. Hints, number entry, case, word-part tasks and targeted cue findings take precedence over general option counts.

| Category | Interpretation |
| --- | --- |
| all_choices, several_choices | All or multiple alternatives occur in the supplied data. The mere presence of one does not single out the key. |
| fragment, hint_fragment | Incidental match within other text or directions, often a single letter. |
| case, word_parts | Case folding or recognition of part of a word is central to the task. Preserve original case in review. |
| given_number, hint_operand | Operand, count, measurement or another given equals the requested value. Inspect the relationship, including zero and equal halves. |
| question_word, related_term | The yes/no frame, object name, cognate or vocabulary overlaps. The same word can have different roles. |
| task_evidence, literal_retrieval | A supplied fact, sequence, passage or glossary gives evidence directly. Check whether finding it is the intended skill. |
| explicit_restatement | A supplied rule, quantity, sign or arrow closely restates the requested result. Check that interpretation is required. |
| hint_cue | A guided hint narrows or supplies the answer. Separate from scored prompts. |
| name_in_stem | The common object name includes its shape name in Grade 1 Math M4-L06. |
| unique_copy | Every Grade 1 ELA M3-L02 scored item has exactly one offered label copied into the prompt, always the key. |

`PROMPT-CONTROLS.csv` counts all scored questions, single-choice questions with exactly one offered label matched, correct matches among those, and matches in the corresponding student print. For the ELA shortcut, select the sole matching label without inspecting the key and submit the option to the actual marker. For the K Math worksheet comparison, accept a unique source whose prompt contains the scored prompt, then copy the earlier response text or number and mark it. The worked-example variant adds the separately confirmed value for `c-which-18`. Simulate with the existing folder identity, `sittingsOf`, `dealSitting` and seeds `4084-0` through `4084-199`. No alteration of thresholds or past scores.

## Reading sheet and print separation

Enumerate the union of reachable mastery and review item IDs, expanding family rows. Compare exact ID headers and prompt lines against each private sheet. Parse student and guide HTML with the project HTML reader. Check decoded body text for literal substrings, then fold case, normalize Unicode NFC and collapse whitespace. Also test with whitespace removed to catch text adjacent across elements. Check accessibility labels, title and alt attributes, raw HTML and quoted IDs separately. Search for reviewer headings, answer-rule text, key file names, correctness attributes and explanation fields. A negative marker scan alone cannot rule out a revealing worked example.

`PRINT-MATCHES.csv` includes audience and all matched sources. The whole worksheet field means equality after normalization. The containment field also allows a prefixed question. For choice answers compare keyed labels regardless of option order. For number answers compare rules. For a full item comparison, include prompt, type, sorted labels, other data and figure. Figure equality includes absence on both sides. One row can have several worksheet counterparts. `OTHER-PAGES.csv` checks every scored prompt against every other student page after case and space normalization. These searches do not try to infer which copy a child actually saw.

## Continuity and adjacent grades

- Join by full ID, subject and grade. Compare scope code, skill and ordered prerequisite keys. Within each grade and subject resolve providers by standard. For every multipart key verify all parts are present in plan order before dependent lessons. All 13 split standards passed this test. `PREREQUISITES.csv` includes planned-only consumers. `ALIGNMENT.csv` propagates missing providers to later lessons. A resolved path refers to available draft sources alone. Shared proficiency codes are listed in `SHARED-STANDARDS.csv`.
- Compare all 4,091 K checks with all 3,730 Grade 1 checks, then those with all 3,927 Grade 2 checks, including other subjects. This gives 29,907,140 candidate pairs. Use twice the longest common subsequence length divided by the sum of token counts. Reject by length or multiset overlap only when the upper bound falls below the threshold. Text uses NFC, normalized whitespace and lowercase. Tokenize Unicode letter, mark and digit runs. The strict screen also keeps each punctuation or symbol token and uses 0.90. The broad screen retains arithmetic and comparison signs, currency, degrees, slash, percent and dashes and uses 0.80. The strict matches are a subset of the broad matches on this snapshot. A literal match means original prompt strings were equal.
- `ADJACENT-CHECKS.csv` gives both token counts, numerators before doubling and denominators. Empty strict columns mean below that cutoff. Blank same-options means at least one side had no options. Compare type, sorted labels, other item data and figure separately from the text. Compare response labels or rules separately. Scores are screening aids, not proof of conceptual identity. A paraphrase can go undetected.
