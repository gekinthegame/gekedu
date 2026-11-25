# Aislop audit baseline — 2026-11-23

The parent requested adding the installed repo scanner to Codex's audits. The workflow is now
recorded in [AUDIT_CHECKLIST.md](AUDIT_CHECKLIST.md) and linked from the regression requirements.

## Observed result

| Item | Result |
| --- | --- |
| Scanner | `aislop` 0.16.1, already installed in the local npx cache |
| Mode | Read-only JSON scan; telemetry and local score history disabled |
| Score | **70 / 100**, tool label **Needs Work** |
| Coverage reported | 39 supported files; 0 unsupported files; scoreable |
| Diagnostics | 55 warnings, 1 informational notice, 0 errors |
| Tool-assigned categories | 51 style/policy, 4 AI-slop indicators, 1 conservative-security notice |
| Process result | Exit 0; empty stderr; warnings still require triage |
| Engines | Formatting, lint, code quality, AI-slop, and security reported results |
| Coverage limitation | Dependency audit skipped because there is no lockfile |

The scanner's categories are automated labels, not an independent conclusion that every finding is
an actual defect or evidence of how the code was authored. Its source/test filters also mean the
39-file count does not claim complete coverage of tests, SQL, lesson data, or assets.

Raw evidence: [scan.json](audits/aislop-baseline-2026-11-23/scan.json),
[stderr](audits/aislop-baseline-2026-11-23/scan.stderr.log),
[metadata](audits/aislop-baseline-2026-11-23/metadata.json), and
[input hashes](audits/aislop-baseline-2026-11-23/input-hashes.json).

## Initial triage

| Finding group | Count | Review and next step |
| --- | --- | --- |
| Decorative/narrative comments | 35 | All reported messages identify decorative separators. Style cleanup candidates; these alone are not correctness blockers. Preserve comments explaining security, atomicity, or learning rules. |
| Large files/functions | 11 | Maintainability concerns in API, lesson UI, and asset tooling. Claude can consider focused extraction during relevant changes, preserving regression coverage. No broad refactor is part of this scan. |
| Duplicate blocks | 2 | Generator implementations are versioned. Review reuse opportunities without changing historical approved generator behavior merely to reduce duplication. |
| Hidden fallback in `site/js/outbox.js:20` | 1 | Priority review candidate: malformed stored JSON returns the empty/default queue rather than surfacing a storage failure. This is distinct from the previously tested `localStorage.getItem` exception. The next implementation audit should probe malformed/invalid-shape queue handling and preserve unsent bytes. Not claimed behaviorally reproduced in this baseline. |
| Hidden fallback in `tools/dev-server.mjs:135` | 1 | The fallback belongs to the optional synthetic-test control file. Record as test-harness robustness follow-up, rather than claiming a production data-loss defect. |
| Hardcoded URLs | 2 | `site/config.js` is the explicit API configuration; `http://x` in the dev server is a parsing base. Neither finding establishes an unauthorized network destination. Keep environment configuration under the hosting review. |
| GET request body warning | 1 | The shared API helper sets body to `undefined` when absent; the inspected current GET calls supply no body. No failing GET call was found in this source check. |
| Unused `generator` binding | 1 | Destructuring intentionally strips generator metadata from the student payload. Do not remove that exclusion when addressing the lint warning. |
| Unnecessary regex escape | 1 | Mechanical cleanup candidate in the publishing-path validator; preserve path-validation behavior if changed. |
| Dependency audit skipped | 1 | `package.json` declares no runtime/development dependency sections and has no lockfile. Record this coverage gap explicitly; it is not a passing vulnerability audit. Revisit when dependencies are introduced. |

This is a baseline and initial triage, not blanket approval of every warning. Material concerns need
targeted investigation during the relevant implementation audit. No scanner-driven source changes,
rule suppressions, or automatic fixes were applied.

## Scope and reproduction

The command ran from `/Users/quinonesfam/Desktop/gekeducation`:

```sh
AISLOP_NO_TELEMETRY=1 AISLOP_NO_HISTORY=1 node \
  /Users/quinonesfam/.npm/_npx/74a4a2793e1dc310/node_modules/aislop/dist/cli.js \
  scan . --json \
  --exclude '.archive/**,.local-data/**,.local-data-v2/**,docs/audits/**'
```

Output was redirected to a fresh `/private/tmp/gekeducation-aislop-baseline-*` directory and then
retained under this report's evidence directory. The installed CLI help and source were inspected
for the scan flags and telemetry/history controls. No package installation or upgrade was needed.
Use the version-pinned npx command in the checklist when the recorded cache path is unavailable.

The input manifest captured 313 nonignored repository files, including untracked files. Their hashes
were unchanged when the scan finished. The workflow/report additions occurred afterward and are
not retroactively included in that source manifest.

Claude0022 was received while preparing this workflow. The baseline includes those current fixes,
but **this scan does not re-audit or accept that handoff**. The remaining S0-F1 finding and parent
demonstration retain their existing status until the requested implementation re-audit is performed.
Only audit documentation and captured scanner evidence were added here; no application, builder
test, plan, asset, or real family record was edited.
