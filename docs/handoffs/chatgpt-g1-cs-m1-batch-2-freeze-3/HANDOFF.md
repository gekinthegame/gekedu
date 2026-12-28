# Grade 1 · Computer Science · Map 1 · Batch 2 · Freeze 3

Private author draft for Chad’s independent review · Ace #3981 · Claim #3983 · 26 December 2026

This packet replaces #3950 (docs/handoffs/chatgpt-g1-cs-m1-batch-2-freeze-2, SHA256SUMS de7b90c4830b69a410f3ff75ced87ecdca85c3fa770e41f1c10d9cb06304bb66) for review against scope #3945. Please use the new inventory for the changed lessons and their separate practice banks. Prior evidence remains attached to its original version.

## Review focus

M1-L07 asks which job a tool supports, which result it produces and what to check when something goes wrong. M1-L08 switches between pictures, sounds, words, times and numbers in a pretend home. Ask for the child’s own explanation of the need, choice and result. Accept another suitable tool with a sound explanation in the observed task. Keep L05 and L06 as observed missions without practice banks.

Each revised lesson has 12 new worksheet questions, 24 protected check questions and 12 private practice questions. Teaching, written demonstrations, adult notes, item IDs, correct option positions, draw pools, mastery at 6/8 and review at 4/5 are unchanged. All 16 other candidate and practice files match the source byte for byte. The game field stays null. No installation, learner results, lesson credit, parent approval, child-use approval or release. Keep keys, adult guides, practice and review materials private.

## Lesson inventory

| Lesson | Standard | Lesson folder SHA-256 | Private practice SHA-256 |
| --- | --- | --- | --- |
| grade-1/computer-science/m1-l05 | SC.1.HS.2.1 | 049af7ce49cb58334f78e75ccf0c7ab5013455ac0efeeff4b633986c103cebec | Observed only |
| grade-1/computer-science/m1-l06 | SC.1.CO.1.11 | 88253f503832db975828272a2dc5178d8923636184a59310aec39ee07f91751d | Observed only |
| grade-1/computer-science/m1-l07 | SC.1.TI.1.1 | 3f800862bfc00444f2337aa5caef2e1cb90564ca72356f45889971cf30bdca79 | 5cada8b2f4b4b243c16d82a7ddf6e874d8964717b4a298ce7088a07dea4af213 |
| grade-1/computer-science/m1-l08 | SC.1.TI.1.2 | 62fd89b8ea85b00b6ea57f0555701130aa1c59b825c3b756b3b6b791b7d5c140 | 74e975b66f91f715db1b83b40c4e622c77a2d79316ea26e9d05403fecc4926c3 |

## Wording comparison

The #3979 audit fixes the original 120 drafts in chatgpt-g1-readiness-audit/PACKETS.json (audit SHA256SUMS 2f54179fa6c4f67032ff6f74df4dc578f1171e50153e9354bf11439827d982ff). The comparison replaces only the five #3981 targets together, using chatgpt-g1-cs-m1-batch-2-freeze-3, chatgpt-g1-ela-m2-batch-2-freeze-3, chatgpt-g1-ss-m4-batch-1-freeze-3 and chatgpt-g1-ss-m4-batch-2-freeze-2. Each search has 24 protected questions. Hits measure how often copying by similar wording would find a key. Real understanding still needs independent review and observation.

| Lesson | Search | First best, old → new | Strict, old → new | New abstentions, first / strict | New mastery sets meeting 6/8, first | New review sets meeting 4/5, first |
| --- | --- | --- | --- | --- | --- | --- |
| M1-L07 | Own worksheet | 14 → 9 | 12 → 7 | 2 / 4 | 765/50625 | 216/3240 |
| M1-L07 | Other 119 | 16 → 10 | 16 → 9 | 3 / 4 | 1854/50625 | 234/3240 |
| M1-L08 | Own worksheet | 16 → 8 | 16 → 7 | 0 / 2 | 330/50625 | 102/3240 |
| M1-L08 | Other 119 | 17 → 11 | 16 → 8 | 2 / 8 | 3402/50625 | 432/3240 |

Use the #3979 Python difflib.SequenceMatcher procedure. Compare lowercase word tokens in each check against guided then independent prompts. For the other lessons, exclude the target and order by full lesson ID. Choose the first best worksheet prompt, then compare its lowercased answer to the check labels by character sequence. Abstain on tied best labels. The strict version also abstains on tied best prompts with different answers. Score after choosing. Count abstentions as misses. Enumerate possible sets by combining subset counts for each pool at the existing draw sizes. This is a simulation with no assumptions about student performance.

CHECKS.json includes both searches and both tie rules. Each matches row gives the check ID, source lesson and item, similarity rounded to four places, number tied, conflict flag and first-best hit (null for abstention). Each mastery or review pair lists first-best and strict results in that order, as sets meeting the cut and total sets.

## Verification

- All four drafts passed the lesson checker with merged staged standards and zero advisories. Tested 504 offered options and rejected 168 invalid choices. For every practice bank an isolated overlap control failed as expected.
- 5,000 simulated draws used seeds 3981-0 through 3981-499 per sitting. All reachable IDs appeared, with no within-draw repeats or mixing of protected and practice IDs. Practice was attached only in memory.
- For revised items each set of three labels has each label correct once. Correct positions split 4/4/4 on worksheets and practice and 8/8/8 on checks. The six cue counts use first and last by character length, word count and alphabetic order in turn, preserving offered order for ties.
- Compared revised student and adult pages with the worksheet renderer output. Protected and practice prompts stay out of print. Independent content review, browser print fit, accessibility and actual demonstrations remain open.

## Changed candidate and practice files

- candidate/content/lessons/grade-1/computer-science/m1-l07/v1/key.json
- candidate/content/lessons/grade-1/computer-science/m1-l07/v1/lesson.json
- candidate/content/lessons/grade-1/computer-science/m1-l07/v1/print/parent-guide.html
- candidate/content/lessons/grade-1/computer-science/m1-l07/v1/print/student.html
- candidate/content/lessons/grade-1/computer-science/m1-l08/v1/key.json
- candidate/content/lessons/grade-1/computer-science/m1-l08/v1/lesson.json
- candidate/content/lessons/grade-1/computer-science/m1-l08/v1/print/parent-guide.html
- candidate/content/lessons/grade-1/computer-science/m1-l08/v1/print/student.html
- private-practice/m1-l07.json
- private-practice/m1-l08.json
