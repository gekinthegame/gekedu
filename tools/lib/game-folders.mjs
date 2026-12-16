// Finds the game folders under a directory and checks each with the bundle checker, for the local
// server's start-up import (docs/LESSON_FORMAT_L5.md section 3.1). Read-only. A game folder is any
// folder that holds a manifest.json; content/games/<game id>/<version>/ is where they are kept.
import { checkBundle } from '../check-bundle.mjs';
import { checkEach } from './lesson-folders.mjs';

/** What accepted a folder. Raise the number when a rule of the bundle checker changes. */
export const GAMES_CHECKED_BY = 'gek-bundle-check/1';

/**
 * Every game folder under `root`, checked, each with the bytes that were checked.
 * @returns {{ name: string, problems: string[], notes: string[], manifest: object | null, manifestSha256: string | null, manifestText: string | null,
 *   files: { path: string, kind: string, type: string, sha256: string, bytes: Uint8Array }[], checker: string }[]}
 */
export function checkedGameFolders(root) {
  const told = ({ contents, ...read }) => ({ ...read, files: contents.map((f) => ({ ...f, bytes: new Uint8Array(f.bytes) })), checker: GAMES_CHECKED_BY });
  return checkEach('manifest.json', root, (dir) => told(checkBundle(dir)),
    (problem) => told({ problems: [problem], notes: [], manifest: null, manifestSha256: null, manifestText: null, contents: [] }));
}
