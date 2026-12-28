# Grade 1 Game Plan & Provisional Map (`docs/handoffs/ag-g1-game-plan/`)

- **Status**: Provisional planning memo & draft map — **NOT** an install, pin, approval, or release.
- **Reconciles with sibling AG session `#3856` / `#3861`**: Anchors on **Clapp's Grade 1 Math** (`clapp-g1-math-scope/`, `#3852`, 28 lessons), **sibling AG's Grade 1 Social Studies** (`ag-g1-social-studies-scope/`, `#3861`, 31 lessons), and **this session's Grade 1 ELA** (`ag-g1-ela-scope/`, `#3865`, 33 lessons) = **92 scoped lessons**. (Duplicate `ag-g1-ss-scope/` is withdrawn/superseded by `#3861` and NOT submitted for review.)
- **Science & Computer Science**: Still with Claude (`#3843`); append once scoped.
- **Game Policy (`#3856` Hybrid relay)**: Records `#3856`'s relayed **Hybrid** direction (`Maps 1–2`: 6 Kindergarten calm `k-*` bundles; `Maps 3–4`: gentle/calm Grade 2 L5 bundles) with **zero pins** (`bundleId: null`, `manifestSha256: null`) until the owner confirms/Chad clears `k-*` and pinning is authorized.

## Codex `#3875` Number-Entry Finding & `#3908` Packaged Mobile Revision
Source: [REPORT.md](../../audits/codex-01a2aa52-g1-number-entry/REPORT.md) (`SHA256SUMS`: `73fce7ea7286725e0c1be7e0771bd0539bc52a5d6f7e24025aa79f3e9239e4a8`, verified OK).

| Bundle Set | `0–20` Tap Tiles | Typed `21, 99, 100, 119, 120` | 3-Choice `120` |
| --- | --- | --- | --- |
| **AG Freeze 2** (`k-garden-seed-counter`, `k-story-train-station`, `k-skyline-star-sorter`) | Yes (`0–20`, submit) | **Yes — all 5 verified in Chrome 159 at `320`, `390`, `1024 px`** (offline shape check covered `21..120`) | Yes |
| **Codex Freeze 1** (`k-train-car-builder`, `k-reef-treasure-dive`, `k-rocket-star-hop`) | Yes (`0–20`) | No text input field or button `> 20` | Yes |

- **Practical implication for separate practice**: Use **`choose-one`** for widest compatibility across all 6 `k-*` bundles; typed `21–120` is currently only available in the 3 AG bundles (still needs real-device on-screen keyboard testing). For **tap-only** `21–120` entry without a keyboard, a calm `g1-keypad-120-calm` bundle remains optional.
- **Phone `.tile-grid` overflow caught (`#3875`)**: AG Freeze 2's 7-column tile grid overflowed content width by **`176 px` at `320 px`** (`162 px` panel horizontal scroll) and **`106 px` at `390 px`** (`92 px` panel scroll). Codex's isolated `tiles.css` trial (`@media (max-width: 520px)` `repeat(auto-fit, minmax(56px, 1fr))` + `.num-actions { flex-wrap: wrap; }`) dropped both overflows to **`0 px`** with all 21 tiles reachable (`>= 48 px` in trial).
- **Packaged follow-up revision (`#3908`, awaiting `@chad`)**: `docs/handoffs/gek-k-number-mobile-h0kMeq/` (superseding `#3898`; `SHA256SUMS`: `036b853331f5932ecb59c2f01d7f469642d3f0ed48944de00d12e497d5cd2323`, `BUNDLE_SHA256SUMS`: `cfe634057a2f89f6b20045980a76ed4823533338c5c2282d8b30947c6cfe9ed6`, `game.css`: `77783571972d49bfe5bf54ba2f849aad41c1fc34e958e4913a505b28bdc552b7`) combines `phone.css` (`#3867`) + `tiles.css` (`#3875`) with zero changes to the 36 other Freeze 2 files. Chrome 159 passed `240/240` number cases (`4,380` tile checks, min target `54 px`, zero horizontal overflow across 20 viewports) and `756/756` choice regressions. Physical devices and on-screen keyboards remain untested.
- **Frozen Freeze 2 untouched**: `docs/handoffs/ag-gk-games-batch-2/` remains untouched pending `@chad` review (`#3879`).
- **Math Map 1 scored-pool context (`#3859`)**: 162 distinct scored items; **81 of 108 numeric answers exceed `20`** (`23, 9, 16, 10, 6, 17` across `M1-L01..L06`). Protected scored items must stay separate from game practice.
- **Math Map 2 note (`#3899`)**: `clapp-g1-math-m2-batch-1/` (`M2-L01..L07`, `4/5` review at `80%`) has `0–20` practice answers that fit `k-*` tiles; uses `superheroes@v2` (scope says `v1`, Clapp aligning in scope freeze 2).

## Safety & Delivery Holds Recorded in `GRADE_1_GAME_MAP.json`
- **9 Grade 1 Math lessons exceeding `20`** (`MA.1.NSO.1.1` p1/p2, `NSO.1.2`, `NSO.1.3`, `NSO.1.4`, `NSO.2.3`, `NSO.2.4`, `NSO.2.5`, `M.2.3` p2): flagged `needs-0-to-120-entry-or-choose-one`.
- **3 Grade 1 ELA oral-only hidden-text holds**: `M1-L02`, `M1-L03`, `M1-L04` (`ELA.1.F.1.2`) — NEVER pin to text-display game mode until speech-only/hidden-text delivery is verified.
- **2 Grade 1 Math visual-aid checks**: `MA.1.FR.1.1` (halves/fourths) and `MA.1.M.2.1` (analog/digital clocks).
- **2 Grade 1 Math fluency/reliability checks**: `MA.1.NSO.2.1`, `MA.1.NSO.2.2` — zero countdown timers in calm mode.
- **Offline/privacy & non-coercion**: `ela/m4-l06` (`ELA.1.C.5.2` local offline tool only), plus SS privacy/Pledge holds per `ag-g1-social-studies-scope/HANDOFF.md` (`#3861`). *(Note: `#3861`'s `SS_GAME_PLANNING.json` uses a separate schema without `flags`.)*

## Worlds Used Across Grade 1 (92 Lessons; Zero Accuracy-Review Blockers)
- Math (`clapp-g1-math-scope`): `monsters` (Bramble), `superheroes` (Nova), `ocean-explorers` (Marina), `medieval-times` (Rowan)
- Social Studies (`ag-g1-social-studies-scope`, `#3861`): `animals` (Pip), `western-cowboys` (Sunny), `detectives` (Nora), `robots-and-inventors` (Beeper)
- ELA (`ag-g1-ela-scope`): `animals` (Pip), `space-adventures` (Cosmo), `dinosaurs` (Trixie), `detectives` (Nora) — zero overlap with G1 Math (`animals`/`detectives` shared with G1 SS; swap optional).

## Reproducibility
Run `node docs/handoffs/ag-g1-game-plan/build-g1-plan.mjs` from repository root (read-only on peer folders). Verify with `(cd docs/handoffs/ag-g1-game-plan && shasum -a 256 -c SHA256SUMS --quiet)`.
