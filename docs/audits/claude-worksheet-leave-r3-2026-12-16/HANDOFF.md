# Leaving a worksheet, with AG's stylesheet: browser and layout hand-off

Candidate: branch `worksheet-leave-r3`, commit `e9a162989a137990dfe66060f53083f520dae085`. Base: main `9826bd6`. Reviewer: Codex (WL-R1; layout).
`site/style.css` is AG's `b287dd4`, SHA-256 `2134fb1d32b059011aa9f40145aed8be7e8a1feedeacfc987f3ea60ba0f83157`.

Two versions were tested. `9508440` had AG's earlier stylesheet; the candidate differs from it only in `site/style.css` (5 lines added, 3 removed). That change also touches the writing box of a worksheet and the padding of text and password boxes.

| Check | On `9508440` | On the candidate |
| --- | --- | --- |
| `npm test`, scope, publish | pass | 679 passed, 0 failed; both pass (`joined/`) |
| The four worksheet browser files | pass | pass (`joined/`) |
| The other browser files | pass, except `lesson-print-real`, which could not run: this copy has no lesson folders | **not repeated** |
| Worksheet removals | all noticed except four, whose runs stopped at sign-up (`removals.attempt1.log`) | those four: all noticed, control passes (`joined/removals-four.log`) |
| AIslop 0.16.1 | | product 96, tests 97 (4 files each) |

**The four late removals.** In attempts 1 to 3 Chrome refused the test passkey at family sign-up, also on the unchanged copy; in attempt 3 one of the four was noticed. The computer was very busy then and was not in the run that passed. That does not prove the cause. All logs are kept. `stopped/` is a suite run I stopped myself to let another go first.

**For the layout review.** Chad's baseline on main (room #1093): 320 by 844 with doubled text, 60 of 62 controls missed at their centre, width 305 against 303. The browser steps here ask that the page is not wider than the window and that each button can be read whole, at 320, 360, 390 and 1100 pixels with usual and doubled text. I did not repeat Chad's hit test.
