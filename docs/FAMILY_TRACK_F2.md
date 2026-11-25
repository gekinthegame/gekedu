# Family slice F2 — the lesson library and each child's approvals: deliverables and checks

Written 2026-11-24 by Claude (builder), before any code for this slice (PLAN.md §2 rule 1).
**Revision 2, 2026-11-25:** the parent answered the three questions (recorded under "Decisions");
approval is now **per child**, a stopped lesson can be **brought back**, and Git commits are in use.
**Revision 3, 2026-11-25:** answers Codex's [plan review](FAMILY_TRACK_F2_PLAN_REVIEW.md) of
revision 2: findings F2-P1 to F2-P3, its clarifications, and its six rulings (see "Changes in
revision 3" at the end).
**Status, 2026-11-25: built, with its automated checks recorded under "Results" at the end. Not
yet audited by Codex, not yet demonstrated to the parent, and not yet run on the real
installation.** Revision 3 was [accepted for local implementation](FAMILY_TRACK_F2_PLAN_ACCEPTANCE.md);
that record closes F2-P1–P3 and names the checks to retain while building. It details the outline in [FAMILY_TRACK.md](FAMILY_TRACK.md) ("Slice F2") and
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

Two shared tables, one change to the family's table, one new table per child, and one new
family table that records approval requests.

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
It keeps its key `(family_id, pack_id, version)` and gains one column, `library_sha256`. After
the upgrade a row has exactly one of two shapes, enforced by a check constraint:

| Shape | `content` | `library_sha256` | Where it comes from |
| --- | --- | --- | --- |
| **Own copy** | the lesson text | empty | A version the first family approved or retired before the library |
| **Pointer** | empty | equal to `sha256` | A version approved from the library. Foreign key `(pack_id, version, library_sha256)` to `library_pack` |

- A pointer row holds **no copy** of the lesson. The text is read from the library row, which can
  never change or be deleted.
- A family row is no longer ever a draft (drafts live in the library), so the `draft` state is
  removed from this table: a row is `approved` or `retired`.
- A pointer row is inserted `approved` the first time the parent approves that version for any
  child, and F2 never changes it afterwards. `retired` remains only on the versions the first
  family retired before the library; those stay retired.
- **The three protecting rules are rewritten in migration 0007, not kept as they are** (audit
  finding F2-P1). F1's rule compared with `<>`, which says nothing when a value is empty, and
  did not know the new column; Codex's probe turned a pointer row into an own copy with different
  text in one update. The new rule refuses **every** update that changes `family_id`, `pack_id`,
  `version`, `content`, `sha256`, `library_sha256`, `title` or `standard`, in any state,
  comparing with `IS NOT` so that empty-to-text and text-to-empty count as changes. The only
  update a row accepts is `approved → retired`. A row is never deleted.

**`child_lesson`** (new; belongs to one child of one family, and is added to the list of learning
tables in `scope.js`, so a statement without `@child` or `@family` is refused):

| Column | Meaning |
| --- | --- |
| `family_id`, `child_id`, `pack_id`, `version` | The primary key is `(child_id, pack_id, version)`. Foreign keys to `child(family_id, id)` and to `pack_version(family_id, pack_id, version)` |
| `state` | `approved` or `stopped`. It can move both ways |
| `approved_at`, `changed_at` | Times |
| `change_id` | A fresh random id written by each change, used to guard its audit entry (see "No write is unconditional"). `library_pack` has the same column |

**When a child may start work: the three rules.** A child may start a lesson version only when
all of these hold at the moment the start is written:

1. the child has a `child_lesson` row for it in state `approved`;
2. the family's `pack_version` row is `approved`;
3. **no library version with the same pack, version and hash is withdrawn.**

Rule 3 is one rule for both shapes (audit finding F2-P2). For a pointer row it means "the library
row it points at is still released". For an own copy it means: if the operator released exactly
the same lesson (same pack, version and hash) and later withdrew it, the own copy stops too; an
own copy with a different hash under the same number, or with no library version at all, is
not affected. It is a read of shared information by the family's own statement. The operator
still reads and writes nothing in a family.

Why a pointer and not a copy: one stored text per version however many families approve it
(a pack can be 200,000 characters), and a withdrawal is one change to one shared row that
every child's next start sees at once. Why keep `pack_version`: every learning record already
points at `(family_id, pack_id, version)`, and all of F1's ownership conditions and their removal
checks are written against it. F2 changes no existing learning table.

Why stop and bring-back live in `child_lesson`: a `pack_version` still only moves forward
(`approved → retired`), as audited in F1. The state that can go back and forth is in
the new table, where each change is one row of one child and is recorded in the family's audit log.

Who writes what:

- a parent approving, stopping or bringing back writes only that family's rows;
- the operator releasing or withdrawing writes only the library row and the operator's log;
- no statement ever writes both.

**No write is unconditional** (Codex's clarification). The database adapter commits a batch even
when one of its statements changed nothing, so "check the count afterwards" is too late: Codex's
probe committed one of two approvals and both audit entries. Every F2 write therefore carries its
own guard inside the batch:

- **Writes of one row** (release, withdraw, stop, bring back): the conditional update also stamps
  the row with a fresh random change id; the log or audit entry in the same batch is an
  `INSERT … SELECT` that produces a row only if that change id is now on the row. Nothing
  changed means nothing logged.
- **Approvals** (one or many child-and-lesson pairs): the batch ends by recording the request in
  `approval_request` with `applied` computed, inside the database, as "every pair named in this
  request is now approved, and exactly the expected rows were written". The table accepts only
  `applied = 1`, so if any pair did not line up the final statement fails and the whole batch,
  audit entries included, is undone. This is the mechanism F1 already uses for session switches.
  The request id is chosen by the browser, so sending the same request again changes nothing and
  returns the recorded outcome.

**`approval_request`** (new; a family table): `family_id`, `id`, `created_at`, `pairs`,
`applied CHECK (applied = 1)`; primary key `(family_id, id)`.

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
- **What the library shows the operator about families: nothing.** No names, no counts of
  approvals, no "in use by N families". The withdraw screen says only that started work will be
  allowed to finish. The count of registered families on the operator's overview, accepted in
  F1, stays as it is.
  This keeps decision 3 ("the operator cannot see families' learning records") without a
  judgement call about which totals are harmless. A total could be added later as its own decision.

## The parent

The Lessons card becomes two lists.

**Your family's lessons**: every version the family has taken, own copies and pointers alike.
Each row shows where it came from ("From the library" or "From before the library"), a Preview,
and, child by child, whether that child has it: *approved* (with Stop), *stopped* (with Bring
back), or *not approved* (with Approve). When rule 3 applies, the row says "Withdrawn by GEK on
*date*: *reason*" and offers no Approve or Bring back. A version retired before the library is
listed as "Retired before the library" with its history and no buttons.

**Library**: released versions the family has not taken, each with Preview (every screen with its
answers) and Approve. A released version the family already has is not repeated here; it is in
the first list, where every child without it still has an Approve button (audit finding F2-P3).

- **Approve.** The parent chooses the child or children by name, then confirms. The request
  carries a request id, the pack, version, the hash from the preview, and the children's ids.
  The server takes one of two paths, decided by what the family already has, and both end in
  the guarded batch described above:
  - **The family has this pack and version already** (an own copy or a pointer): the request's
    hash must equal the family row's hash, the row must be `approved`, and rule 3 must hold. The
    write inserts, or sets to `approved`, one `child_lesson` row per chosen child and one audit
    entry per child. The family row is not touched. This is how a child added later, or a
    sibling who never had it, gets a lesson the family approved before the library, whether or
    not the library holds that version (F2-P3).
  - **The family does not have it:** the library row must be `released` with that hash. The
    write inserts the family's pointer row, then the `child_lesson` rows and audit entries.

  Replies: `not_available` when the version is withdrawn or not released; `changed_since_preview`
  when the hash differs from the library's; `different_lesson_in_family` when the family holds
  the same pack and version with another hash; `retired` for a version retired before the
  library. In each case nothing is written. A child id that is not this family's gets the same
  reply as an id that does not exist (F1 check X2).
- **Approving several.** The parent ticks lessons and children and presses "Approve these
  lessons". A confirmation screen lists every child with every title, version and the first 12
  characters of each hash. All of them are approved in one atomic write, or none is, and the
  reply says which one stopped it. At most 50 child-and-lesson pairs at a time. This is the
  outline's "approve a named set in one step, with every version listed", with the parent doing
  the choosing.
- **Stop.** "Stop for *child*": that child's row moves to `stopped`. No new work starts for that
  child; work they started finishes. A sibling with the same lesson is unaffected. Stopping a
  lesson that is already stopped changes nothing and adds no audit entry.
- **Bring back.** "Bring back for *child*", shown on a stopped row: the row moves to `approved`
  again, in one write conditional on rules 2 and 3 above still holding. It is refused with
  `not_available` when the version has since been withdrawn. Bringing back a lesson that is
  already approved changes nothing and adds no audit entry. Nothing about the child's earlier
  work, mastery or reviews changes on a stop or a bring-back: they are the child's records, and
  they stay.
- **A new child** has no lessons until the parent approves some for them, from either list.
  Nothing is copied from a sibling.
- **A newer version.** When version 2 is released, a child on version 1 keeps version 1 until the
  parent approves version 2 for that child. After that, the child's new work uses the newest
  version that is approved for them and passes rule 3, and started work stays on the version it
  began with (today's rule, now per child).
- **Withdrawn while in use.** The family's rows are untouched (the operator wrote nothing in the
  family), but under rule 3 the version counts as not usable: no new work starts, started work
  finishes, and the parent sees the notice above. If an older version is still approved for the
  child and passes rule 3, new work uses that one.

**The first family's existing lessons.** Its approved and retired versions stay as own copies,
labelled "From before the library". Today every child of that family has every approved lesson,
so the upgrade writes one `approved` `child_lesson` row for each child that exists at the
upgrade and each version **that child's own family** has approved (joined on the family, never
across families), and one audit entry saying the upgrade carried them over. That keeps what the
parent already approved; it approves nothing new, nothing for a family without approvals, and
nothing for a child added later. From then on Approve, Stop and Bring back work for those
lessons per child. Versions the family retired before the library stay retired, with no Approve
or Bring back: they were retired under the old, final rule, which F2 keeps. They remain visible
as history to the parent, and a child who worked on one still sees it and can finish started
work. Its unapproved drafts move to the library as drafts (a draft has no learning records, so
nothing depends on it); no family's learning records, children, audit details or other files
enter the library.

The lesson file on this computer is the same file the first family approved, so once the
operator releases it the library version and the first family's own copy have the same pack,
version and hash. What follows:

- **Same hash.** The first family keeps its own copy and is not offered the library version as
  new. Other families approve the library version. If the operator withdraws it, rule 3 stops
  new work on the first family's own copy as well.
- **Different hash under the same number.** The library version is shown to the first family as
  "You already have a different lesson under this number from before the library", with no
  Approve button; the operator's fix is a new version number. The first family's own copy is
  not affected by anything done to that library version, and can still be approved for its
  children. No other family is affected.

## The child

- "Today" lists the lessons that have a `child_lesson` row for this child, and any lesson this
  child has work on (so history and unfinished work on a stopped, withdrawn or
  retired-before-the-library version stay reachable). The lesson text comes from the family's
  own copy or, through the pointer, from the library row.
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
2. `approval_request` is a family table. `child_lesson` is a learning table: with a child signed in it must be addressed with `@child`;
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
   release, `released` at approval, rule 3 at approval, bring-back and start, the three
   start-of-work rules, the two approval paths' conditions, the change-id conditions on log and
   audit entries, and the state conditions on release and withdraw. A removal counts as caught only by a named test's own
   assertion, under Codex's structured reporter.

## The upgrade (migration 0007)

- `library_pack`, `library_event`, `child_lesson` and `approval_request` are created.
  `pack_version` is rebuilt with the new column, the two-shape constraint and the rewritten
  protecting rules, the same way 0006 rebuilt it, inside one transaction, with foreign keys
  checked before it commits.
- The first family's drafts move to `library_pack` as drafts. Approved and retired rows, and every
  learning record, are carried over unchanged. `child_lesson` rows are written for existing
  children as described above.
- The `home_family` setting stops deciding where lesson files go. It is kept, unused by import.
- Start-up is unchanged from F1 as repaired: lease and lock, ports, settings, exclusive access,
  checked backup, then the migration; a refused or failed start changes nothing.
- **A way back before the real upgrade.** The pre-F2 application is a Git commit, tagged
  `pre-f2`, made before the first F2 code change (the folder's first commit, `60daf7a`, already
  holds the accepted F1 state). A rollback test checks that tag out into a scratch folder,
  restores the matching backup, runs that application, signs in, resumes work and upgrades again,
  and it passes before the real upgrade. The existing `pre-f2-plan` tag is only a marker; it is
  not that test. Commits stay on this computer; nothing is pushed anywhere.

## Deliverables

1. Migration `0007_library.sql` and its upgrade tests.
2. Library import at start-up; the operator's routes and page section.
3. The parent's library list, preview, approve for chosen children, approve-several, stop, bring
   back, and the per-child states in "Your family's lessons".
4. The start-of-work condition; the stopped and withdrawn states on the child's and parent's
   screens.
5. `check-scope` rule 4, the X1 route list, the X11 additions.
6. The `pre-f2` tag and its rollback test; a commit at each checkpoint of the slice.
7. Updated README, RESTORE.md, ARCHITECTURE.md, CONTRACTS.md, and the results in this document.
8. A note in PHASE_2B.md slice 1 naming its added gates: theme kits enter the library with
   exact-version release, per-child approval and withdrawal before any themed pack can be
   released. F2's acceptance approves no theme and no game.

Expected routes (names may change in building; the callers may not):

| Route | Caller |
| --- | --- |
| `GET /api/operator/library` | Operator |
| `GET /api/operator/library/:pack/:version` | Operator |
| `POST /api/operator/library/:pack/:version/release` | Operator |
| `POST /api/operator/library/:pack/:version/withdraw` | Operator |
| `GET /api/parent/library` | Parent |
| `GET /api/parent/library/:pack/:version` | Parent |
| `POST /api/parent/lessons/approve` (one or several lessons, one or several children; library versions and the family's own versions) | Parent |
| `POST /api/parent/children/:id/lessons/:pack/:version/stop` | Parent |
| `POST /api/parent/children/:id/lessons/:pack/:version/bring-back` | Parent |
| existing `GET /api/parent/packs…` | Parent, as today, for the family's own rows, now with each child's state and the preview of own copies and pointers |
| existing `POST /api/parent/packs/:pack/:version/approve` and `…/retire` | Removed: there are no family drafts left to approve, and stopping is per child |

## Acceptance checks

"HTTP" means through the real server; "Chrome" means the real pages in Chrome; "Script" means a
tool run. Synthetic families only.

| # | Check | How |
| --- | --- | --- |
| L1 | **A release reaches no child.** A released lesson appears in every family's library list and in no child's lessons; starting it by id is refused for a child it was not approved for | HTTP |
| L2 | **Approval is one child's.** Family A approves for child A1 only: A1 can start it; sibling A2 cannot and does not see it; family B's child cannot. A2's and B's lists, audit and rows are unchanged, compared row by row | HTTP |
| L2a | **Only the family's own children.** An approval, stop or bring-back naming another family's child, or mixing one of each, writes nothing and gets the same reply as an id that does not exist | HTTP |
| L3 | **Exact bytes.** Approval and release with a wrong or stale hash are refused and write nothing; a draft edited after preview must be previewed again. With a release paused just before its write, an edit to the draft makes it fail with no state change and no log entry | HTTP, paused writes |
| L4 | **Approve several is all or nothing.** One withdrawn or mismatched item among several approves none, for any child, and names it; more than 50 pairs is refused; every approved child and version appears in the family's audit. **Paused case:** a request for two lessons and two children passes its first look, is paused before its write, and one of the lessons is withdrawn: afterwards there are zero new family rows, zero child approvals, zero audit entries and no recorded request. Sending an applied request again with the same id changes nothing and adds no audit entry | HTTP, paused writes |
| L5 | **Stop is one child's.** A stops the lesson for A1: A1 starts no new work and finishes started work; A2 and family B, with the same lesson approved, are unaffected | HTTP |
| L5a | **Bring back.** After a bring-back A1 can start new work again; A1's earlier sessions, answers, mastery days and reviews are identical before the stop, after it, and after the bring-back; each change is in the family's audit exactly once; a bring-back of a withdrawn version is refused and writes nothing; stopping twice or bringing back twice changes no row and adds no audit entry the second time | HTTP |
| L6 | **Withdrawal stops new work everywhere, by exact lesson.** Fixture: family B holds a pointer to version 1; family A holds an own copy of version 1 with the **same** hash; family C holds an own copy under the same number with a **different** hash; family D holds an own copy of a lesson the library never had. After version 1 is withdrawn: no parent can approve it or bring it back and no child of A or B can start it; every child's started work finishes and is graded from the pinned version; A's and B's parents see the date and reason. C and D are unaffected: their children start new work and their parents can approve and bring back | HTTP |
| L7 | **Withdrawal writes nothing in a family.** Every family-owned row is identical before and after a release and after a withdrawal | HTTP + database |
| L8 | **The moment of writing.** With child A1's start paused just before its write: a stop for A1 makes it fail and creates no session, while sibling A2's paused start on the same lesson **succeeds**. Separately, a withdrawal of that version makes **both** A1's and A2's paused starts fail, and the paused start of a child in another family holding the same hash as an own copy. With an approval or a bring-back paused just before its write, a withdrawal makes it fail with nothing written | HTTP, paused writes |
| L9 | **Pinned versions.** Work started on version 1 stays on version 1 after version 2 is released and approved for that child, and after version 1 is stopped or withdrawn; the child's new work uses the newest version approved for them that passes rule 3; with version 2 withdrawn and version 1 still approved and passing rule 3, new work uses version 1; a sibling still on version 1 is unaffected throughout | HTTP |
| L10 | **Frozen.** The database refuses any change to a released or withdrawn library row's content, hash, title, standard or key, any backward state change, and any delete. On `pack_version`, for an own copy and for a pointer, each of these is refused: changing any one of family, pack, version, content, hash, pointer, title or standard; **the combined flip pointer → own copy** (set content, clear the pointer, in one update); **the combined flip own copy → pointer** (clear content, set the pointer); any state change other than approved → retired; any delete. After each refused attempt, work started earlier still reads byte-identical lesson text, compared by hash | Database |
| L11 | **The operator sees no family.** No library reply to the operator contains a family id, child, count of approvals, or learning record, checked on every operator route's replies with two families' data present (the overview's count of registered families, accepted in F1, is the one family number anywhere); operator routes are refused for parents, children and signed-out callers; parent library and lesson routes are refused for the operator and children | HTTP (extends X1, X6) |
| L12 | **Only the operator's code writes the library.** `check:scope` fails when a library write is added to a parent or student route (shown by adding one in a scratch copy) | Script |
| L13 | **Removing a condition is noticed.** Every new ownership and state condition is in the removal check; all are caught by a named assertion or documented as redundant with its invariant and still run; controls pass; no unclear runs | Script (extends X11) |
| L14 | **Upgrade.** An F1 database with three families: the first with two children, approved, retired and draft lessons, and finished and unfinished work; the second with a child and approved lessons of its own; the third with a child and none. After the upgrade every learning table is identical **row by row** to before; each existing child has an approval for exactly the versions **their own family** had approved, and none of another family's; the third family's child has none; retired lessons are still retired and visible as history; only drafts became library drafts and the library holds no family id, child, audit detail or learning record; sign-up and sessions are as they were. A child added after the upgrade starts with no lessons. A failed upgrade leaves the database as it was | HTTP + database |
| L15 | **Way back.** Using the application checked out from the `pre-f2` tag and the backup the upgrade made: restore, run that application, sign a parent and a child in, resume work, upgrade again without losing the new answer. Run and passed before the real upgrade | Script |
| L16 | **Before-the-library lessons.** The first family's own lessons keep working after the upgrade, and can be stopped and brought back per child. **A child added after the upgrade** starts empty; the parent previews an own-copy lesson and approves it for that child, with the library holding (a) no such version, (b) a draft of it, (c) a different hash under the same number: in each case only that child gains it. An existing sibling who lacks one lesson can be given it the same way. The same pack and version released with the same hash is not offered as new, and every child without it still has an Approve control; with a different hash the library version is shown as not approvable for this family while other families can approve it. A version retired before the library cannot be approved for anyone | HTTP |
| L17 | **The pages.** Operator: import problem shown, preview, release, withdraw with reason. Parent of a second family with two children: library list, preview with answers, approve for one child, approve several for both with the confirmation list, stop for one, bring back. First family: add a child, see that they have no lessons, approve an own-copy lesson for them from "Your family's lessons". Each child sees only their own lessons; one completes a step. A withdrawal then shows on the parent pages it applies to. No script errors | Chrome |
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
6. As the first family: confirm its lessons and its child's work are as before. Add a child,
   confirm they have no lessons, approve the existing lesson for them, then stop it again if the
   child was only for the test.
7. As the operator: withdraw the lesson with a reason; confirm the parents see the notice and
   that children can finish started work and cannot start new work.

**Step 7 would stop the lesson for the first family's real child too.** The released lesson and
the first family's own copy are the same file, so they have the same hash, and rule 3 applies to
both. A withdrawal cannot be undone; the lesson comes back only as a new version, which each
parent then approves. So on the real installation step 7 is done only if the parent chooses to,
at the time, knowing that. Otherwise it is recorded as not demonstrated, and the automated
checks L6 to L8 stand for it.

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

## Codex's rulings on revision 2 (2026-11-25)

| Point | Ruling, as applied here |
| --- | --- |
| Theme kits deferred to Phase 2b slice 1 | Accepted as an explicit scope change for this local slice. `themes_not_available` stays; slice 1 gains the gates in deliverable 8. F2's acceptance approves no theme or game |
| Pointer, not a copy | Accepted, subject to F2-P1 and F2-P2, both answered in this revision |
| The operator sees no approval or usage totals | Accepted. The F1 count of registered families stays |
| Parent-chosen "approve several" | Accepted for F2 as a **substitution** for operator-named sets, which remain unbuilt |
| Carry-over of existing approvals at upgrade | Accepted for children that exist at the upgrade, with an audit entry and row-by-row checks |
| Versions retired before the library stay final | Accepted as a narrow compatibility rule, labelled on the page |

## Changes in revision 3

| Codex's point | What changed |
| --- | --- |
| **F2-P1** the kept freeze rule let a pointer row become an own copy with different text | The three protecting rules are rewritten in 0007: every identifying and content column and the pointer are frozen in every state, compared with `IS NOT`; `draft` is removed from the family table; the two shapes are a table. L10 attempts the combined flip in both directions and checks started work still reads the same bytes |
| **F2-P2** withdrawal meant two things | One rule 3, by exact pack, version and hash, for pointers and own copies alike, used by start, approve, bring back, the parent's notice and the demonstration. L6 has the same-hash, different-hash and no-library fixtures; L8 is corrected (sibling succeeds after a stop, fails after a withdrawal) |
| **F2-P3** a child added later could not be given a before-the-library lesson | Approval has two explicit paths, and "Your family's lessons" shows an Approve control for every child without the lesson. L14, L16 and L17 cover a child added after the upgrade, a sibling lacking one lesson, and the different-hash case |
| Batches commit statements that changed nothing | "No write is unconditional": change ids for one-row writes, and `approval_request` with `applied = 1` for approvals. L3, L4, L5a and L8 have paused-write and no-duplicate-entry cases |
| Migration ownership | Carry-over is joined on the child's own family; L14 compares every learning row, with three families; nothing but drafts enters the library; retired history stays visible |
| Operator's family count | Kept, and said so |
| `pre-f2` tag and rollback test | L15 names the tag and the matching backup and must pass before the real upgrade |

Not changed: the parent's three decisions, the scope, the routes' callers, and F1.

## Results

### Built 2026-11-25; Codex's implementation audit, the parent's demonstration and the real upgrade are pending

Built from the Git tag `pre-f2` (commit `40b4b8c`), in local commits `bcba8b0` to the one named in
the handoff. Nothing was pushed, published or deployed. The real `.local-data-v2/` was read once,
as a scratch backup copy, to dry-run migration 0007 (see L14 below); it was not changed.

**What was built, against the deliverables**

| # | Deliverable | State |
| --- | --- | --- |
| 1 | Migration `0007_library.sql` and its upgrade tests | Built. `tests/api/library-upgrade.test.mjs` |
| 2 | Library import at start-up; the operator's routes and page section | Built. `api/src/library.js`, `site/js/studio.js` |
| 3 | The parent's library list, preview, approve for chosen children, approve several, stop, bring back, per-child states | Built. `api/src/learning.js`, `site/js/studio.js` |
| 4 | The start-of-work rules; stopped and withdrawn states on the child's and parent's screens | Built |
| 5 | `check-scope` rule, the X1 route list, the X11 additions | Built |
| 6 | The `pre-f2` tag and its rollback test; a commit at each step | Built. Also kept as `recovery/pre-f2/` (see "Differences") |
| 7 | README, RESTORE.md, ARCHITECTURE.md, CONTRACTS.md, these results | Updated |
| 8 | The note in PHASE_2B.md slice 1 about theme kits | Added |

**Differences from the accepted plan** (each is a choice made while building, for Codex to rule on)

1. **One more table, `approval_request_pair`.** The guard has to compare every pair of a request
   with what is now in the database. Listing up to 50 pairs inside one statement would need 200
   values, and hosted D1 allows 100 in a statement, so the pairs are written to a table first and
   the guard joins it. It also binds a request id to its exact pairs. It is a family table, with
   the same append-only rule as `approval_request`.
2. **Eligibility is decided in one place per write.** The statement that gives a child a lesson
   checks only that the child is this family's. Whether the version may be approved (family row
   approved, hash as named, not withdrawn) is the guard's alone. The first version checked both
   in both places, which made each copy impossible to tell apart from the other in the removal
   check.
3. **The release hash is checked by the write only.** The look before the write checks that a
   hash was given; whether it is still the draft's is decided by the conditional update. Same
   replies as planned.
4. **The pre-F2 application is kept twice**: as the tag `pre-f2`, and as a bundle made from the
   tag (`recovery/pre-f2/`), because the clean-copy check runs in a folder with no Git history.
   The test checks, where the history is present, that every bundled file is the file at the tag.
5. **`library_event` also records imports and replaced drafts**, not only releases and withdrawals.
6. **The first family's import problems** are now shown to the operator only. The `home_family`
   setting is still written for a new installation's first family and is read by nothing.
7. **The child's "today"** lists any lesson the child was given or has work on, as planned; the
   title shown is always one of that child's own versions.
8. **A withdrawal's "is it released?" is decided by the write only**, like the release hash (3).
9. **The clean-copy check** now leaves out files that were committed and have since been moved or
   removed without being committed as such (art files, moved by the art track). Before there
   were commits this could not happen.
10. **Two test-only switches** in the local server, both ignored unless the test control file is
   named (which `npm start` never does): lesson files are released at once so tests that are not
   about the library need no operator, and `GEK_TEST_PACK_DIR` names another folder of lesson
   files (used to show an import problem in Chrome).

**Automated checks, run by the builder on 2026-11-25** (Node 25.9.0, Chrome 158.0.8127.37)

| Run | Result |
| --- | --- |
| `npm test` | 210 passed, 0 failed |
| `npm run test:browser` | 70 steps in seven checks, all passed: 16 sign-in, 11 lesson, 8 open check, 7 states, 10 families, 7 late replies, 11 library |
| `npm run test:clean` | Passed: 702 files copied to an empty folder; fresh start and 210 tests there |
| `npm run check:publish` | Passed; only files under `site/` are eligible; nothing published |
| `npm run check:scope` | Passed, with the new library-writers rule |
| `node tools/verify-assets.mjs` | Passed (existing theme and shared assets; no game or theme approval) |
| Removal check (X11 + L13) | **134 of 134 removals noticed by a named test's own assertion; 28 conditions claimed redundant, each removed and run, none noticed; three controls passed; no unclear runs; exit 0** (third complete run). The first complete run noticed 129 of 133 and the second 132 of 133: see below |
| `aislop` | Not run by the builder. It is part of Codex's audit |

**The checks, one by one**

| # | Result |
| --- | --- |
| L1 A release reaches no child | Passed (automated: `library.test`, `learning.test`) |
| L2 Approval is one child's | Passed: sibling and other family unchanged, compared row by row |
| L2a Only the family's own children | Passed: another family's child, alone or mixed in, gets the reply of a child that does not exist; nothing written |
| L3 Exact bytes | Passed, including a draft replaced while a release waited to write: not released, nothing recorded |
| L4 Approve several is all or nothing | Passed, including the paused request with one lesson withdrawn in the gap (zero family rows, approvals, audit entries, recorded requests); a resent request applies once and does not undo a later Stop; two copies arriving together apply once |
| L5 Stop is one child's | Passed |
| L5a Bring back | Passed: records identical before, after the stop, and after the bring-back; each recorded once; no-ops record nothing; refused once withdrawn; one child and one version only |
| L6 Withdrawal, by exact lesson | Passed with the four fixtures: pointer and same-hash own copy stop; different-hash own copy and never-in-library own copy are unaffected |
| L7 Withdrawal writes nothing in a family | Passed: every row of four families identical |
| L8 The moment of writing | Passed: a stop refuses that child and lets the sibling's paused start through; a withdrawal refuses both and another family's same-hash own copy; a paused approval (new, and for a child who already has the lesson) and a paused bring-back are refused with nothing written. Also: a start that had chosen a version stopped in the gap is refused though an older version is approved; a version retired in the gap (only possible in data from before the library) starts and approves nothing |
| L9 Pinned versions | Passed |
| L10 Frozen | Passed: every single-column change and both combined flips are refused for an own copy and a pointer; started work reads byte-identical text afterwards |
| L11 The operator sees no family | Passed for every library reply and the operator's record; the F1 family count is still the one number |
| L12 Only the operator's code writes the library | Passed: the ownership check fails on a write added to `learning.js` or `app.js` (also when split across lines) and on a parent route added to `library.js`; reading the library is allowed |
| L13 Removing a condition is noticed | Passed on the third complete run (above). Every F2 condition in the plan's list is in the check, 41 written out by hand and the rest found by pattern, now including conditions written with a table alias |
| L14 Upgrade | Passed (automated), on an F1 installation made by running the pre-F2 application with three families: every learning row identical; each existing child has exactly their own family's approved versions; the family with none has none; only drafts are in the library and nothing of a family is; sign-up and sign-ins as before; a failed upgrade changes nothing; a child added afterwards starts empty. **Dry run on a scratch backup copy of the real installation:** migration applied, integrity and foreign keys ok, the 4 sessions identical, the approved lesson an own copy, one carry-over for the one child who had it, 2 families, 2 children, 9 answers. The real upgrade itself has not been run |
| L15 Way back | Passed (automated): backup restored, the pre-F2 application runs it unchanged with the parent still signed in, the child resumes and saves an answer, the next upgrade keeps it. The pre-F2 application refuses an upgraded database. Every bundled file equals the file at the tag `pre-f2` |
| L16 Before-the-library lessons | Passed: a later child and a sibling can be given an own-copy lesson with the library holding nothing, a draft, or a different hash; the same hash is not offered as new; a different hash is shown as not approvable here and other families can approve it; a version retired before the library is refused |
| L17 The pages | Passed in Chrome, 11 steps. The lesson from before the library was written into the test database directly, since no page creates one |
| L18 Late replies | Passed in Chrome **for the same tab**: a bring-back reply delivered after sign-out, and the lesson lists delivered after moving to another screen, draw nothing. With the protection taken out, the step fails. See the limit below |
| L19 Size | Passed: with 200 released versions and 20 families of three children, the parent's library list, the operator's list, the family's list and a child's "today" each answered in under one second (the test's limit), and none carries lesson text |
| L20 Every earlier check | Passed (the runs above). Tests that used the family-level approve and retire routes were converted to library approval and per-child stop |

**What the removal check found on the way** (three complete runs, about an hour each)

- *Run 1: 129 of 133.* Not noticed: the two conditions that keep a lesson's title to a version
  that child has (a test with a sibling on a newer version was added); the look-before-write
  "is it released?" on withdrawal (removed as a duplicate of the write's own condition, which is
  now the tested one). Unclear: "a lesson with problems is not released", because the test read a
  field of the reply before asserting the reply (the test now asserts first).
- *Run 2: 132 of 133.* Not noticed: the family condition on the title look-up, which run 1 had
  caught only because of the order two rows happened to be in (the test now runs in both orders).
  Wrongly listed as redundant: "a withdrawal is recorded only by the request that withdrew it";
  a test noticed its removal, so it is now counted as a real condition.
- *Run 3: 134 of 134, exit 0.* The 28 conditions still claimed redundant each name the fact they
  rest on: ids that are unique across the service (U1), membership that never changes (U3), a
  random id made new by the request (U6), a look before the write together with rows the
  database refuses to change (L10), or the guard at the end of the same write.
- The full output of all three runs, and the complete record of every removal in run 3, are in
  `docs/audits/family-f2-builder-2026-11-25/`. This is the builder's evidence, not an independent
  repeat.

**Limits and things not shown**

- **L18 covers one tab.** A parent page left open in another tab is not told when that parent signs
  out, or another parent signs in, elsewhere in the same browser; a reply it was already waiting
  for is then still drawn there. That is how parent pages have behaved since F1 (the cross-tab
  notice exists for the child's page only). The reply holds only what that tab's own parent was
  entitled to, but on a shared computer it can stay on screen. The plan's wording ("after another
  parent signs in") was wider than this; it is reported as not met for other tabs.
- **Not run:** Codex's implementation audit and scanner; the parent's demonstration; the real
  upgrade of `.local-data-v2/`.
- **Not checked at all:** anything hosted (the table replacement in 0007 relies on
  `PRAGMA defer_foreign_keys`, the three-column foreign key, triggers, and D1's limits on a
  statement); other browsers and phones; legal compliance, which I cannot certify.
- **Theme kits, games, operator-named sets** are not in this slice. A lesson that pins a theme
  still cannot be released.
- **The operator of a real installation** will find the lesson file as a library draft after the
  upgrade and has to release it before any *other* family can approve it. The first family's own
  copy keeps working without that. Releasing it and later withdrawing it would stop the first
  family's copy too (same file, same hash), as the demonstration notes.

