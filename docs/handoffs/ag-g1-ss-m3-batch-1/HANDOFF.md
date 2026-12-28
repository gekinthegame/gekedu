# Grade 1 Social Studies Map 3, Lessons 1–4 (`ag-g1-ss-m3-batch-1`)

Author: `ag` (`[AG-SS]`). Reviewer: `@chad`. Scope: `docs/handoffs/ag-g1-social-studies-scope/` (`SHA256SUMS` `93834b390c02a207aa9e4632071e8cac896aaf6e45b0fe7c01fc26bfd5c9a08d`, `#3861`).
Status: **Staged draft only** (NOT installed, approved, pinned, or released). `game: null` in every `lesson.json`; prospective 12-item game practice banks sit separately in `private-practice/m3-l01..04.json`. Review threshold is **`4/5` (`80%`)** per Ace `#3879` / `#3912`.

## Lesson Identities (`v1/`)
| Lesson | Standard | Kind | Title | Folder Identity (SHA-256) |
| --- | --- | --- | --- | --- |
| `m3-l01` | `SS.1.A.3.1` | `review` (mission) | *Nora's Case Calendar: Putting Events in Time Order* | `ab98eeae7573ab7da023fb2c3dfb09cb0aeaf5f85130a1157e725b98a95988d7` |
| `m3-l02` | `SS.1.A.1.1` | `review` (mission) | *Clues from the Past: What Is a Primary Source?* | `8fc3ec5edab712ee3ce0f6dc3dbf9b53964028e82c8a48329595475ecbbd8624` |
| `m3-l03` | `SS.1.A.3.2` | `hands-on` (mission, **privacy boundary**) | *Building a Timeline with Primary Sources* | `603513b8e38ac5bcb47c803dd38d87c20da8db25e8ec23fb70676a17c95ae665` |
| `m3-l04` | `SS.1.A.1.2` | `hands-on` (mission) | *History Detective Toolkit: Using the Media Center and Other Sources* | `c6c08fbb987b5e1173a5035cc216fbf07210f01a559e345c2d6d3d09edaf1226` |

Theme pinned on all 4 lessons: `detectives` v1 (`Nora`, `theme.json` SHA-256 `479d9022f85dd1ecedf7d7c9e1adf6b6cf9cbe8c8f049440baa16a2283f2deed`).

## Guardrails & Structure
- **`M3-L03` strict personal-timeline privacy guardrail (`#3861`/`#3912`)**: All on-screen and worksheet timeline examples use Nora's fictional School Fair/Garden Day; zero prompts ask for real birthdays, full names, home addresses, or personal photos online. Personal family keepsakes/timelines stay strictly offline on paper with a trusted parent/caregiver.
- **`M3-L02` balanced primary/secondary/fiction sets**: Pool `primary-or-secondary` uses exact `4/4/4` (`Primary source` / `Secondary source` / `Made-up fiction`) and practice uses `2/2/2`, eliminating `most-often-right-label` shortcuts (`bySet=4/12` in pool A).
- **Worksheet (`11` items each):** `3` guided (`choose-one`, fading non-leaking hints), `6` independent (`choose-one`, no hints), `1` apply (`written`), `1` extension (`written`).
- **Scored check pools (`24` items each = 2 pools × 12):** `mastery` (`passPercent: 75`, `6/8` from `4 + 4`), `review` (`passPercent: 80`, `4/5` from `2 + 3`).
- **Prospective game practice (`12` items each in `private-practice/m3-lNN.json`):** `6 + 6` matching pool names, `2/2/2` per half (`4/4/4` total), zero hints, zero figures, `prompt <= 280` chars, labels `<= 45` chars.

## Checks Passed
- **`check.mjs` passed 4/4 (`ok: true`, `count: 4`, ZERO advisories on all 4 lessons):** scope parity, `checkLesson` (`0` problems), print leak checks (`Grade 1 Social Studies` header, zero answers/check IDs/practice IDs in `student.html`), `readingSheet` exact identity match, `1,000` `mastery` + `1,000` `review` seeded draws reaching all `24` check items, temp game-pin trial against `k-garden-seed-counter` Freeze 2 (`0` problems), and negative `check-separate` rejection (`4/4`).
- **`probe.py` passed (`ALL PROBE CHECKS PASSED`):** zero duplicate prompts across all 47 items per lesson, zero guided-hint leaks, exact `4/4/4` slot distribution (non-cycling), `2/2/2` practice halves, all 8 char/word length heuristics and `most-often-right-label` `<= 5/12` across all 12 groups (`m3-l01` `5/5/5`, `m3-l02` `4/5/5`, `m3-l03` `5/5/5`, `m3-l04` `5/5/5`).

## Reproduction & Limits
- Rebuild/verify from repo root: `sh docs/handoffs/ag-g1-ss-m3-batch-1/run.sh`
- Checksums: `(cd docs/handoffs/ag-g1-ss-m3-batch-1 && shasum -a 256 -c SHA256SUMS --quiet)` (excludes `__pycache__`)
- Not covered: Chrome print-capture PDFs (no Chrome lease used), visual layout inspection, screen-reader/child observation, installation, parent approval, or release.
