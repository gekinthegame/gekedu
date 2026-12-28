# Spanish from Kindergarten to Grade 1

Private author preflight for Ace and Chad · 27 December 2026, New York · #4004, #4008, #4011, #4017

**All 48 staged lessons cleared the structural checks. One Kindergarten worksheet question has no supported choice in its cited chant.** Other findings concern repeated cues, adult guidance and assessment validity. Chad owns independent review. The results give no parent-reading credit, child-use approval or release clearance. All edits here are confined to this preflight folder.

## Which versions to use

Use [CURRENT-PACKETS.json](CURRENT-PACKETS.json), [CURRENT-LESSONS.csv](CURRENT-LESSONS.csv) and [CURRENT-MATCHES.csv](CURRENT-MATCHES.csv). They cover AG's five Kindergarten replacements in #4026, the eight Grade 1 packets through #4002, the shared scope in #3971 and the Spanish rows of both planning maps in #4014.

All 207 Kindergarten and 240 Grade 1 files match their manifests. The scope's 11 and the two plans' six listed files also match. The #4026 message has two transcription errors for Kindergarten Map 2. I reported both in #4030. The exact digests calculated from the files are below. The lesson digest also matches the entry in the on-disk manifest.

| File in ag-gk-spanish-m2-batch-1-freeze-2 | Verified SHA-256 |
|---|---|
| SHA256SUMS | `8036fa57355ebb7f881c9e34f349168b831a15b131923e3a69fd5273cb8062b0` |
| candidate/content/lessons/grade-k/spanish/m2-l03/v1/lesson.json | `d5afd96da94a4bfe930a939fcf7d5412ed01497cbdd09a67bf35873736abb5e2` |

The original #4004 snapshot is preserved in [PACKETS.json](PACKETS.json), [LESSONS.csv](LESSONS.csv) and [MATCHES.csv](MATCHES.csv). All original listed files matched. Three unlisted Python cache files were excluded. Sixteen Kindergarten folder identities changed with #4026. The versions represent the same 20 lessons. The Grade 1 files stayed fixed.

## Items for review

1. **K M3-L01, independent question ip6.** The learner is asked for two animals from Pip’s chant. The chant in teaching block t-1 names a cat and a duck. The keyed pair is a duck and a frog. The frog appears in a separate story and the later adult-only prompt. None of the choices gives the chant pair. The explanation describes where the animals live. A narrow fix is to ask “Which two words name animals you might see at a pond?” and keep the pond explanation, or use a choice and explanation supported by the teaching chant. Check this before accepting the revision. Keep the adult prompt hidden.
2. **K M1-L01 and M1-L05.** The entire prompt of gg-06 occurs inside guided item gp3. The prompt of ao-07 occurs inside independent item ip6 after case folding. Both use the same target as the scaffold. Consider a new farewell situation and a new movement sequence. The protected bank and keys remain separate. This is a wording cue in the worksheet.
3. **K cross-lesson repeats.** M2-L05 lk-12 and M4-L03 pr-09 ask the identical pronunciation question. M1-L02 cr-01 and M4-L02 cw-08 match after dropping punctuation. In contrast, K M2-L02 vt-07/08 and Grade 1 M2-L02 items 19/22 use different punctuation as the intended signal. Keep those distinctions accessible when reading aloud. Avoid implying that every exclamation conveys joy.
4. **Grade 1 M1-L06.** Items 4 and 6 reuse the exact commands in i8 and i3. A new situation can distinguish the action from the object. For example, “The book and the box are both shut. You hear ‘Abre la caja.’ What should stay shut?” Offer distinct pictured outcomes after teaching what each object is. Keep the live follow-and-request-a-repeat task.
5. **Grade 1 M4-L01.** Items 5 and 17 reuse comparisons from i6 and i7. For item 6 the final letter alone can be a tempting partial description. Ask “Look at familia and family. What comes after famil in each word?” Use complete pairs for each choice. For a fresh meaning check, give an unfamiliar scene with a bakery and a kitchen and ask which object a Spanish speaker means when asking for pan. Keep the picture or meaning explanation.
6. **Grade 1 family copy.** The five listening guides retain an internal D14/D15 label. In the next revision replace that line and preserve the task-specific instructions. Suggested wording follows.

> Ask a fluent Spanish speaker to say each new prompt slowly twice. Keep the words out of sight. Give no translation or extra clues. If a fluent speaker is unavailable, use this activity for practice and save the listening check for another day.

## Coverage and conditions

[SPIRAL.csv](SPIRAL.csv) maps the 42 retained Novice Low/Mid rows to both grades. I checked exact shared standard text against the host set, unique skill IDs, scoped positions, titles, themes, kinds and prerequisites in teaching order. Kindergarten covers 20 distinct benchmarks. Grade 1 revisits all 20 and introduces eight. The remaining 14 stay outside these drafts. No lesson pins a game or activates a stage.

| Evidence | Kindergarten | Grade 1 |
|---|---:|---:|
| Lessons and maps | 20 across 4 | 28 across 4 |
| Auto / review / hands-on | 12 / 6 / 2 | 16 / 10 / 2 |
| Guided and independent choices | 180 | 336 |
| Separate open responses | 40 | 28 |
| Protected questions | 480 | 672 |
| Private practice | 240 | 336 |
| Required fluent listening tasks | 5 | 5 |
| Cultural accuracy review flags | 15 | 21 |

Examples of progression include naming a pretend speaker then introducing a second speaker, drawing one idea then planning and revising three pictures, and sorting preferences then communicating them so another person can reconstruct the sort. For NM.1.6, K asks for four actions in a row, while Grade 1 asks for two actions and a change of order. Use the order change to assess transfer. The shorter Grade 1 sequence alone does not demonstrate a harder memory task.

In each grade **M1-L03, M1-L05, M2-L01, M3-L01 and M3-L02** match the required, unrecorded audio entries. Both #4014 plans match the lesson IDs, standards, skills, kinds, provisional styles, themes, accuracy flags, audio holds, null pins and 4/5 review. The K planning field `observedTaskPreserved` is false on all 12 auto rows, including the five listening lessons, because the generator derives it from kind. Keep the live observations even if a choice game is added later.

The #4026 guides now state the fluent delivery requirement and pause condition. The K M3-L01 application no longer prints the adult rhyme. Its rhyme pair is taught explicitly earlier. A fresh detail question about what happens in a new spoken line would give stronger listening evidence. The five Grade 1 guides already specify hidden text and fresh prompts. Keep listening pending without fluent delivery. A choice score cannot certify listening, speaking, participation or cultural accuracy. Browser work was outside this check. Chad reported Grade 1 screen and print results in #4025. The K guide width issue in #4024 and #4027 needs its own recheck.

## Reproducible checks

For each lesson I ran the host's 48-rule checker with the staged standards. No structural problems or advisories appeared. I matched question, pool and key inventories, tested all 6,732 offered choices and 2,244 unknown responses, and checked the reachable set for each assessment. Each pool union has 24 protected items per lesson. Every one was reachable in each check. Simulated deals used the host folder identity and seeds `4004-0` through `4004-99` for each sitting. Each of the 9,600 deals drew only protected items, with no repeated item within a deal. Mastery remains 6/8 and review 4/5. K private banks reuse pool names, so keep them separate from lesson pools.

Lowercasing, normalizing whitespace and applying Unicode NFC found no full protected prompt equal to a worksheet or practice prompt. There was one exact protected repeat across lessons. Removing punctuation and comparing word runs yielded four repeated protected pairs, explained above. Substring checks found the two worksheet cues. No Grade 1 check or practice prompt was found verbatim in its own print pages.

### Worksheet matching simulation

| Targets | Source worksheets | First hits | Strict hits | Strict attempts |
|---|---|---:|---:|---:|
| K, 480 | Same lesson | 212 | 192 | 342 |
| K, 480 | Other K | 130 | 92 | 264 |
| K, 480 | Grade 1 | 142 | 37 | 83 |
| K, 480 | All other 47 | 132 | 73 | 192 |
| Grade 1, 672 | Same lesson | 276 | 168 | 347 |
| Grade 1, 672 | Other Grade 1 | 224 | 113 | 283 |
| Grade 1, 672 | K | 213 | 170 | 467 |
| Grade 1, 672 | All other 47 | 225 | 123 | 320 |

For Grade 1 M1-L06 the own-worksheet first/strict counts were **15/10 of 24** and the other 47 lessons gave **7/6**. For M4-L01 the counts were **14/7** and **8/6**. All 672 original Grade 1 own-worksheet records reproduced, including source, ratio, conflicting ties and outcomes. The original K snapshot gave 213/193 own and 134/74 external. Comparisons share targets and must not be added together. These are simulations of wording cues. They measure no learner outcomes.

Use Python difflib.SequenceMatcher with the check prompt first, each worksheet prompt second and lowercase Unicode word runs as tokens. Sort by full lesson ID, then guided followed by independent in printed order. Preserve accents. Take the first highest ratio. Compare its lowercased keyed label to each current option using character sequences, abstaining on an option tie. For strict scoring also abstain when tied best worksheet answers conflict. Compare to the protected key only after choosing. CURRENT-MATCHES records all 1,152 targets against other lessons only. A blank hit means an option tie. A conflicting tie excludes the row from strict scoring. CURRENT-LESSONS includes all four source sets.

## Boundaries

[ELA-NOTES.md](ELA-NOTES.md) contains the separate #4010 wording exercise. No submitted version changed. Ace removed duplicate PE research in #4011. AG submitted #4016 and Chad reported the PE standards result and remaining log validation issues in #4031. This packet makes no PE decision. No production, Chrome, automation, board, score or release changes.
