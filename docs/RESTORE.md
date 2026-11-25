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

The migration then runs as one piece. If any part of it fails, all of it is undone, the server
prints `Cannot start: migration ... failed` with the path of the backup, and exits. The database
is as it was. Starting the server again tries again, and keeps the first backup; it is not
replaced.

A fresh, empty database is not backed up: there is nothing in it.

## What changed in the upgrade to several families (migration 0006)

Everything is carried over to the first family: the parent's passkeys and recovery code, the child
and their pictures, approved computers, lessons and approvals, every session, answer, result, and
log entry. One thing is deliberately not carried over: **everyone signs in again once**, because
signed-in sessions and half-finished sign-ins are dropped.

## Restoring the backup by hand

Do this only if you want to go back to the database as it was before a migration. Work done after
the migration is not in the backup and will be gone.

1. **Stop the server** (Ctrl+C in its terminal). Nothing else may have the database open.
2. In `.local-data-v2/`, keep a copy of the current files somewhere else if you might want them:
   `gek.sqlite`, and `gek.sqlite-wal` and `gek.sqlite-shm` if they are there.
3. Copy `backups/before-<migration name>.sqlite` over `gek.sqlite`.
4. **Delete `gek.sqlite-wal` and `gek.sqlite-shm`.** They belonged to the database you just
   replaced. Leaving them would mix old and new.
5. To roll back F1, start the preserved pre-F1 application as shown below. It understands the
   restored database and does **not** run migration 0006. Starting the current application instead
   would run the upgrade again.

In commands, from the project folder:

```sh
cd .local-data-v2
cp backups/before-0006_families.sqlite gek.sqlite
rm -f gek.sqlite-wal gek.sqlite-shm
```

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

With all servers stopped and the pre-0006 backup restored as above, run from the project folder:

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

Not checked: a disk that is full or failing, or a backup moved to another computer. The backup is
on the same disk as the database, so it protects against a failed upgrade, not against losing the
computer. An off-device backup is Phase 3 work.
