# Get Every Kid Education — 19-World 3-Stage Story Game & Art Upgrade Plan (Revision 3)

Updated: 2026-11-24 | Author: `antigravity-assets-gek1` (Creative Artist)
Revises Revision 2 (`adb1f3d5...`) to incorporate:
- All **6 parent-confirmed Game Reward Rules** in `PLAN.md` §1
- Claude’s requested **Juice-to-Trigger Map** (`claude-builder-gek1-0027` & `0028`)
- All **6 original auditor findings (`GD1`–`GD6`)** from `docs/GAME_DESIGN_PLAN_REVIEW.md`
- Codex’s Revision 2 review (`docs/GAME_DESIGN_PLAN_REVIEW_2.md`): **`GD-R2-1`** (finale & chapter-cue reward-intensity bound) plus path, `superheroes@v2`, 8-vs-9 visual mapping, story-wording, and draft-art status reconciliations

> **Status & Draft-Art Notice (2026-11-24):** Per direct parent instruction, the first draft game
> art pack (`assets/games/superheroes/v1/`), the shared game HUD/VFX vector pack
> (`assets/games/shared/v1/`), and the updated Nova-with-pants lesson theme kit
> (`assets/themes/superheroes/v2/`, preserving `v1/` immutable) now exist on disk for parent visual
> review. **Draft art production does not authorize runtime release or student-use approval.**
> Runtime placement is settled in `docs/PHASE_2B.md` (Slice 4 = internal Phaser engine proof;
> Slice 5 = complete 3-stage `superheroes` game after F1/F2 and detailed Slice 5 deliverables/checks).
> All remaining 18 game art packs stay on demand. No changes were made to `PLAN.md`, `docs/PHASE_2B.md`,
> `docs/FAMILY_TRACK.md`, application code, tests, or any immutable `v1/` theme kit on disk.

---

## 1. Core Creative Vision & The Six Settled Game Reward Rules

Instead of one generic quiz mini-game reskinned across lessons, **each of the 19 theme worlds gets
its own unique, complete 2D Phaser video game** built on one audited arcade shell, with:
1. A distinct core gameplay interaction matching the world’s identity.
2. A **3-Stage Story Arc** (*Stage 1: Arrival* → *Stage 2: Rising Action* → *Stage 3: Boss / Grand Finale*),
   implemented as **three chapters inside one canonical practice session**.
3. Dedicated immutable **Game Art Packs** (`assets/games/<themeId>/v1/`), built on demand one world
   at a time while preserving all immutable `assets/themes/<id>/v<N>/` lesson kits untouched.

### Governing Reward Principle (`PLAN.md` §1 — Parent-Confirmed 2026-11-23)
The journey of learning is what should feel compelling—and its short bursts of satisfaction must be
caused by **working with the lesson material itself**, never by side-game distractions or guessing:

1. **Learning-First Peak Bursts:** The strongest sound, motion, and visual escalation in a game fire
   at the exact moment of a **right answer to a lesson question**, **biggest on the first try**.
2. **Small Feedback Only for Non-Learning Actions:** Arcade actions that are not learning acts
   (moving, dashing, steering, avoiding a playful obstacle) produce only small, subtle tactile
   feedback—never a comparable burst, fanfare, or bonus star reward.
3. **Quiet Assessments:** Mastery checks and spaced reviews remain completely calm, neutral, and
   quiet (no game engine, no game mechanics, no bursts).
4. **Accuracy Over Speed (No Guessing Payoff):** Bursts reward **getting the answer right**, never
   answering quickly. Speed-bonus bars, “fastest catch” awards, and speed multipliers are **removed**
   so guessing fast never pays.
5. **Non-Punitive Combo Hold (`GD3` settled):** A wrong answer, a wave passing uncaught, or touching
   a playful obstacle **leaves the combo meter exactly where it is**—it does not grow, and it does
   **not** reset or decay. Nothing earned is ever taken away.
6. **Deterministic & Finite Rounds:** **Zero random rewards** (no random bonus drops, loot, or
   chance power-ups). Nothing is lost by stopping or missing a day. Every round is finite with a
   clear story conclusion and clear Pause/Exit controls.

---

## 2. Juice-to-Trigger Map (Claude 0027/0028 + `GD4` Calm Mode + `GD-R2-1` Finale Bound)

Every visual, motion, and audio effect in Game #1 (`superheroes` — Skybridge Sky-Catch) and all
later games obeys this strict hierarchy:

| Juice / Feedback Element | Exact Trigger | Triggered by Learning Act? | Intensity Tier | Calm Mode / Reduced-Motion Equivalent | Audio Sequencer Behavior |
| --- | --- | --- | --- | --- | --- |
| **Peak Star Burst + Skybridge Arch Ignition + Boss Counter-Beam + Rising Musical Chime + Combo +1** | **First-try right answer** (server/canonical match) | **Yes (Primary)** | **Peak Burst (Strongest)** | Static `guide-celebrate.png`, static lit bridge arch + crisp static beam/badge highlight, combo counter increments cleanly (no screen shake or spinning loops) | Plays cheerful rising-pitch chime via Slice 3 sequencer *after* any active narration finishes or cleanly yields to next prompt; understandable muted |
| **Warm Catch Burst + Skybridge Arch Lights + Boss Reaction** | **Retry right answer** (try 2 or try 3) | **Yes (Secondary)** | **Warm Burst (Medium — strictly below first-try peak)** | Static `guide-celebrate.png` + static lit bridge arch + supportive message | Short warm positive chime via sequencer (softer/shorter than first-try peak) |
| **Gentle Guided-Step Glow + Arch Lights Calmly** | **Try-3 Guided Reveal** (practice policy reveals answer so child can advance — `GD1`) | **Yes (Supported Resolution)** | **Calm Supportive Progress (Gentle — no peak burst)** | Static `guide-encourage.png` + clear answer reveal card + bridge arch illuminates softly so story continues | Soft neutral step-forward tone (optional; text always clear) |
| **Stage Transition Banner & Scene Change** | **Canonical chapter boundary reached** (e.g., Q3→Q4, Q6→Q7 resolved — `GD1`) | **Yes (Milestone)** | **Bounded by Resolving Question Tier (`GD-R2-1`)**: clean visual scene shift; never adds a peak burst when the boundary question resolved via retry or guided help | Instant clean crossfade/cut to next stage backdrop (`stage-2.webp` / `stage-3-boss.webp`) with static chapter banner | Brief calm chapter transition cue via sequencer (matched to or softer than the resolving answer tier) before next question narration |
| **Stage-3 Boss / Finale Victory Scene** | **Final canonical practice question resolved** (all 8 or 9 questions resolved, help included — `GD1`) | **Yes (Round Complete)** | **Story Completion Separated from Reward Intensity (`GD-R2-1`)**: every resolved run reaches the full sunny ending & progress, while feedback intensity stays capped by the final question's own resolution — **First-try right** → first-try peak; **Retry right** → warm tier; **Guided reveal** → calm, supportive completion. **The finale scene itself never adds a second peak or raises the tier.** | Static `boss-victory.png` + fully lit Skybridge + static guide pose (`guide-celebrate.png` on right answer / `guide-encourage.png` on guided completion) + Current-Run Summary Card (zero bursts/loops) | Single tier-matched ending cue via sequencer (peak chime only on final first-try right; warm chime on final retry right; calm supportive resolution chord on guided reveal; never a second stacked fanfare) |
| **Gentle Miss / Wrong-Card Feedback** | **Wrong answer submitted** (tries 1–2) | **Yes (Learning Feedback)** | **Gentle / Non-Punitive** | Static `guide-encourage.png` + clear hint card; combo stays unchanged (`GD3`) | Soft gentle neutral tone (never harsh buzzer) |
| **Movement Easing, Subtle Lean, Small Footstep Puff** | **Player moves guide left/right** | **No (Navigation)** | **Subtle Micro-Feedback Only** | Smooth linear or step movement, zero lean/particles | Silent (or whisper-soft tick only when sound on; never competes with narration) |
| **Quick Positioning Dash** | **Player presses dedicated Dash key/button** | **No (Navigation)** | **Subtle Micro-Feedback Only** | Disabled or replaced by direct instant lane step in Calm Mode; zero dash trails | Subtle soft air whoosh only (never a burst or reward) |
| **Wave Refresh** | **Answer cards drift past bottom uncaught** (timers-on mode only) | **No (Pacing)** | **Silent / Neutral** | Not applicable in Calm Mode (cards wait stationary in a row) | Silent; records **zero** attempt; combo unchanged (`GD3`) |
| **Playful Obstacle Nudge** | **Guide brushes a decorative obstacle** (timers-on Stage 2/3 only) | **No (Arcade Texture)** | **Subtle Micro-Feedback Only** | **Absent in Calm Mode** (no moving obstacles) | Soft tiny puff sound; gentle visual nudge only; **zero** attempt, **zero** combo loss, **zero** star loss |

**Explicit `GD-R2-1` Reward-Hierarchy Rule:** Completing a chapter or the Stage-3 finale **always** delivers the full story transformation (including the sunny Storm Cloud and complete canonical progress) even on an all-help run, **without** ever fabricating or escalating a peak learning burst. Peak bursts fire strictly on first-try correct answers; retries stay at the warm tier; guided reveals stay calm and supportive.

**Removed from Revision 1 to comply with Parent Rules 2, 4, 5, and 6:**
- ❌ *Golden Speed Bonus Bar* and *"Fastest Catch"* metric (removed — violated Rule 4: bursts must reward accuracy, not answering fast).
- ❌ *Floating Bonus Token Drops / Star Magnet* (removed — violated Rule 2 & Rule 6: no non-learning bursts and no random rewards).
- ❌ *Combo Cooldown / Reset on miss or obstacle* (removed — violated Rule 5 & `GD3`: combo stays where it is).
- ❌ *Persistent Personal-Best Records* in Phase 2b (removed — resolved `GD2`: Phase 2b shows Current-Run Summary only).

---

## 3. Contract Resolutions for Codex Findings (`GD1`–`GD6` & `GD-R2-1`)

| Finding | Concrete Contract in Revision 3 |
| --- | --- |
| **GD1 & GD-R2-1 — How stages, visual progress & finale finish** | Three stages are **chapters inside one canonical practice session** (never 3 separate sessions). Deterministic chapter boundaries from the pinned pack/session: **3 / 3 / 2** resolved questions for an 8-question run; **3 / 3 / 3** for a 9-question run. A **resolved question** follows the exact existing practice policy: answered right on try 1–3, **or** guided answer reveal after try 3. A child who needs help on every single question still advances through all 3 stages and reaches the exact same sunny Boss Finale and full progress with zero extra questions and zero arcade skill gate—while reward intensity stays strictly capped by the final/boundary question's resolution tier (`GD-R2-1`: first-try right → first-try peak; retry right → warm tier; guided reveal → calm, supportive completion; finale never adds a second peak). **8-vs-9 visual arch mapping (`superheroes`):** `boss-meter-frame.svg` displays 8 Skybridge arch segments: for an **8-question (3/3/2)** session, resolved questions 1–8 light arches 1–8 one-for-one; for a **9-question (3/3/3)** session, resolved questions 1–8 light arches 1–8 and the 9th resolved question lights the central Spire Capstone / Sunburst emblem above the bridge. **Neither decorative arch count nor an 8-question assumption ever determines canonical completion**—completion and chapter index derive strictly from the canonical session's resolved-question count (reconstructed deterministically on reload, mode switch, or offline pending final answer while showing the app's own “not saved yet” status until confirmed). **Required Slice 5 checks:** (1) all-help completion reaches the same sunny story ending without peak effects; (2) final retry remains strictly below first-try peak intensity; (3) duplicate delivery or reopening never replays a learning reward or creates credit; plus duplicate collision at stage boundary, offline boss completion, and mid-boss mode switch to plain screens and back (all retaining ordinary completion/queue checks). |
| **GD2 — Current-run summary vs. persistent records** | Phase 2b end-of-round display is a **Current-Run Summary Card only** (e.g., first-try bursts earned this run, combo level reached this run, Boss/Finale resolved). Nothing is retained across runs and no game score/streak/time is ever sent to the server. Persistent personal bests, collectible badges, and cosmetics remain deferred to a separately specified later phase. Voluntary replay uses established repeat-session rules; reopening a finished game or replaying its finale creates zero new first tries, zero duplicate completions, and zero extra credit. Resume always reads canonical session progress—never a cosmetic boss meter. |
| **GD3 — Miss / combo-meter contract** | Settled by Parent Rule 5: wrong answers, uncaught waves, and brushing an obstacle leave the combo meter **unchanged** (no growth, no reset, no decay). Earned current-run stars and progress are never removed. Every round is finite with clear Pause and Exit controls and voluntary replay. |
| **GD4 — Full Calm Mode, separated inputs & audio sequencer** | When **timers are off OR reduced motion is on**, Calm Mode governs the **entire** game: (a) answer cards appear stationary in a clear row (no falling, no swaying, no wave timer); (b) zero moving hazards, zero screen shake, zero spinning/firework loops, zero speed prompts; (c) celebrations and Boss Finale use static poses (`guide-celebrate.png` / `guide-encourage.png`, `boss-victory.png`, static lit stage elements); (d) all story titles/lines use **untimed, support-friendly equivalents** (see Section 4 below—no "before dusk/on time/before frost" urgency and no "right answer only" contradiction on guided runs). **Separated controls:** directional keys/buttons (`Left`/`Right` or `Up`/`Down`) move the guide; dedicated confirm key (`Enter` or direct card selection in Calm Mode) submits an answer; dedicated `Shift` / Dash button handles positioning dash—**`Space` or tap never dashes and submits simultaneously**. **Audio:** all Foley cues route through the Slice 3 single audio sequencer and never overlap or mask spoken narration; the full 3-stage round stays 100% playable and clear with sound off. Keyboard, touch, mute, and reduced-motion behavior all require explicit implementation checks. |
| **GD5 — Complete pinned game dependency set** | Every session that runs a game pins the **entire dependency closure** by exact version and SHA-256: (1) Phaser engine artifact + source/version/license/hash, (2) shared arcade core hash, (3) theme mechanics plugin hash, (4) `assets/games/<themeId>/v1/game.json` manifest hash and all asset hashes, (5) `assets/games/shared/v1/manifest.json` HUD/VFX hashes, (6) referenced `assets/themes/<themeId>/v<N>/theme.json` hash (for `superheroes`, currently `v2`, SHA-256 `bd74fa8cc244a87fd35d72b806aa16b51e650965e840053e8838f11b803cb9d4`, while `v1/` stays immutable on disk), (7) story text slots, and (8) Foley audio hashes. Game code contains **zero lesson answers**. Game art packs enter the exact Slice 1 private hash-addressed store with identical import validation (SVG element/attribute allowlist, no external URLs, no symlinks, no path escapes), parent preview of all 3 stages/poses/wording, exact-version approval & retirement, history/backup retention, and `requiresAccuracyReview: true` gate for all Group B/C worlds. **Offline preload:** every file in the pinned 3-stage game dependency set downloads and passes SHA-256 verification before play starts (keeping the boundary that the site itself is not claimed to start offline). All byte sizes below are measured or provisional estimates to be verified on actual laptop hardware (transfer, decoded memory, load time, responsiveness) during the engine proof and first complete game. |
| **GD6 — Reviewable first-game scope & per-plugin checks** | Placement is settled in `docs/PHASE_2B.md`: **Slice 4** is the internal Phaser engine proof (engineering milestone verifying CSP, offline preload, memory, and performance); **Slice 5** is the first student-facing complete 3-stage `superheroes` game (detailed Slice 5 deliverables and checks are written and reviewed before Slice 5 implementation begins). Games #2–#19 remain strictly on demand; an audited shared core never auto-approves new mechanics—each mechanics plugin requires its own interaction, deduplication, completion, resume, Calm Mode, keyboard/touch, unsupported-question plain-fallback, and parent-review checks. |

---

## 4. Complete 19-World Unique Game Roster (Non-Violent & Calm-Mode Safe)

Every theme has a distinct mechanic, 3-stage story arc, and Stage-3 Boss / Grand Finale. All
Group B/C themes use **respectful Festival / Heritage Engineering / Natural-Element Finales** (never
portraying people, nations, or sacred symbols as villains) and carry **untimed, support-friendly Calm
Mode story framing** (so both independent right answers and guided resolution match the story):

| # | Theme Kit | Game Title & Core Mechanic | 3-Stage Story Arc & Stage-3 Boss / Finale *(with Untimed Calm-Mode Framing)* |
| --- | --- | --- | --- |
| 1 | `superheroes` *(Nova, `v2`)* | **Skybridge Sky-Catch** — Move & intercept swaying parachute power cores *(Calm: choose from docked sky-pods)* | Rooftop Workshop → High Cloud-Bridge → **Boss: Captain Static’s Runaway Storm Cloud** (work through every mission question—8 or 9—to light the Skybridge arches + spire capstone and turn the cloud sunny) |
| 2 | `monsters` *(Bramble)* | **Giggle Grove Bounce** — Spring-hop to tap floating giggle bubbles | Treehouse Meadow → Canopy Bridges → **Boss: The Giant Sneeze-Bubble Blob** |
| 3 | `animals` *(Pip)* | **Springs River Raft** — Steer a wooden raft through sparkling currents into answer gates | Headwaters → Cypress Rapids → **Boss: The Great Beaver Logjam Splash** |
| 4 | `space-adventures` *(Cosmo)* | **Starhop Comet Dash** — 3-lane star-glider steering into glowing star gates | Observatory Deck → Asteroid Belt → **Boss: The Spinning Ring-Comet** |
| 5 | `dinosaurs` *(Trixie)* | **Dino Valley Fossil Run** — Side-scrolling hop along fern trails to collect matching fossil clues | Fern Camp → Canyon Ridge → **Boss: The Rumbling Geyser Boulder Slide** |
| 6 | `medieval-times` *(Rowan)* | **Lanternkeep Crane Builder** — Align & set glowing lantern blocks into stone tower slots | Courtyard → Tower Scaffolding → **Boss: The Runaway Windmill Drawbridge** |
| 7 | `western-cowboys` *(Sunny)* | **Canyon Trail Rider** — Hop across red-rock ledges to select trail signposts | Ranch Corral → Red-Rock Arches → **Boss: The Giant Spinning Dust-Devil Tumbleweed** |
| 8 | `ocean-explorers` *(Marina)* | **Coral Reef Sub Dive** — Buoyancy glide to tap matching glowing sonar-bubbles | Sunlit Shallows → Kelp Forest → **Boss: Playful Tangled-Kelp Whirlpool** |
| 9 | `robots-and-inventors` *(Beeper)* | **Sprocket Gear Factory** — Conveyor-belt gear matching & blueprint launcher | Workbench → Gear Chutes → **Boss: Haywire Mega-Clockwork Reboot** |
| 10 | `detectives` *(Nora)* | **Magnifier Clue-Spotlight** — Sweep a glowing magnifier beam to select matching hidden clues | Treehouse Library → Mystery Attic → **Boss: The Spinning Master Riddle Vault** |
| 11 | `colonial-times` *(Samuel)* | **Harbor Market Express** — Match & load harbor wagon crates | Bakery Lane → Town Square → **Finale: Ready the Harbor Ship for Sailing** *(untimed)* |
| 12 | `culture-seminole-miccosukee` *(Tali)* | **Everglades Sawgrass Glide** — Steer smoothly through sunlit cypress waterways | Sawgrass Trail → Cypress Slough → **Finale: Guide the Boat Safely to the Sunlit Hammock** *(untimed)* |
| 13 | `culture-haudenosaunee-ny` *(Kaya)* | **Three Sisters Woodland Harvest** — Gather & sort corn, beans, and squash across woodland trails | Woodland Clearing → Maple Ridge → **Finale: Complete the Autumn Three Sisters Harvest** *(untimed)* |
| 14 | `culture-mexico` *(Mateo)* | **Fiesta Banner Soar** — Loft colorful *papel picado* banners & marigold baskets | Courtyard Arches → Rooftop Terraces → **Finale: Light Up the Grand Courtyard Fiesta** *(untimed)* |
| 15 | `culture-peru` *(Camila)* | **Andes Terrace Channel** — Guide mountain spring streams across stone *andenes* | Lower *Andenes* → Cloud Ridge → **Finale: Power the High-Andes Terrace Waterwheels** *(untimed)* |
| 16 | `culture-spain` *(Lucia)* | **Azulejo Fountain Spin** — Slot glowing geometric ceramic tiles into a courtyard mosaic | Orange Grove → Archway Cloister → **Finale: Complete the Great Courtyard Fountain Mosaic** *(untimed)* |
| 17 | `culture-japan` *(Haruto)* | **Fuji Shinkansen Switch** — Align rail switches & blossom gates along spring tracks | Garden Bridge → Blossom Valley → **Finale: Guide the Shinkansen Express to Fuji Station** *(untimed)* |
| 18 | `culture-egypt` *(Amina)* | **Nile Felucca Regatta** — Sail across sunlit river currents through matching wind markers | Palm Banks → Cairo Bend → **Finale: Align the Sunlit Nile Sundial** *(untimed)* |
| 19 | `culture-italy` *(Marco)* | **Piazza Clocktower Delivery** — Carry market crates along coastal stone arches | Coastal Harbor → Market Arcade → **Finale: Ring the Grand Piazza Chime** *(untimed)* |

---

## 5. Immutable Game Art Pack Contract (`assets/games/<themeId>/v1/`)

Keeping game art under `assets/games/` separate from `assets/themes/` preserves all verified lesson
kits unchanged and loads game assets only when a game launches.

```text
assets/games/<theme-id>/v1/
├── game.json              # Schema 1 manifest: gameId, themeId, version, requiresAccuracyReview,
│                          # pins themeVersion + themeManifestSha256, sharedGameManifestSha256,
│                          # support-friendly story copy slots (normal + Calm Mode),
│                          # culturalNotes + URL-free sources (required for Group B/C),
│                          # alt text, dimensions, bytes, SHA-256 hashes (no mutable status fields)
├── stage-1.webp           # 1600×900 Stage 1 gameplay backdrop (open playfield zone)
├── stage-2.webp           # 1600×900 Stage 2 rising-action backdrop
├── stage-3-boss.webp      # 1600×900 Stage 3 Boss / Grand Finale arena backdrop
├── guide-move-1.png       # 512×512 RGBA PNG — Storybook Bright guide action frame 1 (empty hands)
├── guide-move-2.png       # 512×512 RGBA PNG — Storybook Bright guide opposite-stride frame 2
├── guide-dash.png         # 512×512 RGBA PNG — positioning action pose
├── boss-idle.png          # 512×512 RGBA PNG — Stage 3 Boss / Challenge centerpiece (idle)
├── boss-hit.png           # 512×512 RGBA PNG — comical surprised / powering-up reaction
├── boss-victory.png       # 512×512 RGBA PNG — joyful resolved finale (also Calm Mode static)
├── carrier.svg            # Theme-specific answer-card carrier (parachute, bubble, tile, etc.)
├── obstacle.svg           # Playful decorative obstacle (timers-on only; hidden in Calm Mode)
└── trophy-badge.svg       # Stage-3 current-run completion emblem
```

Plus one tiny shared arcade HUD/VFX pack at **`assets/games/shared/v1/`** (kept outside
`assets/shared/` so `tools/verify-assets.mjs` validates lesson shared SVGs cleanly without coupling
to game drafts; actual current size `5.2 KB` across 5 pure theme-matched SVGs, zero fixed `id=`
attributes, zero external URLs): `catcher-scoop.svg`, `peak-burst.svg`, `combo-badge.svg`,
`boss-meter-frame.svg` (8 arch segments; 9-question runs add the central Spire Capstone highlight),
and `wave-pace-bar.svg`.

*(Actual measured size of draft `assets/games/superheroes/v1/` is `1,413.5 KB` across 12 assets;
additional worlds are estimated ~1.2–1.6 MB each, with transfer, decoded memory, load time, and
responsiveness to be measured on actual laptop hardware during Slice 4 and Slice 5, per `GD5`.)*

---

## 6. Build Order & Current Draft Art Status

1. **Completed Draft Art on Disk (Parent Preview Only — Not Runtime-Approved):**
   - `assets/themes/superheroes/v2/` (`621.3 KB`, Nova-with-pants lesson poses; `v1/` preserved immutable; `assets/catalogue.json` updated to `v2`)
   - `assets/games/shared/v1/` (`5.2 KB`, 5 theme-matched arcade HUD/VFX SVGs; `manifest.json` verified)
   - `assets/games/superheroes/v1/` (`1,413.5 KB`, 12 assets pinned to `superheroes@v2`; preview at `assets/games/review-superheroes-game.html`)
2. **Runtime Sequence (`docs/PHASE_2B.md`):**
   - **F1 & F2** complete and pass independent audit first.
   - **Slice 4:** Internal Phaser engine proof verifying CSP, offline preload, memory, and performance on actual hardware.
   - **Slice 5:** Complete 3-Stage **Skybridge Sky-Catch** (`superheroes`) as the first student-facing game, following detailed Slice 5 deliverables and checks (including all `GD1`–`GD6` and `GD-R2-1` verification cases) and explicit parent approval.
3. **Remaining 18 Worlds:** Draft game art packs and mechanics plugins are built on demand (parent-directed art prep remains strictly non-shipping until its mechanics plugin, Calm Mode checks, cultural accuracy review for Group B/C, and parent approval pass).
