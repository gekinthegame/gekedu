# Pre-F1 application

`application.tar.gz` contains the 39 runtime/source files from the accepted Phase 2b slice 0
application. Every file matches its SHA-256 in
`docs/audits/phase2b-slice0-final-2026-11-23/input-hashes.json`; `manifest.json` records those
hashes and the archive hash. The files were recovered from local builder edit history and
unchanged workspace files. No family data, credentials, dependencies, or later migrations are
included. This is a source snapshot, not a Git revision.

Follow [the restore procedure](../../docs/RESTORE.md). This bundle understands migrations 0001
through 0005 only. Run it against a restored pre-0006 backup, with every other server stopped.
It is a fallback for this local installation, not a hosted release. Its historical README has
links and development commands whose supporting audit/test files are not bundled; use the
startup command in the restore procedure.

`tests/api/rollback.test.mjs` verifies the archive and every extracted file, then exercises
upgrade, restore, old-app parent and student sign-in, saved-work resumption, and re-upgrade
using synthetic data.
