// Each rule of the lesson checker is taken out of a scratch copy in turn; a test must then fail
// (docs/LESSON_FORMAT.md, check F2). First the tests are run on the unchanged copy and must pass.
// Two steps of the dealing method are taken out the same way (F8).
// The repository itself is never changed.
//
//   node tests/lesson-removals.mjs
import path from 'node:path';
import { tmpdir } from 'node:os';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { cpSync, mkdtempSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { ALL_RULES } from '../tools/lesson/check.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
/** Says one line of this tool's result; what it prints is what it is for. */
const report = (line) => process.stdout.write(`${line}\n`);
const FORMAT = ['--test', 'tests/unit/lesson-format.test.mjs'];
const DRAWS = ['--test', 'tests/unit/lesson-draws.test.mjs'];
const FIGURES = ['--test', 'tests/unit/lesson-figures.test.mjs'];
const SHEET = ['--test', 'tests/unit/lesson-sheet.test.mjs'];
const escape = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const SOURCES = readdirSync(path.join(ROOT, 'tools', 'lesson')).filter((name) => name.endsWith('.mjs')).map((name) => `tools/lesson/${name}`);

/** The one line that puts a rule in the checker's list, and the file it is in. */
function ruleLine(rule) {
  const found = SOURCES.flatMap((file) => readFileSync(path.join(ROOT, file), 'utf8').split('\n').filter((line) => line.startsWith(`  ['${rule}', `)).map((line) => ({ file, from: `${line}\n` })));
  return found.length === 1 ? found[0] : null;
}

const REMOVALS = [
  ...ALL_RULES.map(([rule]) => ({ name: `the rule ${rule}`, ...ruleLine(rule), to: '', run: FORMAT, expect: new RegExp(`✖ refuses \\[${escape(rule)}\\]`) })),
  { name: 'a second draw starts again at the front of the pool', file: 'tools/lesson/draws.mjs', from: 'const from = taken.get(draw.pool) ?? 0;', to: 'const from = 0;', run: DRAWS, expect: /✖ F8: a pool of 8 drawn 4 and 4/ },
  { name: 'the pool is shuffled as the author typed it', file: 'tools/lesson/draws.mjs', from: 'const order = [...members].sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));', to: 'const order = [...members];', run: DRAWS, expect: /✖ the dealing method is frozen for format 1/ },
  { name: 'a point\'s jumps need not reach it', file: 'tools/lesson/figures.mjs', from: ' && Number(anchor) + sign * jumps * size === f.point.at;', to: ';', run: FIGURES, expect: /✖ L1-I2: a place that is missing, loose or untrue is refused/ },
  { name: 'only a sentence that begins as a placing is judged', file: 'tools/lesson/figures.mjs', from: 'sentences.filter((sentence) => named.test(sentence))', to: 'sentences.filter((sentence) => lead.test(sentence))', run: FIGURES, expect: /✖ L1-I2: a place that is missing, loose or untrue is refused/ },
  { name: 'every ten-frame is read from the whole description', file: 'tools/lesson/figures-dots.mjs', from: 'words: names.map((name, i) => text.slice(name.to, names[i + 1]?.from))', to: 'words: names.map(() => text)', run: FIGURES, expect: /✖ L1-R1: counts on the wrong frame, or on no frame, are refused/ },
  { name: 'an outline may have any stroke', file: 'tools/lesson/figures-dots.mjs', from: "el.attrs.fill === 'none' && dark(el.attrs.stroke)", to: "el.attrs.fill === 'none' && el.attrs.stroke !== 'none'", run: FORMAT, expect: /✖ refuses \[print-figures\]: L1-R2: a left-over dot with an empty stroke/ },
  { name: 'an answer of exactly 200 characters is refused', file: 'tools/lesson/rules-meaning.mjs', from: 'text.length > LIMITS.textChars', to: 'text.length >= LIMITS.textChars', run: FORMAT, expect: /✖ L5 5\.3: an answer of exactly 200/ },
  { name: 'the reading sheet takes a game and does not look at it', file: 'tools/lesson-sheet.mjs', from: '...(bundle ? { bundle: path.resolve(bundle) } : {})', to: '', run: SHEET, expect: /✖ npm run lesson:check accepts a folder/ },
];

const dir = mkdtempSync(path.join(tmpdir(), 'gek-lesson-removals-'));
let failed = 0;
try {
  for (const entry of ['tools', 'tests', 'harness', 'package.json']) cpSync(path.join(ROOT, entry), path.join(dir, entry), { recursive: true });
  // The checker holds a print page to the print screen's own list, which lives with the site.
  mkdirSync(path.join(dir, 'site', 'js'), { recursive: true });
  cpSync(path.join(ROOT, 'site', 'js', 'print-rules.js'), path.join(dir, 'site', 'js', 'print-rules.js'));
  mkdirSync(path.join(dir, 'inputs', 'standards'), { recursive: true });
  cpSync(path.join(ROOT, 'inputs', 'standards', 'standards.json'), path.join(dir, 'inputs', 'standards', 'standards.json'));
  const run = (args) => { const r = spawnSync(process.execPath, args, { cwd: dir, encoding: 'utf8', timeout: 600000 }); return { code: r.status, text: `${r.stdout}\n${r.stderr}` }; };
  for (const [label, args] of [['checker', FORMAT], ['dealing', DRAWS], ['figure', FIGURES], ['sheet', SHEET]]) {
    const control = run(args);
    if (control.code !== 0) { failed += 1; report(`  FAIL control: the ${label} tests pass on the unchanged copy\n${control.text.slice(-1500)}`); } else report(`  ok   control: the ${label} tests pass on the unchanged copy`);
  }
  for (const r of REMOVALS) {
    const file = r.file ? path.join(dir, r.file) : null;
    const original = file ? readFileSync(file, 'utf8') : '';
    if (!file || original.split(r.from).length !== 2) { failed += 1; report(`  FAIL ${r.name}: the line to remove was not found exactly once`); continue; }
    writeFileSync(file, original.replace(r.from, r.to));
    const result = run(r.run);
    writeFileSync(file, original);
    const noticed = result.code !== 0 && r.expect.test(result.text);
    if (!noticed) failed += 1;
    report(`  ${noticed ? 'ok  ' : 'FAIL'} ${r.name}: ${noticed ? 'noticed by' : 'NOT noticed by'} ${r.expect.source}`);
    if (!noticed) report(result.text.slice(-1200));
  }
} finally {
  rmSync(dir, { recursive: true, force: true, maxRetries: 5 });
}
report(failed === 0 ? `\nAll ${REMOVALS.length} removals were noticed; 4 controls passed.` : `\n${failed} problem(s).`);
process.exit(failed === 0 ? 0 : 1);
