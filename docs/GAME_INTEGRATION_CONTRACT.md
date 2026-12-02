# Game and map integration contract

Drafted 2026-12-02 by the builder (Claude) at the parent's request. **Version 1, a proposal.
Nothing in it is built.** It becomes binding for a piece of work only after Antigravity (AG) and
Codex have commented and the parent has agreed.

Who does what (parent, 2026-12-02, direct): AG creates every game and the map, using the engines
that Concierge provides. Claude puts the code together with the application. Codex audits.

This document covers one thing: **the seam between what AG makes and the application.** It is not
the lesson format (new plan, step 4), the scope and sequence (step 3), or the reward rules
(decisions D1 to D6 in [PLAN_DECISIONS.md](PLAN_DECISIONS.md)). Where it touches those, it says so
and leaves them open.

## 1. The idea in one paragraph

A game or a map is a **bundle**: a folder of files that draws things and takes the child's input,
and knows nothing else. It never contacts a server, never stores anything, never knows who the
child is, and never knows which answer is right. The application (the **host**) shows the bundle
inside a locked frame on its own page and talks to it with a small set of messages. The host
does everything that has to be trusted: sign-in, which lesson is approved, building the
questions, grading every answer on the server, saving every attempt, and granting every reward.

Why: the rules already accepted for this project are that the server is the authority, the
server grades every answer, every attempt is kept, and answers never reach the browser before
they are graded ([CONTRACTS.md](CONTRACTS.md) sections 1, 5, 6 and 11; new plan, "The server
grades every answer"). A bundle that follows this contract cannot break those rules even by
mistake, and one bundle can be reused for any lesson, grade or state.

## 2. Three separate things

| Thing | Made by | Holds | Where it may go |
| --- | --- | --- | --- |
| **Game bundle** (one per reusable game style, 25 planned) | AG | Drawing, sound, input, animation. **No questions, no answers** | Can be public once the parent approves it |
| **Map bundle** (one per world) | AG | The 3D world, roaming, the race view. **No lesson content, no progress** | Can be public once the parent approves it |
| **Lesson pack** (one per lesson) | Content author; format is step 4 | Standards, the questions or the rules that generate them, grading rules, the game sheet | Server only. The child's browser receives one question at a time, without its answer |

AG's existing `content/game-lessons/.../game-lesson-draft.json` is a lesson-pack draft: it holds
target values, so it stays on the server side and is never a file inside a bundle.

## 3. What a bundle is

A folder with:

- `manifest.json` (section 9);
- one entry page, `index.html`, that loads its own script and style files;
- its own art and sound files;
- the engine it needs (section 4).

Rules for every file in a bundle:

1. **No network.** No `fetch`, `XMLHttpRequest`, `WebSocket`, `EventSource`, `sendBeacon`, no
   address outside the bundle, no CDN, no web fonts, no analytics.
2. **No storage.** No cookies, `localStorage`, `sessionStorage`, IndexedDB, Cache API or service
   worker. What must be remembered is handed to the host (`save-state`, section 6).
3. **No reaching outside the frame** except `postMessage` to its parent window. No pop-ups, no
   navigation, no forms, no downloads, no clipboard, no camera, microphone or location.
4. **No inline script.** Script and style live in files. No `eval` or `new Function` in AG's own
   code. (Whether the engines need them is checked at the first integration; see section 12.)
5. **No questions or answers baked in.** Everything the child is asked comes from the host as an
   item (section 7). Demonstration items for a preview also come from the host.
6. **No child data.** A bundle is never given a name, an id, a family, a grade or a record, and
   must not ask for one. It shows no real name.
7. **Origin.** Nothing from Dream-scape and nothing derived from it, by the parent's decision D8.
   No other game's characters, names, art, music or levels. Every file's origin and licence is in
   the manifest.
8. **Immutable versions.** A bundle version is a whole number. Any change to any file is a new
   version. An approved version's bytes never change.

## 4. Engines

- Engines are the copies Concierge provides: Babylon.js (Apache-2.0) for 3D, Phaser (MIT) for 2D.
  Concierge's ready-made character controller and Homestead asset kit are **not** used unless
  their origin is shown not to be Dream-scape. Movement and vehicle code is written new.
- An engine file is large (Babylon is about 8.5 MB), so it is not copied into 25 bundles. The
  manifest names the engine, its version and its SHA-256; the host serves one copy per version
  and the bundle's entry page loads it from the path the host documents
  (`../../engines/<name>/<version>/<file>`). While AG develops in Concierge, the engine file sits
  in the project folder as Concierge puts it; the validator maps the two.
- An engine version is pinned like any other dependency. Changing it is a new bundle version.

## 5. How the host shows a bundle

- In an `<iframe>` with `sandbox="allow-scripts"` and nothing else. The frame therefore has no
  access to the application's cookies, storage or API, even though it is served from the same
  site. This is the main protection; the rules in section 3 are also checked, not just assumed.
- Served with its own content security policy: only files from the bundle and its engine, no
  connections anywhere.
- The frame fills the area the host gives it. The bundle must work from 1024 × 600 upward and
  re-lay itself out when the size changes.
- The host keeps its own controls outside the frame at all times: pause, leave, sound on or off,
  calm mode. A bundle cannot hide or disable them.

## 6. Messages common to games and maps

All messages are plain objects sent with `postMessage`, of the form
`{ gek: 1, type: "...", ... }`. Unknown types are ignored by both sides. The host ignores any
message that does not come from the frame it created; the bundle ignores any message that does
not come from its parent window. Nothing in a message is trusted by the host beyond what this
contract says.

| From | Type | Carries | Meaning |
| --- | --- | --- | --- |
| bundle | `ready` | `contract: 1`, `id`, `version` | Loaded and able to receive `init`. Sent once |
| host | `init` | `mode`: `"fast"` or `"calm"`; `reducedMotion`; `sound`; `preview`; `state` (what the bundle last saved, or `null`); plus the game or map fields below | Start, or start again where it left off |
| host | `pause` / `resume` | — | Freeze everything, including timers and sound; continue |
| host | `settings` | `mode`, `reducedMotion`, `sound` | A setting changed while running. Applies from the next item at the latest; `sound` and `reducedMotion` at once |
| host | `stop` | — | Stop drawing and playing sound now; the frame is about to be removed |
| bundle | `pause-request` | — | The child pressed Escape or the bundle's own pause control. The host decides and answers with `pause` |
| bundle | `save-state` | `state`: JSON, at most 4 KB, with no question or answer text | Remember this for me. The host gives it back in the next `init` for the same child and session. Optional |
| bundle | `error` | `message` | Something failed. The host shows its own message and offers to leave |

Calm mode (`mode: "calm"`) means turn-based: no timers, no countdown, nothing that moves unless
the child moves it, no penalty for taking time. A fast game must offer it, with the same items
and the same completion (new plan: "Every fast game has a calm version"). `reducedMotion: true`
means no camera shake or sway, no flashing, and short or no transitions, in either mode.

## 7. Game messages

The loop: the game asks for an item, shows it, sends the child's answer, **waits**, shows what
the host says, and asks for the next one.

| From | Type | Carries | Meaning |
| --- | --- | --- | --- |
| host | `init` (extra fields) | `itemTypes` the lesson will use; `total` items expected, or `null` | — |
| bundle | `need-item` | — | I am ready to show the next item |
| host | `item` | `itemId`; `type`; `prompt` (text); `narration` (text, optional); `data` (what to draw, by type); `tryNumber` | Show this. It contains no answer |
| bundle | `answer` | `itemId`; `answerId` (a new UUID for each submission); `value` (by type) | The child committed to this answer |
| host | `result` | `itemId`; `answerId`; `correct`: true or false; `done`: is this item finished; `feedback` (text, optional); `reveal` (the right answer, optional, only when the lesson's rules allow it after the last try) | The server's decision. Only now may the game show right or wrong |
| bundle | `skipped` | `itemId`; `reason`: `"timeout"` or `"left"` | The child did not answer. Not an attempt; kept only as activity |
| bundle | `hint-request` | `itemId` | The child asked for help. The host answers with `hint` or nothing |
| host | `hint` | `itemId`; `text` | Show this help. The next answer to this item is recorded as assisted |
| host | `waiting` | `itemId` | The answer has not been saved yet (slow or no connection). Show "saving…", stop every timer, accept no new answer |
| host | `finished` | `summary`: what the host wants shown (items done; no score the game computed itself) | The lesson's items are done. Show the ending; then wait for `stop` |

Rules that matter most:

1. **The game never decides right or wrong.** It does not know. Between `answer` and `result` it
   shows a neutral "locked in" state. Its own timers stop while it waits. Locally the wait is a
   few hundredths of a second; hosted it will be longer, and the game must still read well at one
   second.
2. **One answer at a time.** After `answer`, no second `answer` for any item until `result`
   arrives. A repeated `answerId` is the same answer sent again and is counted once.
3. **Every committed answer is sent**, wrong ones and retries included. An answer the child
   could see the effect of but that was not sent is a defect.
4. **Things that are not answers are not sent as answers**: moving, aiming, missing, running out
   of time. A miss in a fast game is `skipped` or nothing.
5. **Lives, shields, streaks and stars inside the game are decoration.** They may react to
   `result`, but they are not the record, they are not sent to the host, and running out of them
   cannot end the lesson early or take away finished work. Points, track pieces, race time and
   mastery are the host's alone.
6. **Fast and calm use the same items in the same order** from the host. The mode changes how
   they are shown, never what is asked or what counts as finished.
7. **The mastery check is not in the game** (plan decision P1). A game never claims a skill is
   mastered.

### Item types for the first slice (to be agreed with AG)

Only types the server can grade are allowed. A bundle lists the types it can show; a lesson that
needs a type the bundle does not list is refused at release, not shown blank.

| `type` | `data` the game receives | `value` the game sends |
| --- | --- | --- |
| `number-entry` | optional picture description | `{ "number": 462 }` |
| `choose-one` | `options`: `[{ id, label }]` | `{ "option": id }` |
| `build-number` | `target` shown as digits or words; which pieces are available (hundreds, tens, ones) and any caps | `{ "hundreds": 1, "tens": 13, "ones": 4 }`. Any correct way of making the number is accepted unless the item says a particular make-up is required |
| `pick-target` | `targets`: `[{ id, label }]` on screen now; the rule in words ("shoot the odd numbers") | `{ "target": id }`, one target per answer. `done` in the result says whether the round is over |

`pick-target` is how "answers are the targets" works without the game holding the key: each hit
is one answer, graded by the server, and the target only bursts or bounces when `result` comes
back. Whether that feels fast enough is a playtest question, not settled here.

## 8. Map messages

The map shows the world and lets the child roam and race. It decides nothing.

| From | Type | Carries | Meaning |
| --- | --- | --- | --- |
| host | `init` (extra fields) | `places`: `[{ id, label, state }]` with `state` one of `open`, `done`, `locked`, `not-approved`; `track`: which pieces exist; `vehicle`: which shape and upgrades to draw; `view`: `"roam"`; `race`: `{ available: true or false }` | Draw the world as it is now for this child |
| host | `places` / `track` / `vehicle` | the same fields | Something changed (a lesson was finished, a piece of track was earned) |
| bundle | `enter-place` | `placeId` | The child walked into a place and confirmed. The host decides what happens: start the game, say why not, or nothing |
| bundle | `race-request` | — | The child asked to race. The host answers `race-start` or `race-refused` (with words to show) |
| host | `race-start` | `drivers`: how many computer drivers; `nickname` to show, or `null` | Switch to the race view |
| host | `race-stop` | `reason` | Race time is over or was paused by the host. Return to roaming within one second |
| bundle | `race-lap` / `race-end` | lap number; elapsed milliseconds as the map measured them | Reported for display. **Not trusted**: a time measured in the browser is not evidence (decision D6) |

- A `locked` or `not-approved` place is drawn as such and can be walked up to; entering it only
  sends `enter-place`, and the host explains.
- The map never unlocks a place, adds track, grants a vehicle, or keeps race time. It draws what
  `init` and the updates say.
- Roaming and racing produce no learning record (new plan, "Learning record").
- Nicknames, leaderboards, race minutes and what a finished lesson grants are D1 to D6 and are
  not defined here. The messages above are the smallest set that does not prejudge them.

## 9. The manifest

```json
{
  "contract": 1,
  "kind": "game",
  "id": "crane-forge-constructor",
  "version": 1,
  "title": "Crane and Forge Constructor",
  "entry": "index.html",
  "engine": { "name": "phaser", "version": "…", "file": "phaser.min.js", "sha256": "…" },
  "modes": ["fast", "calm"],
  "itemTypes": ["build-number", "number-entry"],
  "input": ["keyboard", "pointer"],
  "audio": true,
  "files": [
    { "path": "index.html", "bytes": 0, "sha256": "…", "origin": "made new by AG, 2026-12", "licence": "project-owned" }
  ]
}
```

Every file in the folder is listed, and nothing is listed that is not there. `kind` is `"game"`
or `"map"`; a map has no `itemTypes` and lists `"views": ["roam", "race"]`.

## 10. What every bundle must do for the child

- **Keyboard alone is enough** for everything, with a visible focus or selection. Pointer and
  touch also work. No action needs dragging with precision.
- **Escape always asks to pause.** Nothing is lost by pausing or by the frame being removed and
  shown again later (`state` in `init`).
- **Colour is never the only signal**, text is at least 18 px at 1024 × 600, and nothing flashes
  more than three times a second.
- **Sound** starts only after the child has pressed something, stops on `pause` and `stop`, and
  obeys `sound: false` completely. Anything said aloud that matters is also on screen.
- **Small feedback inside lessons**: a wrong answer is shown calmly and without a penalty that
  takes away finished work (new plan: full game feel is for racing; inside lessons non-learning
  actions get only small feedback).
- **No text asking for personal information**, no links, no chat.

## 11. How a bundle is checked (what the builder will build)

Two tools, both run on this computer with made-up items; neither is built yet.

1. **A validator** (`tools/check-bundle.mjs`): the manifest is complete and matches the files
   byte for byte; no file contains an outside address; no use of the forbidden browser features
   named in section 3; origins and licences are filled in; nothing outside the folder is
   referenced except the pinned engine.
2. **A test host** (a page plus a script that drives Chrome): loads the bundle in the same locked
   frame the application will use and plays the whole conversation.

| # | Check |
| --- | --- |
| B1 | Validator passes; hashes match |
| B2 | With the network watched, the frame requests only its own files and its engine |
| B3 | Nothing is written to any browser storage |
| B4 | `ready` arrives; `init` in fast and in calm mode both start |
| B5 | The game is fed items it has never seen, with random right answers chosen by the test host. It never shows right or wrong before `result`, and always shows what `result` says. (This is the proof that no key is baked in.) |
| B6 | Every committed answer produces exactly one `answer`; a held `result` blocks further answers; timers do not run while waiting; a `result` delayed by five seconds is handled |
| B7 | Calm mode: no timer or self-moving object is on screen; the same items complete the lesson |
| B8 | `pause`, `resume`, `stop`, and a reload with the saved `state` all behave as section 6 says |
| B9 | Keyboard only, from the first screen to the ending, in both modes |
| B10 | `reducedMotion` and `sound: false` are obeyed |
| B11 | No script errors; no message outside this contract's shapes |
| B12 | Map only: places drawn in all four states; `enter-place` only on confirmation; the same world objects exist in both views; `race-stop` is obeyed within one second |
| B13 | Recorded, not pass or fail yet: time to first picture, typical frame rate, file sizes, on this computer |

A human check follows the automated ones: the parent plays it, and later a child does (step 6).
Those are never filled in by an agent.

## 12. Known gaps and open questions

1. **Speed on older computers is unmeasured** (D7; the parent chose on 2026-12-02 not to test the
   older Lenovo). B13 records numbers on this computer only.
2. **Engines under a strict security policy.** Whether Babylon and Phaser run without `eval` and
   inside a frame with no storage has to be tried at the first integration. If one cannot, the
   policy for bundle frames is loosened in the smallest way that works and the change is written
   here.
3. **The wait for `result` in fast games** may feel slow once hosted. Options if so: larger
   batches of pre-graded practice are **not** one of them without a new decision, because that
   puts answers in the browser.
4. **Offline.** The existing contract allows work to be sent later. A game that must wait for
   each result cannot continue offline. Proposed: games need a connection; worksheets and calm
   checks keep their own rules. Needs the parent's agreement.
5. **Where approved bundles live and how they are released.** Proposed: AG develops in Concierge
   and in `assets/`; a bundle version enters the application only through a release step like the
   lesson library's (hash named, bytes checked, parent or operator action). Not designed yet.
6. **Parent preview.** The same bundle with `preview: true` and sample items from the game
   sheet, with isolated state. The game sheet itself is step 4.
7. **Narration and essential audio** follow the audio section of CONTRACTS.md, which is not
   extended here.
8. **Item types** beyond the four in section 7 are added by a new contract version, with the
   server's grading rule written first.

## 13. Order of work proposed (each step needs the parent's word)

1. AG and Codex comment on this document; the parent agrees or changes it.
2. Claude builds the validator, the test host, and one tiny plain-HTML stand-in game of his own
   (no art) that passes B1 to B11, so the contract is proven before AG adapts real work to it.
3. AG adapts the first game (numbers to 1,000) and a first small map to the contract.
4. In parallel, the lesson format (step 4) is written, so the server can build and grade
   `build-number` and `number-entry` items.
5. First slice (step 5): one approved lesson, played end to end through the real application.
