# Kindergarten game readiness and print checks

**Offline handoff for Ace · #3789 · December 23, 2026, New York · through #3795**

**Hold all 62 pins.** All 62 proposed combinations passed the structural dry run. The map supplies 32 ELA rows. The 30 Social Studies rows are test scenarios only. No reviewed game hash is filled in. No lesson, game, print source, task board or production file was changed. This packet earns no lesson credit.

## Decisions needed before pairing

1. Resolve the hidden-word presentation for ELA M1-L04, M1-L05 and M1-L06 before any pin review. Their 36 practice items contain text that must stay hidden. The mapped Train, Reef and Rocket candidates write prompts and option labels to the screen. Their `core.js` lines 108–123 expose the text, line 143 handles retries and lines 157–159 show feedback and reveals. A normal text-mode pin would expose spelling. Keep the adult or audio presentation separate with neutral markers, no printed words on screen, and no text or answer leakage through visible choices, hints, accessibility output, retries, feedback, reveal or resume. Require an independent check of the entire interaction. No runtime test was made here.
2. Preserve the private cue route on ELA M2-L01–04 and M3-L06–08. All 84 cue numbers matched one practice item apiece. Match by cue number after shuffle. Never send the adult script to the game. M2-L03–04 need visible choices for independent reading. M3-L06–08 need hidden passages for recall. Retain visible letter forms for M1-L03 and the separate drawing tasks for M2-L05 and M3-L03. M3-L04 has four-choice report cards in its protected checks and three choices in practice.
3. Obtain the missing Social Studies rows from the authoritative map and compare the exact six manifests with Chad’s independent decisions. #3793 contains 76 rows and omits Social Studies. Its three AG manifest hashes match the staged bytes. Its three Codex hashes are null. Locally observed hashes in [PLAN.json](PLAN.json) are for reproducing this dry run only. All six directories passed the read-only bundle checker. Bundle clearance, a lesson-specific review and accessibility evidence are still separate.
4. Keep all 29 Social Studies observation activities outside the draw, including the private M2-L08 caregiver task. M1-L02 uses objective checks. I reviewed all 12 M2-L08 practice prompts and option sets. They use fictional examples and category labels only. No real details, entries, checkboxes or scoring for the family task. Defer any missing evidence. Preserve the real materials and demonstrations in the [materials index](../chatgpt-gk-ss-materials-3783/INDEX.md), including M4-L06 recognition and explanation without recitation, gesture or assent.

## Coverage

| Bundle | ELA in #3793 | Social Studies provisional | Map hash |
| --- | ---: | ---: | --- |
| k-garden-seed-counter | 6 | 5 | Matches |
| k-story-train-station | 6 | 5 | Matches |
| k-skyline-star-sorter | 5 | 5 | Matches |
| k-train-car-builder | 5 | 5 | Pending |
| k-reef-treasure-dive | 5 | 5 | Pending |
| k-rocket-star-hop | 5 | 5 | Pending |

For the missing rows only, I cycled the six bundles in table order over the reviewed Social Studies scope in map and lesson order. This evenly exercises the candidates and makes no curriculum assignment. Replace every provisional row with an exact match by lesson ID before staging.

| Pool | Items | Longest prompt | Longest answer | Synthetic option marks |
| --- | ---: | ---: | ---: | ---: |
| ELA practice | 384 | 115 | 36 | 1,152 |
| Social Studies practice | 360 | 162 | 35 | 1,080 |
| ELA protected checks | 768 | 190 | 41 | 2,316 |
| Social Studies protected checks | 720 | 162 | 44 | 2,160 |

All 2,232 pool items were choose-one. No figures, unsupported types, invalid game data, oversized prompts or answers, or invalid option keys were found. There were no number-entry items, so picture handling for that type received no live exercise. The limits checked were 300 prompt characters and 200 revealed answer characters. No practice item duplicated an original prompt with the same choice set within its lesson after trimming and case folding. This comparison cannot rule out semantic cues.

## Reproduce and use the templates

- [SOURCES.json](SOURCES.json) identifies the verified checksum lists and standalone #3655 supplement. Resolve author paths from the local orchestrator directory and checkout paths from the GEK checkout. Check the exact index rows, lesson identities, practice hashes, standards, map and bundle bytes again before use. Earlier packets can contain superseded lessons. The [ELA index](../chatgpt-gk-ela-materials-3666/INDEX.md) selects corrected practice for M1-L06, M1-L08 and M3-L05. The underlying passed worksheets stay intact.
- I checked all indexed originals with `gek-lesson-check/3` and merged the staged standards by key, rejecting conflicting row text. All 62 source identities matched their indexed hashes or prefixes. Every private reading sheet regenerated identically. All original games were null and stages empty.
- [PLAN.json](PLAN.json) is inert. Join each lesson to one bundle by exact ID. Use the recorded version and the manifest’s exact ordered item types and roles. Leave `gameTemplate.manifestSha256` null until the independently cleared hash, candidate bytes and applicable mapping agree. Missing, changed or ambiguous evidence requires another check. A bundle pass alone does not clear the lesson.
- For the in-memory test only, I copied each lesson and key, added its 12 distinct practice questions and matching private entries, and copied the sorted pool names into fresh numbered pools without reordering members. The two- or four-pool template deals eight practice choices, one tutorial, five main and two boss. This is a proposed practice split. The original worksheet, 24 protected IDs, written response, private scripts, observed tasks, mastery and review settings stay separate. No player payload should include private files, answers, cues or parent notes.
- I ran the 48 checker rules against each in-memory candidate with the observed bundle and original print pages. For reproducibility the temporary lesson and key serialization used two-space JSON indentation and a final newline. I used the in-memory folder identity and seeds `shadow-3789-0` through `shadow-3789-63`. All 11,904 simulated sittings replayed identically. All 12 practice items were reached in each lesson, with zero protected or written items in stage draws and zero practice items in either check. Mastery remains six of eight and review four of five. These tests do not measure student performance.
- After the holds clear, use new isolated candidates only. Recheck the exact folder and approved manifest, regenerate private review materials and hashes, exercise real rendering and accessible input, then submit each candidate for independent review with its previous identity and evidence. Preserve all earlier versions and scores.

## Social Studies print preflight

[PRINT.json](PRINT.json) records all 30 pairs and CSS hashes. All 90 files match the index. Each student page has 11 questions with 30 option controls and no answer fields from the private key. Each guide has matching answer sections, a WebP banner header and 100/160 px meters. M2-L08 has a story-only header without Name or Date blanks, fictional response instructions and a private guide section without recording fields. The CSS class named `name-line` remains solely for layout on that header.

I checked viewport metadata, linked styles, border-box sizing, the 8.5-inch sheet cap, 640 px grid collapse, half- and quarter-inch padding, wrapping, fixed widths, and portrait Letter declarations with 0.45-inch margins. I estimated inline space from Georgia and system-font text metrics at 12× scale, accounting for grid gaps, fixed controls, unbroken tokens and 140 nonwrapping label pairs. No modeled width showed a negative margin.

| CSS viewport | 320 | 390 | 640 | 641 | 980 |
| --- | ---: | ---: | ---: | ---: | ---: |
| Minimum estimated spare px, student | 81.4 | 151.4 | 401.4 | 91.9 | 179.4 |
| Minimum estimated spare px, guide | 51.2 | 121.2 | 371.2 | 99.8 | 187.3 |

These are static estimates. Claude’s serial browser capture must still verify actual scroll width, element bounds, image decoding, type fit, page breaks and clipping on Letter output. No browser or shared slot was used. Visual review, game clearance, accessibility, parent approval, child access, installation and release remain separate.
