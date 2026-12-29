# Beeper's Gear Dispatch — Kokoro Multi-Voice Pack (`inteli3`)

- **Lesson / Story:** `grade-2/math/m2-l04` / `beeper-gear-dispatch`
- **Manifest schema:** `2` (`audio/narration-manifest.json`)
- **Approved script lock:** `docs/handoffs/clapp-story-p1-beeper-script/script.json` (`SHA-256: 5cee77e85b1f7c877868be353039576c2d7ee6b2c3914df11623e31759340a15`)
- **Generated on:** `2026-12-29`
- **Engine / runtime:** `kokoro-v1.0-fp16 (kokoro-onnx 0.7.0, onnxruntime 1.32.0)`
- **Model weights (`kokoro-v1.0.fp16.onnx`) SHA-256:** `c1610a859f3bdea01107e73e50100685af38fff88f5cd8e5c56df109ec880204`
- **Voices bundle (`voices-v1.0.bin`) SHA-256:** `bca610b8308e8d99f32e6fe4197e7ec01679264efed0cac9140fe9c29f1fbf7d`
- **Shared phonetic lexicon SHA-256:** `2ee4affdeb4c558d0ab6e4d4c170aafa6cf90464ff52adcfe8ee5178669852de` (`entries: []`, no unproven overrides pre-listen)
- **Loudness matching:** Active-speech RMS matched to ~`-20.4 dBFS` across all 12 voices (`-1.0 dBFS` peak ceiling, zero clipping) so switching voices mid-story has zero volume jumps.
- **Delivery encoding:** 80 kbps CBR mono `.mp3` (MPEG-2 Layer III, 24000 Hz, matching `publish/allowlist.json`); lossless 16-bit PCM `.wav` masters archived separately on `inteli3` outside `site/`.
- **Spanish exclusion:** `ef_dora` intentionally excluded from English Grade 2 Math Beeper clips.
- **Human listen gate:** `listenedBy` and `listenedOn` are intentionally `null` pending owner start-to-finish audition in Concierge Studio (`--mode=synthesized`).

## Voice Roster (12 Voices, 72 Clips Total)

| Voice ID | Display Name | Kokoro Recipe | Speed | Clips | Total Duration | Total MP3 Bytes | Character Casting Fit |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `af_heart` | Heart | `af_heart` | `0.95` | 6 | 40.85 s (40853 ms) | 413,520 B | Warm default narrator (`en-us`) |
| `af_bella` | Bella | `af_bella` | `0.95` | 6 | 43.44 s (43435 ms) | 439,440 B | Warm expressive female narrator (`en-us`) |
| `am_michael` | Michael | `am_michael` | `0.95` | 6 | 45.67 s (45674 ms) | 461,520 B | Calm friendly male narrator (`en-us`) |
| `bf_emma` | Emma | `bf_emma` | `0.95` | 6 | 38.21 s (38208 ms) | 387,120 B | Clear friendly British narrator (`en-gb`) |
| `am_puck` | Puck | `am_puck` | `1.02` | 6 | 39.17 s (39168 ms) | 396,960 B | Mischievous, energetic cartoon trickster — great for Beeper & Cosmo (Starhop Explorers) |
| `am_santa` | Bramble | `am_santa` | `0.95` | 6 | 45.33 s (45332 ms) | 458,640 B | Jolly, booming, goofy friendly giant — great for Bramble (Giggle Grove Monsters) |
| `bm_fable` | Rowan | `bm_fable` | `0.96` | 6 | 41.32 s (41323 ms) | 418,080 B | Theatrical, quirky British storyteller — great for Rowan (Lanternkeep Builders) & quirky wizards |
| `am_fenrir` | Rex | `am_fenrir` | `0.98` | 6 | 40.66 s (40661 ms) | 411,360 B | Bold, gravelly action hero — great for Skybridge Helpers & Dino adventure announcer |
| `af_sky` | Pip | `af_sky` | `1.03` | 6 | 35.77 s (35775 ms) | 362,880 B | Bright, bubbly, peppy sidekick — great for Pip the river otter & Trixie the dino |
| `af_nova` | Nova | `af_nova` | `1.0` | 6 | 37.23 s (37227 ms) | 377,280 B | Sparkling, crisp hero & explorer — great for Nova (Skybridge Helpers) & Marina (Coral Reef) |
| `beeper_bot` | Beeper Bot | `blend:0.62*am_puck+0.38*af_sky+comb_robot` | `1.04` | 6 | 37.57 s (37568 ms) | 380,640 B | Custom playful cartoon robot blend (Puck+Sky) with gentle metallic comb shimmer — built for Beeper (Sprocket Lab) |
| `giggle_goof` | Giggle Goof | `blend:0.55*am_santa+0.45*bm_fable` | `0.98` | 6 | 42.22 s (42218 ms) | 426,960 B | Custom silly theatrical cartoon buddy (Santa+Fable) — great for Giggle Grove Monsters & Sunny (Canyon Trail Rangers) |

- **Total delivery size (72 MP3s):** 4,934,400 B
- **Longest voice total duration:** 45.67 s (45674 ms)

## Post-Listen Next Steps

1. Audition all 12 voices (4 starter narrators + 8 fun/funny game-character voices) in Concierge Studio.
2. Keep any subset or rename friendly `displayName` labels anytime without regenerating audio.
3. Once approved by ear, set `listenedBy` + `listenedOn` and re-run `verify-story-audio.mjs --mode=approved`.
