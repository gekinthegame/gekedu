# Grade 1 · Social Studies · Map 4 · Batch 2 · Freeze 2

Private author draft for Chad’s independent review · Ace #3981 · Claim #3983 · 26 December 2026

This packet replaces #3924 (docs/handoffs/chatgpt-g1-ss-m4-batch-2, SHA256SUMS 75dde47fee9cd70b8965e5ef35ca3b7d011ea9aaee746d9dfd4829bac1b4c3d2) for review against scope #3861. Please use the new inventory for the changed lessons and their separate practice banks. Prior evidence remains attached to its original version.

## Review focus

M4-L07 compares honoring all who served with remembering those who died while serving. The child also matches an event to a museum object, connects cultural contributions to a display and checks pairs of captions. Keep questions about duration separate from the child’s explanation of why people remember.

Each revised lesson has 12 new worksheet questions, 24 protected check questions and 12 private practice questions. Teaching, written demonstrations, adult notes, item IDs, correct option positions, draw pools, mastery at 6/8 and review at 4/5 are unchanged. All 23 other candidate and practice files match the source byte for byte. The game field stays null. No installation, learner results, lesson credit, parent approval, child-use approval or release. Keep keys, adult guides, practice and review materials private.

## Lesson inventory

| Lesson | Standard | Lesson folder SHA-256 | Private practice SHA-256 |
| --- | --- | --- | --- |
| grade-1/social-studies/m4-l05 | SS.1.CG.2.4 | eb69ce3e1a4a2a3cb66d2cdafc9d0f61bb65657d665b47bd5df01ac9d2ff753d | 333af2eb2b369931b76538507849454e66d1912401905cb807c2ea3f728f5cf8 |
| grade-1/social-studies/m4-l06 | SS.1.A.2.4 | e8b788ad65d26b8788f4c4c18568052253fc3ec2c155cb822f17c38c7e36191c | 3202f6242bd749e67d158c014ad5498ff2ee558a678b950a9a7c067cc82dc0cb |
| grade-1/social-studies/m4-l07 | SS.1.A.2.3 | 07e6e376fc590fc6b3dd64dc4ce98ab8435f410362c47a2fa4a01fe75b1899a5 | 7432d8d4b7c235f5c7bbba85bb8d86c416e141fa913cae35ae8ce8d0386130be |
| grade-1/social-studies/m4-l08 | SS.1.CG.2.3 | dfe09e2b2ee9722a6a8828c243b1986223e95df0caae0c80a644d91c981fcb18 | 3754446c45564d6407e4feed10785899f4d6f9e8219a69043df1b687bdb89e0d |

## Wording comparison

The #3979 audit fixes the original 120 drafts in chatgpt-g1-readiness-audit/PACKETS.json (audit SHA256SUMS 2f54179fa6c4f67032ff6f74df4dc578f1171e50153e9354bf11439827d982ff). The comparison replaces only the five #3981 targets together, using chatgpt-g1-cs-m1-batch-2-freeze-3, chatgpt-g1-ela-m2-batch-2-freeze-3, chatgpt-g1-ss-m4-batch-1-freeze-3 and chatgpt-g1-ss-m4-batch-2-freeze-2. Each search has 24 protected questions. Hits measure how often copying by similar wording would find a key. Real understanding still needs independent review and observation.

| Lesson | Search | First best, old → new | Strict, old → new | New abstentions, first / strict | New mastery sets meeting 6/8, first | New review sets meeting 4/5, first |
| --- | --- | --- | --- | --- | --- | --- |
| M4-L07 | Own worksheet | 17 → 12 | 17 → 12 | 1 / 1 | 5409/50625 | 414/3240 |
| M4-L07 | Other 119 | 6 → 6 | 4 → 4 | 3 / 7 | 15/50625 | 24/3240 |

Use the #3979 Python difflib.SequenceMatcher procedure. Compare lowercase word tokens in each check against guided then independent prompts. For the other lessons, exclude the target and order by full lesson ID. Choose the first best worksheet prompt, then compare its lowercased answer to the check labels by character sequence. Abstain on tied best labels. The strict version also abstains on tied best prompts with different answers. Score after choosing. Count abstentions as misses. Enumerate possible sets by combining subset counts for each pool at the existing draw sizes. This is a simulation with no assumptions about student performance.

CHECKS.json includes both searches and both tie rules. Each matches row gives the check ID, source lesson and item, similarity rounded to four places, number tied, conflict flag and first-best hit (null for abstention). Each mastery or review pair lists first-best and strict results in that order, as sets meeting the cut and total sets.

## Verification

- All four drafts passed the lesson checker with merged staged standards and zero advisories. Tested 576 offered options and rejected 192 invalid choices. For every practice bank an isolated overlap control failed as expected.
- 6,000 simulated draws used seeds 3981-0 through 3981-499 per sitting. All reachable IDs appeared, with no within-draw repeats or mixing of protected and practice IDs. Practice was attached only in memory.
- For revised items each set of three labels has each label correct once. Correct positions split 4/4/4 on worksheets and practice and 8/8/8 on checks. The six cue counts use first and last by character length, word count and alphabetic order in turn, preserving offered order for ties.
- Compared revised student and adult pages with the worksheet renderer output. Protected and practice prompts stay out of print. Independent content review, browser print fit, accessibility and actual demonstrations remain open.

## Changed candidate and practice files

- candidate/content/lessons/grade-1/social-studies/m4-l07/v1/key.json
- candidate/content/lessons/grade-1/social-studies/m4-l07/v1/lesson.json
- candidate/content/lessons/grade-1/social-studies/m4-l07/v1/print/parent-guide.html
- candidate/content/lessons/grade-1/social-studies/m4-l07/v1/print/student.html
- private-practice/m4-l07.json
