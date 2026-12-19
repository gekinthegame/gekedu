# Backup and restore of the local database

Written for family slice F1 ([FAMILY_TRACK.md](FAMILY_TRACK.md), "Operator and upgrade"). It
covers the database on this computer, in `.local-data-v2/`. Nothing here applies to a hosted
service; that gets its own procedure in slice F5.

## Before an upgrade: stop the running server

An upgrade changes the database's tables. The version that was running before does not understand
the new tables, so it must be stopped first (Ctrl+C in its terminal), and only then is the new
version started.

The new version does not rely on that being remembered. In this order, and before the database is
opened, backed up, or changed, it refuses to start if:

1. another copy of this version is already running on the same data (it keeps a file,
   `.local-data-v2/server.lock`, while it runs; a lock left by a process that no longer exists is
   cleared automatically). A separate SQLite lease serializes this recovery, so simultaneous
   starts cannot delete each other's replacement PID file;
2. either of its two ports is in use (which is how an earlier version, still running, is
   normally noticed: it holds the same ports);
3. just before an upgrade, any other program has the database open (this catches an earlier
   version running on different ports, or a database tool left open).

A refused start changes nothing: same tables, same rows, no backup made, no operator setup code
issued. It says which of the three it found. The persistent `server-lease.sqlite` file contains
no family data; its operating-system lock is released even after a crash. Leave that file in place.
The lease is acquired before the family database is opened.

What this cannot do: stop someone from starting an **earlier** version while the new one is
running on other ports. The earlier version knows nothing of the lock. Do not run two versions
against the same data.

## What the server does by itself

When `npm start` finds a database that needs a migration, it first makes a backup:

- with SQLite's own backup function, through the open database, so work saved moments ago is
  included. (Copying the file `gek.sqlite` by hand can miss recent work, because SQLite keeps it
  for a while in the companion file `gek.sqlite-wal`.)
- then it opens the backup and checks it: the integrity check passes, and every table has the same
  rows as the database.
- the backup is saved as `.local-data-v2/backups/before-<migration name>.sqlite`, one
  self-contained file.

If the backup cannot be made or checked, the migration does not run and the server does not start.

Each migration then runs as one piece. If any part of it fails, all of that migration is undone,
the server prints `Cannot start: migration ... failed` with the path of the backup, and exits.

When only one migration was waiting, the database is as it was and the message says
`Nothing was changed.`

When several were waiting (an upgrade across more than one version), the ones that finished before
the failure are kept; only the one that failed is undone. The message then names the steps that
were finished and kept and the step that was undone, and says `The database was changed`. The
backup named in the message was taken before the first of them, so it holds the database as it was
before any of this upgrade.

Starting the server again is safe in both cases. It does not repeat a finished step; it goes on
with the one that failed. Before it does, it takes a new backup named after that step. A backup
that already exists is never replaced, so the first one stays.

The same list of kept steps is given when the failure is not inside a step, for example when the
file of the next step cannot be read. The message then says `No later step was started`, and that
starting again stops at the same place until the cause is dealt with.

In the rare case that a failed step could not be undone, the message says `It is not certain what
the step ... left in the database. Do not start again; put the backup back.` Do that: use the
backup named in the message and the section on restoring below.

After the upgrade the server checks the deletion record (the file `deletion-manifest.json` in the
data folder) against the database. If that check refuses, the message is a different one. It names
any upgrade steps that were kept. If the check marked a started deletion as finished in the record
file before it refused, it says `The deletion record file was changed`. It ends with
`Starting again will be refused the same way until this is dealt with`: this is not a failed
upgrade step, and starting again does not get past it. Follow the section on restoring below.

A fresh, empty database is not backed up: there is nothing in it.

## What changed in the upgrade to several families (migration 0006)

Everything is carried over to the first family: the parent's passkeys and recovery code, the child
and their pictures, approved computers, lessons and approvals, every session, answer, result, and
log entry. One thing is deliberately not carried over: **everyone signs in again once**, because
signed-in sessions and half-finished sign-ins are dropped.

## What changed in the upgrade to the lesson library (migration 0007)

Nothing is taken away and nobody is signed out. Every lesson a family had approved or retired
stays that family's, exactly as it was. Each child who existed keeps every lesson their family had
approved (recorded in that family's audit log as "lesson carried over"). Lesson files that were
still drafts become drafts of the library. Every session, answer, result and log entry is
unchanged. The backup is `backups/before-0007_library.sqlite`.

## Deletion tombstone manifest and safe restore (read before restoring any backup)

**Stop before restoring any backup.** Deleting a child or a family removes their rows from `gek.sqlite`, including trigger-protected learning records. Putting an older SQLite backup straight back into service — or starting an older pre-0016 application on it — can silently bring back records that were deleted after that backup was taken.

To prevent deleted families or children from silently reappearing, the server maintains an external, serialized, append-only ledger outside the database at `.local-data-v2/deletion-manifest.json` (`chmod 0600`, format `version: 2`). SQLite pairs with it through `deletion_ledger_meta` (`manifest_id`, `committed_count`, and `last_op_id`), updated inside the same deletion transaction.

What is stored in `deletion-manifest.json`:

- a `manifestId` paired with `deletion_ledger_meta` in SQLite;
- a local random hex `salt` generated once for the installation;
- serialized 3-phase entries `{ opId, kind, hash, state, at, updatedAt }` where `hash` is irreversible `SHA-256(salt + ':' + kind + ':' + id)`, `kind` is `'family'` or `'child'`, and `state` is `'pending'`, `'committed'`, or `'rolled_back'`.

How deletions are recorded safely (DS-I1):

1. **Before SQLite commits**, the server checks that the manifest matches `deletion_ledger_meta` (`manifest_id`, `committed_count`, and `last_op_id`), appends a `'pending'` entry to `deletion-manifest.json`, `fsync`s the temporary file and the directory (real I/O errors such as `EIO`, `ENOSPC`, `EROFS`, `EACCES`, and `EPERM` fail the operation instead of being ignored), and atomically renames it into place. If the ledger cannot be written or flushed, the server refuses the request (`503`) and leaves SQLite untouched.
2. Once the SQLite batch commits (atomically checking `manifest_id` and incrementing `committed_count` / updating `last_op_id`), the entry transitions to `'committed'`. If the SQLite batch rolls back in-process, the entry transitions to `'rolled_back'`.
3. On server startup (`reconcileDeletionManifest`), the server checks the manifest before serving:
   - Missing, damaged, mismatched (`manifestId`), or stale (lower active count or missing `last_op_id`) manifests fail closed unless both the manifest and `deletion_ledger_meta` are absent on a fresh/pre-0016 database.
   - Any `'pending'` entry whose row is already absent from SQLite is promoted to `'committed'`.
   - Any `'committed'` or unresolved `'pending'` entry matching a live `family` or `child` row refuses startup so a restored or ambiguous store is never exposed silently.

Nothing personally identifiable is written there: no child name, no email or recovery hash, and no raw family or child identifier. Reinstalling or wiping `.local-data-v2/` removes the manifest with the rest of the installation.

**Mandatory checklist before restoring any backup (including `before-0006_families.sqlite` and `before-0007_library.sqlite`):**

1. **Keep the latest `deletion-manifest.json` and a trusted checkpoint outside any rollback set.** Never overwrite the current `deletion-manifest.json` with an older copy taken alongside a backup. After writes stop, capture a fresh checkpoint **outside any transaction** via `readTrustedCheckpoint(currentDb)` and save it outside the rollback set. The capture reads the checkpoint through a new connection to the database file and refuses whenever the handle it was given cannot be shown to see the same thing: an active transaction (`trusted_source_in_transaction`), a handle whose half-read statement still holds an older view (`trusted_source_stale_view`), a database that is not a file (`file_backed_source_required`), or a runtime missing `location()`/`isTransaction` (`sqlite_restore_capabilities_required`). A `currentDb` passed to `verifyBackupAgainstManifest` or `prepareRestoredBackup` is held to the same rules. A checkpoint captured before the last deletion is stale: capture again. Recovering an older database (with the latest manifest or an older one) requires a trusted current continuity source (`currentDb`, or the complete `{ expectedManifestId, minCommittedCount, expectedLastOpId }`). If no trusted current continuity record exists, keep the backup offline.
2. **Stage the backup offline first.** Never copy an older backup straight over live `gek.sqlite` or start an older application before verifying it in a temporary/staging directory.
3. **Prepare the staging copy offline before promotion** (`prepareRestoredBackup(manifestData, stagedPathOrDb, { currentDb | ...checkpoint })` in `tools/lib/deletion-manifest.mjs`):
   - **Runtime requirement:** Offline restore preparation (`prepareRestoredBackup`) and `currentDb`-backed verification require **Node 22.16+ / 24+** (`DatabaseSync.location()` and `DatabaseSync.isTransaction`). On older runtimes without those capabilities (such as Node 22.13), restore refuses explicitly with `sqlite_restore_capabilities_required` instead of skipping same-file or open-transaction checks. Project-wide runtime support remains unchanged.
   - `verifyBackupAgainstManifest` refuses missing trusted continuity (`trusted_continuity_required`), unresolved `'pending'` entries or mismatched committed counts (`resolve_before_staging`; committed history is never inferred from `'pending'` entries), mismatched/stale manifests (`manifest_mismatch` / `stale_manifest`), and tombstone matches (`tombstone_match`).
   - For **post-`0016` backups**, `prepareRestoredBackup` checks the staging copy, transfers the verified `(manifest_id, committed_count, last_op_id)` checkpoint into `deletion_ledger_meta`, produces a self-contained single promotion file (either at `outputPath` via `VACUUM INTO`, refusing an existing destination with `output_path_exists`, or in-place via a verified `PRAGMA wal_checkpoint(TRUNCATE)` that refuses busy/incomplete results or remaining `-wal` bytes with `wal_checkpoint_incomplete` without ever discarding `-wal`), copies only that exact single file to an isolated temporary directory, verifies `PRAGMA integrity_check`, the persisted checkpoint, and the manifest on the isolated copy, and returns `promotionPath` with `promotionSha256`, the SHA-256 of the copy that was verified. An `outputPath` file that fails this check is removed. This ensures a subsequent restore cannot lose the earlier deletion count and that promoting the single file never leaves verified state behind in a `-wal` companion file.
   - For **post-`0006` / pre-`0016` backups** (such as `before-0007_library.sqlite`, which already have stable `family` and `child` IDs but lack `deletion_ledger_meta`), verify offline with trusted continuity first, upgrade the staging copy offline to `0016`, and then run `prepareRestoredBackup` (`pre_0016_backup_requires_offline_upgrade` is returned if run before upgrading).
   - For **pre-`0006` backups** (such as `before-0006_families.sqlite`, which lack `family` and `child` tables), migration `0006` assigns fresh random family and child IDs — so **upgrading an unverifiable pre-`0006` backup cannot make it safe**. `verifyBackupAgainstManifest` and `prepareRestoredBackup` refuse them explicitly as `legacy_unmappable_schema`, and server startup (`assertSafePreFamilyUpgrade`) stops migration `0006` before any IDs change whenever deletion history exists (`legacy_review_required`). Keep pre-`0006` copies offline unless an independent identity mapping can be proved.
   - `'rolled_back'` attempts are ignored; `'pending'` and `'committed'` tombstones block restore.
4. **If the manifest is missing, damaged, mismatched, stale, or holds an unresolved `'pending'` entry**, keep the older backup offline rather than exposing previously deleted records. Startup (`reconcileDeletionManifest`) also refuses any database whose `deletion_ledger_meta` checkpoint is missing or behind the manifest's committed history.

**Recovering from a `'pending'` entry left after a failed directory flush (`503` / `EIO`):**

1. Stop the server and check disk health and free space before attempting more writes.
2. Open the live `gek.sqlite` read-only and compare against `.local-data-v2/deletion-manifest.json`:
   - If the target child/family row is **already gone** from live SQLite, the next clean startup (`reconcileDeletionManifest`) promotes the `'pending'` entry to `'committed'`.
   - If the target row **still exists** in live SQLite, keep older backups offline until you verify whether the transaction was uncommitted (for example, `deletion_ledger_meta.committed_count` and `last_op_id` did not advance past the previous operation). Only mark the entry `'rolled_back'` if you have verified the live database never committed that `opId`; when continuity is uncertain, keep the backup offline.

Backup retention duration remains the owner's decision; the application never schedules or promises an automatic backup purge date.

## Restoring the backup by hand

Do this only after the staging copy has passed the mandatory checklist above (including
`prepareRestoredBackup`). Work done after the backup was taken is not in it and will be gone.

1. **Stop the server** (Ctrl+C in its terminal). Nothing else may have the database open.
2. In `.local-data-v2/`, keep a copy of the current files somewhere else if you might want them:
   `gek.sqlite`, and `gek.sqlite-wal` and `gek.sqlite-shm` if they are there.
3. Keep the latest `.local-data-v2/deletion-manifest.json` and your independent checkpoint outside
   this rollback set. **Do not** overwrite `deletion-manifest.json` with an older copy.
4. Copy the **self-contained, verified promotion file** (`promotionPath` returned by
   `prepareRestoredBackup`, e.g., `staged/promotion.sqlite` when using `outputPath`, or the
   checkpointed `staged/gek.sqlite`) over `gek.sqlite`. Before copying, confirm that its SHA-256
   equals the `promotionSha256` that `prepareRestoredBackup` returned. If it differs, the file
   changed after it was verified: do not promote it; prepare again.
5. **Delete `gek.sqlite-wal` and `gek.sqlite-shm`.** They belonged to the database you just
   replaced. Leaving them would mix old and new. (Never delete a staging `-wal` file to force a
   busy checkpoint to succeed.)
6. Start the current application (`npm start`). It verifies the transferred checkpoint in
   `deletion_ledger_meta` against `deletion-manifest.json` before serving.

In commands, from the project folder (after `prepareRestoredBackup` succeeds and returns `promotionPath`):

```sh
shasum -a 256 staged/promotion.sqlite   # must equal promotionSha256
cp staged/promotion.sqlite .local-data-v2/gek.sqlite
rm -f .local-data-v2/gek.sqlite-wal .local-data-v2/gek.sqlite-shm
npm start
```

The historical pre-F1 (`before-0006_families.sqlite`) and pre-F2 (`before-0007_library.sqlite`)
rollback sections below apply **only** when zero deletions have occurred since that backup.

## What has and has not been checked

Checked by `npm test` (`tests/unit/backup.test.mjs`, `tests/api/upgrade.test.mjs`), on synthetic
data: the backup contains work that exists only in the companion file, while a plain copy of the
main file does not; a failure injected partway through the migration leaves the same tables, the
same rows, and a sound database; the first backup survives repeated attempts; the steps above give
back the pre-upgrade database row for row, and the upgrade can then be run on it again.

Also checked (`tests/api/upgrade.test.mjs`, audit finding F1-I3): with a pre-upgrade database, a
start that finds a port in use, or the database open in another program, exits without changing
anything and without making a backup, and the upgrade then runs normally once the obstacle is
gone; a second copy on the same data is refused while the first keeps working; a lock left by a
process that no longer exists does not block.

## Running the preserved pre-F1 application

`recovery/pre-f1/application.tar.gz` preserves the compatible application: 39 files, each matching
its hash in the accepted slice 0 audit. `recovery/pre-f1/manifest.json` identifies both the archive
and its contents. It contains code and the lesson draft only; no family data or credentials.
The bundle is part of the checkout and is excluded from publication by the site-only allowlist.

Historical rollback only (**zero** deletions since the backup was taken): with all servers stopped and the pre-0006 backup verified as un-impacted by any deletion history, copy `backups/before-0006_families.sqlite` over `gek.sqlite`, remove `gek.sqlite-wal` and `gek.sqlite-shm`, then run from the project folder:

```sh
shasum -a 256 -c recovery/pre-f1/SHA256SUMS
mkdir -p .archive/pre-f1-rollback
tar -xzf recovery/pre-f1/application.tar.gz -C .archive/pre-f1-rollback
node .archive/pre-f1-rollback/tools/dev-server.mjs --data "$PWD/.local-data-v2"
```

Stop if the hash check fails. The final command uses the same local ports, 8090 and 8787, and
explicitly selects the restored data directory. Do not run ordinary `npm start` when the intention
is to stay on the old version. The earlier application has no new installation lock, so keep all
other versions stopped while using it.

To upgrade again after using the earlier app, stop it first. Keep the first upgrade's backup under
a new name before starting the current app:

```sh
mv -i .local-data-v2/backups/before-0006_families.sqlite .local-data-v2/backups/original-before-0006_families.sqlite
npm start
```

Use an unused destination name and keep the original backup. The new upgrade takes a fresh backup
including work saved since rollback. If the old backup stays at the original path and the data has
changed, startup deliberately refuses with “the backup does not match the database”; it never
silently replaces that earlier backup.

`tests/api/rollback.test.mjs` verifies every bundled file, upgrades a synthetic family, restores
its backup, starts this exact old app, signs parent and child in, resumes saved work, and verifies
that the new answer survives another upgrade. `tests/api/upgrade.test.mjs` also starts four copies
at once against a dead PID file, checks that exactly one owns the installation, and checks recovery
after killing that owner. These checks do not operate on `.local-data-v2`.

For future schema changes, preserve a compatible source bundle or committed revision **before**
changing the application, and test it with the previous schema's backup.

## Running the preserved pre-F2 application

The application exactly as it stood before the lesson library is kept twice: as the Git tag
`pre-f2` in this folder (commits are local; nothing is pushed anywhere), and as
`recovery/pre-f2/application.tar.gz`, made from that tag, so the way back also works in a copy of
the folder without its history. `recovery/pre-f2/manifest.json` records the commit and every
file's hash. It contains code and the lesson file only; no family data or credentials.

Historical rollback only (**zero** deletions since the backup was taken): with all servers stopped and `before-0007_library.sqlite` verified with trusted continuity as having no deleted records, copy it over `gek.sqlite`, remove `gek.sqlite-wal` and `gek.sqlite-shm`, then run:

```sh
shasum -a 256 -c recovery/pre-f2/SHA256SUMS
mkdir -p .archive/pre-f2-rollback
tar -xzf recovery/pre-f2/application.tar.gz -C .archive/pre-f2-rollback
node .archive/pre-f2-rollback/tools/dev-server.mjs --data "$PWD/.local-data-v2"
```

Stop if the hash check fails. This application refuses a database that has already been upgraded
to the library, and changes nothing. It takes the same installation lock as the current one, so
the two cannot run on the same data at once. Do not run ordinary `npm start` when the intention is
to stay on the earlier version.

To upgrade again afterwards, stop it first and keep the first backup under a new name, so that a
fresh backup is taken of the work saved since:

```sh
mv -i .local-data-v2/backups/before-0007_library.sqlite .local-data-v2/backups/original-before-0007_library.sqlite
npm start
```

`tests/api/library-upgrade.test.mjs` checks all of this on synthetic data: it uses the preserved
application to build a real F1 installation with three families, shows a failed upgrade changes
nothing, upgrades, compares every learning record row by row, restores the backup, runs the
preserved application on it (parent still signed in, child resumes, a new answer saved), and
upgrades again without losing that answer. It also checks that every bundled file is the file at
the tag. These checks do not operate on `.local-data-v2`.

Not checked: a disk that is full or failing, or a backup moved to another computer. The backup is
on the same disk as the database, so it protects against a failed upgrade, not against losing the
computer. An off-device backup is Phase 3 work.
