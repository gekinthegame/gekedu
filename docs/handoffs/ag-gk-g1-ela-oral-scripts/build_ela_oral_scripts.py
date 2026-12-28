#!/usr/bin/env python3
"""Build docs/handoffs/ag-gk-g1-ela-oral-scripts/ read-only from the 6 oral-only ELA lessons
flagged oral-only-hidden-text-hold (#3824 / #4014), answering @ace #4052:
  - K ELA M1-L04, M1-L05  (chatgpt-gk-ela-m1-3620-freeze-2)
  - K ELA M1-L06          (chatgpt-gk-ela-m1-batch-2)
  - G1 ELA M1-L02, M1-L03, M1-L04 (chatgpt-g1-ela-m1-batch-1)

Zero edits to frozen packets. Zero answer keys copied into scripts. Zero external audio URLs.
Zero audio recorded or voices approved (awaiting D14/D15).
"""
import hashlib
import json
from pathlib import Path

HERE = Path(__file__).resolve().parent
CROOT = Path("/Users/quinonesfam/.local/share/concierge/gekeducation-orchestrator/docs/handoffs")

SOURCE_PACKETS = [
    ("chatgpt-gk-ela-m1-3620-freeze-2", "K M1-L04, K M1-L05"),
    ("chatgpt-gk-ela-m1-batch-2", "K M1-L06"),
    ("chatgpt-g1-ela-m1-batch-1", "G1 M1-L02, G1 M1-L03, G1 M1-L04"),
]

TARGETS = [
    ("K", "chatgpt-gk-ela-m1-3620-freeze-2", "grade-k/ela/m1-l04", "k-train-car-builder", "2 beats/syllables, rhyme, and initial alliteration (no letters)"),
    ("K", "chatgpt-gk-ela-m1-3620-freeze-2", "grade-k/ela/m1-l05", "k-reef-treasure-dive", "onset-rime chunks, initial/final sounds, and middle vowels (no print)"),
    ("K", "chatgpt-gk-ela-m1-batch-2", "grade-k/ela/m1-l06", "k-rocket-star-hop", "3-sound blend/split plus adding/removing initial or final sound (no print)"),
    ("1", "chatgpt-g1-ela-m1-batch-1", "grade-1/ela/m1-l02", None, "oral blending & segmenting with digraphs, blends, and trigraphs (no print)"),
    ("1", "chatgpt-g1-ela-m1-batch-1", "grade-1/ela/m1-l03", None, "oral blending & segmenting with 5+ phonemes (no print)"),
    ("1", "chatgpt-g1-ela-m1-batch-1", "grade-1/ela/m1-l04", None, "oral blending & segmenting inside multisyllable words (no print)"),
]

PHONEME_ARTICULATION_RULES = [
    "NO extra schwa vowel ('uh') after consonants: say crisp /b/, /p/, /t/, /d/, /k/, /g/, /m/, /n/, /s/, /f/, /sh/, /ch/, /th/, /ng/ — never 'buh', 'puh', 'shuh'.",
    "Short vowel anchors (when separated): a as in cat, e as in bed, i as in sit, o as in hot, u as in sun.",
    "Long/other vowel tokens (G1 M1-L02–L04): ee as in see, oo as in moon, ay as in day, oh as in go, ie as in pie, uh as in about, aw as in saw, ow as in cow, ar as in star.",
    "Digraphs sh, ch, th, ng are ALWAYS pronounced as ONE continuous/single sound unit.",
    "Separators '·' and '—' denote crisp ~0.4–0.6s pauses between individual sound units (never spell letter names!).",
    "Three-choice neutrality: speak Option 1, Option 2, and Option 3 at identical volume, pitch, and pace while touching three identical plain counters in order; ZERO stress cue on the keyed option.",
    "Regional accent / ambiguity rule: honor ordinary local pronunciation; if a contrast becomes ambiguous, set the item aside for review rather than marking wrong.",
]


def sha256_file(p: Path) -> str:
    return hashlib.sha256(p.read_bytes()).hexdigest()


def build_spoken_option_line(opts):
    return " ... ".join(f"({i + 1}) {o['label']}" for i, o in enumerate(opts))


def main():
    packet_records = []
    for pkt_name, scope_note in SOURCE_PACKETS:
        sums_path = CROOT / pkt_name / "SHA256SUMS"
        packet_records.append({
            "packet": pkt_name,
            "covers": scope_note,
            "sourceRoot": str(CROOT),
            "sha256SumsFile": sha256_file(sums_path),
            "readOnly": True,
        })

    lessons_out = []
    totals = {
        "lessons": 0,
        "modelClips": 0,
        "guidedClips": 0,
        "independentClips": 0,
        "applyClips": 0,
        "protectedCheckClips": 0,
    }

    for grade, pkt_name, lid, bundle_id, focus_summary in TARGETS:
        ldir = CROOT / pkt_name / "candidate/content/lessons" / lid
        lj_path = ldir / "v1/lesson.json"
        kj_path = ldir / "v1/key.json"
        pn_path = ldir / "parent-notes.json"
        lj = json.loads(lj_path.read_text(encoding="utf-8"))
        pn = json.loads(pn_path.read_text(encoding="utf-8"))

        q_by_id = {q["id"]: q for q in lj["questions"]}
        slug = lid.split("/")[-1]
        prefix = f"{'k' if grade == 'K' else 'g1'}-ela-{slug}"

        # Teaching model clips (teach + worked; goal kept in adultPromptMetadata)
        model_clips = []
        idx = 1
        for sec in ("teach", "worked"):
            for blk in lj.get("teaching", {}).get(sec, []):
                if blk.get("text"):
                    model_clips.append({
                        "id": f"{prefix}-m{idx:02d}",
                        "promptRole": f"teaching-{sec}",
                        "sourceBlockId": blk.get("id"),
                        "audience": "child-listening-adult-hidden-text",
                        "spokenScript": blk["text"],
                        "pauseAfterSec": 1.5,
                        "file": None,
                        "sha256": None,
                        "recorded": False,
                    })
                    idx += 1

        # Helper to format question clips WITHOUT any answer key!
        def make_q_clip(qid, role, cid):
            q = q_by_id[qid]
            opts = q.get("data", {}).get("options", [])
            base = {
                "id": cid,
                "promptRole": role,
                "sourceQuestionId": qid,
                "questionType": q["type"],
                "audience": "adult-and-studio-only-keep-hidden-from-child",
                "spokenPrompt": q["prompt"],
                "file": None,
                "sha256": None,
                "recorded": False,
            }
            if q["type"] == "choose-one":
                base["optionCount"] = len(opts)
                base["spokenOptionsInOrder"] = [o["label"] for o in opts]
                base["spokenScript"] = f"{q['prompt']} {build_spoken_option_line(opts)}"
                base["neutralityRule"] = "Read o1, o2, o3 at identical pace, volume, and pitch while touching plain counter 1, 2, 3; NO answer indicator in audio."
                base["pauseAfterSec"] = 3.0
            else:
                base["spokenScript"] = q["prompt"]
                base["neutralityRule"] = "Oral production task — NO choices offered; adult records child's actual spoken response privately."
                base["pauseAfterSec"] = 4.0
            return base

        ws = lj.get("worksheet", {})
        guided_clips = [make_q_clip(qid, "guided-oral-hidden-text", f"{prefix}-g{i + 1:02d}") for i, qid in enumerate(ws.get("guided", []))]
        indep_clips = [make_q_clip(qid, "independent-oral-hidden-text", f"{prefix}-i{i + 1:02d}") for i, qid in enumerate(ws.get("independent", []))]
        apply_clips = [make_q_clip(qid, "separate-oral-production-apply", f"{prefix}-a{i + 1:02d}") for i, qid in enumerate(ws.get("apply", []))]

        # Protected check clips organized by pool — NO answer keys copied!
        protected_clips = []
        p_idx = 1
        for pool_name, qids in lj.get("pools", {}).items():
            for qid in qids:
                c = make_q_clip(qid, "protected-oral-check-neutral", f"{prefix}-c{p_idx:02d}")
                c["pool"] = pool_name
                protected_clips.append(c)
                p_idx += 1

        lessons_out.append({
            "grade": grade,
            "lessonId": lid,
            "slug": slug,
            "packet": pkt_name,
            "standard": lj["standard"],
            "title": lj["title"],
            "bundleRef": bundle_id,
            "focusSummary": focus_summary,
            "holdStatus": ["oral-only-hidden-text-hold"],
            "requiredBeforeIndependentChildUse": True,
            "recorded": False,
            "keysIncludedInScript": False,
            "sourceLessonSha256": sha256_file(lj_path),
            "sourceKeySha256": sha256_file(kj_path),
            "sourceParentNotesSha256": sha256_file(pn_path),
            "recordingPolicy": {
                "fluentSpeakerRequired": True,
                "syntheticTtsApproved": False,
                "externalHostingPermitted": False,
                "showPrintToChild": False,
                "showLetterNames": False,
                "extraSchwaOnConsonants": False,
                "neutralOptionCadenceRequired": True,
                "honorOrdinaryLocalPronunciation": True,
            },
            "adultPromptMetadata": {
                "estimatedTimeMinutes": pn.get("estimatedTimeMinutes", ""),
                "childDisplayRule": "Keep ALL printed words, letter spellings, choices, and screens facing the adult ONLY. Place 3 plain/identical unmarked counters in front of the child (plus extra plain counters/stones when segmenting).",
                "propsNeeded": [
                    "3 identical plain/unmarked counters or table spots (for spoken choices 1, 2, 3)",
                    "Up to 6 plain stones/counters (for sound segmenting in G1 M1-L03/L04 & K M1-L05/L06)",
                ],
                "howToIntroduceVerbatim": pn.get("howToIntroduce", []),
                "checkCoverageVerbatim": pn.get("checkCoverage", []),
                "commonMisconceptions": pn.get("commonMisconceptions", []),
            },
            "counts": {
                "modelClips": len(model_clips),
                "guidedClips": len(guided_clips),
                "independentClips": len(indep_clips),
                "applyClips": len(apply_clips),
                "protectedCheckClips": len(protected_clips),
                "totalClips": len(model_clips) + len(guided_clips) + len(indep_clips) + len(apply_clips) + len(protected_clips),
            },
            "modelClips": model_clips,
            "guidedClips": guided_clips,
            "independentClips": indep_clips,
            "applyClips": apply_clips,
            "protectedCheckClips": protected_clips,
        })

        totals["lessons"] += 1
        totals["modelClips"] += len(model_clips)
        totals["guidedClips"] += len(guided_clips)
        totals["independentClips"] += len(indep_clips)
        totals["applyClips"] += len(apply_clips)
        totals["protectedCheckClips"] += len(protected_clips)

    totals["totalClips"] = (
        totals["modelClips"]
        + totals["guidedClips"]
        + totals["independentClips"]
        + totals["applyClips"]
        + totals["protectedCheckClips"]
    )

    manifest = {
        "schema": 1,
        "task": "GK-G1-ELA-ORAL-SCRIPTS",
        "author": "ag",
        "tag": "[AG-SS]",
        "audience": "adult-and-studio-only-keep-hidden-from-child",
        "status": "unrecorded-scripts-awaiting-d14-d15",
        "ownerDecisions": {
            "D14": "Open — voices undecided by parent (2026-12-03). No voice or synthetic/TTS recording is approved.",
            "D15": "Open — site allowlist admits no audio/video extension and caps files at 2,000,000 bytes; storage, serving, and backup design remain open.",
        },
        "policy": [
            "All 6 oral-only ELA lessons (K M1-L04/05/06 + G1 M1-L02/03/04) carry oral-only-hidden-text-hold (#3824/#4014).",
            "Keep ALL print, spellings, letter names, choices, and screens OUT of the child's view — never score reading of the script as oral phonological awareness.",
            "NO answer keys are embedded in this recording manifest or guide; read all three choices neutrally at identical pitch, pace, and volume.",
            "Zero synthetic/TTS voices approved, zero external audio URLs, zero edits to frozen packets.",
        ],
        "phonemeArticulationRules": PHONEME_ARTICULATION_RULES,
        "counts": totals,
        "sourcePackets": packet_records,
        "lessons": lessons_out,
    }

    (HERE / "ELA_ORAL_SCRIPTS_MANIFEST.json").write_text(json.dumps(manifest, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")

    # Write concise printable studio & articulation guide (no protected answers, links item counts to JSON)
    glines = [
        "# K & Grade 1 ELA — Oral-Only Hidden-Text Recording & Articulation Guide (6 Lessons)",
        "",
        "**Status:** `unrecorded-scripts-awaiting-d14-d15` · **Audience:** `ADULT / STUDIO PRODUCER ONLY (KEEP HIDDEN FROM CHILD)`",
        "- **D14 (open):** Voices undecided by parent (2026-12-03). No synthetic/TTS voice is approved.",
        "- **D15 (open):** Site allowlist currently admits no audio/video extension and caps files at 2,000,000 bytes.",
        "- **Zero answer keys** appear in this guide or in `ELA_ORAL_SCRIPTS_MANIFEST.json`. All 3-choice prompts must be read with neutral pitch, pace, and volume.",
        f"- **Totals:** `6` lessons (`3` K + `3` G1) · **`{totals['totalClips']}` unrecorded clips** (`{totals['modelClips']}` teaching models, `{totals['guidedClips']}` guided, `{totals['independentClips']}` independent, `{totals['applyClips']}` separate oral production `apply` tasks, `{totals['protectedCheckClips']}` neutral protected check prompts).",
        "",
        "## Pure Phoneme Articulation Rules (Mandatory Before Recording)",
    ]
    for r in PHONEME_ARTICULATION_RULES:
        glines.append(f"- {r}")
    glines.append("")

    for l in lessons_out:
        glines.extend([
            f"## {l['lessonId']} — {l['title']} (`{l['standard']}`)",
            f"- **Source:** `{l['packet']}` · **Focus:** {l['focusSummary']}",
            f"- **Bundle ref (`#4014`):** `{l['bundleRef'] if l['bundleRef'] else 'none (G1 map bundleId null)'}` · **Hold:** `oral-only-hidden-text-hold` · `recorded: false`",
            f"- **Clip counts:** `{l['counts']['totalClips']}` total (`{l['counts']['modelClips']}` model · `{l['counts']['guidedClips']}` guided · `{l['counts']['independentClips']}` independent · `{l['counts']['applyClips']}` apply · `{l['counts']['protectedCheckClips']}` protected neutral check)",
            f"- **Child display rule:** {l['adultPromptMetadata']['childDisplayRule']}",
            f"- **Separate oral production (`apply`):** `{l['applyClips'][0]['spokenScript']}`",
            "",
            "### Teaching Model Scripts (Warm-Up Only — Keep Print Hidden)",
            "",
            "| Clip ID | Role | Spoken Script | Pause |",
            "| --- | --- | --- | --- |",
        ])
        for mc in l["modelClips"]:
            esc = mc["spokenScript"].replace("|", "\\|")
            glines.append(f"| `{mc['id']}` | `{mc['promptRole']}` | {esc} | {mc['pauseAfterSec']}s |")
        glines.extend([
            "",
            f"*All `{l['counts']['guidedClips']}` guided, `{l['counts']['independentClips']}` independent, and `{l['counts']['protectedCheckClips']}` neutral 3-choice protected check scripts live verbatim (without answer keys) in `ELA_ORAL_SCRIPTS_MANIFEST.json`.*",
            "",
        ])

    (HERE / "ELA_ORAL_RECORDING_GUIDE_6.md").write_text("\n".join(glines), encoding="utf-8")

    print(json.dumps({"ok": True, "counts": totals}, indent=2))


if __name__ == "__main__":
    main()
