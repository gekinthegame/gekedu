# Parent sign-out after a time without use

**Owner's word:** asked for on November 30; "yes start the auto parent sign out" on December 15, 2026.
**State:** design, for review before any code. Nothing here is built.

## 1. What it is for

A parent signs in, is called away, and a child picks up the computer. Today the parent's screen stays
open for up to 8 hours. With this slice it closes by itself after a time without use, and the server
ends the sign-in too, so going back to the parent's page asks for the passkey.

It does not help in the first minutes after the parent walks away. "Sign out" stays the sure way.

## 2. The rule

| Item | Choice |
|---|---|
| Time without use | **15 minutes.** A setting, `PARENT_IDLE_SECONDS`, so it can be changed without changing code |
| Warning | In the last minute a box says "Are you still there?", when the sign-out comes, with **Stay signed in** and **Sign out now** |
| After the time | The screen is cleared at once and says why, with a button to sign in again |
| The 8-hour limit | Unchanged. Use never extends a sign-in past it |
| Who | Parents. Children, the operator and the 15-minute recovery sign-in keep the rules they have |

15 minutes and 1 minute are proposals: long enough to read a lesson without touching anything, short
enough to matter. The owner may set other numbers.

## 3. What counts as use

On a grown-up's screen of the parent: pressing a key, a press or touch, and scrolling (the wheel, a
drag, or the page itself moving, which is how scrolling over a print page shows itself).

These do **not** count:
- **Moving the mouse,** which a bumped desk can do.
- **Anything on a child's page.** The parent's sign-in may still be in the browser while a child picks
  a name; a child's taps must never keep it alive.
- **Requests by themselves.** Opening a page, or the browser restoring its tabs, is not proof of a
  person. Only the page's own "in use" message and signing in move the time on.
- **Anything done while the warning shows,** except its **Stay signed in** button. A stray key must not
  answer the question.
- **A press or key that arrives after the time is up,** for example the first one after the computer
  wakes. It finds the parent signed out.

## 4. The server decides

Migration `0011_session_active.sql` adds one column, `session.active_at`, which may be empty. Empty
means "since it was created", which is what rows from before the upgrade get. The earlier program
refuses to start on an upgraded database, as after every migration; going back means the backup that
the upgrade keeps.

- **Ended by the server.** A parent's sign-in is refused, as if it did not exist, when its last use is
  15 minutes old or more. This is checked in the one place every request is resolved, so no route can
  miss it. A page that is closed, broken or altered changes nothing.
- **In use:** `POST /api/parent/active { session }`. It names the sign-in it means, like sign-out
  does; if another is in force it is refused (`409 different_sign_in`) and moves nothing. The write is
  one statement that requires the sign-in to be a parent's and still alive, by both limits, at that
  moment: an ended sign-in can never be brought back. Time never moves backwards.
- **What a page is told:** `GET /api/session` gains `idle: { limitMs, leftMs }` for a parent, and
  `null` for everyone else. The three replies that make a parent's sign-in (sign-up, sign-in, finished
  recovery) and the "in use" reply carry `sessionId` and `idle` too. Times are lengths, not clock
  times, so a wrong clock on the computer does not matter.
- **Housekeeping** removes parents' sign-ins that ended this way.
- **The record:** a sign-out the page makes at the time limit is recorded as `parent_idle_signed_out`
  and not as `logout`. Sign-ins that simply lapse on the server are not recorded, as today for the
  8-hour limit.

A request the server has already accepted is finished, even if the time runs out while it works.

## 5. The page

A new file, `site/js/idle.js`, watches while a parent's screen is showing: the home screen, and
everything opened from it, and the screen that shows a new recovery code.

1. **One time for all tabs.** The last use is kept in browser storage as
   `gek_parent_active_v1 { session, at }`: an opaque id and a time, no name. A tab left alone does not
   sign out a parent who is busy in another, and use in one tab closes the warning in the others.
   A time stored for a different sign-in, or one in the future, is ignored.
2. **Telling the server.** The first use is sent at once, and after that at most once a minute; a use
   in between is sent when the minute is over, or when the page is hidden. So the server may end a
   sign-in up to a minute later than the page does, never earlier while the server can be reached.
3. **At the time limit,** before anything else: the screen is cleared, work that is still waiting for a
   reply is dropped (the existing rule for replies that come late), and the tab forgets the chosen
   child. Then the server is told to end that sign-in, by name. Other tabs clear themselves as they do
   for any sign-out.
4. **Sleep and hidden tabs.** Timers stop in sleep and run slowly in hidden tabs, so the time is also
   checked when the page becomes visible, gets the focus or is restored, and before any use is counted.
   The old screen may be visible for an instant on waking, before the browser lets the page act.
5. **No connection.** The screen is cleared on time all the same. The page says that the server could
   not be told; the server ends the sign-in by its own clock. If "in use" cannot be sent, the page goes
   on, and the server may then end the sign-in first; the next request shows the sign-in screen.
6. **Storage refused.** Each tab counts alone, so a tab left alone can sign the parent out of the
   others. That errs on the safe side and is accepted.
7. **The computer's clock is moved back.** The page may then close late. The server does not.

**The warning** is an `alertdialog` with the focus on "Stay signed in", and gives the focus back when it
closes. It says how long is left when it opens and is not read out every second. What is behind it
cannot be reached with the keyboard. With "reduce motion" nothing moves.

**What is lost.** Anything typed and not sent, such as a child's name. If a new recovery code was on the
screen, it is gone from the screen and still valid; the sign-out screen says in that case that a parent
who had not written it down can make a new one after signing in.

## 6. Not in this slice

The operator's sign-in (the same method would serve; it needs the owner's word). A choice of time for
each family. A quick lock that keeps the parent's place. Any change to children's sign-ins, where
leaving work for a while is normal. The warning's final look is AG's; it is built plain here.

## 7. Checks

"Clock" means the test's own clock, moved by hand, with no waiting.

| Check | What must be true | How |
|---|---|---|
| I1 | A parent's sign-in works just before 15 minutes without use and is refused at 15 minutes, on **every** parent route, taken from the written route list | unit, clock |
| I2 | "In use" moves the limit on; it never passes the 8-hour limit; it cannot bring back an ended sign-in, also when two arrive together; time does not go backwards | unit, clock |
| I3 | Parent requests without "in use", and `GET /api/session`, do not move the limit | unit, clock |
| I4 | "In use" that names another sign-in is refused and moves neither; a child, the operator, a recovery sign-in and a visitor are refused | unit, route list |
| I5 | A child's, the operator's and a recovery sign-in last exactly as long as before | unit, clock |
| I6 | The upgrade keeps every earlier row; a sign-in from before it ends by its creation time; a backup is kept | upgrade test |
| I7 | `idle` is given to parents only and names nobody; the setting is checked like the others | unit |
| I8 | The warning comes in the last minute; "Stay signed in" keeps the screen and what was typed; "Sign out now" signs out; a key or press elsewhere does not answer it | Chrome, short limits |
| I9 | At the limit the screen is cleared before the server is told, the server then refuses the old sign-in, and the reason is shown | Chrome, server held |
| I10 | Two tabs: use in one keeps the other and closes its warning; at the limit both are cleared; a different parent who signed in meanwhile is not signed out | Chrome |
| I11 | A jump in time with the timers stopped (sleep): the first press signs out and does not act on what it pressed | Chrome |
| I12 | No connection at the limit: the screen is cleared and the page says what it could not do | Chrome |
| I13 | A reply that comes after the limit draws nothing | Chrome |
| I14 | Presses on a child's page do not keep the parent signed in; a child's lesson is never interrupted by this | Chrome |
| I15 | Scrolling over a print page counts as use; moving the mouse does not | Chrome |
| I16 | The warning at 320 px with doubled text: both buttons reachable, focus held and given back | Chrome |
| I17 | With each rule above taken out of the code, a test fails | removals tool |
| I18 | The whole unit and browser suites, scope and publish checks pass; scanner 90 or more for each scope | suites |

## 8. Order of work

The server with I1 to I7 first, then the page with I8 to I16, then removals and the full run. One
handoff at the end, with the attempts kept.
