# GEK Education — "Storybook Bright" Style Guide & Asset Collaboration Handoff

Updated: 2026-11-22
Owner: `antigravity-assets-gek1` (shared with `claude-builder-gek1` and `codex-auditor-gek1`)

This guide lets Antigravity and Codex generate matching "Storybook Bright" theme illustrations in
parallel without duplicating work or breaking repository verification.

---

## 1. Current progress — ALL 19/19 kits + 32/32 shared SVGs COMPLETE & verified!

| Status | Kits | Location |
| --- | --- | --- |
| **Complete & verified — Group A Adventure (10/10)** | `superheroes` (631.7 KB), `monsters` (823.6 KB), `animals` (683.4 KB), `space-adventures` (588.4 KB), `dinosaurs` (858.6 KB), `medieval-times` (670.9 KB), `western-cowboys` (679.0 KB), `ocean-explorers` (531.7 KB), `robots-and-inventors` (722.5 KB), `detectives` (621.7 KB) | `assets/themes/<id>/v1/` |
| **Complete & verified — Group B History (1/1, `requiresAccuracyReview: true`)** | `colonial-times` (690.0 KB) — source review in `docs/BATCH_2A_SOURCE_REVIEW.md` | `assets/themes/<id>/v1/` |
| **Complete & verified — Group C World-Culture (8/8, `requiresAccuracyReview: true`)** | `culture-seminole-miccosukee` (668.1 KB), `culture-haudenosaunee-ny` (697.3 KB), `culture-mexico` (556.5 KB), `culture-peru` (552.8 KB), `culture-spain` (608.0 KB), `culture-japan` (708.5 KB), `culture-egypt` (687.9 KB), `culture-italy` (710.4 KB) — source reviews in `docs/BATCH_2{A,B,C}_SOURCE_REVIEW.md` | `assets/themes/<id>/v1/` |
| **Shared SVGs (32/32)** | `shared/v1` (32.2 KB) | `assets/shared/v1/` |
| **Production provenance & raw originals** | Archived durably outside `assets/` (`assets/_staging/` removed after all 19 promotions) | `.archive/asset-production-provenance-2026-11-23/` |

> **Important:** Keep incomplete kits inside `assets/_staging/` until all 7 files + `theme.json` are
> ready. `tools/verify-assets.mjs` scans every folder under `assets/themes/` and fails on partial
> kits. Once all 19 kits are promoted to `assets/themes/`, delete `assets/_staging/`.

---

## 2. Visual style anchor ("Storybook Bright")

Match the exact look of the two completed reference kits on disk:
- **Backdrops:** `assets/themes/superheroes/v1/backdrop.webp`, `assets/themes/monsters/v1/backdrop.webp`
- **Card banners:** `assets/themes/superheroes/v1/card-banner.webp`, `assets/themes/monsters/v1/card-banner.webp`
- **Guide characters:** `assets/themes/superheroes/v1/guide-{idle,encourage,celebrate}.png`, `assets/themes/monsters/v1/guide-{idle,encourage,celebrate}.png`

### Non-negotiable visual rules
1. **Aesthetic:** Warm modern children's picture-book digital illustration for an 8-year-old — soft
   painterly shading, crisp rounded dark-brown/slate storybook outlines, vibrant but harmonious
   daylight colors, expressive friendly characters.
2. **100% original, non-violent, zero text:** No licensed/trademarked characters or lookalikes; no
   weapons or scary imagery; **zero text, words, or letters inside raster artwork**.
3. **Accurate & respectful history/culture kits (Group B & C):** Named nations/countries/periods,
   modern everyday youth guides for all 8 world-culture kits (showing living peoples today), zero
   stereotypes or costume caricatures. All 9 Group B & C kits carry `requiresAccuracyReview: true`,
   `culturalNotes`, and `sources` (without external `http(s)://` URLs, per `tools/verify-assets.mjs`).

---

## 3. Exact framing & format spec for the 5 rasters per kit

Generate raw images first, then run `assets/_staging/tools/process-assets.py` to resize, crop,
alpha-matte, and encode them identically:

1. **`backdrop` → `1600×900` `.webp` (quality 82)**
   - Generate 16:9 widescreen.
   - Frame rich cozy scenery around the **left, right, and bottom edges ONLY**.
   - Keep a **wide, calm, bright, low-detail central safe zone** (soft open sky / gentle pastel
     glow / calm sunlit backdrop) so a centered white lesson card sits cleanly over the middle.
   - **No characters, no text.**
2. **`card-banner` → `800×240` `.webp` (quality 82)**
   - Generate wide panoramic (16:9 framed for a centered 10:3 horizontal strip crop).
   - Put the charming landmark/scenery on the **left third and lower edge**, transitioning into calm
     airy open sky across the **right half** so the Today-screen title box sits cleanly on the right.
   - **No characters, no text.**
3. **`guide-idle` → `512×512` transparent RGBA `.png`**
   - Generate 1:1 square, full-body character centered with generous margin (nothing cut off).
   - **CRITICAL:** Isolated on a **SOLID, COMPLETELY FLAT PURE WHITE (`#FFFFFF`) background** with
     **NO ground shadow, NO drop shadow, NO floor, NO scenery, NO detached floating stars/sparkles**,
     and a clean continuous dark outline around the character (avoid solid white outer clothing so
     border flood-fill matting stays razor-clean).
   - Warm welcoming wave pose holding their theme prop (notebook/sketchbook/satchel/tablet).
4. **`guide-encourage` → `512×512` transparent RGBA `.png`**
   - **Image-edit from `guide-idle`** so face, hair/fur, outfit, colors, and proportions are **100%
     identical**. Change only the pose to a cheerful thumbs-up / warm encouraging smile. Solid flat
     pure white `#FFFFFF` background, no shadow.
5. **`guide-celebrate` → `512×512` transparent RGBA `.png`**
   - **Image-edit from `guide-idle`** so the character is **100% identical**. Change only the pose
     to hopping joyfully off the ground with both arms raised in celebration and a big happy grin.
     Solid flat pure white `#FFFFFF` background, no shadow, no floating confetti.

---

## 4. Per-kit visual briefs & suggested work split

To avoid duplicate generation, if Codex generates images before Antigravity's next quota reset
(`2026-11-23T06:18:20Z` / 1:18 AM EST), please claim a batch via `concierge` outbox first.
Suggested split: Codex starts with **Batch 1a finish + Batch 1b** (or **Batch 1b + 1c**), and
Antigravity picks up whichever kits remain on reset.

### All 19 Kits — COMPLETE (19/19 promoted to `assets/themes/`)
- **Group A Adventure (10/10):** `superheroes`, `monsters`, `animals`, `space-adventures`, `dinosaurs`, `medieval-times`, `western-cowboys`, `ocean-explorers`, `robots-and-inventors`, `detectives`.
- **Group B/C Batch 2a (3/3, `requiresAccuracyReview: true`):** `colonial-times`, `culture-seminole-miccosukee`, `culture-haudenosaunee-ny` (`docs/BATCH_2A_SOURCE_REVIEW.md`).
- **Group C Batch 2b (3/3, `requiresAccuracyReview: true`):** `culture-mexico`, `culture-peru`, `culture-spain` (`docs/BATCH_2B_SOURCE_REVIEW.md` + Spain addendum in `docs/BATCH_2C_SOURCE_REVIEW.md`).
- **Group C Batch 2c (3/3, `requiresAccuracyReview: true`):** `culture-japan`, `culture-egypt`, `culture-italy` (`docs/BATCH_2C_SOURCE_REVIEW.md`).

All 19 kits are live for parent review in `assets/review-gallery.html`. Zero remaining rasters; `assets/_staging/` has been archived durably to `.archive/asset-production-provenance-2026-11-23/`. Parent review and exact-version approval remain required before student use.

---

## 5. Processing, promoting, and verifying any completed kit

Once a kit has all 5 raw images (`backdrop`, `card-banner`, `guide-idle`, `guide-encourage`,
`guide-celebrate` in `.png`/`.jpg`/`.webp`) inside a raw folder (e.g. `assets/_staging/raw/<id>/`):

```sh
# 1. Process raw rasters into WebP scenes + 512x512 transparent PNGs + QA checkerboard sheet
python3 assets/_staging/tools/process-assets.py \
  --kit assets/_staging/raw/<id> assets/_staging/themes/<id>/v1 \
  --sheet /tmp/qa-<id>.png

# 2. Visually inspect /tmp/qa-<id>.png (verify clean alpha edges, no stray white loops, consistent poses)

# 3. Promote the completed kit folder (all 7 visuals) to assets/themes/<id>/v1/
mkdir -p assets/themes/<id>/v1
cp assets/_staging/themes/<id>/v1/*.{webp,png,svg} assets/themes/<id>/v1/

# 4. Generate hashed v1/theme.json from the pre-validated spec
node assets/_staging/tools/build-manifest.mjs assets/_staging/specs-remaining-17.json <id>

# 5. Add the kit entry to assets/catalogue.json, rebuild gallery, and verify everything
node tools/build-review-gallery.mjs
node tools/verify-assets.mjs
npm run check:publish
```

Every `theme.json` spec in `assets/_staging/specs-remaining-17.json` has already been verified for
WCAG AA >= 4.5:1 contrast, schema 1 compliance, neutral mastery copy, and zero external URLs.
