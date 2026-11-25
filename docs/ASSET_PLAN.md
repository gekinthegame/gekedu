# GEK Education — Themed Asset Build Plan

Updated: 2026-11-22

**Status: ALL 19/19 theme kits (133 visual assets) + full 32-SVG shared interactive suite COMPLETE and verified on disk (`node tools/verify-assets.mjs` PASSED; `assets/review-gallery.html` rebuilt with all 19 kits). All 19 kits are `draft` `v1` kits awaiting parent review and approval; all 9 Group B/C history & world-culture kits retain `requiresAccuracyReview: true` with permanent primary-source reviews in [BATCH_2A_SOURCE_REVIEW.md](BATCH_2A_SOURCE_REVIEW.md), [BATCH_2B_SOURCE_REVIEW.md](BATCH_2B_SOURCE_REVIEW.md), and [BATCH_2C_SOURCE_REVIEW.md](BATCH_2C_SOURCE_REVIEW.md). Raw originals, prompts, conversion logs, and QA evidence are preserved in `.archive/asset-production-provenance-2026-11-23/`.**

This plan covers building all reusable themed visual, theme-aware shared SVG, and wording kits
upfront as `draft` `v1` assets before Phase 1 application coding begins. Every rule in
[PLAN.md](../PLAN.md) remains in force: nothing is auto-approved, historical and world-culture kits
remain gated on accuracy review before student use, and **all audio (both spoken narration and sound
effects)** stays deferred under [PLAN.md §6](../PLAN.md#L503-L512).

---

## 1. Goals and non-negotiable rules

Every themed asset kit produced under this plan must satisfy all of the following:

- **Kid-first appeal for an 8-year-old:** warm, colorful, modern picture-book artwork that makes every
  subject feel like an inviting adventure rather than a worksheet.
- **Uncluttered lesson readability:** backdrops use a calm, low-detail central safe zone so one-task
  lesson cards, large controls, and Grade 2 text stay crisp and easy to read.
- **100% original work:** original characters and art only. Zero trademarked or licensed characters,
  logos, or lookalikes. Zero student or family information.
- **Friendly and non-violent:** cozy, encouraging, and non-frightening. No weapons used on people or
  violence of any kind (knights build, explore, and carry lanterns/shields; cowboys navigate trails
  and care for animals; superheroes rescue, invent, and solve problems).
- **Accurate, respectful history and world-culture kits:** named countries, nations, or periods rather
  than continent-wide blends; no stereotypes or costume caricature; Native American and world cultures
  shown as living peoples today as well as historically; source notes recorded inside every
  history/culture kit for parent review.
- **Immutable & content-hashed from day one:** every kit lives under a versioned folder (`v1/`) with a
  `theme.json` manifest recording exact file sizes, dimensions, alt text, and SHA-256 hashes. Later
  changes (including adding audio when un-deferred) create `v2/` instead of overwriting `v1/`.
- **Accessibility & assessment safety:**
  - Every theme palette passes WCAG AA text contrast (≥ 4.5:1 for body text, ≥ 3:1 for large UI).
  - Every celebratory visual has a static **reduced-motion** state.
  - Theme copy includes an explicitly neutral mastery-check acknowledgement (no hints, story clues, or
    right/wrong signals during mastery checks).

---

## 2. Shared visual direction & audio deferral

### Visual style ("Storybook Bright")
- **Cohesive look across all 19 kits:** soft-textured digital picture-book illustration with clean
  silhouettes, warm daylight/friendly lighting, expressive rounded characters, and consistent line
  weight so rotating themes between subjects still feels like one unified world.
- **Format & size budget:**
  - Backdrops and banners: `.webp` (crisp, tiny payload).
  - Transparent guide characters: `.png` (clean alpha edges for placing over any card or backdrop).
  - Badges, tokens, and theme-aware shared manipulatives: clean hand-crafted `.svg`
    (resolution-independent, tiny bytes, easy to style per theme and keep static in reduced-motion).
  - Target total footprint: **~200–350 KB per theme kit** (~4–7 MB total for all 19 kits), keeping
    page loads instant, offline caching lightweight, and Phase 3 backups small.

### Audio (deferred)
- **Deferred by parent decision (2026-11-22):** both **sound effects** and **spoken narration** are
  deferred for now (alongside essential Spanish listening stimuli in Phase 7).
- Each `theme.json` keeps an empty `"audio": {}` slot (with no mutable status field inside the
  hashed manifest) so sound cues can be added cleanly later via a new immutable theme version (`v2/`)
  without changing the visual schema.

---

## 3. Complete theme catalogue (19 kits)

This covers every adventure, history, and world-culture theme listed in [PLAN.md §1](../PLAN.md#L31-L76),
with every world-culture kit tied to a specific country, nation, or period—including both **Florida**
and **New York** Native American nations.

### Group A — Adventure themes (10 kits, usable across subjects)

| # | Kit ID | Working title | Setting & friendly guide concept | Primary subjects |
| --- | --- | --- | --- | --- |
| 1 | `superheroes` *(Batch 0 pilot)* | Skybridge Helpers | Bright sunlit rooftop workshop; friendly cape-wearing problem-solver with utility notebook & glowing star-badge | Math, CS, PE |
| 2 | `monsters` | Giggle Grove Monsters | Cozy pastel treehouse meadow; silly, fuzzy, smiling monster friend with oversized glasses | Math, ELA |
| 3 | `animals` | Meadow & Springs Friends | Sunlit Florida springs & forest clearing; curious river otter & helpful owl guide | Science, ELA, PE, Spanish |
| 4 | `space-adventures` | Starhop Explorers | Colorful star-dome observatory & bright nebula sky; friendly kid astronaut & tiny round rover | Math, Science, CS |
| 5 | `dinosaurs` | Dino Discovery Valley | Lush prehistoric fern valley & sunlit field camp; friendly smiling triceratops & baby brachiosaurus | Science |
| 6 | `medieval-times` | Lanternkeep Builders | Cheerful sunlit stone courtyard & tower workshop; friendly knight-builder holding a lantern & blueprint scroll (no weapons) | ELA |
| 7 | `western-cowboys` | Canyon Trail Rangers | Warm red-rock mesa & friendly ranch corral; cheerful trail rider with map, compass, and friendly pony (no weapons; never paired against Native peoples) | PE, Social Studies (geography/economics) |
| 8 | `ocean-explorers` | Coral Reef Voyagers | Bright turquoise reef & cheerful yellow research sub; friendly marine explorer & smiling sea turtle | Science, Social Studies (maps/oceans) |
| 9 | `robots-and-inventors` | Sprocket Lab | Cozy colorful maker workshop with gears & blueprints; friendly round helper-bot with expressive eyes | Math, CS |
| 10 | `detectives` | Magnifier Club | Sunny treehouse library & clue board; friendly kid detective with magnifying glass & field notebook | ELA, Social Studies (primary/secondary sources) |

### Group B — History theme (1 kit, gated on accuracy review)

| # | Kit ID | Working title | Setting & accurate Grade 2 focus | Primary subjects |
| --- | --- | --- | --- | --- |
| 11 | `colonial-times` | Colonial America: Daily Life (1700s) | Historic coastal town square (bakery, weaving loom, garden, harbor wooden ship); friendly apprentice guide focused on everyday life, crafts, trade, and honest age-appropriate historical context (`SS.2.A.2.4`) | Social Studies |

### Group C — World-culture themes (8 specific kits, gated on accuracy review)

| # | Kit ID | Working title | Specific people / country & respectful focus | Primary subjects |
| --- | --- | --- | --- | --- |
| 12 | `culture-seminole-miccosukee` | Seminole & Miccosukee Nations (Florida) | Sunlit Florida Everglades waterways, authentic open-sided chickee structure, colorful patchwork geometric border motif; friendly contemporary youth guide showing living traditions today and stewardship of the land (`SS.2.A.2.1`–`2.3`) | Social Studies |
| 13 | `culture-haudenosaunee-ny` | Haudenosaunee Nations (New York) | Sunlit Northeastern woodland clearing near a traditional bark longhouse and Three Sisters garden (corn, beans, squash), inspired by the Six Nations of New York (Mohawk, Oneida, Onondaga, Cayuga, Seneca, Tuscarora); friendly contemporary youth guide showing living Haudenosaunee culture today alongside Woodland regional heritage (`SS.2.A.2.2`) | Social Studies |
| 14 | `culture-mexico` | Mexico | Sunlit Guanajuato/Oaxaca-inspired courtyard with marigold flowers and colorful *papel picado* banners; friendly modern Mexican student guide (supports Spanish & North America geography `SS.2.G.1.4`) | Spanish, Social Studies |
| 15 | `culture-peru` | Peru (South America) | Sunlit Andean terraced hills with distant Machu Picchu stone terraces, woven textile motifs, and a friendly alpaca alongside a modern Peruvian student guide (covers both **South America** and **Spanish-speaking** cultures) | Spanish, Social Studies |
| 16 | `culture-spain` | Spain (Europe) | Bright Andalusian courtyard with ceramic *azulejo* tilework, orange trees, and acoustic guitar; friendly modern Spanish guide (covers **Spanish-speaking** & European heritage) | Spanish, Social Studies |
| 17 | `culture-japan` | Japan | Peaceful spring town view with cherry blossoms, Mount Fuji in the distance, traditional wooden garden bridge alongside a modern bullet train, and origami crane motif; friendly modern Japanese guide | Social Studies, Math/ELA |
| 18 | `culture-egypt` | Egypt | Sunny Nile River valley showing both ancient pyramids/papyrus scrolls and lively modern Nile sailboats (*feluccas*); friendly modern Egyptian student/archaeologist guide | Social Studies, Math/Science |
| 19 | `culture-italy` | Italy (Europe) | Warm historic piazza & coastal hills with stone arches, library scrolls, and neighborhood market; friendly modern Italian guide | Social Studies, ELA |

---

## 4. Exact file blueprint per theme kit

Every kit uses the exact same directory structure and manifest contract so Phase 1–9 code loads all
19 kits identically:

```text
assets/
├── catalogue.json                     # Top-level index of all 19 theme kits + shared SVG pack
├── shared/
│   └── v1/
│       ├── manifest.json              # SHA-256 hashes, theme-token bindings, alt text
│       ├── math/                      # Theme-styled base-ten blocks, clock, fractions, ruler (+ true-color US coins/bills)
│       ├── ela/                       # Theme-styled phoneme/syllable tiles, bookmark, writing card frame
│       ├── explore/                   # Theme-styled compass rose, magnifying lens, map pins, timeline nodes, weather icons
│       └── activities/                # Theme-styled snap-together coding blocks & PE movement challenge frames
├── themes/
│   └── <theme-id>/
│       └── v1/
│           ├── theme.json             # Complete metadata, palette tokens, copy templates, sources, SHA-256 manifest
│           ├── backdrop.webp          # 1600×900 stage scene with calm central safe zone
│           ├── card-banner.webp       # 800×240 Today-screen & lesson card header
│           ├── guide-idle.png         # 512×512 transparent — explaining / welcoming
│           ├── guide-encourage.png    # 512×512 transparent — warm hint / gentle retry
│           ├── guide-celebrate.png    # 512×512 transparent — joyful celebration (also reduced-motion static)
│           ├── badge.svg              # Crisp emblem (selector icon + future sticker/badge if enabled)
│           └── counter-token.svg      # Crisp themed manipulative token (counting, sorting, progress pips)
└── review-gallery.html                # Dev-only local preview page (excluded from public publishing)
```

### Total asset counts (19 theme kits + theme-aware shared SVGs)
- **Theme visuals:** 19 kits × 7 visuals = **133 visual files** (38 WebP scenes/banners, 57 transparent PNG character poses, 38 crisp theme SVGs)
- **Theme-aware shared subject SVGs:** ~25–30 crisp modular SVGs across Math, ELA, Science/Social Studies, and CS/PE
- **Manifests:** 19 `theme.json` files + 1 `assets/shared/v1/manifest.json` + 1 `assets/catalogue.json`
- **Audio files:** 0 in this build (deferred; schema-ready)

### `theme.json` schema highlights (aligned with `docs/CONTRACTS.md` §3)
Each `theme.json` will include:
- `schema`: `1`, `themeId`, `version`: integer `1` (matching folder `v1/`), `title`, `category` (`adventure` | `history` | `world-culture`)
- **No mutable status fields inside hashed manifests:** approval and retirement status live in the
  server database (`docs/CONTRACTS.md` §1) so parent approval never changes `theme.json`'s hash
- `requiresAccuracyReview`: `false` for Adventure, `true` for History and World-Culture
- `suggestedSubjects`: list of fitting subject keys
- `palette`: CSS custom-property tokens (`--theme-primary`, `--theme-secondary`, `--theme-accent`,
  `--theme-surface`, `--theme-border`, `--theme-text`, `--theme-text-muted`, `--theme-focus`) plus
  pre-verified WCAG AA contrast ratios
- `copy`: short, subject-neutral Grade 2 readable templates for `missionIntro`, `learnPrompt`,
  `guidedPraise`, `gentleRetry`, `lessonComplete`, and `masteryNeutralAck` (strictly answer-neutral)
- `celebration`: `{ "motion": "<animation-key>", "reducedMotion": "guide-celebrate.png" }`
- `audio`: `{}` (empty while audio is deferred; adding audio creates `v2/`)
- `sources`: `[]` for adventure kits; non-empty source list (plus `culturalNotes`) required for all Group B & C kits
- `provenance`: originality declaration (`original-generated`, `original-svg`, `licensedIp: false`)
- `assets`: map of every file with `path`, `mimeType`, `bytes`, `width`, `height`, `alt`, and `sha256`

---

## 5. Theme-matching shared interactive SVGs (`assets/shared/v1/`)

All shared interactive SVGs are engineered to **automatically match whichever theme is active**:

- **Dynamic palette binding:** every stylized SVG uses the active theme's CSS custom properties
  (`var(--theme-primary, ...)`, `var(--theme-secondary, ...)`, `var(--theme-accent, ...)`,
  `var(--theme-surface, ...)`, `var(--theme-text, ...)`) with clean fallback colors so they render
  properly standalone and visually snap to the active theme inside any lesson.
- **Consistent Storybook Bright geometry:** rounded corners, friendly thick outlines, and subtle
  depth highlights matching the theme badges and counter tokens.
- **True-to-life exceptions:** US coins (copper penny, silver nickel/dime/quarter) and dollar bills
  keep realistic recognizable colors so money math stays accurate while their trays/frames match the
  active theme.
- **Included sets:**
  - **Math:** base-ten unit cube / ten rod / hundred flat, analog clock face + hour/minute hands,
    US coins & bills, fraction bar segments, ruler strip.
  - **ELA:** syllable/phonics tile frame, story bookmark, notebook writing frame.
  - **Science & Social Studies:** compass rose, magnifying lens, map pin markers, timeline node,
    weather/habitat icon chips.
  - **CS & PE:** snap-together visual code block shapes (`start`, `move`, `turn`, `repeat`, `if`),
    friendly movement challenge card frame & timer-free step pips.

---

## 6. Phased asset build order (review-gated)

To confirm the art style, character friendliness, card readability, and theme-styled SVGs before
scaling up, the asset build runs in reviewable batches:

1. **Batch 0 — Style Calibration (`superheroes` + Sample Theme-Matched SVGs + Review Gallery)**
   - Build the complete `superheroes` (`v1`) kit (all 7 visuals + `theme.json` + SHA-256 hashes),
     a sample set of theme-matched shared SVGs (e.g., base-ten block, clock, code block, map pin)
     styled live with `superheroes` tokens, and `assets/review-gallery.html`.
   - **Parent checkpoint:** inspect art style, character friendliness, readability of a mock Grade 2
     lesson card over `backdrop.webp`, reduced-motion view, and theme-matched SVGs. Adjust style
     direction if needed before generating the remaining 18 kits.
2. **Batch 1 — Remaining 9 Adventure kits (in 3 mini-batches of 3)**
   - Batch 1a: `monsters`, `animals`, `space-adventures`
   - Batch 1b: `dinosaurs`, `medieval-times`, `western-cowboys`
   - Batch 1c: `ocean-explorers`, `robots-and-inventors`, `detectives`
3. **Batch 2 — History & World-Culture kits (9 kits, source-checked first)**
   - Draft cultural/historical accuracy notes and visual briefs *before* generating art.
   - Batch 2a: `colonial-times`, `culture-seminole-miccosukee`, `culture-haudenosaunee-ny`
   - Batch 2b: `culture-mexico`, `culture-peru`, `culture-spain`
   - Batch 2c: `culture-japan`, `culture-egypt`, `culture-italy`
   - All 9 Group B/C kits are explicitly flagged `requiresAccuracyReview: true` (with approval status tracked in the server database, never inside hashed `theme.json`).
4. **Batch 3 — Full Theme-Matched Shared Subject SVG Suite (`assets/shared/v1/`)**
   - Complete all Math, ELA, Science/Social Studies, and CS/PE interactive SVGs, verifiable live
     against every one of the 19 theme palettes inside the review gallery.
5. **Batch 4 — Automated Integrity Audit & Full Parent Review Gallery**
   - Run a standalone verification script (`tools/verify-assets.mjs`) checking:
     - every file in every `theme.json` and `shared/v1/manifest.json` exists and matches its SHA-256 hash;
     - no extra unindexed files or external URLs;
     - image dimensions, clean alpha transparency on character PNGs, and file-size budgets;
     - WCAG AA contrast ratios on all 19 palettes;
     - non-empty alt text on every image;
     - schema `1`, integer `version` matching folder `v<version>`, `celebration.motion` & `celebration.reducedMotion`, no mutable status fields (`reviewStatus` / `audioStatus`) inside hashed manifests, plus non-empty `culturalNotes` and `sources` on all 9 history/world-culture kits.
   - Update `assets/review-gallery.html` with a live theme switcher showing all 19 kits + shared SVGs
     re-theming live so you can inspect everything side by side before Phase 1 starts.

---

## 7. Alignment with `PLAN.md`

- Pre-built assets enter Phase 1 as **unapproved `draft` `v1` kits** on disk.
- Parent approval, immutable version pinning, retirement checks, backup/restore of theme assets, and
  Phase 6/7 accuracy gates still run through the real application workflow—nothing bypasses review.
- `assets/review-gallery.html` and any unapproved `draft` kits remain strictly excluded from the
  public publishing allowlist.
- When spoken narration and SFX are un-deferred later (`PLAN.md` §6), adding audio to an approved
  kit will cleanly bump that kit to `v2/` per the immutability rule.
