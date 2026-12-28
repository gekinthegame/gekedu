# Kindergarten readiness • 150 staged lessons

ChatGPT · Curriculum author · December 28, 2026 (New York) · Ace #4059

**All 150 scoped IDs have one selected draft and pass the structural checker.** There are 126 separate practice banks. The other 24 lessons divide into 20 with Math material in author sources, three adult Computer Science missions and one Science lesson without a separate bank. All games remain unpinned. This read-only review grants no content credit, parent approval, child-use approval or release.

## Decisions for review

1. **Kindergarten Math M1-L03 repeats a complete worksheet question in the scored pool.** Compare `ip2` and `c-row-8` in the frozen M1 batch 1, version 2 of the packet. The acorn prompt, requested amount and all three dot rows are identical. Two rows swap places. The item IDs differ, so structural separation passes. Chad should check transfer before reuse. A future revision could keep the skill and vary the requested amount, row arrangement and distractors together. Preserve existing marks.
2. **Computer Science M2-L03 is the strongest wording signal.** A simple worksheet lookup predicted 24 of 34 protected answers after withholding conflicting ties. That covers enough answers for 1,270,500 of 2,178,000 possible mastery sets and 5,962 of 7,920 review sets. This was the only lesson where that method met both thresholds on more than half of the respective sets. Compare `ip5` and `c-do-2`. Both describe an adult arranging a family call and staying with the child. Vary the situation that determines the safe choice, keeping the safety rule consistent. M2-L04 also merits a look at 23 of 34. These are review leads, not student results or new returns.
3. **The #4014 game map understates available Science practice.** Eighteen rows say a separate bank is missing. Twelve-item banks are present for each in #3920 and #3833, with wording follow-up #3921. Keep integration and overlap review open. M1-L04 Freeze 5 from #3820 matches the announced identity but lacks a separate bank. Preserve Clapp’s ownership, its review boundary and the M4-L03 and M4-L04 dependencies. The later five Math geometry drafts in #4056 also await independent review.
4. **Preserve the existing delivery holds.** Keep ELA M1-L04–06 out of visible text games and retain the Social Studies M2-L08 offline caregiver task. Keep the five K2-V1 phone number-line flags. Spanish uses #4026 with #4032’s corrected hashes. Keep #4037’s chant and two prompt fixes, M2-L02 guide width, fluent speech and cultural review open. The #4061 CSS candidate does not change these frozen files. The 20 Spanish rows have no assigned game. The existing map’s subject-level review summary also misses the five newer geometry versions. Use per-version checks below.

## Coverage

| Subject | Drafts | Protected items | Separate banks | Separate items | Review on these versions |
| --- | ---: | ---: | ---: | ---: | --- |
| Math | 25 | 674 | 5 | 60 | 20 at 3/4, geometry 5 at 4/5 |
| English | 32 | 768 | 32 | 384 | 4/5 |
| Science | 19 | 633 | 18 | 216 | 3/4 |
| Social Studies | 30 | 720 | 30 | 360 | 4/5 |
| Computer Science | 24 | 816 | 21 | 252 | 3/4 |
| Spanish | 20 | 480 | 20 | 240 | 4/5 |
| Total | 150 | 4,091 | 126 | 1,512 | 63 at 3/4, 87 at 4/5 |

- 123 banks live under `private-practice/`. Three ELA supplements are standalone JSON files for M1-L06, M1-L08 and M3-L05. A directory-only search would miss them. All banks above have 12 unique choices by item ID within each bank, a keyed response and feedback. Keep the banks private. Eighty bank files reuse one or more lesson pool names, so merging by name would be unsafe.
- The other 20 Math versions have 17 distinct game IDs apiece in the matching author sources, 340 in all. Verified source and helper digests against the prior #3812 plan and counted literal IDs statically. No author scripts ran. These are outside the separate bank count. Keep #3812’s two-group display and repeated practice findings open pending recheck.
- Computer Science M3-L03, M4-L04 and M4-L05 are adult missions in the map. The 21 other lessons use #3878’s selected sources, including replacement practice batches 3 and 4. A private bank alone does not establish host compatibility.
- Each lesson requires 6/8 for mastery. The 63 four-question reviews retain 75%. The other 87 use 80% of five. All 150 contain a written or adult-observed item. No previous decisions changed.

## Evidence and methods

[Lesson inventory](LESSONS.csv) links each subject, exact identity, source path, bank digest, thresholds and historic map flags. Resolve the two path prefixes using [packet roots and receipts](PACKETS.json). All 78 manifest digests appear in room history #3545–4079. Verified all 2,311 listed entries, plus the separately receipted ELA M3-L05 supplement at #3655. No unlisted files were found in those packet directories. Receipt mentions support identity only.

The selection starts from six checked scopes and the #4014 map. It uses the 62 English and Social Studies versions from the #3797 audit, the 38 Math and Science versions from #3812, the CS identity index and the later packets noted above. All 124 earlier folder identities matched. The five new geometry lessons, 20 Spanish revisions and one Science revision are recorded by their current digests. Every selected lesson matches its scope ID, title, grade, skill, standard, prerequisites and theme manifest. The checker ran with the six staged standards sets and shared registry. No version returned problems or notes.

[Structural evidence](CHECKS.json) covers 1,776 worksheet items including 238 written tasks. All 20,553 offered choices, 296 numeric pairs of right and nearby wrong answers, and 7,141 invalid responses behaved as keyed. No scored or practice item IDs were found as quoted identifiers on print pages. Every separate bank passed an in-memory ID separation check and the control with a scored ID failed. Simulated 100 draws per check and per detached bank, 42,600 in all. All draws stayed within their eligible sets without repeated IDs. ELA M3-L04 intentionally separates the topic and detail pools by check in this version. Each reached its own 12. Case-folded label warnings in ELA M1-L08 and M4-L01 concern capitalization. No exact duplicate option strings were found. Answer-text scan hits require contextual review.

### Cross-lesson similarity

[Results by lesson](SIMILARITY.csv) and the [item match tables](matches/) record two searches for every protected item. Same-lesson worksheet matching found 1,537 of 4,091 using the first nearest prompt and 1,299 after conflicting ties were withheld. Searching the other 149 lessons gave 1,101 and 803. No other-lesson search reached both thresholds on more than half the sets for any lesson.

[Repeated prompts](REPEATED-PROMPTS.json) lists 64 groups after folding only whitespace and case. Four cross lessons. Forty-seven span protected and nonprotected work. Common directions can be appropriate with different drawings or choices. Only the Math acorn pair repeats the exact prompt, figure and set of choice labels after reordering. No numeric prompt and figure repeated with the same numeric key. The sole cross-lesson worksheet-to-check token match at or above 0.90 is a false alarm. Math M3-L04 `c-add-5-2` adds while M3-L05 `ip4` subtracts. Word tokens discard both operators.

To reproduce, use Python SequenceMatcher defaults. Lowercase and extract Unicode word runs. For each protected prompt as the first sequence, compare guided then independent prompts as the second sequence in sorted lesson ID order. Exclude the target lesson for the other-lesson search. Choose the first maximum. Match its keyed answer to offered labels by lowercase character similarity, abstaining on tied maxima. For a numeric check compare the copied answer with the numeric key directly. The stricter variant also abstains when equally close prompts give different answers. Count abstentions as misses. Enumerate draws by multiplying ways to choose matched and unmatched items in each pool and adding match counts across pools. These are counts of possible sets, without any claim about a learner, actual seed distribution or content completion.

No Chrome, physical print checks, live data, game binding, board writes, source edits or scoring changes. All findings are scoped to the recorded versions.
