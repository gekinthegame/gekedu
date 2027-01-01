# Get Every Kid Education (GEK Education)

A guided Grade 2 learning site, rebuilt one phase at a time. It began as a site for one child and
one parent; since family slice F1 the same server holds many families, each kept apart.
[PLAN.md](PLAN.md) defines the scope, sequence, and acceptance checks.

**Where things stand:** see [PLAN.md](PLAN.md) section 4. The secure foundation, one math lesson,
and the open mastery check are built and audited. Family slice F1 is
[accepted locally](docs/FAMILY_TRACK_ACCEPTANCE.md) after the verified repairs, real upgrade and
parent walkthrough. F2's plan is [accepted for local implementation](docs/FAMILY_TRACK_F2_PLAN_ACCEPTANCE.md);
building F2 is next. Nothing is
deployed or published.

## Run it

Needs Node 22.13 or newer. There is nothing to install to run the app.

For developer and CI asset verification (`node tools/verify-assets.mjs` and the scene-picture
verifier tests in `npm test`), **Python 3 with WebP-capable Pillow** (`PIL`) is also required to
fully decode WebP pictures; verification fails closed if either is missing. This is developer/CI
tooling only — there is no Python or Pillow runtime requirement for learners or the hosted site.

```sh
npm start
```

This starts two servers on this computer only:

- the site at <http://localhost:8090>
- the private API at <http://localhost:8787>

**Upgrading an installation that already has your family.**

1. **Stop the server that is running** (Ctrl+C in its terminal). The earlier version must not be
   running while the database is changed.
2. Run `npm start`.
3. Reload any browser tab that was open on the site before the upgrade (Cmd+R), so it loads the
   new version.

It backs up the database, checks the backup, and then changes the database.

- *From the one-family version:* your family becomes the first one, with everything kept. Everyone
  signs in again once. If your old passkey is not found, use the second button on the sign-in page
  ("Use a passkey from before the update"), which appears on a computer you approved, or your
  recovery code.
- *To the lesson library (family slice F2):* every lesson your family had approved stays approved
  for each child you had, and all work is kept. Nobody is signed out. Lesson files that were
  drafts become drafts of the library, for the operator to release.

If you forget step 1, the new server refuses to start and changes nothing: it checks, before it
opens the database, that no other copy is running on this data and that its two ports are free,
and, before the upgrade, that no other program has the database open. See
[docs/RESTORE.md](docs/RESTORE.md) for the backup, how to go back, and what cannot be undone.

**The operator.** Whoever runs the service is the operator: a separate account that belongs to no
family, cannot see any family's children or records, and decides whether new families may sign
up. While there is no operator, the terminal prints a **one-time operator setup code** (valid for
15 minutes; restart for a new one). Open <http://localhost:8090/#/operator>, enter it, create the
operator's passkey, and write down the operator's own recovery code. Sign-up is **off** until the
operator turns it on.

**A new family.** With sign-up on, a parent opens <http://localhost:8090/#/signup> and creates a
passkey (Touch ID or this computer's password). No email address or name is asked for. They write
down the recovery code, which is shown once, add their children by first name, approve the
computer, and choose each child's four pictures. A child signs in at <http://localhost:8090/>:
with more than one child on a computer, they pick their name first.

**Lessons: the library.** The lesson files in `content/packs/` are imported at start-up as
**drafts of the library**, which belongs to no family. Two people each do one thing:

1. *The operator releases.* On the operator page, under **Lesson library**, press **Review** to
   read every screen with its answers, then release that exact version. A release reaches no
   child. Later the operator can **withdraw** a version, with a reason parents will see; that
   cannot be undone, and it stops new work on that exact lesson for every family (work already
   started can be finished).
2. *Each parent approves, child by child.* On the parent page, **Library** lists what is released.
   **Preview** shows every screen with its answers; tick the children it is for and approve. The
   last screen lists every child, lesson and version before anything is approved. Under **Your
   family's lessons** a parent can **Stop** a lesson for one child and **Bring** it **back**.
   A child added later has no lessons until the parent approves some for them.

A family that approved lessons before the library keeps them ("From before the library").

**The first lesson.** After approving it, hand the computer over with
"Sign out and go to student sign-in"; the student signs in with the pictures and plays the lesson.
Afterwards the parent page shows the **Learning record**: the dated activity log and every answer.
The lesson is deliberately plain for now; themes, sound, and celebrations come in Phase 2b.

Data is kept in `.local-data-v2/` (private, not committed). To start over, stop the server and delete
that folder.

## Check it

| Command | What it does |
| --- | --- |
| `npm test` | Unit tests and HTTP tests against a freshly started server (scene-picture WebP checks require Python 3 with WebP-capable Pillow; developer/CI tooling only) |
| `node tools/verify-assets.mjs` | Verifies theme kits, shared icons, scene-picture packs, and the asset catalogue (requires Python 3 with WebP-capable Pillow for full WebP decoding; developer/CI tooling only) |
| `npm run test:browser` | Drives real Chrome: operator setup, sign-up and sign-in with a virtual passkey, one whole lesson, two checks of the open mastery check, two children sharing one computer, replies that arrive after a different child has signed in, and the lesson library (release, per-child approval, stop, bring back, withdraw) (needs Google Chrome) |
| `npm run test:clean` | Copies tracked files to an empty folder, then starts and tests there |
| `npm run check:standards` | Validates the standards inventory; add `-- --live` to compare with CPALMS |
| `npm run check:publish` | Lists what could ever be published; fails on anything unsafe |
| `npm run check:scope` | Fails if any code reaches family data except through the one doorway (`api/src/scope.js`) |
| `node tests/mutation-families.mjs` | Removes each rule that keeps families and children apart, one at a time, and confirms a test notices (about 30 minutes) |

## Where things are

- `site/`: the public site. The only folder that can ever be published.
- `api/`: the private API and its database migrations.
- `content/`: lesson content.
- `publish/`: the publishing allowlist.
- `tools/`, `tests/`: development server, checks, and tests.
- `inputs/standards/`: retained standards reference data.
- `docs/`: [architecture](docs/ARCHITECTURE.md), [contracts](docs/CONTRACTS.md),
  [family track](docs/FAMILY_TRACK.md), [backup and restore](docs/RESTORE.md),
  [Phase 1 report](docs/PHASE_1.md), [standards validation](docs/STANDARDS_VALIDATION.md),
  [audit regressions](docs/REGRESSION_CHECKS.md), [asset plan](docs/ASSET_PLAN.md).

## The previous build

The superseded implementation is preserved in `.archive/2026-11-19-before-rebuild/` (408 files,
verified against `MANIFEST.json`). It is historical reference, not a verified release, and its
README's commands do not apply here. Its data folder `.local-data/` is left untouched; this
application refuses to open it. The archive and both data folders are excluded from Git and from
publishing. They exist only on this computer, so they are not an off-device backup.
