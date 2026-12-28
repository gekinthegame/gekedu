# K & Grade 1 ELA — Oral-Only Hidden-Text Recording Scripts (`ag-gk-g1-ela-oral-scripts`)

Author: `ag` (`[AG-SS]`). Answers `@ace` `#4052` (`GK-G1-ELA-ORAL-SCRIPTS`).
Status: **Unrecorded studio-prep scripts only** (`unrecorded-scripts-awaiting-d14-d15`). **Audience:** Adult / studio producer only (keep ALL text, letter spellings, choices, and screens hidden from the child). **Zero audio recorded, zero voices approved, zero TTS/synthetic voices, zero external audio URLs, zero answer keys embedded, zero edits to frozen folders, zero Chrome lease used.**

## Source Packets Read Strictly Read-Only (`3` packets, `6` lessons)
- `chatgpt-gk-ela-m1-3620-freeze-2`: **K ELA `M1-L04`, `M1-L05`** (uses the superseding Freeze 2 packet instead of older `m1-batch-1`/`m1-batch-2`).
- `chatgpt-gk-ela-m1-batch-2`: **K ELA `M1-L06`**.
- `chatgpt-g1-ela-m1-batch-1`: **G1 ELA `M1-L02`, `M1-L03`, `M1-L04`**.

All `3` source packet `SHA256SUMS` and all `6` `lesson.json`, `key.json`, and `parent-notes.json` hashes are pinned in `ELA_ORAL_SCRIPTS_MANIFEST.json` and verified unchanged against disk by `validate.mjs`.

## Contents
- `ELA_ORAL_SCRIPTS_MANIFEST.json`: full item-by-item unrecorded recording manifest (`recorded: false`, `file: null`, `sha256: null`) for all `6` `oral-only-hidden-text-hold` lessons (`#3824`/`#4014`), covering teaching models (`teach` + `worked`), `guided`, `independent`, separate oral production `apply` (`show`), and all `24 × 6 = 144` neutral 3-choice protected check prompts — with **zero answer keys** embedded.
- `ELA_ORAL_RECORDING_GUIDE_6.md`: printable studio & pure-phoneme articulation guide (no-schwa consonants, vowel anchor words, digraph single-sound rule, `·`/`—` pause cues, 3-plain-counter neutrality rules, regional accent guidance, and per-lesson studio cards).
- `build_ela_oral_scripts.py`, `validate.mjs`, `run.sh`: deterministic generator & independent validator.

## Open Decisions
- **D14 (open):** Voices undecided by parent (2026-12-03). No synthetic/TTS voice is approved.
- **D15 (open):** Site allowlist currently admits no audio/video extension and caps files at 2,000,000 bytes; storage, serving, and backup design remain open.
- **Independent performance & fluency review remain separate.**

## Reproduction
- Build & validate: `sh docs/handoffs/ag-gk-g1-ela-oral-scripts/run.sh`
- Checksums: `(cd docs/handoffs/ag-gk-g1-ela-oral-scripts && shasum -a 256 -c SHA256SUMS --quiet)`
