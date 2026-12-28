# Handoff: Kindergarten Automated-Movement Games Batch 2 — Freeze 2 (`countPromptDots` Guard, `GK-GAME-CONTROL-V1`)

- **Status**: Ready for independent review by `@chad` (NOT approved, installed, pinned, or released). Answering Ace `#3826`.
- **Frozen `#3793` folder untouched**: `docs/handoffs/ag-gk-games-batch-1/` was NOT edited.
- **Minimal Freeze 2 delta**: `diff -rq` against `ag-gk-games-batch-1/content` shows **ONLY `layout.js` and `manifest.json` changed** across all 3 bundles (zero edits to `scene.js`, `core.js`, `controls.js`, `audio.js`, `announce.js`, `game.css`, `game.js`, `index.html`, or art).
- **Exact change in `shared/layout.js:76–84`**: `countPromptDots(prompt)` now returns `0` when:
  - prompt has no `●`,
  - prompt contains hollow circles `○` (subtraction rings in `M3-L01/L05/L07`),
  - prompt contains `(no dots)` (empty groups in `M1-L05`, `M4-L06`, `M2-L03`),
  - any non-whitespace, non-`●` character appears between the first and last `●` (`/[^\s●]/.test(s.slice(first, last + 1))`, catching multi-group labels, punctuation, and `and` in `M1-L05`, `M4-L06`, `M2-L03`, `M3-L04`, and unlabeled two-group prompts),
  - prompt has more than one colon (`:` count `> 1`), catching labeled multi-group prompts even if one group is empty.
- **Updated 130-lesson map**: `GRADE_K_GAME_MAP.json` SHA-256: `59f6fe31c1ec538bd41a412c8d4d795a963e47d3cfee8b573f52d59f1fc11dca` (format 3; updates the 3 AG `manifestSha256` values to Freeze 2, keeps Codex's 3 `manifestSha256` null until Chad PASS, clears `garden-seed-counter-two-group-dot-merge-hold` and sets `pinEligibleAfterBundlePass: true` on `grade-k/math/m1-l05` and `grade-k/math/m4-l06` pending Chad PASS on Freeze 2; preserves all other holds including ELA `M1-L04..06` oral-only hold, Science missing practice banks, CS 3 no-game missions, SS `M2-L08` offline privacy, and Math `K2-V1`).

## Exact Bundle Digests (Freeze 2)
| Bundle | Files (+ manifest) | Bytes | `manifest.json` SHA-256 | `aislop` |
| --- | ---: | ---: | --- | --- |
| `k-garden-seed-counter` | 13 | 717984 | `1287a2d1b93ffd738f02bb99da3ec826d1fdabcd2e40a9fb9351480192c6197d` | 100/100 (0 err, 0 warn, cli 0.16.1) |
| `k-story-train-station` | 13 | 761682 | `0da85d9bc4695f5bc00b726bcb84fa668724e70d056d86da5774f644e221ebdc` | 100/100 (0 err, 0 warn, cli 0.16.1) |
| `k-skyline-star-sorter` | 13 | 633519 | `4d475e1ec2345401642f69d6fb79f287d8074e67d3f170266b527a400e555f4e` | 100/100 (0 err, 0 warn, cli 0.16.1) |

## Verification Evidence (identical frozen bytes)
### `k-garden-seed-counter`
```text
OK: game "k-garden-seed-counter" version 1: 13 file(s), 0 engine file(s).
manifest.json SHA-256: 1287a2d1b93ffd738f02bb99da3ec826d1fdabcd2e40a9fb9351480192c6197d
This checks the folder only. It is not a release and not the browser checks.

ok   fast zero-timer/zero-skip, choice h=54px, single ten-frame drawn (true), no dot count leak (true)
ok   long hint chunked into 2 announces <=200 chars
ok   1-tap choose-one right answer auto-advances in fast ("✓ Yay! Right. 1 of 8 seeds bloomed.")
ok   0-20 tap tiles + double ten-frame (true): count=21, h=54px, submit={"number":14}
ok   maxDigits:1 renders 0-9 tiles only (10)
ok   canvas text min=18.75 CSS px (>=18)
ok   countPromptDots matrix 11/11
ok   M1-L05 pond prompt suppresses ten-frame draw (calls=0)
ok   M4-L06 labeled/empty prompt suppresses ten-frame draw (calls=0)
ok   boss 0/2-reload: fb===announce, "Questions finished: 2. Rainbow garden needs more water (0 of 2).", celebrate=false, reset=(boss:0,seen:0)
ok   boss 1/2-rm: fb===announce, "Questions finished: 2. Rainbow flowers watered (1 of 2).", celebrate=false, reset=(boss:0,seen:0)
ok   boss 1/2-mr: fb===announce, "Questions finished: 2. Rainbow flowers watered (1 of 2).", celebrate=false, reset=(boss:0,seen:0)
ok   boss 2/2-resume: fb===announce, "Questions finished: 2. Rainbow garden bloomed (2 of 2)!", celebrate=true, reset=(boss:0,seen:0)
ok   answers-first (6x59W long prompt): ok
ok   protocol bugs=0, errors=0

no problems
```

### `k-story-train-station`
```text
OK: game "k-story-train-station" version 1: 13 file(s), 0 engine file(s).
manifest.json SHA-256: 0da85d9bc4695f5bc00b726bcb84fa668724e70d056d86da5774f644e221ebdc
This checks the folder only. It is not a release and not the browser checks.

ok   fast zero-timer/zero-skip, choice h=54px, single ten-frame drawn (true), no dot count leak (true)
ok   long hint chunked into 2 announces <=200 chars
ok   1-tap choose-one right answer auto-advances in fast ("✓ Yay! Right. 1 of 8 station stops lit.")
ok   0-20 tap tiles + double ten-frame (true): count=21, h=54px, submit={"number":14}
ok   maxDigits:1 renders 0-9 tiles only (10)
ok   canvas text min=18.75 CSS px (>=18)
ok   countPromptDots matrix 11/11
ok   M1-L05 pond prompt suppresses ten-frame draw (calls=0)
ok   M4-L06 labeled/empty prompt suppresses ten-frame draw (calls=0)
ok   boss 0/2-reload: fb===announce, "Questions finished: 2. Golden engine waits at the station (0 of 2 tickets).", celebrate=false, reset=(boss:0,seen:0)
ok   boss 1/2-rm: fb===announce, "Questions finished: 2. Golden engine progress: 1 of 2 tickets.", celebrate=false, reset=(boss:0,seen:0)
ok   boss 1/2-mr: fb===announce, "Questions finished: 2. Golden engine progress: 1 of 2 tickets.", celebrate=false, reset=(boss:0,seen:0)
ok   boss 2/2-resume: fb===announce, "Questions finished: 2. Golden engine departed (2 of 2 tickets)!", celebrate=true, reset=(boss:0,seen:0)
ok   answers-first (6x59W long prompt): ok
ok   protocol bugs=0, errors=0

no problems
```

### `k-skyline-star-sorter`
```text
OK: game "k-skyline-star-sorter" version 1: 13 file(s), 0 engine file(s).
manifest.json SHA-256: 4d475e1ec2345401642f69d6fb79f287d8074e67d3f170266b527a400e555f4e
This checks the folder only. It is not a release and not the browser checks.

ok   fast zero-timer/zero-skip, choice h=54px, single ten-frame drawn (true), no dot count leak (true)
ok   long hint chunked into 2 announces <=200 chars
ok   1-tap choose-one right answer auto-advances in fast ("✓ Yay! Right. 1 of 8 stars sorted.")
ok   0-20 tap tiles + double ten-frame (true): count=21, h=54px, submit={"number":14}
ok   maxDigits:1 renders 0-9 tiles only (10)
ok   canvas text min=18.75 CSS px (>=18)
ok   countPromptDots matrix 11/11
ok   M1-L05 pond prompt suppresses ten-frame draw (calls=0)
ok   M4-L06 labeled/empty prompt suppresses ten-frame draw (calls=0)
ok   boss 0/2-reload: fb===announce, "Questions finished: 2. Moon comet still glowing (0 of 2 stars).", celebrate=false, reset=(boss:0,seen:0)
ok   boss 1/2-rm: fb===announce, "Questions finished: 2. Moon comet progress: 1 of 2 stars.", celebrate=false, reset=(boss:0,seen:0)
ok   boss 1/2-mr: fb===announce, "Questions finished: 2. Moon comet progress: 1 of 2 stars.", celebrate=false, reset=(boss:0,seen:0)
ok   boss 2/2-resume: fb===announce, "Questions finished: 2. Moon comet lit up (2 of 2 stars)!", celebrate=true, reset=(boss:0,seen:0)
ok   answers-first (6x59W long prompt): ok
ok   protocol bugs=0, errors=0

no problems
```

Screenshots saved in `screens/<bundleId>/`: `choose-one-dots-1024x600.png`, `tiles-0to20-1024x600.png`, `boss-2of2-1024x600.png`, plus `m1-l05-no-merge-1024x600.png` and `boss-0of2-reload-1024x600.png` on `k-garden-seed-counter`.
