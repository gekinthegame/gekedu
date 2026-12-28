# Grade 1 Social Studies Map 1, Lessons 5–8 (`ag-g1-ss-m1-batch-2`)

Author: `ag`. Reviewer: `@chad`. Scope: `docs/handoffs/ag-g1-social-studies-scope/` (`SHA256SUMS` `93834b390c02a207aa9e4632071e8cac896aaf6e45b0fe7c01fc26bfd5c9a08d`).
Status: **Staged draft only** (NOT installed, approved, pinned, or released). `game: null` in every `lesson.json`; prospective 12-item game practice banks sit cleanly in `private-practice/m1-l05..08.json`. Together with `ag-g1-ss-m1-batch-1/` (`m1-l01..04`), this completes all 8 lessons of Map 1 (`M1-L01..L08`).

## Lesson Identities (`v1/`)
| Lesson | Standard | Kind | Title | Folder Identity (SHA-256) |
| --- | --- | --- | --- | --- |
| `m1-l05` | `SS.1.E.1.4` | `auto` | *Who Does What at the Market? Buyers, Sellers, and Producers* | `bdd787afd6e79d8f025ce79e534e2db2f38aa5c164356d18fd264df32c0e5081` |
| `m1-l06` | `SS.1.E.1.6` | `auto` | *Not Enough for Everything: Scarcity and Choices* | `179bd0d17d06671dd5e88def265d7b88d7699fa3492f52ebc8437208b57a92ea` |
| `m1-l07` | `SS.1.E.1.2` | `auto` | *Giving Up One for Another: Opportunity Cost* | `a464cce55cfa09b1a73728dfd76949ff000bfac70235c7d74560bcf9bf3e8260` |
| `m1-l08` | `SS.1.E.1.5` | `review` (mission) | *Pip's Acorn Bank: Saving Money for Future Purchases* | `2ba758c8162944ef258e84151e1b51d6cbe0e759dcc97fae820e1eb12145863d` |

Theme pinned on all 4 lessons: `animals` v1 (`Pip`, `manifestSha256`: `6f25ef934a1ae9d888df36c53bf1be8bf5aef4e7d595ae939059a44666d1c071`).

## Structure & Checks Passed
- **Worksheet (`11` items each):** `3` guided (`choose-one`, fading hints, zero leaked right labels), `6` independent (`choose-one`, no hints), `1` apply (`written`), `1` extension (`written`).
- **Scored check pools (`24` items each = 2 pools x 12):** `mastery` (`passPercent: 75`, 6/8 from 4 + 4 draws), `review` (`passPercent: 80`, 4/5 from 2 + 3 draws). Every pool has exact `4/4/4` right-answer slot placement in non-cycling order.
- **Prospective game practice (`12` items each in `private-practice/m1-lNN.json`):** 6 + 6 items mirroring the lesson's two pool names, `2/2/2` per half (`4/4/4` total), zero hints, zero figures, `prompt <= 280` chars, labels `<= 45` chars, ready for `k-*` pinning once cleared.
- **`check.mjs` passed 4/4 (`ok: true`, `count: 4`):** scope parity (`title`, `skillId`, `standard`, `prerequisites`, `theme`, `mission` presence), `checkLesson` (`0` problems), `readingSheet` exact identity match, `1,000` seeded `mastery` + `1,000` seeded `review` draws reaching all 24 check items with zero worksheet/practice leakage, plus disposable temp-copy game-pin trials against `k-garden-seed-counter` (`0` problems) and negative `check-separate` rejection checks (`4/4` caught).
- **Expected `m1-l07` `TO READ IN CONTEXT` advisories (`10` items):** `gp1`, `ip1`, `ip5`, `c-opp-1`, `c-opp-5`, `c-opp-7`, `c-opp-8`, `c-opp-11`, `c-exp-5`, and `c-exp-7` trigger `"the prompt contains an accepted answer"` in `readingSheet` because every two-option opportunity-cost question explicitly states both choices (`A OR B`) in the prompt so the learner can identify what was chosen and what was given up. Zero advisories occur in `m1-l05`, `m1-l06`, or `m1-l08`.
- **`probe.py` passed (`ALL PROBE CHECKS PASSED`):** zero duplicate prompts, zero guided-hint leaks, exact `4/4/4` slot distribution, `bySet=12/12`, and all 8 char/word length heuristics `<= 5/12` across every check pool and every 12-item practice bank.

## Reproduction & Limits
- Rebuild/verify from repo root: `sh docs/handoffs/ag-g1-ss-m1-batch-2/run.sh`
- Checksums: `(cd docs/handoffs/ag-g1-ss-m1-batch-2 && shasum -a 256 -c SHA256SUMS --quiet)` (excludes `__pycache__`)
- Not covered: Chrome print-capture PDFs (no Chrome lease used), visual layout inspection, screen-reader/child observation, installation, or parent approval/release.
