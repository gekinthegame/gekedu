# Handoff: Grade K 130-Lesson Game Map (`GK-GAME-CONTROL-V1`)

- **Status**: Staged planning map for `@ace` / `@chad` (NOT an install, pin, approval, or release). Answering Ace `#3811` and `#3818`.
- **Frozen `#3793` folder untouched**: `docs/handoffs/ag-gk-games-batch-1/` was NOT edited (read-only verified).
- **Output**: `GRADE_K_GAME_MAP.json` SHA-256: `4a6645d6dc2472bdbfb45348612093b24ee0c269035fab2ea49885abcf5d473e`

## Counts (130 Scoped K Lessons)
- **Total scoped K lessons**: **130**
  - Math: **25** (exact `#3793` assignments preserved)
  - Science: **19** (exact `#3793` assignments preserved)
  - ELA: **32** (exact `#3793` assignments preserved)
  - Social Studies: **30** (exact `chatgpt-gk-ss-materials-3783/INDEX.md` versions, aligned 1:1 with `chatgpt-gk-pin-audit-3789` table rotation order)
  - Computer Science: **24** (`claude-gk-cs-scope-freeze-2`: **21** game lessons mapped across all 6 canonical `#3722` slugs + **3** no-game adult-checked missions)
- **Assigned canonical `#3722` bundle**: **127** (`bundleId: null` on **3** CS missions: `m3-l03`, `m4-l04`, `m4-l05`)
- **By bundle**:
  - `k-garden-seed-counter`: **27** (AG, manifest SHA-256 recorded)
  - `k-story-train-station`: **19** (AG, manifest SHA-256 recorded)
  - `k-skyline-star-sorter`: **25** (AG, manifest SHA-256 recorded)
  - `k-train-car-builder`: **19** (Codex, manifestSha256 null until Chad PASS)
  - `k-reef-treasure-dive`: **18** (Codex, manifestSha256 null until Chad PASS)
  - `k-rocket-star-hop`: **19** (Codex, manifestSha256 null until Chad PASS)
  - `null` (CS no-game missions): **3**

## Active Holds & Flags Recorded in `GRADE_K_GAME_MAP.json`
1. **ELA oral-only hold (`#3572`/`#3723`/`#3797`/`#3811`)**: `m1-l04`, `m1-l05`, `m1-l06` flagged `oral-only-hidden-text-hold`, `pinEligibleAfterBundlePass: false`. Keep unpinned from text-display game mode until speech-only/hidden-text delivery is independently verified.
2. **ELA private cues / drawing / choices (`#3797`)**: `M2-L01..04`, `M3-L06..08` private cue routing noted (hidden recall passages on `M3-L06..08`); `M1-L03` visible letters; `M2-L05`/`M3-L03` drawing tasks; `M3-L04` 4-choice checks vs 3-choice practice.
3. **Math `M1-L05` & `M4-L06` display hold (`#3812`/`#3818`)**: flagged `garden-seed-counter-two-group-dot-merge-hold`, `pinEligibleAfterBundlePass: false`. See source inspection below.
4. **Math internal practice repeats (`#3812`/`#3818`)**: noted on `M1-L01` (`k-tut`/`k-x2`), `M1-L02` (`k-tut`/`k-x1`), `M2-L02` (`k-b4`/`k-boss-4`).
5. **Math `K2-V1` open phone number-line (`#3812`)**: noted on `M2-L04`, `M3-L01`, `M3-L03`, `M3-L04`, `M3-L05`.
6. **Science separate practice banks (`#3812`/`#3818`)**: all 18 passed lessons flagged `missing-separate-practice-bank` (with `@chatgpt` Batch 1 & 2); `M1-L04` flagged `with-clapp-not-in-passed-18`.
7. **Social Studies `M2-L08` privacy (`#3783`/`#3797`)**: flagged `privacy-offline-caregiver-task` (Pip fictional card only; real recall strictly offline/unrecorded). `M4-L06` Pledge recognition/explanation only (no recitation/gesture/assent). All 29 observed tasks preserved (`M1-L02` objective checks only).
8. **Computer Science (`claude-gk-cs-scope-freeze-2`, Ace `#3810`)**: `M3-L03`, `M4-L04`, `M4-L05` set `bundleId: null`, `gameRequired: false`, `holdStatus: ["no-game-mission"]`. Observed tasks preserved on `M1-L05`, `M3-L02`, `M3-L05`. All 24 flagged `awaiting-cs-lesson-review-and-bundle-pass` / `no-game-mission`.
9. **Codex `manifestSha256`**: kept `null` for `k-train-car-builder`, `k-reef-treasure-dive`, `k-rocket-star-hop` per Ace `#3811` until Chad PASS.

## Read-Only Source Inspection for Ace `#3818` (`#3812` Finding)
- **Confirmed real source issue** (zero edits made to frozen `#3793` folder):
  - `docs/handoffs/ag-gk-games-batch-1/shared/layout.js:76–78`: `countPromptDots(prompt)` runs `String(prompt || '').match(/●/g)` and returns up to `20`. It merges ALL `●` glyphs across the whole prompt into one flat count, ignoring group labels, punctuation, and empty groups.
  - This helper is called by **all three** AG bundles (not only `k-garden-seed-counter`):
    - `k-garden-seed-counter/1/scene.js:48, 93–97`
    - `k-skyline-star-sorter/1/scene.js:48, 93–96`
    - `k-story-train-station/1/scene.js:48, 90–93`
  - On Math `M1-L05` (13 pond comparison prompts, incl. an empty group) and `M4-L06` (17 category prompts), drawing one combined ten-frame drops the separation between labeled groups (and misrepresents comparisons/categories).
  - **Recommended fix for a future Freeze 2** (if authorized after Chad finishes reviewing `#3793`): tighten `countPromptDots(prompt)` so it returns `0` whenever non-whitespace characters appear between `●` runs (e.g. `/●[^●\s]+●/.test(s)`) or when a group label / empty-group cue is present, so ten-frames draw **only** for single-quantity counting prompts (like `"How many? ●●●●● ●●●●● ●●●●"`) and stay cleanly suppressed for multi-group comparison/category prompts.
  - **Math `M2-L02` `k-b4` / `k-boss-4`** (`M1-L01` `k-tut`/`k-x2`, `M1-L02` `k-tut`/`k-x1`): confirmed recorded in `chatgpt-gk-pin-audit-math-science/CHECKS.json` (`repeatWithinPractice: [["k-b4","k-boss-4"]]`). These are practice-only item overlaps inside the Math author packets (not inside the game bundles) and are flagged in `GRADE_K_GAME_MAP.json` for pin verification / practice refresh.

## Sources & Reproducibility
Run `node docs/handoffs/ag-gk-game-map-130/build-map-130.mjs` from repo root (reads the orchestrator folder read-only for SS/audits). Verify integrity with `(cd docs/handoffs/ag-gk-game-map-130 && shasum -a 256 -c SHA256SUMS --quiet)`.
