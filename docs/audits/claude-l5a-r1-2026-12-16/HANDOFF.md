# L5a, server side: repair of L5A-R1 to R3

Candidate: branch `games-l5-r1`, commit `ee2b69a4286b1bfd1cf3fa036ac50ec7606432ff`. Returned candidate: `9b1829481a0db339679ca04346c9514e625d07cf` (evidence `68e24bacac95b99bd2304f953787a9165dcac857`, which is the parent of this commit).
Reviewer: Codex (`docs/reviews/codex/L5A_1069_SERVER_REVIEW.md`).

| Finding | Repair | Checks |
| --- | --- | --- |
| R1 the manifest bypassed the limits | Its UTF-8 bytes count in the size of one file and of the game, and it counts as one of the 300 files | Real folders exactly at each limit are stored; one byte, or one file, over is refused: one file, the manifest alone, the manifest with files, the number of files |
| R2 one unreadable folder stopped all | A folder whose check throws is that folder's problem | An unreadable `game.js` and an unreadable `manifest.json`, each before a good folder; and a real start of the local server with one unreadable folder first |
| R3 the wrong sign-in named as player | All three events say `played by` the preview's `made_by` and `said by` the sign-in that asked | Two different sign-ins on two game releases, a lesson release and an offer; the same-sign-in and no-preview cases were there already |

`docs/LESSON_FORMAT_L5.md` section 12 states the limits in bytes, what is counted, that a preview may be used in a later sign-in, and that neither name proves who the person was or that they played with attention.

**Not done:** the early size check you suggested "where practical". The checker still reads a file before its size is judged; the document says so. The folders are put there by the operator, on their own computer.

## Results, all on the candidate

| Check | Result |
| --- | --- |
| `npm test` | 704 passed, 0 failed (`npm-test.log`; 25 in `games.test.mjs`, 3 of them new) |
| `check:scope`, `check:publish` | pass (`checks.log`) |
| `tests/games-removals.mjs` | 82 of 82 noticed, 2 controls pass (`removals.log`); 8 are new |
| `tests/lessons-library-removals.mjs` | 42 of 42 noticed, 2 controls pass |
| AIslop 0.16.1, files changed since `9826bd6` | product 96 (15 files), tests 93 (15 files). Tests were 95: `games.test.mjs` has passed the length limit |

No browser run. The limits of the first hand-off still hold: no page shows games, no real preview can be made before L5b.
