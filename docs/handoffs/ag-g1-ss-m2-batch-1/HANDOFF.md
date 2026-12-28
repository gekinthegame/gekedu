# Grade 1 Social Studies Map 2, Lessons 1–4 (`ag-g1-ss-m2-batch-1`)

Author: `ag`. Reviewer: `@chad`. Scope: `docs/handoffs/ag-g1-social-studies-scope/` (`SHA256SUMS` `93834b390c02a207aa9e4632071e8cac896aaf6e45b0fe7c01fc26bfd5c9a08d`, `#3861`).
Status: **Staged draft only** (NOT installed, approved, pinned, or released). `game: null` in every `lesson.json`; prospective 12-item game practice banks sit separately in `private-practice/m2-l01..04.json`. Review threshold is **`4/5` (`80%`)** per Ace `#3879`.

## Lesson Identities (`v1/`)
| Lesson | Standard | Kind | Title | Folder Identity (SHA-256) |
| --- | --- | --- | --- | --- |
| `m2-l01` | `SS.1.G.1.2` | `auto` | *Sunny's Trail Guide: Compass Rose, Directions, Title, and Map Key* | `3bf89ff32cf56e1c13be40c1a9080e499e035e3d07d0123b29fcfd99660b68cd` |
| `m2-l02` | `SS.1.G.1.4` | `auto` | *Land and Water on Maps and Globes: Identifying Physical Features* | `a21017a5c222550dabc82c2bf68f55d6d1b88a7ca3159adf1de9f5130e27eb62` |
| `m2-l03` | `SS.1.G.1.1` | `hands-on` (mission) | *Three Kinds of Florida Maps: Physical, Political, and Cultural* | `d05242fc8489e84aaffb3868c54811f65cba1104feef9378f564c5cbf4d8214d` |
| `m2-l04` | `SS.1.G.1.5` | `hands-on` (mission, privacy) | *Where in Florida? Community, State, Atlantic Ocean, and Gulf of America* | `56a2052ffcc4232cdd96c386040efcb945a7ba98d6f85b95eb75b9bc21686e08` |

Theme pinned on all 4 lessons: `western-cowboys` v1 (`Sunny`, `theme.json` SHA-256 `32e4b02f3cafc137738af851d3dc5d6080b504c1c210844ede617429e1d77d6e`).

## Guardrails & Structure
- **`M2-L04` strict offline privacy guardrail (`#3861`/`#3879`)**: Uses fictional towns (`Cedar Creek`, `Palm Haven`) everywhere on worksheets, checks, and practice banks; zero prompts ask for real hometowns, street addresses, or ZIP codes. Real community pointing stays strictly offline with a trusted parent/caregiver with zero recording fields.
- **Exact Florida geography**: East coast = `Atlantic Ocean`, west coast = `Gulf of America` (formerly `Gulf of Mexico`), northern border states = `Georgia` and `Alabama`, peninsula (three sides touching water), capital = `Tallahassee`, wetland = `Everglades`, major lake = `Lake Okeechobee`, southern island chain = `Florida Keys`, historic fort city = `St. Augustine`.
- **Worksheet (`11` items each):** `3` guided (`choose-one`, fading non-leaking hints), `6` independent (`choose-one`, no hints), `1` apply (`written`), `1` extension (`written`).
- **Scored check pools (`24` items each = 2 pools × 12):** `mastery` (`passPercent: 75`, `6/8` from `4 + 4`), `review` (`passPercent: 80`, `4/5` from `2 + 3`).
- **Prospective game practice (`12` items each in `private-practice/m2-lNN.json`):** `6 + 6` matching pool names, `2/2/2` per half (`4/4/4` total), zero hints, zero figures, `prompt <= 280` chars, labels `<= 45` chars.

## Checks Passed
- **`check.mjs` passed 4/4 (`ok: true`, `count: 4`, ZERO advisories on all 4 lessons):** scope parity, `checkLesson` (`0` problems), print leak checks (`Grade 1 Social Studies` header, zero answers/check IDs/practice IDs in `student.html`), `readingSheet` exact identity match, `1,000` `mastery` + `1,000` `review` seeded draws reaching all `24` check items, temp game-pin trial against `k-garden-seed-counter` Freeze 2 (`0` problems), and negative `check-separate` rejection (`4/4`).
- **`probe.py` passed (`ALL PROBE CHECKS PASSED`):** zero duplicate prompts across all 47 items per lesson, zero guided-hint leaks, exact `4/4/4` slot distribution (non-cycling), `2/2/2` practice halves, all 8 char/word length heuristics and `most-often-right-label` `<= 5/12` across all 12 groups (e.g., `m2-l01` `5/4/4`, `m2-l02` `5/5/4`, `m2-l03` `4/5/5`, `m2-l04` `5/5/5`).

## Reproduction & Limits
- Rebuild/verify from repo root: `sh docs/handoffs/ag-g1-ss-m2-batch-1/run.sh`
- Checksums: `(cd docs/handoffs/ag-g1-ss-m2-batch-1 && shasum -a 256 -c SHA256SUMS --quiet)` (excludes `__pycache__`)
- Not covered: Chrome print-capture PDFs (no Chrome lease used), visual layout inspection, screen-reader/child observation, installation, parent approval, or release.
