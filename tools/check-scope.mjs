#!/usr/bin/env node
// Fails if the API reaches the database anywhere except through the doorway in api/src/scope.js
// (docs/FAMILY_TRACK.md, "Ownership"; check X11).
//
//   1. Only scope.js may prepare a statement. Every other file must go through scoped(), shared(),
//      or crossFamily(), each of which checks what the statement touches.
//   2. crossFamily() may only be called with a reason from the fixed list, written as a plain
//      string where it is called, so each use can be read and counted.
//   3. Only library.js may write the lesson library (library_pack, library_event), and library.js
//      registers operator routes only: no parent or student route can change what is released
//      (docs/FAMILY_TRACK_F2.md, "Ownership rules", check L12).
//   4. The same for lessons in the new format: only lessons.js may write library_lesson,
//      library_lesson_file and library_lesson_event, and it registers operator routes only
//      (docs/LESSON_FORMAT.md section 11, check K11).
//   5. Games: only games.js may write a game, its files and its previews, and only game-bindings.js
//      which game goes with a lesson (docs/LESSON_FORMAT_L5.md section 3).
//
// Run: node tools/check-scope.mjs [--root <project>]. Exit code 1 lists every problem.
import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export function checkScope(root) {
  const dir = path.join(root, 'api', 'src');
  const scopeText = readFileSync(path.join(dir, 'scope.js'), 'utf8');
  const reasons = new Set([...scopeText.slice(scopeText.indexOf('CROSS_FAMILY_REASONS'), scopeText.indexOf(']);', scopeText.indexOf('CROSS_FAMILY_REASONS'))).matchAll(/'([a-z-]+)'/g)].map((m) => m[1]));
  const problems = [];
  const uses = {};
  for (const name of readdirSync(dir).filter((f) => f.endsWith('.js')).sort()) {
    const lines = readFileSync(path.join(dir, name), 'utf8').split('\n');
    lines.forEach((line, i) => {
      const where = `api/src/${name}:${i + 1}`;
      const code = line.replace(/\/\/.*$/, '');
      if (name !== 'scope.js' && /\.prepare\s*\(/.test(code)) problems.push(`${where}: prepares a statement directly; use scoped(), shared(), or crossFamily() from scope.js`);
      if (name === 'scope.js') return;
      for (const call of code.matchAll(/crossFamily\(([^)]*)\)/g)) {
        const reason = /,\s*'([a-z-]+)'\s*$/.exec(call[1]);
        const named = reason ? [reason[1]] : [];
        if (named.length === 0) problems.push(`${where}: crossFamily() must name its reason as a plain string`);
        for (const r of named) {
          if (!reasons.has(r)) problems.push(`${where}: "${r}" is not a permitted reason to reach across families`);
          uses[r] = (uses[r] ?? 0) + 1;
        }
      }
    });
  }
  // Rules 3 to 5. Statements may span lines, so each file is read as a whole.
  const OWNERS = [
    { file: 'library.js', tables: 'library_pack|library_event', what: "the operator's library and the start-up import" },
    { file: 'lessons.js', tables: 'library_lesson|library_lesson_file|library_lesson_event', what: "the operator's lessons and the start-up import" },
    { file: 'games.js', tables: 'library_game|library_game_content|library_game_file|library_game_preview|library_game_event', what: "the operator's games and the start-up import" },
    { file: 'game-bindings.js', tables: 'library_lesson_game', what: 'which game goes with a lesson' },
  ];
  for (const name of readdirSync(dir).filter((f) => f.endsWith('.js')).sort()) {
    const text = readFileSync(path.join(dir, name), 'utf8');
    const lineOf = (index) => text.slice(0, index).split('\n').length;
    for (const owner of OWNERS) {
      if (name !== owner.file) {
        const write = new RegExp(`\\b(INSERT\\s+(?:OR\\s+\\w+\\s+)?INTO|UPDATE|DELETE\\s+FROM|REPLACE\\s+INTO)\\s+(${owner.tables})\\b`, 'gi');
        for (const m of text.matchAll(write)) problems.push(`api/src/${name}:${lineOf(m.index)}: writes ${m[2]}; only ${owner.file} (${owner.what}) may change the library`);
        continue;
      }
      for (const m of text.matchAll(/\b(PARENT|STUDENT|PUBLIC|PARENT_OR_RECOVERY)\b/g)) problems.push(`api/src/${name}:${lineOf(m.index)}: ${name} may register operator routes only, and names ${m[1]}`);
      for (const m of text.matchAll(/\broute\(\s*'[A-Z]+'\s*,\s*'([^']+)'\s*,\s*(\w+)/g)) {
        if (m[2] !== 'OPERATOR' || !m[1].startsWith('/api/operator/')) problems.push(`api/src/${name}:${lineOf(m.index)}: route ${m[1]} is not an operator route`);
      }
    }
  }
  return { problems, uses, reasons: [...reasons] };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const i = process.argv.indexOf('--root');
  const root = i === -1 ? path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..') : path.resolve(process.argv[i + 1]);
  const { problems, uses } = checkScope(root);
  if (problems.length) {
    console.error(`Ownership check FAILED:\n${problems.map((p) => `  - ${p}`).join('\n')}`);
    process.exit(1);
  }
  console.log(`Ownership check passed. Statements that may run before a family is known, by reason:\n${Object.entries(uses).sort().map(([r, n]) => `  ${r}: ${n}`).join('\n')}`);
}
