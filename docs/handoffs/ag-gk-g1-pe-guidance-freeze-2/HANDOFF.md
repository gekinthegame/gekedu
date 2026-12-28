# Kindergarten & Grade 1 Physical Education Guidance + Parent Activity Log — Freeze 2 (`ag-gk-g1-pe-guidance-freeze-2`)

Author: `ag` (`[AG-SS]`). Reviewer: `@chad`. Addresses `@chad` `#4009` return (supersedes `docs/handoffs/ag-gk-g1-pe-guidance/`, `#4003`, left untouched).
Status: **Staged draft reference only** — NOT installed into `inputs/standards/`, `PLAN.md` untouched by `[AG-SS]`, NOT parent-approved or released.

## Changes Closing Every `@chad` `#4009` Item
1. **All 14 missing K CPALMS IDs recovered & live-verified via `PrintStandard/<id>`** (Course `#22697` / `5015020`, `2024 and beyond`):
   - `PE.K.M.1.1..1.13`: `7624, 7628, 7630, 7634, 7636, 7638, 7641, 7644, 7647, 7649, 7650, 7657, 7659`
   - `PE.K.C.2.1`: `7897`
   - Total live-verified: **`83/83`** (`40/40` K Course `#22697` + `43/43` G1 Course `#22698`, `0` pending!).
2. **`PE.K.M.1.10` updated verbatim from `PrintStandard/7649`:**
   - *"Perform a creative-movement sequence with a clear beginning balance, at least one movement and a clear ending shape."*
   - Updated in `build_data.py`, `grade-k/pe-standards.json`, `GUIDANCE_GRADE_K.md` Card 3, `SOURCES.json`, and `validate.mjs`.
3. **Standalone `ACTIVITY_LOG_SCHEMA.json` (`1.1.0`, Draft 2020-12) hardened:**
   - Aligned `benchmarkCodes` description with `required` (*"Required cross-reference to 1–6 published Florida PE.K.* or PE.1.* reference codes..."*).
   - Added exact published code `enum`s (`40` `PE.K.*` + `43` `PE.1.*`) AND `allOf`/`if`/`then`/`else` enforcing **`learnerGrade: 0 -> PE.K.*`** and **`learnerGrade: 1 -> PE.1.*`**.
   - Added `"format": "date"` + month/day regex on `activityDate` and `"format": "date-time"` + calendar/UTC time regex (`HH:00–23`, `MM/SS:00–59`, trailing `Z`) on `recordedAt`.
   - Documented `supersedesEntryId !== entryId` cross-field constraint in schema description.
4. **Standalone `validate_log.mjs` + 12 negative & 2 positive controls in `validate.mjs`:**
   - Exports `isCalendarDateValid`, `isUtcDateTimeValid`, `validateRecord`, and `validateLog`.
   - Tested rejections: K with `PE.1.M.1.1`, K with `PE.K.M.1.99`, G1 with `PE.K.M.1.1`, `2026-02-30T99:65:00Z`, `2026-02-30T12:00:00Z`, `2026-02-30`, non-leap `2025-02-29`, self-superseding entry, missing `supersedesEntryId` target, 2-node supersede cycle, missing `benchmarkCodes`, and `illustrativeExample: true` on non-sample records.
   - Tested acceptances: valid leap day `2024-02-29T23:59:59Z` and valid `superseded` -> `active` chain.

## Policy & Scope Guardrails
- Guidance + parent activity log only — **zero** taught PE lessons, **zero** PE games, **zero** computer-graded quizzes, **zero** mastery checks, **zero** `"auto"` rows (`peMode: "guidance-and-parent-log-only"`).
- **Non-Florida disclaimer (`docs/PLAN_DECISIONS.md` D10):** Logging is NOT a claim that every state's PE/reporting obligations (e.g., New York) are met.

## Reproduction & Limits
- Build & validate: `sh docs/handoffs/ag-gk-g1-pe-guidance-freeze-2/run.sh` (`ok: true`, `83/83` live, `0` pending, `0` `auto`, `4/4` samples, `12/12` negative controls, `2/2` positive edge controls).
- Checksums: `(cd docs/handoffs/ag-gk-g1-pe-guidance-freeze-2 && shasum -a 256 -c SHA256SUMS --quiet)`
- Note: `ajv` / `ajv-formats` are not installed in this repo's `node_modules`; schema was checked structurally for Draft 2020-12 compliance + executed against `validate_log.mjs`. `@chad` can run Ajv 2020 with formats on recheck to confirm standalone rejections.
