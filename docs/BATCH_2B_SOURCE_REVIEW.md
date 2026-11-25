# Batch 2b source-informed draft review

Reviewed 2026-11-23 America/New_York. This document records creator research and cultural accuracy
decisions for Batch 2b (`culture-mexico`, `culture-peru`, `culture-spain`). It is creator quality
control, not independent cultural approval or endorsement by any country or institution. All three
manifests retain `requiresAccuracyReview: true`; independent review (including by Codex and the
parent) and exact-version parent approval remain required before student use (Phase 6/7 gate).

## Scope and interpretation

Three original illustrative kits representing three Spanish-speaking countries across North America,
South America, and Europe: `culture-mexico`, `culture-peru`, and `culture-spain`. Fictional guides
**Mateo**, **Camila**, and **Lucia** are contemporary 8-year-old learners in everyday modern
clothing, not real people's likenesses or national spokespeople. Modern UI thumbs-up and joyful-hop
poses are learning-interface feedback gestures, not traditional dances or cultural gestures.

Each setting is an illustrative regional composite, not a photograph of one specific town or a claim
that an entire country looks like one region (Mexico includes cities, deserts, coasts, and forests;
Peru includes coast, Andes, and Amazon; Spain includes many diverse autonomous communities beyond
Andalusia). Lessons must still provide accurate modern daily-life and geographic context.

## Primary references and resulting decisions

| Kit | Reference | Decision supported / limit |
| --- | --- | --- |
| `culture-mexico` | [UNESCO World Heritage Centre — Historic Town of Guanajuato and Adjacent Mines](https://whc.unesco.org/en/list/482/) & [Historic Centre of Oaxaca](https://whc.unesco.org/en/list/415/) | Sunlit colorful stucco courtyard arches and terracotta flower pots inspired by central/southern Mexican towns; illustrative composite, not a single monument. |
| `culture-mexico` | [Smithsonian Latino Center / National Museum of the American Latino — Bilingual Cultural Heritage Guides](https://latino.si.edu/) | Festive cut-paper *papel picado* banners and bright *cempasúchil* marigold pots used in a warm everyday sunlit courtyard context; avoided caricature sombreros or stereotypes. |
| `culture-peru` | [UNESCO World Heritage Centre — Historic Sanctuary of Machu Picchu](https://whc.unesco.org/en/list/274/) & [City of Cuzco](https://whc.unesco.org/en/list/273/) | Sunlit green Andean stone agricultural terraces (*andenes*) and distant high mountain ridges framing an illustrative highland scene; notes Peru's wider geographic diversity (coast, Andes, Amazon). |
| `culture-peru` | [Smithsonian National Museum of the American Indian — The Great Inka Road: Engineering an Empire](https://americanindian.si.edu/inkaroad/) | Agricultural terrace engineering and living Andean communities; alpaca depicted calmly in the highland landscape. |
| `culture-peru` | [Center for Traditional Textiles of Cusco (CTTC)](https://www.textilescusco.org/) | Camila wears a modern cozy knitted sweater with simple original red-and-blue geometric stripes over everyday jeans and sneakers—avoiding copying a specific community-owned ceremonial weaving pattern. |
| `culture-spain` | [UNESCO World Heritage Centre — Historic Centre of Córdoba](https://whc.unesco.org/en/list/313/) & [Cathedral, Alcázar and Archivo de Indias in Seville](https://whc.unesco.org/en/list/383/) | Sunlit Andalusian courtyard stonework, rounded arches, and terracotta citrus orange trees as one regional example of Spanish architecture (explicitly noting Spain's wider regional diversity). |
| `culture-spain` | [Museo Nacional de Cerámica y Artes Suntuarias González Martí (Valencia)](https://www.cultura.gob.es/mnceramica/en/inicio.html) | Geometric blue-and-gold *azulejo* ceramic tile borders as an original decorative accent; Lucia wears everyday modern clothes (cobalt cardigan, sunny top, pants, sneakers) without flamenco costume caricature. |

Sources were consulted as factual references; no third-party artwork or photographs were copied.
Manifest `sources` arrays carry plain titles (no external `http(s)://` URLs) per
`tools/verify-assets.mjs`; full links live here for parent and auditor inspection. Exact CPALMS
curriculum-standard alignment is not claimed in art metadata.

## Reviewer checklist

- Verify all three guides (`Mateo`, `Camila`, `Lucia`) appear as respectful, friendly modern
  8-year-olds in everyday clothing with consistent identity across `idle`, `encourage`, and
  `celebrate` poses.
- Confirm backdrops leave a calm central safe zone for lesson cards and banners leave open right
  space for titles, with zero text/letters in any raster image.
- Review existing bespoke SVG badges and counter tokens alongside the rasters (`culture-mexico`
  marigold emblem, `culture-peru` Andean peaks & geometric diamond, `culture-spain` geometric
  *azulejo* rosette) during Phase 6/7 parent accuracy review.
- Confirm all three manifests retain `requiresAccuracyReview: true` and honest regional-composite
  framing in `culturalNotes`.
