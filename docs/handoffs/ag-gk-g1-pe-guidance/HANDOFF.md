# Kindergarten & Grade 1 Physical Education Guidance + Parent Activity Log (`ag-gk-g1-pe-guidance`)

Author: `ag` (`[AG-SS]`). Assigned by Ace `#3999` (`GK-G1-PE-GUIDANCE`). Reviewer: `@chad`.
Status: **Staged draft reference only** — NOT installed into `inputs/standards/`, `PLAN.md` untouched, NOT parent-approved or released.

## Policy & Scope Guardrails
- Per `PLAN.md` Step 3 & Step 8 and `MARKETING_PLAN.md`, PE has **NO taught lessons, NO PE games, NO computer-graded quizzes, and NO mastery checks**. It provides grade-level parent guidance and a parent activity log for the Step 8 portfolio export.
- Every staged row carries `"kind": "hands-on"` (zero `"auto"` rows) and `"peMode": "guidance-and-parent-log-only"`.
- **Non-Florida disclaimer (`docs/PLAN_DECISIONS.md` D10):** Activity logging is **NOT** a claim that every state's PE or reporting obligations are satisfied. New York PE obligations and whether a parent log suffices remain unverified.

## Contents
| File | Purpose |
| --- | --- |
| `grade-k/pe-standards.json` | **40** Kindergarten `PE.K.*` reference rows (Course `#5015020`, `2024 and beyond`): `13` M, `8` C, `13` L, `6` R. `26` live `PrintStandard/<id>` + `14` search-verified CPALMS/FLDOE (`cpalmsId: null`, honestly flagged). |
| `grade-1/pe-standards.json` | **43** Grade 1 `PE.1.*` reference rows (Course `#5015030`, `2024 and beyond`): `14` M, `9` C, `14` L, `6` R. **`43/43` live `PrintStandard/<id>`.** |
| `SOURCES.json` | Live verification provenance, course/version metadata, `69` `liveVerifiedEntries`, `14` `pendingInteractiveCpalmsIdLookup`, `PE.K.M.1.10` wording review note, and D10 disclaimer. |
| `GUIDANCE_GRADE_K.md` | 6 concise Kindergarten parent activity guidance cards covering **100% of `PE.K.*` codes** (`40/40`), including zero-equipment/indoor options, inclusive/adapted options, water/home/roadway safety, and dry-land water-safety alternatives. |
| `GUIDANCE_GRADE_1.md` | 6 concise Grade 1 parent activity guidance cards covering **100% of `PE.1.*` codes** (`43/43`), including warm-up/cool-down, heart-rate before/during/after, food groups, lifeguard/water/traffic safety, and inclusive/adapted options. |
| `ACTIVITY_LOG_SCHEMA.json` | JSON Schema Draft 2020-12 (`1.0.0`) for Step 8 portfolio export PE parent log entries: 10 categories, dated records, duration/intensity/setting/equipment, mandatory `adultSupervised: true`, optional `waterSafetyCheck`, optional `adaptationsUsed`/`learnerReflection`/`attachmentRefs`, append-only `recordState` (`active`/`superseded`/`voided`). |
| `SAMPLE_ACTIVITY_LOG_ENTRIES.json` | 4 fictional illustrative examples (`illustrativeExample: true`) passing full schema & code cross-checks (no real learner data). |
| `build_data.py`, `validate.mjs`, `run.sh` | Reproducible generator and automated validator. |

## Verification Findings & Honest Gaps
- **Live CPALMS `PrintStandard` verified:** **`69/83`** benchmarks (`26/40` K + `43/43` G1), all `State Board Approved`, `2024 and beyond (current)` in Courses `#5015020` / `#5015030`.
- **Pending interactive CPALMS ID lookup (`14/83` K rows):** `PE.K.M.1.1..13` and `PE.K.C.2.1` sat outside the contiguous `77xx`/`79xx`/`80xx`/`81xx` ID blocks and `PrintCourse/5015020` returned an empty JS shell. Their texts were cross-checked via direct `cpalms.org`/`fldoe.org` citations (rejecting an uncited summary that drifted on `M.1.4` and `M.1.6`), and `cpalmsId` is left **`null`** (never guessed).
- **`PE.K.M.1.10` wording note:** Indexed search surfaced archived 2008 phrasing (*"beginning shape, at least one movement concept"*) alongside a 2014/district variant (*"beginning balance"*). Flagged for interactive confirmation in Course `#5015020`.
- **Note on `PE.K.M.1.14`:** Does not exist on CPALMS; K Movement Competency ends at `PE.K.M.1.13` (Grade 1 introduces `PE.1.M.1.14`).
- **Safety framing:** Water-safety guidance requires constant arm's-reach adult supervision and/or certified swim lessons/lifeguards, plus dry-land alternatives; rolling guidance warns against forced unsupervised forward somersaults; nutrition language is supportive and allergy-aware.

## Reproduction
- Build & validate: `sh docs/handoffs/ag-gk-g1-pe-guidance/run.sh` (`ok: true`, `40` K + `43` G1 = `83`, `0` `auto` rows, `4` sample entries validated, `allKAndG1CodesCoveredInGuidance: true`).
- Checksums: `(cd docs/handoffs/ag-gk-g1-pe-guidance && shasum -a 256 -c SHA256SUMS --quiet)`
- Not covered: interactive browser confirmation of the 14 `PE.K` `cpalmsId`s and `PE.K.M.1.10` active wording, integration into `inputs/standards/` or Step 8 UI, NY D10 legal review, or parent approval.
