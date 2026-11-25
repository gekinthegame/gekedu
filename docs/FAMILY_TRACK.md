# Family track — from one family to many: deliverables and checks

Written 2026-11-23, before any code for this track (PLAN.md §2 rule 1). The parent said on
2026-11-23: "I want start building multi family track right away. First county is Polk."
**Status, 2026-11-25:** F1 is [accepted locally](FAMILY_TRACK_ACCEPTANCE.md): its three
implementation-audit findings are repaired and verified, and the real stopped-server upgrade
and parent demonstration are recorded below. F2 (the lesson library and each child's approvals) is **built** from its
[accepted plan](FAMILY_TRACK_F2_PLAN_ACCEPTANCE.md), with results in [FAMILY_TRACK_F2.md](FAMILY_TRACK_F2.md);
it awaits Codex's implementation audit, the parent's demonstration and the real upgrade. F3 to F5 have not been built. The
parent's five decisions and the accepted plan amendments remain recorded below. Phase 2b slice 0
was accepted on 2026-11-23.

The directions behind this track are in [MARKETING_PLAN.md](MARKETING_PLAN.md) and
[PARENT_SERVICES_PORTAL_PLAN.md](PARENT_SERVICES_PORTAL_PLAN.md). This document covers only what
has to be true in the software before another family can safely use it.

## What changes in principle

Everything built so far assumes one parent, one child, one computer's worth of data. The database
says so in as many words: the parent table and the student table each allow exactly one row, and
mastery, reviews, and the activity log are recorded per standard, not per child.

| Today | For many families |
| --- | --- |
| One parent, created with a setup code | Many families, each with its own parent sign-in |
| One student | One or more children per family, each with their own work and mastery |
| The parent approves lessons, and that makes them available | In F1 each family has only its own lessons. From F2, GEK releases lessons to a library and each family's parent decides what their own child gets |
| "The parent" can see everything | A parent sees only their own family. GEK's operator runs the library and cannot read a family's learning records |
| All data on this computer | Still on this computer until the hosting slice; other families can only really use it once it is hosted |

**The rule this track exists to enforce:** nothing that belongs to one family can be read, changed,
or even confirmed to exist by another family, by a signed-out visitor, or by GEK's operator account.
Knowing an id is never permission.

## Roles

| Role | Who | Can |
| --- | --- | --- |
| Operator | GEK (the project owner) | Turn sign-up on or off; see how many families exist. From F2: import and release lessons and theme kits to the library. Cannot read any family's children, answers, records, or files |
| Parent | The adult who owns a family account | Everything the parent can do today, for their own family only: children, computers, approvals, records |
| Student | One child in one family | Their own lessons and work, on a computer their parent approved |
| Evaluator | Later, with the portal | Only a packet a parent chose to share |

One person can be both the operator and a parent (the project owner is). The two are separate
sign-ins with separate sessions, so operator work never happens inside a family session.

## How the track is divided

Each slice ends with its checks run, a demonstration, and an audit, like Phase 2b.

| Slice | Outcome | Needs the internet? |
| --- | --- | --- |
| F1. Families on one server | Several families can exist side by side on the local server, completely separated, each with one or more children; the project owner's existing family carries over intact | No |
| F2. The library and family approvals | Lessons and kits are released by the operator; each family's parent approves what their child receives | No |
| F3. Hosting | The site and private API run on the domain, with private file storage and backups | Yes: needs the parent's go-ahead, accounts, and keys |
| F4. Joining | Open sign-up switched on for outside families, with consent, privacy notice, export and deletion | Yes; needs legal review (below) |
| F5. Operations | Per-family backup and tested restore, support access rules, monitoring, billing if wanted | Yes |

The parent services portal (registration and records, starting with Polk County) is its own track
and builds on Phase 3. Polk County is recorded as the first district; verifying its current forms
and accepted methods is step P0 of that plan.

**Where this sits among the phases.** Slice F1 changes the shape of every stored record. It is
cheaper and safer to do that now than after Phase 2b slices 1–5 and Phase 3 have added more tables.
Order, confirmed by the parent: Phase 2b slice 0 (accepted) → F1 → F2 → resume Phase 2b
slices 1–5, built family-aware from the start → Phase 3 → the rest. F3 onward can be scheduled
whenever the parent wants to go online.

---

## Slice F1 — Families on one server

Revised 2026-11-23 after Codex's plan audit ([FAMILY_TRACK_REVIEW.md](FAMILY_TRACK_REVIEW.md),
findings F1-P1 to F1-P7) and again after its second review
([FAMILY_TRACK_REVIEW_2.md](FAMILY_TRACK_REVIEW_2.md), R1 to R4). Each rule below names the finding it answers. Numbers such as limits are
starting values held in configuration.

### Deliverables

| # | Deliverable |
| --- | --- |
| F1.1 | **A family record, and every family-owned record tied to one.** Parent sign-in, passkeys, recovery, approved computers, children, sessions, lesson work, answers, mastery, reviews, activity log, security log, and lesson packs each belong to exactly one family. |
| F1.2 | **Per-child learning records.** Lesson work, answers, mastery days, mastery, the review schedule, the daily check limit, switch records, and the activity log belong to one child of one family. Two children can be at different places in the same lesson. |
| F1.3 | **More than one child per family.** The parent adds children and sets each child's sign-in pictures. On a computer that family approved, the child picks their name, then their pictures. |
| F1.4 | **The operator**, a separate account that belongs to no family (rules under "Operator and upgrade"). In F1 the operator can see how many families exist and turn sign-up on or off. Nothing else. |
| F1.5 | **Open sign-up** (parent decision), with the limits and switch under "Sign-up". |
| F1.6 | **Sign-in across many families** without revealing any family to another (rules under "Passkeys" and "Recovery"). |
| F1.7 | **Ownership enforced below the routes** (rules under "Ownership"), and a complete table of who may call what. |
| F1.8 | **The existing family carries over** through a new migration, with a backup and a defined failure path (rules under "Operator and upgrade"). Earlier migrations are not edited. |
| F1.9 | **Shared-computer behaviour in the browser** (rules under "Browser storage"). |
| F1.10 | **Lesson packs are private to a family until F2** (rules under "Packs before the library"). |

### Sign-up (F1-P1)

- **Two gates, both enforced by the server.** (1) A deployment setting, `signup`, which is
  `allowed` for local development and tests and `closed` by default anywhere else. (2) The
  operator's switch, stored in the database, **off by default on a new and on an upgraded
  installation**. Sign-up works only when both are open. Only the operator can change the switch.
- **The switch is not the public launch gate.** Setting `signup: allowed` on a hosted deployment is
  an F4 step, and F4 lists what must be true first: hosting checks repeated on the hosted service
  (F3), consent, privacy notice, export and deletion, and the legal review. This is an engineering
  release rule; it is not a statement that the service complies with the law.
- **Checked twice.** Both gates are checked when sign-up begins and again inside the write that
  creates the family. A sign-up begun while open and finished after the switch is turned off
  creates nothing.
- **Who is being limited.** Limits are keyed by network address, taken only from a trusted source:
  locally, the address of the connection as seen by the server process; hosted, the address the
  hosting platform itself supplies. Headers a caller can set, such as `X-Forwarded-For`, are never
  read. The device cookie is not used for limits, because clearing cookies would reset it.
- **Budgets (starting values).** Per address: 5 sign-up starts per hour, 3 families created per
  24 hours. For the whole service: at most 30 unfinished sign-ups at once, and 50 families created
  per 24 hours. An unfinished sign-up expires after 5 minutes; expired ones are deleted whenever a
  new one starts, so abandoned sign-ups cannot fill the database.
- **Counted in the write.** Each limit is part of the statement that inserts the row it limits, so
  two requests arriving together at the last free place cannot both get it.
- **One family per sign-up.** The family, its parent record, the first passkey, and the recovery
  code are created in one atomic write that also uses up the sign-up challenge. A failed write
  leaves nothing behind. The same finish sent twice creates one family; the second is refused. If
  the reply carrying the recovery code was lost, the parent signs in with the new passkey and
  makes a new recovery code.
- **The stated cost.** Families behind one shared address (a library, a school, some mobile
  networks) share that address's budget: the fourth family there on one day waits until the next.
  Sign-up from other addresses is unaffected, up to the service-wide limit.
- Sign-up asks for no email address and no child details. Its replies never show whether any other
  family exists. A new family starts with no children, no computers, and no lessons.

### Passkeys (F1-P2, R1)

There are two ways in, and the server knows which one a sign-in is from the moment it starts.

**The normal way: a discoverable passkey.**
- Sign-in asks the authenticator for a passkey it holds for this site, with an empty credential
  list. The challenge is not tied to any account yet, because none is known.
- The server finds the stored credential by its id and takes the account from that stored row.
  The user handle returned by the authenticator **must be present** and must equal that account's
  handle. A missing handle fails here.

**The exception: a passkey from before the upgrade, on a computer that family approved.**
- Today's passkeys were made with a setting that only "prefers" discoverable, and the database does
  not record which kind was made. A non-discoverable passkey can only be used if the server sends
  its id, and it may return no user handle at all.
- So credentials that exist at migration are marked "from before". When sign-in starts from a
  browser holding a computer cookie approved by a family, the server ties that challenge to that
  family's account and to the list of that family's "from before" credential ids, and sends that
  list. This is the one case in which credential ids are sent to a signed-out browser, and only
  that family's, only to a computer it approved.
- On this path the credential must be on the challenge's list and belong to the challenge's
  account. A missing user handle is allowed. A handle that is present must still equal the
  account's handle; a wrong one fails.
- On any other browser the parent uses the recovery code and adds a new passkey. Once the family
  has a new passkey, the parent can remove the old one.

**Both ways.**
- Signature, challenge, origin, site id, and user verification are verified as they are today.
- Each account has its own random user handle, so one authenticator can hold passkeys for two
  families, or for a family and the operator.
- Challenges carry their purpose (parent sign-in, legacy parent sign-in, operator sign-in,
  sign-up, add-a-passkey) and, where one is known, their account. A challenge used for any other
  purpose or account fails.
- Operator and parent credentials are separate kinds. A family passkey presented at operator
  sign-in fails, and the reverse, with the same reply as any wrong passkey.
- New passkeys must be discoverable (`residentKey: required`).

### Recovery (F1-P3)

- **The code alone finds its family**, through a unique index on the stored hash of the code. Two
  families cannot hold the same code. Code length and normalization stay as they are, so the
  existing code keeps working.
- **Wrong codes are counted against the requester, not against a family and not against the
  guess.** A wrong code identifies no family, so there is nothing of a family's to lock. The count
  is kept per trusted network address before any lookup: 5 wrong codes in 15 minutes, then a wait
  that doubles up to an hour. There is no service-wide recovery lock, and guessed codes are never
  stored.
- **Every failure looks the same**: unknown code, a code that was replaced, and a throttled
  request with a wrong code all get one reply.
- **What recovery touches is one family's.** A recovery session, replacing the code, cancelling
  in-flight challenges, and signing out sessions all apply to the matched family only.
- **The stated cost.** People at one shared address share the wrong-code budget, so someone else's
  wrong guesses can make a parent wait. Nobody can lock a particular family out from elsewhere.

### Browser storage on a shared computer (F1-P4)

- **What this does not protect against.** Anything kept in the browser can be read by whoever uses
  the same browser profile. Separate storage keys per child prevent mix-ups; they are not secrecy.
  What is kept is session ids, question ids, and answers given: no names, no pictures, no secrets.
- **Every waiting answer is labelled with its owner** (opaque family and child ids) and is sent
  only while that same child is signed in. The server independently refuses work that is not the
  signed-in child's, with the same reply as "not found".
- **The server checks who a request is meant for before it writes anything (R2).** Every student
  request that changes something (starting or switching work, an answer, finishing) states the
  family and child it was prepared for. If that is not the child the server finds signed in, the
  request is refused and nothing is written. What the request states is only ever compared with
  what the server already knows; it never grants anything. This is the guarantee. The two points
  after it ("late replies", "other tabs") only make the screen behave well; they come too late to
  undo a write, so nothing depends on them.
- **Signing out never throws work away.** "I'm done" first sends what is waiting. If that cannot be
  done (offline), the waiting answers stay on the computer under their owner's label and are sent
  the next time that child signs in there. The child is told they are not saved yet. The next
  child sees none of it and cannot send it.
- **Signing out while the server cannot be reached (R2).** The sign-in cookie can only be ended by
  the server, so the browser cannot truly end the session by itself. What it does:
  - It writes a "signed out here" mark in the browser's storage, naming the sign-in it applies to.
  - Every page load checks that mark first, before showing any saved lesson and before using the
    cookie. While the mark stands, the page shows the sign-in screen: reloading, going back, or
    the connection returning never puts the previous child back in.
  - When the server can be reached, the page tells it to end that named sign-in. Only when the
    server confirms is the sign-out described as complete. Until then the page does not claim the
    server has ended it.
  - That request ends only the sign-in it names. If another child has signed in since, it does
    nothing to their sign-in. A child signing in on a computer also ends any earlier student
    sign-in from that computer, so a leftover one cannot be picked up again.
  - Other tabs see the mark and return to the sign-in screen.
  - If the mark cannot be written and the server cannot be reached, the page says plainly that
    sign-out did not happen.
  - Within the limit already stated: someone who edits the browser's storage by hand can remove
    the mark while the server is unreachable. Their requests are then still that child's own.
- **Expired or revoked sign-in during sending** stops the sending and keeps what is left.
- **Late replies.** Every student reply names the child it is for. A page that receives a reply
  for a different child than the one it is showing discards it and returns to the sign-in screen.
  **A reply for the child who asked is also dropped if it arrives after that child's turn at this
  page ended** (added after audit finding F1-I1): the page counts every change of child, every
  sign-out, and every new screen, and work begun before the latest count may not draw a screen,
  keep a lesson copy, adopt old work, or take an answer out of a queue. A waiting answer is
  removed only from the queue it was read from, never from whichever queue is current by then.
  An answer whose confirmation was dropped stays queued and is sent again at its owner's next
  sign-in; the server recognises its id, so it is saved once.
- **Other tabs.** A tab notices when another tab signs in as someone else, stops, and returns to
  the sign-in screen without sending or deleting anything.
- **What is there today.** The existing unlabelled queue and lesson copy are adopted by the
  migrated first child the first time that child signs in on that browser. For anyone else they
  are left untouched.

### Ownership (F1-P5)

- **Family and child are columns and keys, not only a filter.** Every family-owned table carries
  the family id; every learning table carries the family id and the child id, with foreign keys
  that include them, so a row cannot point at another family's or another child's row.
- **Ids chosen by the browser are unique per child, not across the service** (session ids, answer
  ids, switch ids). Another child reusing an id neither collides with it nor learns it exists.
  Look-ups for "was this already sent?" are by child and id together.
- **Ownership comes from the signed-in session.** An id in a request is something to look up
  inside the caller's own family and child; it never selects whose data is used.
- **One doorway.** Family-owned tables are reached only through a scoped data layer that cannot be
  constructed without a family (and, for learning data, a child). A script fails the build if a
  family-owned table is named anywhere else. Lists, totals, the parent's overview, and start-up
  jobs go through the same layer.
- **Who may call what.** Six kinds of caller: anonymous; a browser on an approved computer before a
  child signs in; student; parent; parent in recovery (may only add a passkey); operator.

| Routes | Anonymous | Approved computer, signed out | Student | Parent | Parent in recovery | Operator |
| --- | --- | --- | --- | --- | --- | --- |
| Health, session state, sign-out | yes; reveals nothing about any family | yes | yes | yes | yes | yes |
| Sign-up start and finish | yes, within limits and gates | yes | no | no | no | no |
| Parent sign-in start and finish, recovery | yes | yes | yes | yes | yes | no |
| Add a passkey (start and finish) | no | no | no | own family | own family; this is all a recovery session can do | no |
| Parent account, security log, passkey removal, new recovery code | no | no | no | own family | no | no |
| Computers: approve, revoke | no | no | no | own family | no | no |
| Children: add, change pictures, unlock | no | no | no | own family | no | no |
| Child chooser (first names only) and picture list | no | that family's children only | — | — | — | no |
| Child sign-in | no | that family's children only | — | — | — | no |
| Student lessons, sessions, answers, completion | no | no | own work only | no | no | no |
| Parent learning overview and session detail | no | no | no | own family | no | no |
| Packs: list, preview, approve, retire | no | no | no | own family's packs | no | no |
| Operator setup with the one-time code (start and finish) | only while no operator exists | same | same | same | same | — |
| Operator sign-in (start and finish), operator recovery | yes | yes | yes | yes | yes | — |
| Operator in recovery: add a passkey | no | no | no | no | no | operator's recovery session only |
| Operator: own passkeys, new recovery code | no | no | no | no | no | yes |
| Operator: family count, sign-up switch | no | no | no | no | no | yes |

  The child chooser is a deliberate disclosure: a computer shows the first names of the children
  of the one family that approved it. It is not a directory; an unapproved computer gets the same
  reply whether or not any family exists. A computer is approved by exactly one family.
- A route that is not in the table, or a data access outside the doorway, fails the checks; it is
  not skipped.

### Operator and upgrade (F1-P6)

- **Creating the operator.** While no operator exists, starting the server prints a one-time
  operator setup code in the terminal, as the first-run setup code is printed today. It is valid
  for 15 minutes, works once, is stored only as a hash, and is never sent anywhere. The operator
  page uses it to create the operator's own passkey and recovery code. Once an operator exists,
  that path is closed for good. The public family setup path that exists today is removed; new
  families come only through sign-up.
- **The operator's recovery** is its own code and its own passkeys, with the same rules as a
  family's and no connection to any family's.
- **What "cannot see" means.** The operator account has no route to family records. That is an
  application rule. It is not encryption: a person with the database file or a backup can read
  it. On this computer that person is the project owner.
- **The backup (R3).** The database keeps recent changes in a second file beside the main one, so
  copying the main file alone can miss saved work (Codex showed this). Before the migration, the
  server makes the backup with SQLite's own backup function, through the open database, which
  includes everything saved so far. It then opens the backup and checks it: integrity check
  passes, and every table has the same rows as the original. If the backup cannot be made or
  checked, the migration does not run.
- **Nothing is changed while another copy is running** (added after audit finding F1-I3). The
  upgrade is done with the earlier version stopped. The server does not rely on that: before it
  opens the database it takes a lock on the data folder (refusing if another copy of this version
  holds it) and takes both of its ports (refusing if anything, such as the earlier version, is
  using them); and before a migration it checks that no other program has the database open. A
  refused start changes no table and no row, makes no backup, and issues no setup code. The
  earlier version cannot honour the lock, so the port and open-database checks are what notice it.
- **The backup is kept.** It is named for the migration it precedes. If the migration fails and
  the server is started again, the existing verified backup is kept and not replaced.
- **The migration** runs in one transaction. If anything fails it is rolled back, the server
  refuses to start and says so, and starting again tries again from the unchanged data.
- **Restoring** is a written procedure: stop the server, put the backup in place of the main file,
  remove the two companion files that belonged to the old one, start the server. It is tested.
  It restores the data only. The earlier version of the application was not kept (this project
  has no saved revisions), so "go back to the earlier version" is not available; see
  [RESTORE.md](RESTORE.md).
- **Carried over intact:** the parent's passkeys and recovery code, the child and their pictures,
  approved computers, lesson packs with their approvals, every session, answer id, pinned version,
  completed result and first-try history, mastery, reviews, the activity log, and the security log.
- **Deliberately not carried over:** signed-in sessions and half-finished sign-in challenges.
  Everyone signs in again once after the upgrade. This is the one exception to "every row".

### Packs before the library (F1-P7)

- In F1 a lesson pack belongs to the family that imported it. The existing packs, drafts, and
  approvals become the first family's. Listing, preview, approval, and retirement work exactly as
  today, for that family's own packs only.
- A new family has no packs and sees "No lessons yet". Nothing lets one family's approval or
  retirement reach another family, because no pack is shared.
- No operator powers over packs exist in F1. Releasing packs to a shared library, each family
  approving from it, and withdrawal are F2.
- Tests give each synthetic family its own copy of the test pack.

### Checks

"HTTP" = against a separately started server. "Direct" = the full handler with one request paused
mid-write. "Browser" = real Chrome. Every check uses at least two synthetic families.

| ID | Check | Kind |
| --- | --- | --- |
| X1 | **Every route, every caller.** The route list is read from the server. For each route and each of the six kinds of caller, the result matches the table above; family B's parent, recovery session, and student, and the operator, request family A's children, computers, sessions, answers, packs, records, and logs by their real ids, are refused, and nothing of A's changes. A route missing from the table fails the check | HTTP |
| X2 | A real id from another family and an id that does not exist get the same reply | HTTP |
| X3 | The same lesson played by two families at once: answers, mastery days, tries, switch records, and log are each child's own; nothing is shared or counted twice. Both children use the **same** session, answer, and switch ids on purpose; neither collides with or affects the other | HTTP |
| X4 | Two children in one family: separate work, mastery, and daily check limit; one child's session cannot read or answer the other's. Because ids are unique per child, a sibling reusing an id is not an error and is not tested as one; what is tested is the wrong owner: a request that states child A while child B is signed in is refused before any write, and a request under B's sign-in that names a session stored for A gets "not found" and changes nothing of A's. The parent sees both | HTTP + Browser |
| X5 | A child of family A cannot sign in on a computer approved by family B; the child chooser on B's computer shows only B's children; an unapproved computer gets the same reply with zero families and with many | HTTP |
| X6 | The operator cannot reach any family's data through any route; no family caller can use an operator route; a family passkey fails at operator sign-in and the reverse; operator and parent sessions in one browser are independent | HTTP |
| X7 | **Sign-up gates.** Off by default on a new and on an upgraded database; refused when either gate is closed; a sign-up paused before its final write while the switch is turned off creates nothing | HTTP + Direct |
| X7a | **Sign-up limits.** The per-address and service-wide limits hold when two requests arrive together at the last place; clearing cookies does not reset them; a forged `X-Forwarded-For` does not change who is counted; with one address at its limit, another address can still sign up; separately, with the service-wide 30 unfinished sign-ups reached, a sign-up from any address is refused until one expires, and existing families can still sign in; the same finish sent twice makes one family; a failed finish leaves no family, parent, or passkey | HTTP + Direct |
| X7b | **Passkeys.** One authenticator holding passkeys for two families signs each into its own; normal sign-in options contain no credential ids; a missing user handle fails in normal sign-in; a wrong user handle fails in both ways in; legacy credential ids are sent only to a browser holding that family's approved-computer cookie, never to an unapproved browser or one approved by another family; a legacy challenge cannot be finished with a credential that is not on its list or not that account's; a challenge used for another purpose or account fails | HTTP |
| X7c | **Recovery.** Many different wrong codes from one address are throttled without storing them; a parent at another address still recovers; an unknown code and a replaced code get the same reply; replacing the code while a recovery is mid-request leaves the stale request with nothing; family B stays signed in while family A recovers and replaces its code | HTTP + Direct |
| X8 | **Picture lockouts** (per child and computer, as today): five wrong picture tries for a child of family A lock that child there only; a locked child does not stop a sibling or another family; tries spread across children do not exceed the limit against any one. Recovery-code limits are per requester and are covered by X7c, not here | HTTP |
| X9 | **Migration.** A copy of a database holding the current family with Phase 2a and slice 0 work is migrated: every carried-over row and value is present and attached to the first family and child; the recovery code works; a discoverable passkey works; a non-discoverable passkey that returns no user handle works from a browser with that family's computer cookie and not from one without; the child's pictures work; approved lessons are still approved for that family; completed work is still immutable; old sessions and challenges are gone | Unit + HTTP |
| X9a | **Backup, failure, restore.** With saved work that exists only in the companion file, the backup contains it (a plain copy of the main file is shown not to, as a control). A failure injected partway through the migration leaves the same schema, the same rows in every table, and a passing integrity check, and the server refuses to start; starting again succeeds and the first backup is still there, unchanged; following the restore procedure gives a working pre-upgrade database with every row | Unit |
| X9b | **Operator setup.** The code works once and expires; without it no operator can be made; the old family setup path is gone; on an upgraded installation the operator is created while a parent who signed in after the upgrade stays signed in, and neither session can act as the other; the operator's recovery code yields a session that can only add an operator passkey | HTTP |
| X10 | **Shared browser.** Two siblings, and two families, in one browser profile. **No foreign writes:** with tab A holding a prepared answer, a finish, and a start for child A, tab B signs in as child B (using the same ids on purpose) and tab A's notice of that is deliberately delayed; tab A's requests are refused by the server and nothing is written for B. **Offline sign-out:** after signing out with the server unreachable, reload, back, and the connection returning all show the sign-in screen and no saved lesson; the old sign-in is ended on the server once reachable; a delayed sign-out for child A arriving after child B signed in leaves B signed in. Also: waiting answers are sent only under their owner; signing out offline keeps the waiting answer, the next child neither sees nor sends it, and the first child's return sends it with its original id; sign-in expiring partway through sending keeps the rest; a second tab signing in as someone else makes the first tab stop without sending or deleting; a delayed reply for child A arriving after child B signed in changes nothing on B's screen or queue; the pre-upgrade queue is adopted by the first child and by nobody else | Browser |
| X11 | **Removing separation is noticed.** In a scratch copy, the family condition, and separately the child condition, is removed from each scoped query in turn; every removal fails a test. The script that forbids family tables outside the doorway fails when one is added | Script |
| X12 | Every Phase 1, 2a, and 2b slice 0 check still passes, with a second family present during the run | Script |
| X13 | Nothing about any family is in the public site, the publish check's eligible files, the server's start-up output, health or sign-up replies, or error messages | HTTP + Script |
| X14 | **Packs.** A new family lists no packs; family B cannot list, preview, approve, or retire family A's packs; the first family's approved lesson still starts, resumes, and completes after migration | HTTP |

A check that cannot be run stays **Pending**. None of this is checked on a hosted service until F3.

---

## Slice F2 — The library and family approvals (outline; detailed before it is built)

**The detailed plan is in [FAMILY_TRACK_F2.md](FAMILY_TRACK_F2.md)** (written
2026-11-24; revision 3 was [accepted for local implementation](FAMILY_TRACK_F2_PLAN_ACCEPTANCE.md)
on 2026-11-25; not yet built). The outline below is what it started
from. The parent decided on 2026-11-25, said directly: approval is per child; a stopped lesson
can be brought back; Git commits are to be made (local only).

- The operator imports lesson packs and theme kits and **releases** exact versions to the library.
  A released version is immutable, as an approved version is today.
- Each family's parent sees what is released, can preview every screen with its answers, and
  **approves for their own child**. Nothing reaches a child without that family's parent approving
  the exact versions. A parent may approve a named set of lessons in one step, with every version
  in the set listed; that is still an explicit approval by that parent.
- Retiring is per family (stop it for my child) and library-wide (withdraw a version); both block
  new work and let started work finish.
- Checks will include: one family's approval or retirement does not affect another; a withdrawn
  version starts no new work anywhere; a child's started work keeps its pinned versions.

## Slices F3–F5 (outline)

- **F3 Hosting.** The API as a Cloudflare Worker with D1, private file storage in R2, the site on
  the domain. Secrets kept out of the repository. Repeat the separation checks against the hosted
  service with synthetic families before any real family is invited.
- **F4 Joining.** Sign-up switched on for the public site, with a parent's verifiable consent for
  their child's use, a privacy notice, and each family's right to export and delete its data.
- **F5 Operations.** Backup and restore tested per family (restoring one family never exposes or
  overwrites another), rules and a record for any support access, monitoring, and billing if the
  parent decides to charge.

## What I cannot certify

- **Law.** A public service used by children under 13 falls under children's privacy law in the
  United States (COPPA) and state rules, and taking payment or scholarship funds brings more. I can
  build consent, export, and deletion features and keep data collection small. Whether the service
  complies is a question for a lawyer, before any outside family's child uses it.
- **Security of a hosted service.** The checks here show that the code separates families. They do
  not replace an independent security review of the hosted setup.
- **Running a service.** Support, incident response, and uptime are ongoing work for a person, not
  a feature.

## Decisions (the parent, 2026-11-23, said directly)

| # | Question | Decision |
| --- | --- | --- |
| 1 | Who can create a family at first? | **Open from the start.** No invitations. This replaced my proposal of invitation-only |
| 2 | More than one child per family from the start? | Yes |
| 3 | Can GEK's operator account see families' learning records? | No |
| 4 | How does a parent approve lessons once there is a library? | Parents approve, for their own child |
| 5 | Order | "Build everything from the start." Recorded as: everything from here on is built for many families from the start, so F1 and F2 come before Phase 2b slices 1–5. Confirmed by the parent 2026-11-23 |

**What "open from the start" does and does not change.** The sign-up page and its limits are built
and tested now, in F1, on the local server. Whether the public can reach it is a separate, later
step: it needs hosting (F3, the parent's go-ahead at the time) and the consent and privacy work in
F4. The operator's on/off switch exists so the page can be built and audited now and switched on
when those are ready. Open sign-up also makes the items under "What I cannot certify" matter
sooner: once strangers can create accounts for children, the legal review is needed before the
switch is turned on, not after.

## Results

### Slice F1 — accepted locally 2026-11-24 after the real upgrade and parent demonstration

**What exists now.** Migration `0006_families.sql`; the doorway `api/src/scope.js`; sign-up, the
operator, both passkey paths, recovery by code alone, children, and the per-child lesson engine in
`api/src/app.js` and `api/src/learning.js`; the verified backup in `tools/lib/backup.mjs`; the
sign-up, operator, child-chooser, and children screens and per-child browser storage in `site/js/`.
How to run and upgrade is in the [README](../README.md); backup and restore in
[RESTORE.md](RESTORE.md).

**Where the build differs from the plan above.** Each is a deliberate choice; none loosens a rule.

| Plan said | Built | Why |
| --- | --- | --- |
| A throttled request with a wrong recovery code gets the same reply as an unknown code | A request over the limit is refused (`429`) before its code is looked at, whether the code is right or wrong | If a throttled request were still checked, the limit would limit nothing. The reply says nothing about the code |
| The operator is "a separate sign-in" | The operator's sign-in is also a separate cookie (`gek_o`), read only by operator routes | So one browser can hold both without either acting as the other, and a family sign-in presented to an operator route is simply not a sign-in |
| On an approved computer, sign-in names the family's older passkeys | The older-passkey path is a second button, offered only on a computer that family approved; the first button is always the normal, nameless sign-in | Otherwise a parent on their own approved computer could never use a new passkey there (Codex's note on the acceptance) |
| Sign-up "starts" are limited per address per hour | Counted from the sign-up records themselves, which are kept for an hour and then deleted | No separate counter to drift |
| "A new family sees No lessons yet" | True on a real installation. Under the automated tests only, each synthetic family is given the draft lesson files (never approved for it), so tests have something to play | Stated in the code and in X14, which also runs once without it |
| Health reply | No longer says whether setup was completed | It would say whether any family exists |

**Not built, by design of the slice:** any operator power over lessons, the shared library, family
approval from a library (all F2); hosting (F3); consent, privacy notice, export, deletion (F4).
Open sign-up exists and is tested, and is **off by default**. The parent enabled it on this
local installation during the demonstration below. Hosted joining remains an F4 step.

**Check results.** "Automated" means the test was run and passed on this computer; where it says
"Direct" the handler was paused mid-request to force an overlap.

| ID | Result | Where |
| --- | --- | --- |
| X1 Every route, every caller | Passed (automated). The written list of who may call each of the 44 routes equals the server's own list; 143 refusals tried across six kinds of caller with family A's real ids in every path; not one row of family A changed (read from the database file) | `tests/api/families.test.mjs` |
| X2 Real id looks like no id | Passed (automated), for a parent (8 kinds of request) and for a child and a sibling (read, answer, finish) | same |
| X3 Same lesson, same ids, two families | Passed (automated): identical session, answer, and switch ids used by a sibling and by another family's child; separate records, limits, passes, mastery, and review dates over several days | same; `tests/unit/children.test.mjs`; `tests/unit/mirror-children.test.mjs` |
| X4 Two children in one family | Passed (automated), including "says it is for one child while another is signed in" refused before any write | `families.test.mjs`, `mirror-children.test.mjs`; Chrome: `tests/browser/families.e2e.mjs` |
| X5 Computers belong to one family | Passed (automated), including a child's sign-in carried to another approved computer | `families.test.mjs` |
| X6 Operator | Passed (automated): no family route opens for the operator; no operator route opens for a family; swapped cookies open nothing; both sign-ins in one browser stay separate | `families.test.mjs`, `tests/api/auth.test.mjs`, `tests/api/upgrade.test.mjs` |
| X7 Sign-up gates | Passed (automated + Direct): off by default on a new and an upgraded database; needs both gates; begun while on and finished after off creates nothing | `tests/api/signup.test.mjs`, `tests/unit/signup-race.test.mjs`, `upgrade.test.mjs` |
| X7a Sign-up limits | Passed (automated + Direct): per-address and service-wide limits, 35 simultaneous starts take exactly 30 places, expiry, a forged forwarding header, no cookies, last-place race, same finish twice, a failed write leaves nothing | same |
| X7b Passkeys | Passed (automated): no credential ids in normal sign-in; one authenticator, two families; missing, wrong, and another family's user handle; cross-purpose challenges; older-passkey path only on that family's approved computer, with and without a user handle | `auth.test.mjs`, `upgrade.test.mjs`; Chrome: `tests/browser/auth.e2e.mjs` |
| X7c Recovery | Passed (automated + Direct): per-requester limit, uniform replies, another address unaffected, rotation mid-request, family B untouched while A recovers | `auth.test.mjs`, `tests/unit/recovery-race.test.mjs`, `tests/api/startup.test.mjs` |
| X8 Picture lockouts | Passed (automated): per child and computer | `families.test.mjs`, `tests/api/access.test.mjs` |
| X9 Migration | Passed (automated) on synthetic pre-upgrade databases built in the old layout, at the database level and through the running server. Also dry-run on a scratch copy of the real local database: 1 parent, 2 passkeys, 1 child, 2 computers, 1 lesson, 4 sessions, 7 answers, 1 log entry, 3 switch records, 34 security events before and after; nobody left signed in; sign-up off; integrity and foreign keys ok | `tests/unit/migration-0003.test.mjs`, `upgrade.test.mjs` |
| X9a Backup, failure, restore | Passed (automated), including the companion-file case with the plain copy as a control | `tests/unit/backup.test.mjs`, `upgrade.test.mjs`, [RESTORE.md](RESTORE.md) |
| X9b Operator setup | Passed (automated): wrong code, expiry after 15 minutes, single use, lockout, on an upgraded installation with a parent signed in, operator's own recovery | `upgrade.test.mjs`, `startup.test.mjs`; Chrome: `auth.e2e.mjs` |
| X10 Shared browser | Passed in Chrome 158, 10 steps: name chooser, per-child waiting answers, offline sign-out through reload, back, and reconnect, sign-in ending mid-send, a window that never gets the notice, a late sign-out, pre-upgrade work adopted by its own child only | `tests/browser/families.e2e.mjs` |
| X11 Removing separation is noticed | Re-audit passed: all 93 observable removals caught by actual named test-body assertions, 13 documented equivalent conditions also removed and run, three unchanged controls passed, zero unclear. Raw structured results were replayed with the final crash guard without changing any outcome. Secondary test errors do not count as evidence | `tests/mutation-families.mjs`, `tests/unit/ownership-invariants.test.mjs`, [re-audit](FAMILY_TRACK_IMPLEMENTATION_REAUDIT.md) |
| X12 Older checks with a second family present | Passed (automated): every older unit, HTTP, and Chrome check now runs with a bystander family that has a child signed in (and, for lesson checks, the same lesson approved and a step under way). `npm test` 168 passed, 0 failed. Chrome: sign-in 16 steps, lesson 11, open check 8, open-check states 7. Five older overlap tests first failed because they counted rows across the whole database; the tests were changed to count their own child's rows, the server was not | `tests/helpers/client.mjs` (`bystanderFamily`), `tests/helpers/lesson-family.mjs` |
| X13 Nothing about a family in public | Passed (automated): public replies, headers, errors, and the server's printed output, compared with what a server with no families says; `npm run check:publish` passed with 11 eligible `site/` files | `families.test.mjs`, `upgrade.test.mjs` |
| X14 Packs | Passed (automated): approval and retirement stay in the family; a draft-only family's child is offered nothing; without test seeding a later family has no lessons | `families.test.mjs`, `tests/unit/packs.test.mjs` |

Also: `npm run test:clean` passed (six migrations and 168 tests in a clean copy).

**What the first runs of X11 taught, kept on the record.** The first run reported every removal
noticed. It was wrong twice over: five copies running at once made unrelated tests fail, and a
mistake in the script damaged the file instead of removing one rule. With controls added (the same
run with nothing removed must pass) and the script corrected, the honest result was 64 of 101.
The gaps were real: no test had two children use the same ids and then do different things. The
tests in `mirror-children.test.mjs`, `children.test.mjs`, and the last two tests of
`families.test.mjs` were written for those gaps.


**Codex's implementation audit, 2026-11-24: not accepted; three findings, all fixed the same day.**
The audit is [FAMILY_TRACK_IMPLEMENTATION_AUDIT.md](FAMILY_TRACK_IMPLEMENTATION_AUDIT.md). The
table of check results above is as it stood at the hand-off; this section says what changed.

| Finding | What was wrong | What was done | How it is checked |
| --- | --- | --- | --- |
| **F1-I1** (P1) a late reply redrew the previous child's screen | A reply was compared only with the child who asked. One that was correctly addressed to that child, but arrived after another child had signed in, was accepted and drew the first child's name and lessons. The server's own check still protected every write | The page now counts every change of child, sign-out, and new screen. A reply, a screen being prepared, a lesson copy, the adoption of old work, and the sending of the queue all stop if the count has moved since they began. A waiting answer is removed only from the queue it was read from. Rule added under "Browser storage" | New Chrome check `tests/browser/late-replies.e2e.mjs`, 6 steps: replies kept back, the other child signs in, replies released; the same after "Continue"; after a plain sign-out; an answer's confirmation kept back (the answer stays queued, nothing appears for the other child, and it is saved once when its owner returns). With the fix taken out, the first step fails |
| **F1-I3** (P1) the database was upgraded before a running copy was noticed | The server opened, backed up, and migrated the database, and only then tried its ports. Started while the earlier version was running, it failed on the port after the tables had been changed under the running copy | The order is now: lock on the data folder, both ports, settings, and only then the database; and before a migration, a check that no other program has the database open. A refused start changes nothing. The README says to stop the server first. Rule added under "Operator and upgrade" | Three new tests in `tests/api/upgrade.test.mjs` on a pre-upgrade database: a port in use (site, then API); the database open elsewhere on other ports; a second copy on the same data, a lock left by a dead process, and a lock held by a live one. Each asserts same rows, same five migrations, no backup, no lock left, no setup code issued, and that the upgrade then runs once the obstacle is gone |
| **F1-I2** (P2) two "second locks" could in fact be noticed | I had excused 15 conditions from the removal check by reasoning. Codex showed two of them change behaviour: when another family has a different version of a lesson, and when a lesson is retired between a check and the write | Each of the 15 was looked at again for a differing family and for a change in the gap. Five can be noticed and now have tests (`tests/unit/other-family-versions.test.mjs`): the two Codex found, the choice of version when starting, a passkey removed mid-sign-in, and the first child of the upgraded family. Ten cannot, and each now names the fact that makes it redundant; those facts are themselves tested (`tests/unit/ownership-invariants.test.mjs`, U1 to U7). Five more family conditions, written with a plain "?" and so never found by the script, were added: two are tested, three are claimed equivalent. The script no longer skips anything: equivalent claims are removed and run too, and fail the script if a test notices one. A run that times out, or fails without a test's own assertion failing, is "unclear", tried again, and never counted as noticed | See X11 below |

**X11 after the audit.** There are 106 places where a query or a rule names a
family or a child (the 101 counted before, and 5 written with a plain "?"). **93 can change what
the application does; each was removed in turn and every removal made a test fail one of its own
assertions.** 13 are claimed equivalent; each was also removed and run, and no test changed, as
claimed. They are not counted as noticed; each rests on a fact that
`tests/unit/ownership-invariants.test.mjs` checks, and the list with its reasons is printed by the
script. Three control runs with nothing removed passed alongside; no run was unclear. On the way
there, the first run after the audit gave 85 of 93 with 8 unclear: five removals broke a test
helper's set-up, which threw a plain error and left a test server running until the run timed out,
and three made a test read a missing field before reaching its assertion. Those were faults in
the tests, not in the server: the helpers now assert each set-up step and stop a server they
started if set-up fails, and the three tests now reach their assertions. The earlier line in the
table above ("86 of 86 tried, 15 not tried") is superseded by this.

**Claude0032's earlier validation (superseded by the re-audit below).** `npm test`: 184 passed, 0 failed (16 new). Chrome 158: sign-in 16
steps, lesson 11, open check 8, open-check states 7, families 10, late replies 6. `npm run
test:clean` passed (six migrations, 184 tests; it now also checks that a running server holds its
lock and that stopping removes it). `check:publish` (11 eligible `site/` files), `check:scope`, and
`tools/verify-assets.mjs` passed. The upgrade was dry-run again, with the new start-up order, on a
scratch backup copy of the real local database: 1 family, 1 child, 2 passkeys, 2 computers, 4
sessions of work, 7 answers, 35 security events kept; nobody left signed in; sign-up off;
integrity and foreign keys ok; the lock removed on stopping. The real data folder was read only
to make that copy.

**Rollback requirement resolved by Codex, 2026-11-24.** The compatible pre-F1 application was
recovered from local builder edit history and unchanged workspace files. All 39 recovered files
match the accepted slice 0 audit's hashes. The source bundle and its manifest are preserved in
`recovery/pre-f1/`; [RESTORE.md](RESTORE.md) now gives the tested procedure. The automated restore
check starts that exact application on restored synthetic data, signs in, resumes saved work,
and upgrades again without losing the new answer. No Git decision is needed to use this bundle.
The earlier claim that rollback was impossible is superseded.

**Seen while fixing, not changed.** A parent sign-in that has passed its checks is still completed
if that passkey is removed in the instant before the sign-in is recorded. It touches no other
family (tested), and removing a passkey does not end sign-ins already made, so the window gives
nothing a moment-earlier sign-in would not. Noted for the auditor.

**Codex repair and re-audit, 2026-11-24.** F1-I1 through F1-I3 are now closed locally;
[the re-audit](FAMILY_TRACK_IMPLEMENTATION_REAUDIT.md) supersedes the earlier awaiting-re-audit
status. Final checks: 187 tests, 59 Chrome steps, clean-copy startup and tests, scope/publish/asset
checks, 93 caught mutations plus 13 equivalent trials and three passing controls. `aislop` 0.16.1:
73/100, 61 warnings, 2 info, 0 errors; findings and coverage limits are triaged in the evidence.
Codex added the held legacy-adoption browser case, the process-lifetime startup lease with
concurrent-start/crash coverage, the compatible 39-file rollback bundle and restore/resume test,
and structured mutation evidence. That repair pass did not change the real data. At that point,
F1 phase acceptance still required the real upgrade and parent demonstration recorded below.

**The real upgrade and the parent's demonstration, 2026-11-24 (evening): done; accepted locally by Codex**

- The parent stopped the old server and ran `npm start` at about 9:32 PM. The server took its
  backup (one file under `.local-data-v2/backups/`) and upgraded the real installation.
- Counts from a scratch backup copy afterwards (no names read): integrity ok; 2 families, one
  child each; the first family still has its 4 learning sessions and 7 answers, as before the
  upgrade; the second family has none yet.
- The parent reported directly: "I was able to enable multiple families and created 2 family
  accounts and 2 students." The operator was created with the terminal code and sign-up was
  turned on, on this computer only.
- Seen on the way: a tab that was open before the upgrade showed the child's "Almost ready!"
  screen at `#/operator` until it was reloaded, because the earlier script was still loaded.
  Not a fault in the new version; a reload is now part of the upgrade steps to mention.
- The parent's own sign-in after the upgrade: "everything worked normal" (said directly). Which
  of the two passkey buttons was used was not stated.
- The second family's dashboard (parent's screenshot, 10:44 PM): "No lessons yet", only its own
  child listed with secret pictures not chosen, and "This computer is approved by another family,
  so it cannot be approved for yours." All three are what F1 specifies: packs are private until
  F2, and a computer belongs to one family. Nothing of the first family is on that screen.
- The first family's child and dashboard after the upgrade: "everythings still working" (said
  directly, about 10:47 PM), in answer to the two remaining checks (the child answers in a
  lesson; the parent page lists only its own child). Counts from a second scratch copy: the
  first family's answers went from 7 to 9; the second family still has none; integrity ok.
- Demonstration complete as far as F1 can show it on one computer. Not shown: the second
  family's child at work (no lessons until F2), and two families on two real computers.

**Codex's local acceptance, 2026-11-24 evening.** [Acceptance record](FAMILY_TRACK_ACCEPTANCE.md).
All 89 audited source hashes still match; no application, test or tool files were added outside
that snapshot. The prior independent checks remain applicable. Claude0034's account of the real
upgrade and the parent's walkthrough closes the remaining local gate; Codex did not independently
watch that session or read the real database in the acceptance pass. F2 is next for detailed
planning and review before implementation.

**Limits retained after local acceptance: not checked, and not claimed**

- Two siblings in the same real family and two physical computers in the parent walkthrough.
  Sibling isolation and computer ownership have the automated HTTP/browser evidence above.

- **Which kind the parent's own passkey is.** It signed in after the real upgrade; which button
  was used was not reported, so the older-kind path remains tried only with synthetic passkeys.
- Anything hosted: D1's behaviour for the table rebuild, composite foreign keys, and triggers in
  migration 0006; the platform-supplied caller address; real network conditions. The address
  limits were tested with a test-only hook that lets a test name its address; with that hook off
  (as in `npm start`) every local caller has the same address, `127.0.0.1`, so on one computer the
  per-address limits apply to everyone together.
- Truly simultaneous requests on a hosted database. Overlap is tested by pausing the handler.
- Safari, Firefox, phone-sized screens. Real platform passkey managers showing two accounts
  ("Parent" and "Operator") for this site; Chrome's virtual authenticator was used, one per page.
- Law, and the security of a hosted service: see "What I cannot certify". Nothing here changes it.
