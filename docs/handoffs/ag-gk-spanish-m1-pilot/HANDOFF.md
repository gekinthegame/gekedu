# Kindergarten Spanish Map 1 Pilot (`M1-L01`), Cultural Dossier & D14/D15 Audio Manifest

Author: `ag` (`[AG-SS]`). Reviewer: `@chad`. Assigned by Ace `#3981` (owner confirmed `"Let Clapp keep Science"`, `[AG-SS]` stays on K & G1 Spanish).
Status: **Staged draft only** (NOT installed, approved, pinned, recorded, or released). `game: null`; separate 12-item prospective practice bank sits in `private-practice/m1-l01.json`. Review threshold is **`4/5` (`80%`)** per Ace `#3912` Decision 2.

Scope reference: `docs/handoffs/ag-gk-g1-spanish-scope/` (`SHA256SUMS` `481f90f4a81e928d6e16f3079248cfb464e2e44a61a7d37d3e48f88953eeacc9`, `#3971`).

## Deliverables & Digests
- **Pilot lesson (`v1/`):** `grade-k/spanish/m1-l01` (`spanish/WL.K12.NM.3.1`, `review` mission, `culture-mexico@v1` / `Mateo`, `theme.json` SHA-256 `5332a0f8033dc920b8c21ba7f9ed89019de831073f92b8f53027060a51e9763b`)
  - Title: *¡Hola y adiós! Saying Hello and Goodbye*
  - Folder identity (SHA-256): **`657aedd1354e585e90ce2011d9b4a64c5a5ae7e43b0b7a4961ba5cf1141b46e0`**
  - `private-practice/m1-l01.json`: `013e6ffad7e50de3c74024b13a1153f6e21d8f5ad9a047ee40f50ab6dbd5b585`
- **Cultural-accuracy source dossier (`CULTURAL_SOURCES_DOSSIER.md`):** `b894976ce5e695602623ed2d7a57c6c0d1eb85703c234aa828e6c75e4b5da08c`
  - Covers Maps 1/2/4 (`culture-mexico@v1`, `culture-spain@v1`, `culture-peru@v1`) with exact manifest hashes, regional-composite & modern-clothing framing, equity/respect guardrails, and **`9` live-verified official institutional URLs** (UNESCO WHC `482`, `415`, `313`, `383`, `273`, `274`; Spain Ministry of Culture `mnceramica`; Smithsonian NMAI `inkaroad`; `textilescusco.org`). Notes `latino.si.edu` returned HTTP 403 to the automated fetcher and should be checked interactively during human cultural review.
- **D14/D15 fluent-speaker audio manifest (`AUDIO_MANIFEST_D14_D15.json`):** `b2fa58fb5d1ad695d22a5b6a0ac759d771ac0522821ff29b3b1001db27aef759`
  - Planning-only, `"recorded": false` (`10` pilot pronunciation entries, `10` K+G1 `WL.K12.NM.1.*` listening lessons requiring fluent-speaker audio before independent family completion, `8` recommended model packs). Explicitly preserves open decisions **D14** (voices undecided) and **D15** (no audio/video allowlist or storage design yet).

## Pedagogical & Safety Design (`M1-L01`)
- **Oral/read-aloud Kindergarten entry:** Parent reads every word and choice aloud; bracketed English sound guides (`OH-lah`, `BWEH-nohs DEE-ahs`, `BWEH-nahs TAR-dehs`, `BWEH-nahs NOH-chehs`, `meh YAH-moh`, `KOH-moh teh YAH-mahs`, `MOO-choh GOO-stoh`, `ee-gwahl-MEHN-teh`, `ah-DYOHS`, `AH-stah LWEH-goh`) let non-Spanish-speaking parents introduce the phrases comfortably.
- **Regional & privacy care:** Accepts `chao`/`chau`, `¿Qué tal?`, `¿Cómo estás?`, `tú`/`usted`, and Rioplatense `ll = sh`; uses unambiguous morning / 4:00–4:30 PM / bedtime cues; never requires hugs or cheek kisses; accepts a toy or fictional character name.
- **Structure:** `11` worksheet items (`3` guided with non-leaking hints, `6` independent, `1` apply speaking mission, `1` extension) + `24` scored check items (`greetings-and-goodbyes` 12 + `names-and-meeting` 12; `mastery` `6/8` `75%`, `review` `4/5` `80%`) + separate `12`-item `private-practice/m1-l01.json` (`6 + 6`, `2/2/2` halves, zero hints/figures, `prompt <= 280`, labels `<= 45`).
- **Clean distractors:** Valid Spanish distractor phrases only (zero broken grammar) and unambiguous keys (e.g., `nm-04` never puts `Mucho gusto` as a wrong reply to `Mucho gusto`).

## Checks Passed
- `sh docs/handoffs/ag-gk-spanish-m1-pilot/run.sh`: exited `0`.
- `check.mjs`: `ok: true`, `count: 1`, **0 advisories**, scope parity, `checkLesson` (`0` problems), `Grade 0 Spanish` header print leak checks, `readingSheet` exact identity match, `1,000` `mastery` (`6/8`, `75%`) + `1,000` `review` (`4/5`, `80%`) draws covering all `24` check items, temp `k-garden-seed-counter` Freeze 2 pin trial (`0` problems), and negative `check-separate` rejection.
- `probe.py`: `ALL PROBE CHECKS PASSED` across all 3 groups (`greetings-and-goodbyes`: `maxLen=5/12, alphaF=3/12, alphaL=4/12`; `names-and-meeting`: `maxLen=5/12, alphaF=2/12, alphaL=4/12`; `practice-all-12`: `maxLen=5/12, alphaF=3/12, alphaL=5/12`; `0` duplicate prompts, `0` hint leaks, `4/4/4` non-cycling slots, `2/2/2` practice halves, `most-often-right-label <= 5/12`).

## Reproduction & Limits
- Rebuild/verify from repo root: `sh docs/handoffs/ag-gk-spanish-m1-pilot/run.sh`
- Checksums: `(cd docs/handoffs/ag-gk-spanish-m1-pilot && shasum -a 256 -c SHA256SUMS --quiet)` (excludes `__pycache__`)
- Not covered: Chrome visual/PDF capture (no Chrome lease used), fluent-speaker audio recordings (blocked on D14/D15), independent human cultural review of `culture-mexico`/`culture-spain`/`culture-peru` kits and SVGs, installation, parent approval, or release.
