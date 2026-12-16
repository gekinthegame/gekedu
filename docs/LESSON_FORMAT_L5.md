# Part L5: a connected game draws a lesson's questions

Design, 2026-12-16, by the builder (Claude). **Not reviewed and not built.** On that day the parent said yes, in the builder's session, to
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
| Lesson files | Can pin a game and hold game stages; the checker tests both. A lesson with a game cannot be released (`games_not_available` in `api/src/lessons.js`) |
| AG's games | Playable previews that make and mark their own questions. `assets/games/` has art and no game bundle. **No game follows the contract yet** |
| Lessons | None of the 29 lesson folders pins a game. Most math questions of Map 1 are `multi-field`, which a game cannot be sent |

So three people have work: the builder (this document), AG (section 6) and Clapp (section 7).

## 2. The first game and lesson

**Number Forge** (catalogue number 12, world Skybridge City), as NEW_PLAN.md says. Its task, building a number from hundreds, tens and
ones, is the `build-number` type, which already has its marking rule and tests.

A lesson has one standard (LF 3.2), and the preview mixes two. **Proposed: math M1-L02**, composing and decomposing in more than one
way (MA.2.NSO.1.2), because building 342 with at most two hundreds is that skill itself. M1-L01, reading and writing numbers, could follow with the
same game; it may claim only the reading and building part there, not writing (GC 9). Clapp decides this with the reviewer of the lesson.

## 3. Games in the library

**3.1 Coming in.** A folder is checked by `tools/check-bundle.mjs` and stored in one step from the very bytes that were checked, as lessons are
(F2-I2). States as for lessons: draft, released, withdrawn. The same id and version with other bytes is refused once it was released.
Engine files are stored once by their hash.

**3.2 Release.** The operator releases one exact version. The screen asks for one more thing: "I have played this version to its end." The preview
that leads to that is section 4. The server notes who said it and when, and refuses a release without it, or with a note about other
bytes. This is a person's word, not proof of playing, and the screen says so. Until a game is released, no lesson that uses it can be released or given to a child.

**3.3 Changing a game later.** LF 3.9 ties a lesson version to one exact game version. Taken alone, every change of a game would need a
new lesson version, every parent's approval again, and an empty worksheet, because worksheet answers belong to a lesson version. So:

- The lesson's pin stays, and is the first game version that lesson may use.
- The operator may release a later version of the **same** game as its **replacement for named lessons**, after playing it with each of them.
  The server refuses it if an item type or a role the lesson uses is missing.
- A sitting keeps the version it began with, to its end. A new sitting gets the replacement. A replacement can be taken back the same way.
- The lesson's questions, key, worksheet, approval and recorded work do not change.

A game can therefore be improved freely; a change of questions remains a new lesson version. This is an addition to GC 11 and needs the reviewer's
agreement.

**3.4 Withdrawal** stops new sittings. One that has begun may finish. The lesson stays usable with its worksheet and check.

## 4. Where a game is shown

- **Its own server address**, `127.0.0.1` with a port of its own, with the headers of GC 5 as the harness has them. It serves only stored, released
  bytes, and an unreleased version only under 4's preview.
- **A page of its own**, `play.html`, because the application's page allows no frames. The server sends it with a policy that names the one
  game page it may show. The frame rules, the private channel and the message checks are the harness's code, moved to where both use it; not a second copy.
- **Outside the frame, always:** Pause, Leave, sound, calm mode.
- **Preview.** The operator, and a parent before giving the lesson to a child, can play any version that is in the library. The questions are the
  lesson's; the server marks them in a sitting of its own kind that is thrown away and never touches a child's records. A game's preview
  of an unreleased version is served under an address that works for that sign-in only and for a short time. That address is the
  one thing here that is not public, and it holds no lesson content.
- **Not in this part:** a hosted address, the 3D map, races, rewards, race time.

## 5. A sitting

**5.1 Server records** (a migration of its own): the sitting (child, lesson version and its hash, stage, seed, game version and its hash, state); its
questions in order, dealt by the frozen method `gek-lesson-draw/1`; every try, in the shape the worksheet uses; help that was given; and the saved decoration.
All are tied to family and child as elsewhere.

**5.2 Who decides.** The server deals, marks, counts tries and ends the sitting. A question is finished when it is answered right, or after the third try;
then the right answer and its explanation are shown, as "reveal" in GC 7. Three is the builder's proposal. Time that ran out is not a try; the same
question comes again at the end, and after that without a clock.

**5.3 Asking twice changes nothing.** Starting, asking for the question, answering, asking for help and finishing can each be repeated after a lost reply with the same
result. The same attempt id with another value is refused and the first stands (GC 8.5).

**5.4 Two windows, another child, signing out.** One sitting of a stage is open per child. Every reply is checked against the child
shown now before it reaches the frame (GH-I1). "I'm done" ends the mount first and follows the sign-out rules in PARENT_IDLE_SIGN_OUT.md. A parent's preview
counts as use of the page only for presses the host sees or the game reports through the channel as an answer; animation does not.

**5.5 No connection.** The game pauses and keeps the committed answer. The worksheet can be used meanwhile.

**5.6 What it counts for.** Practice only. Finishing a game opens nothing and is needed for nothing: the worksheet and the mastery check are reachable without it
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
in the pieces' caps. The pin needs the hash of AG's manifest, so it is filled in last.

## 8. Order of work

| Part | Delivers | Can begin |
| --- | --- | --- |
| **L5a** | Games in the library: coming in, states, release with "played", replacement, withdrawal | After this design passes |
| **L5b** | The game server, `play.html`, preview for operator and parent, with the stand-in game | After L5a |
| **L5c** | Sittings of a child, marking, queue, what the parent sees | After L5b, and after the child's sign-out repair is merged |
| **L5d** | AG's Number Forge and Clapp's lesson together; the checks of GC 14 that need a real game (B13, B21) | When 6 and 7 are there |
| **The parent plays it** | The parent's yes or no. Only then a release | After L5d passes its review |

Each part is handed to its reviewer by itself. Until the last line, no child can reach a game; L5c is tested with invented families only.

## 9. Acceptance checks

| # | Check |
| --- | --- |
| G1 | A folder changed between check and store, a wrong hash, a missing engine, or other bytes for a released version: refused, nothing stored |
| G2 | Release without "played", or with "played" about other bytes: refused by the server, not only by the screen |
| G3 | A lesson with a game cannot be released, given or started while its game is a draft or withdrawn; its worksheet and check still work after a withdrawal |
| G4 | A replacement: an open sitting ends on the old version, the next one starts on the new one; worksheet answers and approvals are unchanged; one that lacks a needed type or role is refused; taking it back works |
| G5 | GC's B2, B3, B11, B14 and B15 again, against the application's own page and game server |
| G6 | GC's B16 and B17 against the real server and database: one attempt with one outcome, for the right child, after every kind of lost reply, reload, leaving, sign-out and change of child |
| G7 | Nothing sent to the frame or to a child's browser holds an answer, an explanation or the key before the question is finished |
| G8 | The same sitting is rebuilt with the same questions in the same order; fast and calm give the same |
| G9 | A preview leaves every record of every child as it was (compared in the database) |
| G10 | With no game, a broken game or no connection, the worksheet and the check are reached as today |
| G11 | Backup and restore keep every game version a sitting or a lesson uses, and verify it |
| G12 | Another family, another child, a parent without the lesson, and nobody signed in are refused on every new address |

Each protection is also removed once, and a named check must then fail.

## 10. Questions for the reviewer

1. Is the replacement in 3.3 sound, or should a changed game always mean a new lesson version?
2. Is a person's word enough for "played" (3.2), when the server could also require a finished preview sitting of those bytes? The builder leans to requiring both, from L5b on.
3. Three tries (5.2): right for `build-number`, where many make-ups are possible?
4. Is the short-lived address for unreleased games acceptable (section 4), or should previews be possible only on this computer until hosting is designed?
