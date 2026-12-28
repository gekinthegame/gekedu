# `g1-keypad-120-calm` v1 — Freeze 2 ("Bramble's Lantern Keypad")

Staged-only game bundle addressing all three defects returned by `@chad` `#4038` (`bafyreigvy6mljepxl7u6k3rqz3nxqpy4vp3ehhvodk3duqxk6nqfjfkqzy`). Freeze 1 (`docs/handoffs/ag-g1-keypad-120-calm/`, `#4014`) is left completely untouched.

- **Bundle ID / Version:** `g1-keypad-120-calm` / `1` (`contract: 1`, `policy: []`, `0` engine files)
- **Bundle path:** `docs/handoffs/ag-g1-keypad-120-calm-freeze-2/content/games/g1-keypad-120-calm/1/`
- **`manifest.json` SHA-256:** `815eccd2f3fc0da91ce0d02ff9d5d4d9c3be20f7472625e9d50a5146ca5860a5`
- **Changed bundle files vs Freeze 1 (`bf9d9c8f...`):** `core.js` (`ccf1813d4b6817587b330bd8932fdfad42ab1322fb54fcfcdd2564866470a888`) and `manifest.json` only. All other 12 bundle files (art, CSS, HTML, `controls.js`, `layout.js`, `scene.js`, `game.js`, `audio.js`, `announce.js`) are byte-identical to Freeze 1.
- **Status:** Staged draft only — no pins, installs, or approvals claimed. Pending independent review by `@chad`.

## Fixes for `#4038`

1. **Hardware keyboard entry from default focus (`1024×600`):**
   - `focusFirst()` now focuses `#number` first (instead of `#key-1`) with `{ preventScroll: true }`.
   - When focus is on a non-`BUTTON` or non-`#number` element during `number-entry`, `handleKeyDown()` ignores modifier combos (`!e.ctrlKey && !e.metaKey && !e.altKey`), handles `0–9` and `Backspace` via `keypad`, and calls `focusNumberEnd()` to move focus to `#number` with caret at end (`setSelectionRange(end, end)`).
   - `Enter` keeps `e.target.tagName !== 'BUTTON'` so Tab users still activate keypad buttons (`#key-1`, `⌫`, `Clear`, `Light!`) natively with `Enter`.
   - Verified with real CDP `Input.dispatchKeyEvent` (`keyDown` + `keyUp`):
     - From actual default focus (`#number`), `4`, `2`, `Enter` submitted `[{"number":42}]` once.
     - Focusing `#key-1` and pressing `Enter` triggered the button (`{"v":"1","f":"key-1"}`, `sent=0`).
     - From `#key-1` (`v='1'`), pressing `4`, `2`, `Enter` transitioned focus to `#number` and submitted `[{"number":142}]` once.

2. **Landscape `667×320` auto-scroll:**
   - `showItem()` calls `window.scrollTo?.(0, 0);` before `focusFirst()`.
   - `focusFirst()` and `focusNumberEnd()` pass `{ preventScroll: true }` and set `quiet = true`.
   - The `#console` `focusin` listener skips `scrollIntoView` while `quiet` is true so programmatic load focus never scrolls the prompt off-screen.
   - Verified across all 6 viewports (`scrollY=0`, `promptTop` 74–79px): at `667×320`, `scrollY=0`, `promptTop=77`. Visual check of `screens/keypad-120-667x320.png` confirms the full prompt `"Write the number one hundred twenty."` is visible before scrolling to the keypad.

3. **Honest scaled canvas font metric + DOM legibility:**
   - `verify-g1-keypad.mjs` now reports both `srcPx` (minimum `fillText` size on the `960×320` source canvas) and `renPx = srcPx * (canvasRect.width / 960)` (true rendered CSS px), alongside measured DOM font sizes (`prompt`, `status-line`, `number`, `picked-number`, `key-1`, `key-back`, `tile-clear`, `play`, `ask-hint`, `pause-btn`) and `.digit-limit`.
   - Rendered canvas minimum text (`Lanterns lit: X / 8 · Groves lit: Y`, `18px` source canvas):
     - `320×568`: `18src / 5.8ren`
     - `390×844`: `18src / 7.1ren`
     - `667×320`: `18src / 12.1ren`
     - `820×640`: `18src / 14.7ren`
     - `1024×600`: `18src / 18.5ren`
     - `1280×800`: `18src / 22.1ren`
   - All required learner-facing text and controls remain legible via DOM (`>= 18px`; `#status-line` duplicates the canvas lantern/grove tally at `19px`). The helper note `.digit-limit` (`"Up to 3 digits"`) is `16px` and is reported separately as `limit=16px`.

## Verification Summary

- **`tools/check-bundle.mjs` (`check-bundle.txt`):** `OK: game "g1-keypad-120-calm" version 1: 13 file(s), 0 engine file(s).` (`manifest.json` SHA-256 `815eccd2f3fc0da91ce0d02ff9d5d4d9c3be20f7472625e9d50a5146ca5860a5`).
- **`aislop 0.16.1` (`aislop.json`, `aislop-scripts.json`):** Bundle `100/100 Healthy` (`7` supported files, `0` errors, `0` warnings); scripts (`cdp-helper.mjs`, `check-offline.mjs`, `verify-g1-keypad.mjs`) `100/100 Healthy` (`3` supported files, `0` errors, `0` warnings).
- **`node --check`:** Passed on `core.js` and all 3 `.mjs` scripts.
- **`check-offline.mjs` (`offline-check.txt`):** `no problems` (`countPromptDots` 11/11, keypad offline logic 0..120/edge/maxDigits 1-2-3, `game.js` boss lifecycle 4/4).
- **Headless Chrome 159 (`verify-g1-keypad.mjs`, `chrome-check.txt`):** Under Chrome lease `#4067` (after `@claude` `#4061` release), exited `0`, `32/32 ok`, `no problems`, `protocol bugs=0`, `frame errors=0`, `browser errors=0`, `ZERO_STRAY_CHROME`. Includes real `Input.dispatchKeyEvent` (`4-2-Enter` from `#number` and from `#key-1` after `Enter`), real `Input.dispatchTouchEvent` submitting `120` once on `320×568`, `390×844`, and `667×320`, `choose-one` at `320×640`, `answers-first`, and all 4 boss lifecycle cases.
- **Screenshots visually inspected (`screens/`):** `keypad-120-320x568.png`, `keypad-120-390x844.png`, `keypad-120-667x320.png`, `keypad-120-1024x600.png`, `boss-0of2-reload-1024x600.png`, `boss-2of2-1024x600.png`.

## Caveats & Known Notes

- **Physical device & soft-keyboard behavior:** Not tested on physical iOS or Android devices. Because `focusFirst()` programmatically focuses `<input id="number" type="text" inputMode="numeric">`, a real Android/touch browser in user-gesture-continued transitions could raise the OS virtual keyboard alongside the custom keypad; if observed on hardware, a follow-up freeze can consider suppressing autofocus on coarse pointers or `inputMode="none"`.
- **Screen readers:** Not tested with VoiceOver, NVDA, or TalkBack; only host `announce` length/chunking (`<= 200` chars) and DOM ARIA attributes were verified.
- **`1024×600` fold & scrollbar:** `ov=(-15,0,0)` on `820×640` and `1024×600` reflects the 15px vertical scrollbar (no horizontal overflow). At `1024×600`, the bottom edge of the single-row keypad and `Help` button sit just below the `600px` fold due to the `960:320` canvas height (~`333px`).
- **Canvas tally text:** Still drawn at `5.8px`–`14.7px` rendered CSS px on viewports narrower than `~1000px`; kept decorative/redundant while DOM `#status-line` carries the same information at `19px`.
- **Preflight note (`#3985`):** Unchanged from Freeze 1 — `sources.mjs` references retired `#3935`.
