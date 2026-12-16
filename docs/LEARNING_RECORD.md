# The parent's learning record: a dated log and a packet to print

**State: design passed by Chad at `7e6af3b` ([review](reviews/chad/LEARNING_RECORD_0993_DESIGN_RECHECK.md)); server part accepted by Chad at `d222451` (room #1027); page and print built, not yet reviewed.**
First slice of "Add evidence and the portfolio" (NEW_PLAN.md, build
order 8). Proposed in room #943. Everything marked **(choice)** is the builder's and can be changed.

## 1. What it is for

A parent who teaches at home in Florida keeps a portfolio. Florida Statute 1002.41 (2026 text, read on 2026-12-15 at
[flsenate.gov](https://www.flsenate.gov/Laws/Statutes/2026/1002.41)) says:

| Where | What it says |
|---|---|
| (1)(d)1 | "A log of educational activities that is made contemporaneously with the instruction" and that "designates by title any reading materials used" |
| (1)(d)2 | "Samples of any writings, worksheets, workbooks, or creative materials used or developed by the student" |
| (1)(e) | The parent decides what is in it, keeps it 2 years, and makes it available for inspection if the district school superintendent, or the superintendent's agent, asks with 15 days' written notice |
| (1)(f) | One way of the yearly evaluation: a teacher chosen by the parent, with a valid regular Florida certificate to teach academic subjects at the elementary or secondary level, reviews the portfolio and talks with the student |

The application helps the parent keep and print these two things. It does not say that a record is complete or meets
the law, registers nobody, sends nothing to anybody, and its scores are not the yearly evaluation. The parent remains
the educator of record. Before launch a lawyer reads the wording (open in NEW_PLAN.md). Families on a scholarship (PEP)
follow other rules, which this slice does not cover.

## 2. What there is today, and what is missing

- `activity_log` gets a line when a sitting of an old-format lesson is finished. The parent's page shows the last 300.
  Its stored sentence already holds the score ("4 of 5 right on the first try (80%)").
- Work on a new-format worksheet is kept for good (`worksheet_try`, append-only), but is in no log.
- Nothing the parent does away from the screen can be noted: a book, PE, an outing, a sheet done on paper.
- **Titles of readings.** A lesson's title is kept, but not the titles of the poems and stories in it. In ELA M2-L03 "Gus
  in the Mud" and "Pip's Nap" stand only in running text, so the application cannot tell which were shown.
- Nothing can be printed as one record.

## 3. What the parent gets

A page "Learning record" for one child, opened from the parent's page. The parent chooses the first and last day and
the subjects. Offered first: from the latest 1 August up to today (in January, the August before) **(choice)**. At most
366 days at once.

### 3.1 The log

Oldest day first. Every line says where it comes from: "Recorded by the application" or "Written by the parent".

1. **A finished sitting of an old-format lesson**, on its stored school day.
2. **A worksheet on one day**: one line for each child, lesson, version, content identity and school day. It is worked out
   from the stored tries whenever it is asked for, never stored a second time.
3. **An entry of the parent's own.**

**What a worksheet line counts.** Questions touched: different questions with at least one stored try that day, also if
it was only a retry or written work. First tries: only tries stored with `try_number` 1 that were marked. Retries: tries
with a higher number. Handed in and not marked: results stored as `kept`. The first try inside the chosen days is never
made into a "first try". A day with only retries or writing shows no first-try result. Where only the number of an answer
is marked and the child also wrote an explanation, the line counts the marked number, and the sample says "the number
was marked; the explanation was not".

Example: a right second try (the wrong first was the day before), one piece of writing, one right number with an
explanation, and one right choice make "4 questions, 2 of 2 marked first tries right, 1 retry, 1 handed in and not marked".

**Which day.** The day of a worksheet line is the day the server received the answer, in the school's time zone, and the
page says so. It is not proof of when the work was done: an answer can wait offline. The browser's own time is sent
when the answer is sent, so it proves no more. If it is a usable date and gives another day, the line adds "the
computer's own clock said …"; if it is not usable it is ignored.

**The school's time zone must not change the past.** Old sittings keep their stored day. For worksheets the zone in force is noted
in the database together with the upgrade itself: both are stored, or neither. A database that has the records but
no zone is refused, not given one. If `SCHOOL_TZ` later says something else, the server does not start and says why. A hosted server looks at its settings
and at the zone of its database for every request, because both can be changed while it runs. The cover names the zone.

What is read for some days is read from the first to the last moment of those days in the school's zone, so the limits
of 3.4 and 6 count nothing of the days beside them. This takes each day as one unbroken stretch of time, which holds for
everything the server has received itself. A few old clock changes just after midnight split a day in two (LR-S5), so an import of old
worksheets would first have to handle that or refuse it.

### 3.2 Titles of readings

- **The parent adds titles**: one or more to any entry of their own, and to any worksheet line ("readings used that
  day"). They are labelled as written by the parent. A title is kept apart from the note.
- The page does not fill in titles and does not guess. Under a worksheet line it says "Titles of the readings inside this
  lesson are not recorded by the application. Add the ones you used."
- A title added twice to one line is kept once. Minutes belong to the line, not to the titles.
- **Not in this slice: recording by itself which passages were shown.** It needs a place for passages in the lesson format,
  which is Clapp's, the checker's and the released lessons' matter. **A7 stays open** until then; what is checked here is its part about
  the saved titles and the print.

### 3.3 The parent's own entries

Day, kind, title, and if wanted: subject, minutes, titles of readings, a note. Kinds (the parent's choice of 2026-12-16): reading, writing,
a worksheet on paper, hands-on work, a lab, art, PE, an outing, something else. The day cannot be in the future. The parent can change an entry or
remove it.

**When it was written is never hidden.** Every entry always shows, on the page and on the print, the day it is about and the day
it was written. After a change it also shows the day of the last change. Changing the day it is about leaves the day it was
written as it was. Both stamps are the server's; the page cannot send them. The application does not say what is timely.

### 3.4 The packet to print

A cover, the log, then the samples. The cover has the child's name as used here, the days, the subjects chosen, the time
zone and the day it was made. The parent may type a fuller name; it stays on this page, is not sent and not stored.

- **Subjects.** Worksheets have the lesson's subject, old lessons the one in their number. Entries without one are under "No subject",
  which can be chosen like any other. What was left out is named on the cover ("Subjects: Math, Reading; entries without a
  subject are not included").
- **Samples.** The parent picks them from the worksheets on the log; none is picked beforehand. A sample has the questions
  touched in the chosen days with their own words, figures and choices, the child's answers with their days
  and order, and for each whether it was marked. If an earlier try is outside the days, it says "an earlier try is not in
  these days" without the answer. Drafts that were never sent and the lesson's hints are not included.
- **Readings a question refers to.** A lesson file does not say which poem or story a question is about (in ELA M2-L03,
  question gp4 names "Gus in the Mud", which stands elsewhere, among ten poems and other worked text). The application does not
  guess and does not add the whole teaching part, which could look like what the child read. Every sample therefore has
  this line under its heading: "A question may be about a reading in the lesson. The reading is not printed here." The titles the
  parent added to that worksheet line are printed beside it. The picker says the same before the parent chooses, so another
  sample, or the log alone, can be taken instead. A released lesson's own pages can be printed from the curriculum. When the
  lesson format has a reviewed link from a question to its reading (with A7, section 7), exactly that reading is added.
- **Results**: a box "What was right and what was not", on at first (the parent's choice of 2026-12-16). Off: no scores and no marks, in the log
  and in the samples; an old lesson's line is then written from its stored fields, not from its sentence. On: first
  tries, retries and marks as above, also the wrong ones.
- **The parent's notes** are left out unless the box "Include my notes" is ticked.

A lesson that was stopped or withdrawn since keeps its lines and can still be a sample: the work was done.

## 4. The server

| Route | Who | Does |
|---|---|---|
| `GET /api/parent/children/:id/record?from&to` | parent | the log of those days |
| `POST /api/parent/children/:id/record/packet` | parent | the log and the chosen samples together, for days, subjects, samples (lesson, version), results and notes; writes nothing |
| `POST /api/parent/children/:id/record/entries` | parent | writes an entry; the browser chooses its id |
| `PUT` and `DELETE …/record/entries/:entry` | parent | change or remove one; both name the revision they were read at |

**The packet has its own answer and never reads the key.** It is built from the lesson's content as the child is sent it
(`sheetOf`, which reads only `lesson.json`) and the stored tries. It does not call `keyOf`, so there is no key, no "why", no guidance
and no model answer to leave out. The parent's view beside the key stays as it is and is not used for printing. A child has no route to
the packet, and it does not open a withdrawn lesson for a child.

**One moment.** Log and samples are read in one database batch by the same code that makes the log, so they cannot
disagree. The answer carries a fingerprint of its content. Pressing Print asks once more; if the
fingerprint is another (an answer came in, an entry was changed or removed), nothing is printed, the preview is made
anew and the page says so.

**Each chosen sample** is checked against that child's own assignment, version, content identity and tries in those days. One that
does not fit refuses the whole packet.

**Limits.** More than 5,000 lines of the chosen days and subjects, or more than 2,000 tries in the samples, is refused with "choose
fewer days, subjects or samples". Lines of subjects left out do not count. Days that hold more than 20,000 entries or sittings, or
100,000 tries, of all subjects together are refused with "choose fewer days", because only that helps. Nothing is ever left out silently.

No subscription is needed: it is about work already done (docs/PAYMENTS.md, section 3). The operator sees none of it.

### 4.1 Storage

Migration `0013_learning_record.sql`: `record_entry` (`family_id`, `child_id`, `id`, `day`, `kind`, `title`, `subject`,
`minutes`, `readings`, `note`, `lesson_id` and `version` when it adds titles to a worksheet line, `revision`, `created_at`,
`changed_at`, `removed_at`) and `record_zone` (the time zone of 3.1, one row). The titles of readings are a list in the
entry's own row, so an entry and its titles are always written together; the design had them in a table of their own. The entries are a child-owned table in
`api/src/scope.js`, and every write names the family and the child. One worksheet has one set of titles for one day.

- **Create** with an id that is there already never writes. Which answer it gets depends on the stored entry only:
  - still at revision 1 with the same content: success, with that entry (a repeat after a lost reply);
  - still at revision 1 with other content: refused, "this id is in use";
  - at a later revision: refused, "saved, and changed since", whatever the content is. The first wording is no longer
    known, so the server does not claim that the request matches it. The page then reads the entry and shows it as it is now;
  - removed: refused, "removed".

  No words of an earlier revision are kept, and no fingerprint of them either: one of a short private note could be guessed.
- **Change and remove** happen in one conditional write: this entry, this revision, not removed. Otherwise nothing is
  written, and the answer says whether it was changed elsewhere or removed. Removing a removed entry again is a success.
- **Removed means the words are gone.** Title, titles, subject, minutes and note are emptied in the same write. What stays is the id,
  the child, the revision and the two stamps, so that a late request cannot bring it back. Nobody is shown that row.
- The page says "Remove from the record" and that it cannot be undone. Copies in backups made before stay until those
  backups are deleted. Deleting a family's data as a whole is not part of this slice; these tables go with the
  family's other ones when that is built. The two years of the law are the parent's duty; the application does not delete entries by
  age.
- Titles, notes and names are in no log, no error message and no diagnostic.

## 5. Printing and the screen

The packet is put together in the browser in a frame of the application's own, as the print pages are
(LESSON_FORMAT_L4.md, section 2): same policy, no script in the frame, everything put in as text. Letter size, the
log's heading again on each page, a sample starts on a new page, the span and page number at the foot. The browser's own
"Save as PDF" makes the file; the application makes none.

Any change of child, days, subjects, samples, results or notes clears the preview at once. Another child, leaving the page and the
end of the sign-in also clear the chosen samples and the typed name; other days or subjects clear the samples that no longer fit. An answer asked for before that is not used.

## 6. Checks

| # | Check |
|---|---|
| E1 | Days: first and last count, the ones outside do not; midnight in the school's zone, the 25-hour and the 23-hour day, 29 February, impossible dates, 366 and 367 days, the first span offered in January; the zone noted first survives a restart; another `SCHOOL_TZ` refuses service before any data is changed, also on a hosted worker, and the old setting restores it |
| E2 | Worksheet lines: the example of 3.1 exactly; a try sent twice counts once; two days, two versions with the same question ids, and a sibling are kept apart; a day with only retries or writing has no first-try result |
| E3 | The browser's time: another day is named, an impossible one ignored |
| E4 | Over 300 lines all arrive; 5,000 and 5,001 lines, 2,000 and 2,001 tries; a refusal says what to do |
| E5 | Entries: work of Monday entered Wednesday, changed Thursday, then its day changed: day, written and changed are right on page and print, and cannot be sent by the page; nothing in the future |
| E6 | Two changes at once, change against remove, a lost reply to each of create, change and remove, and a create or change that arrives after the removal: one entry or none, never restored, the second is told |
| E6a | Create A then edit to B, and create C then edit to B: a late create of A, B or C gets the same refusal in both, writes nothing, and the page shows B once. The same after a change of the reading titles only, and after a removal. A failure between writing an entry and its titles leaves neither |
| E7 | After removal the words are gone from the tables, the page, the log and the packet, also if the preview was made before |
| E8 | Reading titles: two titles on one line with one added twice are each once on page and print, minutes counted once; nothing is filled in; the gap is stated (A7 in part) |
| E9 | The packet's answer itself, for every kind of question: no key, why, guidance, hint or model answer, no day, subject, sibling or note that was not chosen; results off leaves no score or mark, also for old lessons |
| E10 | A number marked with an explanation is not called a right explanation; a retry with its first try outside the days says so and does not give it; a sample of ELA M2-L03 gp4 has the line about readings, the titles the parent added, and no text of the teaching part |
| E11 | Stopped and withdrawn lessons keep lines and samples; a sample of another child, version or family refuses the packet; an empty choice makes a packet with the log only |
| E12 | An answer, a change and a removal between preview and Print: not printed, made anew, said |
| E13 | Family A can neither read nor write B's, whatever ids it sends; parent recovery, child, operator and signed-out callers get nothing |
| E14 | Late answers after another child, days, sample or sign-in: not used; preview, choice and name are gone. Results or notes switched off while an earlier preview or print is on its way: the late answer is not used. Another choice of samples clears the preview and keeps the new choice; the time without use signs the parent out here too |
| E15 | Titles, notes, answers and the name are text on page and print, never markup; none is in a log or error; the name is never sent |
| E16 | Real Chrome: write, change, remove, choose, print; 320 px and doubled text; a saved PDF opened without a server: long headings, page numbers, figures, readable answers |
| E17 | Works without a subscription; the upgrade keeps existing data, and a failed one changes nothing |
| E18 | Each safeguard taken out in turn is noticed |

## 7. Not in this slice

Recording shown passages by itself (A7 in full); photos, recordings and uploads (they need a decision on storing files;
A6 stays open); other states; scholarship families; certificates (D19, open); sending anything to a district or an
evaluator; rating the "all grades" habits; deleting a whole family's data.

## 8. What the parent decided (room #1080, answered 2026-12-16)

1. The list of kinds: "Worksheets, art, labs". They are added to the six that were there.
2. "Show what was right" is **on** at first. It can be changed for each print.

## 9. Where the review's points are met

| Point | Where |
|---|---|
| LR-1 titles of readings, wording of the law | 1, 3.2, E8; A7 stays open |
| LR-2 what a line counts, which day | 3.1, E1 to E3 |
| LR-3 a packet of its own, without the key, of one moment | 3.4, 4, 5, E4, E9 to E14 |
| LR-4 dates always shown, safe removal | 3.3, 4.1, E5 to E7, E15 |
