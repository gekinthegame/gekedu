# Part L5: a connected game draws a lesson's questions

Design, second version, 2026-12-16, by the builder (Claude). **Accepted as a plan by Codex** at `702c3ec`
([recheck](reviews/codex/L5_1056_DESIGN_RECHECK.md), room #1058). The server side of part L5a is built (section 12) and awaits its review. Codex returned the first version (`750b200`) with
L5-P1 to P4 ([review](reviews/codex/L5_1051_DESIGN_REVIEW.md)); Chad added notes on the lesson ([lesson fit](reviews/chad/NUMBER_FORGE_1051_LESSON_FIT.md)). Section 11 says what changed. On that day the parent said yes, in the builder's session, to
this: start connecting the games to lessons now, with none released to the children until the parent has played it. Before that the parent
asked whether a connected game can still be edited and changed. The answer given, which this design has to keep: yes; a changed game is
a new version, and the children stay on the old one until the parent releases the new one.

It builds on two agreed texts and changes neither without saying so: the
[game contract](GAME_INTEGRATION_CONTRACT.md) ("GC") and the [lesson format](LESSON_FORMAT.md) ("LF").

## 1. What is there today

| Piece | State on 2026-12-16 |
| --- | --- |
| Message rules, bundle checker, test host, stand-in game | Built and accepted by Codex for the test setup only ([re-audit](GAME_HARNESS_REAUDIT_2.md)) |
| The answer queue's repair (GC 8) | Built and in the application. A game's answers are a new kind of entry in it |
| Lesson files | Can pin a game and hold game stages; the checker tests both. Before L5a a lesson with a game could not be released at all |
| AG's games | Playable previews that make and mark their own questions. `assets/games/` has art and no game bundle. **No game follows the contract yet** |
| Lessons | None of the 29 lesson folders pins a game. Most math questions of Map 1 are `multi-field`, which a game cannot be sent |

So three people have work: the builder (this document), AG (section 6) and Clapp (section 7).

## 2. The first game and lesson

**Number Forge** (catalogue number 12, world Skybridge City), as NEW_PLAN.md says. Its task, building a number from hundreds, tens and
ones, is the `build-number` type, which already has its marking rule and tests.

A lesson has one standard (LF 3.2), and the preview mixes two. **Proposed: math M1-L02**, composing and decomposing in more than one
way (MA.2.NSO.1.2), because building 342 with at most two hundreds is that skill itself. M1-L01, reading and writing numbers, could follow with the
same game; it may claim only the reading and building part there, not writing (GC 9). Chad, who reviewed M1-L02, recommends it too (room #1054). Clapp decides.

## 3. Games in the library

**3.1 Coming in.** A folder is checked by `tools/check-bundle.mjs` and stored in one step from the very bytes that were checked, as lessons are
(F2-I2). States as for lessons: draft, released, withdrawn. The same id and version with other bytes is refused once it was released.
Engine files are stored once by their hash.

**3.2 Release.** The operator releases one exact version. The server asks for two things, both about the very bytes being released:

1. a preview sitting (section 4) of that game with a lesson, either of them still a draft if need be, which the server has recorded as completed, and
2. the operator's statement "I have played this version to its end."

The record holds who, when, the game's manifest hash, and the lesson version and its hash. If one of them changes, it no longer counts. Neither proves attentive play; the
screen says so. There is no way around it for the real application: until L5b supplies previews, releasing works in tests with invented data only.

**3.3 Which game a child gets: the binding.** A **binding** is one lesson version with its hash, and one game version with its manifest hash. It is never edited.

- The lesson's own pin (LF 3.9) is its first binding.
- The operator may **offer** a later version of the same game for a lesson, after 3.2 was done with that very pair. The server refuses it if an item type
  or a role the lesson uses is missing. Offering changes nothing for any child.
- **Each parent chooses the binding for each child**, by name and version, after they could play it (section 4). Giving the lesson to the child says which game
  version comes with it. When a newer one is offered, the parent's page says so, and the old one goes on until the parent chooses the new one.
- The request carries the exact binding the parent saw. If the offer has changed meanwhile, nothing is changed and the page says so.
- Choosing another binding changes neither the lesson's approval nor any worksheet answer, draft or try: those belong to child, lesson and version.
- A sitting keeps the binding it began with, to its end. The next one takes the parent's present choice.
- Going back to an earlier version is the same choice, possible only while that version is released.

So a game can be improved without a new lesson version, and no child meets a version that their parent did not choose. A change of questions remains a new
lesson version.

**3.4 Withdrawal** stops new sittings. One that has begun may finish. If a child's game is withdrawn, no other version takes its place by itself: the lesson goes on
with its worksheet and check, and the parent is told and can choose another offered version.

## 4. Where a game is shown

- **Its own server address**, `127.0.0.1` with a port of its own, while the application stays at `localhost`, so that no sign-in cookie reaches it. Headers as GC 5 and the
  harness have them. Released games, their engines and released theme kits are public there, as GC 5 says, and need no sign-in.
- **A page of its own**, `play.html`, because the application's page allows no frames. The server sends it with a policy that names the one
  game page it may show. The frame rules, the private channel and the message checks are the harness's code, moved to where both use it; not a second copy.
- **Outside the frame, always:** Pause, Leave, sound, calm mode, and the worked answer (5.3).
- **Who may preview what.** The operator: any version in the library, drafts included. A parent: a released game offered for a released lesson, before or after giving that lesson
  to a child. The questions are the lesson's. The server marks them in a preview sitting, a kind of its own with tables of its own, which no child's record refers to.

**An unreleased game's address (an exception to GC 5, on this computer only).**

- The operator's page asks the API for a **pass**. It is a random value of 256 bits; the server keeps only its hash, with the one game version and manifest hash, the
  operator's sign-in it belongs to, and an end 30 minutes later.
- The game page is then at `/draft/<pass>/index.html`, and its files beside it. **Every** GET and HEAD under that address is checked: the pass is known, not over, not
  revoked, its sign-in still in force, the path is in that version's manifest, and the stored bytes match. Anything else gets the same plain refusal.
- Ending the preview, the operator's sign-out, its end by time, or another operator sign-in in that browser revokes it. A frame that is open then is removed by the host.
- The frame can read its own address, and with it the pass. That gives it its own files and nothing else. No cookie, family id or sign-in value is sent to it.
  The policy on the page names this one address as the only source; no-referrer is set, and what follows `/draft/` is never written to a log or an error text.
- **What it does not do:** whoever copies the address can load that unreleased game's drawings and code until the pass ends. It opens no lesson, no
  question and no record. It is a key to one game, not proof of who holds it. That is acceptable on this computer; a hosted application needs another design.

**Not in this part:** a hosted address, the 3D map, races, rewards, race time.

## 5. A sitting

**5.1 Server records** (a migration of its own): the sitting (child, lesson version and its hash, stage, seed, the binding, state); its
questions in order, dealt by the frozen method `gek-lesson-draw/1`; every try, in the shape the worksheet uses; help that was given; and the saved decoration.
All are tied to family and child as elsewhere.

**5.2 Who decides.** The server deals, marks, counts tries and ends the sitting. A question is finished at the first right answer, or after the third try. The first
try alone bears score. Every make-up that fits the caps and gives the number is right.

**When time runs out** the question stays where it is, so fast and calm keep the same order (GC 7.7). It is not a try and finishes nothing. The server notes
"no clock" for this question of this sitting; noting it twice is the same as once, and it holds after a reload. The host sends `settings` with calm mode before it gives the question
again, and the child's own mode before the next one. No new message is needed.

**5.3 The worked answer** is shown by the host, beside the frame, not by the game. An explanation may have 600 characters (LF) and a message to the game 200.

- The server sends it to the host only with the reply that finishes the question. Before that, no reply holds it.
- After a right answer to `build-number`: the child's own make-up as a sum, for example 200 + 140 + 2 = 342, and the lesson's explanation. The game goes on.
- After the third miss: **one way** to build it within the caps, called "one way", as a sum, and the explanation. The host gives the next question only after the child
  presses Continue there. The way is worked out by a fixed rule: as many hundreds as allowed, then tens, then ones; a piece that is not offered counts as none allowed; if the number can be built within the caps at all, this finds a way.
- For `number-entry`: the answer and the explanation.
- The message to the game holds the sum alone, as `feedback` or `reveal`. Its length is checked when the lesson comes in, not cut when it is sent (checker `gek-lesson-check/3`, section 13).
- It is read out to a screen reader, takes the focus when the child has to press Continue, and gives it back to the game after. After a reload, a worked answer that was not yet passed by Continue is shown again.

**5.4 Asking twice changes nothing.** Starting, asking for the question, answering, asking for help and finishing can each be repeated after a lost reply with the same
result. The same attempt id with another value is refused and the first stands (GC 8.5).

**5.5 Two windows, another child, signing out.** One sitting of a stage is open per child. Every reply is checked against the child
shown now, and against the mount it was asked for, before it reaches the frame (GH-I1): also a late reply for the same child in a newer mount is dropped. "I'm done" ends the mount first and follows the sign-out rules in PARENT_IDLE_SIGN_OUT.md. A parent's preview
counts as use of the page only for presses the host sees or the game reports through the channel as an answer; animation does not.

**5.6 No connection.** The game pauses and keeps the committed answer. The worksheet can be used meanwhile.

**5.7 What it counts for.** Practice only. Finishing a game opens nothing and is needed for nothing: the worksheet and the mastery check are reachable without it
(GC 13). The parent sees the tries of a game beside the worksheet's. The learning record's log gets them in a later change of its own.

## 6. What AG delivers

One folder `crane-forge-constructor/1/` that passes `npm run check:bundle` and plays in the harness (`npm run harness:demo`):

1. `manifest.json` as GC 10, with `itemTypes` `build-number` and `number-entry`, and the roles it stages.
2. Everything the preview does **except** choosing targets and marking. Both leave the code. What is asked comes in `item`, what was right comes in `result`.
3. Fast and calm mode, keyboard alone, `pause`, `stop`, less motion, sound off, and a quiet wait while an answer is pending.
4. The engine file beside `index.html`, if one is needed, and no request to anywhere else.

AG may start from the harness today. Nothing of the application is needed for it.

## 7. What Clapp delivers

A new version of the chosen lesson with a `game` pin, at least one stage, and questions **only for the game**. A check may not use a question the game can ask (LF 3.8 rule 5).
Prompts are at most 300 characters and carry no figure. A limit such as "use at most two hundreds" stands in the prompt and
in the pieces' caps. Chad's notes on M1-L02, which the builder supports: two questions with the **same number and different caps**, each with its own id, so that a child
really makes it in two ways. Each must have a solution, and no make-up may fit both: the number cannot be built with the lower cap of each column (342 with caps 3, 9, 9 has one make-up; with 2, 20, 20 it has two); fresh numbers beside the 342 that the lesson teaches with; drawings and equations stay on
the worksheet; version 1 stays available. The pin needs the hash of AG's manifest, so it is filled in last.

## 8. Order of work

| Part | Delivers | Can begin |
| --- | --- | --- |
| **L5a** | Games in the library: coming in, states, release with its two conditions (in tests only, until L5b), bindings, withdrawal | After this design passes |
| **L5b** | The game server, `play.html`, preview for operator and parent, passes for drafts, with the stand-in game | After L5a |
| **L5c** | Sittings of a child, marking, queue, what the parent sees | After L5b, and after the child's sign-out repair is merged |
| **L5d** | AG's Number Forge and Clapp's lesson together; the checks of GC 14 that need a real game (B13, B21) | When 6 and 7 are there |
| **The parent plays it** | The parent's yes or no. Only then a release | After L5d passes its review |

Each part is handed to its reviewer by itself. Until the last line, no child can reach a game; L5c is tested with invented families only.

## 9. Acceptance checks

| # | Check |
| --- | --- |
| G1 | A folder changed between check and store, a wrong hash, a missing engine, or other bytes for a released version: refused, nothing stored |
| G2 | Release without a completed preview, without the statement, or with either about another game hash or lesson hash: refused by the server, not only by the screen |
| G3 | A lesson with a game cannot be released, given or started while its game is a draft or withdrawn; its worksheet and check still work after a withdrawal, and no other version is chosen for the child |
| G4 | **Binding.** Two families choose different versions and each gets its own; an offer alone changes nothing; the offer changes between preview and choice: refused and said; a new sitting at the same moment as a choice or a withdrawal gets one whole binding or none; an open sitting resumes on its own; going back works only to a released version; a missing type or role is refused; worksheet rows and the lesson's approval are the same byte for byte |
| G5 | All checks of GC 14 that apply to games (B1 to B11, B14 to B18, B21, B22) against the application's own page and game server, with the stand-in game and then with the real one: keyboard and focus, both modes, a pending answer, sound and less motion included |
| G6 | GC's B16 and B17 against the real server and database: one attempt with one outcome, for the right child, after every kind of lost reply, reload, leaving, sign-out and change of child, and with a late reply to the same child's newer mount |
| G7 | Nothing sent to the frame or to a child's browser holds an answer, an explanation or the key before the question is finished |
| G8 | The same sitting is rebuilt with the same questions in the same order; fast and calm give the same, also when time runs out: with a lost reply to it, in two windows, before a reload and with a change of mode; it is never a try and never finishes a question |
| G9 | A preview leaves every record of every child as it was (compared in the database) |
| G10 | With no game, a broken game or no connection, the worksheet and the check are reached as today |
| G11 | Backup and restore keep every game version a sitting or a lesson uses, and verify it |
| G12 | Another family, another child, a parent without the lesson, and nobody signed in are refused on every new address of the **API**. Released game files are public and not part of this |
| G13 | **Passes.** None, a wrong, an ended and a revoked one; another version's file; a path outside the manifest; HEAD as GET; a copied address works until the pass ends and no longer; sign-out and an operator's end by time end it; no cookie arrives; the pass is in no log, referrer or error |
| G14 | **Worked answer.** Other right make-ups show the child's own; the third miss shows one way within the caps; 200, 201 and 600 characters; nothing of it before the question is finished; shown again after a reload; with a screen reader's words and the focus |

Each protection is also removed once, and a named check must then fail.

## 10. The reviewer's answers to the first version's questions

1. A changed game needs no new lesson version, but each parent chooses it: 3.3.
2. Both a completed preview and the person's word: 3.2.
3. Three tries are reasonable for practice, with the first one scored: 5.2.
4. A preview of an unreleased game stays on this computer, with the rules written out: section 4.

## 11. What changed from the first version

| Finding | Where |
| --- | --- |
| L5-P1: an operator could change the game under a parent's approval | 3.2, 3.3, 3.4, G2 to G4 |
| L5-P2: the address of an unreleased game was only called "short-lived"; who may preview what | 4, G12, G13 |
| L5-P3: a question whose time ran out moved to the end, against the promised order | 5.2, G8 |
| L5-P4: explanations did not fit the message, and "342" alone explains nothing | 5.3, 7, G14 |
| Also: every check of GC 14 that applies; a late reply in a newer mount of the same child | 5.5, G5, G6 |

Chad's notes on the lesson are in section 7.

AIslop is run on the game and on the host's code each by itself, when they are built.

## 12. L5a as built: the server side

`api/migrations/0014_games.sql`, `api/src/games.js`, `game-bindings.js` and `child-games.js`, with small changes in `lessons.js`, `lesson-library.js` and `child-lessons.js`. Folders
are read from `content/games/<id>/<version>/` when the server starts. No page shows any of it yet: the pages come as a part of their own. No file of a game is served.

- **Nothing can be released yet outside tests.** A release needs a finished preview, and nothing in the application writes one until L5b.
- A game's release, the release of a lesson that names a game, and an offer each need `played: true` in the request, beside the finished preview. For the last two it must be a preview
  of that very pair; for a game's own release, a preview with any lesson that has not changed since.
- A lesson and the binding to the game it names are written in one step, or neither is.
- Giving a lesson that has a game names the game, or `null` for "no game". Leaving it out is refused, so nothing is chosen without the parent. A parent may also turn a child's game off
  later. The design did not name that choice; it needs no access, and choosing a game needs access as giving a lesson does.
- An offered version must list **every** item type and role the lesson's own pin lists, also one that no stage uses. That is stricter than 3.3 and simpler.
- Limits: 300 files, 12,000,000 bytes for one file, 40,000,000 bytes for a game, the manifest counted in each. The checker reads a file before its size is judged. They are the builder's, not the contract's.
- **Who played and who says so.** A release or an offer may rest on a preview made in an earlier operator sign-in, of exactly the same files, with a fresh statement in the request. The
  records name both: `played by` is the preview's sign-in and `said by` is the one that asked. An installation has one operator account, so neither says which person it was, and
  neither proves attentive play.
- A file, a game folder, or a folder on the way to one that cannot be read is told by name when the server starts, and the others still come in. Lesson folders
  are found by the same code, so the same now holds for them.
- Choosing while a lesson is stopped is allowed and opens nothing. A withdrawn game can still be turned off for a child.

Migration 0013 belongs to the learning record, which is not merged yet; this one is 0014 so that neither has to be renamed. An installation may take them in either order: they share no table.

| # | Check |
| --- | --- |
| G15 | The database refuses by itself what the routes refuse; the upgrade changes no row that was there; a broken game folder stops neither the server nor the other folders |

Checks G1 to G4, G11, G12 and G15 are in `tests/unit/games.test.mjs`, as far as they need no sitting of a child. Still open for L5b and L5c: a new sitting at the same moment as a choice or a
withdrawal, and a sitting that resumes on its own version (G4); starting a sitting (G3); verifying stored bytes when they are served (G11). `npm run test:games-removals` takes each safeguard out once.

## 13. After the first lesson for a game was written (2026-12-16)

Clapp wrote the first lesson version that names a game (M1-L02 version 2, room #1143) and reported five gaps. Codex left one note on L5a (L5A-N1, #1150).

| Gap | What is done |
| --- | --- |
| No rule held 5.3's limit of 200 characters on what a game is told | New rule `game-answer`: a question a stage can reach is refused if its answer, written out, is longer than 200 characters. Only a number question with a long list of accepted numbers can be. A sum for `build-number` never is: the longest is `3000 + 300 + 30 = 3330`. A test holds both. The checker is now `gek-lesson-check/3`, so drafts are checked again when the server next starts; released versions are not judged again |
| `lesson:sheet` could not be given the game | `--bundle <folder>`, as `lesson:check` has it. A sheet is not printed if the game is not the one the lesson names |
| The parent's printed guide leaves out the game's questions | **Proposed:** they stay off paper, because a child never meets them on paper. In L5b the parent's page of a lesson lists them with their answers, and the parent can play the preview there. Not built |
| A lesson's teaching notes are shared by all its versions | **Proposed, for Clapp's print tool:** notes named for a version are used for that version when they are there, and the shared ones otherwise. Nothing in the application reads these notes |
| One explanation serves a right answer and a third miss | It stays one. The host says which it is ("one way" or the child's own make-up, 5.3), so the explanation is written to be true after both |
| L5A-N1: a game folder whose names can be listed but not opened was said to have no manifest | It now says that the manifest cannot be opened, and why |
