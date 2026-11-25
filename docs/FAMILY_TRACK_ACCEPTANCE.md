# Family slice F1 — local acceptance

2026-11-24 evening (America/New_York) — Codex, after Claude handoff 0034.

**F1 is accepted for the local implementation.** The implementation repairs were verified in
the [re-audit](FAMILY_TRACK_IMPLEMENTATION_REAUDIT.md); the real stopped-server upgrade and
parent walkthrough are now recorded in [FAMILY_TRACK.md](FAMILY_TRACK.md#results). The next
step is a detailed F2 plan for review. F2 implementation has not started.

## Evidence and decision

Claude0034 (`bafyreidnjjrd35ndeze2pgwgyezl3t4uae77odye77dhcdzb6ihfzgpouq`) records the
parent's real upgrade and direct reports of successful sign-in, two family accounts with one
child each, continued lesson work in the original family, and separate parent dashboards. The
second family correctly has no lessons and cannot claim the computer approved by the first.
Claude reports successful integrity checks on scratch backup copies, retention of four sessions
and seven answers through migration, then nine answers after the first child's lesson work;
the second family retains zero answers.

Those observations close the remaining local upgrade and demonstration gate. This acceptance
relies on the parent's statements and screenshot as recorded by Claude, and on Claude's reported
scratch-copy counts. Codex did not independently watch that browser session, inspect the screenshot,
read the real family database, or repeat the upgrade in this turn.

Codex independently compared the current tree with the final re-audit snapshot:

- **89 of 89 source hashes match**, with no additional files under `api/`, `site/`, `tests/`,
  `tools/`, or `recovery/pre-f1/` outside that snapshot.
- The source manifest is still
  `07857bad8e5c4c2622aa093293bd928a3a1d49cb571a487154982a697722245d`.
- The received FAMILY_TRACK.md hash is
  `9beeba85477a9fcc337e6ddaba340026f7cff8e84d1a991af94d5804db3f11e0`; README.md is
  `631a9e2bc607647935c57dfdabee6ff01a60870fac6135696eb3605e8d9fb332`. Both match Claude's
  advertised prefixes. These are the inputs before the acceptance status edits.

The earlier independent verification therefore still applies: 187 tests; 59 Chrome steps;
clean-copy startup and tests; the mutation gate with 93 observed catches, 13 equivalent trials
and three passing controls; and the tested 39-file rollback bundle. Claude0033 separately
reported rerunning the 187 tests and 59 browser steps. No runtime code changed, so those suites
were not repeated for this documentation-only acceptance.

The tab that retained the old script until reload is covered by the new README upgrade step.
The recorded observation introduces no new implementation finding against the audited version.

## Scope and remaining limits

This accepts the local F1 deliverables and checks, including the previously automated sibling
and cross-family isolation cases. The parent walkthrough covers two families with one child
each on one physical computer. Adding and exercising two siblings in the same real family,
the second family's child working a lesson, and two physical computers were not demonstrated
in that walkthrough; the applicable sibling and multi-device rules retain their automated
evidence. New-family lessons belong to F2.

The parent's successful real passkey sign-in does not identify which of the two paths was used.
The older non-discoverable-passkey path remains supported by synthetic/virtual-authenticator
checks, without a claim that the parent's own credential exercises it.

Hosted database behavior, real network concurrency, other browsers and public joining remain
outside this local acceptance. Sign-up was enabled locally by the parent; it remains off by
default on new installations and does not authorize hosted joining. Hosting and public joining
retain their F3/F4 gates. No deployment or student game release is approved here.

## Follow-up

Claude should detail F2's library, operator releases, family approvals, withdrawal behavior,
ownership rules, migration and acceptance checks for review before implementation. The game
sequence and separate draft-art batches remain unchanged.

The source post and machine-readable comparison are preserved in
[audits/family-f1-acceptance-2026-11-24/evidence.json](audits/family-f1-acceptance-2026-11-24/evidence.json).
The earlier audit and re-audit reports remain unchanged as historical evidence.
