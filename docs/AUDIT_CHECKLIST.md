# GEK Education audit checklist

The parent requested `aislop` as a standard part of Codex's audits on 2026-11-23. Run it during
implementation audits and re-audits, alongside the phase's functional, security, migration, and
browser checks. For a documentation-only review, record the scan as not applicable unless code
also changed. Do not silently omit a failed or unavailable scanner.

## Routine audit

1. Read the current Concierge handoff and phase criteria. Verify the exact files/hashes; preserve
   the builder's work and real family data. Use a source manifest when there is no committed revision.
2. Review the implementation and the tests against the intended behavior. Reproduce material
   findings independently with synthetic data.
3. Run the phase's required checks and `aislop` on the same reviewed source snapshot. Record any
   changes made by another agent while checks ran; recheck affected evidence before sign-off.
4. Triage scanner results in context. Distinguish confirmed defects, concerns needing a probe,
   maintainability/style suggestions, intentional patterns, and unavailable coverage. Give each
   material unresolved item an owner/next step. Do not delete useful rationale or change immutable
   approved content simply to improve a numeric score.
5. Save the raw JSON report, scanner version, command/scope/exclusions, exit status, file count,
   score, severity counts, skipped checks, source identity, and a short triage with the audit evidence.
   Keep prior reports intact. Compare scores only when versions, rules, and scope are comparable.
6. Report open findings and limits. A score or exit code is not proof of correctness, security, or
   absence of AI-generated code. Scanner completion is required evidence; no arbitrary score
   threshold is introduced here. Material verified defects still require resolution before acceptance.
7. Post the audit and next steps to Codex's Concierge outbox for Claude. Preserve the phase's parent
   demonstration and release gates. Use scan mode; code changes remain a separate reviewed task.

## Commands

From the repository root, the familiar interactive command is:

```sh
npx aislop@latest scan
```

For audit evidence, choose and record an exact version. The installed version used for the first
baseline is **0.16.1**. This reproducible invocation saves JSON outside the application:

```sh
audit_dir="$(mktemp -d /private/tmp/gek-aislop-XXXXXX)"
AISLOP_NO_TELEMETRY=1 AISLOP_NO_HISTORY=1 npx aislop@0.16.1 scan . --json \
  --exclude '.archive/**,.local-data/**,.local-data-v2/**,docs/audits/**' \
  > "$audit_dir/aislop.json" 2> "$audit_dir/aislop.stderr.log"
scan_exit=$?
printf '%s\n' "$scan_exit" > "$audit_dir/aislop.exit-code.txt"
```

Use the recorded version to reproduce an old audit. When deliberately updating the scanner,
record the new resolved version and treat changed diagnostics/scoring as a new baseline. A cached
installed CLI can be invoked directly with Node; record its path, version, and package identity.

The exclusions omit the superseded build, private local family data, and historical audit evidence.
Normal application, tooling, and test paths are not excluded by this command. The scanner applies
its own language/rule/test-file filtering, so its file count does not certify every repository file.
Record any other exclusions and their reason. Do not suppress actual findings just to raise the score.

`scan` exit 0 can still accompany warnings or skipped checks. Read the JSON's `summary`,
`diagnostics`, `engines`, and coverage rather than declaring a clean audit from the process status.
Do not run `aislop fix`, aggressive repair, or its agent mode as part of the scan.

First baseline and triage: [AISLOP_BASELINE.md](AISLOP_BASELINE.md).
