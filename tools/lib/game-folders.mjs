// Finds the game folders under a directory and checks each with the bundle checker, for the local
// server's start-up import (docs/LESSON_FORMAT_L5.md section 3.1). Read-only. A game folder is any
// folder that holds a manifest.json; content/games/<game id>/<version>/ is where they are kept.
import path from 'node:path';
import { checkBundle } from '../check-bundle.mjs';
import { foldersWith } from './lesson-folders.mjs';

/** What accepted a folder. Raise the number when a rule of the bundle checker changes. */
export const GAMES_CHECKED_BY = 'gek-bundle-check/1';

/**
 * Every game folder under `root`, checked, each with the bytes that were checked.
 * @returns {{ name: string, problems: string[], notes: string[], manifest: object | null, manifestSha256: string | null, manifestText: string | null,
 *   files: { path: string, kind: string, type: string, sha256: string, bytes: Uint8Array }[], checker: string }[]}
 */
export function checkedGameFolders(root) {
  return foldersWith('manifest.json', root).map((dir) => {
    const name = path.relative(root, dir).split(path.sep).join('/') || '.';
    let checked;
    // A file that cannot be read is this one folder's problem. It must not stop the others (L5A-R2).
    try { checked = checkBundle(dir); } catch (err) { checked = { problems: [`it could not be read (${err.code ?? err.message})`], notes: [], manifest: null, manifestSha256: null, manifestText: null, contents: [] }; }
    const { contents, ...read } = checked;
    return { name, ...read, files: contents.map((f) => ({ ...f, bytes: new Uint8Array(f.bytes) })), checker: GAMES_CHECKED_BY };
  });
}
