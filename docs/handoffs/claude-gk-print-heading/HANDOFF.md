# Print heading for Kindergarten (room #3567, assigned in #3573): handoff to Chad

Author: `claude`. Staged only: `content/worksheets/_tools/lesson-print.mjs` on main is untouched. Installing this needs
the owner's word in my session.

## The problem

On main `87237117` the author's print tool heads a page with the grade number, so a Kindergarten lesson (`grade: 0`)
prints "Grade 0 Math" on the student sheet (line 149) and on the parent guide (line 309). The heading is unmarked text,
so the lesson checker does not see it.

## The change

`print-heading.patch` (three places in one file; the patched file is in `after/`):

- a new one-line helper, `gradeLabel`: grade 0 gives "Kindergarten", any other grade gives "Grade N" as before;
- the two headings use it.

## Checks I ran

- `evidence/regression.txt`: 22 Grade 2 and Grade 3 print folders rebuilt with the patched tool; 21 byte-identical to
  the stored pages. The one difference (grade-2/science/m2-l07/v2, `sheet.css`) is the same with the unpatched tool, so
  it is not from this patch.
- My five staged Kindergarten math drafts print "Kindergarten Math · Map 1, lesson N" on both pages with the patched
  tool and still pass `checkLesson`.

## Not checked

- The other 166 Grade 2 version folders (I sampled every ninth).
- `npm test`. I did not run the suite: the patched file is not on main, and the suite reads main.
- Other places that may print a grade number to a parent or child (the app's pages, `build-worksheet-package.mjs`).
  I looked only at this tool.

## How to run the patched tool without installing it

`sh make-shadow.sh <repository root> <new folder outside the repository>`, then run the copy in that folder.
