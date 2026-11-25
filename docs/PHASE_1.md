# Phase 1 — Secure foundation: deliverables, checks, and results

Written 2026-11-22 before coding began, as PLAN.md §2 rule 1 requires. The results section at the
end is filled in only from evidence that was actually produced.

## Deliverables

| # | Deliverable | Where |
| --- | --- | --- |
| D1 | Standards inventory validation tool and its recorded result | `tools/validate-standards.mjs`, `docs/STANDARDS_VALIDATION.md` |
| D2 | Clean layout: public site, private API, content, tools, tests; new data directory | `site/`, `api/`, `content/`, `tools/`, `tests/`, `.local-data-v2/` |
| D3 | Local development server, database migrations, configuration validation, test harness | `tools/dev-server.mjs`, `api/migrations/`, `api/src/config.js`, `tests/` |
| D4 | Description of how the same logic runs locally and hosted | `docs/ARCHITECTURE.md` |
| D5 | Parent setup, passkey sign-in, recovery, device approval, student picture sign-in, logout, roles | `api/src/`, `site/` |
| D6 | Content/version, attempt, session, evidence, export, theme, and audio contracts | `docs/CONTRACTS.md` |
| D7 | Public publishing allowlist and a checker | `publish/allowlist.json`, `tools/check-publishable.mjs` |

Out of scope (PLAN.md scope boundary): lesson engine, media pipeline, planner, pack generation,
theme kits, any publishing or deployment.

## Acceptance checks

Each maps to a Phase 1 exit-gate line. "HTTP" means a test that talks to a separately started server
process over real HTTP. "Browser" means real Chrome driving the real pages.

| ID | Exit-gate line | Check | Kind |
| --- | --- | --- | --- |
| C1 | Clean checkout starts with documented commands and a fresh database | Copy only the files Git would track to an empty folder; run the documented start command; health check and home page respond; migrations recorded | Script |
| C2 | Parent setup works | Setup with setup code and passkey; wrong/absent code refused and throttled; second setup refused; replayed or forged registration refused | HTTP + Browser |
| C3 | Parent sign-in works | Passkey sign-in; tampered signature, replayed challenge, wrong origin, unknown passkey, and counter rollback refused | HTTP + Browser |
| C4 | Recovery works | Recovery code opens a limited session that can only add a passkey; code rotates; other parent sessions end; wrong codes throttled | HTTP + Browser |
| C5 | Student sign-in requires an approved device | No device cookie → refused even with correct pictures; approved device + pictures → signed in; wrong pictures refused; lockout after repeated misses | HTTP + Browser |
| C6 | Anonymous/student cannot read parent records or perform parent operations | Every parent route requested as anonymous, student, and recovery session returns 401/403 and no data | HTTP |
| C7 | Invalid origins rejected | Disallowed `Origin` refused on reads and writes; writes with no `Origin` refused; no CORS grant to other origins | HTTP |
| C8 | Revoked devices rejected | Revoking a device ends its student session and blocks new sign-in from it | HTTP + Browser |
| C9 | Expired sessions rejected | Parent, student, and recovery sessions stop working after their lifetime; logout ends a session; forged cookies refused | HTTP |
| C10 | No private file is eligible for public publishing | Only allowlisted files under `site/` are eligible; API, data, drafts, docs, inputs, archive, and asset drafts never are; a planted disallowed or secret-bearing file fails the check | Script + test |
| C11 | Browser authentication has been exercised | C2–C5 and C8 pass in Chrome with a virtual passkey authenticator | Browser |
| C12 | Standards inventory has a recorded validation result; uncertainties identified | Validation run recorded with counts, key uniqueness, classification, prerequisite checks, source comparison, and a list of open uncertainties | Script |
| C13 | Configuration validation | Invalid settings stop the server with a clear message; the old `.local-data/` directory is refused | HTTP harness |

A check that cannot be run stays **Pending**; it is not recorded as passed.

## Results

Recorded 2026-11-22 from runs on this computer (macOS, Node 25.9.0, Chrome 157). "Passed" means the
named command was run and succeeded; the evidence can be reproduced by running it again.

### Exit-gate checks

| ID | Result | Evidence |
| --- | --- | --- |
| C1 Clean checkout starts | **Passed** | `npm run test:clean`: 47 tracked files copied to an empty folder; `npm start` created and migrated a fresh database and served site and API; `npm test` passed there (48 tests) |
| C2 Parent setup | **Passed** | `tests/api/auth.test.mjs`, `tests/api/startup.test.mjs`; Chrome steps 2–3 |
| C3 Parent sign-in | **Passed** | `tests/api/auth.test.mjs` (eight kinds of forged or replayed sign-in refused, each for its intended reason); Chrome step 10 |
| C4 Recovery | **Passed** | `tests/api/auth.test.mjs`; Chrome step 11 |
| C5 Student sign-in needs an approved device | **Passed** | `tests/api/access.test.mjs`; Chrome steps 6 and 8 |
| C6 Anonymous/student cannot reach parent records | **Passed** | `tests/api/access.test.mjs`: all 10 parent routes as anonymous (401) and as student (403); `tests/api/auth.test.mjs`: all 8 parent-only routes as a recovery session (403); Chrome step 7 |
| C7 Invalid origins rejected | **Passed** | `tests/api/access.test.mjs`: five foreign origins on reads and writes; writes with no Origin; CORS only to the exact site origin; Chrome step 9 |
| C8 Revoked devices rejected | **Passed** | `tests/api/access.test.mjs`; Chrome step 12 |
| C9 Expired sessions rejected | **Passed** | `tests/api/access.test.mjs` with 2-second lifetimes for parent, student, and recovery sessions; logout and forged cookies in `auth` and `access` tests |
| C10 No private file is publishable | **Passed** | `tests/unit/publish.test.mjs`; `npm run check:publish` lists 6 files, all under `site/` |
| C11 Browser authentication exercised | **Passed (automated)** | `npm run test:browser`: 13 steps in real Chrome with Chrome's virtual passkey authenticator |
| C12 Standards validation recorded | **Passed** | `docs/STANDARDS_VALIDATION.md`: all checks passed, all 249 rows compared with CPALMS, 8 open uncertainties listed |
| C13 Configuration validation | **Passed** | `tests/unit/config.test.mjs`, `tests/api/startup.test.mjs` |

Totals after the audit fixes below: 55 unit and HTTP tests, 0 failures; 14 Chrome steps, 0 failures.
(Before the audit: 48 tests and 13 steps, all passing, which did not catch the four findings.)

### Do the tests actually guard anything?

Each security check in the code was removed in turn (28 one-line removals across `api/src/app.js`,
`api/src/webauthn.js`, and `tools/dev-server.mjs`) and the suite re-run. 27 removals made tests fail.
The one that did not, "revoking a device leaves its sessions in the table", is harmless on its own
because a second check already refuses a session whose device is revoked; that second check's removal
is caught.

### Independent audit (Codex, 2026-11-22) and fixes

Codex audited Phase 1 as a separate agent and reproduced four problems the checks above missed.
All four were confirmed and fixed the same day. Codex re-audited and confirmed F1–F4 fixed (and
added its own timed tests of the recovery race), but found that the F4 fix introduced F5. F5 is
now fixed. **Codex re-audited F5 and signed off the Phase 1 technical audit on 2026-11-22: all five
findings closed** (message `bafyreieivsj4hhohvd7pzwoxctqfcbr4dfuxsl6ksuqll2dk4wvvknxn2u` in
`coord/gekeducation/outbox/codex-auditor-gek1`). The sign-off covers this local implementation only;
Safari, Firefox, and anything hosted remain unverified.

| # | Finding | Fix | Regression test |
| --- | --- | --- | --- |
| F1 (high) | "Go to student sign-in" on the dashboard left the parent signed in, so the student could go back to the dashboard | The control now signs the parent out first; the approved-computer cookie is kept | Chrome step "handing the computer to the student ends the parent session" |
| F2 (high) | Replacing the recovery code did not end a recovery already started with the old code; it could still add a passkey and end the parent's session | Replacing the code deletes recovery sessions and their pending registrations; starting and finishing recovery are conditional, inside the atomic write, on the code or session still being current | `auth.test.mjs`: "replacing the recovery code ends a recovery that had already started" |
| F3 (medium) | 40 wrong picture guesses sent at once were all checked, past the five-try limit | An attempt is taken from the budget in one statement before the secret is checked; the same for setup and recovery codes | `access.test.mjs` and `startup.test.mjs`: 40 and 30 simultaneous guesses, exactly 5 evaluated |
| F4 (medium) | The local site server followed symbolic links and served secret-bearing files that the publish check rejects | The server now applies the publish check's own rule to every request | `startup.test.mjs`: links, secrets, oversize, and a file that becomes unsafe while running |
| F5 (high) | Introduced by the F4 fix: a student named "Max" or "Art" made the site stop loading after setup, because the name matched ordinary code (`max-width`, `Start`) | The local server no longer checks names at all. The publish check matches a name only as a whole word with the same capitals, and holds such a file for a person to review instead of rejecting it; a reviewed file is recorded by its SHA-256 and asks again if it changes | `startup.test.mjs`: every site file loads after setup as Max, Art, Will, Sam; `publish.test.mjs`: collisions, real matches, review record; the Chrome check now runs with a student named Max |

Known limit of the F5 fix: a name that is also an ordinary capitalised word ("Will") can still
match by coincidence in the publish check. That costs a one-time review, never a broken site.

Known limit of the F2 fix: a request that was already authorised when its session is ended still
completes. This is the same for every route and was not changed.

### Parent demonstration (2026-11-22, by hand)

The parent ran `npm start` and used the real pages in Brave on this Mac. The server's audit log
records, between 3:22 and 3:25 PM: setup completed with a real passkey, this computer approved, the
student's pictures chosen, student sign-in, and student sign-out. The parent sent a screenshot of
the signed-in student page. One problem surfaced first: the default site port 8080 was already used
by the IPFS daemon on this Mac, so the default was changed to 8090.

### Pending: not checked, and not claimed

- **Parent sign-in again, recovery code, and removing a computer, by hand.** The parent's
  demonstration (below) covered setup through student sign-in. These three were exercised only by
  the automated Chrome check.
- **Safari and Firefox.** Only Chrome (automated) and Brave (by hand) were exercised.
- **Anything hosted.** `api/src/worker.js` has never run. See "Not yet verified" in ARCHITECTURE.md.
- **Phone-sized screens and phone capture.** Out of Phase 1 scope and not looked at.

### Problems found while building, and what was done

1. **I wrote into the preserved `.local-data/` folder by mistake, then restored it.** While removing
   guards one at a time to test the tests, the removal of the "refuse the old data directory" guard
   let the server start there, and it created an empty new database (`gek.sqlite` plus two SQLite
   side files) at 12:58 on 2026-11-22. The two original entries (`draft-audio/`,
   `narrate-drafts.log`) were not modified. I deleted the three files I had created and reset the
   folder's timestamp. The test for that guard now runs in a throwaway copy of the project, so the
   real folder is never its target again, and the guard also resolves symbolic links.
2. **The publish checker silently did nothing when started through a symbolic link** (its "am I the
   main program" test compared unresolved paths). A test caught it; fixed.
3. **Standards comparison false alarm:** one math benchmark looked different from CPALMS only
   because of how the cent sign is encoded in the page. Fixed in the checker.

### Decisions made in Phase 1 that the parent may want to change

- Session lengths: parent 8 hours, student 12 hours, recovery 15 minutes.
- Lockouts: 5 wrong picture tries lock that computer for 5 minutes (or until the parent unlocks);
  5 wrong setup or recovery codes lock that action for 15 minutes.
- Picture sign-in: 4 pictures in order from a set of 12; a picture may repeat.
- Recovery keeps old passkeys listed so the parent chooses which to remove.
- The student's name is collected at setup and stored only in the private database.
