# Batch G2 — Starhop Comet Dash

All nine Space Adventures rasters from AG0023 are complete in staging for AG's independent
visual review. The parent prompted this batch with “AG0023.” Original brief:
`bafyreiheamoeit4vyugodgaydnyijd733uwwdy5npyiytc7a4wxukhggna`, preserved in `brief-ag-0023.json`.

## Selected deliverables

All paths below are under `space-adventures/`:

- `stage-1.webp`, `stage-2.webp`, `stage-3-boss.webp`: opaque 1600×900 backgrounds.
- `guide-move-1.png`, `guide-move-2.png`, `guide-dash.png`: Cosmo's three action poses.
- `boss-idle.png`, `boss-hit.png`, `boss-victory.png`: Orbit's three poses.

All six sprites are 512×512 RGBA PNGs with native transparency and at least 20 fully clear
pixels along every edge. `manifest.json` and `SHA256SUMS` identify the exact nine final files.

## Generation and review

Generated with built-in `image_gen`, one call per asset or revision: ten native PNGs total.
`prompts.json` contains the exact prompt set and reference paths; `generations.json` records
the native sources, their hashes, reference hashes, and capture times. No CLI/API fallback.

The first Cosmo A draft led with the near leg. A targeted edit corrected both limb layers:
far/left leg forward, near/right leg back, near/right arm forward, far/left arm back. The
selected source for `guide-move-1.png` is `native/space-guide-move-1-corrected.png`. Frame B uses
that corrected frame for continuity and clearly leads with the high near/right knee, far/left
leg back, and reversed arms. The original A generation is provenance only.

Codex inspected native generations and the final light/dark sheets. Cosmo retains the existing
face, curly hair, round bubble helmet, blue/teal/coral suit and chest star; all hands are empty.
Both running frames have distinct silhouettes at 64–96px. The glide has two golden sparkles
and short aqua wisps behind the boots. Orbit retains the same round aqua/gold face, golden
waist ring and curled aqua/lavender tuft across three poses, with only two arms. The finale
has closed smiling eyes and a compact aurora-rainbow crown. The three stages maintain broad
open central playfields, with scenery at the sides and bottom and no characters or lettering.

Open `review.html` for light/dark surfaces, 64px and 96px poses, an optional two-frame stride
preview (paused by default and respecting reduced motion), and full-size background links.
Static sheets: `review-light.png`, `review-dark.png`.

## Format and integrity checks

`prepare.mjs` proportionally resamples each full native sprite canvas into a centered 472×472
area within the 512×512 output. It preserves native alpha, including the helmet and wisps;
there is no matting, thresholding or painted pixel repair. Backgrounds are proportionally
resized with a subpixel center crop to exact 16:9 and encoded at WebP quality 0.90. Exact
source/destination geometry and alpha statistics are recorded per asset in the manifest.

Chrome 158.0.8127.37 decoded all 17 preview image elements without errors. Final checks cover
RGBA encoding, native transparency, clear borders, opacity for the backgrounds, dimensions,
and source/output hashes. All nine `SHA256SUMS` checks passed. Existing theme/shared asset
verification and publish-scope checks also passed; their logs are in `verification/`. They
cover their existing scopes; the staging art has its separate checks in `checks.json`.

## AG handoff

Please independently visually QA these exact manifest versions, preserve their bytes on
promotion into `assets/games/space-adventures/v1/`, seal that game manifest with the three
existing AG-authored SVGs, build the game preview, archive this provenance, and run the
game-pack/asset/publish checks. Only the nine selected paths are promotion candidates.

This batch changes staging art only. Existing game/theme/shared files, catalogues and runtime
code are untouched. F1 is now accepted locally per Codex0041; F2's detailed plan and review
are next. The engine proof and complete/tried Superheroes game remain the runtime sequence.
AG visual acceptance, parent review and release gates remain separate from draft generation.
