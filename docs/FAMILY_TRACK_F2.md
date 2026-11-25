# Family slice F2 — the lesson library and each family's approvals: deliverables and checks

Written 2026-11-24 by Claude (builder), before any code for this slice (PLAN.md §2 rule 1).
**Status: a plan for review. Nothing in it is built.** It needs Codex's plan review and the
parent's answers to the three questions at the end before building starts. It details the outline
in [FAMILY_TRACK.md](FAMILY_TRACK.md) ("Slice F2") and keeps everything
[accepted for F1](FAMILY_TRACK_ACCEPTANCE.md) as it is.

## What F2 is for

After F1 a new family has no lessons: every lesson belongs to the family whose computer imported
it. F2 gives lessons one shared home, the **library**, and keeps the decision about what a child
gets with that child's own parent.

| Today (F1) | After F2 |
| --- | --- |
| Lesson files on this computer are imported as drafts of the first family | Lesson files are imported as drafts of the library, which belongs to no family |
| The family's parent approves a draft, and it reaches that family's children | The operator **releases** an exact version to the library. Each family's parent then **approves** it for their own family. Nothing reaches a child on a release alone |
| The parent retires a version for their family | The same, and the operator can also **withdraw** a version from the library for everyone |
| A new family sees "No lessons yet" | A new family sees the released lessons, each with a full preview, and none is in use until that parent approves it |

**The rule F2 adds to F1's:** a release makes a lesson *available*; only the family's parent makes
it *used*. One family's approval or retirement changes nothing for any other family, and the
operator's library work never reads or writes a family's records.

## Scope

In F2:

1. The library: draft, released and withdrawn versions of lesson packs, owned by no family.
2. The operator's library page: list, preview every screen with its answers, release, withdraw.
3. Each parent's library view: list of released versions, the same full preview, approve one,
   approve several in one step, retire for the family.
4. The child's side: lessons come from the family's approvals; a withdrawn or retired version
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
- Choosing lessons per child (question 1 below).
- A family adding its own lesson files. The first family keeps what it already has.
- Messages to parents when something is released or withdrawn. They see it when they open the page.
- Search, filters and paging. The library is one list grouped by standard; the page shows a
  count and is checked with 200 versions.
- Anything hosted (F3), public joining and consent (F4), and operations (F5).

## How it is stored

Two shared tables, and one change to the family's table.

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
- `UNIQUE (pack_id, version, sha256)`, so a family's approval can point at the exact bytes.

**`library_event`** (shared): the operator's own record of imports, releases and withdrawals
(time, event, pack, version, first 12 characters of the hash). It never holds a family id.

**`pack_version`** (the family's table) keeps its key `(family_id, pack_id, version)` and its
states, and gains one column:

- `library_sha256`, empty for a lesson the family had before the library, and otherwise equal to
  `sha256`, with a foreign key `(pack_id, version, library_sha256)` to `library_pack`.
- `content` becomes empty for library rows: a family row that came from the library holds **no
  copy** of the lesson, only the pointer and the hash. The lesson text is read from the library
  row, which can never change or be deleted. A check constraint allows exactly the two shapes
  (own content and no pointer, or a pointer and no content).

Why a pointer and not a copy: one stored text per version however many families approve it
(a pack can be 200,000 characters), and a withdrawal is one change to one shared row that
every family's next start sees at once. Why keep `pack_version` at all: every learning record
already points at `(family_id, pack_id, version)`, and all of F1's ownership conditions and their
removal checks are written against it. F2 does not change any learning table.

**What "approved" means in the database.** A family's approval is a `pack_version` row in state
`approved` that points at a library row. Approving inserts that row; it is not a change to the
library. So:

- one family approving or retiring writes only that family's row;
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
  `state = 'released'`. It cannot be undone; to bring a lesson back, release a new version.
- **What the operator sees about families: nothing.** No names, no counts of approvals, no "in
  use by N families". The withdraw screen says only that started work will be allowed to finish.
  This keeps decision 3 ("the operator cannot see families' learning records") without a
  judgement call about which totals are harmless. A total could be added later as its own decision.

## The parent

The Lessons card becomes two lists.

**Your lessons**: what this family has approved or retired, as today, plus for each row where it
came from ("From the library" or "From before the library") and, when the library version has
been withdrawn, "Withdrawn by GEK on *date*: *reason*".

**Library**: released versions this family has not approved. Each has Preview (every screen with
its answers) and Approve.

- **Approve one.** Sends the pack, version and the hash from the preview. One atomic write inserts
  the family's row, conditional on the library row being `released` with that hash, and adds the
  family's audit entry. If the version was withdrawn in the meantime the reply is
  `not_available` and nothing is written.
- **Approving several.** The parent ticks lessons and presses "Approve these lessons". A
  confirmation screen lists every title, version and the first 12 characters of each hash; the
  request carries every `(pack, version, hash)`. All of them are approved in one atomic write, or
  none is, and the reply says which one stopped it. At most 50 at a time. This is the outline's
  "approve a named set in one step, with every version listed", with the parent doing the
  choosing.
- **Retire.** As today: the family's row moves to `retired`; no new work starts for this family;
  started work finishes. The library row and other families are untouched.
- **A newer version.** When version 2 is released, a family on version 1 keeps version 1 until its
  parent approves version 2. After that, new work uses the newest approved version and started
  work stays on the version it began with (today's rule, unchanged).
- **Withdrawn while in use.** The family's row stays `approved` (the operator wrote nothing in the
  family), but it counts as not usable: no new work starts, started work finishes, and the parent
  sees the notice above. If an older approved version of the same lesson is still released, new
  work uses that one.

**The first family's existing lessons.** Its approved and retired versions stay exactly as they
are, with their own content and no pointer, labelled "From before the library". Its unapproved
drafts move to the library as drafts (a draft has no learning records, so nothing depends on it).
If the operator later releases the same pack and version:

- with the same hash, the first family's list shows it as already theirs and the library list
  does not offer it again;
- with a different hash, the library list shows it to that family as "You already have a
  different lesson under this number from before the library" with no Approve button. The
  operator's fix is a new version number. No other family is affected.

## The child

- "Today" lists the family's approved and retired lessons as now. The lesson text comes through
  the family's row to the library row.
- **Starting work** is still one atomic write. Its condition grows by one clause: the family's row
  is `approved` **and**, when it points at the library, the library row is `released`. Both are
  checked inside the write, at the moment of writing, so a retirement or a withdrawal that lands
  between the look and the write stops the start (the F1-I2 lesson applied to the new condition).
- **Finishing started work** needs neither condition, as today: answers are graded from the
  pinned version, whose text still exists because library rows are never deleted.
- A withdrawn lesson looks to the child exactly like a retired one does today, including reviews:
  whatever a family's own retirement allows and blocks today, a withdrawal allows and blocks.

## Ownership rules

1. `library_pack` and `library_event` are added to no family list. `shared()` already refuses any
   statement that names a family table, so the operator's library code cannot touch a family.
2. A family statement may **read** `library_pack` in a join, and must still name `@family` or
   `@child` (the existing rule in `scope.js`).
3. New rule in `tools/check-scope.mjs`: a statement that **writes** `library_pack` or
   `library_event` may appear only in the operator's library routes and the start-up import.
   The build fails if a parent or student route writes the library.
4. The operator's routes are added to the written list of who may call each route (X1), all
   operator-only. The parent's two new routes (library list and preview; approve several) are
   parent-only.
5. Every new condition is added to the removal check (X11): the family on the approval insert,
   the hash on approval and on release, `released` at approval, `released` and `approved` at the
   start of work, and the state conditions on release and withdraw. A removal counts as caught
   only by a named test's own assertion, under Codex's structured reporter.

## The upgrade (migration 0007)

- `library_pack` and `library_event` are created. `pack_version` is rebuilt with the new column
  and constraints, the same way 0006 rebuilt it, inside one transaction, with foreign keys
  checked before it commits.
- The first family's drafts move to `library_pack` as drafts. Approved and retired rows, and every
  learning record, are carried over unchanged.
- The `home_family` setting stops deciding where lesson files go. It is kept, unused by import.
- Start-up is unchanged from F1 as repaired: lease and lock, ports, settings, exclusive access,
  checked backup, then the migration; a refused or failed start changes nothing.
- **A way back before the real upgrade.** F1 was upgraded with no saved earlier version until
  Codex rebuilt one. For F2 the pre-F2 application is saved before the real upgrade, and a
  rollback test (restore the backup, run the saved pre-F2 application, sign in, resume work,
  upgrade again) passes first. How it is saved is question 3.

## Deliverables

1. Migration `0007_library.sql` and its upgrade tests.
2. Library import at start-up; the operator's routes and page section.
3. The parent's library list, preview, approve, approve-several, and the changed "Your lessons".
4. The start-of-work condition, the withdrawn state on the child's and parent's screens.
5. `check-scope` rule 3, the X1 route list, the X11 additions.
6. The saved pre-F2 application and its rollback test.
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
| `POST /api/parent/library/approve` (one or several) | Parent |
| existing `GET /api/parent/packs…`, `…/retire` | Parent, as today |
| existing `POST /api/parent/packs/:pack/:version/approve` | Removed: there are no family drafts left to approve |

## Acceptance checks

"HTTP" means through the real server; "Chrome" means the real pages in Chrome; "Script" means a
tool run. Synthetic families only.

| # | Check | How |
| --- | --- | --- |
| L1 | **A release reaches no child.** A released lesson appears in every family's library list and in no child's lessons; starting it by id is refused for a family that has not approved it | HTTP |
| L2 | **Approval is one family's.** Family A approves; A's child can start it; B's child cannot; B's lists, audit and rows are unchanged, compared row by row | HTTP |
| L3 | **Exact bytes.** Approval and release with a wrong or stale hash are refused and write nothing; a draft edited after preview must be previewed again | HTTP |
| L4 | **Approve several is all or nothing.** One withdrawn or mismatched item among several approves none and names it; more than 50 is refused; every approved version appears in the family's audit | HTTP |
| L5 | **Family retirement is one family's.** A retires; A starts no new work and finishes started work; B, with the same lesson approved, is unaffected | HTTP |
| L6 | **Withdrawal stops new work everywhere.** After a withdrawal no family can approve it or start it; every family's started work finishes and is graded from the pinned version; parents see the date and reason | HTTP |
| L7 | **Withdrawal writes nothing in a family.** Every family-owned row is identical before and after a release and after a withdrawal | HTTP + database |
| L8 | **The moment of writing.** With a start paused just before its write: a family retirement, and separately a library withdrawal, makes the start fail and creates no session. With an approval paused just before its write, a withdrawal makes it fail | HTTP, paused writes |
| L9 | **Pinned versions.** Work started on version 1 stays on version 1 after version 2 is released and approved, and after version 1 is retired or withdrawn; new work uses the newest approved, released version; with version 2 withdrawn and version 1 still approved and released, new work uses version 1 | HTTP |
| L10 | **Released means frozen.** The database refuses any change to a released or withdrawn row's content, hash, title, standard or key, any backward state change, and any delete; a family's library row cannot be given content or a different hash | Database |
| L11 | **The operator sees no family.** No operator reply contains a family id, child, count of approvals, or learning record, checked on every operator route's replies with two families' data present; operator routes are refused for parents, children and signed-out callers; parent library routes are refused for the operator and children | HTTP (extends X1, X6) |
| L12 | **Only the operator's code writes the library.** `check:scope` fails when a library write is added to a parent or student route (shown by adding one in a scratch copy) | Script |
| L13 | **Removing a condition is noticed.** Every new ownership and state condition is in the removal check; all are caught by a named assertion or documented as redundant with its invariant and still run; controls pass; no unclear runs | Script (extends X11) |
| L14 | **Upgrade.** An F1 database with two families, the first with approved, retired and draft lessons and finished and unfinished work: after the upgrade every learning record is unchanged, approved and retired lessons are unchanged and still work, the drafts are library drafts, the second family has none, sign-up and sessions are as they were. A failed upgrade leaves the database as it was | HTTP + database |
| L15 | **Way back.** Restore the pre-upgrade backup, run the saved pre-F2 application, sign a parent and a child in, resume work, upgrade again without losing the new answer | Script |
| L16 | **Before-the-library lessons.** The first family's own lessons keep working after the upgrade; the same pack and version released with the same hash is not offered to it twice; with a different hash it is shown as not approvable, and other families can approve it | HTTP |
| L17 | **The pages.** Operator: import problem shown, preview, release, withdraw with reason. Parent of a second family: library list, preview with answers, approve one, approve several with the confirmation list, retire. Child of the second family completes a step. A withdrawal then shows on both families' parent pages. No script errors | Chrome |
| L18 | **Late replies.** A library or approval reply that arrives after sign-out or after another parent signs in draws nothing and changes nothing on screen (the F1-I1 rule on the new screens) | Chrome |
| L19 | **Size.** With 200 released versions and 20 families the parent's library list, the operator's list and a child's "today" each answer within one second on this computer, and no list reply contains lesson content | HTTP |
| L20 | Every earlier check still passes: `npm test`, all Chrome checks, clean copy, publish, scope, assets, and the full removal check | Script |

**Demonstration by the parent** (after the automated checks and Codex's audit):

1. Stop the server, start the new version, reload open tabs.
2. As the operator: preview the lesson and release it.
3. As the second family's parent: see it in the library, preview it, approve it.
4. In a second browser (a computer belongs to one family): approve that browser for the second
   family, choose the child's pictures, sign the child in and answer a question.
5. As the first family: confirm its lessons and its child's work are as before.
6. As the operator: withdraw the lesson with a reason; confirm both parents see what applies to
   them and that the second family's child can finish started work and cannot start new work.

Step 6 cannot be undone: after it, the second family gets that lesson back only when a new
version is released. The first family's own copy, from before the library, is not affected. The
parent decides at the time whether to do step 6 on the real installation or to accept the
automated checks L6 to L8 for it; if it is skipped, it is recorded as not demonstrated.

## What F2 will not establish

- Anything about hosted D1: the table rebuild, the three-column foreign key, triggers, and
  concurrent writes there are F3 checks.
- That the library scales beyond the size in L19.
- Theme kits, games, and the Phase 2b lesson slices.
- Legal compliance, which I cannot certify. A shared library changes nothing about consent and
  privacy duties, which remain F4.

## Questions for the parent

Each has my recommendation; building waits for the answers.

1. **Does an approval cover the whole family, or one child?** Today a family's lessons are the
   same for all its children. I recommend keeping that in F2 and adding per-child choice when
   lessons for more than one grade exist, because it is a second, separate set of screens and
   checks. If your two-child families need different lessons from the first day, say so and it
   goes into F2.
2. **Is "retire" final?** Today a retired version cannot be approved again; a parent who retires
   by mistake waits for a new version. I recommend keeping it final in F2 and saying so on the
   confirmation screen. The alternative is a "bring back" button for library lessons, which
   changes a database rule that F1's audit relied on.
3. **How should the earlier version be saved before each upgrade?** Either I start making Git
   commits in this private folder (recommended: one before each slice that changes the database,
   nothing is sent anywhere), or I save a checked bundle like `recovery/pre-f1/` each time.

## Questions for Codex's review

- Is deferring theme kits to Phase 2b slice 1 acceptable, given the outline's wording?
- Is the pointer design (no content in a family's library row) acceptable for the pinned-version
  guarantee, given that library rows are frozen and never deleted?
- Is showing the operator no totals at all the right reading of decision 3?
- Is parent-chosen "approve several" enough for the outline's "named set" in this slice?
