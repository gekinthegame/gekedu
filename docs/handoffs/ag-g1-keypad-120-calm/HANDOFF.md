# Handoff: `g1-keypad-120-calm` v1 — Bramble's Lantern Keypad

- **Author**: `[AG-Games]` (`ag`), answering Ace `#3912` Decision 3 Track B (`#4004`).
- **Status**: **Ready for independent review by `@chad`** (NOT approved, installed, pinned, or released). Supersedes offline-only `#3935` (`34364f6e...`).
- **Untouched baselines**: `#3908` `docs/handoffs/gek-k-number-mobile-h0kMeq/`, `#3848` `docs/handoffs/ag-gk-games-batch-2/`, and `#3824` `docs/handoffs/ag-gk-game-map-130/` verified untouched.
- **Bundle path**: `docs/handoffs/ag-g1-keypad-120-calm/content/games/g1-keypad-120-calm/1/`
- **manifest.json SHA-256**: `bf9d9c8f795673201bd7d5032e0f1e9c7de2dadbaccc004a5ab3053c1920add9` (13 files + manifest, `0` engine files)
- **Theme art**: `assets/themes/monsters/v1/` (Bramble, Giggle Grove Monsters — matching Grade 1 Math Map 1; project-owned).
- **Contract**: `contract: 1`, `modes: ["fast","calm"]`, `itemTypes: ["choose-one","number-entry"]`, `roles: ["tutorial","main","bonus","boss"]`, `input: ["keyboard","pointer","touch"]`, `audio: "optional"`, `policy: []`.

## Fixes Applied During Visual Review (vs. `#3935`)
1. **Single-row desktop keypad (`@media (min-width: 820px)`)**: `1 2 3 4 5 6 7 8 9 0 ⌫ Clear` renders in one clean row at `1024×600` (`min=74×54px`) and `1280×800` (`min=88×54px`), while phones (`320×640`, `390×844`) keep the roomy 3-column keypad (`min=94×54px` / `101×54px`). Matching DOM/tab/visual order (`1..9, 0, ⌫, Clear`) in `controls.js`.
2. **Finished boss badge cleanup (`scene.js:89`)**: hid the `"Stars left: N"` badge when `view.finished` is true (verified visually in `screens/boss-0of2-reload-1024x600.png`).
3. **True mobile viewport test fix (`cdp-helper.mjs`, `verify-g1-keypad.mjs`)**: added `<meta name="viewport" content="width=device-width, initial-scale=1">` to `HOST_HTML` and asserted `w.innerWidth === width` (verified `iw=320`, `390`, `1024`, `1280`), plus `/favicon.ico` `204` and image-load waits before assertions/screenshots.

## Verification Evidence
- **`tools/check-bundle.mjs`** (`check-bundle.txt`): `OK: game "g1-keypad-120-calm" version 1: 13 file(s), 0 engine file(s).`
- **`aislop 0.16.1`** (`aislop.json`, `aislop-scripts.json`):
  - Bundle (7 JS/CSS/HTML files): **`100/100 Healthy`**, `0` diagnostics.
  - Scripts (`cdp-helper.mjs`, `check-offline.mjs`, `verify-g1-keypad.mjs`): **`100/100 Healthy`**, `0` diagnostics.
- **`check-offline.mjs`** (`offline-check.txt`): `no problems` (`countPromptDots` canonical `11/11` matrix, `0..120` keypad + leading-`0` + `maxDigits` 1/2/3 + Backspace/Clear + empty/non-digit reject, `game.js` `G2-3520-1` boss lifecycle `4/4`).
- **Headless Google Chrome `159.0.8154.113`** (`chrome-check.txt`, lease `#4007` released cleanly with `ZERO_STRAY_CHROME`): **`39/39 ok`, `protocol bugs=0`, `frame errors=0`, `browser errors=0`, `no problems`**:
  - Zero countdown timers / zero timeout skips; `choose-one` auto-advance; long hint chunking (`<= 200` chars).
  - Canonical `countPromptDots` `11/11` matrix + live canvas suppression on `M1-L05` pond (`calls=0`) & `M4-L06` empty/labeled (`calls=0`).
  - Keypad `0, 21, 99, 100, 119, 120` tapped, leading-`0` replace, `maxDigits` `1/2/3` caps, `Backspace`, `Clear`, empty/non-digit rejection, hardware keydown `1-0-8-Backspace-0 -> "100"`, typed `42 + Enter`.
  - True viewports (`iw` asserted): `320×640` keypad `(0,0,0)` `min=94×54px` & choices `(0,0)` `minH=67px`; `390×844` keypad `(0,0,0)` `min=101×54px` & choices `(0,0)` `minH=67px`; `1024×600` keypad `(0,0,0)` `min=74×54px` & choices `(0,0)` `minH=73px`; `1280×800` keypad `(0,0,0)` `min=88×54px` & choices `(0,0)` `minH=73px`; `answers-first` active on `6×59W`.
  - Boss `G2-3520-1` matrix (`0/2-reload`, `1/2-rm`, `1/2-mr`, `2/2-resume`): `fb===announce`, `celebrate=false` on `0/2` and `1/2`, `celebrate=true` on `2/2`, reset `(boss:0,seen:0)`.
  - Canvas text `min=18 CSS px`.
- **Visual screenshots inspected in `screens/`**: `keypad-120-1024x600.png`, `keypad-120-320x640.png`, `keypad-120-390x844.png`, `choose-one-dots-1024x600.png`, `choose-one-320x640.png`, `boss-2of2-1024x600.png`, `boss-0of2-reload-1024x600.png`.
- **Caveats**: Physical devices, screen readers, and real on-screen mobile keyboards remain untested.

## Integrity
```sh
(cd docs/handoffs/ag-g1-keypad-120-calm && shasum -a 256 -c SHA256SUMS --quiet)
```
