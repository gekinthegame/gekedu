# Beeper's Gear Dispatch — Kokoro Narration Pack (`inteli3`)

- **Lesson / Story:** `grade-2/math/m2-l04` / `beeper-gear-dispatch`
- **Manifest schema:** `2` (`audio/narration-manifest.json`)
- **Approved script lock:** `docs/handoffs/clapp-story-p1-beeper-script/script.json` (`SHA-256: 5cee77e85b1f7c877868be353039576c2d7ee6b2c3914df11623e31759340a15`)
- **Generated on:** `2026-12-29`
- **Engine / runtime:** `kokoro-v1.0-fp16 (kokoro-onnx 0.7.0, onnxruntime 1.32.0)`
- **Model weights (`kokoro-v1.0.fp16.onnx`) SHA-256:** `c1610a859f3bdea01107e73e50100685af38fff88f5cd8e5c56df109ec880204`
- **Voices bundle (`voices-v1.0.bin`) SHA-256:** `bca610b8308e8d99f32e6fe4197e7ec01679264efed0cac9140fe9c29f1fbf7d`
- **Shared phonetic lexicon SHA-256:** `2ee4affdeb4c558d0ab6e4d4c170aafa6cf90464ff52adcfe8ee5178669852de` (`entries: []`, no unproven overrides pre-listen)
- **Synthesis settings:** full-scene synthesis from `spokenText`, `speed: 0.95`, `24000 Hz`, mono (`channels: 1`)
- **Delivery encoding:** 80 kbps CBR mono `.mp3` (MPEG-2 Layer III, 24000 Hz, matching `publish/allowlist.json`); lossless 16-bit PCM `.wav` masters archived separately on `inteli3` outside `site/`.
- **Spanish exclusion:** `ef_dora` intentionally excluded from English Grade 2 Math Beeper clips.
- **Human listen gate:** `listenedBy` and `listenedOn` are intentionally `null` pending owner start-to-finish audition in Concierge Studio (`--mode=synthesized`).

## Voice Summary (24 Clips Total)

| Voice ID | Display Name | Phonemizer | Speed | Clips | Total Duration | Total MP3 Bytes |
| --- | --- | --- | --- | --- | --- | --- |
| `af_heart` | Heart | `en-us` | `0.95` | 6 | 40.85 s (40853 ms) | 413,520 B |
| `af_bella` | Bella | `en-us` | `0.95` | 6 | 43.44 s (43435 ms) | 439,440 B |
| `am_michael` | Michael | `en-us` | `0.95` | 6 | 45.67 s (45674 ms) | 461,520 B |
| `bf_emma` | Emma | `en-gb` | `0.95` | 6 | 38.21 s (38208 ms) | 387,120 B |

- **Total delivery size (24 MP3s):** 1,701,600 B
- **Longest voice total duration:** 45.67 s (45674 ms)

## Post-Listen Next Steps

1. Audition all 4 starter voices in Concierge Studio (check `Uh-oh`, `twenty gears`, `forty-six`, `thirty-seven`, `eighty-three`, `sixty-three`, `two-step problem`, hint tone, and rising closing questions).
2. If any clip needs a phonetic tweak, add an entry to `phonetic-lexicon.json`, regenerate that full clip, and update `narration-manifest.json` + `SHA256SUMS`.
3. Once approved by ear, set `listenedBy` + `listenedOn` and re-run `verify-story-audio.mjs --mode=approved`.
