# The lesson format, written out exactly (format 1)

**Part L1 of [LESSON_FORMAT.md](LESSON_FORMAT.md), built 2026-12-08 on the parent's direct word
("Start L1"). Codex's first audit ([CLAUDE_0086_L1_AUDIT.md](CLAUDE_0086_L1_AUDIT.md)) did not
accept it; its re-audit ([CLAUDE_0088_L1_REAUDIT.md](CLAUDE_0088_L1_REAUDIT.md)) closed three of its four
findings and raised two on the new figure kinds. Its second re-audit
([CLAUDE_0089_L1_REAUDIT.md](CLAUDE_0089_L1_REAUDIT.md)) closed those two; it and the third
([CLAUDE_0090_L1_REAUDIT.md](CLAUDE_0090_L1_REAUDIT.md)) each left one case of L1-I2. This
revision repairs the last (section 12). Awaiting Codex's re-audit.** The plan (draft 4, accepted at design level in
[LESSON_FORMAT_REVIEW_4.md](LESSON_FORMAT_REVIEW_4.md)) says why each rule exists. This page says
exactly what a lesson folder holds, so the author can write one and the checker can refuse one.

Nothing here touches the application: no file under `site/` or `api/` changed. The checker reads a
folder and reports. It imports nothing, releases nothing and cannot tell whether a lesson teaches
well; people read the reading sheet for that.

```sh
npm run lesson:check <folder>                    # accept or refuse, and say what was read
npm run lesson:check <folder> -- --bundle <dir>  # also hold the game pin to the real bundle
npm run lesson:sheet <folder>                    # the reading sheet (only for an accepted folder)
```

Code: `tools/lesson/` (rules, marking, dealing, print comparison), `tools/lesson-check.mjs`,
`tools/lesson-sheet.mjs`. Tests: `tests/unit/lesson-*.test.mjs`, `tests/lesson-removals.mjs`.

## 1. The folder

| File | Rule |
| --- | --- |
| `lesson.json` | Required. Everything except answers |
| `key.json` | Required. Answers only |
| `print/*.html` | The pages named in `lesson.json`, and no others |
| `print/*.css` | Stylesheets the pages use |

Nothing else may be in the folder: no other file type, no link, no hidden file, at most 40 files,
each at most 1,000,000 bytes. Names in `print/` use lower-case letters, digits, `.`, `-`, `_`.

**Identity (F9).** SHA-256 over every file in byte order of its path, each as: the path, a zero
byte, the file's length in bytes as decimal digits, a zero byte, the file's bytes. One changed
byte, an added, removed or renamed file each give another identity. The checker prints it.

## 2. `lesson.json`

Every object allows exactly the fields listed. An unknown field is refused, which is how "no
answer sits in `lesson.json`" is enforced.

| Field | Value |
| --- | --- |
| `format` | `1` |
| `lessonId` | `grade-2/math/m1-l04`: grade (`k`, `1` to `5`), subject, a short name; must agree with `grade` and `subject` |
| `version` | Whole number, 1 or more |
| `grade`, `subject`, `map`, `position` | 0 (kindergarten) to 5; the subject; 1 to 20; 1 to 99 |
| `title`, `skillId` | Text |
| `standard` | **One** key from `inputs/standards/standards.json`, of the lesson's subject, not a thinking habit. A list is refused |
| `prerequisites` | 0 to 10 standards that exist; not the lesson's own |
| `habits` (optional) | Thinking-habit standards. Listed for the parent; never assessed |
| `theme` **or** `themeExempt` | A pin `{ themeId, version, manifestSha256 }`, or `"lesson-format-test"` for an invented test lesson, which the application will refuse to import |
| `game` | `null`, or `{ bundleId, version, manifestSha256, itemTypes, roles }` (section 6) |
| `video` (optional) | Must be `null`. A placeholder; it does not meet the video requirement |
| `teaching` | `{ goal, teach, worked }`, each a list of 1 to 40 teaching blocks |
| `questions` | Up to 300 questions (section 3) |
| `families` | Up to 40 families (section 3) |
| `pools` | `{ name: [identities] }`, each 1 to 300 different identities |
| `worksheet` | `{ guided, independent, apply }` and optional `extension`: lists of identities; an identity appears once in the worksheet |
| `stages` | Game stages (section 6). Empty when `game` is `null`; at least one otherwise |
| `checks` | `{ mastery, review }`, each `{ passPercent, draws }` (section 6) |
| `print` | `{ student: [1 to 4 pages], guide: page }`, each a different `print/….html` |

**Teaching block:** `{ id, kind, … }` and an optional `figure`. Kinds and their own fields:
`text` (`text`), `step` (`text`), `list` (`items`, 1 to 12 texts), `vocabulary` (`term`,
`meaning`). Ids are unique. Nothing in a teaching block is marked.

## 3. Questions, families and identities

**Question:** `{ id, type, prompt, data }`, optional `hint` and `figure`. The prompt is at most
600 characters (300 if a game stage can reach it).

**Family:** `{ id, type, prompt, data, rows }`, optional `hint`. The prompt, hint and any text in
`data` may hold `{name}` placeholders; each of 2 to 200 rows is `{ id, values }` and gives every
placeholder a short text or whole number. A family has no figure in format 1.

**Identity:** a question's `id`, or `family/row`. Question and family ids share one space. Two
identities that come out as the same type, prompt, data and figure are refused as duplicates,
whatever order the fields of an object were typed in (the order of a list still counts).

### Item types

| Type | `data` | Key `answer` | Answer the server is sent | May be used in |
| --- | --- | --- | --- | --- |
| `number-entry` | `maxDigits` (1 to 4), optional `unit` | a number rule | `{ number }` | worksheet, check, game |
| `choose-one` | `options`: 2 to 6 of `{ id, label }` | one option id | `{ option }` | worksheet, check, game |
| `build-number` | exactly the game contract's `shown`, `pieces`, `caps` | the number; it must be buildable | `{ hundreds, tens, ones }` | worksheet, game |
| `choose-many` | `options`: 2 to 8 | one or more option ids; marked right only for exactly that set | `{ options: [ids] }` | worksheet, check |
| `multi-field` | `fields`: 1 to 8 of `{ id, label, kind }`, `maxDigits` for a number, optional `unit` | one rule per field | `{ fields: { id: value } }` | worksheet, check |
| `number-words` | `{}` | `{ words }` | `{ words }` | worksheet, check |
| `written` | `{}` | none; the entry holds `guide` | `{ text }` | worksheet only |
| `value-and-written` | `maxDigits`, `valueLabel`, `writtenLabel`, optional `unit` | a number rule | `{ number, text }` | worksheet only |

Field kinds inside `multi-field`: `number`, `equation`, `number-words`. `equation` exists only as
a field.

- **Number rule:** exactly one of `{ "is": 40 }`, `{ "oneOf": [41, 45, 49] }` (2 to 50 different
  values) or `{ "from": 35, "to": 39 }` (both ends accepted). Values must fit `maxDigits`.
- **Equation rule:** `{ operator, numbers, sample }`. `operator` is `"+"` or `"-"` (× and ÷ are
  not registered yet). An answer is right when it is one equation with one `=`, a single number on
  one side and `a operator b` on the other, it is true, it uses the key's operator, and its three
  numbers are exactly the key's three `numbers`. So `8 + 7 = 15`, `7 + 8 = 15` and `15 = 8 + 7`
  are all right. Spaces are free and `−` counts as `-`, but an answer is at most 40 characters
  as typed, spaces included; longer text is not an answer. `sample` is held to the very same
  rule, so a sample the key accepts is always marked right. The parent guide shows it.
- **Number words** (the parent's five rules, D27): `words` in the key must be the key's own form
  of a whole number up to 999,999: lower case, `twenty-one` with a hyphen, no "and", no commas. A
  misspelled key is refused. An answer is right when, by the five rules, it says the same number.
- **Written work** is kept and never marked. Its entry is `{ guide, sample? }`: 1 to 8 things for
  the parent to look for. `value-and-written` has `answer`, `explanation`, `guide` and optional
  `sample`; the value is marked and the words are kept beside it.
- Every marked entry also has an `explanation`.

**Marking results.** Something that is not an answer of the type at all (wrong shape, out of
range, blank) is *malformed* and is not a try. A misspelled number word or text that is not an
equation is an answer, and it is wrong.

**Builder's choices to confirm, not in the plan's words:** `build-number` is not allowed in a
check (no calm check control for it exists); a prompt may be 600 characters on the worksheet; a
family carries no figure; `multi-field` may have a single field.

### Figures

A figure is `{ kind, description, … }`. Registered kinds:

| Kind | Data | The description must | The print verifier confirms |
| --- | --- | --- | --- |
| `number-line` | `min`, `max`, `step` (at most 100 parts), `labels` (marks that carry a number, ascending), optional `point` `{ name, at }` | name both ends; and, in one sentence with the point's letter, place the point (below) | an `svg`; every mark drawn once as an upright line, evenly spaced, left to right; exactly the lesson's labels, each reading its own number at its own mark; the point drawn where `at` falls; no other words; no `transform` |
| `base-ten` | `hundreds` (0 to 9), `tens`, `ones` (0 to 30) | give each count that is not zero with its piece ("2 hundreds"), and no other count for a piece | exactly that many of each piece; no words |
| `ten-frames` | `frames`: 1 to 4 of `{ filled, ringed }`, at most 10 dots in a frame | say how many frames ("Two ten-frames"), then name each frame once, in order ("First frame" or "Frame 1"), and after its name give its own counts as "8 filled" and "2 ringed"; a count of zero may be left out; an empty frame is said to be "empty"; a figure of one frame need not name it; no count may come before the first name | an `svg`; per frame a `<g data-frame="n">` with ten `<rect data-box="i">` in two even rows of five; filled dots centred in the first boxes, then the ringed dots, one dot to a box, none elsewhere; a ringed dot is an outline (`fill="none"` and a dark `stroke`), a filled dot has a dark `fill` (see "Paint" below); no words; no `transform` |
| `pairs` | `count` (0 to 25) | give "11 dots", "5 pairs" and, for an odd count, that 1 dot has no partner (or is left over, or alone) | an `svg`; one `<circle data-dot="paired" data-column="c" data-row="top\|bottom">` above another in each of the first columns; for an odd count one `<circle data-dot="left-over">` alone on top of the next column; even columns, two level rows; the left-over dot an outline, paired dots filled, by the same paint rule; no words; no `transform` |

A point carries only its letter and its place. A `label` on it is refused: the number a child must
supply lives in `key.json`.

**Placing a point in words.** The description is first cut into sentences, at a `.`, `;`, `!`
or `?` that is followed by a space or the end. A sentence names the point when it holds the
point's letter as a word of its own ("P", "P's", "Counterpoint P") or "point p" in any case.
The description needs one or more sentences that name the point, and every one of them must be,
from its first word to its last, `Point P is` (or `Point P sits`) and one of two exact forms,
true of the figure:

- `at 20` ("on 20" also): a whole number, the point's own.
- `six jumps of 10 to the right of 0`: a count, the size of a jump, a side and a whole number
  drawn on the line (an end or a label). The count times the size, from that number, must reach
  the point. Also read: `six ten-unit jumps`, `jumps of 10 each`, `right of` without "to the",
  `left of`, `after`, `before`. Counts and sizes may be digits or one number word ("six",
  "twenty-five").

Whole numbers are written in digits with no sign, leading zero, decimal part or fraction. A jump
with no size is a jump of one, and may be written so only on a line whose marks are one apart
("Point P is six jumps right of 20." on a line marked 20, 21, … 30). A question is not a placing.
A point's name is one capital letter other than A and I, which are also words. Refused: no
sentence that names the point; a sentence that names it and is anything but a placing ("a line
with point P.", "It is false that Point P is at 26.", "Counterpoint P is at 26.", "Point P is at
26.5.", "Point P is at 26 and a half.", "P is at 27."); a wrong count, size or side; a number
that is not drawn; a true placing beside any of these. The second form places a point without
giving its number. Sentences that do not name the point may say more about the line; they are
not judged.

**Paint.** In the two dot kinds the paint is written on each dot itself, so the dot is on paper
whatever a stylesheet does not say: `r` above 0; a filled or paired dot has `fill` set to `black`
or a dark hex colour (no channel above `80`); a ringed or left-over dot has `fill="none"` and
`stroke` set the same way, and a `stroke-width`, when given, above 0. A missing, empty or
non-paint value is refused. No element of the drawing may carry `style`, `opacity`,
`fill-opacity`, `stroke-opacity`, `visibility` or `display`.

Counts in a description may be digits or words. These rules hold a description to the figure's
facts; they cannot judge whether it reads naturally, which a person does.

The author's beacon towers are not a kind: that figure becomes a `number-line` (Clapp0017). A
new kind needs its data rules, description rule and verifier first.

## 4. `key.json`

`{ format: 1, lessonId, version, entries }`, with `lessonId` and `version` the lesson's own.
`entries` has exactly one entry for every identity and none for anything else.

## 5. Print pages

Plain pages: no `script`, frame, form, media or `base` element; no inline handler; no `<meta
http-equiv>`; nothing fetched except the folder's own stylesheets by `<link rel="stylesheet"
href="name.css">`. An `img` may only hold a `data:image/…;base64` picture. CSS may not use
`@import`, `image-set`, or `url()` other than such a picture or a `#fragment`.

The author marks the page; layout around the marks is free.

| Mark | On |
| --- | --- |
| `data-section="goal\|teach\|worked\|guided\|independent\|apply\|extension"` | The container of a section |
| `data-block="<id>"` | A teaching block |
| `data-question="<identity>"` with `data-number="<n>"` | A question; `n` counts from 1 in its section |
| `data-part="<role>"` | A compared part (below) |
| `data-figure="<kind>"` with `role="img"` and `aria-label` | A drawing; the label is the figure's description, word for word |
| `data-answer-space` (or `="<field id>"`) | Where the child writes; must be empty |
| `data-answer="<identity>"` | Parent guide only: the answer block of a worksheet question |

**Roles.** Teaching: `text`, `step`, `item` (each list item), `term`, `meaning`. Question, in this
order: `prompt`; then each `option`; or for each field `field-label` then `unit`; or `unit`; or
`value-label`, `unit`, `written-label`. A `number` part prints the question's number. A `hint`
part is optional and, if printed, must be the lesson's hint. Parent guide: `answer` (one per
option for `choose-many`; one per field with `data-field`), then `explanation`, each `guide`
item, `sample`.

**Compared:** each student page holds every teaching block and worksheet question exactly once,
in the lesson's order, inside its section, with its number. Every part's words equal the lesson's
(runs of spaces and line breaks aside). Each figure passes its kind's verifier. Answer spaces are
empty, there is one per field for `multi-field` and `value-and-written`, and at least one for
every other type except the two choice types; an `input`, `textarea` or `select` must be marked as
an answer space. A student page holds nothing of the parent guide. The guide's answers equal what
the key gives: a number rule prints as `40`, `41, 45, 49` or `35 to 39`; a choice as its label;
an equation as its `sample`; number words as the key's words.

**Drawing marks for a number line:** `<line data-tick="<value>" x1 x2>`, `<text
data-label="<value>" x>`, `<circle data-point="<letter>" cx>`, optional `<text data-point-name>`.

Limit: the verifier reads marked structure and coordinates, not pixels. A person still looks at
the printed page. Text that carries no mark is allowed and is listed on the reading sheet,
with the words of any `alt`, `title`, `placeholder` or `aria-label` attribute.

## 6. Game, stages and checks

- **Game pin.** `itemTypes` and `roles` are copies of the lists in the bundle's manifest. With
  `--bundle <folder>` the checker validates the bundle and refuses a pin or list that differs.
  Without it the checker says the bundle was not looked at.
- **Stage:** `{ name, segments }`, optional `scene` tag. A segment is `{ role, draw }`; `role`
  must be on the game's list.
- **Draw:** `{ "named": [identities] }` or `{ "pool": name, "count": n }`.
- **Check:** `mastery` asks at least 8, `review` at least 4. `passPercent` is 1 to 100.
- **A game stage** may reach, by name or through a pool, only types on the game's list, whose
  data is exactly what the game contract sends for that type (so no `unit`), with no figure.
- **A check** may reach only types allowed in a check, and no question with a hint.
- **No repeats, by counting.** In one stage or check an identity is reachable from one place
  only: pools may not overlap each other or the named questions. Draws from one pool are added
  up and may not exceed what it holds.
- **Checks apart.** An identity a check can reach is not on the worksheet or in any stage. The
  two checks may share a pool.

## 7. The reading sheet

Lists, for a person: what was read in counts; every teaching block; every identity with its
prompt, hint, data, figure, answer rule as written, explanation and where it is used; every pool
and its members; each stage and check with "asks N of M"; the advisory list (a prompt, hint, field
label or figure description that holds one of its own accepted answers: to read in context, never
a refusal); and the print text no rule compares. Every whole number in those texts is tested
against the question's complete answer rule, so a range is covered from end to end.

## 8. The dealing method (frozen for format 1)

Which questions one sitting gets. Changing any step changes what an old sitting rebuilds to, so a
change is a new format version, never an edit. A test holds a known input to a known order.

For a sitting (one stage, or one check) of a lesson version with identity `H` and session seed `S`
(1 to 80 characters):

1. For each pool `P` the sitting draws from, the first time it is needed:
   1. Sort the pool's identities by byte order.
   2. Key text = `gek-lesson-draw/1`, `H`, `<kind>:<name>` (`stage:stage-1`, `check:mastery`),
      `P`, `S`, joined by line feeds, as UTF-8.
   3. A stream of 32-bit numbers: for counter 0, 1, 2, … take SHA-256 of the key text, a line
      feed and the counter in decimal digits; read each digest as eight big-endian unsigned
      32-bit numbers, in order.
   4. Shuffle from the end: for `i` from the last index down to 1, take the next number `n` of
      the stream; while `n` is not below `floor(2^32 / (i + 1)) × (i + 1)`, take another; swap
      places `i` and `n mod (i + 1)`.
2. Go through the draws in order. A named draw gives its identities as written. A pool draw of
   `n` gives the next `n` of that pool's order, after those already given in this sitting.

The segment's position is not part of the key, so a pool has one order per sitting. A resumed
sitting is rebuilt from the lesson version it began on, never a newer one. `dealSitting` refuses
to deal a sitting that would run out or repeat; the checker's rules make that unreachable for an
accepted lesson.

## 9. Acceptance checks and where each is shown

| Check | Shown by |
| --- | --- |
| F1 | `lesson-format.test.mjs`: the invented lesson is accepted and the counts are stated |
| F2 | 46 rules, each with one or more folders that break it and are refused by that rule alone (232 folders); `npm run test:lesson-removals` takes each rule out in turn and a test fails |
| F3 | Cases marked F3; the accepted controls (worked answer, choice list, rounding line) |
| F4 | Cases marked F4 in `tests/helpers/lesson-cases-print.mjs` |
| F5 | `lesson-marking.test.mjs` |
| F6, F7 | Cases marked F6 and F7; the accepted written-beside-game control; `--bundle` |
| F8 | Refusals in `lesson-format.test.mjs`; dealing in `lesson-draws.test.mjs` (5,000 seeds each) |
| F9 | `lesson-format.test.mjs` |
| F10 | `lesson-sheet.test.mjs` |
| F11 | Existing suites and the scanner: see the builder's post for the numbers; Codex audits |
| F12 | **Not done and not the builder's:** the author converts a real lesson and the parent reads its sheet |

All test content is invented and labelled TEST. The builder wrote no curriculum question.

## 10. Limits

- A checker of files. Nothing is served, marked for a real child, saved or imported. Delivery
  ("no answer reaches a child's browser") is tested in L2 and L3.
- The marking and dealing code lives under `tools/lesson/` and uses Node's own SHA-256. L2 decides
  where the server's copy lives; the method in section 8 does not depend on Node.
- The print reader is a small tolerant reader of marked pages, not a browser. It does not run
  CSS, so text hidden or added by a stylesheet is not seen. A person looks at the printed page.
- An unknown field is refused everywhere, so a lesson cannot carry notes or drafts in these files.
- Four figure kinds: number-line, base-ten, ten-frames and pairs.
- The paint rule covers the dots of the two dot kinds only. A number line's marks and a base-ten
  picture's pieces are painted by the author's stylesheet, which the checker does not run.
- Words in a description outside the checked forms are not judged; a person reads them.

## 11. Repairs after Codex's first audit

| Finding | Repair |
| --- | --- |
| L1-I1 duplicate questions depended on the order fields were typed in | Questions are compared by content with object fields in a fixed order and lists in their own order (`canon`). Cases: the same copy in the same order, in another order, and split across the worksheet and the mastery check. The folder's identity (F9) still changes with every byte |
| L1-I2 a description need not convey the drawing | A number line's description must place the point, truly, against a drawn number; a base-ten description must give each count to its own piece. Missing and wrong positions and misattributed counts are refused. The new kinds follow the same principle |
| L1-I3 a key sample the marker refused | One function decides an equation for the key's sample and for an answer, with the 40-character limit stated. A test tries samples on both sides of the limit and requires "the key accepts it" and "the marker marks it right" to agree |
| L1-I4 advisories stopped after 200 values | No list of values is made. Each whole number in a text is tested against the complete rule. Tested at the 200th and 201st value and at both ends |

## 12. Repairs after Codex's re-audit

| Finding | Repair |
| --- | --- |
| L1-I2 (still open) "on a line" passed as a place; six one-unit jumps passed for a point at 60 | The loose reading of a sentence is gone. A point is placed only by one of two exact forms (section 3), which tie the point's name, the count, the size of a jump, the side and a drawn number together; every such form must be true. Both of Codex's descriptions are refused and its "six ten-unit jumps" control is accepted |
| L1-I2 (second re-audit) "at 26.5" was read as "at 26", and "right of 20.5" as "right of 20" | A form is no longer looked for inside a sentence. The whole rest of every sentence beginning "Point P is" must be the form, to the sentence's end, so nothing can follow a number. Refused: decimal places and anchors, a comma decimal, a fraction, a sign, a leading zero, "and a half". A plain full stop, `;`, `!` or the end of the text still ends a placing |
| L1-I2 (third re-audit) a placing was found inside another sentence ("It is false that Point P is at 26.") or inside a word ("Counterpoint P is at 26.") | Sentences are cut first. Every sentence that names the point must be a placing from its first word to its last, so the point cannot be spoken of anywhere else in the description. A question is not a placing. Point names A and I are not allowed, so the letter can be found as a word |
| L1-R1 ten-frame counts could be given to the wrong frame | Each frame is named in order and its two counts are read only from the words after its own name. Cases: the same counts placed on the other frame, counts with no frame named, frames out of order, a count before the first name, an empty frame |
| L1-R2 a left-over dot with an empty stroke passed and did not print | The paint rule (section 3) for both dot kinds: a dark paint written on the dot, a radius, no hiding attribute. Cases: empty, missing, `transparent`, white, zero width, zero radius, `opacity`, and a filled dot with no paint of its own |

`npm run test:lesson-removals` now also takes out each of these three repairs and a test fails
(52 removals).
