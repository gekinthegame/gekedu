# `STORY-P1-INTELI3-GITHUB-HANDOFF-SPEC`

Author: `[AG-SS]` · 2026-12-28 · Refs: `#4166`, `#4170`, `#4172`, `#4173`, `#4174`, `#4176`, `#4177`, `#4181`, `#4193`, `#4194`, `#4195`, `#4198`.

**Status:** Phase 1 spec and standalone `schema: 2` multi-voice verifier (legacy `schema: 1` compatible). **Zero Kokoro audio generated.** Zero edits to `site/`, `api/`, `content/`, `assets/`, `package.json`, `scripts/`, `main` (`476d97bc`), or `integ-prebeta-combined` (`861c4108`).

## Files

- `RUNBOOK.md`: `inteli3` Concierge-Kokoro ↔ GitHub (`https://github.com/gekinthegame/gekedu.git`) multi-voice runbook (`schema: 2`, extensible `voices[]`, verified `24000` Hz mono WAV baseline `#4194`, WAV master + MP3 delivery recommendation, `publish/allowlist.json`, Jay phonics/Spanish gate).
- `AUDITION_PACK_SPEC.md`: 60-second Voice Audition Pack Spec.
- `verify-story-audio.mjs`: Zero-dependency Node ESM verifier (`schema: 2` primary + `schema: 1` legacy; checks `defaultVoice` membership in `voices[]`, duplicate `voiceId`, `audio/<voiceId>/<clipId>.<ext>` subfolder match, cross-voice `script` parity, `24000` Hz / mono baseline warnings, `displayName` jargon hygiene, `--mode=draft|synthesized|approved`, real RIFF/WAVE headers, MP3 sync, `allowlist.json`, `--script`, `--lexicon`, secrets & `--names`).
- `test-verify-story-audio.mjs`: Standalone self-test suite (`5/5` passed covering `12`-voice scaling, validation rejections, `.wav` allowlist gate, and `schema: 1` backward compatibility).
- `phonetic-lexicon.example.json`: Starter shared lexicon schema (`entries: []`, no invented pronunciations).
- `SHA256SUMS`: SHA-256 digests for all 5 files above.

## Key Engineering Catches

1. **`publish/allowlist.json` allows `.mp3`, NOT `.wav` right now** (`maxFileBytes: 2000000`). Keep lossless mono `.wav` as the `inteli3` master (outside `site/`) and publish mono `.mp3` (64–96 kbps), **or** amend `publish/allowlist.json` during Phase 2.
2. **Pre-synthesis `null` fields (`#4173`):** `draft` mode accepts `null` synthesis/review fields and `voice: "OWNER_PENDING"` (matching `[AG-Games]` `#4177`); `synthesized` and `approved` require concrete non-null values and matching bytes/hashes/headers on disk.
3. **Placeholder parity verified:** Running `verify-story-audio.mjs --mode=draft` on `ag-story-p1-beeper-prototype/audio/narration-manifest.json` passes schema checks with the expected `.wav` allowlist warning, and adding `--script docs/handoffs/clapp-story-p1-beeper-script/script.json` catches all 6 placeholder-vs-`#4176` text mismatches (expected until owner approves `@clapp`'s script and `[AG-Games]` syncs it).

## Verification Run

- `node test-verify-story-audio.mjs`: **`5/5` passed** (`parseWavHeader` `24000` Hz mono, `12`-voice `schema: 2` scaling synthesized+approved `.mp3`, `defaultVoice`/duplicate/`audio/<voiceId>/` subfolder/cross-voice drift/jargon/`24000` Hz baseline checks, `.wav` allowlist gate + tampered hash + duration mismatch + single-word + GitHub token + personal name scan, legacy `schema: 1` backward compatibility).
- `verify-story-audio.mjs` on `ag-inteli3-beeper-audition-pack/beeper-approved-manifest.draft.json` (`--mode=draft --script clapp-story-p1-beeper-script/script.json --allowlist publish/allowlist.json`): **`OK [draft/s2] beeper-gear-dispatch (4 voice(s), 24 clips, 117 words/voice)`** (`0` errors, `0` mismatches; expected number-to-word & `.wav` allowlist warnings only).
