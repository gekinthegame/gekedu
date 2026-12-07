# Game and map integration contract

**Draft 3, 2026-12-03, by the builder (Claude). Agreed by the parent on 2026-12-03 (direct), after
Codex accepted it at plan level
([GAME_INTEGRATION_CONTRACT_PLAN_ACCEPTANCE.md](GAME_INTEGRATION_CONTRACT_PLAN_ACCEPTANCE.md)).**
The test harness of section 17 step 2 has been built and is waiting for Codex's audit; what it
showed and did not show is in [GAME_HARNESS.md](GAME_HARNESS.md). Nothing in the application is
built to this contract yet. One correction since the agreement, found by building the harness:
the `item` message's field for the kind of item is `itemType`, not `type` (sections 7 and 9). One
addition, agreed by the parent directly on 2026-12-07: section 6 now says what the host does when
it cannot build a message that fits.

Draft 1 (commit `5472122`) was reviewed by Codex
([GAME_INTEGRATION_CONTRACT_REVIEW.md](GAME_INTEGRATION_CONTRACT_REVIEW.md), findings GIC-1 to
GIC-7) and by Antigravity (message AG0030). Draft 2 (commit `9bf5d21`) was reviewed again by Codex
([GAME_INTEGRATION_CONTRACT_REVIEW_2.md](GAME_INTEGRATION_CONTRACT_REVIEW_2.md), findings R2-1 to
R2-3) and by AG (AG0031). This draft answers them. Section 16 lists what changed and where each
finding is answered. The protocol number stays `1`, because nothing was built
against draft 1.

Who does what (parent, 2026-12-02, direct): Antigravity (AG) creates every game and the map, using
the engines that Concierge provides. Claude puts the code together with the application. Codex
audits.

This document covers one thing: **the seam between what AG makes and the application.** It is not
the lesson format (new plan, step 4), the scope and sequence (step 3), or the reward rules
(decisions D1 to D6 in [PLAN_DECISIONS.md](PLAN_DECISIONS.md)). Where it touches those, it says so
and leaves them open.

Words used with one meaning throughout: **must** is a rule a check will test; **proposed** is
something the parent or step 4 still has to decide.

## 1. The idea in one paragraph

A game or a map is a **bundle**: a folder of files that draws things and takes the child's input.
It holds no questions and no answer key, grades nothing, stores nothing, is told nothing that
identifies the child, and can reach nothing except its own files. The application (the **host**)
shows the bundle inside a locked frame and talks to it over one private channel with a small set
of messages. The host and the server do everything that has to be trusted: sign-in, which lesson
is approved, issuing each question, grading every answer on the server, keeping every attempt,
and granting every reward.

Why: the rules already accepted for this project are that the server is the authority, the server
grades every answer, and every attempt is kept ([CONTRACTS.md](CONTRACTS.md) sections 5, 6 and
11). This contract is **stricter than the lesson packs already built**: section 2 of CONTRACTS.md
describes the earlier format, in which practice answers travel to the browser. That is the legacy
format. It is not changed here, its packs and past sessions stay as they are, and it is not what
this contract proposes for games.

What the locked frame does and does not do: it keeps a bundle away from the application's page,
cookies and storage. It is **not** what protects the server. The server checks who is asking and
what they are allowed to do on every request, exactly as it does today, whatever a bundle does.

## 2. Three separate things

| Thing | Made by | Holds | Where it may go |
| --- | --- | --- | --- |
| **Game bundle** (one per reusable game style, 25 planned) | AG | Drawing, sound, input, animation. **No questions, no answer key, no grading** | Public once released (section 11) |
| **Map bundle** (one per world) | AG | The 3D world, roaming, the race view. **No lesson content, no progress** | Public once released |
| **Lesson release** (one per lesson version) | Content author; format is step 4 | Standards, the questions or the rules that generate them, grading rules, the game sheet, both worksheet formats, the parent's key | Server only. The child's browser receives one question at a time, without its answer |

AG's existing `content/game-lessons/.../game-lesson-draft.json` is a lesson draft: it holds target
values, so it stays on the server side and is never a file inside a bundle. AG's existing playable
previews generate and grade questions inside the page (AG0030). They are prototypes for looking at,
outside this contract; adapting them is work still to be done and checked.

## 3. What a bundle is

A folder with:

- `manifest.json` (section 10);
- one entry page, `index.html`, that loads its own script and style files;
- its own art and sound files;
- the pinned engine files it needs, if any, at the paths its manifest names (section 4).

Rules for every file AG writes in a bundle:

1. **No requests except for its own files.** AG's code calls no `fetch`, `XMLHttpRequest`,
   `WebSocket`, `EventSource` or `sendBeacon`. The engines' own loaders may request files, but
   only files listed in the manifest, the pinned engine files, and the pinned theme kit (section
   4). No address outside those, no CDN, no web fonts, no analytics. This is enforced by the
   headers in section 5, not by reading the code.
2. **No storage.** No cookies, `localStorage`, `sessionStorage`, IndexedDB, Cache API or service
   worker, and no engine feature that uses them (AG0030: Babylon's offline support is switched
   off). What must be remembered is handed to the host (`save-state`, section 6).
3. **No reaching outside the frame** except the one channel the host opens (section 6). No
   pop-ups, no navigation, no forms, no nested frames, no workers, no downloads, no clipboard, no
   camera, microphone, location or other device permission.
4. **No inline script or style.** No `eval` or `new Function` in AG's own code. If an engine needs
   something the policy in section 5 forbids, that is a finding: the policy changes only by a
   reviewed revision of this contract with new tests. It is never loosened on the spot.
5. **No questions, no answer key, no grading.** Everything the child is asked comes from the host
   as an item (section 7). A bundle never decides, predicts or displays right or wrong ahead of
   the host's `result`. (A bundle can of course draw 234 blocks when it is told to show "234".
   What it must not do is hold or compute the lesson's answer and act on it.)
6. **No identifying data.** A bundle is never given a name, an account or family id, a grade, a
   credential or a record, and must not ask for one. What it does receive (which places are
   open, which pieces of track exist) is the least that drawing needs. That is still information
   about one child's progress, so it is kept to opaque ids and never includes more than this
   contract lists.
7. **Origin.** Nothing from Dream-scape and nothing derived from it (parent's decision D8). This
   includes Concierge's ready-made character controller and Homestead kit unless their origin is
   shown otherwise. No other game's characters, names, art, music or levels. Every file's origin
   and licence is in the manifest. A filled-in manifest is required evidence; it does not by
   itself prove a file is original.
8. **Immutable versions.** A bundle version is a whole number. Any change to any file, including
   an engine file, is a new version. A released version's bytes never change.

## 4. Engines and shared theme kits

- Engines are the copies Concierge provides: Babylon.js (Apache-2.0) for 3D, with its loader
  add-on where a map needs it, and Phaser (MIT) for 2D. A bundle may also use no engine at all.
  The manifest lists `engines`, zero or more, each with name, exact version, file name, SHA-256,
  licence and where the copy came from.
- **Where engine files sit.** Inside the bundle's own folder, at whatever relative path the
  manifest names for each one, in development and when served. Concierge puts engine files at the
  top of a project folder and offers no subfolder (AG0031, tested by AG), so in practice that is
  the top of the bundle: `index.html` loads `babylon.js` or `phaser.min.js` beside it. The same
  page works unchanged in both places, so no file is ever rewritten on the way from AG to the
  application. Files Concierge adds that a bundle does not use (its movie helpers) are left out. The server keeps one stored copy of each engine file by its hash and
  serves it at that path for every bundle that pins it.
- **Shared theme kits.** A game is not copied once per world. The lesson release pins one theme
  kit version (CONTRACTS.md section 3); the host, not the bundle, chooses it from that pin and
  tells the bundle where it is (`theme` in `init`). A path named by a bundle is never authority.
  A theme kit served this way is public, so only released kits with no lesson content qualify.
- Engine and theme versions are pinned like every other dependency (section 11).

## 5. The frame boundary

Draft 1 named a sandboxed frame and a per-bundle policy. Codex's probe
([evidence](audits/game-integration-contract-review-2026-12-02/frame-boundary-probe.json)) showed
that is not enough: a frame restricted that way could still navigate itself to another address,
and the page that replaced it could still send messages that looked like they came from the same
frame. A restriction on the **host** page stopped that case. The boundary is therefore specified
on both sides. All of it is requirement; none of it is proven until checks B2, B3 and B14 run
against the real engines.

**A separate place for bundles.** Bundles, engines and theme kits are served from their own
origin, which is neither the application's page nor the API, **and under a different host name, so
that the browser does not send it the application's sign-in cookies.** A different port alone is
not enough: Codex's second probe
([evidence](audits/game-integration-contract-review-2-2026-12-03/browser-boundary-probe.json))
showed a sign-in cookie made the way this application makes them being sent to another port on the
same host name, and not being sent to a different host name. Locally the application is at
`localhost`, so the bundle server is at `127.0.0.1` on its own port. The application's cookies are
not weakened or changed to achieve this. (A hosted address, and the cookie scope there, is a later
online decision and is not chosen here.) That origin:

- serves only released, hash-verified files, read-only, for `GET` and `HEAD`; anything else, any
  path not in a released manifest, and any path with unusual encoding gets a plain refusal;
- never redirects, never sets a cookie, is never sent a sign-in cookie (checked in B14 on the
  first frame request, on every file request and when its address is opened directly; merely
  ignoring a cookie that arrived would not count), and has no route into the API or the database;
- accepts, on a bundle's entry page, at most one extra piece of address: the theme kit, as
  `?t=<theme id>.<version>`, and only when that names a released, public theme kit version. Any
  other addition to any address is refused. It is the server's own list of released kits that
  decides what the page's policy allows, never text copied from the address. Addresses are not
  written to any log beyond the path;
- says, on every bundle page, which pages may frame it: the application's page origin and nothing
  else (the test host's, in the harness). Another website can therefore not show a bundle inside
  itself, and could learn nothing from one if it did;
- sends, on every file: no-sniff, no-referrer, a permissions policy that denies every device
  feature, and permission for any page to read the file without credentials (needed because a
  sandboxed frame has no origin of its own and the engines read textures and models as data).
  That last permission is acceptable only because everything on this origin is deliberately
  public. It never applies to the API, lesson content, worksheets, keys or drafts, which are never
  served from here.

**The bundle's page** is served with a policy that starts from "nothing allowed" and then allows
scripts, styles, images, fonts, media and loader requests from exactly two places: this bundle
version's own folder (its engine files are inside it), and the one pinned theme kit version named
in the address the host built. Workers, nested frames, objects, forms and base
addresses are denied. The page is also marked sandboxed by its own header, so opening its address
directly gives the same locked page. `blob:` or `data:` addresses are added only to the one
directive where a tested engine loader is shown to need them, and each such allowance is listed in
the manifest and reviewed.

**The host's page:**

- creates the frame with `sandbox="allow-scripts"` and nothing else, and a title a screen reader
  can announce;
- carries its own policy that lets frames load **only from bundle entry pages on the bundle
  origin**, narrowed to the one entry page being shown wherever the host page can be served with
  a policy of its own for that mount (to be settled in the harness);
- treats **any second load of the frame** as a failure: the channel is closed, the frame is
  removed, and the child sees the host's own "the game stopped" message with a way to start again;
- keeps its own controls outside the frame at all times: pause, leave, sound, calm mode. A bundle
  cannot hide or disable them.

**What this boundary does and does not promise.** A bundle can only cause requests to the bundle
server, a static, read-only service that this project runs, that holds only public released files,
and that has no sign-in, no private data and no authority. It cannot reach any other address, the
API, or the application's page, and a page that replaces it cannot use its channel. It is **not**
promised that "nothing leaves the frame": Codex's probe showed a bundle navigating to another
bundle's page, or back to its own page with extra text in the address, and that request reaching
the bundle server before the host removed the frame. Removing the frame cannot take back a request
already sent. That is why the bundle server keeps no record of such text, why a bundle is given
nothing that identifies a child, and why it only ever talks to a server the project itself runs.

**The API** is unchanged in principle and restated so it is tested: it accepts state-changing
requests only from the application's page origin with that child's sign-in; it never accepts the
bundle origin or an absent origin as permission for anything.

**Size.** For this first version a game or map is supported from 1024 × 600 upward and must re-lay
itself out when the size changes. Smaller screens are not supported for games in this version.
That says nothing about worksheets on a device, which keep their own requirement.

## 6. The channel and the messages common to games and maps

**Connecting.** Each time the host shows a bundle is one **mount**.

1. The host creates the frame and waits for it to load.
2. The host creates a private two-ended channel and hands one end to the frame in a single
   `connect` message. That message carries nothing else: no token, no id, no data.
3. The bundle accepts `connect` only from its parent window, once, and from then on talks only
   over the channel. It sends `ready`. (Which pages may be that parent is fixed by the bundle
   page's own header, section 5.)
4. The host answers `init`.

From that point the host does not listen to anything the frame says outside the channel. A page
that replaces the bundle does not have the channel, and the host closes it on any reload (section
5). So "it came from that frame" is never used as identity.

**A mount ends, and its channel is closed for good**, when the child leaves, the frame reloads or
fails, the child or family signed in changes, someone signs out, or the view switches between
preview and real. Replies still on their way for an ended mount are discarded. They are never
shown in, or saved through, the next mount, whoever it belongs to.

**Every message** is a plain object `{ gek: 1, type: "...", ... }`. Unknown types are ignored. A
known type is accepted only if all of this holds; otherwise it is dropped and counted:

- it is legal in the current state (tables below);
- it has exactly the fields listed, of the listed kinds: whole finite numbers within the stated
  range, strings within the stated length, ids that the host itself issued for the current item
  or place;
- it is no larger than 16 KB when written out, no deeper than six levels;
- the bundle has sent no more than 30 messages in the last second.

A message that cannot be read as plain data at all (not JSON-like, or referring to itself) is
dropped the same way and must not break the host. Twenty dropped messages in one mount end the
mount with the host's error message. Messages still queued on a channel when it is closed are
discarded. Text from a
bundle (`error`, `announce`) is shown as plain text only, never as markup.

**The host's own messages are held to the same rules.** If the host cannot build a message that
fits this contract, it sends nothing, ends the mount, and shows its own message with the ways
out. A bundle is never sent a message that does not fit. (Added 2026-12-07 with the parent's
direct agreement.)

| From | Type | Carries | Legal when | Meaning |
| --- | --- | --- | --- | --- |
| host | `connect` | the channel | once, after load | Use this channel |
| bundle | `ready` | `contract: 1`, `id`, `version` | once, after `connect` | Loaded. If it has not arrived in 15 seconds the host shows its own message: try again, leave, or do the worksheet |
| host | `init` | `mode`: `"fast"` or `"calm"`; `reducedMotion`; `sound`; `preview`; `theme`: `{ id, version, base, files }` or `null`; `state` (what this bundle last saved, or `null`); plus the game or map fields below | once, after `ready` | Start, or start again where it left off |
| host | `pause` / `resume` | — | running, **including while an answer is pending** / paused | Freeze everything, including timers and sound; continue. A `result` that arrives while paused is recorded and shown, but starts no timer, motion or sound until `resume` |
| host | `settings` | `mode`, `reducedMotion`, `sound` | running or paused | A setting changed. `sound` and `reducedMotion` apply at once; `mode` from the next item at the latest |
| host | `stop` | — | any time | Stop drawing and sound now; the frame is about to be removed |
| bundle | `pause-request` | — | running | The child pressed Escape or the bundle's pause control. The host decides, answers `pause`, and moves keyboard focus to its own controls |
| bundle | `save-state` | `state` | running or paused | Remember this decoration for me (rules below) |
| bundle | `announce` | `text`, at most 200 characters | running or paused, at most one a second | Words for the host to read out to a screen reader ("Wave 2 of 5") |
| bundle | `error` | `message`, at most 200 characters | any time | Something failed. The host shows its own message and offers to try again or leave |

**Saved state is decoration only.** `state` is JSON of at most 4,096 bytes measured as UTF-8 text
of its written-out form, with a version number of the bundle's own choosing. It may hold things
like energy shown, a decorative streak, a camera position. The host stores it against the child,
the session, the bundle and its version, and gives it back only to that same combination. It is
never trusted: no item, answer, permission, completion, reward or time is ever restored from it,
and an old or altered state cannot undo saved work. It contains no question or answer text.

**What is and is not kept across a reload.** Every answer the child committed is kept (section 8).
An answer the child was still putting together is **not** kept in this version: the same item is
shown again from its start. Section 12 no longer says "nothing is lost".

**Preview** is a different context chosen by the host and the server, not by the flag. In a
preview the items are samples from the game sheet, state is separate and temporary, and nothing is
written to any child's attempts, worksheet work, mastery, race balance or rewards. `preview: true`
only tells the bundle it may show a "preview" label. No message can switch a mount into or out of
preview, or name another session. The parent's key never enters a bundle.

Calm mode (`mode: "calm"`) means turn-based: no timers, no countdown, nothing that moves unless
the child moves it, no penalty for taking time. A fast game must offer it, with the same items
and the same completion. `reducedMotion: true` means no camera shake or sway, no flashing, and
short or no transitions, in either mode.

## 7. Game messages

One mount of a game is **one session as CONTRACTS.md section 5 defines it: one sitting of one
stage of one pinned lesson version.** This version of the interface is for the teaching and
practice stages only (in today's names: learn, guided, practice). Mastery checks and reviews,
which must not show right or wrong per item, are **not** played through it; how they are presented
is decision P1 and is not settled here. A game that wants a tutorial, main waves and a boss is one
stage with decoration (`role`, below) or several stages played as several sessions; which, and
what each stage requires, is the lesson format's to say (step 4).

The server issues the items. `need-item` means "give me the current item", not "advance": until
the current item is finished the server gives the same one again, so asking twice skips nothing
and starts nothing new.

| From | Type | Carries | Legal when | Meaning |
| --- | --- | --- | --- | --- |
| host | `init` (extra fields) | `itemTypes` the stage will use; `total` items, or `null`; `done` items already finished | — | — |
| bundle | `need-item` | — | no item showing | I am ready to show the current item |
| host | `item` | `itemId`; `itemType` (one of section 9's; not called `type`, which is every message's own name); `prompt` (text, at most 300 characters); `narration` (optional text); `data` (by type, section 9); `tryNumber` (the server's count); `role`, `index`, `of` (decoration, below) | after `need-item` | Show this. It contains no answer |
| bundle | `answer` | `itemId`; `value` (by type) | an item is showing and no answer is pending | The child committed to this answer |
| host | `rejected` | `itemId`; `reason`: `"not-kept"` or `"not-valid"` | an answer is pending | This was **not** recorded as an attempt (the device could not keep it safely, or it was not a possible answer for this item). Show the item again; the host tells the child why |
| host | `waiting` | `itemId` | an answer is pending | The answer is safely held but the server has not confirmed it. Show "saving…" |
| host | `result` | `itemId`; `correct`; `done` (is this item finished); `feedback` (optional text); `reveal` (optional, only when the lesson's rules allow it after the last try) | an answer is pending | The server's recorded decision. Only now may the game show right or wrong |
| bundle | `skipped` | `itemId`; `reason`: `"timeout"` | an item is showing, fast mode | Time ran out with no answer. Not an attempt. The host decides what comes next |
| bundle | `hint-request` | `itemId` | an item is showing | The child asked for help |
| host | `hint` | `itemId`; `text` | after `hint-request` | The server recorded that help was given; show it. Whether the next answer counts as assisted is the server's record, not the bundle's |
| host | `finished` | `summary`: what the host wants shown | no answer pending | The server has completed the stage. Show the ending; then wait for `stop` |

Rules that matter most:

1. **The game never decides right or wrong.** Between `answer` and `result` it shows a neutral
   "locked in" state.
2. **While an answer is pending, nothing that matters moves.** No new answer is accepted, no
   deadline runs, and nothing in the game that could help or hurt the child happens. In fast mode
   background animation may continue so the screen does not look frozen (AG0030); in calm mode
   and with reduced motion their own rules still apply. The game must read well with a wait of one
   second, and must survive a long one.
3. **One answer at a time**, and every committed answer is sent, wrong ones and retries included.
4. **Things that are not answers are not sent as answers**: moving, aiming, missing everything,
   running out of time. But choosing a wrong labelled target **is** an answer and is sent.
5. **`finished` comes only from the host**, after the server has completed the stage in one write.
   A game cannot finish a stage by asking for more items, by its own count, or by any message.
6. **Lives, shields, streaks and stars inside the game are decoration.** They may react to
   `result`. They are not the record, and running out of them cannot end the stage early or take
   away finished work.
7. **Fast and calm use the same items in the same order.**
8. **Decoration fields.** `role` is one of the names the bundle's manifest lists (for example
   `tutorial`, `main`, `bonus`, `boss`); `index` and `of` are small whole numbers. They let a game
   stage a boss fight. They carry no authority: they do not change the session, the stage, what
   counts, or any reward.
9. **Sound in a game is optional in this version.** A lesson item whose sound is the thing being
   assessed (CONTRACTS.md section 4, "essential") is not delivered through a game yet. That rule
   is not relaxed; such items wait for their own design.

## 8. Answers that survive: who holds what, and when

Draft 1 did not separate "the host received it" from "the server recorded it". This is the
proposed rule. It builds on what the application already does for lessons (an attempt id chosen in
the browser, a per-child queue, a server that stores a repeated attempt once), **after that queue
is repaired** as described at the end of this section.

1. On `answer`, the host checks only that the value has the right **shape**: the listed fields,
   numbers in range, ids the host issued. If not: `rejected: not-valid`, no attempt. The host
   never judges whether an answer is good. Blocks that add up to the wrong number, or a make-up
   the lesson forbids, are answers: they are sent, kept, and graded wrong by the server.
2. The host gives the answer an **attempt id** and writes it, with the child, session, item and
   value, to the application's own per-child queue on the device. If that write fails (storage
   full, blocked, damaged): `rejected: not-kept`, the game pauses, the host says so in its own
   words. A failure to keep an answer is never shown as kept.
3. The host sends it to the server. The server grades it, counts the try, decides whether it
   bears score and whether it was assisted, and stores it. Its reply is the `result`.
4. If the reply is slow or lost, the host sends `waiting` and tries again **with the same attempt
   id and the same value**. The server stores an attempt once and gives the same recorded outcome
   every time it is asked. A lost reply is never a new try.
5. The same attempt id with a **different** value is refused by the server and the first value
   stands. (Today's server compares the session and the item for a repeated id, not the value;
   adding the value is part of this work.)
6. If the frame reloads or the child leaves and returns: before any item is given, the host sends
   whatever is still queued for this child and session, then asks the server where the session
   stands, and builds `init` and the next `item` from the server's answer alone.
7. If the child leaves while an answer is pending, leaving is allowed. The answer stays queued
   and is sent; its result is recorded and shown to nobody.
8. If sign-in has expired, the host pauses and asks for sign-in. If someone else signs in, the
   queued answer stays under the child who gave it and is sent when that child is next signed in
   on this device. Its result never reaches another child's frame.
9. Each queued answer ends in exactly one of three recorded states: **waiting**, **stored by the
   server**, or **refused for good**. An empty queue is never read as "everything was stored".
   Errors the host retries (still waiting): no connection, a timeout, a server fault. A refusal
   for good (for example, the lesson's files are no longer available) ends the wait with the
   host's own explanation; the refusal and its reason are kept on the device under the child it
   belongs to, so it can still be explained after leaving or reloading, and it is never presented
   as a stored attempt. An answer already stored is still reported as stored when it is asked
   about again after its session has completed. Stopping or withdrawing a lesson blocks new
   sessions only; work already started on its pinned version is still accepted, as slice F2
   established.
10. Lesson time, roaming time and race time do not run while a game is waiting or paused.

**The queue repair this depends on (existing application; a separate, scoped piece of work).**
Codex's second review tested the application's present queue
([evidence](audits/game-integration-contract-review-2-2026-12-03/outbox-probe.json)) and found two
weaknesses. They exist today, for lessons, apart from any game. Both were shown by arranged
timing and a simulated server, not seen happening to real work.

- *An answer can be overwritten.* The queue is one list that is read, added to and written back.
  If two pages for the same child do that at the same moment, the second write can drop the
  first page's answer after both believed it kept. Proposed repair: each waiting answer is kept
  as its own separate entry, written in one step and removed in one step, so no writer ever
  rewrites another's. Every page that uses the queue (lessons, checks and games) uses the same
  code. Answers already waiting in the old list are carried over, and a damaged or busy list is
  never replaced by an empty one.
- *A refusal for good leaves no trace.* The answer is removed and the reason is reported once to
  whichever page was waiting. Proposed repair: rule 9 above.

Checks for that repair, in a real browser: two pages adding at once; adding while another page
is removing; a page closed mid-write; a change of child mid-send; old waiting answers carried
over; each with the protection removed to see it fail. The server-side half (comparing the value
of a repeated attempt id, rule 5, without ever changing the first record, and looking up a
repeated attempt before refusing a completed session) is checked against the real server and
database. The test host's simulated server is evidence about the queue and the sending only; it
is not evidence that the real server stores an attempt exactly once.

**Offline (decided by the parent, 2026-12-03, direct: games require a connection).** A game needs
a connection, because it waits for each result. When the connection drops the game pauses, keeps
the committed answer, and continues when the connection returns. This is a change from
CONTRACTS.md section 5, where work can be done offline and sent later; it applies to games and
maps only. The existing lesson and
check queues are not altered, and nothing here promises offline worksheets, whose saving rules are
step 4's.

## 9. Item types for the first slice

Only types the server can grade are allowed, and each type's grading rule is written, with tests,
before a lesson may use it. A bundle lists the types it can show; a lesson that needs a type its
bundle does not list is refused at release.

| `itemType` | `data` the game receives | `value` the game sends | How the server grades |
| --- | --- | --- | --- |
| `number-entry` | `maxDigits` (1 to 4); optional picture description | `{ "number": n }`, a whole number from 0 to 9,999. Blank is not an answer | Equal to the item's answer |
| `choose-one` | `options`: 2 to 6 of `{ id, label }` | `{ "option": id }`, one of the ids issued | The chosen id is the item's answer |
| `build-number` | `shown`: `"digits"`, `"words"` or `"expanded"` (the prompt text carries the number in that form); `pieces`: which of hundreds, tens, ones are available; `caps`: the most of each, 0 to 30 | `{ "hundreds": h, "tens": t, "ones": o }`, each a whole number from 0 to its cap | The pieces add up to the item's number. **Any correct make-up is accepted** unless the item's reviewed rule requires or forbids one, in which case the prompt says so in words |

Points settled in answer to the reviews:

- **No hidden number alongside the prompt.** When a number is shown in words or expanded form,
  `data` does not also carry it as digits (AG0030). The game animates from what the child builds,
  not from a target.
- **No constraint that gives the answer away.** A rule such as "not the usual way" is enforced by
  the server and stated in the prompt. It is not sent as the forbidden hundreds-tens-ones values,
  because that would be the answer.
- **Tries and retries** on the other types follow CONTRACTS.md section 6 unchanged: every try is
  kept, only try 1 bears score, the server counts. Asking for the item again or saving state
  cannot reset a first try.

**`pick-target` ("the answers are the targets") is not accepted yet.** The direction is agreed:
the game shows 2 to 12 labelled targets and a rule ("pop the odd numbers"), each pick is sent as
one answer, each target is graded once by the server as its own first try, and a target only
bursts when `result` arrives. But Codex's second review (R2-3) is right that this does not fit
how a stage is completed today, which expects exactly one first try for every item. Before any
lesson may use it, step 4 must define, with AG: how a round and its targets are identified and
how they count toward finishing the stage; what the score is out of, given that a target rightly
left alone produces no record and is not evidence of anything; what the server remembers about a
round (targets already picked and their outcomes, picks left, whether it is over) and how two
picks at once or a replay are handled; and what a resumed round sends, so that targets already
settled are shown as settled without revealing which of the rest are right. The first stand-in
game and the first harness do not use it.

**Other candidates, not yet accepted** (each needs its grading rule and tests in step 4 first):
`assemble-tokens` for writing a number in words or expanded form from a bank of tiles (AG0030;
needs rules for order, repeated tiles and equivalent answers such as addends in another order);
`plot-point` for a number line; `order-sequence` for putting things in order. Until
`assemble-tokens` or an equivalent exists, a game cannot claim to teach *writing* every form, only
reading and building them. That limit belongs in the first lesson's review, not hidden here.

## 10. The manifest

```json
{
  "contract": 1,
  "kind": "game",
  "id": "crane-forge-constructor",
  "version": 1,
  "title": "Crane and Forge Constructor",
  "entry": "index.html",
  "engines": [
    { "name": "phaser", "version": "…", "file": "phaser.min.js", "bytes": 0, "sha256": "…", "licence": "MIT", "source": "Concierge copy, 2026-12" }
  ],
  "modes": ["fast", "calm"],
  "itemTypes": ["build-number", "number-entry"],
  "roles": ["tutorial", "main", "boss"],
  "input": ["keyboard", "pointer"],
  "audio": "optional",
  "policy": [],
  "files": [
    { "path": "index.html", "bytes": 0, "sha256": "…", "type": "text/html", "origin": "made new by AG, 2026-12", "licence": "project-owned" }
  ]
}
```

- `files` lists every file in the folder **except `manifest.json` itself and the engine files**,
  each once, and nothing that is not there. Engine files are listed under `engines`.
  `manifest.json` is identified by the hash of its exact bytes, which is recorded in the release
  (section 11), not inside itself.
- Paths are relative, use `/`, and are made of lower-case letters, digits, `.`, `-` and `_`, at
  most 120 characters. Refused: a leading `/`, `..`, encoded characters, two paths that differ
  only by case, anything that is not a regular file (links included), and any file type not on
  the allowed list (page, script, style, JSON, PNG, WebP, SVG without script, common audio, font,
  GLB model).
- `policy` lists any extra allowance from section 5 the bundle needs, with the reason. Empty is
  the normal case; anything in it is reviewed.
- `kind` is `"game"` or `"map"`; a map has no `itemTypes` and lists `"views": ["roam", "race"]`.
- Size limits (per file, per bundle) are proposed after AG's first real bundle is measured.

## 11. Release: how a bundle reaches the application (design to agree before integration)

Not designed in detail yet. These are the rules any design must meet; they follow the lesson
library's (slice F2) and CONTRACTS.md sections 9 and 11. The test host in section 14 uses invented
manifests and has no release authority, so it does not wait for this.

- **Two layers.** A **bundle release** makes one bundle version available (states: draft,
  released, withdrawn). A **lesson release** pins everything a lesson needs: the game bundle and
  the map bundle by id, version and manifest hash; their engines; the theme kit; the grading
  rules; both worksheet formats; and the parent's key, which stays private. A released bundle is
  a public renderer. It gives no child access to any lesson. A child still needs the parent's
  approval of the exact lesson version, as today.
- **One operation binds the bytes.** A release names the hash it means, validates exactly those
  bytes, and stores exactly those bytes, in one step, with the protection against a file changing
  between check and store that F2's repair added. A failed release records no success.
- **Served from the store, never from a working folder.** Only stored, verified bytes are served.
- **Withdrawal** stops new sessions. Work already started on a pinned version may finish, as for
  lessons. A pin whose file is missing or altered fails loudly; it is never replaced by a newer
  version.
- **Backup and restore** include every bundle, engine and theme version that any session pins,
  withdrawn ones included, and verify their hashes.
- A lesson cannot be released without both worksheet formats (section 13).

## 12. Map messages

The map shows the world and lets the child roam and race. It decides nothing.

| From | Type | Carries | Meaning |
| --- | --- | --- | --- |
| host | `init` (extra fields) | `places`: up to 40 of `{ id, label, state }`, `state` one of `open`, `done`, `locked`, `not-approved`; `track`: which pieces exist; `vehicle`: which shape and upgrades to draw; `race`: `{ available }` | Draw the world as it is now |
| host | `places` / `track` / `vehicle` | the same fields | Something changed |
| bundle | `enter-place` | `placeId`, one the host issued | The child walked into a place and confirmed. The host decides what happens. Sending it twice starts nothing twice |
| bundle | `race-request` | — | The child asked to race. The host answers `race-start` or `race-refused` (with words to show) |
| host | `race-start` | `drivers`: how many computer drivers; `nickname`: always `null` in this version | Switch to the race view |
| host | `race-stop` | `reason` | Race time is over or was paused by the host. Return to roaming within one second |
| bundle | `race-lap` / `race-end` | lap number; elapsed milliseconds as the map measured them | For display only. **Not trusted** (decision D6) |

- A `locked` or `not-approved` place is drawn as such; entering it only sends `enter-place`, and
  the host explains.
- **No map or race message, and no saved state, can grant anything**: not access, progress,
  learning time, mastery, track, a vehicle, or race time. Repeating a message, reconnecting, or
  opening a second tab cannot grant anything twice. The map draws what the host says.
- Roaming and racing produce no learning record.
- Nicknames (D4), leaderboards, race minutes and what a finished lesson grants (D1 to D6) are not
  defined here. Nicknames are not delivered until D4's privacy rules exist.

## 13. What every bundle must do for the child, and what the game never gates

- **Keyboard alone is enough** for everything, with a visible focus or selection. Pointer and
  touch also work. No action needs dragging with precision.
- **Focus.** Keyboard focus can be moved into the frame and out of it again; Escape always asks to
  pause and returns focus to the host's controls. Important changes are sent as `announce` so
  they can be read out.
- **Colour is never the only signal**, text is at least 18 px at 1024 × 600, and nothing flashes
  more than three times a second.
- **Sound** starts only after the child has pressed something, stops on `pause` and `stop`, and
  obeys `sound: false` completely. Anything said aloud is also on screen.
- **Small feedback inside lessons**: a wrong answer is shown calmly, with no penalty that takes
  away finished work.
- **A failed game is recoverable.** If the engine or the frame fails, the host offers: try again,
  leave, or do the worksheet.
- **No text asking for personal information**, no links, no chat.

**The curriculum does not depend on the game** (CONTRACTS.md section 11). Every lesson has AG's
complete themed worksheet for print and for the device. A parent can browse and print it at any
time. The device worksheet and the checks can be reached without launching a game, roaming, or
unlocking anything. Nothing in this contract may put a game or a map in front of them.

## 14. How a bundle is checked (what the builder would build)

Two tools, both run on this computer with invented items and invented manifests. **Neither is
built. None of the checks below has run**, except that Codex's probe ran the one navigation case
behind B14.

1. **A validator** (`tools/check-bundle.mjs`): the manifest is complete and matches the files
   byte for byte; paths and types obey section 10; origins and licences are filled in. It also
   reports forbidden features found in the text, as a help to AG. That text search is not what
   enforces the rules; the headers and the tests below are.
2. **A test host** (a page, a small bundle server on its own port, and a script that drives
   Chrome): loads the bundle behind the same headers and frame the application will use, and
   plays the whole conversation, including hostile ones with deliberately bad bundles.

| # | Check |
| --- | --- |
| B1 | Validator passes; hashes match; bad paths, types, links and unlisted files are refused |
| B2 | With **every kind of request and navigation** watched, the frame asks only for its own listed files, its engines and its pinned theme kit |
| B3 | A bundle that **tries** each kind of storage gets nowhere, and a normal bundle neither writes nor fails for lack of it |
| B4 | `connect`, `ready`, `init` in fast and in calm mode all start; no `ready` in 15 seconds gives the host's message |
| B5 | Fed items it has never seen, with meaningless choices whose "right" one the test picks at random, the game never shows right or wrong before `result` and always shows what `result` says. This is evidence of behaviour, **not** proof that no answer logic exists; that also needs the code and what it is sent to be read |
| B6 | Every committed answer produces exactly one `answer`; a held `result` blocks further answers and stops every deadline; a `result` delayed by five seconds is handled |
| B7 | Calm mode: no timer or self-moving object; the same items complete the stage |
| B8 | `pause`, `resume`, `stop`, and a reload with saved `state` behave as section 6 says |
| B9 | Keyboard only, from first screen to ending, both modes; focus moves into and out of the frame |
| B10 | `reducedMotion` and `sound: false` are obeyed |
| B11 | No script errors; no message outside this contract's shapes |
| B12 | Map: places drawn in all four states; `enter-place` only on confirmation; the same world in both views; `race-stop` obeyed within one second |
| B13 | **Measured, not judged:** time to first picture, typical frame rate, file sizes, on this computer only. No claim follows about older computers (D7 is unmeasured) or about 60 frames a second |
| B14 | **Boundary.** A hostile bundle tries to navigate itself, follow a redirect, call the API, load from elsewhere, nest a frame, start a worker, use storage and ask for device permissions. It is tried before the first load finishes and after `ready`, towards another bundle, towards its own page with added text, and by opening its address directly. No request reaches anywhere but the bundle server; that server is sent no sign-in cookie, serves only approved files and refuses everything else; another site cannot frame it; the API accepts nothing from it |
| B15 | **Channel.** Messages from another window, from a page that replaced the bundle, from an ended mount, a second `connect`, oversized, malformed and flooding messages are all refused. Signing out or switching child while a reply is held never paints or changes anything for the next child |
| B16 | **Answers survive.** Reply dropped after the server stored the answer; connection lost before sending; reload or leaving while waiting; the device unable to keep the answer; replay. Each time: the right child keeps exactly one attempt with one outcome, and nothing unsaved is shown as saved |
| B17 | **Who decides.** An unknown item or target, a repeated target, a reused attempt id with a different value, a forged try number or "assisted" flag, asking for items early and announcing completion early all fail to get past the pinned lesson. Every correct make-up of a number passes |
| B18 | **Preview and saved state.** A preview writes nothing to any child's records (checked in the records, not on the screen). Forged, stale or over-size state grants nothing; resuming restores what the server confirmed |
| B19 | **Release.** A bad path or type, a missing or altered engine, theme or worksheet, and a file changed between check and store all refuse with no success recorded; sessions already started keep their pins |
| B20 | **Clocks and rewards.** Pausing, a hidden tab, stopping, switching mode, reconnecting and replaying keep lesson, roaming and race time apart and grant nothing twice. (Rewards used in the test are invented; they are not the product's reward rules) |
| B21 | **Real engines.** The pinned Babylon and Phaser copies, with representative art, models and sound, load and run behind the real headers; resize, a sound that fails and a frame that fails are all recoverable |
| B22 | **Curriculum independence.** A parent can preview and print the worksheet with no game progress; the device worksheet and checks are not behind the frame; no parent key appears in anything a child's browser receives |

For each protection, the test is also run with that one protection removed, and must then fail
for the right reason, alongside an unmodified run that passes.

B1 to B11 and B14 to B16 need only the test host; there, B16 is evidence about the queue and the
sending against a simulated server, and is run again against the real server at integration. B17 to B20 and B22 need the real server and the
lesson format, so they come with integration, not with the first stand-in game. B21 needs AG's
first real bundle.

A human check follows the automated ones: the parent plays it, and later a child does (step 6).
Those are never filled in by an agent.

## 15. Open questions

1. **Offline: closed.** The parent decided on 2026-12-03 that games require a connection
   (section 8, last paragraph). Worksheets and checks are not affected.
2. **Speed on older computers is unmeasured** (D7; the Lenovo test was skipped by the parent on
   2026-12-02). B13 measures this computer only.
3. **The wait for `result` in fast games** may feel slow once hosted. Sending answers ahead to the
   browser is not an option without a new decision. It is a playtest question.
4. **Engines behind the strict policy** (B21) is untried. AG0030 expects it to work with offline
   support off; that is AG's expectation, not a result.
5. **Release design** (section 11) is rules only, not a design.
6. **Engine folder: closed.** Concierge has no subfolder for engines (AG0031), so engine files sit
   wherever the manifest says, normally beside `index.html` (section 4).
7. **`pick-target`** waits for step 4 (section 9). **How mastery checks and reviews are presented** (P1) and reward rules (D1 to D6) are outside
   this contract.
8. **A hosted address for the bundle origin** is an online step for later, with its own review.

## 16. What changed from draft 1

| Finding | Answered in | In short |
| --- | --- | --- |
| GIC-1 frame boundary | 3, 5, B2, B3, B14, B21 | Separate bundle origin; headers on both sides; host limits where frames may load; a reload ends the mount; no loosening on the spot |
| GIC-2 messages | 6, B15 | Private channel per mount; legal states; strict shapes, sizes and rate; mounts end on any change of owner or context |
| GIC-3 durable answers | 8, B16 | Host-owned attempt id and queue; held before acknowledged; replay with the same id; results stay with their owner; offline left to the parent |
| GIC-4 grading | 1, 7, 9, B5, B17 | One mount is one stage session; checks and reviews excluded; `pick-target` graded per target; strict types; server owns tries, hints, completion; legacy format named as legacy |
| GIC-5 manifest and release | 4, 10, 11, B19 | Manifest not in its own list; path rules; `engines` list inside the bundle folder; two release layers; bytes bound in one operation |
| GIC-6 state, preview, data | 3, 6, 12, B18 | State is decoration; unfinished answers not kept; preview is a host and server context; "no identifying data" worded honestly; nicknames off |
| GIC-7 audio, worksheets, access | 5, 7, 13, B13, B22 | Game sound optional, essential audio excluded for now; worksheet route independent; focus, `announce`, recovery; supported size stated |
| AG0030 | 3, 4, 7, 9, 10 | Engine loaders allowed within pinned files; `engines` list; host-chosen shared theme; no hidden number; decoration roles; animation while waiting; 4,096 UTF-8 bytes; new item types as candidates |

Draft 3, after the second reviews:

| Finding | Answered in | In short |
| --- | --- | --- |
| R2-1 cookies and the navigation claim | 5, 6, B14 | Bundle server on a different host name so no sign-in cookie is sent; which pages may frame a bundle; one checked theme parameter; frames limited to entry pages; the promise restated honestly |
| R2-2 the queue | 8, B16 | Shape-only checking by the host; three recorded outcomes; refusals kept with their owner; repair of the existing queue as its own piece of work; simulated-server evidence labelled as such |
| R2-3 target rounds | 9, 15 | `pick-target` withdrawn from the accepted types until step 4 defines it |
| Harness details | 6, 17 | Pause while waiting; unreadable messages; exact shapes published with the harness |
| AG0031 | 4, 10 | Engine files at the manifest's path, normally the top of the bundle |

Not taken from AG0030: sending forbidden hundreds-tens-ones values with an item (it reveals the
answer), and a theme path chosen by the bundle.

## 17. Order of work proposed (each step needs the parent's word)

1. The parent agrees to this contract or changes it. *Done 2026-12-03: agreed.*
2. **The harness.** Claude builds the validator, the test host (with its own bundle server at
   `127.0.0.1` and a simulated lesson server), and one plain stand-in game of his own (no art, no
   engine, `number-entry` and `build-number` only), with deliberately bad bundles, to run B1 to
   B11 and B14 to B16. It uses invented manifests and items, a fresh browser profile, and no real
   data, sign-in, approval or release. With it Claude publishes the exact shape of every message
   (every field, size and limit) and the table of what is legal when, for games and for maps.
   Nothing under `site/` or `api/` changes. That proves the seam before AG adapts real work.
   *Built 2026-12-03; results in [GAME_HARNESS.md](GAME_HARNESS.md); Codex's audit pending.*
3. **The queue repair** (section 8), in the application itself, as its own small piece of work
   with its own checks and Codex's audit. It can be done before, after or alongside step 2, and
   must be done before any game is connected to the real application. *Plan written 2026-12-03:
   [ANSWER_QUEUE_REPAIR.md](ANSWER_QUEUE_REPAIR.md); no code changed.*
4. AG adapts the first game (numbers to 1,000) and a first small map; B12, B13 and B21 run on
   them.
5. In parallel: the lesson format (step 4), with the grading rules for the first item types, and
   the release design (section 11).
6. First slice (step 5): one approved lesson played end to end through the real application, with
   B17 to B20 and B22.
