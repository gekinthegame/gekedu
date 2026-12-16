# Sign-out of parents and the operator after a time without use

**Owner's word:** asked for on November 30; "yes start the auto parent sign out" on December 15, 2026.
**State:** design, revised after Chad's reviews of the design (room messages #693 and #699) and of the
first build (#791, #795, #796).

The parents' part was accepted on 2026-12-15 (room #871). Section 6 adds the operator.

## 1. What it is for

A parent signs in, is called away, and a child picks up the computer. Today the parent's screen stays
open for up to 8 hours. With this slice it closes by itself after a time without use, and the server
ends the sign-in too, so going back to the parent's page asks for the passkey.

It does not help in the first minutes after the parent walks away. "Sign out" stays the sure way.

## 2. The rule

| Item | Choice |
|---|---|
| Time without use | **15 minutes.** A setting, `PARENT_IDLE_SECONDS`, so it can be changed without changing code; at least 10 seconds. Below, "the set time" |
| Warning | In the last minute (or the last half of a set time under two minutes) a box says "Are you still there?", when the sign-out comes, with **Stay signed in** and **Sign out now** |
| After the time | The screen is cleared at once and says why, with a button to sign in again |
| The 8-hour limit | Unchanged. Use never extends a sign-in past it |
| Who | Parents and, by the parent's decision of 2026-12-15, the operator (section 6). Children and the 15-minute recovery sign-ins keep the rules they have |

15 minutes and 1 minute were agreed by the parent on 2026-12-15: long enough to read a lesson without touching anything, short
enough to matter. The owner may set other numbers.

## 3. What counts as use

On a grown-up's screen of the parent: pressing a key, a press or touch, turning the wheel, and dragging
a finger, also over a print page in its frame.

These do **not** count:
- **Moving the mouse,** which a bumped desk can do, and **the page moving by itself:** a scroll made by
  the browser or the program is not a person. Dragging the scroll bar alone may not be seen; the warning
  covers that.
- **Anything on a child's page.** The parent's sign-in may still be in the browser while a child picks
  a name; a child's taps must never keep it alive.
- **Requests by themselves.** Opening a page, or the browser restoring its tabs, is not proof of a
  person. Only the page's own "in use" message and signing in move the time on.
- **Anything done while the warning shows,** except its **Stay signed in** button.
- **A press or key that arrives after the time is up,** for example the first one after the computer
  wakes. It finds the parent signed out, and does nothing else.

## 4. The server decides

Migration `0011_session_active.sql` adds one column, `session.active_at`, which may be empty. Empty
means "since it was created", which is what rows from before the upgrade get. The earlier program
refuses to start on an upgraded database, as after every migration; going back means the backup that
the upgrade keeps.

- **Ended by the server.** A parent's sign-in is refused, as if it did not exist, when its last use is
  as old as the set time or older. This is checked in the one place every request is resolved, so no route can
  miss it. A page that is closed, broken or altered changes nothing.
- **In use:** `POST /api/parent/active { session }`. It names the sign-in it means, like sign-out
  does; if another is in force it is refused (`409 different_sign_in`) and moves nothing. The write is
  one statement that requires the sign-in to be a parent's and still alive, by both limits, at that
  moment: an ended sign-in can never be brought back. Time never moves backwards. "That moment" is
  read from the clock when the statement is made, not when the request came in, since a request can be
  held up in between. And whoever finds a sign-in ended removes it before saying so: once it has been
  refused, no message that was let in earlier can lengthen it.
- **What a page is told:** `GET /api/session` gains `idle: { limitMs, leftMs, endsInMs }` for a parent,
  and `null` for everyone else. `leftMs` is what is left by **both** limits; `endsInMs` is what is left
  of the 8 hours. The three replies that make a parent's sign-in (sign-up, sign-in, finished recovery)
  and the "in use" reply carry `sessionId` and `idle` too. Times are lengths, not clock times, so a
  wrong clock on the computer does not matter.
- **Housekeeping** removes parents' sign-ins that ended this way. Sign-ins that lapse are not recorded,
  as today for the 8-hour limit.

A request the server has already accepted is finished, even if the time runs out while it works.

## 5. The page

A new file, `site/js/idle.js`, watches while a parent's screen is showing: the home screen, everything
opened from it, and the screen that shows a new recovery code.

1. **The page keeps the time the server gave it,** counted from when it *sent* the request, so it
   never believes in more time than the server does. Use that the server has not yet confirmed is only
   waiting; it does not lengthen anything.
2. **Telling the server.** The first use is sent at once, and after that at most once a minute (a fifth
   of the set time, if that is shorter); a use in between is sent when that interval is over. Waiting use is forgotten, not sent, when the warning
   opens, when the time is up, when the sign-in changes, when the screen is no longer a parent's, and
   when it is more than one and a quarter of that interval old, as after sleep.
3. **All tabs share the confirmed time,** in browser storage as `gek_parent_until_v1 { session, until }`:
   an opaque id and a time, no name. A tab takes a later time from there only for its own sign-in and
   never more than the limit from now. Use in one tab closes the warning in the others.
4. **When the time is up the page only clears itself.** It drops work still waiting for a reply (the
   existing rule for late replies), forgets the chosen child and says why. **It sends nothing:** the
   server ends the sign-in by its own clock at the same moment or just after. So a tab that knows less
   than another, for example because storage is refused, can clear only its own screen and can never
   sign out a parent who is busy elsewhere; its button then leads straight back in. No reply of ours
   can arrive late and disturb whoever signs in next.
5. **A cleared screen is a lock.** The server may have lengthened the sign-in while its answer was lost,
   and would then still take the old cookie for up to the set time. So the page also notes, in browser
   storage, which sign-in it cleared (`gek_parent_cleared_v1 { session }`). If that sign-in turns out
   to be alive, on **Sign in again**, a reload or in another tab, the page ends it and asks for the
   passkey; until the server can be told, nothing of the family is shown. Tabs that share the time
   clear together. One case is left: a second tab's use was on its way to the server when the first tab
   reached the limit and cleared itself. When the server confirms that use, the second tab takes the
   note away, so neither its own reload nor the first tab's button ends a sign-in that is in use. Until
   then the first tab's button must not end it either: each tab that shows a parent's screen holds a
   lock of the browser named after the sign-in (Web Locks; given up by the browser when a tab closes).
   If another tab holds it, the first asks for the passkey and leaves the sign-in alone; when the note
   is taken away it opens by itself. If none does, the sign-in is ended. The second tab reloaded before
   its answer came has no confirmed time left and no screen to keep, so it is treated like the first:
   the passkey. A tab that has itself been cleared never takes the note away. Where storage is refused there is no
   such note: then a lost answer leaves a way back in until the server's own limit, which is at most
   one full idle time (`PARENT_IDLE_SECONDS`) after the server took that last use. The cleared
   page says "This page was closed" and what it cleared, not that the parent is signed out: that is the
   server's to decide.
6. **Sleep and hidden tabs.** Timers stop in sleep and run slowly in hidden tabs, so the time is also
   checked when the page becomes visible, gets the focus or is restored, and before any press or key is
   acted on. The old screen may be visible for an instant on waking, before the browser lets the page act.
7. **No connection.** The time the server gave runs out and the screen is cleared, also if the parent
   was using it: without the server the page cannot know that the sign-in still holds.
8. **The computer's clock is moved back.** The page counts by a clock of its own that moves on by
   whichever moved further, the computer's clock or the browser's running clock (which may stand still
   in sleep). So setting the clock back lengthens nothing on an open page. A page opened after that, beside an
   older one, may take over the older one's time and close late by as much as the clock was moved, at
   most the set time. The server does not.
9. **Replies that come when the time is already up** draw nothing: not the parent's page, and not a new
   recovery code (a new family, a finished recovery, a replaced code). Such a code exists all the same, so the
   cleared page speaks of it, and its button leads to signing in, also from the page for new families.
10. **A sign-out that is over late.** Every tab is told twice that the sign-in changes, before a sign-out
   is sent and when it is over. If someone has signed in between the two, the second word would clear the
   newcomer's page. A sign-out therefore names its sign-in, and if another change was announced
   meanwhile, only tabs still showing the one that ended are cleared. The operator's sign-out
   names its sign-in too.

**The warning** is an `alertdialog`. It says how long is left when it opens and is not read out every
second. The focus goes to its heading, not to a button, so a key that is being held or typed answers
nothing, and presses in the first half second are not taken. What is behind it cannot be reached.
**Stay signed in** asks the server and closes the box only when the server has agreed; if that fails
the box says so and stays. The focus then goes back to where it was. If it is the 8 hours that are
running out, the box says that instead and offers no Stay button, since nothing can lengthen them.
**Sign out now** is the ordinary sign-out.

**What is lost.** Anything typed and not sent, such as a child's name. If a new recovery code was on the
screen, it is gone from the screen and still valid; the sign-out screen says in that case that a parent
who had not written it down can make a new one after signing in.

**A fault found on the way** (Chad, room message #693), in today's program: a sign-out's reply removes
the cookie. If it arrives late, after the next person has signed in, it removes *their* cookie. The
sign-in it meant is already gone from the server, so the reply need not touch the cookie at all. This is
corrected in a commit of its own.

**A screen that is left goes at once** (audit findings OI-1 to OI-3). When a grown-up goes to another kind of page
or signs out, the page first shows only "One moment…" and then asks the server who is signed in. That answer can
be slow, and until it came the old screen used to stay without anything counting its time.

The same is done when a child presses "I'm done" (room #914). The child's name and lessons go at the tap, before what is
waiting is sent, so that nothing on the page can be used meanwhile (findings CD-1 and CD-2: another screen opened in
between made the page drop the sign-out or its answer). Back, Forward and other addresses wait for the end of it. Only
the sign-in of the tap is ended, forgotten in storage and cleared from the page.

**The note "signed out here"** is written at the tap, before anything is waited for, so that a reload or a closed window
cannot undo it. It takes the place of the remembered child and is shorter than that, so it also fits when the browser's
storage is full. If that is refused a note of its own is tried, and then one in the storage of this window only, which
survives a reload but not a new window. It goes when the server has ended the sign-in, and stays while the server
cannot be reached, answers with an error, or the browser cannot forget the child. If no note can be written and the
server does not end the sign-in either, the page comes back, or the one of the address chosen meanwhile opens, and it is
said there. As long as the child is still remembered with no note that every window sees, every screen says that the
lesson is still on this computer and to get a grown-up, also after a reload if there is a note for this window: another window,
or with no note at all a reload, can offer the lesson while there is no server.

**The place of the remembered child is never emptied on the word of an old answer** (CD-3R3c). Windows see each other's storage a
little late, and an answer "nobody is signed in" can be older than a sign-in made elsewhere. So the note in that place stays
until the next sign-in is written over it; each start tells the server once more, which changes nothing. Such a sign-out names
its sign-in and can end no other, so it is told only to pages that show that one: a grown-up at work in another window is not
disturbed, also by "I'm done" on a child's page that was still open (CD-4R4). A note from before sign-ins had names ends the
child signed in by then, never a parent, and goes after that. If what is kept of the child itself does not
name the sign-in, "I'm done" first asks the server who is here, before it waits for anything else, and ends that child's
sign-in by its name; if a grown-up, another child or nobody is here by then, it ends nothing (CD-4R5). The name is noted at once,
beside the note without one, so that a lost sign-out is told again about that one only. If storage refuses that, the page itself knows it until it is closed. The note without a name says which child it
was: if the question itself was lost, no other child is signed out for it. One case cannot be told apart: the same child signs in
again, in a window that has not stored it, before the server was ever asked successfully. Then the newer one is ended, and the child
taps the pictures once more; waiting answers stay. If a
child is still remembered there when the server says that nobody is signed in, a note is written beside it, and the next start
takes the child away. A page that starts handles every note it finds.

**A page that starts** and finds a note first forgets that sign-in, and only then tells the server, so that a failed or
offline start has nothing to keep going with. A page also never goes on with a sign-in it has ended itself, whatever
storage still holds.

**After a sign-out, any child the server or storage names is a newer sign-in** (CD-3), also the same child, and also if
storage does not have it yet. The page says that someone else is signed in and waits for "Continue"; until then it
stores nothing and sends no waiting answer. This holds from the tap on, whatever becomes of the sign-out, and through Back,
Forward and other addresses (CD-3R3a). The window where the new child taps the pictures is not disturbed by "Continue" pressed
elsewhere before it has its answer: it waits for the answer, and asks only if another sign-in is kept by then (CD-3R3b). Any other starting page does the same if the remembered sign-in changes
before its first screen.

**A late answer never opens a sign-in that was signed out of meanwhile** (CD-3R4). Another window can learn of a new sign-in first, go on
with it and press "I'm done", all before the window where the pictures were tapped has its answer. That window compares: if
this browser noted any sign-out since the tap, other than of sign-ins known at the tap, the answer opens nothing and the page asks who is here
again. It remembers such notes also when they are gone again. An answer to a starting page's first question is held to the
same rule for its own sign-in, and the server is told that it is over.

A child's page still has no time limit.

## 6. The operator

The operator can turn family sign-up on and release or withdraw lessons, so a page left open matters as
much as a parent's. It follows sections 2 to 5 word for word, with the same code and the same setting;
where they say "parent", read "operator". Only this is its own:

- **In use:** `POST /api/operator/active { session }`, with the operator's own cookie. A browser can hold a
  parent's and the operator's sign-in at once. Each has its own time, and use of one never lengthens the
  other.
- **What a page is told:** `GET /api/session` gains `operatorSessionId`, and `operatorIdle` while the
  operator is signed in. The replies of setting up, signing in and a finished recovery carry `sessionId`
  and `idle`.
- **Notes in the browser** are separate: `gek_operator_until_v1` and `gek_operator_cleared_v1`.
- **After the time** the button leads to the operator's sign-in. A new operator recovery code that came
  too late or was on the screen is spoken of in the same way.
- **No new migration:** the column of 0011 serves. A sign-in from before counts from when it was made.

As before, a sign-in or sign-out of any kind clears the other grown-ups' pages in that browser with "The
sign-in on this computer changed". Being cleared for want of use is not one: it disturbs nobody.

## 6a. Not in this slice

A choice of time for
each family. A quick lock that keeps the parent's place. Any change to children's sign-ins, where
leaving work for a while is normal. The warning's final look is AG's; it is built plain here.

## 7. Checks

"Clock" means the test's own clock, moved by hand, with no waiting.

| Check | What must be true | How |
|---|---|---|
| I1 | A parent's sign-in works just before 15 minutes without use and is refused at 15 minutes, on **every** parent route, taken from the written route list | unit, clock |
| I2 | "In use" moves the limit on; it never passes the 8-hour limit; it cannot bring back an ended sign-in, also when two arrive together; the time left is cut by both limits; time does not go backwards | unit, clock |
| I20 | A message let in before the limit and written after it lengthens nothing; a sign-in once refused for want of use, whether by another request or by such a message itself, is removed and never seen alive again | unit, clock |
| I21 | The server lengthened the sign-in but its answer was lost: the screen is cleared, and neither the button nor a reload goes back in without the passkey | Chrome |
| I22 | One tab is cleared while the server is still answering another tab's use: the busy tab stays signed in, also after a reload, and the first tab's button leads back in | Chrome |
| I23 | Storage refused and an answer lost: the cleared tab shows nothing, the way back lasts until the server's limit and no longer | Chrome |
| I24 | The time is up before the reply is there: the parent's page, a new family, a replaced code and a finished recovery draw nothing; a code that was made is spoken of | Chrome |
| I25 | The cleared tab's button before the busy tab has its answer: the passkey is asked for, the busy tab and what is typed there stay, and the first tab opens when the answer comes; with the busy tab closed the sign-in is ended | Chrome |
| I26 | A sign-out over only after a fresh sign-in leaves the fresh page and its draft; a tab still showing the ended one is cleared; an ordinary sign-out still clears every tab | Chrome |
| I27 | The cleared page does not say that the parent is signed out | Chrome |
| I28 | The clock set back on an open page lengthens nothing; the shortest set time (10 s) leaves a warning that can be answered, a shorter one is refused at the start | Chrome, unit |
| I3 | Parent requests without "in use", and `GET /api/session`, do not move the limit | unit, clock |
| I4 | "In use" that names another sign-in is refused and moves neither; a child, the operator, a recovery sign-in and a visitor are refused | unit, route list |
| I5 | A child's and a recovery sign-in last exactly as long as before | unit, clock |
| I6 | The upgrade keeps every earlier row; a sign-in from before it ends by its creation time; a backup is kept | upgrade test |
| I7 | `idle` is given to parents only and names nobody; the setting is checked like the others | unit |
| I8 | The warning comes in the last minute; "Stay signed in" keeps the screen and what was typed; "Sign out now" signs out; a key held from before, a key or a press elsewhere does not answer it; with the 8 hours running out it offers no Stay | Chrome, short limits |
| I9 | At the limit the screen is cleared and the reason shown, nothing is sent, and the server refuses the old sign-in; time is counted from the sending of a request whose reply is slow | Chrome |
| I10 | Two tabs: use in one keeps the other and closes its warning; at the limit both are cleared; a tab that cannot see the other's use clears itself and does not end the other's sign-in; a different parent who signed in meanwhile is not disturbed | Chrome |
| I11 | A jump in time with the timers stopped (sleep): the first press finds the parent signed out and does not act on what it pressed; use from before the sleep is not sent | Chrome |
| I12 | No connection: Stay signed in says it failed and the box stays; at the limit the screen is cleared | Chrome |
| I13 | A reply that comes after the limit draws nothing | Chrome |
| I14 | Presses on a child's page do not keep the parent signed in; a child's lesson is never interrupted by this | Chrome |
| I15 | Turning the wheel over a print page counts as use; moving the mouse, and a scroll made by the program, do not | Chrome |
| I16 | The warning at 320 px with doubled text: both buttons reachable, focus held and given back | Chrome |
| I19 | A sign-out reply held back until the next person has signed in does not sign that person out | unit, Chrome |
| O1 | The operator's sign-in works just before 15 minutes without use and is refused at 15 minutes on every operator route of the route list | unit, clock |
| O2 | Use moves it on, never past 8 hours; asking for pages does not; use at the limit is refused and the sign-in removed | unit, clock |
| O3 | A parent's use does not lengthen the operator's sign-in, nor the other way round, also in one browser | unit, clock |
| O4 | The replies that sign the operator in say the time; a recovery sign-in keeps its own rule and is told none | unit, clock |
| O5 | A sign-in from before the upgrade ends by the time it was made; ended ones are cleared away; a named sign-out ends only that one | unit, clock |
| O6 | A new or replaced operator code that comes too late is not drawn but spoken of; the button leads to the operator's sign-in | Chrome |
| O7 | The warning, Stay signed in and Sign out now work for the operator; use is told as the operator's | Chrome |
| O8 | At the limit the page is cleared, nothing is sent, the server refuses; after a lost answer the passkey is asked for | Chrome |
| O9 | An operator's sign-out over only after a fresh sign-in leaves the fresh page | Chrome |
| I28, O11 | Leaving a grown-up's page for another kind of page, "Sign out now" and Sign out each take the screen away at once, a new code included, also while the server is slow to say what comes next; going on within the same kind of page keeps the time running (OI-1 to OI-3) | Chrome |
| C1, C2, C3 | "I'm done": the child's page goes at once though the next answer is slow, after the server confirmed and after only this computer noted it; if neither worked it stays and says so (`child-done.e2e.mjs`) | Chrome |
| C4, C8 | While the last answer, the sign-out or its reply is slow, nothing is left to press and Back or another address draws nothing; the sign-out ends and the answer is saved once. If it fails, the new address opens and says so (`child-done.e2e.mjs`) | Chrome |
| C5, C6 | A reload on the way does not undo "I'm done", and the waiting answer is sent at the next sign-in; after a failed sign-out the page works again | Chrome |
| C7, C9 | Someone signed in since, also the same child, in a window this one was or was not told of: their sign-in, storage and page are left alone; the old window waits for "Continue" | Chrome |
| C11 | A reload on the way and then no server, at once or after the sign-in was ended: "You are signed out", nothing to keep going with, also after another reload, and if the browser refuses to forget the child; the waiting answer is sent at its owner's next sign-in | Chrome |
| C12 | A reload on the way, and someone signs in in another window while the repeated sign-out or the next question is slow or lost: "Continue" is asked first, the newer sign-in and the waiting answer are kept, also if it was there before the page started; the note of a later sign-out stays | Chrome |
| C13 | Only a note for this window, or none, can be written: nothing to keep going with here, also after a reload if there is a note, and every screen says that the lesson is still on this computer, as long as it is so, also after a reload or "Try again"; a window opened later offers it only while there is no server | Chrome |
| C15 | The browser's storage is really full and the page is reloaded during the last answer: the child stays signed out, online and offline. The server answers the sign-out with an error: signed out here, told again at the next start, and a newer sign-in waits for "Continue" | Chrome |
| C14 | After a sign-out, also one finished by a reload, the server knows of a newer sign-in that storage does not have yet: "Continue" is asked first, nothing is stored and no waiting answer is sent before it. The signing-in window opens by itself whether "Continue" comes before or after its answer; if a third window signed someone else in, it asks | Chrome |
| C16 | The answer to the pictures is late, and meanwhile the child went on in another window and pressed "I'm done", with or without a server on either side, with the first or only the second note: nothing opens, nothing is stored or sent, also after a reload; the waiting answer is sent once at the next sign-in. The same for a newer sign-in that was signed out of, and for a starting page's first question | Chrome |
| C17 | A child's sign-out, now or told once more at every start, also if it is lost: the parent's or the operator's page in another window stays with what was typed, and only the ended sign-in is spoken of | Chrome |
| C18 | What is kept of the child does not name the sign-in, and the page opened without a server: "I'm done" leaves a parent's and the operator's page alone, ends the child's own sign-in, and keeps its protections when the question or the sign-out is lost, also after a reload. A newer sign-in stays, except one of the same child made before the server could be asked | Chrome |
| C10 | The page was made to ask again who is here meanwhile: the child is still signed out | Chrome |
| O10 | A parent and the operator in one browser: one is cleared, the other stays | Chrome |
| I17 | With each rule above taken out of the code, a test fails | removals tool |
| I18 | The whole unit and browser suites, scope and publish checks pass; scanner 90 or more for each scope | suites |

## 8. Order of work

The server with I1 to I7 first, then the page with I8 to I16, then removals and the full run. One
handoff at the end, with the attempts kept.
