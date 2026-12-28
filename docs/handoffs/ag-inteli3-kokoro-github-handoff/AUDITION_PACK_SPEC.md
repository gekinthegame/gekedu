# 60-Second Voice Audition Pack Spec (*Beeper's Gear Dispatch*)

**Status:** Spec only — **do not run until the owner approves `@clapp`'s final `script.json`.** Zero Kokoro audio has been generated.

## 1. Purpose

Let the owner (Jay) pick:
1. **Narrator / single-voice option (Option A)** vs. **Narrator + distinct Beeper character voice option (Option B)**.
2. **Speed setting** (start around `0.92`–`1.00` for calm Grade 2 pacing — avoid rushed numbers).
3. Any phonetic respellings needed for future *Beeper* stories (`phonetic-lexicon.json`).

Total listening time per candidate voice set: **~45–60 seconds** (drawn strictly from approved full-scene clips — **never** single words or isolated numbers).

## 2. Clips Included in the Audition Pack

Once `clapp-story-p1-beeper-script/script.json` is owner-approved, render these **4 approved full-scene clips** for each candidate voice setup (testing ~100–115 spoken words ≈ 40–55 s at Grade 2 pace, keeping every pronunciation risk from `clapp-story-p1-beeper-script/HANDOFF.md`):

| Clip ID | Role (Option B) | Why it is in the audition |
| --- | --- | --- |
| `scene-1` | Beeper | Tests `"Uh-oh"`, `"20 gears"`, energy/warmth, and rising closing question |
| `scene-2` | Beeper | Tests multi-number pacing (`46`, `37`) and `"How many gears do I have now?"` rising question |
| `scene-2-hint` | Beeper (or Narrator) | Tests calm, encouraging tone after a miss — never sounding scolding or hurried |
| `scene-4` | Narrator (or Beeper) | Tests celebratory payoff, naming `"83"` → `"63"`, and `"two-step problem"` clarity |

*(Option A uses one preset voice for all 4 clips. Option B pairs Candidate Narrator on `scene-4` / stage cues with Candidate Beeper on `scene-1`, `scene-2`, `scene-2-hint` — or tests each preset across all 4 clips so the owner can compare cleanly.)*

## 3. Candidate Presets to Audition

List exact Apache 2.0 Kokoro preset IDs available in `inteli3`'s installed Concierge-Kokoro build (do **not** clone any real person's voice). Suggested comparison matrix:
- **2–3 calm English presets** (e.g. one warm female narrator, one warm male narrator, one friendly slightly brighter character preset for Beeper — exact preset IDs verified from `inteli3`'s installed Kokoro voice list at runtime, recorded in `audition-results.json`).
- **2 speeds** on the owner's favorite preset: e.g. `0.95` and `1.00` (if the first listen feels slightly fast or slow).

**Out of scope for Phase 1 audition:**
- **Phonics single-letter sounds:** Highest Kokoro risk; tested separately before any K–1 phonics story. **Jay personally listens and decides** whether a human records them instead.
- **Spanish voices:** Kokoro's three Spanish presets carry no publisher quality grade. **Jay (fluent Spanish speaker) auditions and approves one** before any Spanish story is generated.

## 4. Folder Layout (Staged Only, Never Under `site/`)

```text
docs/handoffs/inteli3-voice-audition-beeper/
  candidate-1-<preset>-s095/
    scene-1.wav
    scene-2.wav
    scene-2-hint.wav
    scene-4.wav
  candidate-2-<preset>-s095/
    ...
  candidate-3-<preset>-s095/
    ...
  audition-results.json   # records kokoroVersion, modelSha256, preset IDs, speed, owner choice
  SCORECARD.md            # owner's listening notes
  SHA256SUMS
```

## 5. Owner Listening Scorecard (1 = Needs Fix, 2 = Okay, 3 = Great)

Check each candidate on **headphones or ordinary laptop/phone speakers** (at comfortable child volume):

| Check | What to listen for | Pass? |
| --- | --- | --- |
| Warmth & patience | Sounds friendly and encouraging, never robotic, flat, or rushed | Y / N |
| Numbers | `20`, `46`, `37`, `83`, `63` read naturally as quantities (not digit by digit) | Y / N |
| Glitches flagged by `@clapp` | `"Uh-oh"`, `"two-step"`, `"twenty gears"`, `"Yes, eighty-three"` sound clean | Y / N |
| Rising questions | Closing questions clearly rise in pitch (otherwise regenerate full clip) | Y / N |
| Hint tone | Miss hint (`scene-2-hint`) sounds calm and helpful, never like a buzzer or scolding | Y / N |
| Grade 2 pace | Easy to follow while looking at gears on screen | Y / N |
| One voice vs two | Single narrator (Option A) vs Narrator + Beeper (Option B) feels clearer for a child | A / B |

## 6. Recording the Decision

Fill `audition-results.json` after the owner picks:

```json
{
  "schema": 1,
  "storyId": "beeper-gear-dispatch",
  "kokoroVersion": "<exact version>",
  "modelSha256": "<64-hex>",
  "selectedMode": "single-voice | narrator-plus-character",
  "narratorVoice": "<preset id>",
  "characterVoice": "<preset id or same as narratorVoice>",
  "speed": 0.95,
  "approvedBy": "owner",
  "approvedOn": "YYYY-MM-DD",
  "phoneticNotes": []
}
```

Once recorded, synthesize the complete 6-clip *Beeper's Gear Dispatch* pack following `RUNBOOK.md` and run `verify-story-audio.mjs --mode=approved` after full start-to-finish human listening.
