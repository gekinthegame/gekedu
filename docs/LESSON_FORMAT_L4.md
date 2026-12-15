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

## 5. Slice L4b in outline: the curriculum view

Not specified yet. What it is meant to give the parent, on one screen:

- The released lessons in the curriculum's own order: subject, then map, then position, which
  each `lesson.json` already carries.
- For each lesson and each child: not given, given, stopped, or withdrawn; how many of the
  worksheet's questions have a try; when the child last worked on it.
- From each row: read the lesson, print (L4a), give it to a child, see the child's work.

Open before it is written out: whether grade, subject, map and position are stored as columns
at import (a migration, with existing rows filled from their stored `lesson.json`) or read
from the stored file when asked; how prerequisites are shown; what a parent sees for a map
with no released lesson yet.
