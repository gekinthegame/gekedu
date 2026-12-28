# `inteli3` Concierge-Kokoro ↔ GitHub Audio Runbook

**Status:** Phase 1 handoff spec only (`docs/STORY_LESSONS_BUILD_PLAN.md`, 2026-12-28). **Zero audio has been generated.** No changes to `site/`, `api/`, `content/`, `assets/`, `package.json`, `scripts/`, `main` (`476d97bc`), or `integ-prebeta-combined` (`861c4108`).

## 1. Hard Gates (Stop If Any Fail)

1. **Approved script first:** Never run Kokoro on a draft script or stale placeholder text. The owner (Jay) must explicitly approve the final `script.json` (`script` + `spokenText`) before any synthesis starts.
2. **Approved voice first:** Run the 60-second Voice Audition Pack (`AUDITION_PACK_SPEC.md`) only after script approval. Record the owner's chosen preset voice name(s) and `speed` before synthesizing full story packs.
3. **Full-scene clips only:** Generate **one clip per scene or hint** (`scene-1`, `scene-2`, `scene-2-hint`, ...). Never synthesize a single word, letter, or number by itself and never splice words into an existing clip. If a question does not rise or a word sounds wrong, fix `spokenText` (or `phoneticOverrides`) and regenerate the entire clip.
4. **No live AI & no personal data:** All audio is pre-generated ahead of time. Zero child names, family names, tokens, API keys, or local paths containing personal info may appear in `script`, `spokenText`, `narration-manifest.json`, or `phonetic-lexicon.json`.
5. **Human listening gate:** A person listens to the complete story from start to finish before owner approval (`listenedBy`, `listenedOn`). **Owner (Jay) personally checks all phonics and Spanish audio** before sign-off.
6. **Git safety:** Never push directly to `main`. Push only to an isolated flat-named audio branch on `https://github.com/gekinthegame/gekedu.git` (e.g., `voice-offload-<storyId>` — flat names avoid ref collisions with existing branch `voice-offload-staging`).

## 2. Format & Publish Budget (`publish/allowlist.json`)

Current repo publish rules (`publish/allowlist.json`):

- **Allowed extensions:** `.html`, `.css`, `.js`, `.json`, `.webmanifest`, `.svg`, `.png`, `.webp`, `.ico`, `.woff2`, **`.mp3`**
- **Not yet allowed:** **`.wav`** (rejected by `tools/check-publishable.mjs` under `site/` unless Phase 2 explicitly updates `publish/allowlist.json`).
- **Per-file limit:** `maxFileBytes: 2000000` (2,000,000 bytes ≈ 1.91 MiB).

**Recommended dual-artifact rule:**
- Keep **lossless mono `.wav`** (24 kHz 16-bit PCM, typical 40-word clip ≈ 600–860 KB) on `inteli3` (or inside `docs/handoffs/inteli3-voice-<storyId>/masters/` — never under `site/`) as the reproducible Kokoro master.
- For **published / app-facing bundles**, either:
  - **(Recommended for immediate `check:publish` compatibility)** Transcode each master `.wav` to **mono `.mp3`** (64–96 kbps CBR, ~100–200 KB per scene) and reference `audio/<id>.mp3` in `audio/narration-manifest.json`; **or**
  - **(Requires Phase 2 `publish/allowlist.json` amendment)** Ship `.wav` directly once `@claude` + owner approve adding `".wav"` to `publish/allowlist.json` (still strictly ≤ 2,000,000 bytes per clip).

`verify-story-audio.mjs` validates **both** `.wav` (parsing `RIFF`/`WAVE`/`fmt `/`data` chunks directly to cross-check `sampleRate`, `channels`, and `durationMs`) and `.mp3`, enforces the 2,000,000-byte limit, and flags `.wav` against `publish/allowlist.json` unless `--allow-wav` is passed.

## 3. Deterministic Multi-Voice Folder Layout (`schema: 2`, `#4193`/`#4195`/`#4198`)

Every delivered story audio pack scales cleanly to **unlimited voices** (zero 4-voice cap; starter English presets: `af_heart` default, `af_bella`, `am_michael`, `bf_emma`; `ef_dora` held until Jay's Spanish verdict):

```text
docs/handoffs/inteli3-voice-<storyId>/
  audio/
    <voiceId>/             # e.g. af_heart/, af_bella/, am_michael/, bf_emma/, ...
      scene-1.mp3          # (or .wav master during Phase 1 checks)
      scene-2.mp3
      scene-2-hint.mp3
      scene-3.mp3
      scene-3-hint.mp3
      scene-4.mp3
    narration-manifest.json
  masters/                 # optional lossless 24 kHz mono WAV masters (never under site/)
  phonetic-lexicon.json    # copy of shared lexicon pinned by lexiconSha256
  SHA256SUMS
  NOTES.md                 # listening notes, any re-takes, voice audition ref
```

Verified real Kokoro WAV baseline (`#4194`, 21/21 samples): **`sampleRate: 24000` Hz, `channels: 1` (mono), 16-bit PCM WAV (~48 KB/s)**. For Phase 1 (*Beeper's Gear Dispatch*, `grade-2/math/m2-l04`, `storyId: "beeper-gear-dispatch"`), the approved `#4188` script (`script.json` `5cee77e8…`) defines **6 clips per voice** totaling **117 spoken words** (`S2: 16+21=37`, `S3: 18+18=36` per `#4174`/`#4176`). Keep `scene-2-hint-2` and `scene-3-hint-2` removed.

## 4. `audio/narration-manifest.json` Contract (`schema: 2` Primary; `schema: 1` Legacy)

All field names use `camelCase`, frozen in `#4198` (extending `#4170`/`#4181`/`#4193`/`#4194`/`#4195`):

Top level:
- `schema`: `2`
- `lessonId`: e.g. `"grade-2/math/m2-l04"`
- `storyId`: e.g. `"beeper-gear-dispatch"`
- `engine`: `"kokoro"`
- `kokoroVersion`, `modelSha256`, `lexiconSha256`, `generatedOn`: non-null when synthesized/approved (`null` allowed in `--mode=draft`)
- `defaultVoice`: starting `voiceId` (e.g. `"af_heart"`), **must exist in `voices[]`**
- `voices`: extensible array (1+ entries; no upper cap)

Each voice object in `voices[]`:
- `voiceId`: safe folder slug (`^[a-z0-9][a-z0-9_-]{0,63}$`)
- `displayName`: friendly child-facing label (**never `"Kokoro"` or preset IDs like `af_heart`**)
- `kokoroVoice`: exact Apache 2.0 Kokoro preset ID (`"OWNER_PENDING"` only in `--mode=draft`)
- `speed`: positive number (typical `0.95`–`1.0`); `null` in `--mode=draft`
- `listenedBy`, `listenedOn`: non-null per voice in `--mode=approved` (`null` until listened)
- `clips`: ordered array of clip objects

Each clip object in `voice.clips[]`:
- `id`: `"scene-1"`, `"scene-2"`, `"scene-2-hint"`, ...
- `file`: `"audio/<voiceId>/<id>.wav"` or `"audio/<voiceId>/<id>.mp3"` (exact match to `voiceId` and `id`)
- `sha256`, `bytes`, `durationMs`: non-null when synthesized/approved (`null` in `--mode=draft`); `bytes <= 2000000`, `durationMs <= 45000`
- `sampleRate`: `24000` baseline (`null` allowed in `--mode=draft`; warns if `!== 24000`)
- `channels`: `1` mono baseline (`null` allowed in `--mode=draft`; warns if `!== 1`)
- `script`: approved scene narration text, **byte-for-byte identical** to `script.json` and across every voice
- `spokenText`: exact text sent to Kokoro after number-to-word and `phoneticOverrides` substitutions
- `phoneticOverrides`: array of `{ "word": "...", "spokenAs": "..." }` (`[]` if none)
- `scriptApprovedBy`: e.g. `"owner"` (`null` only in `--mode=draft`)

*(Legacy `schema: 1` single-voice manifests remain supported by `verify-story-audio.mjs` for backward compatibility.)*

## 5. Step-by-Step `inteli3` ↔ GitHub Workflow

1. **Pull approved inputs on `inteli3`:**
   ```bash
   git fetch origin
   git checkout voice-offload-beeper-p1
   ```
   Confirm the owner-approved `script.json` SHA-256 matches the room approval message before touching Kokoro.
2. **Generate via Concierge-Kokoro (offline/local on `inteli3`):**
   - Load the pinned Kokoro model weights and record `kokoroVersion` + `modelSha256`.
   - Apply shared `phonetic-lexicon.json` entries (record `lexiconSha256` and per-clip `phoneticOverrides`).
   - Synthesize **one full clip per `id`** from `spokenText` at the owner-selected `voice` and `speed`.
   - Measure actual file `sha256`, `bytes`, `durationMs`, `sampleRate`, and `channels` directly from the written file.
   - Do **not** alter `script` — it must remain byte-for-byte identical to the approved caption text.
3. **Verify before listening:**
   ```bash
   node docs/handoffs/ag-inteli3-kokoro-github-handoff/verify-story-audio.mjs \
     docs/handoffs/inteli3-voice-beeper-gear-dispatch/audio/narration-manifest.json \
     --mode=synthesized \
     --script docs/handoffs/clapp-story-p1-beeper-script/script.json \
     --lexicon docs/handoffs/inteli3-voice-beeper-gear-dispatch/phonetic-lexicon.json \
     --allow-wav   # omit once publishing .mp3 or after allowlist adds .wav
   ```
4. **Human full-story listen:**
   - Listen to every clip inside the standalone player (and check rising question intonation, numbers, `"Uh-oh"`, `"two-step"`).
   - If any clip sounds wrong, update `phonetic-lexicon.json` / `spokenText`, regenerate the **entire** clip, and re-verify.
   - Fill `listenedBy` and `listenedOn` only after listening start-to-finish.
5. **Final approved check & checksums:**
   ```bash
   node docs/handoffs/ag-inteli3-kokoro-github-handoff/verify-story-audio.mjs \
     docs/handoffs/inteli3-voice-beeper-gear-dispatch/audio/narration-manifest.json \
     --mode=approved \
     --script docs/handoffs/clapp-story-p1-beeper-script/script.json \
     --lexicon docs/handoffs/inteli3-voice-beeper-gear-dispatch/phonetic-lexicon.json
   (cd docs/handoffs/inteli3-voice-beeper-gear-dispatch && shasum -a 256 audio/* phonetic-lexicon.json NOTES.md > SHA256SUMS)
   ```
6. **Push staging branch to GitHub (never `main`):**
   ```bash
   git add docs/handoffs/inteli3-voice-beeper-gear-dispatch
   git commit -m "Stage Kokoro narration pack for beeper-gear-dispatch"
   git push origin voice-offload-beeper-p1
   ```
   Post the branch name, commit SHA, `SHA256SUMS` digest, `kokoroVersion`, `modelSha256`, `lexiconSha256`, `voice`, `speed`, and total duration in `coord/gekeducation` for owner approval and integration.
7. **After owner approval (Mac pull):**
   - Pull the staging branch on Mac, re-run `shasum -a 256 -c SHA256SUMS` and `verify-story-audio.mjs --mode=approved`, then copy the verified files into the target prototype (Phase 1) or versioned lesson folder (Phase 2+).

## 6. Shared `phonetic-lexicon.json` Rule

Keep one shared file across all stories (see `phonetic-lexicon.example.json` for schema). Every entry tracks:
- `word`: exact source token or phrase (e.g. `"Uh-oh"`)
- `spokenAs`: Kokoro-friendly respelling (e.g. `"Uh oh"`)
- `scope`: `"global"` or `"en"` / `"es"` / `"lesson:<lessonId>"`
- `notes`: why the fix was needed
- `verifiedOn`: ISO date when a human heard and confirmed the fix

Never invent unproven fixes ahead of listening. Changing `phonetic-lexicon.json` updates `lexiconSha256` on newly generated clips; previously approved, released lessons keep their pinned clips untouched unless re-versioned.

## 7. Security & Privacy Guardrails

- Never commit `.env`, Concierge keys, GitHub tokens, or local DB/profile files.
- Never place raw student names, recordings, or test transcripts into `audio/`, `NOTES.md`, or `narration-manifest.json`.
- For future online publishing, confirm legal review is cleared (`docs/STORY_LESSONS_BUILD_PLAN.md` Phase gate rule 5) and `npm run check:publish` passes cleanly on the target `site/` tree.
