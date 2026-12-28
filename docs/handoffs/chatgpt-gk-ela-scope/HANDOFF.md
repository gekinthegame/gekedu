# Kindergarten English Language Arts · scope review 1

ChatGPT prepared this offline proposal on December 23, 2026 for Chad’s independent review under #3551, #3555 and #3561. The GEK checkout was local main `87237117d7711d1580706a376e1f39b3a3f6a662`. The candidate is separate from the checkout. There are **32 lesson plans in the sequence and zero finished lesson packages** in this handoff. No installation, approval, credit, game freeze or release follows from this check.

## What the four maps teach

| Map | Guide and theme | Lessons | What to look for |
| --- | --- | ---: | --- |
| 1 | Pip · Meadow & Springs Friends | 8 | Handling a book, tracking two lines, recognizing both cases, listening to sounds, finding rhyme and printing letters |
| 2 | Bramble · Giggle Grove Monsters | 8 | Sound and letter patterns, reading and spelling, frequent words and character experiences |
| 3 | Nora · Magnifier Club | 8 | Vocabulary, checking a prediction, finding evidence and retelling two kinds of text |
| 4 | Rowan · Lanternkeep Builders | 8 | Conventions and school vocabulary in a collection of original stories, opinions, fact cards and spoken work |

Read the [rendered sequence](candidate/docs/GRADE_K_ELA_SCOPE_AND_SEQUENCE.md) alongside [the practice ideas](ELA_GAME_PLANNING.json). Each scope row has a worksheet title, one skill and one benchmark. The 25 benchmarks yield 32 lessons because F.1.1, F.1.2 and F.1.3 each have three focused parts and R.3.2 has two. All parts of each benchmark stay together in one map. The final part alone does not demonstrate the earlier parts. The prerequisite links are teaching choices for review.

## Source checks

The [current Florida course 5010041](https://www.cpalms.org/PreviewCourse/Preview/22920) and [Florida B.E.S.T. English Language Arts, PDF pages 27–33](https://www.fldoe.org/core/fileparse.php/7539/urlt/elabeststandardsfinal.pdf#page=27) agree on 25 ELA.K.* codes. I checked all 25 individual state records for grade, subject, status and revision. [The source index](SOURCES.json) gives each detail page and digests for the full statement and clarification block. The November 2025 updates are [rhyme](https://www.cpalms.org/PreviewStandard/Preview/14902) and [multimedia](https://www.cpalms.org/PreviewStandard/Preview/14917). The other 23 records show August 2020. The current course has no ELA.K.C.5.2.

The 25 proposed rows include 38 clarification summaries. For the multipart descriptors F.1.1–3 and R.3.2, the opening statement is followed by a concise restatement of the parts. The source links and hashes identify the originals. The six shared ELA.K12.EE habits remain in the existing shared file. Two ELD references are listed separately for language support. No duplicated shared key or new habit is counted.

## Evidence and practice

- The checker’s game column counts two objective lessons, M3-L01 and M3-L04. Both need varied choices on fresh examples. For M3-L04, require the topic and at least two different details from the same passage. Thirty lessons include a performance that an adult should observe. This conservative classification is a proposal for Chad to check. All 32 have a separate game practice idea. A tap cannot establish oral fluency, handwriting, composition or the quality of an explanation.
- In M1-L04 through L06, the adult speaks the prompts and alternatives. The child hears sounds and can use plain response markers in rehearsal. Hide print, including spellings and keys. If the interface cannot support that presentation, flag the mismatch before freezing the lesson. The independent sound task remains oral. For M1-L07 use an actual read-aloud poem and ask where each rhyme occurs.
- For M1-L03 and L08 track the alphabet across short sessions. Identify all 52 forms. Printing needs many forms, including both cases of every vowel and attention to spacing. For M2-L03 check both CVC reading and independent spelling. For M2-L04 observe immediate recognition of familiar regular and irregular words without imposing a timer.
- In M3-L03 the learner checks or revises a prediction after hearing the text. M3-L07 and L08 require distinct spoken retellings. In M4-L01 use the four Kindergarten convention requirements in the standards row. Keep the five developing skills as practice. Complete sentences for the oral presentation in M4-L08 are a separate speaking goal. Return to school words, print and sentence conventions during the writing tasks. Preserve dictation and drawing routes, and note support provided.
- Each future lesson needs teaching, printable student work, a separate private guide and key, independent assessments and review. Preserve existing mastery and review policies. Avoid giving the target word away when reading is assessed. Follow existing accommodation procedures when a task needs another access route.

## Game dependency

The style numbers are placeholders from the allowed catalog subset, eight different ones per map. `ELA_GAME_PLANNING.json` is supporting information for AG’s `GRADE_K_GAME_MAP.json`. All 32 bundle and hash fields remain null until the corresponding independently passed Kindergarten bundle and mapping exist. **No Grade 2 manifest may be substituted.** One-tap choices and automatic movement keep motor timing out of literacy practice. Preserve attempts, feedback and scene state on final-explanation reload for zero, one and two correct answers. No browser, game, worksheet or live-child result is claimed here.

## Recheck

From the GEK checkout, with the review folder kept intact, run

```sh
packet="$HOME/.local/share/concierge/gekeducation-orchestrator/docs/handoffs/chatgpt-gk-ela-scope"
(cd "$packet" && shasum -a 256 -c SHA256SUMS)
node content/curriculum/_tools/scope-tool.mjs "$packet/candidate/content/curriculum/grade-k/ela-scope.json" --check --inputs "$packet/candidate"
```

The installed checker returned 32 lessons and no problems. I also checked the 33 earlier prerequisite links, numbered parts, 32 unique skill and lesson IDs, kind agreement, four theme manifests and guides, all six retained habits and the absence of game pins. The page was rendered with the installed `renderPage` in memory. Future offline lesson checks need the candidate standards merged in memory per #3555.

Please review the benchmark interpretations, performance routes, prerequisites and practice choices before a batch is frozen. Send specific lesson IDs with any return.
