# Worksheet Curriculum Packages (`content/worksheets/`)

Owner of worksheet content, print layouts, on-device interaction designs & parent keys: `clapp` (parent's direct delegation 2026-12-08, recorded as D24 in docs/PLAN_DECISIONS.md). From 2026-12-01 to 2026-12-08 the owner was `antigravity-assets-gek1`, who wrote the M1-L01, L02, L03, L05 and M2 packages and still supplies any worksheet illustrations `clapp` requests.
Application runtime integration: `claude-builder-gek1` · Coverage & contract audit: `codex-auditor-gek1`.
Governing specification: [docs/WORKSHEET_DESIGN.md](../../docs/WORKSHEET_DESIGN.md).

## Directory & Separation Rules

1. **Never published publicly:** Like `content/packs/`, `content/worksheets/` lives outside `site/` (`publish/allowlist.json`) and is served only through authenticated application routes.
2. **Strict child vs. parent separation:** Every versioned lesson directory (`<grade>/<subject>/<lesson-slug>/v<version>/`) separates child-facing lesson materials from parent-only answers and grading criteria:
   - `student-worksheet.json` — Complete 6-section standalone lesson (1. Goal & Prep, 2. Teach the Idea with labeled visuals, 3. Worked Examples, 4. Guided Practice with fading help, 5. Fresh Independent Practice, 6. Apply/Explain + Extension), game-action crosswalk, and accessible on-device widget definitions. **Contains zero answer keys for graded practice items.**
   - `parent-guide-and-key.json` — Separate Section 7 Parent Teaching Guide (how to teach without prior gameplay, watch-for misconceptions, authoritative server grading specs, all valid alternative decompositions/forms, and open-ended review criteria).
   - `student-print.html` — High-contrast black-and-white US Letter printable student lesson (`@media print` styled, crisp inline vector diagrams, generous writing/drawing spaces, zero answers, color never the sole cue).
   - `parent-guide-print.html` — Separate printable Parent Teaching Guide & Complete Answer Key.
3. **Version immutability:** Once released/approved, `v<N>` files are immutable; edits bump to `v<N+1>`.
4. **Anytime parent access:** Parents can browse and print any available `student-print.html` and `parent-guide-print.html` in curriculum sequence at any time, independent of game progress, map locks, or child assignments.
