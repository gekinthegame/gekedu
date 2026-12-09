// Finds the lesson folders under a directory, checks each with the lesson checker and makes its
// reading sheet, for the local server's start-up import (docs/LESSON_FORMAT.md section 11).
// Read-only. A lesson folder is any folder that holds a lesson.json; folders inside it are its own.
import { existsSync, readdirSync, lstatSync } from 'node:fs';
import path from 'node:path';
import { checkLesson, loadStandards, CHECKER } from '../lesson/check.mjs';
import { readFolder } from '../lesson/folder.mjs';
import { readingSheet } from '../lesson/sheet.mjs';

const MAX_DEPTH = 6;
const MAX_FOLDERS = 2000;

function lessonFoldersUnder(dir, depth = 0, found = []) {
  if (found.length >= MAX_FOLDERS || !existsSync(dir) || lstatSync(dir).isSymbolicLink() || !lstatSync(dir).isDirectory()) return found;
  const names = readdirSync(dir).sort();
  if (names.includes('lesson.json')) { found.push(dir); return found; }
  if (depth < MAX_DEPTH) for (const name of names) if (!name.startsWith('.')) lessonFoldersUnder(path.join(dir, name), depth + 1, found);
  return found;
}

/**
 * Every lesson folder under `root`, checked. An accepted folder comes with its identity, its files
 * as read for that check, its reading sheet and the checker's name; a refused one with its problems.
 * @param {string} root
 * @returns {{ name: string, problems: { rule: string, message: string }[], identity?: string, lesson?: object,
 *   notes?: string[], sheet?: string, checker?: string, files?: { path: string, bytes: Uint8Array }[] }[]}
 */
export function checkedLessonFolders(root) {
  const standards = loadStandards();
  return lessonFoldersUnder(root).map((dir) => {
    const name = path.relative(root, dir).split(path.sep).join('/') || '.';
    const read = checkLesson(dir, { standards });
    if (read.problems.length > 0) return { name, problems: read.problems };
    const files = [...readFolder(dir).files].map(([rel, bytes]) => ({ path: rel, bytes: new Uint8Array(bytes) }));
    return { name, problems: [], identity: read.identity, lesson: read.lesson, notes: read.notes, sheet: readingSheet(read, standards.get(read.lesson.standard)), checker: CHECKER, files };
  });
}
