# Pre-F2 application

`application.tar.gz` is the application exactly as it stood at the Git tag `pre-f2` (the commit
named in `manifest.json`): the accepted family slice F1, before any F2 change. It was made with
`git archive pre-f2 .gitignore README.md package.json api content publish site tools`, and
`manifest.json` records every file's SHA-256 and the archive's. No family data, credentials, or
later migrations are included.

It is kept beside the tag so the way back also works in a copy of this folder that has no Git
history. Where the history is present, `tests/api/library-upgrade.test.mjs` checks that every
bundled file is byte-for-byte the file at the tag.

Follow [the restore procedure](../../docs/RESTORE.md). This application understands migrations
0001 through 0006 only. Run it against a restored `before-0007_library.sqlite` backup, with every
other server stopped. It refuses a database that has already been upgraded.

`tests/api/library-upgrade.test.mjs` builds real F1 data with this application, upgrades it,
restores the backup, runs this application on it again, and upgrades once more (checks L14, L15).
