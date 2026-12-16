# The parent's learning record: a dated log and a packet to print

**State: design, not built, not reviewed.** First slice of "Add evidence and the portfolio" (NEW_PLAN.md, build
order 8). Proposed in room #943. Everything marked **(choice)** is the builder's and can be changed.

## 1. What it is for

A parent who teaches at home in Florida keeps a portfolio. Florida Statute 1002.41 (2026 text, read on 2026-12-15 at
[flsenate.gov](https://www.flsenate.gov/Laws/Statutes/2026/1002.41)) says:

| Where | What it says |
|---|---|
| (1)(d)1 | "A log of educational activities that is made contemporaneously with the instruction" and that "designates by title any reading materials used" |
| (1)(d)2 | "Samples of any writings, worksheets, workbooks, or creative materials used or developed by the student" |
| (1)(e) | The parent decides what is in it, keeps it 2 years, and shows it to the district if asked, with 15 days' written notice |
| (1)(f) | One way of the yearly evaluation is a certified teacher, chosen by the parent, who reviews the portfolio and talks with the student |

The application helps the parent keep and print these two things. It does not say that a record is complete or meets
the law, registers nobody, sends nothing to anybody, and its scores are not the yearly evaluation. The parent remains
the educator of record. Before launch a lawyer reads the wording (open in NEW_PLAN.md). Families on a scholarship (PEP)
follow other rules, which this slice does not cover.

## 2. What there is today, and what is missing

- `activity_log` gets a line when a sitting of an old-format lesson is finished. The parent's page shows the last 300.
- Work on a new-format worksheet is kept for good (`worksheet_try`, append-only), but is in no log.
- Nothing the parent does away from the screen can be noted: a book, PE, an outing, a sheet done on paper.
- Nothing can be printed as one record.

## 3. What the parent gets

A page "Learning record" for one child, opened from the parent's page. The parent chooses the first and last day.
Offered first: this school year from 1 August to today **(choice)**. At most 366 days at once.

**The log**, oldest first, one line for each:
1. finished sitting of an old-format lesson, as today;
2. day on which the child had answers checked or handed in on a worksheet: title, subject, how many questions, how many
   of the marked ones were right at the first try. Typing that was never checked or handed in makes no line;
3. entry of the parent's own.

**The parent's own entries.** Day, kind, title, and if wanted subject, minutes and a note. Kinds **(choice)**: a book or
other reading, writing, hands-on work, PE, an outing, something else. For reading the title is the book's. An entry can
be changed or taken out by the parent. The day cannot be in the future.

**When it was written is never hidden.** The law asks for a log made at the time. So each entry keeps the day it was
written. If that is later than the day it is about, the page and the print say "written on …", and after a change
"changed on …". The application gives no advice about what is late enough to matter.

**The packet to print**: a cover (the name as the family uses it here, the span of days, the day it was printed), the log, then the work samples. The
parent picks samples from the worksheets worked on in that span; none is picked beforehand. A sample has the questions,
the child's own answers with their days, and what was marked right or not right. It has no answer key and no guidance for the
parent. The parent may type a fuller name for the cover; it goes on the print only and is not sent or stored.

A lesson that was stopped or withdrawn since keeps its lines and can still be a sample: the work was done.

## 4. The server

| Route | Who | Does |
|---|---|---|
| `GET /api/parent/children/:id/record?from&to` | parent | the lines of the three kinds in that span |
| `POST /api/parent/children/:id/record/entries` | parent | writes an entry; the browser chooses its id, so sending it twice writes one |
| `PUT /api/parent/children/:id/record/entries/:entry` | parent | changes one; names the revision it was read at |
| `DELETE /api/parent/children/:id/record/entries/:entry` | parent | takes one out; names the revision |

Samples use the existing `GET …/child-lessons/:lesson/:version/work`. It carries the key and the guidance, so what is
printed is chosen by the page by name, never "everything but" **(choice)**.

- Worksheet lines are worked out from `worksheet_try` when asked, not stored a second time, so they cannot disagree
  with the work. The day is the server's (`received_at`) in the school's time zone, as for the old lessons. An answer that waited
  offline therefore counts on the day it arrived; the line says so if the browser's own time gives another day.
- All lines in the span are sent. If there were ever more than 5,000 the answer is an error, never a shortened log.
- No subscription is needed: it is about work already done (docs/PAYMENTS.md, section 3).
- A child has no route to any of it. The operator sees none of it.

Migration `0013_learning_record.sql`: one table, `record_entry` (family data, through `scoped()`): `family_id`,
`child_id`, `id`, `day`, `kind`, `title`, `subject`, `minutes`, `note`, `revision`, `created_at`, `changed_at`, `removed_at`. An entry that
is taken out is marked and no longer shown; the row stays until the family's data is deleted. The note can hold
anything the parent types about a child, so it is never logged and never in an error message.

## 5. Printing

The packet is put together in the browser in a frame of the application's own, as the print pages are
(LESSON_FORMAT_L4.md, section 2): same policy, no script in the frame, everything put in as text. Letter size, the
log's heading again on each page, a sample starts on a new page, the span and page number at the foot. The browser's own
"Save as PDF" makes the file; the application makes none.

## 6. Checks

| # | Check |
|---|---|
| E1 | The span: first and last day count, a day outside does not; midnight in the school's time zone and both clock changes; a wrong or too long span is refused |
| E2 | Old sittings, worksheet days and entries together, in order; a worksheet worked on two days makes two lines; first tries are counted once |
| E3 | More than 300 lines all arrive; over the limit is an error and not a shorter log |
| E4 | An entry sent twice is one; changed on two screens, the second is told; nothing in the future; lengths and kinds held |
| E5 | "Written on" and "changed on" are right, cannot be set by the page, and are on the print |
| E6 | Family A can neither read, write, change nor remove B's, whatever ids it sends; a sibling's id does not help; child, operator and signed-out callers get nothing |
| E7 | A stopped and a withdrawn lesson keep their lines and can be samples |
| E8 | No key, no "why" and no guidance on the print, for every kind of question |
| E9 | What was typed as a title, note, answer or name is text on the page and the print, never markup |
| E10 | The typed cover name is not sent and not stored; notes are in no log |
| E11 | Real Chrome: write, change, take out, pick, print; 320 px and doubled text; the pages of a long log rendered and looked at |
| E12 | The time without use signs the parent out here too, and the record is gone from the screen |
| E13 | Without a subscription it all works; the upgrade keeps existing data, and a failed one changes nothing |
| E14 | Each safeguard taken out in turn is noticed |

## 7. Not in this slice

Photos, recordings and uploads of writing (they need a decision on storing files); other states; scholarship families;
certificates (D19, open); sending anything to a district or an evaluator; rating the "all grades" habits.

## 8. For the parent to decide (building can start with the choices above)

1. Is the list of kinds right for what you do away from the screen?
2. Should the print show how many were right at the first try, or only what was done?
