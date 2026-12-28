# Grade 1 Social Studies Map 2, Lessons 5–7 (`ag-g1-ss-m2-batch-2`)

Author: `ag`. Reviewer: `@chad`. Scope: `docs/handoffs/ag-g1-social-studies-scope/` (`SHA256SUMS` `93834b390c02a207aa9e4632071e8cac896aaf6e45b0fe7c01fc26bfd5c9a08d`, `#3861`).
Status: **Staged draft only** (NOT installed, approved, pinned, or released). `game: null` in every `lesson.json`; prospective 12-item game practice banks sit separately in `private-practice/m2-l05..07.json`. Review threshold is **`4/5` (`80%`)** per Ace `#3879`. Together with `ag-g1-ss-m2-batch-1/` (`#3884`), this completes all **7 lessons of Map 2 (`M2-L01..L07`)** (`15/31` Grade 1 Social Studies lessons drafted).

## Lesson Identities (`v1/`)
| Lesson | Standard | Kind | Title | Folder Identity (SHA-256) |
| --- | --- | --- | --- | --- |
| `m2-l05` | `SS.1.G.1.3` | `hands-on` (mission) | *Draw Your Own Trail Map: Directions and Map Symbols* | `6725743f156856f44395bf13eb6436dcb3a9a02eb1cc3c3dfa30bb42f6780a01` |
| `m2-l06` | `SS.1.G.1.6` | `review` (mission) | *Weather, Land, and Daily Life: How Our Environment Shapes Community* | `b319507db053bfb506cea3c2c4f82c116c7ed5f87d6b864d71436abf5e1535e9` |
| `m2-l07` | `SS.1.CG.2.5` | `review` (mission, **officeholder split**) | *Sunshine State Symbols: Florida's Motto, Pascua Florida Day, and Governor* | `71a6a54ea17616c5a8ec28ad01292b142df372af098e4e19143460d39b254a4c` |

Theme pinned on all 3 lessons: `western-cowboys` v1 (`Sunny`, `theme.json` SHA-256 `32e4b02f3cafc137738af851d3dc5d6080b504c1c210844ede617429e1d77d6e`).

## Guardrails & Structure
- **`M2-L07` live-officeholder split (`#3861`/`#3879`)**: Computer-scored pools test ONLY stable facts (Florida's state motto `"In God We Trust"`, Pascua Florida Day on April 2 honoring spring / Juan Ponce de León's 1513 naming of La Florida, and the governor's executive role in Tallahassee distinct from the U.S. President and a city mayor). Naming the CURRENT sitting Governor of Florida is kept outside static answer keys and verified with a parent via `flgov.com` / trusted current source inside Extension (`ext1`) and the parent-observed mission.
- **`M2-L05` privacy note**: Fictional park/trail drawing only (no real home address or street).
- **Worksheet (`11` items each):** `3` guided (`choose-one`, fading non-leaking hints), `6` independent (`choose-one`, no hints), `1` apply (`written`), `1` extension (`written`).
- **Scored check pools (`24` items each = 2 pools × 12):** `mastery` (`passPercent: 75`, `6/8` from `4 + 4`), `review` (`passPercent: 80`, `4/5` from `2 + 3`).
- **Prospective game practice (`12` items each in `private-practice/m2-lNN.json`):** `6 + 6` matching pool names, `2/2/2` per half (`4/4/4` total), zero hints, zero figures, `prompt <= 280` chars, labels `<= 45` chars.

## Checks Passed
- **`check.mjs` passed 3/3 (`ok: true`, `count: 3`, ZERO advisories on all 3 lessons):** scope parity, `checkLesson` (`0` problems), print leak checks (`Grade 1 Social Studies` header, zero answers/check IDs/practice IDs in `student.html`), `readingSheet` exact identity match, `1,000` `mastery` + `1,000` `review` seeded draws reaching all `24` check items, temp game-pin trial against `k-garden-seed-counter` Freeze 2 (`0` problems), and negative `check-separate` rejection (`3/3`).
- **`probe.py` passed (`ALL PROBE CHECKS PASSED`):** zero duplicate prompts across all 47 items per lesson, zero guided-hint leaks, exact `4/4/4` slot distribution (non-cycling), `2/2/2` practice halves, all 8 char/word length heuristics and `most-often-right-label` `<= 5/12` across all 9 groups (`m2-l05` `5/5/4`, `m2-l06` `5/5/5`, `m2-l07` `5/5/5`).

## Reproduction & Limits
- Rebuild/verify from repo root: `sh docs/handoffs/ag-g1-ss-m2-batch-2/run.sh`
- Checksums: `(cd docs/handoffs/ag-g1-ss-m2-batch-2 && shasum -a 256 -c SHA256SUMS --quiet)` (excludes `__pycache__`)
- Not covered: Chrome print-capture PDFs (no Chrome lease used), visual layout inspection, screen-reader/child observation, installation, parent approval, or release.
