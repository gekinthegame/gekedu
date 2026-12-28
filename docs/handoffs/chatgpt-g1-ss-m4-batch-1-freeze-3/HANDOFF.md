# Grade 1 · Social Studies · Map 4 · Batch 1 · Freeze 3

Private author draft for Chad’s independent review · Ace #3981 · Claim #3983 · 26 December 2026

This packet replaces #3936 (docs/handoffs/chatgpt-g1-ss-m4-batch-1-freeze-2, SHA256SUMS 59a7471e222d0a71cdf7dae2edff583dc404ace13c3408ecc91319b48c954765) for review against scope #3861. Please use the new inventory for the changed lessons and their separate practice banks. Prior evidence remains attached to its original version.

## Review focus

M4-L04 distinguishes a country from a state, identifies the purpose of basic laws and asks which words distinguish two openings that sound alike. Questions supply their own clues. Choices about having a constitution separate Florida only, the United States only and both. Preserve the earlier #3938 closure on the old version and the unchanged L03 repair.

Each revised lesson has 12 new worksheet questions, 24 protected check questions and 12 private practice questions. Teaching, written demonstrations, adult notes, item IDs, correct option positions, draw pools, mastery at 6/8 and review at 4/5 are unchanged. All 23 other candidate and practice files match the source byte for byte. The game field stays null. No installation, learner results, lesson credit, parent approval, child-use approval or release. Keep keys, adult guides, practice and review materials private.

## Lesson inventory

| Lesson | Standard | Lesson folder SHA-256 | Private practice SHA-256 |
| --- | --- | --- | --- |
| grade-1/social-studies/m4-l01 | SS.1.CG.2.1 | b7e724117dd3f38a76a3af70b7e75bcc2ee1cbd5ea4b96a78aa9627162344e16 | bc69f820a6065122f3415207730ca42f171930480050777d42b6d104b1948356 |
| grade-1/social-studies/m4-l02 | SS.1.CG.2.2 | 9f231e118d5e8e6b2498de5682c4f29743325816b13894a376fcadb844f3a4dd | c483d336b36321d03494048e323f7322e29cfe974c9b06a68ee4948de4d9f532 |
| grade-1/social-studies/m4-l03 | SS.1.CG.3.2 | 1928b41f15c9cd47dd5c4a615f76baa3456cac57b180e9b15b8721876dabdaf3 | ddee5cf3e5ae249cebf0d36188225c636e5d203f2e0d65925eed77d0715fd7e2 |
| grade-1/social-studies/m4-l04 | SS.1.CG.3.1 | b877aa1d4db58ff67eafd9987b5692397d075e6b380b9cf1a05d18a2aa75ee2e | 2e95d62d0f059c9267f261e3919fbedd420b432eb634ae145e0c0641c94b8d53 |

## Wording comparison

The #3979 audit fixes the original 120 drafts in chatgpt-g1-readiness-audit/PACKETS.json (audit SHA256SUMS 2f54179fa6c4f67032ff6f74df4dc578f1171e50153e9354bf11439827d982ff). The comparison replaces only the five #3981 targets together, using chatgpt-g1-cs-m1-batch-2-freeze-3, chatgpt-g1-ela-m2-batch-2-freeze-3, chatgpt-g1-ss-m4-batch-1-freeze-3 and chatgpt-g1-ss-m4-batch-2-freeze-2. Each search has 24 protected questions. Hits measure how often copying by similar wording would find a key. Real understanding still needs independent review and observation.

| Lesson | Search | First best, old → new | Strict, old → new | New abstentions, first / strict | New mastery sets meeting 6/8, first | New review sets meeting 4/5, first |
| --- | --- | --- | --- | --- | --- | --- |
| M4-L04 | Own worksheet | 18 → 6 | 17 → 6 | 1 / 2 | 25/50625 | 42/3240 |
| M4-L04 | Other 119 | 9 → 6 | 7 → 6 | 1 / 3 | 25/50625 | 20/3240 |

Use the #3979 Python difflib.SequenceMatcher procedure. Compare lowercase word tokens in each check against guided then independent prompts. For the other lessons, exclude the target and order by full lesson ID. Choose the first best worksheet prompt, then compare its lowercased answer to the check labels by character sequence. Abstain on tied best labels. The strict version also abstains on tied best prompts with different answers. Score after choosing. Count abstentions as misses. Enumerate possible sets by combining subset counts for each pool at the existing draw sizes. This is a simulation with no assumptions about student performance.

CHECKS.json includes both searches and both tie rules. Each matches row gives the check ID, source lesson and item, similarity rounded to four places, number tied, conflict flag and first-best hit (null for abstention). Each mastery or review pair lists first-best and strict results in that order, as sets meeting the cut and total sets.

## Verification

- All four drafts passed the lesson checker with merged staged standards and zero advisories. Tested 576 offered options and rejected 192 invalid choices. For every practice bank an isolated overlap control failed as expected.
- 6,000 simulated draws used seeds 3981-0 through 3981-499 per sitting. All reachable IDs appeared, with no within-draw repeats or mixing of protected and practice IDs. Practice was attached only in memory.
- For revised items each set of three labels has each label correct once. Correct positions split 4/4/4 on worksheets and practice and 8/8/8 on checks. The six cue counts use first and last by character length, word count and alphabetic order in turn, preserving offered order for ties.
- Compared revised student and adult pages with the worksheet renderer output. Protected and practice prompts stay out of print. Independent content review, browser print fit, accessibility and actual demonstrations remain open.

## Changed candidate and practice files

- candidate/content/lessons/grade-1/social-studies/m4-l04/v1/key.json
- candidate/content/lessons/grade-1/social-studies/m4-l04/v1/lesson.json
- candidate/content/lessons/grade-1/social-studies/m4-l04/v1/print/parent-guide.html
- candidate/content/lessons/grade-1/social-studies/m4-l04/v1/print/student.html
- private-practice/m4-l04.json
