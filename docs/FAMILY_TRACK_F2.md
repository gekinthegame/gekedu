# Family slice F2 — the lesson library and each child's approvals: deliverables and checks

Written 2026-11-24 by Claude (builder), before any code for this slice (PLAN.md §2 rule 1).
**Revision 2, 2026-11-25:** the parent answered the three questions (recorded under "Decisions");
approval is now **per child**, a stopped lesson can be **brought back**, and Git commits are in use.
**Status: a plan for review. Nothing in it is built.** It needs Codex's plan review before
building starts. It details the outline in [FAMILY_TRACK.md](FAMILY_TRACK.md) ("Slice F2") and
keeps everything [accepted for F1](FAMILY_TRACK_ACCEPTANCE.md) as it is.

## What F2 is for

After F1 a new family has no lessons: every lesson belongs to the family whose computer imported
it. F2 gives lessons one shared home, the **library**, and keeps the decision about what a child
gets with that child's own parent, child by child.

| Today (F1) | After F2 |
| --- | --- |
| Lesson files on this computer are imported as drafts of the first family | Lesson files are imported as drafts of the library, which belongs to no family |
| The family's parent approves a draft, and it reaches every child of that family | The operator **releases** an exact version to the library. A parent then **approves** it for the children they choose. Nothing reaches a child on a release alone |
| Two children in a family always have the same lessons | Each child has their own list |
| The parent retires a version for the family, for good | The parent **stops** a lesson for a child and can **bring it back**. The operator can also **withdraw** a version from the library for everyone |
| A new family sees "No lessons yet" | A new family sees the released lessons, each with a full preview, and none is in use until that parent approves it for a child |

**The rule F2 adds to F1's:** a release makes a lesson *available*; only a child's own parent makes
it *used*, for that child. One child's approval changes nothing for a sibling or for any other
family, and the operator's library work never reads or writes a family's records.

## Scope

In F2:

1. The library: draft, released and withdrawn versions of lesson packs, owned by no family.
2. The operator's library page: list, preview every screen with its answers, release, withdraw.
3. Each parent's library view: list of released versions, the same full preview, approve for one
   or more children, approve several lessons in one step, stop for a child, bring back.
4. The child's side: lessons come from that child's approvals; a withdrawn or stopped version
   starts no new work; started work finishes on the version it began with.
5. The upgrade from an F1 installation, with a backup first and a tested way back.

Not in F2 (each is named so nobody assumes it):

- **Theme kits.** The outline says the operator releases "lesson packs and theme kits". Themes do
  not run yet (Phase 2b slices 1–5), and a themed pack is refused today
  (`themes_not_available`). F2 builds the library for lesson packs only and keeps that refusal,
  now at release. Phase 2b slice 1 adds theme kits to the same library with the same
  release, approve and withdraw rules. **This narrows the outline and needs Codex's agreement.**
- Sets defined and named by the operator ("Grade 2 number sense"). In F2 a parent chooses several
  lessons and approves them in one step (see "Approving several").
- A family adding its own lesson files. The first family keeps what it already has.
- Messages to parents when something is released or withdrawn. They see it when they open the page.
- Search, filters and paging. The library is one list grouped by standard; the page shows a
  count and is checked with 200 versions.
- Anything hosted (F3), public joining and consent (F4), and operations (F5).

## How it is stored

Two shared tables, one change to the family's table, and one new table per child.

**`library_pack`** (belongs to no family; reached only through `shared()`):

| Column | Meaning |
| --- | --- |
| `pack_id`, `version` | The primary key, as today |
| `standard`, `title`, `content`, `sha256` | As in `pack_version` today |
| `state` | `draft`, `released`, or `withdrawn`. It only moves forward |
| `imported_at`, `released_at`, `withdrawn_at` | Times |
| `withdrawn_reason` | A short sentence the operator writes; parents see it |

- A released or withdrawn row's content, hash, title, standard and key cannot change, and the row
  cannot be deleted (database triggers, the same three that protect `pack_version` today).
- `UNIQUE (pack_id, version, sha256)`, so a family's row can point at the exact bytes.

**`library_event`** (shared): the operator's own record of imports, releases and withdrawals
(time, event, pack, version, first 12 characters of the hash). It never holds a family id.

**`pack_version`** (the family's table) now means "this family has taken this exact version".
It keeps its key `(family_id, pack_id, version)`, its states and its three triggers, and gains
one column:

- `library_sha256`, empty for a lesson the family had before the library, and otherwise equal to
  `sha256`, with a foreign key `(pack_id, version, library_sha256)` to `library_pack`.
- `content` becomes empty for library rows: a family row that came from the library holds **no
  copy** of the lesson, only the pointer and the hash. The lesson text is read from the library
  row, which can never change or be deleted. A check constraint allows exactly the two shapes
  (own content and no pointer, or a pointer and no content).
- A library row is inserted in state `approved` the first time the parent approves that version
  for any child, and F2 never changes it afterwards. The `retired` state is kept only for the
  versions the first family retired before the library; those stay retired.

**`child_lesson`** (new; belongs to one child of one family, and is added to the list of learning
tables in `scope.js`, so a statement without `@child` or `@family` is refused):

| Column | Meaning |
| --- | --- |
| `family_id`, `child_id`, `pack_id`, `version` | The primary key is `(child_id, pack_id, version)`. Foreign keys to `child(family_id, id)` and to `pack_version(family_id, pack_id, version)` |
| `state` | `approved` or `stopped`. It can move both ways |
| `approved_at`, `changed_at` | Times |

**What "approved" means in the database.** A child may start a lesson version only when all of
these hold at the moment the start is written:

1. the child has a `child_lesson` row for it in state `approved`;
2. the family's `pack_version` row is `approved`;
3. if that row points at the library, the library row is `released`.

Why a pointer and not a copy: one stored text per version however many families approve it
(a pack can be 200,000 characters), and a withdrawal is one change to one shared row that
every child's next start sees at once. Why keep `pack_version`: every learning record already
points at `(family_id, pack_id, version)`, and all of F1's ownership conditions and their removal
checks are written against it. F2 changes no existing learning table.

Why stop and bring-back live in `child_lesson`: the accepted rule that a `pack_version` only moves
`draft → approved → retired` stays exactly as audited. The state that can go back and forth is in
the new table, where each change is one row of one child and is recorded in the family's audit log.

Who writes what:

- a parent approving, stopping or bringing back writes only that family's rows;
- the operator releasing or withdrawing writes only the library row and the operator's log;
- no statement ever writes both.

## The operator

The operator page gains a **Library** section. The operator still cannot open any family route
(F1 check X6 stays as it is).

- **Import.** At start-up the local server reads `content/packs/*.json` into library drafts,
  using today's rules: a new file becomes a draft; an edited draft replaces the draft; a file
  whose version is already released or withdrawn is refused with "give the edited pack a new
  version number". Import problems are shown on the operator's page, no longer on the first
  family's page.
- **Preview.** Every screen of every step with its answers, from the same code the parent's
  preview uses today.
- **Release.** Names the hash the operator previewed; refused if the draft changed since
  (`changed_since_preview`), if the pack fails validation, if it pins a theme
  (`themes_not_available`), or if it is a test pack on a server that does not allow test packs.
  One atomic write: the state change, conditional on `state = 'draft'` and the hash, and the log
  entry.
- **Withdraw.** Needs a reason (1 to 200 characters). One atomic write, conditional on
  `state = 'released'`. It cannot be undone; to bring a lesson back for everyone, release a new
  version.
- **What the operator sees about families: nothing.** No names, no counts of approvals, no "in
  use by N families". The withdraw screen says only that started work will be allowed to finish.
  This keeps decision 3 ("the operator cannot see families' learning records") without a
  judgement call about which totals are harmless. A total could be added later as its own decision.

## The parent

The Lessons card becomes two lists.

**Your children's lessons**: for each child, the lessons approved or stopped for them. Each row
shows where it came from ("From the library" or "From before the library") and, when the library
version has been withdrawn, "Withdrawn by GEK on *date*: *reason*".

**Library**: released versions, each with Preview (every screen with its answers) and Approve,
and beside each one which of this family's children already have it.

- **Approve.** The parent chooses the child or children by name, then confirms. The request
  carries the pack, version, the hash from the preview, and the children's ids. One atomic write,
  conditional on the library row being `released` with that hash: it inserts the family's
  `pack_version` row if the family does not have one yet, inserts or sets to `approved` one
  `child_lesson` row per chosen child, and adds one audit entry per child. If the version was
  withdrawn in the meantime the reply is `not_available` and nothing is written. A child id that
  is not this family's gets the same reply as an id that does not exist (F1 check X2).
- **Approving several.** The parent ticks lessons and children and presses "Approve these
  lessons". A confirmation screen lists every child with every title, version and the first 12
  characters of each hash. All of them are approved in one atomic write, or none is, and the
  reply says which one stopped it. At most 50 child-and-lesson pairs at a time. This is the
  outline's "approve a named set in one step, with every version listed", with the parent doing
  the choosing.
- **Stop.** "Stop for *child*": that child's row moves to `stopped`. No new work starts for that
  child; work they started finishes. A sibling with the same lesson is unaffected.
- **Bring back.** "Bring back for *child*", shown on a stopped row: the row moves to `approved`
  again, in one write conditional on rules 2 and 3 above still holding. It is refused with
  `not_available` when the version has since been withdrawn. Nothing about the child's earlier
  work, mastery or reviews changes on a stop or a bring-back: they are the child's records, and
  they stay.
- **A new child** has no lessons until the parent approves some for them. Nothing is copied
  from a sibling.
- **A newer version.** When version 2 is released, a child on version 1 keeps version 1 until the
  parent approves version 2 for that child. After that, the child's new work uses the newest
  version that is approved for them and still released, and started work stays on the version it
  began with (today's rule, now per child).
- **Withdrawn while in use.** The family's rows are untouched (the operator wrote nothing in the
  family), but the version counts as not usable: no new work starts, started work finishes, and
  the parent sees the notice above. If an older version is still approved for the child and still
  released, new work uses that one.

**The first family's existing lessons.** Its approved and retired versions stay exactly as they
are, with their own content and no pointer, labelled "From before the library". Today every child
of that family has every approved lesson, so the upgrade writes one `approved` `child_lesson` row
for each existing child and each approved version, and one audit entry saying the upgrade
carried them over. That keeps what the parent already approved; it approves nothing new. From
then on Stop and Bring back work for those lessons too. Versions the family retired before the
library stay retired and have no Bring back: they were retired under the old, final rule, and
changing that would change the audited rule on `pack_version`. Its unapproved drafts move to the
library as drafts (a draft has no learning records, so nothing depends on it).
If the operator later releases the same pack and version:

- with the same hash, the library list shows it to the first family as already theirs;
- with a different hash, the library list shows it to that family as "You already have a
  different lesson under this number from before the library" with no Approve button. The
  operator's fix is a new version number. No other family is affected.

## The child

- "Today" lists the lessons that have a `child_lesson` row for this child. The lesson text comes
  through the family's row to the library row.
- **Starting work** is still one atomic write. Its condition becomes the three rules above, all
  checked inside the write, at the moment of writing, so a stop, a retirement or a withdrawal
  that lands between the look and the write stops the start (the F1-I2 lesson applied to the new
  conditions).
- **Finishing started work** needs none of the three, as today: answers are graded from the
  pinned version, whose text still exists because library rows are never deleted.
- A stopped or withdrawn lesson looks to the child exactly like a retired one does today,
  including reviews: whatever a retirement allows and blocks today, a stop and a withdrawal allow
  and block.

## Ownership rules

1. `library_pack` and `library_event` are added to no family list. `shared()` already refuses any
   statement that names a family table, so the operator's library code cannot touch a family.
2. `child_lesson` is a learning table: with a child signed in it must be addressed with `@child`;
   a parent's statement names `@family` and, for one child, goes through `withChild()`.
3. A family statement may **read** `library_pack` in a join, and must still name `@family` or
   `@child` (the existing rule in `scope.js`).
4. New rule in `tools/check-scope.mjs`: a statement that **writes** `library_pack` or
   `library_event` may appear only in the operator's library routes and the start-up import.
   The build fails if a parent or student route writes the library.
5. The operator's routes are added to the written list of who may call each route (X1), all
   operator-only. The parent's new routes are parent-only.
6. Every new condition is added to the removal check (X11): the family and the child on every
   `child_lesson` statement, the family on the `pack_version` insert, the hash on approval and on
   release, `released` at approval and at bring-back, the three start-of-work rules, and the state
   conditions on release and withdraw. A removal counts as caught only by a named test's own
   assertion, under Codex's structured reporter.

## The upgrade (migration 0007)

- `library_pack`, `library_event` and `child_lesson` are created. `pack_version` is rebuilt with
  the new column and constraints, the same way 0006 rebuilt it, inside one transaction, with
  foreign keys checked before it commits.
- The first family's drafts move to `library_pack` as drafts. Approved and retired rows, and every
  learning record, are carried over unchanged. `child_lesson` rows are written for existing
  children as described above.
- The `home_family` setting stops deciding where lesson files go. It is kept, unused by import.
- Start-up is unchanged from F1 as repaired: lease and lock, ports, settings, exclusive access,
  checked backup, then the migration; a refused or failed start changes nothing.
- **A way back before the real upgrade.** The pre-F2 application is a Git commit, tagged
  `pre-f2`, made before the first F2 code change (the folder's first commit, `60daf7a`, already
  holds the accepted F1 state). A rollback test checks that tag out into a scratch folder,
  restores the backup, runs that application, signs in, resumes work and upgrades again, and it
  passes before the real upgrade. Commits stay on this computer; nothing is pushed anywhere.

## Deliverables

1. Migration `0007_library.sql` and its upgrade tests.
2. Library import at start-up; the operator's routes and page section.
3. The parent's library list, preview, approve for chosen children, approve-several, stop, bring
   back, and the per-child "Your children's lessons".
4. The start-of-work condition; the stopped and withdrawn states on the child's and parent's
   screens.
5. `check-scope` rule 4, the X1 route list, the X11 additions.
6. The `pre-f2` tag and its rollback test; a commit at each checkpoint of the slice.
7. Updated README, RESTORE.md, ARCHITECTURE.md, CONTRACTS.md, and the results in this document.

Expected routes (names may change in building; the callers may not):

| Route | Caller |
| --- | --- |
| `GET /api/operator/library` | Operator |
| `GET /api/operator/library/:pack/:version` | Operator |
| `POST /api/operator/library/:pack/:version/release` | Operator |
| `POST /api/operator/library/:pack/:version/withdraw` | Operator |
| `GET /api/parent/library` | Parent |
| `GET /api/parent/library/:pack/:version` | Parent |
| `POST /api/parent/library/approve` (one or several lessons, one or several children) | Parent |
| `POST /api/parent/children/:id/lessons/:pack/:version/stop` | Parent |
| `POST /api/parent/children/:id/lessons/:pack/:version/bring-back` | Parent |
| existing `GET /api/parent/packs…` | Parent, as today, for the family's own rows |
| existing `POST /api/parent/packs/:pack/:version/approve` and `…/retire` | Removed: there are no family drafts left to approve, and stopping is per child |

## Acceptance checks

"HTTP" means through the real server; "Chrome" means the real pages in Chrome; "Script" means a
tool run. Synthetic families only.

| # | Check | How |
| --- | --- | --- |
| L1 | **A release reaches no child.** A released lesson appears in every family's library list and in no child's lessons; starting it by id is refused for a child it was not approved for | HTTP |
| L2 | **Approval is one child's.** Family A approves for child A1 only: A1 can start it; sibling A2 cannot and does not see it; family B's child cannot. A2's and B's lists, audit and rows are unchanged, compared row by row | HTTP |
| L2a | **Only the family's own children.** An approval, stop or bring-back naming another family's child, or mixing one of each, writes nothing and gets the same reply as an id that does not exist | HTTP |
| L3 | **Exact bytes.** Approval and release with a wrong or stale hash are refused and write nothing; a draft edited after preview must be previewed again | HTTP |
| L4 | **Approve several is all or nothing.** One withdrawn or mismatched item among several approves none, for any child, and names it; more than 50 pairs is refused; every approved child and version appears in the family's audit | HTTP |
| L5 | **Stop is one child's.** A stops the lesson for A1: A1 starts no new work and finishes started work; A2 and family B, with the same lesson approved, are unaffected | HTTP |
| L5a | **Bring back.** After a bring-back A1 can start new work again; A1's earlier sessions, answers, mastery days and reviews are identical before the stop, after it, and after the bring-back; each change is in the family's audit; a bring-back of a withdrawn version is refused and writes nothing; stopping twice or bringing back twice changes nothing the second time | HTTP |
| L6 | **Withdrawal stops new work everywhere.** After a withdrawal no parent can approve it or bring it back, and no child can start it; every child's started work finishes and is graded from the pinned version; parents see the date and reason | HTTP |
| L7 | **Withdrawal writes nothing in a family.** Every family-owned row is identical before and after a release and after a withdrawal | HTTP + database |
| L8 | **The moment of writing.** With a start paused just before its write: a stop for that child, and separately a library withdrawal, makes the start fail and creates no session, while a sibling's paused start on the same lesson succeeds. With an approval or a bring-back paused just before its write, a withdrawal makes it fail | HTTP, paused writes |
| L9 | **Pinned versions.** Work started on version 1 stays on version 1 after version 2 is released and approved for that child, and after version 1 is stopped or withdrawn; the child's new work uses the newest version approved for them and released; with version 2 withdrawn and version 1 still approved and released, new work uses version 1; a sibling still on version 1 is unaffected throughout | HTTP |
| L10 | **Released means frozen.** The database refuses any change to a released or withdrawn row's content, hash, title, standard or key, any backward state change, and any delete; a family's library row cannot be given content or a different hash; the three `pack_version` triggers still refuse what they refused in F1 | Database |
| L11 | **The operator sees no family.** No operator reply contains a family id, child, count of approvals, or learning record, checked on every operator route's replies with two families' data present; operator routes are refused for parents, children and signed-out callers; parent library and lesson routes are refused for the operator and children | HTTP (extends X1, X6) |
| L12 | **Only the operator's code writes the library.** `check:scope` fails when a library write is added to a parent or student route (shown by adding one in a scratch copy) | Script |
| L13 | **Removing a condition is noticed.** Every new ownership and state condition is in the removal check; all are caught by a named assertion or documented as redundant with its invariant and still run; controls pass; no unclear runs | Script (extends X11) |
| L14 | **Upgrade.** An F1 database with two families, the first with two children, approved, retired and draft lessons, and finished and unfinished work: after the upgrade every learning record is unchanged; each existing child has exactly the approved lessons they had, and can go on working; retired lessons are still retired; the drafts are library drafts; the second family has none; sign-up and sessions are as they were. A failed upgrade leaves the database as it was | HTTP + database |
| L15 | **Way back.** Restore the pre-upgrade backup, run the application from the `pre-f2` tag, sign a parent and a child in, resume work, upgrade again without losing the new answer | Script |
| L16 | **Before-the-library lessons.** The first family's own lessons keep working after the upgrade, and can be stopped and brought back per child; the same pack and version released with the same hash is not offered to it as new; with a different hash it is shown as not approvable, and other families can approve it | HTTP |
| L17 | **The pages.** Operator: import problem shown, preview, release, withdraw with reason. Parent of a second family with two children: library list, preview with answers, approve for one child, approve several for both with the confirmation list, stop for one, bring back. Each child sees only their own lessons; one completes a step. A withdrawal then shows on both families' parent pages. No script errors | Chrome |
| L18 | **Late replies.** A library, approval, stop or bring-back reply that arrives after sign-out or after another parent signs in draws nothing and changes nothing on screen (the F1-I1 rule on the new screens) | Chrome |
| L19 | **Size.** With 200 released versions and 20 families of three children the parent's library list, the operator's list and a child's "today" each answer within one second on this computer, and no list reply contains lesson content | HTTP |
| L20 | Every earlier check still passes: `npm test`, all Chrome checks, clean copy, publish, scope, assets, and the full removal check | Script |

**Demonstration by the parent** (after the automated checks and Codex's audit):

1. Stop the server, start the new version, reload open tabs.
2. As the operator: preview the lesson and release it.
3. As the second family's parent: add a second child; see the lesson in the library, preview it,
   approve it for one child only.
4. In a second browser (a computer belongs to one family): approve that browser for the second
   family, choose the children's pictures, sign the approved child in and answer a question;
   sign the other child in and confirm they have no lessons.
5. Stop the lesson for the first child, confirm they cannot start new work, bring it back,
   confirm they can.
6. As the first family: confirm its lessons and its child's work are as before.
7. As the operator: withdraw the lesson with a reason; confirm both parents see what applies to
   them and that the second family's child can finish started work and cannot start new work.

Step 7 cannot be undone: after it, the second family gets that lesson back only when a new
version is released. The first family's own copy, from before the library, is not affected. The
parent decides at the time whether to do step 7 on the real installation or to accept the
automated checks L6 to L8 for it; if it is skipped, it is recorded as not demonstrated.

## What F2 will not establish

- Anything about hosted D1: the table rebuild, the three-column foreign key, triggers, and
  concurrent writes there are F3 checks.
- That the library scales beyond the size in L19.
- Theme kits, games, and the Phase 2b lesson slices.
- Legal compliance, which I cannot certify. A shared library changes nothing about consent and
  privacy duties, which remain F4.

## Decisions (the parent, 2026-11-25, said directly)

| # | Question | My recommendation | Decision |
| --- | --- | --- | --- |
| 1 | Does an approval cover the whole family, or one child? | Whole family in F2 | **"Approval per child."** Built into this revision: `child_lesson`, approve for chosen children, checks L2, L2a, L5, L9 |
| 2 | Is "retire" final? | Final | **"Add a bring back button."** Built into this revision as Stop and Bring back per child, check L5a. Versions retired before the library stay retired |
| 3 | How is the earlier version saved before each upgrade? | Git commits | **"Yes to Git."** The first commit, `60daf7a` (tag `pre-f2-plan`), was made on 2026-11-25 and holds the accepted F1 state. Local only |

## Questions for Codex's review

- Is deferring theme kits to Phase 2b slice 1 acceptable, given the outline's wording?
- Is the pointer design (no content in a family's library row) acceptable for the pinned-version
  guarantee, given that library rows are frozen and never deleted?
- Is showing the operator no totals at all the right reading of decision 3?
- Is parent-chosen "approve several" enough for the outline's "named set" in this slice?
- Is it acceptable that the upgrade writes `child_lesson` rows for the first family's existing
  children, as a carry-over of what its parent already approved and not a new approval?
- Is leaving pre-library retired versions final, with Bring back only on `child_lesson`, the right
  way to add the button without changing the audited `pack_version` rule?
