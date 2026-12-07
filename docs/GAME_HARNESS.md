# The game-contract test harness: what was built and what it showed

Built 2026-12-03 by the builder (Claude), on the parent's go-ahead of the same day, as step 2 of
section 17 of [the game and map integration contract](GAME_INTEGRATION_CONTRACT.md) (draft 3,
accepted at plan level by Codex in
[GAME_INTEGRATION_CONTRACT_PLAN_ACCEPTANCE.md](GAME_INTEGRATION_CONTRACT_PLAN_ACCEPTANCE.md)).

**This is a test setup, not part of the application.** Nothing under `site/` or `api/` changed. It
uses invented bundles, invented questions and an invented sign-in. It does not open the
application's database, sign-in, lessons or content, and it releases and publishes nothing. It is
Codex's audit of 2026-12-03 did not accept it ([GAME_HARNESS_AUDIT.md](GAME_HARNESS_AUDIT.md)).
The repairs are described in [their own section](#repairs-after-codexs-audit-2026-12-03). Codex's
re-audit ([GAME_HARNESS_REAUDIT.md](GAME_HARNESS_REAUDIT.md)) closed the first four findings and
the scanner gate and found one more, GH-R1, repaired in
[the last section](#repair-of-gh-r1-2026-12-07) and waiting for re-audit; nothing here is accepted
until then. The results table below is the
first build's; the repair section gives the current numbers.

## What was built

| Piece | Where | What it is |
| --- | --- | --- |
| Message rules | `harness/protocol.mjs` | The exact shape of every message for games and maps, every size and limit, and the table of what may be sent when. This is the published form of contract sections 6, 7, 9 and 12 |
| Bundle checker | `tools/check-bundle.mjs` (`npm run check:bundle -- <folder>`) | Checks a bundle folder against its manifest: every file listed once and matching byte for byte, safe paths, allowed file types, no links, no inline script, origins and licences filled in. It also notes (never fails on) words in the code that suggest a forbidden feature |
| Stand-in game | `harness/fixtures/standin/1/` | A plain game with no art, no engine and no sound, for `number-entry` and `build-number`, in fast and calm mode |
| Bundle server | `harness/servers.mjs` | Read-only server for bundle and theme files, at `127.0.0.1`, with the headers of contract section 5 |
| Test host | `harness/host/` | A page at `localhost` that shows a bundle in the locked frame and plays the contract's conversation: the private channel, message checking, pause and leave, and keeping each answer on the device before it is acknowledged |
| Simulated lesson server | `harness/servers.mjs` | Stands in for the application's server: issues invented items, grades, stores each attempt once, and can be told to be slow, unreachable, or to refuse |
| Deliberately bad bundles | written by `tests/browser/harness.e2e.mjs` into a temporary folder | Eleven bundles that try to get out of the frame, break the message rules, flood, navigate away, cheat, or pose as another bundle |

To see the stand-in game yourself: `npm run harness:demo` (`node harness/demo.mjs`), then open
`http://localhost:8190/demo` in Chrome. Ctrl+C stops it.

## What was run, and the result

Chrome 158 on this computer, 2026-12-03. Logs are in
[audits/game-harness-builder-2026-12-03](audits/game-harness-builder-2026-12-03/).

| Run | Result |
| --- | --- |
| `npm run test:harness`, twice | 53 of 53 both times: 35 checks, then 18 runs with one protection switched off |
| `npm test` | 229 of 229 (215 before; 14 new: 8 for the bundle checker, 6 for the message rules) |
| `npm run check:scope`, `npm run check:publish` | Pass, unchanged |

Not rerun, because no file under `site/` or `api/` changed: the application's browser checks, the
clean-copy check and the earlier removal campaigns.

| Contract check | What the harness showed | Left for later |
| --- | --- | --- |
| B1 | The checker passes a correct bundle and the stand-in, and refuses changed bytes, unlisted and missing files, links, unsafe paths, wrong types, inline script and style, scripted SVG, and wrong manifest fields | Size limits (not set yet) |
| B2 | Playing the stand-in caused requests for its three files and its one theme file only; nothing to anywhere else | Real engines' loaders (B21) |
| B3 | Storage is out of reach inside the frame, and the stand-in works without it | — |
| B4 | Fast and calm both start; a bundle that never says ready, or claims another bundle's name, is stopped with the host's own message and a way out | — |
| B5 | Six items whose "right" answer was picked at random: nothing was shown as right or wrong before the result, and what was shown matched what the server recorded. A bad bundle that shows its own verdict fails this check | This is evidence of behaviour, not proof that a bundle holds no answer logic |
| B6 | One answer per commit; a pending answer blocks more and stops the clock through a five-second wait; a wrong sum and a forbidden make-up are sent and graded wrong by the server; any correct make-up is accepted; only the first try bears score; a time-out is not an attempt; help is recorded by the server | — |
| B7 | Calm mode showed no timer and nothing moving by itself, and finished the stage on the same items in the same order as fast mode | — |
| B8 | Pause and resume; a result that arrives while paused is shown and starts no clock; leaving removes the frame; a reload gives back saved decoration and continues from what the server holds | — |
| B9 | The whole stage with the keyboard alone, with focus moving into the frame by Tab and out to the host on Escape | Pointer and touch were not driven |
| B10 | "Less motion" is obeyed at the start and when switched during play | **Sound was not exercised: the stand-in has none** |
| B11 | No script errors; the host sent only legal, well-formed messages | — |
| B14 | A bundle that tried 23 ways out reached nothing. The bundle server was sent no sign-in cookie (in the frame, per file, or opened directly), refused every address but approved files, set no cookie, and kept none of the text after a "?". Another site could not frame a bundle. Navigating to another bundle or elsewhere was blocked before any request | Hosted addresses and cookie scope; other browsers |
| B15 | Fourteen kinds of broken or mistimed message were dropped and an honest answer still counted; window messages were never heard; a flood ended the mount; a page that replaced the bundle ended the mount; another child signing in while a reply was held saw nothing and had nothing changed, whether or not the page was told | — |
| B16 | Reply lost after the answer was stored; no connection; reload while waiting; leaving while waiting; device unable to keep the answer; refused for good; lesson files missing for now; signed out while waiting; two pages keeping answers at once. Each time the right child ended with exactly one attempt, or with none and was told so | **Against a simulated server only.** What the real server and database do must be checked again at integration |

B12, B13 and B21 need AG's first real game and map. B17 to B20 and B22 need the real server and
the lesson format.

### Protections switched off

Each of these was removed in turn, and the check that depends on it then failed: the bundle
server's separate host name; the bundle page's policy; the sandbox; the list of pages allowed to
frame a bundle; the host page's limit on where its frame may load (two checks); ending the mount
on a second load; listening only to the private channel; checking message shape; checking what is
legal now; the message-rate limit; the saved-state limit; checking who is signed in when a reply
arrives; keeping the answer before acknowledging it (two checks); sending what waits before
asking where the session stands; retrying with the same attempt id; and, in place of the stand-in,
a bundle that shows its own verdict. Several fail by timing out rather than on a named assertion;
the log line says which.

## What building it taught

1. **A flaw in the contract, now corrected.** The `item` message carried a field called `type`
   for the kind of item, which collided with every message's own `type`. It is now `itemType`
   (contract sections 7 and 9). The host checks its own messages before sending, and that is
   what caught it.
2. **Chrome quietly sends a request again when its connection is cut.** A simulated "reply lost"
   made by cutting the connection never reached the page: the browser repeated the request by
   itself, so the server received the same answer twice without the host doing anything. This is
   one more reason the server must store a repeated attempt once. The lost-reply check now uses a
   server error sent after the answer is stored.
3. **The exact-page limit on frames works, but needs a page of its own.** The test host's page is
   served with a policy naming the one bundle page it may show. The application's page today
   carries one fixed policy for the whole site, so the real play page will need to be served with
   its own header. That is a design point for integration, not solved here.
4. **A frame from another origin cannot take keyboard focus by itself.** The child tabs into the
   game, or the host hands focus over (it does after "Continue"). Whether the host should hand
   focus over when a game first starts is an open choice.
5. **The honest limit Codex described is real and is asserted.** A bundle that navigates to its
   own page with text added does reach the bundle server once before the host removes the frame.
   The server refuses it and keeps none of the text.

## Limits

- One browser (Chrome 158) on one computer. No Safari, Firefox, Edge, tablet or phone.
- No engine, art, model or sound has been loaded behind these headers.
- The map messages have published shapes and legality rules with unit tests, but the test host
  does not play a map conversation; there is no stand-in map.
- Preview, rewards, clocks, release, backup and worksheet access are not in the harness.
- Window resizing, the 18-pixel text rule and the flashing rule were not checked by machine.
- The harness's queue keeps each answer under its own key. It is new code in the harness; the
  application's existing queue is unchanged and is the subject of
  [ANSWER_QUEUE_REPAIR.md](ANSWER_QUEUE_REPAIR.md).
- The simulated lesson server is a fixture. A pass against it is not a statement about the
  application's server.
- No human check: nobody has played it as a child would. That is step 6 and is never filled in
  by an agent.

## Repairs after Codex's audit, 2026-12-03

Made on the parent's word of 2026-12-03 ("Start the harness repair"). Still nothing under `site/`
or `api/` changed. Each new check was written first and run against the unrepaired code, where it
failed; those runs are kept as `before-unit.log` and `before-browser.log` in
[audits/game-harness-repair-2026-12-03](audits/game-harness-repair-2026-12-03/).

| Finding | What was wrong | What changed | New checks |
| --- | --- | --- | --- |
| GH-I1 | A reply held by the server could be shown after another child signed in. Only answer results were protected | Every reply that puts something in front of a child (the start, an item, help, a result) now passes one check of who is signed in before anything is sent to the frame (`sameChild` in `harness/host/host.js`). If the server cannot be asked, the mount ends with the lost-connection message instead of guessing | Three browser checks, one each for a held start-up, item and help reply. Each runs five cases: sign-in unchanged (the reply is delivered), another child signs in (page told, page not told), the child signs out (told, not told) |
| GH-I2 | The bundle checker looked at a page's references before it had finished reading the manifest's lists, so the order of the lists changed the answer, and a declared engine file was always refused | The checker builds the whole index of files and engines first, then checks bytes, then references (`indexEntries` in `tools/check-bundle.mjs`) | Unit tests: all six orders of a three-file bundle pass; a page that loads a declared engine passes in either order; an undeclared engine, an engine listed twice, changed engine bytes, an unsafe engine path and a missing file are still refused |
| GH-I3 | The stand-in game could be left with no way on after a pause or a change of mode between items | One rule for "between items": fast mode asks for the next item by itself, calm mode shows Next, and the rule is applied again whenever the mode changes. Next is disabled and does nothing while paused | Three browser checks: pause between items in calm mode, through to the end of the stage; a result that arrives while paused, then a change to calm; calm to fast between items, and a time-out followed by calm |
| GH-I4 | The data inside an item was not checked against the shape published for its type | The check is part of `checkMessage` in `harness/protocol.mjs`, so it applies to the message the host is about to send. Missing, extra and wrong-kind fields are refused for all three item types | One unit test with accepted and refused cases for each type; one browser check that an item carrying an answer, a wrong kind of value or nothing is never put in the frame |
| GH-I4, error behaviour | A host message that failed its own check was dropped silently and the game waited for ever | The host ends the mount with reason `host-error`, says "The game stopped because of a problem on our side. Nothing you finished is lost.", and offers "try again" and the worksheet. This is written at the top of the host's table in `harness/protocol.mjs`. **It is not yet in the contract; a sentence for section 6 is proposed below** | The same browser check |
| GH-Q1 | AIslop 61 | See below | — |
| Codex's note on test-only switches | `w=` could be typed into the demonstration | The host server refuses any address with `w=` unless it was started by the automated checks | One check |

### Results

Chrome 158.0.8127.108 on this computer, 2026-12-03. Invented data only.

| Run | Result |
| --- | --- |
| `npm run test:harness`, twice | 65 of 65 both times: 43 checks, then 22 runs with one protection switched off |
| `npm test` | 232 of 232 (229 before; three new) |
| `npm run check:scope`, `npm run check:publish`, `npm run test:clean` | Pass |
| AIslop 0.16.1, Codex's exact command and scope | **99 of 100**: 8 files, no errors, no warnings. The one notice is that the dependency audit was skipped because the project has no lockfile (it has no dependencies) |
| AIslop 0.16.1, byte-identical copy of the stand-in's `game.js` | 100 of 100 |

The scanner was run from the copy already on this computer (the one Codex's audit recorded), with
telemetry and history off; nothing was downloaded. No rule was switched off and no file was left
out. What changed the score: three long functions were split into smaller ones (the test host's
mount, the simulated server, the bundle checker); banner comments became plain comments; the
by-hand runner moved out of `harness/servers.mjs` into its own command file, `harness/demo.mjs`;
an empty error handler in the "anywhere else" page, an unused name and a needless request field
were removed. The eighth file in the count is `harness/demo.mjs`. As Codex noted, the scanner does
not count the browser check file, its helper, or any HTML, CSS or data file, so 99 says nothing
about those.

Four new removal runs: the check of who is signed in, removed, fails each of the three held-reply
checks on its own assertion; the host's check of its own messages, removed, fails the item-data
check on its own assertion. A wait in the new held-reply check first counted other pages'
requests and made two removal runs fail by timing out for the wrong reason; it now counts its own
session's requests only.

### Limits of the repair

- Between the check of who is signed in and the message being posted there is no further check.
  The two happen one after the other in the same step of the page, so nothing else in the page
  can run between them, but the check is an extra request, not a guarantee from the server. The
  real application should also make a reply useless to another child at integration.
- The simulated server holds a reply only after it has checked who asked. That is the case Codex
  reproduced. Nothing here is evidence about the real server.
- The "time-out, then calm" case depends on calm arriving within about half a second; if it
  arrives late the check still passes, having shown only that the item is given again.
- `choose-one` items are checked for shape in unit tests only. The stand-in does not draw them.
- Everything in the earlier "Limits" list still holds.

### Sentence for contract section 6 (agreed by the parent directly on 2026-12-07 and added)

"If the host cannot build a message that fits this contract, it sends nothing, ends the mount, and
shows its own message with the ways out. A bundle is never sent a message that does not fit."

## Repair of GH-R1, 2026-12-07

Codex's re-audit found that the host page's first question, "who is signed in?", could be
answered late, after a newer sign-in had already started its own game. The late answer then ended
that game and put the earlier child's name on the page. No item of the earlier child was shown.

| Change | Where |
| --- | --- |
| Each start-up is numbered. One that is still waiting when a newer one begins changes nothing when its answer, or its failure, arrives | `harness/host/host.js`, `start()` |
| The host's requests to the lesson server bypass the browser's cache. Without this, Chrome queued the newer question behind the held one, so the newer child's game waited for the old answer | `harness/host/host.js`, `sim()` |
| The simulated server can hold one already-decided "who is signed in" answer while answering later ones | `harness/servers.mjs`, `holdFirstMe()` |
| New check, four cases: sign-in unchanged (control), another child signs in, the child signs out, and an ordinary switch with nothing held (control). One new removal run (`no-start-check`) | `tests/browser/harness.e2e.mjs` |

Results on Chrome 158.0.8127.108, invented data, simulated server. Evidence is in
`docs/audits/game-harness-repair-2026-12-07/`.

| Run | Result |
| --- | --- |
| `npm run test:harness` | 67 of 67: 44 checks, then 23 removal runs that each fail as they must |
| New check with its protection switched off | Fails at "another child signs in: the old answer changed nothing" |
| `npm test` | 232 of 232 |
| `check:scope`, `check:publish` | Pass |
| AIslop 0.16.1, same scope as before, nothing switched off or left out | 99 of 100 (one informational note: no lockfile) |

Limits: the stand-in `game.js` did not change, so its separate scan was not repeated. The clean
copy run was not repeated; no application file changed. Codex's own probe
(`docs/audits/game-harness-reaudit-2026-12-06/browser-probes.mjs`) asserts that the defect is
present, so it is expected to fail against this repair; it was not run or edited here. The second
change above is a fact about Chrome that the real application's requests should be checked for
when a game is connected.
