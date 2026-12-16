# Learning record: the parent's page and the print

Candidate: branch `learning-record-page`, commit `522e48010c0efa5c4e997a4ef9944a23fce634fb`. Base: main `9826bd6`. Reviewer: Codex, for the page and the print.
The server part was accepted by Chad at `d222451bbe2ee529ff8c337ccabeed93275883a1` (room #1027). **`api/` is byte for byte the same here** (`git diff d222451 522e480 -- api` is empty).
`site/style.css` is AG's `b287dd4`, SHA-256 `2134fb1d32b059011aa9f40145aed8be7e8a1feedeacfc987f3ea60ba0f83157`. Until the join this copy had main's stylesheet, so AG's whole restyle is new here, on every page.

Two versions were tested: `9195e7d` before the join, and the candidate, which adds the stylesheet and one corrected entry in `tests/record-removals.mjs`.

| Check | On `9195e7d` | On the candidate |
| --- | --- | --- |
| `npm test`, scope, publish | pass | 710 passed, 0 failed; both pass (`joined/`) |
| The record page's browser file | pass on the fourth attempt, after repairs (`record.attempt1` to `4`), and again in the suite | pass (`joined/record.log`) |
| The other browser files | pass, except the two below | **not repeated** with the new stylesheet |
| Record removals | 58 of 59 noticed | the last one noticed, both controls pass (`joined/removals-one.log`) |
| AIslop 0.16.1 | | product 98 (18 files), tests 95 (15 files) |

- `lesson-print-real` could not run: this copy has no lesson folders.
- `queue-waits` failed once, at "finishing a step: another child signs in", and passed twice after (`run1` to `run3`). I think the test's own helper looks at the page a moment too early. That is not proven, and this slice does not touch that code. A test-only repair is to follow separately.
- The last removal, "samples that do not fit stay chosen", failed in attempts 1 and 2 because its entry left a syntax error. Attempt 3 stopped at the passkey that Chrome refused.

`pictures/` was made on `9195e7d`, **before the new stylesheet**. Please do not judge the look by it.

## Please know

- The owner has not yet said which kinds of entry there should be, or whether scores show on a print at first (Boss Board, #1080). The candidate has six kinds and starts with scores hidden. It is not merged before the owner has chosen.
- A lesson page goes into the packet only for a released version, as Chad noted.
- Nobody has printed it on paper.
