# K & G1 Spanish Cultural-Accuracy Source Dossier (`Maps 1, 2, and 4`)

Author: `ag` (`[AG-SS]`). Prepared per Ace `#3981` alongside Kindergarten Spanish `M1-L01` pilot (`docs/handoffs/ag-gk-spanish-m1-pilot/`) and Scope Freeze 1 (`docs/handoffs/ag-gk-g1-spanish-scope/`, `#3971`).
Status: **Staged review dossier only** — does NOT clear `requiresAccuracyReview: true`, constitute independent cultural sign-off, or replace exact-version parent approval.

## Purpose & Scope
In both Kindergarten (`20` lessons, `5/5/5/5`) and Grade 1 (`28` lessons, `7/7/7/7`) Spanish scopes, **Maps 1, 2, and 4** reuse the repository's three world-culture theme kits (matching Grade 2 & Grade 3 Spanish precedent), while **Map 3** uses `animals@v1` (`Pip`, `requiresAccuracyReview: false`, `theme.json` SHA-256 `6f25ef934a1ae9d888df36c53bf1be8bf5aef4e7d595ae939059a44666d1c071`).

Every theme kit is explicitly an **original illustrative regional composite**, NOT a claim that an entire country shares one neighborhood, costume, or custom. Fictional child guides (`Mateo`, `Lucia`, `Camila`) supply **zero cultural evidence**; factual claims in lessons must rely on attributed sources below.

---

## Map 1 (`Q1`): Mexico — `culture-mexico@v1` (`Mateo`)
- **Theme manifest:** `assets/themes/culture-mexico/v1/theme.json` (SHA-256: `5332a0f8033dc920b8c21ba7f9ed89019de831073f92b8f53027060a51e9763b`, `requiresAccuracyReview: true`).
- **Regional framing:** Sunlit courtyards inspired by central and southern Mexico (such as Guanajuato and Oaxaca), featuring terracotta marigold pots and *papel picado* banners. Avoids claiming all of Mexico looks like one region.
- **Guide framing:** Mateo is a fictional contemporary 8-year-old learner in everyday modern clothes (teal shirt with geometric collar trim, jeans, sneakers) — avoids caricature sombreros, ponchos, or dated stereotypes. Thumbs-up and joyful hop are modern UI poses, not traditional gestures.
- **Attributed sources:**
  1. **UNESCO World Heritage Centre — Historic Town of Guanajuato and Adjacent Mines (ID 482, inscribed 1988):** https://whc.unesco.org/en/list/482/ — *Live-verified 2026-12-26.* Supports central Mexican Baroque/neoclassical courtyard architecture and historic urban context.
  2. **UNESCO World Heritage Centre — Historic Centre of Oaxaca and Archaeological Site of Monte Albán (ID 415, inscribed 1987):** https://whc.unesco.org/en/list/415/ — *Live-verified 2026-12-26.* Supports southern Mexican urban grid/courtyard heritage and Indigenous Zapotec/Mixtec/Olmec history.
  3. **Smithsonian Latino Center / National Museum of the American Latino — Bilingual Cultural Heritage Guides:** https://latino.si.edu/ — *Cited in `theme.json`; returned HTTP 403 to automated fetcher on 2026-12-26 — verify interactively in a browser during independent cultural review.*
- **Lessons using this kit:**
  - K: `M1-L01` (`NM.3.1` pilot), `M1-L02` (`NM.6.1`), `M1-L03` (`NM.1.1`), `M1-L04` (`NM.3.5`), `M1-L05` (`NM.1.6`).
  - G1: `M1-L01` (`NM.3.1`), `M1-L02` (`NM.6.1`), `M1-L03` (`NM.1.1`), `M1-L04` (`NM.3.5`), `M1-L05` (`NM.1.6`), `M1-L06` (`NM.3.7`), `M1-L07` (`NM.2.1`).
- **Key accuracy / equity guardrails:**
  - Spanish is spoken in 20+ countries with diverse greetings (`chao`/`chau`, `¿Qué tal?`, `¿Cómo estás?`, `tú`/`usted` norms, `ll` as `y` vs. `sh` in Rioplatense Spanish). Accept family/community variants as correct.
  - Time-of-day shift from *buenos días* to *buenas tardes* varies (around noon in Mexico, later in Spain); use unambiguous times (morning, late afternoon, after dark).
  - Never require hugs or cheek kisses — a wave, smile, or handshake is always polite and child-led.

---

## Map 2 (`Q2`): Spain (Europe) — `culture-spain@v1` (`Lucia`)
- **Theme manifest:** `assets/themes/culture-spain/v1/theme.json` (SHA-256: `a56353b895937d911e8367a50a74a176a3f58c5ac763ac5186fde58f5285f5cd`, `requiresAccuracyReview: true`).
- **Regional framing:** Sunlit Andalusian courtyard composite inspired by southern Spain (such as Córdoba and Seville), with blue-and-gold geometric ceramic *azulejo* tile accents and potted citrus orange trees. Explicitly one regional architectural tradition within Spain, not all of Spain.
- **Guide framing:** Lucia is a fictional contemporary Spanish 8-year-old learner in everyday modern clothing (cobalt cardigan, yellow top, navy trousers, sneakers) — avoids dated costume stereotypes (e.g., flamenco dresses as daily wear).
- **Attributed sources:**
  1. **UNESCO World Heritage Centre — Historic Centre of Córdoba (ID 313, inscribed 1984/1994):** https://whc.unesco.org/en/list/313/ — *Live-verified 2026-12-26.* Supports Andalusian Moorish-and-Christian architectural layers and courtyard tradition.
  2. **UNESCO World Heritage Centre — Cathedral, Alcázar and Archivo de Indias in Seville (ID 383, inscribed 1987):** https://whc.unesco.org/en/list/383/ — *Live-verified 2026-12-26.* Supports Almohad/Mudejar courtyard and heritage context in Seville.
  3. **Museo Nacional de Cerámica y Artes Suntuarias "González Martí" (Valencia, Ministry of Culture of Spain):** https://www.cultura.gob.es/mnceramica/home.html — *Live-verified 2026-12-26.* Official state museum reference for Spanish *azulejo* ceramic tile traditions.
- **Lessons using this kit:**
  - K: `M2-L01` (`NM.1.2`), `M2-L02` (`NM.3.6`), `M2-L03` (`NM.6.2`), `M2-L04` (`NM.4.1`), `M2-L05` (`NM.4.3`).
  - G1: `M2-L01` (`NM.1.2`), `M2-L02` (`NM.3.6`), `M2-L03` (`NM.4.1`), `M2-L04` (`NM.3.3`), `M2-L05` (`NM.4.3`), `M2-L06` (`NM.3.4`), `M2-L07` (`NM.6.2`).
- **Key accuracy / equity guardrails:**
  - Note *tú* vs. *usted* variation (Spain tends to use *tú* more freely than many parts of Latin America; respect both polite *usted* and friendly *tú*).
  - In `NM.6.2` gestures, teach polite everyday gestures without claiming one gesture means the exact same thing across every Spanish-speaking country.
  - `NM.4.1` and `NM.3.4` explicitly accept fictional character/toy profiles so real names, ages, addresses, and family details stay offline.

---

## Map 4 (`Q4`): Peru (South America) — `culture-peru@v1` (`Camila`)
- **Theme manifest:** `assets/themes/culture-peru/v1/theme.json` (SHA-256: `7d3be6164c73d1f4fb5380571ae9f6cc216fb75196b8ff10ffb82885cd65e226`, `requiresAccuracyReview: true`).
- **Regional framing:** Andean highland composite inspired by stone agricultural terraces (*andenes*) in Peru (Sacred Valley / Cusco / Machu Picchu region) with a calm alpaca. Explicitly notes Peru spans diverse regions — **coast, Andes, and Amazon** — not highlands alone.
- **Guide framing:** Camila is a fictional contemporary Peruvian 8-year-old learner in everyday jeans, sneakers, and a crimson knitted sweater with simple original blue-and-gold stripes (NOT copying a specific community-owned ceremonial weaving pattern).
- **Attributed sources:**
  1. **UNESCO World Heritage Centre — City of Cuzco (ID 273, inscribed 1983):** https://whc.unesco.org/en/list/273/ — *Live-verified 2026-12-26.* Supports Cusco's Andean urban, agricultural, artisan, Inca, and colonial history.
  2. **UNESCO World Heritage Centre — Historic Sanctuary of Machu Picchu (ID 274, inscribed 1983):** https://whc.unesco.org/en/list/274/ — *Live-verified 2026-12-26.* Supports Andean terraces (*andenes*), Inca architecture, and eastern Andean/upper Amazon biodiversity context.
  3. **Smithsonian National Museum of the American Indian (NMAI) — *The Great Inka Road: Engineering an Empire*:** https://americanindian.si.edu/inkaroad/ — *Live-verified 2026-12-26.* Supports Qhapaq Ñan, Tawantinsuyu, and Andean engineering/cultural context.
  4. **Centro de Textiles Tradicionales del Cusco (CTTC):** https://textilescusco.org/ — *Live-verified 2026-12-26.* Supports respectful framing of Cusco-area weaving associations and alpaca fiber traditions without copying proprietary community motifs.
- **Lessons using this kit:**
  - K: `M4-L01` (`NM.6.4`), `M4-L02` (`NM.8.3`), `M4-L03` (`NM.6.3`), `M4-L04` (`NM.4.6`), `M4-L05` (`NM.9.1`).
  - G1: `M4-L01` (`NM.8.1`), `M4-L02` (`NM.6.4`), `M4-L03` (`NM.8.3`), `M4-L04` (`NM.6.3`), `M4-L05` (`NM.4.5`), `M4-L06` (`NM.4.6`), `M4-L07` (`NM.9.1`).
- **Key accuracy / equity guardrails:**
  - **`NM.8.3` (celebrations comparison, aligned with `@chad` `#2697`):** Invite the child to compare a documented cultural celebration with a celebration from their own **unnamed** home, neighborhood, or community (zero forced private disclosures).
  - **`NM.6.3` / `NM.9.1` (cultural & community activities):** Always offer an at-home pretend option (e.g., family song/clapping game, pretend market, or greeting a willing family member) so no child is blocked or asked to contact outsiders without a parent.
  - Attribute specific authentic songs/poems/dances (and verify rights/public-domain status) when authoring `NM.6.3` and `NM.4.5`.

---

## Remaining Open Review Actions Before Publication
1. Independent human/cultural-accuracy review of all three theme kits (including SVG motifs in `badge.svg` and `counter-token.svg`) and interactive browser verification of `https://latino.si.edu/`.
2. Owner decision on **D14/D15** (voices, recording, hosting, backup) — see `AUDIO_MANIFEST_D14_D15.json`.
3. Rights clearance and attribution check for every song, rhyme, poem, and photo selected during future lesson authoring.
