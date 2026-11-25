# F1 re-audit scanner triage

Codex, 2026-11-24. `aislop` 0.16.1, exit 0, score 73/100, 55 supported files, 0 unsupported
files, 61 warnings, 2 informational findings, 0 errors. Exact invocation, engine results and
severity/rule counts: `aislop-run.json`. Raw findings: `aislop.json`. Reviewed source:
`source-hashes.json`. No automatic fixes were applied; the score is not an acceptance gate.

| Findings | Review |
| --- | --- |
| 37 narrative comments | Explanations of security, ownership, atomicity and browser behavior. No unfinished implementation identified by these warnings. |
| 10 long functions, 5 large files, 2 duplicate blocks | Existing route/render functions and mirrored account operations remain maintenance concerns. Refactoring these during a bounded isolation repair would widen its scope. The new lease and restore behavior have direct tests. |
| `packs.js` unused `generator`, publish checker escaped hyphen | Existing cosmetic cleanup; neither changes the evaluated behavior. |
| `api.js` fetch options | The request method is a parameter; GET callers pass no body, yielding `undefined`. The warning does not establish a GET body on the exercised paths. |
| Empty foreign-response callback | Intentional default before `onForeignReply` registers the screen handler; generation checking is implemented separately. Browser tests exercise the registered behavior. |
| Two local URLs | Local development configuration and loopback server URLs; hosted deployment is outside this slice. |
| Outbox JSON fallback | Applies to the cached lesson, not the pending-answer queue. An unreadable lesson copy is fetched again; storage access errors throw `StorageError`. |
| Development test-control fallback | Enabled by the explicit test-control environment variable. Invalid or absent controls disable fault injection; normal startup does not set it. |
| Dependency audit skipped | No lockfile and no declared third-party dependencies. This is a coverage limit, not a completed dependency audit. |

No configured architecture-engine result was returned. The compressed rollback bundle is outside
the scanner's source coverage; its individual hashes and runtime compatibility are checked by
`tests/api/rollback.test.mjs`. The scanner establishes neither family isolation nor rollback
safety; those conclusions require the functional, browser, mutation and startup evidence.
