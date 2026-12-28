# `inteli3` Copy-Paste Guide — Beeper Multi-Voice Pack (`schema: 2`)

**Scope:** Generate all **6 owner-approved `#4188` clips** across the **4 confirmed starter English Kokoro presets** (`af_heart` default, `af_bella`, `am_michael`, `bf_emma`) — extensible to **unlimited** additional `<voiceId>` subfolders anytime (`#4193`/`#4194`/`#4195`/`#4198`).
**Approved script lock:** `docs/handoffs/clapp-story-p1-beeper-script/script.json` (`SHA-256: 5cee77e85b1f7c877868be353039576c2d7ee6b2c3914df11623e31759340a15`, approved 2026-12-28).
**Spanish voice note:** `ef_dora` was approved for **future Spanish stories** (`#4201`), and stays excluded from English Grade 2 Math Beeper clips.
**Branch:** `voice-offload-beeper-p1` (live on GitHub at `8282bda7`, flat name avoids colliding with `voice-offload-staging` — **never push to `main`**).

> Full runbook & scorecard: `docs/handoffs/ag-inteli3-kokoro-github-handoff/RUNBOOK.md` and `AUDITION_PACK_SPEC.md`.

## 1. Confirm Inputs on `inteli3`

```bash
git fetch origin
git checkout voice-offload-beeper-p1
shasum -a 256 docs/handoffs/clapp-story-p1-beeper-script/script.json
# Expect: 5cee77e85b1f7c877868be353039576c2d7ee6b2c3914df11623e31759340a15
```

If the hash differs, **STOP** and ask in `coord/gekeducation`.

## 2. Generate All 6 Clips per Voice via Concierge-Kokoro

Use `docs/handoffs/ag-inteli3-beeper-audition-pack/audition-input.json` (6 clips: `scene-1`, `scene-2`, `scene-2-hint`, `scene-3`, `scene-3-hint`, `scene-4`). Synthesize **each clip in full** from its exact `spokenText` (never splice single words or numbers).

Confirmed baseline (`#4194`, 21/21 real Kokoro WAV samples):
- **`sampleRate: 24000` Hz, `channels: 1` (mono), 16-bit PCM WAV** (~48 KB/s master).
- Start at `speed: 0.95` (also audition `1.0` if desired).
- **Recommended delivery copy (`#4181`):** keep lossless `.wav` masters outside `site/`, and transcode delivery copies to **mono `.mp3` (64–96 kbps CBR)** matching `publish/allowlist.json`.

Starter folder layout (**add unlimited `<voiceId>` folders later — no 4-voice cap!**):

```text
docs/handoffs/inteli3-voice-beeper-gear-dispatch/
  audio/
    af_heart/
      scene-1.mp3  scene-2.mp3  scene-2-hint.mp3  scene-3.mp3  scene-3-hint.mp3  scene-4.mp3
    af_bella/
      scene-1.mp3  scene-2.mp3  scene-2-hint.mp3  scene-3.mp3  scene-3-hint.mp3  scene-4.mp3
    am_michael/
      scene-1.mp3  scene-2.mp3  scene-2-hint.mp3  scene-3.mp3  scene-3-hint.mp3  scene-4.mp3
    bf_emma/
      scene-1.mp3  scene-2.mp3  scene-2-hint.mp3  scene-3.mp3  scene-3-hint.mp3  scene-4.mp3
    # Append Voice #5, #10, #25 as audio/<voiceId>/<clipId>.mp3 + new voices[] entry!
    narration-manifest.json   # schema: 2, starting from beeper-approved-manifest.draft.json
  masters/                    # optional lossless 24 kHz mono WAV masters (never under site/)
    af_heart/*.wav ...
  phonetic-lexicon.json       # shared lexicon pinned by lexiconSha256
  NOTES.md
  SHA256SUMS
```

*(Note: `displayName` values in `beeper-approved-manifest.draft.json` — `"Heart"`, `"Bella"`, `"Michael"`, `"Emma"` — are friendly placeholders Jay can rename freely anytime without regenerating audio. Never show `"Kokoro"` or preset IDs like `"af_heart"` in child-facing UI.)*

## 3. Adding More Voices Later (Voice #5, #10, #25…)

1. Verify `script.json` SHA-256 still matches `5cee77e8…` (all voices speak identical approved text).
2. Generate all 6 clips into `audio/<newVoiceId>/` at `24000` Hz mono.
3. Append one new object to `voices[]` in `audio/narration-manifest.json` (leave `defaultVoice` and existing voice entries untouched).
4. Listen start-to-finish, record `listenedBy` + `listenedOn`, and re-run `verify-story-audio.mjs --mode=approved`.

## 4. Verify & Checksum Before Pushing

```bash
node docs/handoffs/ag-inteli3-kokoro-github-handoff/verify-story-audio.mjs \
  docs/handoffs/inteli3-voice-beeper-gear-dispatch/audio/narration-manifest.json \
  --mode=synthesized \
  --script docs/handoffs/clapp-story-p1-beeper-script/script.json \
  --lexicon docs/handoffs/inteli3-voice-beeper-gear-dispatch/phonetic-lexicon.json \
  --allowlist publish/allowlist.json
# Add --allow-wav ONLY when checking WAV masters before MP3 transcoding.
```

After full start-to-finish listening per voice, populate `listenedBy` & `listenedOn`, re-run with `--mode=approved`, then:

```bash
cd docs/handoffs/inteli3-voice-beeper-gear-dispatch
shasum -a 256 audio/narration-manifest.json audio/*/* phonetic-lexicon.json NOTES.md > SHA256SUMS
shasum -a 256 -c SHA256SUMS
```

## 5. Push Back to Staging Branch (Never `main`)

```bash
cd "$(git rev-parse --show-toplevel)"
git add docs/handoffs/inteli3-voice-beeper-gear-dispatch
git commit -m "Stage multi-voice Kokoro narration pack for beeper-gear-dispatch (schema 2)"
git push origin voice-offload-beeper-p1
```

Post the commit SHA, `SHA256SUMS` digest, `kokoroVersion`, `modelSha256`, `lexiconSha256`, and voice list in `coord/gekeducation`.
