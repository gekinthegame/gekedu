// Each safeguard of the learning record is taken out of a scratch copy in turn; a named test must
// then fail (docs/LEARNING_RECORD.md, check E18). First the tests run on the unchanged copy and must
// pass. The repository itself is never changed.
//
//   node tests/record-removals.mjs [--only <words in the names, separated by |>] [--no-browser | --browser]
import path from 'node:path';
import { tmpdir } from 'node:os';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { cpSync, mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SERVER = { label: 'server', args: ['--test', '--test-timeout=30000', 'tests/unit/record.test.mjs', 'tests/unit/record-packet.test.mjs', 'tests/api/startup.test.mjs'] };
const CHROME = { label: 'browser', args: ['tests/browser/record.e2e.mjs'] };
const DAYS = 'api/src/record-days.js';
const ENTRIES = 'api/src/record-entries.js';
const LOG = 'api/src/record-log.js';
const PACKET = 'api/src/record-packet.js';
const TABLE = 'api/migrations/0013_learning_record.sql';
const CARD = 'site/js/record-packet.js';
const FORM = 'site/js/record-entry.js';
const server = (name, file, from, to, test) => ({ name, file, from, to, by: SERVER, expect: new RegExp(`✖ .*${test}`) });
const chrome = (name, file, from, to, words) => ({ name, file, from, to, by: CHROME, expect: new RegExp(`FAIL .*(${words})`) });

const REMOVALS = [
  server('a date that does not exist is taken', DAYS, 'at.toISOString().slice(0, 10) === text', 'true', 'E1'),
  server('a span may be longer than 366 days', DAYS, "if (addDays(from, MOST_DAYS - 1) < to) throw new HttpError(400, 'too_many_days');", '', 'E1'),
  server('another time zone is taken', DAYS, 'noted !== null && noted !== zone', 'noted === 0', 'E1'),
  server('the time zone is looked at only after the update', 'tools/dev-server.mjs', '.get() && await checkZone(', '.get() && await (() => true)(', 'another time zone'),
  server('tries beside the days are counted', DAYS, 'addDays(to, 1)) - 1]', 'addDays(to, 2)) - 1]', '(E1|E2)'),
  server('a day begins at midnight in UTC', DAYS, 'if (dayOf(zone, middle) < day)', 'if (middle < midnight)', 'E1'),
  server('the hosted server looks at the zone only once', 'api/src/worker.js', '    await noteZone(env.DB, config.schoolTz);', '    await (globalThis.zoneSeen ??= noteZone(env.DB, config.schoolTz));', 'E1: the hosted'),
  server('the hosted server keeps its first settings', 'api/src/worker.js', 'const config = validateConfig(env);', 'const config = (globalThis.firstSettings ??= validateConfig(env));', 'E1: the hosted'),
  server('the first try in these days counts as a first try', LOG, 'if (t.try_number > 1) line.retries += 1;', 'if (line.asked.size > 1 && t.try_number > 1) line.retries += 1;', 'E2'),
  server('written work counts as marked', LOG, "else if (t.result !== 'kept') {", 'else {', 'E2'),
  server('two versions share a line', LOG, '`${t.lesson_id} ${t.version} ${t.sha256} ${day}`', '`${t.lesson_id} ${day}`', 'E2'),
  server('a clock that gives no day is used', DAYS, 'if (!Number.isFinite(new Date(ms).getTime())) return null;', '', '(E1|E3)'),
  server('another day of the computer\'s clock is not named', LOG, 'if (clock !== null && clock !== day) line.clockDays.add(clock);', '', 'E3'),
  server('a log that is too long is sent', LOG, "  refuse(lines, MOST_LINES, 'record_too_long');\n", '', 'E4'),
  server('lines of subjects left out count towards the most', LOG, '  refuse(lines, MOST_LINES', '  refuse(all, MOST_LINES', 'E4'),
  server('more than is read is cut off', LOG, "refuse(rows, MOST_READ, 'days_too_full')", 'void rows', 'E4'),
  server('the time zone is noted after the upgrade, not with it', 'tools/dev-server.mjs', /    alongside: \{.*\},\n/, '', 'start that fails'),
  server('a missing time zone is not noticed', 'tools/dev-server.mjs', 'await checkZone(db, config.schoolTz) === null)', 'await checkZone(db, config.schoolTz) === 0)', 'start that fails'),
  server('too many answers in the samples are cut off', PACKET, 'count > MOST_SAMPLE_TRIES || more[i].length > MOST_SAMPLE_TRIES', 'false', 'E4'),
  server('an entry can be of tomorrow', ENTRIES, "if (day > dayOf(c.config.schoolTz, c.now)) throw bad('future');", '', 'E5'),
  server('a title given twice is kept twice', ENTRIES, 'if (title && !titles.has(title.toLowerCase()))', 'if (title)', 'E8'),
  server('titles differ by capitals', ENTRIES, 'titles.has(title.toLowerCase())) titles.set(title.toLowerCase(), title)', 'titles.has(title)) titles.set(title, title)', 'E8'),
  server('titles go to a worksheet nobody worked on that day', ENTRIES, "if (!worked) throw bad('lesson');", '', '(E5|E8)'),
  server('a late create is answered after a change', ENTRIES, "if (row.revision > 1) throw new HttpError(409, 'entry_changed_since');", '', 'E6'),
  server('a create with other words passes for the same', ENTRIES, "if (!says(row, entry)) throw new HttpError(409, 'entry_id_conflict');", '', 'E6'),
  server('a change does not look at the revision', ENTRIES, 'WHERE child_id = @child AND id = ? AND revision = ? AND removed_at IS NULL`, ...valuesOf(entry), c.now, before.id, revision)', 'WHERE child_id = @child AND id = ? AND ? > 0 AND removed_at IS NULL`, ...valuesOf(entry), c.now, before.id, revision)', 'E6'),
  server('a change that was not made passes for made', ENTRIES, 'row.revision !== revision + 1 || !says(row, entry)', 'false', 'E6'),
  server('a removal does not look at the revision', ENTRIES, 'WHERE child_id = @child AND id = ? AND revision = ? AND removed_at IS NULL`, c.now, c.params.entry, revision)', 'WHERE child_id = @child AND id = ? AND ? > 0 AND removed_at IS NULL`, c.now, c.params.entry, revision)', 'E6'),
  server('a removed entry can be brought back', TABLE, 'WHEN OLD.removed_at IS NOT NULL OR NEW.revision', 'WHEN NEW.revision', 'E7'),
  server('an entry can be deleted', TABLE, "CREATE TRIGGER record_entry_keep BEFORE DELETE ON record_entry BEGIN SELECT RAISE(ABORT, 'an entry is emptied, never deleted'); END;", '', 'E7'),
  server('two sets of titles for one worksheet', TABLE, 'CREATE UNIQUE INDEX record_entry_worksheet', 'CREATE INDEX record_entry_worksheet', 'E8'),
  server('any family\'s child is taken', 'api/src/record.js', "if (!CHILD_ID.test(childId) || !(await", 'if (false && !(await', 'E13'),
  server('a child may ask', 'api/src/record.js', '`${PATH}${path}`, PARENT,', "`${PATH}${path}`, [...PARENT, 'student'],", 'E13'),
  server('hints are in the samples', PACKET, 'prompt: q.prompt, data: q.data,', 'prompt: q.prompt, hint: q.hint, data: q.data,', 'E9'),
  server('results are in the log though not chosen', PACKET, "...(results ? [] : ['marked', 'right', 'retries', 'kept', 'summary'])", '...[]', 'E9'),
  server('marks are in the samples though not chosen', PACKET, '  if (!results) return out;\n', '', 'E9'),
  server('notes are in it though not chosen', PACKET, "...(notes ? [] : ['note'])", '...[]', 'E9'),
  server('every subject is in it', LOG, 'all.filter((l) => subjects.has(l.subject))', 'all.filter((l) => l.subject !== null)', '(E9|E11)'),
  server('the subjects left out are not named', PACKET, '.filter((s) => !choice.subjects.has(s))', '.filter(() => false)', 'E9'),
  server('a sample holds answers of other days', PACKET, '...timesOf(c.config.schoolTz, span), MOST', '0, 9e15, MOST', 'E(4|9|10)'),
  server('an earlier try is not told of', PACKET, 'earlierTries: given[0].try_number > 1,', 'earlierTries: false,', 'E9, E10'),
  server('an explanation beside a number passes for marked', PACKET, "type === 'value-and-written' ? 'number' : 'yes'", "'yes'", 'E9, E10'),
  server('a sample that does not fit is left out in silence', PACKET, "if (own.length === 0) throw new HttpError(409, 'sample_not_in_record');", 'if (own.length === 0) continue;', 'E11'),
  server('the day it is made is compared', PACKET, 'mark: await sha256Hex(JSON.stringify(content))', 'mark: await sha256Hex(JSON.stringify([content, c.now]))', 'E1[12]'),

  chrome('each press of Save is a new entry', FORM, "await api('POST', `${path}/entries`, { id, ...says() });", "await api('POST', `${path}/entries`, { id: crypto.randomUUID(), ...says() });", 'E6'),
  chrome('a change on another screen is not told', FORM, '      await done(MOVED[err.code]);\n      return;\n    }\n    await done();\n  };\n  return h(', '      await done();\n      return;\n    }\n    await done();\n  };\n  return h(', 'E6'),
  chrome('a removal does not ask first', FORM, "h('button', { class: 'plain small entry-remove', onclick: ask }, 'Remove')", "h('button', { class: 'plain small entry-remove', onclick: (e) => act(e.currentTarget, error, remove) }, 'Remove')", 'E6'),
  chrome('a change of the choice leaves the preview', CARD, '    holder.replaceChildren();\n    print.disabled = true;\n', '', 'E(8|12|14)'),
  chrome('a late answer is used though the choice moved on', CARD, 'const wanted = () => mine === turn && holder.isConnected;', 'const wanted = () => holder.isConnected;', 'E14'),
  chrome('Print does not look whether the record changed', CARD, 'if (packet.mark === before.mark) {', 'if (packet.mark) {', 'E12'),
  chrome('the reason why nothing was printed is not said', CARD, "    said.textContent = 'The record has changed since", "    said.title = 'The record has changed since", 'E12'),
  chrome('Print comes back on with nothing to print', CARD, '    print.disabled = shown === null;\n', '', 'E14'),
  chrome('what was said about an earlier Print stays at the next', CARD, "    said.textContent = '';   // what", '    // what', 'E12'),
  chrome('samples that do not fit stay chosen', CARD, 'if (!fitting.has(key)) samples.delete(key);', ';', 'E14'),
  chrome('the old days stay until the new ones are there', 'site/js/record.js', '    body.replaceChildren();   // the old days, with their preview, go at once\n', '', 'E(6|14)'),
  chrome('the typed name is sent', CARD, '...content.says(), ...also })', '...content.says(), ...also, name: name.value })', 'E8'),
  chrome('the frame may run script', 'site/js/print-view.js', "sandbox: 'allow-same-origin allow-modals'", "sandbox: 'allow-same-origin allow-modals allow-scripts'", 'E8'),
  chrome('what was right is left out at first', CARD, 'results: true', 'results: false', 'E8'),
  chrome('the lists of the form keep the browser\'s own small letters', 'site/style.css', 'input[type="date"], select, textarea {', 'input[type="date"], textarea {', 'E16'),
  chrome('the page number is gone from the foot', 'site/js/record-print.js', /@bottom-right \{[^}]*\}/, '', 'E16'),
];

const report = (line) => process.stdout.write(`${line}\n`);
const option = (name) => process.argv.indexOf(name);
const only = option('--only') === -1 ? null : new RegExp(process.argv[option('--only') + 1]);
const kinds = option('--no-browser') !== -1 ? [SERVER] : option('--browser') !== -1 ? [CHROME] : [SERVER, CHROME];
const chosen = REMOVALS.filter((r) => kinds.includes(r.by) && (!only || only.test(r.name)));
const dir = mkdtempSync(path.join(tmpdir(), 'gek-record-removals-'));
const run = ({ args }) => { const r = spawnSync(process.execPath, args, { cwd: dir, encoding: 'utf8', timeout: 300000 }); return { code: r.status, text: `${r.stdout}\n${r.stderr}` }; };
const whole = (text) => `---- the whole output of that run ----\n${text}\n---- end ----`;
let failed = 0;

function without(r) {
  const file = path.join(dir, r.file);
  const original = readFileSync(file, 'utf8');
  const found = original.split(r.from).length - 1;
  if (found !== 1) return [false, `the text to remove was found ${found} times, not once`];
  writeFileSync(file, original.replace(r.from, () => r.to));
  const { code, text } = run(r.by);
  writeFileSync(file, original);
  if (code !== 0 && r.expect.test(text)) return [true, `noticed by ${r.expect.source}`];
  return [false, `NOT noticed by ${r.expect.source}\n${whole(text)}`];
}

try {
  for (const entry of ['api', 'tools', 'tests', 'harness', 'site', 'publish', 'package.json']) cpSync(path.join(ROOT, entry), path.join(dir, entry), { recursive: true });
  for (const entry of [['content', 'packs'], ['inputs', 'standards']]) {
    mkdirSync(path.join(dir, entry[0]), { recursive: true });
    cpSync(path.join(ROOT, ...entry), path.join(dir, ...entry), { recursive: true });
  }
  for (const kind of kinds) {
    const { code, text } = run(kind);
    if (code !== 0) failed += 1;
    report(`  ${code === 0 ? 'ok  ' : 'FAIL'} control: the ${kind.label} tests pass on the unchanged copy${code === 0 ? '' : `\n${whole(text)}`}`);
  }
  for (const r of chosen) {
    const [noticed, words] = without(r);
    if (!noticed) failed += 1;
    report(`  ${noticed ? 'ok  ' : 'FAIL'} ${r.name}: ${words}`);
  }
} finally {
  rmSync(dir, { recursive: true, force: true, maxRetries: 5 });
}
report(failed === 0 ? `\nAll ${chosen.length} removals chosen, of ${REMOVALS.length}, were noticed; ${kinds.length} control(s) passed.` : `\n${failed} problem(s).`);
process.exit(failed === 0 ? 0 : 1);
