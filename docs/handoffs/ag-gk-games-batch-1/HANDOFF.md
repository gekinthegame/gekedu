# Handoff: Kindergarten Automated-Movement Games Batch 1 (`GK-GAME-CONTROL-V1`)

- **Status**: Ready for independent review (NOT approved, installed, pinned, or released).
- **Bundle IDs** (canonical `#3722` slugs):
  1. `k-garden-seed-counter` (Garden Seed Counter — `assets/themes/animals/v1/`)
  2. `k-story-train-station` (Story Train Station — `assets/themes/robots-and-inventors/v1/`)
  3. `k-skyline-star-sorter` (Skyline Star Sorter — `assets/themes/space-adventures/v1/`)
- **Planning map**: `GRADE_K_GAME_MAP.json` (`d7b2dca4f756ccce95acc9f71fe6b7f1a2ce7b660b93f7adbf745645a5a75fe9`, 76 mapped K lessons: Math 25, Science 19, ELA 32 across all 6 canonical `#3722` bundles; SS & CS pending scopes noted; older `#3561` aliases noted as superseded; ELA `M1-L04–06` audio/hidden-text rule noted).
- **Review routing**: Independent review by `chad`.

## Exact Bundle Digests
| Bundle | Files (+ manifest) | Bytes | `manifest.json` SHA-256 | `aislop` 0.16.1 |
| --- | ---: | ---: | --- | --- |
| `k-garden-seed-counter` | 13 | 717707 | `1c87e7c61c92c7dbb61aee4be3ba144034c77017cb2823b7002581e9bdbe29bf` | 100/100 (0 err, 0 warn) |
| `k-story-train-station` | 13 | 761405 | `8bee9b2e6e1bfc9393d44b0805b93d2899c1fe93d8b92d0b12334cc26b88c598` | 100/100 (0 err, 0 warn) |
| `k-skyline-star-sorter` | 13 | 633242 | `7cf447aba46d3d9c91c3ae33937fc0710f746e2eae47d52b2f71ea3b4ec54248` | 100/100 (0 err, 0 warn) |

## Kindergarten-First Compliance (`#3561`, `#3573`, `#3722`)
- **Zero countdown timers, zero rush, zero timeout skips** in BOTH `fast` (gentle automated movement + auto-advance) and `calm` (still/gentle + big `Next`).
- **Zero keyboard steering, dragging, aiming, or reflex timing windows.**
- **Oversized 1-tap controls** (`min-height: 54px`, `4px` focus ring): big colorful `choose-one` buttons and `number-entry` tap tiles (`0–20` for `maxDigits >= 2`, `0–9` for `maxDigits === 1`, plus numeric input fallback above 20).
- **Optional ten-frame grouped `●` dot canvas rendering** from `item.prompt` (up to 20 dots in two ten-frames, zero count digits leaked on canvas).
- **Automated movement** along a dedicated track above the status pill (zero overlap with status text), gentle wobble on wrong taps (no star loss, no red alarm flash), neutral `#1e3a5f` pending box.
- **Full `G2-3520-1` / `#3283` / `#3306` / `#3307` / `#3387` compliance**: persists `boss` (`0..2`) AND `bossSeen` (`0|1`) in `save-state` and clears `outcome`/`reaction` on `onFinished`, guaranteeing truthful `0/2` (even on reload with no item), `1/2` (both `rm` and `mr`, no celebrate sprite!), and `2/2` (celebrate sprite earned), identical `#feedback` and `announce`, neutral `"Round finished"` badge/prompt.
- **Every JS file `<= 320` lines** (`core.js` 320L, `announce.js` 44L), zero storage, zero network, zero `eval`, zero inline scripts/styles.

## Verification Evidence
### `k-garden-seed-counter`
```text
OK: game "k-garden-seed-counter" version 1: 13 file(s), 0 engine file(s).
manifest.json SHA-256: 1c87e7c61c92c7dbb61aee4be3ba144034c77017cb2823b7002581e9bdbe29bf
This checks the folder only. It is not a release and not the browser checks.

ok   fast zero-timer/zero-skip, choice height=54px (>=54), no dot count leak (true)
ok   long hint chunked into 2 announces <=200 chars
ok   1-tap choose-one right answer auto-advances in fast ("✓ Yay! Right. 1 of 8 seeds bloomed.")
ok   0-20 tap tiles: count=21, h=54px, submit={"number":14}
ok   maxDigits:1 renders 0-9 tiles only (10)
ok   canvas text min=18.75 CSS px (>=18)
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
manifest.json SHA-256: 8bee9b2e6e1bfc9393d44b0805b93d2899c1fe93d8b92d0b12334cc26b88c598
This checks the folder only. It is not a release and not the browser checks.

ok   fast zero-timer/zero-skip, choice height=54px (>=54), no dot count leak (true)
ok   long hint chunked into 2 announces <=200 chars
ok   1-tap choose-one right answer auto-advances in fast ("✓ Yay! Right. 1 of 8 station stops lit.")
ok   0-20 tap tiles: count=21, h=54px, submit={"number":14}
ok   maxDigits:1 renders 0-9 tiles only (10)
ok   canvas text min=18.75 CSS px (>=18)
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
manifest.json SHA-256: 7cf447aba46d3d9c91c3ae33937fc0710f746e2eae47d52b2f71ea3b4ec54248
This checks the folder only. It is not a release and not the browser checks.

ok   fast zero-timer/zero-skip, choice height=54px (>=54), no dot count leak (true)
ok   long hint chunked into 2 announces <=200 chars
ok   1-tap choose-one right answer auto-advances in fast ("✓ Yay! Right. 1 of 8 stars sorted.")
ok   0-20 tap tiles: count=21, h=54px, submit={"number":14}
ok   maxDigits:1 renders 0-9 tiles only (10)
ok   canvas text min=18.75 CSS px (>=18)
ok   boss 0/2-reload: fb===announce, "Questions finished: 2. Moon comet still glowing (0 of 2 stars).", celebrate=false, reset=(boss:0,seen:0)
ok   boss 1/2-rm: fb===announce, "Questions finished: 2. Moon comet progress: 1 of 2 stars.", celebrate=false, reset=(boss:0,seen:0)
ok   boss 1/2-mr: fb===announce, "Questions finished: 2. Moon comet progress: 1 of 2 stars.", celebrate=false, reset=(boss:0,seen:0)
ok   boss 2/2-resume: fb===announce, "Questions finished: 2. Moon comet lit up (2 of 2 stars)!", celebrate=true, reset=(boss:0,seen:0)
ok   answers-first (6x59W long prompt): ok
ok   protocol bugs=0, errors=0

no problems
```

Screenshots saved in `screens/<bundleId>/`: `choose-one-dots-1024x600.png`, `tiles-0to20-1024x600.png`, `boss-2of2-1024x600.png`, plus `boss-0of2-reload-1024x600.png` on `k-garden-seed-counter`.
