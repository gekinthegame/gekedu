#!/usr/bin/env python3
"""Build docs/handoffs/ag-gk-g1-spanish-audio-scripts/ read-only from:
  - K Spanish Freeze 2 (#4026 / #4032): docs/handoffs/ag-gk-spanish-*-freeze-2/
  - G1 Spanish (#3991-#4002): ~/.local/share/concierge/gekeducation-orchestrator/docs/handoffs/chatgpt-g1-spanish-m*-batch-*/

Zero edits to any frozen folder. Zero external URLs. Zero audio recorded or approved.
Aligns with AUDIO_MANIFEST_D14_D15.json (#3984) and @ace #4046.
"""
import hashlib
import json
import re
import unicodedata
from collections import defaultdict
from pathlib import Path

HERE = Path(__file__).resolve().parent
K_ROOT = Path("/Users/quinonesfam/Desktop/gekeducation/docs/handoffs")
G1_ROOT = Path("/Users/quinonesfam/.local/share/concierge/gekeducation-orchestrator/docs/handoffs")

K_PACKETS = [
    ("ag-gk-spanish-m1-pilot-freeze-2", "#4026"),
    ("ag-gk-spanish-m1-batch-1-freeze-2", "#4026"),
    ("ag-gk-spanish-m2-batch-1-freeze-2", "#4026/#4032"),
    ("ag-gk-spanish-m3-batch-1-freeze-2", "#4026"),
    ("ag-gk-spanish-m4-batch-1-freeze-2", "#4026"),
]

G1_PACKETS = [
    ("chatgpt-g1-spanish-m1-batch-1", "#3991"),
    ("chatgpt-g1-spanish-m1-batch-2", "#3992"),
    ("chatgpt-g1-spanish-m2-batch-1", "#3993"),
    ("chatgpt-g1-spanish-m2-batch-2", "#3995"),
    ("chatgpt-g1-spanish-m3-batch-1", "#3996"),
    ("chatgpt-g1-spanish-m3-batch-2", "#3998"),
    ("chatgpt-g1-spanish-m4-batch-1", "#4000"),
    ("chatgpt-g1-spanish-m4-batch-2", "#4002"),
]

LISTENING_META = {
    "grade-k/spanish/m1-l03": {
        "audioKind": "single-word-and-short-phrase-clips",
        "childDisplayRule": "Hide written Spanish words during check; child points to body part or shows matching facial expression.",
        "propsNeeded": ["Mirror (optional)", "Clear spot for gentle pointing"],
        "clips": [
            {"id": "k-m1-l03-c01", "promptRole": "unseen-check-only", "es": "manos", "enProducerOnly": "hands", "soundGuide": "MAH-nohs", "repeats": 2, "pauseAfterSec": 3, "targetDurationSec": 4, "cue": "Read slowly twice; child wiggles hands."},
            {"id": "k-m1-l03-c02", "promptRole": "unseen-check-only", "es": "ojos", "enProducerOnly": "eyes", "soundGuide": "OH-hohs", "repeats": 2, "pauseAfterSec": 3, "targetDurationSec": 4, "cue": "Soft breathy h for j; child points near eyes."},
            {"id": "k-m1-l03-c03", "promptRole": "unseen-check-only", "es": "feliz", "enProducerOnly": "happy", "soundGuide": "feh-LEES", "repeats": 2, "pauseAfterSec": 3, "targetDurationSec": 4, "cue": "Warm tone; child shows a smile."},
            {"id": "k-m1-l03-c04", "promptRole": "unseen-check-only", "es": "cabeza", "enProducerOnly": "head (optional extra)", "soundGuide": "kah-BEH-sah", "repeats": 2, "pauseAfterSec": 3, "targetDurationSec": 4, "cue": "Optional extra; child touches head."},
            {"id": "k-m1-l03-m01", "promptRole": "model", "es": "yo", "enProducerOnly": "I / me", "soundGuide": "YOH", "repeats": 1, "pauseAfterSec": 1, "targetDurationSec": 2, "cue": "Warm teaching model."},
            {"id": "k-m1-l03-m02", "promptRole": "model", "es": "niño / niña", "enProducerOnly": "boy / girl", "soundGuide": "NEE-nyoh / NEE-nyah", "repeats": 1, "pauseAfterSec": 1, "targetDurationSec": 4, "cue": "Clear ñ = ny sound."},
            {"id": "k-m1-l03-m03", "promptRole": "model", "es": "boca", "enProducerOnly": "mouth", "soundGuide": "BOH-kah", "repeats": 1, "pauseAfterSec": 1, "targetDurationSec": 2, "cue": "Warm teaching model."},
            {"id": "k-m1-l03-m04", "promptRole": "model", "es": "triste", "enProducerOnly": "sad", "soundGuide": "TREE-steh", "repeats": 1, "pauseAfterSec": 1, "targetDurationSec": 2, "cue": "Gentle empathetic tone."},
            {"id": "k-m1-l03-m05", "promptRole": "model", "es": "¿Cómo estás? ¡Bien!", "enProducerOnly": "How are you? Good!", "soundGuide": "KOH-moh eh-STAHS / BYEHN", "repeats": 1, "pauseAfterSec": 1, "targetDurationSec": 5, "cue": "Rising question intonation then cheerful answer."},
        ],
    },
    "grade-k/spanish/m1-l05": {
        "audioKind": "slow-clear-action-direction-clips",
        "childDisplayRule": "Hide written Spanish words; clear a safe spot next to a sturdy chair. Do not model the movement first during check.",
        "propsNeeded": ["Sturdy chair", "Clear safe floor spot"],
        "clips": [
            {"id": "k-m1-l05-c01", "promptRole": "unseen-check-only", "es": "levántate", "enProducerOnly": "stand up", "soundGuide": "leh-BAHN-tah-teh", "repeats": 1, "pauseAfterSec": 2, "targetDurationSec": 3, "cue": "Soft v close to b; wait 2s."},
            {"id": "k-m1-l05-c02", "promptRole": "unseen-check-only", "es": "camina", "enProducerOnly": "walk calmly", "soundGuide": "kah-MEE-nah", "repeats": 1, "pauseAfterSec": 2, "targetDurationSec": 3, "cue": "Calm pace; wait 2s."},
            {"id": "k-m1-l05-c03", "promptRole": "unseen-check-only", "es": "aplaude", "enProducerOnly": "clap gently", "soundGuide": "ah-PLOW-deh", "repeats": 1, "pauseAfterSec": 2, "targetDurationSec": 3, "cue": "Gentle encouraging tone; wait 2s."},
            {"id": "k-m1-l05-c04", "promptRole": "unseen-check-only", "es": "para", "enProducerOnly": "stop / freeze", "soundGuide": "PAH-rah", "repeats": 1, "pauseAfterSec": 2, "targetDurationSec": 3, "cue": "Clear crisp stop cue; wait 2s."},
            {"id": "k-m1-l05-m01", "promptRole": "model", "es": "siéntate", "enProducerOnly": "sit down", "soundGuide": "SYEHN-tah-teh", "repeats": 1, "pauseAfterSec": 1, "targetDurationSec": 2, "cue": "Warm teaching model."},
            {"id": "k-m1-l05-m02", "promptRole": "model", "es": "salta", "enProducerOnly": "jump gently", "soundGuide": "SAHL-tah", "repeats": 1, "pauseAfterSec": 1, "targetDurationSec": 2, "cue": "Warm teaching model."},
            {"id": "k-m1-l05-m03", "promptRole": "model", "es": "escucha", "enProducerOnly": "listen", "soundGuide": "eh-SKOO-chah", "repeats": 1, "pauseAfterSec": 1, "targetDurationSec": 2, "cue": "Warm teaching model."},
            {"id": "k-m1-l05-m04", "promptRole": "model", "es": "mira", "enProducerOnly": "look", "soundGuide": "MEE-rah", "repeats": 1, "pauseAfterSec": 1, "targetDurationSec": 2, "cue": "Warm teaching model."},
        ],
    },
    "grade-k/spanish/m2-l01": {
        "audioKind": "everyday-polite-expression-clips",
        "childDisplayRule": "Hide written Spanish words; use pretend cup/toy props only.",
        "propsNeeded": ["Pretend cup", "Small toy box"],
        "clips": [
            {"id": "k-m2-l01-c01", "promptRole": "unseen-check-only", "es": "agua, por favor", "enProducerOnly": "water, please", "soundGuide": "AH-gwah, por fah-BOHR", "repeats": 2, "pauseAfterSec": 3, "targetDurationSec": 5, "cue": "Polite calm request; read twice."},
            {"id": "k-m2-l01-c02", "promptRole": "unseen-check-only", "es": "gracias", "enProducerOnly": "thank you", "soundGuide": "GRAH-syahs (Peninsular alt: GRAH-thyahs)", "repeats": 2, "pauseAfterSec": 3, "targetDurationSec": 4, "cue": "Warm thank-you; welcome either seseo or Peninsular th."},
            {"id": "k-m2-l01-c03", "promptRole": "unseen-check-only", "es": "ayuda, por favor", "enProducerOnly": "help, please", "soundGuide": "ah-YOO-dah, por fah-BOHR", "repeats": 2, "pauseAfterSec": 3, "targetDurationSec": 5, "cue": "Polite calm request; read twice."},
            {"id": "k-m2-l01-m01", "promptRole": "model", "es": "de nada", "enProducerOnly": "you are welcome", "soundGuide": "deh NAH-dah", "repeats": 1, "pauseAfterSec": 1, "targetDurationSec": 2, "cue": "Warm friendly reply."},
            {"id": "k-m2-l01-m02", "promptRole": "model", "es": "sí / no", "enProducerOnly": "yes / no", "soundGuide": "SEE / NOH", "repeats": 1, "pauseAfterSec": 1, "targetDurationSec": 3, "cue": "Clear contrast."},
            {"id": "k-m2-l01-m03", "promptRole": "model", "es": "perdón", "enProducerOnly": "excuse me / sorry", "soundGuide": "pehr-DOHN", "repeats": 1, "pauseAfterSec": 1, "targetDurationSec": 2, "cue": "Gentle polite apology."},
            {"id": "k-m2-l01-m04", "promptRole": "model-variant", "es": "gracias (Peninsular Spanish variant)", "enProducerOnly": "thank you — Spain distinción reference", "soundGuide": "GRAH-thyahs", "repeats": 1, "pauseAfterSec": 1, "targetDurationSec": 3, "cue": "Optional regional comparison take."},
        ],
    },
    "grade-k/spanish/m3-l01": {
        "audioKind": "original-rhymes-and-short-read-alouds",
        "childDisplayRule": "Unseen rhyme check: cover student sheet completely; clap gently while listening only. Do NOT print the unseen rhyme for the child.",
        "propsNeeded": ["None (hands for steady clap)"],
        "notesForRevision": [
            "Original lines only — NO borrowed melodies or copyrighted songs.",
            "Queued #4034/#4037 note on frozen #4026 lesson.json: ip6 asks for two animals from Pip's pond chant (currently keyed 'Pato, rana'); chant t-1 names gato and pato (rana is in story line t-2). Audio script records t-1, t-2, and unseen prompt verbatim; do not edit #4026.",
        ],
        "clips": [
            {"id": "k-m3-l01-c01", "promptRole": "unseen-check-only", "es": "Un gato, un pato, miran el sol. La rana salta, ¡qué buena canción!", "enProducerOnly": "A cat, a duck, look at the sun. The frog jumps — what a good song!", "soundGuide": "oon GAH-toh, oon PAH-toh, MEE-rahn ehl SOHL. lah RAH-nah SAHL-tah, keh BWEH-nah kahn-SYOHN", "repeats": 2, "pauseAfterSec": 4, "targetDurationSec": 12, "cue": "Spoken poem with steady slow clap — NO borrowed tune. Keep printed line hidden from child."},
            {"id": "k-m3-l01-m01", "promptRole": "model", "es": "Un gato, dos gatos, mira el sol; un pato, dos patos, canta el sol!", "enProducerOnly": "Teaching chant t-1 (original rhyme lines)", "soundGuide": "oon GAH-toh, dohs GAH-tohs, MEE-rah ehl SOHL; oon PAH-toh, dohs PAH-tohs, KAHN-tah ehl SOHL", "repeats": 1, "pauseAfterSec": 2, "targetDurationSec": 9, "cue": "Emphasize matching -ato rhyme in gato/pato. Spoken chant, no borrowed melody."},
            {"id": "k-m3-l01-m02", "promptRole": "model", "es": "El perro mira la luna. La rana salta al agua.", "enProducerOnly": "Teaching story line t-2 (The dog looks at the moon. The frog jumps to the water.)", "soundGuide": "ehl PEH-rroh MEE-rah lah LOO-nah. lah RAH-nah SAHL-tah ahl AH-gwah", "repeats": 1, "pauseAfterSec": 2, "targetDurationSec": 7, "cue": "Clear rolled rr in perro; expressive story tone."},
            {"id": "k-m3-l01-m03", "promptRole": "model", "es": "canción, cuento, rima, sol, luna", "enProducerOnly": "song, story, rhyme, sun, moon", "soundGuide": "kahn-SYOHN, KWEHN-toh, REE-mah, SOHL, LOO-nah", "repeats": 1, "pauseAfterSec": 1, "targetDurationSec": 7, "cue": "Pause ~0.7s between words."},
        ],
    },
    "grade-k/spanish/m3-l02": {
        "audioKind": "visual-paired-short-fact-clips",
        "childDisplayRule": "Pictures only — NO Spanish words written on the child's drawing page. Call cues in any order after drawing.",
        "propsNeeded": ["Drawing paper", "Crayons (big tree, small flower, sun OR rain)"],
        "clips": [
            {"id": "k-m3-l02-c01", "promptRole": "unseen-check-only", "es": "Mira un árbol grande.", "enProducerOnly": "Look at a big tree.", "soundGuide": "MEE-rah oon AR-bohl GRAHN-deh", "repeats": 2, "pauseAfterSec": 3, "targetDurationSec": 5, "cue": "Pause for pointing after cue."},
            {"id": "k-m3-l02-c02", "promptRole": "unseen-check-only", "es": "Busca una flor pequeña.", "enProducerOnly": "Find a small flower.", "soundGuide": "BOOS-kah OO-nah FLOHR peh-KEH-nyah", "repeats": 2, "pauseAfterSec": 3, "targetDurationSec": 5, "cue": "Clear ñ = ny in pequeña; pause for pointing."},
            {"id": "k-m3-l02-c03", "promptRole": "unseen-check-only", "es": "Hace sol.", "enProducerOnly": "It is sunny (use if sun drawn).", "soundGuide": "AH-seh SOHL", "repeats": 2, "pauseAfterSec": 3, "targetDurationSec": 4, "cue": "Silent h in hace; pause for pointing."},
            {"id": "k-m3-l02-c04", "promptRole": "unseen-check-only", "es": "Llueve.", "enProducerOnly": "It is raining (use if rain drawn).", "soundGuide": "YWEH-beh", "repeats": 2, "pauseAfterSec": 3, "targetDurationSec": 4, "cue": "Double l = y (note sh/zh in Argentina/Uruguay); soft v."},
            {"id": "k-m3-l02-m01", "promptRole": "model", "es": "pez, pájaro, nube", "enProducerOnly": "fish, bird, cloud", "soundGuide": "PEHS, PAH-hah-roh, NOO-beh", "repeats": 1, "pauseAfterSec": 1, "targetDurationSec": 5, "cue": "Soft h for j in pájaro; pause ~0.7s between words."},
        ],
    },
    "grade-1/spanish/m1-l03": {
        "audioKind": "short-phrase-and-question-clips",
        "childDisplayRule": "Hide printed text after warm-up; fictional Luna and Leo cards with drawn faces, 6/7 dots, and sun/sea/bread pictures only.",
        "propsNeeded": ["Luna & Leo face cards (fictional)", "Age cards (6 dots, 7 dots)", "Picture cards: sun, sea, bread"],
        "clips": [
            {"id": "g1-m1-l03-c01", "promptRole": "unseen-check-only", "es": "Me llamo Luna. Tengo seis años. Me gusta el mar.", "enProducerOnly": "Fictional combo A (shuffle values for fresh turns)", "soundGuide": "meh YAH-moh LOO-nah. TEN-goh SEYS AH-nyohs. meh GOOS-tah ehl MAHR", "repeats": 2, "pauseAfterSec": 4, "targetDurationSec": 10, "cue": "Slowly twice; no translation or visual text."},
            {"id": "g1-m1-l03-c02", "promptRole": "unseen-check-only", "es": "Me llamo Leo. Tengo siete años. Me gusta el sol.", "enProducerOnly": "Fictional combo B (alternate fresh turn)", "soundGuide": "meh YAH-moh LEH-oh. TEN-goh SYEH-teh AH-nyohs. meh GOOS-tah ehl SOHL", "repeats": 2, "pauseAfterSec": 4, "targetDurationSec": 10, "cue": "Slowly twice; no translation or visual text."},
            {"id": "g1-m1-l03-c03", "promptRole": "unseen-check-only", "es": "Me llamo Luna. Tengo siete años. Me gusta el pan.", "enProducerOnly": "Fictional combo C (alternate fresh turn)", "soundGuide": "meh YAH-moh LOO-nah. TEN-goh SYEH-teh AH-nyohs. meh GOOS-tah ehl PAHN", "repeats": 2, "pauseAfterSec": 4, "targetDurationSec": 10, "cue": "Slowly twice; keep personal details offline."},
            {"id": "g1-m1-l03-m01", "promptRole": "model", "es": "¿Cómo te llamas?", "enProducerOnly": "What is your name?", "soundGuide": "KOH-moh teh YAH-mahs", "repeats": 1, "pauseAfterSec": 2, "targetDurationSec": 3, "cue": "Rising friendly question intonation."},
            {"id": "g1-m1-l03-m02", "promptRole": "model", "es": "¿Cuántos años tienes?", "enProducerOnly": "How old are you?", "soundGuide": "KWAHN-tohs AH-nyohs TYEH-nehs", "repeats": 1, "pauseAfterSec": 2, "targetDurationSec": 4, "cue": "Clear ñ = ny; rising question intonation."},
            {"id": "g1-m1-l03-m03", "promptRole": "model", "es": "¿Qué te gusta?", "enProducerOnly": "What do you like?", "soundGuide": "keh teh GOOS-tah", "repeats": 1, "pauseAfterSec": 2, "targetDurationSec": 3, "cue": "Rising friendly question intonation."},
        ],
    },
    "grade-1/spanish/m1-l05": {
        "audioKind": "two-step-direction-clips",
        "childDisplayRule": "Hide written Spanish prompts; two hidden turns with picture cards only. Use agreed signals when reaching is hard.",
        "propsNeeded": ["Picture cards: sun, moon, flower"],
        "clips": [
            {"id": "g1-m1-l05-c01", "promptRole": "unseen-check-only", "es": "Toca la luna y luego señala la flor.", "enProducerOnly": "Touch the moon and then point to the flower.", "soundGuide": "TOH-kah lah LOO-nah ee LWEH-goh seh-NYAH-lah lah FLOHR", "repeats": 2, "pauseAfterSec": 4, "targetDurationSec": 8, "cue": "Slight breath pause before 'y luego'; no gestures while speaking."},
            {"id": "g1-m1-l05-c02", "promptRole": "unseen-check-only", "es": "Señala el sol y luego toca la luna.", "enProducerOnly": "Point to the sun and then touch the moon.", "soundGuide": "seh-NYAH-lah ehl SOHL ee LWEH-goh TOH-kah lah LOO-nah", "repeats": 2, "pauseAfterSec": 4, "targetDurationSec": 8, "cue": "Slight breath pause before 'y luego'; no gestures while speaking."},
            {"id": "g1-m1-l05-m01", "promptRole": "model", "es": "Simón dice: mira, toca, señala, y luego", "enProducerOnly": "Simon says: look at, touch, point to, and then", "soundGuide": "see-MOHN DEE-seh: MEE-rah, TOH-kah, seh-NYAH-lah, ee LWEH-goh", "repeats": 1, "pauseAfterSec": 1, "targetDurationSec": 7, "cue": "Model clip with short pause between cues."},
        ],
    },
    "grade-1/spanish/m2-l01": {
        "audioKind": "repeated-daily-need-expression-clips",
        "childDisplayRule": "Out-of-sight adult delivery with pretend paper props; no visible Spanish text or translation.",
        "propsNeeded": ["Picture/paper props: bread, water, helping-hand card"],
        "clips": [
            {"id": "g1-m2-l01-c01", "promptRole": "unseen-check-only", "es": "Pan, por favor.", "enProducerOnly": "Bread, please.", "soundGuide": "PAHN, por fah-BOHR", "repeats": 2, "pauseAfterSec": 3, "targetDurationSec": 5, "cue": "Speak separately, slowly, twice."},
            {"id": "g1-m2-l01-c02", "promptRole": "unseen-check-only", "es": "Necesito agua.", "enProducerOnly": "I need water.", "soundGuide": "neh-seh-SEE-toh AH-gwah", "repeats": 2, "pauseAfterSec": 3, "targetDurationSec": 5, "cue": "Speak separately, slowly, twice."},
            {"id": "g1-m2-l01-c03", "promptRole": "unseen-check-only", "es": "Necesito ayuda.", "enProducerOnly": "I need help.", "soundGuide": "neh-seh-SEE-toh ah-YOO-dah", "repeats": 2, "pauseAfterSec": 3, "targetDurationSec": 5, "cue": "Speak separately, slowly, twice."},
            {"id": "g1-m2-l01-c04", "promptRole": "unseen-check-only", "es": "Gracias.", "enProducerOnly": "Thank you.", "soundGuide": "GRAH-syahs (Peninsular alt: GRAH-thyahs)", "repeats": 2, "pauseAfterSec": 3, "targetDurationSec": 4, "cue": "Play after pretend action."},
            {"id": "g1-m2-l01-c05", "promptRole": "unseen-check-only", "es": "Otra vez, por favor.", "enProducerOnly": "Again, please.", "soundGuide": "OH-trah behs, por fah-BOHR", "repeats": 2, "pauseAfterSec": 3, "targetDurationSec": 5, "cue": "Soft v in vez/favor; play after pretend action."},
            {"id": "g1-m2-l01-m01", "promptRole": "model", "es": "De nada. Gracias por el pan.", "enProducerOnly": "You're welcome. Thanks for the bread.", "soundGuide": "deh NAH-dah. GRAH-syahs por ehl PAHN", "repeats": 1, "pauseAfterSec": 1, "targetDurationSec": 5, "cue": "Warm everyday model."},
        ],
    },
    "grade-1/spanish/m3-l01": {
        "audioKind": "original-songs-poems-read-alouds",
        "childDisplayRule": "Spoken poem only (NO borrowed tune). Use cat, duck, and frog drawings; accept eye gaze or partner-directed movement.",
        "propsNeeded": ["Drawings: cat, duck, frog"],
        "notesForRevision": [
            "Speak as a short rhythmic poem — do NOT sing a borrowed or copyrighted tune.",
        ],
        "clips": [
            {"id": "g1-m3-l01-c01", "promptRole": "unseen-check-only", "es": "Canta el pato. Salta el gato.", "enProducerOnly": "The duck sings. The cat jumps.", "soundGuide": "KAHN-tah ehl PAH-toh. SAHL-tah ehl GAH-toh", "repeats": 2, "pauseAfterSec": 4, "targetDurationSec": 8, "cue": "Rhythmic spoken poem — NO borrowed tune."},
            {"id": "g1-m3-l01-c02", "promptRole": "unseen-check-only", "es": "Nada el gato. Mira el pato.", "enProducerOnly": "The cat swims. The duck looks.", "soundGuide": "NAH-dah ehl GAH-toh. MEE-rah ehl PAH-toh", "repeats": 2, "pauseAfterSec": 4, "targetDurationSec": 8, "cue": "Rhythmic spoken poem — NO borrowed tune."},
            {"id": "g1-m3-l01-m01", "promptRole": "model", "es": "el gato, el pato, la rana, la luna", "enProducerOnly": "the cat, the duck, the frog, the moon", "soundGuide": "ehl GAH-toh, ehl PAH-toh, lah RAH-nah, lah LOO-nah", "repeats": 1, "pauseAfterSec": 1, "targetDurationSec": 6, "cue": "Clear steady pace."},
        ],
    },
    "grade-1/spanish/m3-l02": {
        "audioKind": "visual-paired-short-story-clips",
        "childDisplayRule": "Show house/lake picture pairs in random order with zero printed Spanish text; finger or pointer acts as puppet.",
        "propsNeeded": ["Picture cards: duck at house, duck at lake, cat at house, cat at lake"],
        "clips": [
            {"id": "g1-m3-l02-c01", "promptRole": "unseen-check-only", "es": "El pato va al lago. El pato vuelve a la casa.", "enProducerOnly": "The duck goes to the lake. The duck returns to the house.", "soundGuide": "ehl PAH-toh bah ahl LAH-goh. ehl PAH-toh BWEHL-beh ah lah KAH-sah", "repeats": 2, "pauseAfterSec": 4, "targetDurationSec": 10, "cue": "Clear soft v in va/vuelve; read twice slowly."},
            {"id": "g1-m3-l02-c02", "promptRole": "unseen-check-only", "es": "El gato va a la casa. El gato vuelve al lago.", "enProducerOnly": "Reversed-places alternate: The cat goes to the house. The cat returns to the lake.", "soundGuide": "ehl GAH-toh bah ah lah KAH-sah. ehl GAH-toh BWEHL-beh ahl LAH-goh", "repeats": 2, "pauseAfterSec": 4, "targetDurationSec": 10, "cue": "Reversed places turn matching parent-notes direction."},
            {"id": "g1-m3-l02-m01", "promptRole": "model", "es": "llega, ve al pato, vuelven", "enProducerOnly": "arrives, sees the duck, they return", "soundGuide": "YEH-gah, beh ahl PAH-toh, BWEHL-behn", "repeats": 1, "pauseAfterSec": 1, "targetDurationSec": 5, "cue": "Clear ll = y in llega; soft v/b in ve/vuelven."},
        ],
    },
}

RECOMMENDED_MODEL_LESSONS = [
    {"grade": "K", "lessonId": "grade-k/spanish/m1-l01", "standard": "WL.K12.NM.3.1", "note": "Optional greeting/farewell model pack; parent-observed mission works with sound guides."},
    {"grade": "K", "lessonId": "grade-k/spanish/m1-l04", "standard": "WL.K12.NM.3.5", "note": "Optional number (1–10) and day pronunciation clips."},
    {"grade": "K", "lessonId": "grade-k/spanish/m2-l02", "standard": "WL.K12.NM.3.6", "note": "Optional question vs. greeting vs. exclamation intonation models."},
    {"grade": "K", "lessonId": "grade-k/spanish/m2-l04", "standard": "WL.K12.NM.4.1", "note": "Optional self-introduction starter phrase models."},
    {"grade": "K", "lessonId": "grade-k/spanish/m2-l05", "standard": "WL.K12.NM.4.3", "note": "Optional me gusta / no me gusta pronunciation models."},
    {"grade": "1", "lessonId": "grade-1/spanish/m1-l01", "standard": "WL.K12.NM.3.1", "note": "Optional greeting/introduction model pack (including polite usted)."},
    {"grade": "1", "lessonId": "grade-1/spanish/m2-l04", "standard": "WL.K12.NM.3.3", "note": "Optional ¿Te gusta? Q&A intonation models."},
    {"grade": "1", "lessonId": "grade-1/spanish/m4-l05", "standard": "WL.K12.NM.4.5", "note": "Optional original short skit/poem recitation models (no borrowed tunes)."},
]

META_ENGLISH_TERMS = {
    "Custom", "Gesture", "Question tone (¿...?)", "Happy exclamation (¡...!)",
    "Calm gentle tone", "Tradition", "Pre-writing",
}

def sha256_file(p: Path) -> str:
    return hashlib.sha256(p.read_bytes()).hexdigest()

def norm_key(text: str) -> str:
    s = text.lower().strip()
    s = s.replace("…", "").replace("...", "")
    s = re.sub(r"[¡!¿?.,;:()\"“”'’_—–-]", " ", s)
    # preserve ñ cleanly while folding acute accents for grouping
    s = s.replace("ñ", "\x00")
    s = "".join(c for c in unicodedata.normalize("NFD", s) if unicodedata.category(c) != "Mn")
    s = s.replace("\x00", "ñ")
    s = re.sub(r"\s+", " ", s).strip()
    return s

def split_vocab_entry(term: str, meaning: str):
    """Return list of dicts: {spanish, soundGuide, meaning, entryType}."""
    t = (term or "").strip()
    m = (meaning or "").strip()
    if t in META_ENGLISH_TERMS:
        return [{"spanish": t, "soundGuide": None, "meaning": m, "entryType": "concept-meta"}]
    if t.startswith("1–5: "):
        words = ["uno", "dos", "tres", "cuatro", "cinco"]
        guides = [g.strip().rstrip(".") for g in m.split(",")]
        return [{"spanish": w, "soundGuide": guides[i] if i < len(guides) else None, "meaning": str(i + 1), "entryType": "spanish-phrase"} for i, w in enumerate(words)]
    if t.startswith("6–10: "):
        words = ["seis", "siete", "ocho", "nueve", "diez"]
        guides = [g.strip().rstrip(".") for g in m.split(",")]
        return [{"spanish": w, "soundGuide": guides[i] if i < len(guides) else None, "meaning": str(i + 6), "entryType": "spanish-phrase"} for i, w in enumerate(words)]
    # split slash pairs only when each half has its own [bracket]
    parts = [p.strip() for p in t.split(" / ")]
    if len(parts) > 1 and all("[" in p and "]" in p for p in parts):
        m_parts = [mp.strip() for mp in re.split(r"\s*/\s*|\s+—\s+", m, maxsplit=len(parts))]
        out = []
        for idx, p in enumerate(parts):
            match = re.match(r"^(.*?)\s*\[([^\]]+)\]\s*$", p)
            if match:
                out.append({
                    "spanish": match.group(1).strip(),
                    "soundGuide": match.group(2).strip(),
                    "meaning": m_parts[idx] if idx < len(m_parts) else m,
                    "entryType": "spanish-phrase",
                })
        if out:
            return out
    match = re.match(r"^(.*?)\s*\[([^\]]+)\]\s*$", t)
    if match:
        return [{"spanish": match.group(1).strip(), "soundGuide": match.group(2).strip(), "meaning": m, "entryType": "spanish-phrase"}]
    return [{"spanish": t, "soundGuide": None, "meaning": m, "entryType": "spanish-phrase-no-bracket"}]

def detect_regional_notes(spanish: str, meaning: str, sound_guide: str):
    notes = []
    sl = spanish.lower()
    if "h" in re.sub(r"ch", "", sl):
        notes.append("Silent h (check vowel onset).")
    if "ñ" in sl:
        notes.append("ñ pronounced like ny in canyon.")
    if "ll" in sl:
        notes.append("ll modeled as y; note sh/zh (yeísmo rehilado) in Argentina/Uruguay.")
    if "j" in sl or re.search(r"g[eiíé]", sl):
        notes.append("j / soft g pronounced as gentle breathy h (varies in intensity by region).")
    if "v" in sl:
        notes.append("Spanish v is soft/bilabial, close to gentle b.")
    if "rr" in sl or sl.startswith("r"):
        notes.append("Initial r / double rr is tapped/trilled gently.")
    if "gracias" in sl or "por favor" in sl or "z" in sl or re.search(r"c[eiíé]", sl):
        if "gracias" in sl or "z" in sl or re.search(r"c[eiíé]", sl):
            notes.append("c(e/i)/z: s in Latin America/Canary Islands/parts of Andalusia, th (distinción) in much of central/northern Spain; both valid.")
    if "adiós" in sl or "adios" in sl:
        notes.append("Chao/chau also common in many Spanish-speaking regions.")
    return notes

def main():
    source_packets = []
    phrase_banks = []
    listening_lessons = []
    phonetic_agg = defaultdict(lambda: {
        "displayForms": set(),
        "meanings": set(),
        "soundGuides": defaultdict(set),
        "lessons": set(),
        "grades": set(),
        "usedInListeningCheck": False,
        "regionalNotes": set(),
    })

    # collect listening check Spanish text for cross-reference
    check_text_all = " || ".join(
        c["es"].lower()
        for meta in LISTENING_META.values()
        for c in meta["clips"]
        if c["promptRole"] == "unseen-check-only"
    )

    def process_packets(root: Path, pkt_list, grade_label: str, subdir: str):
        for pkt_name, ref_msg in pkt_list:
            pkt_dir = root / pkt_name
            sums_path = pkt_dir / "SHA256SUMS"
            source_packets.append({
                "grade": grade_label,
                "packet": pkt_name,
                "roomRef": ref_msg,
                "sourceRoot": str(root),
                "sha256SumsFile": sha256_file(sums_path),
                "readOnly": True,
            })
            pattern = f"candidate/content/lessons/{subdir}/spanish/*/v1/lesson.json"
            for lj_path in sorted(pkt_dir.glob(pattern)):
                pn_path = lj_path.parent.parent / "parent-notes.json"
                lj = json.loads(lj_path.read_text(encoding="utf-8"))
                pn = json.loads(pn_path.read_text(encoding="utf-8"))
                lid = lj["lessonId"]
                lj_sha = sha256_file(lj_path)
                pn_sha = sha256_file(pn_path)

                items = []
                for sec in ("goal", "teach", "worked"):
                    for blk in lj.get("teaching", {}).get(sec, []):
                        if blk.get("kind") == "vocabulary":
                            for parsed in split_vocab_entry(blk.get("term", ""), blk.get("meaning", "")):
                                item = {
                                    "blockId": blk.get("id"),
                                    "rawTerm": blk.get("term"),
                                    **parsed,
                                }
                                items.append(item)
                                if parsed["entryType"].startswith("spanish-phrase"):
                                    nk = norm_key(parsed["spanish"])
                                    agg = phonetic_agg[nk]
                                    agg["displayForms"].add(parsed["spanish"])
                                    if parsed["meaning"]:
                                        agg["meanings"].add(parsed["meaning"])
                                    if parsed["soundGuide"]:
                                        agg["soundGuides"][parsed["soundGuide"]].add(lid)
                                    agg["lessons"].add(lid)
                                    agg["grades"].add(grade_label)
                                    if nk and re.search(rf"\b{re.escape(nk)}\b", norm_key(check_text_all)):
                                        agg["usedInListeningCheck"] = True
                                    for rn in detect_regional_notes(parsed["spanish"], parsed["meaning"], parsed["soundGuide"] or ""):
                                        agg["regionalNotes"].add(rn)

                phrase_banks.append({
                    "grade": grade_label,
                    "lessonId": lid,
                    "slug": lj_path.parts[-3],
                    "packet": pkt_name,
                    "roomRef": ref_msg,
                    "standard": lj["standard"],
                    "title": lj["title"],
                    "isListeningLesson": "NM.1." in lj["standard"],
                    "sourceLessonSha256": lj_sha,
                    "sourceParentNotesSha256": pn_sha,
                    "phraseCount": sum(1 for x in items if x["entryType"].startswith("spanish-phrase")),
                    "metaTermCount": sum(1 for x in items if x["entryType"] == "concept-meta"),
                    "entries": items,
                })

                if "NM.1." in lj["standard"]:
                    meta = LISTENING_META[lid]
                    clips_out = []
                    for c in meta["clips"]:
                        clips_out.append({
                            **c,
                            "file": None,
                            "sha256": None,
                            "recorded": False,
                        })
                    listening_lessons.append({
                        "grade": grade_label,
                        "lessonId": lid,
                        "slug": lj_path.parts[-3],
                        "packet": pkt_name,
                        "roomRef": ref_msg,
                        "standard": lj["standard"],
                        "title": lj["title"],
                        "audioKind": meta["audioKind"],
                        "requiredBeforeFamilyRelease": True,
                        "recorded": False,
                        "sourceLessonSha256": lj_sha,
                        "sourceParentNotesSha256": pn_sha,
                        "recordingPolicy": {
                            "fluentSpeakerRequired": True,
                            "syntheticTtsApproved": False,
                            "borrowedTunesPermitted": False,
                            "externalHostingPermitted": False,
                            "noEnglishHintsDuringCheck": True,
                            "welcomeRegionalVariants": True,
                            "pauseBetweenRepeatsSec": 1.5,
                        },
                        "adultPromptMetadata": {
                            "estimatedTimeMinutes": pn.get("estimatedTimeMinutes", ""),
                            "howToIntroduceVerbatim": pn.get("howToIntroduce", []),
                            "childDisplayRule": meta["childDisplayRule"],
                            "propsNeeded": meta["propsNeeded"],
                        },
                        "notesForRevision": meta.get("notesForRevision", []),
                        "clips": clips_out,
                    })

    process_packets(K_ROOT, K_PACKETS, "K", "grade-k")
    process_packets(G1_ROOT, G1_PACKETS, "1", "grade-1")

    # sort deterministically
    phrase_banks.sort(key=lambda x: (0 if x["grade"] == "K" else 1, x["slug"]))
    listening_lessons.sort(key=lambda x: (0 if x["grade"] == "K" else 1, x["slug"]))

    total_clips = sum(len(l["clips"]) for l in listening_lessons)
    check_clips = sum(1 for l in listening_lessons for c in l["clips"] if c["promptRole"] == "unseen-check-only")
    model_clips = total_clips - check_clips

    manifest = {
        "schema": 1,
        "task": "GK-G1-SPANISH-AUDIO-SCRIPTS",
        "author": "ag",
        "tag": "[AG-SS]",
        "status": "unrecorded-scripts-awaiting-d14-d15",
        "ownerDecisions": {
            "D14": "Open — voices undecided by parent (2026-12-03). No voice or synthetic/TTS recording is approved.",
            "D15": "Open — site allowlist admits no audio/video extension and caps files at 2,000,000 bytes; storage, serving, and backup design remain open.",
        },
        "policy": [
            "All WL.K12.NM.1.* listening checks (5 K + 5 G1) require real fluent-speaker Spanish audio or live fluent-speaker delivery before families who do not speak Spanish can earn listening credit.",
            "Printed transcripts alone do NOT count as interpretive listening evidence.",
            "Original short chants, rhymes, and poems only — zero borrowed melodies or copyrighted tunes.",
            "No external hosting URLs, no synthetic/TTS audio, and zero internal D14/D15 labels in family printouts.",
            "All source packets (#4026/#4032 and #3991-#4002) were read strictly read-only and remain untouched.",
        ],
        "counts": {
            "sourcePackets": len(source_packets),
            "totalLessons": len(phrase_banks),
            "gradeKLessons": sum(1 for x in phrase_banks if x["grade"] == "K"),
            "grade1Lessons": sum(1 for x in phrase_banks if x["grade"] == "1"),
            "listeningLessons": len(listening_lessons),
            "gradeKListeningLessons": sum(1 for x in listening_lessons if x["grade"] == "K"),
            "grade1ListeningLessons": sum(1 for x in listening_lessons if x["grade"] == "1"),
            "totalClips": total_clips,
            "unseenCheckClips": check_clips,
            "modelClips": model_clips,
            "recommendedOptionalModelLessons": len(RECOMMENDED_MODEL_LESSONS),
        },
        "sourcePackets": source_packets,
        "listeningLessons": listening_lessons,
        "recommendedModelLessons": RECOMMENDED_MODEL_LESSONS,
    }

    # Build phonetic cue index
    index_entries = []
    guide_variants = []
    missing_guide = []
    for nk in sorted(phonetic_agg.keys()):
        agg = phonetic_agg[nk]
        guides_list = [
            {"guide": g, "lessons": sorted(ls)}
            for g, ls in sorted(agg["soundGuides"].items())
        ]
        # check distinct lowercase normalized guides ignoring spaces/hyphens capitalization
        distinct_norm = {re.sub(r"\s+", " ", g.lower().strip()) for g in agg["soundGuides"].keys()}
        has_variant = len(distinct_norm) > 1
        entry = {
            "normalizedKey": nk,
            "displayForms": sorted(agg["displayForms"]),
            "grades": sorted(agg["grades"]),
            "lessons": sorted(agg["lessons"]),
            "usedInListeningCheck": agg["usedInListeningCheck"],
            "soundGuides": guides_list,
            "hasGuideSpellingVariant": has_variant,
            "meanings": sorted(agg["meanings"]),
            "regionalNotes": sorted(agg["regionalNotes"]),
        }
        index_entries.append(entry)
        if has_variant:
            guide_variants.append({
                "normalizedKey": nk,
                "displayForms": entry["displayForms"],
                "guides": guides_list,
            })
        if not guides_list:
            missing_guide.append({"normalizedKey": nk, "displayForms": entry["displayForms"], "lessons": entry["lessons"]})

    phonetic_json = {
        "schema": 1,
        "task": "GK-G1-SPANISH-AUDIO-SCRIPTS",
        "sourceLessonCount": len(phrase_banks),
        "uniqueNormalizedPhrases": len(index_entries),
        "guideSpellingVariantCount": len(guide_variants),
        "missingSoundGuideCount": len(missing_guide),
        "entries": index_entries,
        "guideSpellingVariantsForReviewer": guide_variants,
        "entriesMissingSoundGuide": missing_guide,
    }

    phrase_json = {
        "schema": 1,
        "task": "GK-G1-SPANISH-AUDIO-SCRIPTS",
        "totalLessons": len(phrase_banks),
        "totalSpanishPhraseItems": sum(x["phraseCount"] for x in phrase_banks),
        "totalMetaConceptTerms": sum(x["metaTermCount"] for x in phrase_banks),
        "lessons": phrase_banks,
    }

    # Write JSON files
    (HERE / "AUDIO_SCRIPTS_MANIFEST.json").write_text(json.dumps(manifest, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    (HERE / "PHRASE_BANKS_48_LESSONS.json").write_text(json.dumps(phrase_json, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    (HERE / "PHONETIC_CUE_INDEX.json").write_text(json.dumps(phonetic_json, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")

    # Write human-readable LISTENING_SCRIPTS_10.md
    lines = [
        "# K & Grade 1 Spanish — Fluent-Speaker Recording Scripts (10 `WL.K12.NM.1.*` Listening Lessons)",
        "",
        "**Status:** `unrecorded-scripts-awaiting-d14-d15` — **NO audio recorded, NO voice approved, NO external hosting.**",
        "- **D14 (open):** Voices undecided by parent (2026-12-03). No synthetic/TTS voice is approved.",
        "- **D15 (open):** Site allowlist currently admits no audio/video extension and caps files at 2,000,000 bytes.",
        "- **Copyright rule:** Original short chants, poems, and stories only — **zero borrowed melodies**.",
        "- **Family copy rule:** Producer/studio references stay inside this packet; never print internal IDs or manifests onto student or parent sheets.",
        "",
        f"**Totals:** `10` listening lessons (`5` K + `5` G1) · `{total_clips}` clips (`{check_clips}` `unseen-check-only` + `{model_clips}` `model` / `model-variant`).",
        "",
    ]
    for l in listening_lessons:
        lines.extend([
            f"## {l['lessonId']} — {l['title']} (`{l['standard']}`)",
            f"- **Source:** `{l['packet']}` ({l['roomRef']}) · `audioKind`: `{l['audioKind']}` · `recorded`: `false`",
            f"- **Child display rule:** {l['adultPromptMetadata']['childDisplayRule']}",
            f"- **Props:** {', '.join(l['adultPromptMetadata']['propsNeeded'])}",
        ])
        for n in l["notesForRevision"]:
            lines.append(f"- **Review note:** {n}")
        lines.extend([
            "",
            "| Clip ID | Role | Spanish Script | Phonetic Cue | Repeats / Pause | Target | Producer English / Delivery Note |",
            "| --- | --- | --- | --- | --- | --- | --- |",
        ])
        for c in l["clips"]:
            esc = lambda s: str(s).replace("|", "\\|")
            lines.append(
                f"| `{c['id']}` | `{c['promptRole']}` | {esc(c['es'])} | `{esc(c['soundGuide'])}` | "
                f"{c['repeats']}× / {c['pauseAfterSec']}s | ~{c['targetDurationSec']}s | {esc(c['enProducerOnly'])} — {esc(c['cue'])} |"
            )
        lines.append("")
    (HERE / "LISTENING_SCRIPTS_10.md").write_text("\n".join(lines), encoding="utf-8")

    # Write human-readable PHONETIC_CUE_INDEX.md
    plines = [
        "# K & Grade 1 Spanish — Phonetic Cue Index (48 Lessons)",
        "",
        f"Deduplicated across all **`{len(phrase_banks)}` lessons** (`20` K `#4026` + `28` G1 `#3991–#4002`), `{phrase_json['totalSpanishPhraseItems']}` Spanish phrase occurrences -> **`{len(index_entries)}` unique normalized keys**.",
        "",
        "## Spelling/Notation Variants Flagged for Fluent-Speaker Normalization",
        f"Found **`{len(guide_variants)}`** keys where K and G1 drafts spell the bracket guide differently (no source drafts modified):",
        "",
        "| Key | Observed Sound Guides (Lessons) |",
        "| --- | --- |",
    ]
    for gv in guide_variants:
        parts = "; ".join(f"`{g['guide']}` ({len(g['lessons'])} lesson(s))" for g in gv["guides"])
        plines.append(f"| `{gv['normalizedKey']}` | {parts} |")
    if missing_guide:
        plines.extend(["", f"## Entries Without Bracket Sound Guides ({len(missing_guide)})", ""])
        for mg in missing_guide:
            plines.append(f"- `{mg['normalizedKey']}` ({', '.join(mg['lessons'])})")
    plines.extend([
        "",
        "## Full Alphabetical Index",
        "",
        "| Key | Display Form(s) | Grades | Listening Check? | Sound Guide(s) | Regional / Phonetic Notes |",
        "| --- | --- | --- | --- | --- | --- |",
    ])
    for e in index_entries:
        esc = lambda s: str(s).replace("|", "\\|")
        guides_str = "; ".join(f"`{g['guide']}`" for g in e["soundGuides"]) or "—"
        notes_str = " ".join(e["regionalNotes"]) or "—"
        plines.append(
            f"| `{esc(e['normalizedKey'])}` | {esc(', '.join(e['displayForms']))} | {', '.join(e['grades'])} | "
            f"{'yes' if e['usedInListeningCheck'] else 'no'} | {esc(guides_str)} | {esc(notes_str)} |"
        )
    plines.append("")
    (HERE / "PHONETIC_CUE_INDEX.md").write_text("\n".join(plines), encoding="utf-8")

    print(json.dumps({
        "ok": True,
        "counts": manifest["counts"],
        "phraseItems": phrase_json["totalSpanishPhraseItems"],
        "metaConceptTerms": phrase_json["totalMetaConceptTerms"],
        "uniquePhoneticKeys": phonetic_json["uniqueNormalizedPhrases"],
        "guideSpellingVariants": phonetic_json["guideSpellingVariantCount"],
        "missingSoundGuides": phonetic_json["missingSoundGuideCount"],
    }, indent=2))


if __name__ == "__main__":
    main()
