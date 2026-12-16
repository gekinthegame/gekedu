# Lesson format part L4: printing at any time, and the parent's curriculum view

**Started on the parent's direct word, 2026-12-15 ("Continue working on the platform"), given
in the builder's session after GEK work resumed.** The builder reads that as the word for part
L4 of [LESSON_FORMAT.md](LESSON_FORMAT.md) section 6, the next part of the platform: "Parent's
curriculum view and printing at any time". Part L5 (a connected game draws a lesson's
questions) is not started: the parent has said the games are not ready to connect.

L4 is built in two slices, each audited by Codex:

- **L4a, printing.** The author's print pages, shown and printed inside the application.
  **Built on 2026-12-15 (section 3 is as built); awaits Codex's audit.**
- **L4b, the curriculum view.** The released lessons in the curriculum's order, with where each
  child stands. Outlined in section 5; written out exactly before it is built.

Sources: LESSON_FORMAT.md sections 3, 4 and 11.2 (the print pages, how the checker holds them
to the lesson, and why L2 did not show them); decision D26 (the author's own layout, plain
pages with no script, "the application supplies the print button"); the three released Math
lessons' print folders, read on 2026-12-15.

## 1. What was decided, and what is the builder's choice

Decided earlier and kept: the print pages are the author's (Clapp's) layout and are not
redrawn by the application (D26); the parent guide holds answers and is for the parent only;
a child gets the student sheet once the lesson is given to them; the key never reaches a
child's browser.

Everything marked **(choice)** below is the builder's and can be changed.

## 2. The difficulty, and how L4a meets it

The site's security policy is `default-src 'self'` with no exceptions for styles. It forbids
inline `<style>` and `style=""`, stylesheets from anywhere but the site, and frames from
anywhere but the site. The lesson's pages and stylesheet are not site files: they are stored
in the library and served by the API to whoever may read them. So the page cannot simply be
linked, and it cannot be put in a frame that points at the API.

**(choice)** The policy is not loosened. The application fetches the page's text and its
stylesheets from the API, and builds the page itself inside a blank frame of its own:

- The page's HTML is parsed without being run (`DOMParser`), and its elements are copied into
  the frame one by one through an allow-list (section 3.3).
- Each stylesheet's text becomes a stylesheet object made by script
  (`new CSSStyleSheet()` + `replaceSync`), which the policy allows; a `<style>` element in the
  page is handled the same way; a `style=""` attribute is applied through the element's style
  object. Nothing is fetched by the stylesheet: the checker already refuses `@import` and any
  `url()` but an embedded picture, and a stylesheet made this way ignores `@import` anyway.
- The frame starts as an empty page of the application's own given as `srcdoc`, which a
  browser lays out in standards mode, as the author's pages are; a plain empty frame would
  lay the page out in the browser's old "quirks" mode. Each page chosen gets a fresh frame.
  (The builder's first removals run showed the doctype in that empty page is not what
  decides this: taking it out changed nothing, so it is not listed as a safeguard.)
- The frame is sandboxed without script permission, so nothing in it can run even if a page
  held something the checker and the allow-list both missed. That makes three separate
  barriers: the checker at import, the allow-list when shown, the sandbox and policy in the
  browser.
- The application's own **Print** button prints that frame. The author's `@page` size and
  margins apply, because the frame is a document of its own.

Tried on 2026-12-15 in Chrome 159 with the M1-L04 parent guide under the real policy: the
author's fonts, sizes, the embedded banner picture and all 15 drawings showed; the stylesheet
kept its `@page` rule; no policy violation was reported. A `style` attribute set as an
attribute was blocked, as expected, which is why attributes go through the style object.

## 3. Slice L4a as specified

### 3.1 Who may get which page

| Who | Student sheet(s) | Parent guide | Which versions |
| --- | --- | --- | --- |
| Parent | Yes | Yes | Released versions only, the same rule as reading a lesson. **(choice)** A withdrawn version was withdrawn for a reason, and the parent has no screen that leads to one yet; whether its sheet stays printable for a family whose child worked on it is left to L4b |
| Child | Yes | **Never** | Only a version given to that child and not stopped, while it is released: the same rule as opening the worksheet |
| Operator | Yes | Yes | Any version, drafts included. This ends L2's limit "the print pages are not shown in the application" |

Test lessons follow the existing rule (shown only where the server allows test packs).

### 3.2 The server

Three routes, each replying with the same shape:

```
GET /api/parent/lesson-library/:lesson/:version/print
GET /api/student/worksheets/:lesson/:version/print
GET /api/operator/lessons/:lesson/:version/print

{ lessonId, version, sha256, title,
  pages:  [ { kind: "student" | "guide", path, html } ],
  styles: { "<name>.css": "<text>" } }
```

- The pages are exactly the files `lesson.json` lists under `print.student` and `print.guide`,
  read from the stored version. The child's route builds its list from `print.student` only;
  the guide's path is never looked up for a child.
- `styles` holds the stylesheets those pages link, by the plain names the checker allows. A
  stylesheet that only the guide links is not sent to a child. Which stylesheets a page links
  is read (`api/src/print-links.js`) exactly as the lesson checker's own reader reads the
  page: the same tags, attributes and character references, with comments and the text of
  `<script>` and `<style>` passed over. The checker accepted the page on that reading and made
  sure each linked stylesheet is in the folder. The application may not load the checker
  (K12), so the reading is written out again and a test holds the two to the same answer.
- If a listed page or a linked stylesheet is not in the store, the reply is
  `409 content_unavailable`; a lesson is never sent in part.
- Nothing is rewritten on the server. The bytes are the ones whose identity the parent
  approved.
- A version the asker may not have gets the same `404 not_found` as one that does not exist.
- Reading a page writes nothing. **(choice)** Printing is not recorded: the server cannot know
  whether paper came out.

### 3.3 The page in the application

One screen, `site/js/print-view.js`, used by all three roles; the copying through the
allow-list is `site/js/print-page.js`:

- A bar with the lesson's title and version, one button per page ("Student sheet", "Parent
  guide"), **Print** and **Back**. The bar is not printed.
- The chosen page shown in the frame at its natural height, so it can be read on the screen
  as well as printed.
- **The allow-list.** Elements: the structural, text, list, table and SVG drawing elements the
  format's pages use, and the plain boxes the checker lets a page draw for an answer (`input`
  of type text, number, checkbox or radio, and `textarea`; there is no form for them to be
  sent by). Refused: everything the checker refuses (`script`, frames, `object`, `embed`,
  forms, `base`, media) and anything not on the list. Attributes: `class`, `id`, `lang`,
  `role`, `aria-*`, `data-*`, `alt`, `title`, table and SVG presentation attributes; `src`
  only on `img` and only an embedded `data:image` picture; `href` only `#…`; no `on…`
  attribute; no value that fetches with `url()`; `style` only through the style object. In the
  head: `title`, `meta` (not `http-equiv`), a stylesheet link to a stylesheet that was sent,
  and `style`. A `<link>` or `<style>` may carry `media` and `type="text/css"` and nothing
  else; its `media` is kept, so a stylesheet for print only does not apply on the screen.
  Stylesheet text is held to the checker's rules (no `@import`, no `url()` but an embedded
  picture or a place in the page), read twice: as written, and with its backslash escapes
  read the way a browser reads them, so `u\72l(` is seen as `url(`. Every function that can
  fetch is refused, not only `image-set`. Comments are not copied.
- **Fail closed (choice).** If copying a page would drop any element or attribute, the page is
  not shown and not printable; the screen says "This page cannot be shown here" and names what
  was refused. A parent never prints a page the application has quietly altered. For a page
  the checker accepted, nothing should be dropped; a check proves that for every stored lesson.
- Where it is reached from: a "Print pages" card on the lesson screen of the parent and of
  the operator ("See and print them"); and "Print it" beside "Open the worksheet" on the
  child's home. **(choice)** The child's button is on the home and not inside the open
  worksheet: leaving a worksheet has unsaved work to look after, and the worksheet's files
  were with the auditor (L3b) while this was built.
- The screen is as wide as the device up to letter width (8.5in), so the author's own narrow
  rules apply on a phone, as the author asked (#483). Letter size is for the paper, through
  the author's `@page`.
- **(choice)** The child's printed sheet is the author's blank sheet. What the child typed on
  the device is not printed onto it; the parent's view of the child's work (L3b) is where that
  is read. Printing the child's own answers would need the author's layout to say where they
  go, which the format does not have.

### 3.4 Acceptance checks

| Check | What must hold |
| --- | --- |
| P1 | A parent gets the student and guide pages of a released version, with their stylesheets; the bytes equal the stored files |
| P2 | A child gets only student pages, only for a lesson given to them and not stopped, only while released; stopped, withdrawn, another child's, another family's and a missing version all give `404` |
| P3 | No reply to a child holds the guide's path, its text, or any key text: searched for in the whole reply for every stored lesson |
| P4 | A parent gets released versions only: a draft, a withdrawn version and a missing one all give `404`. An operator gets any state |
| P5 | Every route refuses the other roles and a signed-out visitor |
| P6 | In real Chrome under the real policy: each stored lesson's pages show with the author's stylesheet applied (font, a figure, the banner picture), no policy violation and no script error |
| P7 | The allow-list drops nothing from any stored lesson's pages: the frame holds the same words, elements and attributes as the author's file read by the browser by itself |
| P8 | A page holding a refused element, an `on…` attribute, an outside address or a script address is not shown, is not printable, and the screen says so. These pages are made for the test; the checker would not let them in |
| P9 | Nothing in the frame can run script: a planted script and a planted handler do not run |
| P10 | **Print** prints the frame (the call reaches the frame's own print); the bar is not part of what is printed. Under the browser's print media the frame still has every style, picture and the author's `@page` rule, and the author's `@media print` rules apply |
| P11 | The child's "Print it" is on the home beside every worksheet they were given; printing needs no marking rules |
| P14 | A reader whose lesson stops being available while its print pages are open (a version withdrawn, say) is told so when they press Back, and a second press goes to their first screen |
| P12 | Removing any one safeguard makes a named test fail |
| P13 | Scanner at or above 90 on every scope |

### 3.5 How the checks are run

| What | Command | Checks |
| --- | --- | --- |
| The server's rules, against a database in memory | `node --test tests/unit/lesson-print.test.mjs` (part of `npm test`) | P1 to P5 |
| The screen in real Chrome under the real policy, with a TEST lesson whose pages carry style in every way allowed | `node tests/browser/lesson-print.e2e.mjs` (part of `npm run test:browser`) | P2, P6 to P11 |
| Every real lesson folder on this computer, each print page, in real Chrome | `npm run test:print-real` (`node tests/browser/lesson-print-real.e2e.mjs [folder]`) | P6, P7 |
| Each safeguard taken out in turn | `npm run test:print-removals` | P12 |

The real-lessons check is not part of `npm run test:browser`, because the lessons are the
author's files and are not in the repository's history; it says PENDING (exit 3) where there
is no lessons folder. It should be run whenever the author hands over print pages.

### 3.6 Limits, stated plainly

- **No printed output was made by machine.** The tests put the frame under Chrome's print
  media and read the styles there, which shows the author's print rules, pictures and page
  rule reach the printer's side of the browser. They do not make a PDF or a page: Chrome's
  PDF command for tests prints a whole tab and cannot be pointed at a frame, and a PDF of the
  whole screen would be a different thing from what the Print button prints, so none was made
  in its place (Codex's note, room #487).
- What paper comes out depends on the browser's print dialog and the printer. The checks prove
  the frame holds the author's page and that Print is asked for; nobody has yet looked at a
  printed page. The parent's eye on a real print is part of accepting L4a.
- PDFs are not made by the application; the browser's "Save as PDF" does that.
- Phones: a phone's browser prints through its share sheet; not tried.
- Only Chrome was used. Firefox and Safari have each of the pieces used here (a `srcdoc`
  frame, stylesheet objects, `sandbox`), but nobody has looked.
- While judging a page the browser reads its text into a document that is never shown and
  can run nothing. One thing is visible from that: a `<base>` in a page makes the browser
  note that the site's policy refused it. The page is refused by the allow-list as well.
- The parent's own print command (the browser's menu) prints the screen, not the sheet. The
  screen says so; the application's Print button is the way.
- The allow-list is the builder's reading of what the format's pages use. An author's page
  that uses something new will be refused on the screen (not silently changed) until the
  list is widened.

### 3.7 After Codex's early findings (room message #504, 2026-12-15)

Found on commit 1d86968 with pages the lesson checker accepts; all three reproduced by Codex.

| Finding | Repair |
| --- | --- |
| **L4a-1.** A `<style media="print">` lost its `media`, so print-only rules applied on the screen | The `media` of a `<link>` or `<style>` is given to the stylesheet object. Any other attribute on them is a refusal, because it could change whether the stylesheet applies (`title`, `disabled`) |
| **L4a-2.** The server found stylesheet links with a loose pattern: it missed `href="sh&#101;et.css"` (every page then refused for want of its stylesheet) and took a link inside a comment for a real one (the whole lesson then `content_unavailable`) | The server reads links as the checker's reader does (section 3.2), and a test compares the two readings on the same pages |
| **L4a-3.** `background-image: u\72l("/probe.png")` passed the rules and the browser fetched the file from the site | Stylesheet text, style attributes and drawing attributes are read again with their escapes resolved; more fetching functions are refused |

**The lesson checker had the same gap as L4a-3**, and more widely it accepted pages the
print screen would refuse (an unknown element or attribute, a `<style title>`). Codex asked
that the gap not be left open (room message #509). It is closed in a separate change to the
checker, named `gek-lesson-check/2`:

- What a print page may hold is now one list, `site/js/print-rules.js`, with no browser in
  it. The print screen copies by it and the checker accepts by it (new rule
  `print-showable`; the checker's stylesheet rule now reads escapes too). The application
  still loads nothing of the checker; it is the checker that reads the site's list.
- The checker records that list's fingerprint. A test fails if the list changes without the
  checker's name being raised, so the two cannot drift apart unnoticed.
- Because the name changed, every draft is checked again when the server next starts, and a
  draft that the new rules refuse is not offered for release. Released versions keep their
  record and are not re-judged. All 12 lesson folders on this computer on 2026-12-15 pass
  the new checker with their identities unchanged.
- **A limit that remains.** The checker reads a page with its own small reader, the screen
  with the browser. Where the two read differently the screen refuses: it never shows a
  page it has not judged whole. Known case: a named character reference the checker's
  reader does not know (it knows `amp`, `lt`, `gt`, `quot`, `apos`, `nbsp` and numbers),
  such as `&period;` inside a stylesheet's name. The checker then finds no such file and
  refuses the lesson at import, which is the earlier and better place.

A fourth finding followed (room message #506): a parent has a lesson's print pages open, the
operator withdraws that version, the parent presses Back; the lesson can no longer be drawn,
the failure was not caught, and Back did nothing. Repair: Back says the lesson cannot be
opened now and that pressing Back again goes to the start; the second press does (P14).

## 4. Questions for the author (Clapp), and the answers (room message #483, 2026-12-15)

Answers: (1) no page has a `style` attribute or a `<style>` element; everything comes from
the linked `sheet.css`. (2) Nothing but that one link; the guide's banner is a picture inside
the page; `sheet.css` has no `url()` and no `@import`. (3) On a phone, the screen's width.
Also: a lesson's mission styles are folded into its `sheet.css`, not linked as a second
stylesheet. The questions as asked:

1. Do your pages ever need a `style` attribute or a `<style>` element, or always the linked
   stylesheet? (Both are handled; knowing which is used tells me what to test hardest.)
2. Selectors on `html` and `body` in `sheet.css` are honoured, because the frame is its own
   document. Is there anything in your templates that expects the page to be opened as a file
   (a relative link, a second stylesheet)?
3. The on-screen view shows the page at the frame's width. Your sheets already have narrow
   rules at 640px. Is a full-width view on a phone what you want, or a fixed letter-width page
   the parent can scroll?

## 5. Slice L4b: the curriculum view

Started on the owner's word of 2026-12-15 ("We need to continue with gekeducation"), after Codex
accepted L4a (room message #543). Items marked **(choice)** are the builder's and can be changed.

### 5.1 What the parent gets

The plan (`NEW_PLAN.md`, confirmed by the parent on December 1): "Provide a parent curriculum
view ordered by subject and lesson sequence; printing must not depend on game progress, map
unlocks, child assignment or worksheet completion."

On the parent's first screen, the card "New lessons to read" becomes "Curriculum". It shows:

- The lessons GEK has released, in the curriculum's own order: grade, then subject, then map,
  then position in the map. Each lesson's file already carries all four.
- For each lesson: its place ("Lesson 4"), title, standard, how many worksheet questions it has,
  and what it builds on.
- For each lesson and each child of the family: not given; has it; stopped; or had it and GEK
  withdrew it. For a child who was given it: how many of the worksheet's questions have at least
  one checked or handed-in answer, and when the child last worked on it.
- From each lesson: **Read** (the existing lesson screen, which also gives the lesson to a child,
  stops it and brings it back), **Print** (L4a's print screen, straight from the row), and for a
  child who was given it, **See their work** (L3b's screen).

Printing from a row needs nothing but a released lesson: no child, no assignment, no work, no game.

### 5.2 Choices on what the outline left open

- **Where grade, subject, map and position come from (choice): the stored `lesson.json`, read
  when asked; no new columns.** A released version's row cannot change (migration 0008), so
  columns could not be filled for the versions already released without loosening that rule.
  The server reads `lesson.json` once for each identity and remembers the few facts it needs; a
  lesson's files never change under an identity. No migration, no change to import.
- **Giving stays on the lesson's own screen (choice).** A give names the identity of the files
  whose reading sheet is on the page, and its button says "I have read it." A Give button in
  the list would let a parent hand out a lesson without its answers ever having been on their
  screen. The row's Read button leads there in one press.
- **Places with no lesson (choice): said, not listed.** The application knows only what is
  in its library; the scope and sequence files are the author's working documents and are not
  loaded. Where positions are missing before or between the listed lessons of a map, one line
  says so ("Lessons 1 to 3 are not available"). It says no more than that, because the page
  cannot tell why: nothing may have been released there yet, a version may have been withdrawn,
  or a lesson's files may be unreadable (Codex's review point, room message #565). Nothing is
  said about lessons after the last listed one, or about maps with none, because the
  application does not know how many there will be. A grade or subject with no listed lesson
  does not appear.
- **What a lesson builds on (choice).** `prerequisites` holds standard codes. Each is shown as
  the title of a released lesson that teaches that standard, when there is one in the view, and
  otherwise as the code with "no lesson available". Nothing is locked by it: the parent decides
  the order, and a child can be given any released lesson.
- **Withdrawn versions (choice).** A withdrawn version is listed only when a child of this
  family was given it, marked "GEK withdrew this lesson", with See their work and no Read or
  Print (L4a's rule: a parent prints released versions only).
- **Two released versions of one lesson** are two rows, each marked with its version and each
  standing at the place its own file gives it. When they share a place (the usual case) the
  newest is first; a version that moved to another map or position stands there, apart from
  the older one. Nothing is carried from one version to another: a child given version 1 is
  shown under version 1, with the work done on version 1.
- **What "tried" and "last worked" mean (choice).** Tried is the number of different worksheet
  questions with at least one checked or handed-in answer; trying one question again does not
  raise it, and it says nothing about right answers, mastery or finishing. The count is out of
  all the worksheet's questions, the optional extension included. Last worked is the server's
  own time, never one the child's screen sent: the later of the last try received and the last
  draft saved. Clearing the answers is something the child did, so it moves the time; it never
  changes the count, because tries are kept.
- **When something is wrong (choice).** If the curriculum cannot be fetched, the card says so
  and offers Try again; the rest of the parent's screen is drawn as usual, and the failure is
  never shown as an empty curriculum. If GEK withdraws a lesson while the list is open, Read
  and Print on it say that it cannot be opened now and the list stays usable; the server
  decides, not the list. A reply that arrives after the sign-in changed is not used (the
  existing rule for every parent request).
- **No filter and no chosen child (choice).** The card shows every listed lesson and every
  child at once, each child on a line of their own under the lesson, so nothing is selected
  and nothing needs restoring on the way back. It is a list, not a table: at 320 pixels
  nothing scrolls sideways.
- **Test lessons** follow the rule everything else follows (`usable`): listed only where the
  server allows them.

### 5.3 The server

One new route, a parent's only, through the family's doorway:

`GET /api/parent/curriculum`

```
{ children: [{ id, displayName }],
  lessons: [{ lessonId, version, sha256, title, standard, grade, subject, map, position,
              questions, prerequisites: [code], withdrawn,
              children: [{ childId, state: 'approved'|'stopped', givenAt, changedAt, tried, lastWorkedAt }] }],
  unavailable }
```

- Lessons: every version the family may use now (released, and a test lesson only where
  allowed), and every withdrawn version a child of this family was given. Sorted by grade,
  subject, map, position, lesson id, then version newest first.
- `questions` is the number of worksheet questions; `tried` is how many of them have at least
  one row in `worksheet_try` for that child; `lastWorkedAt` is the later of the child's last try
  and last saved draft for that version, or null.
- A child with no row for a lesson is simply absent from that lesson's `children`.
- Nothing of the lesson's text or key is in the reply, and nothing of any other family: the
  three family tables are read through the doorway that adds the family to every statement.
- A lesson whose stored `lesson.json` is missing, is not JSON, or does not have a grade, subject,
  map, position, prerequisites and worksheet of the expected shape is left out and counted in
  `unavailable`, so one damaged lesson does not take the list away. Only lessons this parent
  would have been shown are counted.
- One request for the whole card, whatever the number of lessons and children. The server runs
  three statements (children, lessons, the family's rows with their counts) and one small read
  for each lesson identity it has not seen since it started; what it remembers is cleared when
  it passes 500 identities.
- Reading the view writes nothing.

No table, migration, or existing route changes. The existing `GET /api/parent/lesson-library`
stays (the lesson screen and older tests use it).

### 5.4 Acceptance checks

| Check | What must hold |
|---|---|
| C1 | The reply lists exactly the versions the family may use, plus withdrawn versions one of its children was given; a draft, and a withdrawn version nobody in the family was given, are absent. |
| C2 | The order is grade, subject, map, position (numbers by size: map 10 after map 2), then lesson id, whatever the titles say and whatever order the lessons were imported or released in. Each version stands at its own file's place. |
| C3 | Each lesson's grade, subject, map, position, question count and prerequisites are those of its stored `lesson.json`. |
| C4 | A child's state, tried count and last-worked time are that child's own: counted from their tries and drafts on that version only. A second try on one question does not raise the count; a saved draft or a clearing moves the time but not the count. A newer version takes over nothing from an older one. Reading the view writes nothing. |
| C5 | Another family's children, rows and work are never in the reply; a student, the operator and a visitor are refused. |
| C6 | Nothing of a lesson's questions, answers or key is in the reply. |
| C7 | On the page the lessons stand under their subject and map in order, each with its place, and a gap in positions is said in one line that claims no reason. |
| C8 | Print from a row opens L4a's print screen for that version, for a lesson given to nobody. (That the print route asks for no child is L4a's check P1.) |
| C9 | Read from a row opens the lesson screen; Back returns to the first screen. See their work opens that child's work. |
| C10 | A child's line says not given, has it, stopped or withdrawn, with the tried count and when they last worked, and changes after the child answers. |
| C13 | A lesson whose stored `lesson.json` cannot be read is left out and counted; the others are still listed, and the page says how many are missing. |
| C14 | A lesson withdrawn while the list is open: Read and Print say it cannot be opened, nothing of it is shown, and the list stays usable. |
| C15 | At 320 and 390 pixels wide nothing is cut off or scrolls sideways, a long title wraps, every button names its lesson or child, and the keyboard reaches the buttons in page order with a visible focus mark. |
| C16 | When the curriculum cannot be fetched the card says so and offers Try again; the rest of the screen is drawn; it is not shown as empty. |
| C17 | A curriculum reply that arrives after the parent signed out in another tab draws nothing. |
| C11 | Removing any one safeguard above makes a named check fail (a removals tool). |
| C12 | The AIslop scanner gives 90 or more for the changed server files, the changed page files, and the test files touched, under plain source names. |

