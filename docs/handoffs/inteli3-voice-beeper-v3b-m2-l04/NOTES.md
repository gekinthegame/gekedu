# Beeper's Gear Dispatch (`grade-2/math/m2-l04`) — Locked Production Voice Pack (`inteli3`)

- **Batch:** Batch 0 (`inteli3-voice-beeper-v3b-m2-l04`)
- **Lesson / Story:** `grade-2/math/m2-l04` / `beeper-gear-dispatch`
- **Manifest schema:** `2` (`audio/narration-manifest.json`)
- **Approved script lock SHA-256:** `5cee77e85b1f7c877868be353039576c2d7ee6b2c3914df11623e31759340a15`
- **Generated on:** `2026-12-30`

## Voice Identity & Performer

- **Voice ID:** `beeper`
- **Display Name:** `Beeper`
- **Performer:** `zilly` (Beeper role canon)
- **Locked Voice Profile:** `v3b` (kid-robot boyish pure-male)

## Locked Production Recipe & Pinned Models

- **Acting Engine:** `isaiahbjork/orpheus-3b-0.1-ft-Q4_K_M-GGUF` (`Apache-2.0`, revision `af161b11022b996f8ae2f54d79b8ff71c5a3fb58`, `orpheus-3b-0.1-ft-q4_k_m.gguf` SHA-256 `18284d3efd9831d0a8409f5f5877c84bff69009df7c3db818e904dccea6b6c55`), served via local Ollama (`max_tokens=2400` engine default).
- **Audio Codec:** `hubertsiuzdak/snac_24khz` (`MIT`, revision `d73ad176a12188fcf4f360ba3bf2c2fbbe8f58ec`, `pytorch_model.bin` SHA-256 `4b8164cc6606bfa627f1a784734c1e539891518f1191ed9194fe1e3b9b4bff40`).
- **Voice Conditioning:** 1-shot SNAC conditioning on the **unpitched** pure-male `am_puck` `scene-1` reference (zero female blend; conditioning unpitched avoids Orpheus's pre-pitched female-cluster snap).
- **Post-Render Age Shaping:** Artifact-free `soxr_vhq` resampling at `x1.18` (+18%, ~2.86 semitones).
- **Loudness Normalization:** Active-speech RMS matched tightly to `-20.4 dBFS` (`-20.42` to `-20.40 dBFS`, `0.02 dB` spread; peak `<= 0.89`, `0` clipping).
- **Delivery Encoding:** `24000 Hz` mono, strict `80 kbps` CBR MPEG-2 Layer III (`.mp3`, `0` ID3 tags, matching `publish/allowlist.json`).
- **Lossless Masters:** 16-bit PCM `.wav` masters archived separately outside `site/` on the voice production node.
- **Craft & Pedagogy Rules:** Zero ALL-CAPS in speakable text; numbers spoken cleanly and unhurried; narration never reveals an answer before the child's turn; hints drop energy into a calm, warm coaching beat.

## Clips (6 Clips — 75.64 s, 761,280 B Total)

| Clip ID | Relative Path | Duration | Bytes | SHA-256 |
| --- | --- | --- | --- | --- |
| `scene-1` | `audio/beeper/scene-1.mp3` | `10920 ms` | `109,920 B` | `c4ecbd37279093b9d02e7d0328604b84e34c9f7536e28ff14e3f706e9668dedf` |
| `scene-2` | `audio/beeper/scene-2.mp3` | `12728 ms` | `128,160 B` | `b85214ef55f83c5fbd9cb0f1ac163abcad5533783c221d6da3b4321954bf2f67` |
| `scene-2-hint` | `audio/beeper/scene-2-hint.mp3` | `13668 ms` | `137,520 B` | `e020f5c1e7a22b0fa67769fb03533322eb92740e71a681bcbdaeae3a6209144c` |
| `scene-3` | `audio/beeper/scene-3.mp3` | `12800 ms` | `128,880 B` | `082997acc26d00493653e1036b8ebe164cc34682923f2faa5df307996f25d894` |
| `scene-3-hint` | `audio/beeper/scene-3-hint.mp3` | `9256 ms` | `93,360 B` | `850e5c79bb2568121b5e5420dd2f476355a1f52f118ae258504587087781b172` |
| `scene-4` | `audio/beeper/scene-4.mp3` | `16271 ms` | `163,440 B` | `282ff2aecf940b4247e96517ebec6dabfb7e764c7734f0708fcbc5cf1e681f87` |

## QA & Human Listen-Gate Contract

- **Audio QA (`ag-qa`):** 6/6 PASS (encoding, loudness, clean starts/trails, direct ear-check across all 6 scenes, byte-for-byte match against Concierge Studio staging).
- **Manifest Contract:** `listenedBy` and `listenedOn` remain `null` in `audio/narration-manifest.json` per the immutable-kit contract (owner listen-gate passed in Concierge Studio on `2026-12-30`).
