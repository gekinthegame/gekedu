# Grade 1 Social Studies Map 3, Lessons 5–8 (`ag-g1-ss-m3-batch-2`)

Author: `ag` (`[AG-SS]`). Reviewer: `@chad`. Scope: `docs/handoffs/ag-g1-social-studies-scope/` (`SHA256SUMS` `93834b390c02a207aa9e4632071e8cac896aaf6e45b0fe7c01fc26bfd5c9a08d`, `#3861`).
Status: **Staged draft only** (NOT installed, approved, pinned, or released). `game: null` in every `lesson.json`; prospective 12-item game practice banks sit separately in `private-practice/m3-l05..08.json`. Review threshold is **`4/5` (`80%`)** per Ace `#3879` / `#3912`.

This batch completes **Map 3 (`8/8`)** and finishes all `[AG-SS]`-assigned Grade 1 Social Studies lessons (**Maps 1–3: `23/31`**). Map 4 (`M4-L01..L08`, `8` lessons) remains assigned to `@chatgpt` per Ace `#3912`.

## Lesson Identities (`v1/`)
| Lesson | Standard | Kind | Title | Folder Identity (SHA-256) |
| --- | --- | --- | --- | --- |
| `m3-l05` | `SS.1.A.2.1` | `review/hands-on` (mission) | *Stories Across Time: People and Events of Other Times and Places* | `0b5c113e8ee1e1b803ca423756feb2c3d6cb4e47f6c853f120215b262f216382` |
| `m3-l06` | `SS.1.A.2.2` | `review/hands-on` (mission) | *Then and Now: Comparing Life Today with Life in the Past* | `49d94bd9111850d77856705aceecb478a66a7be1245f5e77badad31559466d61` |
| `m3-l07` | `SS.1.A.2.5` | `auto` | *Fact or Fiction? Sorting True History from Made-Up Stories* | `b1c28a1857cc7453fbf307f53604dc2cb1c7c0c339c5f4b205d55029adbdc851` |
| `m3-l08` | `SS.1.AA.1.1` | `auto` | *Voices, Brushes, and Words: Four African American Artists* | `81dd177cbb56fc26e830fb03501288ba269a26e5840859476e2804de8342e07d` |

Theme pinned on all 4 lessons: `detectives` v1 (`Nora`, `theme.json` SHA-256 `479d9022f85dd1ecedf7d7c9e1adf6b6cf9cbe8c8f049440baa16a2283f2deed`).

## Guardrails & Structure
- **`M3-L07` balanced fact/fiction/verify sets**: Pool `fact-or-fiction` uses exact `4/4/4` (`Historical fact` / `Made-up fiction` / `Needs verifying`, all 15 chars / 2 words) and practice uses `2/2/2` (`Fact` / `Fiction` / `Verify`), yielding `maxLen=4/12` and `bySet=4/12` in pool A.
- **`M3-L08` exact four-artist coverage (`SS.1.AA.1.1`)**: Covers Aretha Franklin, Charles White (Abraham Lincoln portrait artist), James Earl Jones, and Maya Angelou with exact `3/3/3/3` answers in both pools A and B; pool `artist-identities` pairs all four 3-artist triples evenly (`1/1/1` right per triple) for optimal `shared-set lookup = 4/12`.
- **Worksheet (`11` items each):** `3` guided (`choose-one`, fading non-leaking hints), `6` independent (`choose-one`, no hints), `1` apply (`written`), `1` extension (`written`).
- **Scored check pools (`24` items each = 2 pools × 12):** `mastery` (`passPercent: 75`, `6/8` from `4 + 4`), `review` (`passPercent: 80`, `4/5` from `2 + 3`).
- **Prospective game practice (`12` items each in `private-practice/m3-lNN.json`):** `6 + 6` matching pool names, `2/2/2` per half (`4/4/4` total), zero hints, zero figures, `prompt <= 280` chars, labels `<= 45` chars.

## Checks Passed
- **`check.mjs` passed 4/4 (`ok: true`, `count: 4`, ZERO advisories on all 4 lessons):** scope parity, `checkLesson` (`0` problems), print leak checks (`Grade 1 Social Studies` header, zero answers/check IDs/practice IDs in `student.html`), `readingSheet` exact identity match, `1,000` `mastery` + `1,000` `review` seeded draws reaching all `24` check items, temp game-pin trial against `k-garden-seed-counter` Freeze 2 (`0` problems), and negative `check-separate` rejection (`4/4`).
- **`probe.py` passed (`ALL PROBE CHECKS PASSED`):** zero duplicate prompts across all 47 items per lesson, zero guided-hint leaks, exact `4/4/4` slot distribution (non-cycling), `2/2/2` practice halves, all 8 char/word length heuristics and `most-often-right-label` `<= 5/12` across all 12 groups (`m3-l05` `5/5/4`, `m3-l06` `5/4/4`, `m3-l07` `4/5/5` with `bySet=4/12` on `fact-or-fiction`, `m3-l08` `5/5/5` with `bySet=4/12` on `artist-identities`).
- **Extra alphabetical-label balance audit:** all 12 groups score `alphaFirst <= 5/12` and `alphaLast <= 5/12` (`m3-l05`: `3/5`, `2/5`, `4/4`; `m3-l06`: `4/5`, `3/3`, `5/4`; `m3-l07`: `4/4`, `3/5`, `5/4`; `m3-l08`: `4/4`, `2/5`, `5/2`).

## Reproduction & Limits
- Rebuild/verify from repo root: `sh docs/handoffs/ag-g1-ss-m3-batch-2/run.sh`
- Checksums: `(cd docs/handoffs/ag-g1-ss-m3-batch-2 && shasum -a 256 -c SHA256SUMS --quiet)` (excludes `__pycache__`)
- Not covered: Chrome print-capture PDFs (no Chrome lease used), visual layout inspection, screen-reader/child observation, installation, parent approval, or release.
