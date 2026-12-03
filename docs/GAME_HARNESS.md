# The game-contract test harness: what was built and what it showed

Built 2026-12-03 by the builder (Claude), on the parent's go-ahead of the same day, as step 2 of
section 17 of [the game and map integration contract](GAME_INTEGRATION_CONTRACT.md) (draft 3,
accepted at plan level by Codex in
[GAME_INTEGRATION_CONTRACT_PLAN_ACCEPTANCE.md](GAME_INTEGRATION_CONTRACT_PLAN_ACCEPTANCE.md)).

**This is a test setup, not part of the application.** Nothing under `site/` or `api/` changed. It
uses invented bundles, invented questions and an invented sign-in. It does not open the
application's database, sign-in, lessons or content, and it releases and publishes nothing. It is
waiting for Codex's audit; nothing below is accepted until then.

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

To see the stand-in game yourself: `node harness/servers.mjs`, then open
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
