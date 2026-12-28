# Kindergarten & Grade 1 Physical Education Guidance + Parent Activity Log — Freeze 3 (`ag-gk-g1-pe-guidance-freeze-3`)

Author: `ag` (`[AG-SS]`). Reviewer: `@chad`. Addresses `@chad` `#4031` (building on `#4009`).
Supersedes `docs/handoffs/ag-gk-g1-pe-guidance-freeze-2/` (`#4016`, left untouched) and `docs/handoffs/ag-gk-g1-pe-guidance/` (`#4003`, left untouched).
Status: **Staged draft reference only** — NOT installed into `inputs/standards/`, `PLAN.md` untouched by `[AG-SS]`, NOT parent-approved or released.

## Changes Closing Every `@chad` `#4031` Item
1. **Ajv 2020 strict compilation fix in `ACTIVITY_LOG_SCHEMA.json` (`1.1.0`, Draft 2020-12):**
   - Added `"type": "array"` to both `allOf/0/then/properties/benchmarkCodes` and `allOf/0/else/properties/benchmarkCodes` (matching the exact `strictPatchedCompiled: true` patch in `pe2.json`).
   - Kept all `83/83` live-verified CPALMS benchmarks (`40` K Course `#22697`/`5015020` + `43` G1 Course `#22698`/`5015030`, `PE.K.M.1.10` verbatim from `PrintStandard/7649`, `0` pending, `0` `auto`).
2. **Full schema/runtime parity in `validate_log.mjs` (`validateRecord`):**
   - Enforces every nested field, type, `minLength`/`maxLength`, `minimum`/`maximum`, `pattern`, `enum`, and `additionalProperties: false` declared in `ACTIVITY_LOG_SCHEMA.json`:
     - `illustrativeExample`: must be a boolean when present (rejects string `"true"` even when `allowIllustrative: true`).
     - `attachmentRefs[]`: enforces `additionalProperties: false` and `relativePath` `string` with `minLength: 1`, `maxLength: 160` (rejects `""` and length `161`).
     - `supersedesEntryId`: enforces `string`, `minLength: 1`, `maxLength: 64`, `pattern`, and `!== entryId` (rejects `65`-char and `""`).
     - Also closes previously omitted checks on `adaptationsUsed`, `learnerReflection`, `parentNotes` (`string` + `maxLength`), `entryId` `minLength`, `learnerGrade` integer check, and `waterSafetyCheck` string/length checks via shared `checkStringSchema`.
3. **Double-counting prevention rule (documented in `ACTIVITY_LOG_SCHEMA.json` + enforced in `validateLog`):**
   - Portfolio totals and duration sums count **only** records with `recordState: "active"`.
   - Any non-voided (`"active"` or `"superseded"`) record with `supersedesEntryId: X` requires target `X` to have `recordState: "superseded"` (rejects `"active"` and `"voided"` targets).
   - At most **one** non-voided record may reference the same `supersedesEntryId` (corrections form linear chains `A (superseded) <- B (superseded) <- C (active)` with no forks). Voided correction drafts do not consume the successor slot.
   - To replace a `"voided"` entry, create a fresh `"active"` record with no `supersedesEntryId`.
4. **Expanded regression suite in `validate.mjs`:**
   - Retains all 12 `#4009` negative controls plus 15 new `#4031` negative controls (`27` total negative assertions, including `illustrativeExample: "true"` under both prod and illustrative modes, empty/161-char `relativePath`, unexpected `attachmentRefs` key, 65-char/empty `supersedesEntryId`, optional text type/length limits, active target, voided target, two active successors, and forked successors).
   - `5` positive edge controls (leap day `2024-02-29T23:59:59Z`, 2-node chain, 3-node linear chain, voided draft alongside one active replacement, and exact boundary 64-char `supersedesEntryId` + 160-char `relativePath` + `illustrativeExample: false`).

## Policy & Scope Guardrails
- Guidance + parent activity log only — **zero** taught PE lessons, **zero** PE games, **zero** computer-graded quizzes, **zero** mastery checks, **zero** `"auto"` rows (`peMode: "guidance-and-parent-log-only"`).
- **Non-Florida disclaimer (`docs/PLAN_DECISIONS.md` D10):** Logging is NOT a claim that every state's PE/reporting obligations (e.g., New York) are met.

## Reproduction & Limits
- Build & validate: `sh docs/handoffs/ag-gk-g1-pe-guidance-freeze-3/run.sh`
- Checksums: `(cd docs/handoffs/ag-gk-g1-pe-guidance-freeze-3 && shasum -a 256 -c SHA256SUMS --quiet)`
- Note: `ajv` / `ajv-formats` are not installed in this repo's `node_modules` for local Ajv execution; schema strict-mode array types were asserted directly in `validate.mjs` for `@chad`'s Ajv 2020 recheck.
