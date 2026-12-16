// Finds the lesson folders under a directory, checks each with the lesson checker and makes its
// reading sheet, for the local server's start-up import (docs/LESSON_FORMAT.md section 11).
// Read-only. A lesson folder is any folder that holds a lesson.json; folders inside it are its own.
// A lesson's theme pin is held to the theme kit on this computer: the kit must be here and be the
// exact manifest the lesson names. Nothing of a theme is drawn by this part.
import { existsSync, readdirSync, lstatSync, readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { checkLesson, loadStandards, CHECKER } from '../lesson/check.mjs';
import { readFolder } from '../lesson/folder.mjs';
import { readingSheet } from '../lesson/sheet.mjs';

const MAX_DEPTH = 6;
const MAX_FOLDERS = 2000;
/** What accepted a folder: the lesson checker's rule set and this file's theme-kit rule. Raise the number when the rule changes. */
export const CHECKED_BY = `${CHECKER}+theme-kit/1`;
export const THEME_KITS = fileURLToPath(new URL('../../assets/themes', import.meta.url));
const KIT_ID = /^[a-z0-9][a-z0-9-]{0,59}$/;

/**
 * Hold a lesson's theme pin to the theme kits in `kits`.
 * @returns {{ problem?: string, note?: string }} a problem if the pinned kit is not here exactly; a
 *   note if the kit is still marked for an accuracy review
 */
export function themeKit(pin, kits) {
  const named = `theme ${pin.themeId} version ${pin.version}`;
  const file = path.join(kits, String(pin.themeId), `v${pin.version}`, 'theme.json');
  if (!KIT_ID.test(pin.themeId) || !existsSync(file) || !lstatSync(file).isFile()) return { problem: `it pins ${named}, and no such theme kit is on this computer` };
  // A kit file that cannot be read, or is not a manifest, is this one lesson's problem. It must
  // not stop the other folders from being checked (audit finding L2-R1).
  let bytes;
  try { bytes = readFileSync(file); } catch (err) { return { problem: `the theme kit file for ${named} could not be read (${err.code ?? err.message})` }; }
  if (createHash('sha256').update(bytes).digest('hex') !== pin.manifestSha256) return { problem: `it pins ${named} by a manifestSha256 that is not the theme kit on this computer` };
  let manifest;
  try { manifest = JSON.parse(bytes.toString('utf8')); } catch (err) { return { problem: `the theme kit file for ${named} is not JSON (${err.message.slice(0, 80)})` }; }
  if (manifest === null || typeof manifest !== 'object' || Array.isArray(manifest)) return { problem: `the theme kit file for ${named} is not a theme manifest` };
  if (manifest.themeId !== pin.themeId || manifest.version !== pin.version) return { problem: `the theme kit in the folder for ${named} says it is a different theme or version` };
  return manifest.requiresAccuracyReview === false ? {} : { note: `Its ${named} is marked as needing an accuracy review. Read the lesson with that in mind before releasing it.` };
}

const unread = (err) => `it could not be read (${err.code ?? err.message})`;
/**
 * Every folder under `dir` that holds a file named `marker`; a folder inside such a folder is its own.
 * A place that cannot be looked into is in the list too, with the `error`, and the others are still found.
 */
function foldersWith(marker, dir, depth = 0, found = []) {
  if (found.length >= MAX_FOLDERS) return found;
  let names;
  try {
    if (!lstatSync(dir).isDirectory()) return found;   // also a link, wherever it leads
    names = readdirSync(dir).sort();
  } catch (error) {
    if (error.code !== 'ENOENT') found.push({ dir, error });
    return found;
  }
  if (names.includes(marker)) { found.push({ dir }); return found; }
  if (depth < MAX_DEPTH) for (const name of names) if (!name.startsWith('.')) foldersWith(marker, path.join(dir, name), depth + 1, found);
  return found;
}
/**
 * Check every folder under `root` that holds a file named `marker`. A folder that cannot be read is that
 * folder's problem alone, whether it is met in looking for it or in checking it (L5A-R2).
 * @param {(dir: string) => object} check what is told of a folder besides its name
 * @param {(problem: string) => object} refused the same for one that could not be read
 */
export function checkEach(marker, root, check, refused) {
  return foldersWith(marker, root).map(({ dir, error }) => {
    const name = path.relative(root, dir).split(path.sep).join('/') || '.';
    try {
      if (error) throw error;
      return { name, ...check(dir) };
    } catch (err) { return { name, ...refused(unread(err)) }; }
  });
}

/**
 * Every lesson folder under `root`, checked. An accepted folder comes with its identity, its files
 * as read for that check, its reading sheet and the checker's name; a refused one with its problems.
 * @param {string} root
 * @param {{ kits?: string }} [options] where the theme kits are (tests name a folder of TEST kits)
 * @returns {{ name: string, problems: { rule: string, message: string }[], identity?: string, lesson?: object,
 *   notes?: string[], sheet?: string, checker?: string, files?: { path: string, bytes: Uint8Array }[] }[]}
 */
export function checkedLessonFolders(root, { kits = THEME_KITS } = {}) {
  const standards = loadStandards();
  return checkEach('lesson.json', root, (dir) => {
    const read = checkLesson(dir, { standards });
    if (read.problems.length > 0) return { problems: read.problems };
    const kit = read.lesson.theme ? themeKit(read.lesson.theme, kits) : {};
    if (kit.problem) return { problems: [{ rule: 'theme-kit', message: kit.problem }] };
    if (kit.note) read.notes.push(kit.note);
    const files = [...readFolder(dir).files].map(([rel, bytes]) => ({ path: rel, bytes: new Uint8Array(bytes) }));
    return { problems: [], identity: read.identity, lesson: read.lesson, notes: read.notes, sheet: readingSheet(read, standards.get(read.lesson.standard)), checker: CHECKED_BY, files };
  }, (message) => ({ problems: [{ rule: 'folder', message }] }));
}
