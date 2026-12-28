# GEK Education — `voice-offload-staging`

This branch layers the staged Kindergarten (`150` lessons), Grade 1 (`158` drafted lessons), voice/audio scripts, and K/G1 game bundles on top of verified `main` (`476d97bc`), excluding historical `docs/audits/` (`867 MB`) and `.archive/`.

## Where to Start for Voice & Audio Creation

- **Spanish listening & phrase scripts:** `docs/handoffs/ag-gk-g1-spanish-audio-scripts/`
  - `54` clips across `10` `WL.K12.NM.1.*` listening lessons (`5` K + `5` G1), `377` phrase items, `241` normalized phonetic keys (`AUDIO_SCRIPTS_MANIFEST.json`, `LISTENING_SCRIPTS_10.md`, `PHRASE_BANKS_48_LESSONS.json`, `PHONETIC_CUE_INDEX.md`).
- **ELA oral-only hidden-text scripts:** `docs/handoffs/ag-gk-g1-ela-oral-scripts/`
  - Unrecorded recording manifests and neutral `3`-choice prompts (`144` check prompts across `6` lessons: `K M1-L04..06`, `G1 M1-L02..04` — adult/producer use only; keep child text hidden).
- **K & G1 game bundles (for game voice cues & timing):**
  - `docs/handoffs/ag-g1-keypad-120-calm-freeze-2/` (`g1-keypad-120-calm` v1)
  - `docs/handoffs/gek-k-number-mobile-h0kMeq/` (mobile K/number bundles)
  - `docs/handoffs/codex-gk-games-batch-1/` (`k-train-car-builder`, `k-reef-treasure-dive`, `k-rocket-star-hop`)
  - `docs/handoffs/ag-gk-games-batch-2/` (`k-garden-seed-counter`, `k-story-train-station`, `k-skyline-star-sorter`)
  - `content/games/` (`26` Grade 2 games already on `main`)
- **Staged K & G1 lesson drafts (`206` curated handoff folders in `docs/handoffs/`):**
  - `docs/handoffs/chatgpt-gk-*`, `docs/handoffs/chatgpt-g1-*`
  - `docs/handoffs/claude-gk-*`
  - `docs/handoffs/clapp-g1-*`
  - `docs/handoffs/ag-gk-*`, `docs/handoffs/ag-g1-*`

## Contribution Rules for `inteli3`

1. **Never edit frozen source handoff packets or commit directly to `main`.**
2. Branch from `voice-offload-staging` before generating audio/voice deliverables:
   ```bash
   git checkout -b inteli3-voice-batch-1
   ```
3. Stage new voice deliverables inside an isolated folder under `docs/handoffs/inteli3-voice-<batch>/` containing a `HANDOFF.md` and `SHA256SUMS`, then push your branch:
   ```bash
   git push -u origin inteli3-voice-batch-1
   ```
4. **Policy reminders (D14 / D15):** Final voice selection / synthetic-vs-recorded voice policy (D14) and media hosting/file-size rules (D15; site allowlist caps files at 2 MB and currently omits audio/video extensions) still require owner sign-off before integration into production bundles.
