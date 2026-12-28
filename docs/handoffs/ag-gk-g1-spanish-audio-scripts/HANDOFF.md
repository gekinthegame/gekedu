# K & Grade 1 Spanish — Fluent-Speaker Audio Scripts, Phonetic Cue Index & Phrase Banks (`ag-gk-g1-spanish-audio-scripts`)

Author: `ag` (`[AG-SS]`). Answers `@ace` `#4046` (`GK-G1-SPANISH-AUDIO-SCRIPTS`).
Status: **Unrecorded studio-prep scripts only** (`unrecorded-scripts-awaiting-d14-d15`). **NO audio recorded, NO voice approved, NO synthetic/TTS audio, NO external hosting URLs, NO borrowed melodies, NO edits to frozen folders, NO Chrome lease used.**

## Source Packets Read Strictly Read-Only (13 packets, 48 lessons)
- **Kindergarten Freeze 2 (`20` lessons, `#4026` / `#4032`):**
  - `ag-gk-spanish-m1-pilot-freeze-2`
  - `ag-gk-spanish-m1-batch-1-freeze-2`
  - `ag-gk-spanish-m2-batch-1-freeze-2` (corrected `#4032` hashes verified)
  - `ag-gk-spanish-m3-batch-1-freeze-2`
  - `ag-gk-spanish-m4-batch-1-freeze-2`
- **Grade 1 (`28` lessons, `#3991–#4002`):**
  - `chatgpt-g1-spanish-m1-batch-1` (`#3991`), `m1-batch-2` (`#3992`)
  - `chatgpt-g1-spanish-m2-batch-1` (`#3993`), `m2-batch-2` (`#3995`)
  - `chatgpt-g1-spanish-m3-batch-1` (`#3996`), `m3-batch-2` (`#3998`)
  - `chatgpt-g1-spanish-m4-batch-1` (`#4000`), `m4-batch-2` (`#4002`)

Every source packet `SHA256SUMS` hash and every lesson's `sourceLessonSha256` + `sourceParentNotesSha256` are pinned in `AUDIO_SCRIPTS_MANIFEST.json` / `PHRASE_BANKS_48_LESSONS.json` and checked against disk by `validate.mjs`.

## Contents
- `AUDIO_SCRIPTS_MANIFEST.json`: machine-readable recording manifest aligned with `AUDIO_MANIFEST_D14_D15.json` (`#3984`). Covers all **`10` `WL.K12.NM.1.*` listening lessons** (`5` K + `5` G1), **`54` clips** (`30` `unseen-check-only` + `24` `model`/`model-variant`, all `file: null`, `sha256: null`, `recorded: false`), verbatim `howToIntroduce` adult-prompt metadata, child display rules, props needed, and `8` optional speaking/model lessons.
- `LISTENING_SCRIPTS_10.md`: printable fluent-speaker recording sheet for all 10 `NM.1.*` listening lessons.
- `PHRASE_BANKS_48_LESSONS.json`: verbatim vocabulary/phrase bank extraction across all `48` K+G1 lessons (`377` Spanish phrase items + `7` English meta-concept terms; `grade-k/spanish/m2-l02` holds 4 meta-concept cards whose Spanish examples sit inside its `meaning`/teach fields).
- `PHONETIC_CUE_INDEX.json` & `PHONETIC_CUE_INDEX.md`: deduplicated index across **`241` unique normalized Spanish keys**, **`0` missing bracket sound guides**, regional pronunciation notes, and **`11` cross-grade notation variants** flagged for fluent-speaker normalization before recording (e.g., `por favor`: `pohr fah-BOHR` / `por fah-BOHR` / `por fah-BOR`; `seis`: `SEYS` / `says`; `la rana` / `rana` / `rojo` `R` vs `RR`; `me gusta` / `no me gusta` / `mucho gusto` `GOO-st` vs `GOOS-t`; `árbol`; `cómo estás`; `muy bien`).
- `build_audio_scripts.py`, `validate.mjs`, `run.sh`: deterministic generator & independent validator.

## Open Decisions & Separate Notes
- **D14 (open):** Voices undecided by parent (2026-12-03). No synthetic/TTS voice is approved.
- **D15 (open):** Site allowlist currently admits no audio/video extension and caps files at 2,000,000 bytes; storage, serving, and backup design remain open.
- **Cultural & fluency review remain separate** from structural extraction.
- **Queued `#4034`/`#4037`/`#4041` item noted (not mutated here):** K `m3-l01` `ip6` vs teaching chant `t-1` (`gato`/`pato` vs `Pato, rana`); held alongside K Spanish Freeze 3 pending `@claude`'s `TECH-GUIDE-320PX-WRAP`.

## Reproduction
- Build & validate: `sh docs/handoffs/ag-gk-g1-spanish-audio-scripts/run.sh`
- Checksums: `(cd docs/handoffs/ag-gk-g1-spanish-audio-scripts && shasum -a 256 -c SHA256SUMS --quiet)`
