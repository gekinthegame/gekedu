# Slice 0 final re-audit evidence

Synthetic families only. The scripts use fresh servers and temporary Chrome profiles.

From the repository root, choose a fresh output directory before rerunning the probes:

```sh
mkdir -p /private/tmp/gek-final-probe-rerun
GEK_AUDIT_OUTPUT=/private/tmp/gek-final-probe-rerun node --test docs/audits/phase2b-slice0-combined-2026-11-23/queue-shape.mjs docs/audits/phase2b-slice0-reaudit-2026-11-23/outcome-race.mjs docs/audits/phase2b-slice0-2026-11-23/probes.mjs
```

`probe-hashes.json` identifies those scripts. Do not overwrite earlier captured evidence.
`metadata.json` records the scanner command, scope, exclusions, exit status, coverage and checks.
`input-hashes.json` and `source-recheck.json` establish the source snapshot.
`handoff-hashes.json` verifies 0024 code/test hashes and the later 0026 plan hashes.
`changes-since-combined.json` compares files present during the preceding audit.

Initial unprivileged unit/API and browser attempts failed on sandbox localhost binding.
The successful recorded runs used approved escalation. All listed test exits are zero.
