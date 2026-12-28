# Grade 1 · English Language Arts · Map 2 · Batch 2 · Freeze 3

Private author draft for Chad’s independent review · Ace #3981 · Claim #3983 · 26 December 2026

This packet replaces #3895 (docs/handoffs/chatgpt-g1-ela-m2-batch-2-freeze-2, SHA256SUMS 31ddbf11628148ab3f5be077b3bc0a764a2da2828586cf1b0731e42b480ad368) for review against scope #3865. Please use the new inventory for the changed lessons and their separate practice banks. Prior evidence remains attached to its original version.

## Review focus

M2-L06 gives each story an ending. Compare Kit stopping before touching wet paint, Kit owning up to a spill and a frog jumping out of a painted stripe. Look for an action and consequence that support a useful lesson. The child can also say when a story has no clear moral. Keep the separate explanation of the two taught stories and preserve the poem layout in L08.

Each revised lesson has 12 new worksheet questions, 24 protected check questions and 12 private practice questions. Teaching, written demonstrations, adult notes, item IDs, correct option positions, draw pools, mastery at 6/8 and review at 4/5 are unchanged. All 23 other candidate and practice files match the source byte for byte. The game field stays null. No installation, learner results, lesson credit, parent approval, child-use approval or release. Keep keys, adult guides, practice and review materials private.

## Lesson inventory

| Lesson | Standard | Lesson folder SHA-256 | Private practice SHA-256 |
| --- | --- | --- | --- |
| grade-1/ela/m2-l05 | ELA.1.R.1.1 | 1a9071bc12978b0dc8e0d473e629a9df9ab31a5de3430b6e655ae49e340524e0 | 162aa55011980940de9f2fd4c664f0138296c7cfce82aaeb61a0489d27f94844 |
| grade-1/ela/m2-l06 | ELA.1.R.1.2 | 5eb558329c6e695e81ca011bb8dd56cc1dd42cb534bb4a206d5c4b14450fc4a9 | e619cac3141c9266dd49ef152ed37eecf8367ee4c5e193fddf43c66284671ef7 |
| grade-1/ela/m2-l07 | ELA.1.R.1.3 | e7a72f8b0ef899fa49e19a52aad2a4811165b57b0a571f1cfb7b31b652795c1d | 0b8e5455ebea988f0f29531c183863aa74cca668c5131ffac418db92a045d880 |
| grade-1/ela/m2-l08 | ELA.1.R.1.4 | 15b271243265237d965c1f90b822ea2de650b35ce34f79607cacae584c76c9b1 | 73bac0afaada0fd5d8239ced8707c4921610c41d829e1f08643d8546766507c6 |

## Wording comparison

The #3979 audit fixes the original 120 drafts in chatgpt-g1-readiness-audit/PACKETS.json (audit SHA256SUMS 2f54179fa6c4f67032ff6f74df4dc578f1171e50153e9354bf11439827d982ff). The comparison replaces only the five #3981 targets together, using chatgpt-g1-cs-m1-batch-2-freeze-3, chatgpt-g1-ela-m2-batch-2-freeze-3, chatgpt-g1-ss-m4-batch-1-freeze-3 and chatgpt-g1-ss-m4-batch-2-freeze-2. Each search has 24 protected questions. Hits measure how often copying by similar wording would find a key. Real understanding still needs independent review and observation.

| Lesson | Search | First best, old → new | Strict, old → new | New abstentions, first / strict | New mastery sets meeting 6/8, first | New review sets meeting 4/5, first |
| --- | --- | --- | --- | --- | --- | --- |
| M2-L06 | Own worksheet | 20 → 8 | 20 → 8 | 3 / 3 | 330/50625 | 102/3240 |
| M2-L06 | Other 119 | 11 → 6 | 11 → 5 | 2 / 10 | 0/50625 | 15/3240 |

Use the #3979 Python difflib.SequenceMatcher procedure. Compare lowercase word tokens in each check against guided then independent prompts. For the other lessons, exclude the target and order by full lesson ID. Choose the first best worksheet prompt, then compare its lowercased answer to the check labels by character sequence. Abstain on tied best labels. The strict version also abstains on tied best prompts with different answers. Score after choosing. Count abstentions as misses. Enumerate possible sets by combining subset counts for each pool at the existing draw sizes. This is a simulation with no assumptions about student performance.

CHECKS.json includes both searches and both tie rules. Each matches row gives the check ID, source lesson and item, similarity rounded to four places, number tied, conflict flag and first-best hit (null for abstention). Each mastery or review pair lists first-best and strict results in that order, as sets meeting the cut and total sets.

## Verification

- All four drafts passed the lesson checker with merged staged standards and zero advisories. Tested 576 offered options and rejected 192 invalid choices. For every practice bank an isolated overlap control failed as expected.
- 6,000 simulated draws used seeds 3981-0 through 3981-499 per sitting. All reachable IDs appeared, with no within-draw repeats or mixing of protected and practice IDs. Practice was attached only in memory.
- For revised items each set of three labels has each label correct once. Correct positions split 4/4/4 on worksheets and practice and 8/8/8 on checks. The six cue counts use first and last by character length, word count and alphabetic order in turn, preserving offered order for ties.
- Compared revised student and adult pages with the worksheet renderer output. Protected and practice prompts stay out of print. Independent content review, browser print fit, accessibility and actual demonstrations remain open.

## Changed candidate and practice files

- candidate/content/lessons/grade-1/ela/m2-l06/v1/key.json
- candidate/content/lessons/grade-1/ela/m2-l06/v1/lesson.json
- candidate/content/lessons/grade-1/ela/m2-l06/v1/print/parent-guide.html
- candidate/content/lessons/grade-1/ela/m2-l06/v1/print/student.html
- private-practice/m2-l06.json
