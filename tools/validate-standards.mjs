#!/usr/bin/env node
// Validates the retained standards inputs (inputs/standards/). With --live it also writes
// docs/STANDARDS_VALIDATION.md; without it, it only checks and prints.
//
//   node tools/validate-standards.mjs            offline checks only
//   node tools/validate-standards.mjs --live     also compare every row with its CPALMS page
//
// Exit code 1 means a check failed. Warnings and open uncertainties do not fail the run; they are
// listed in the report so they are decided by a person rather than assumed.
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const IN = path.join(ROOT, 'inputs', 'standards');
const CACHE = path.join(ROOT, '.local-data-v2', 'standards-cache');
const LIVE = process.argv.includes('--live');

const EXPECTED_SUBJECT_COUNTS = {
  math: 34, ela: 32, science: 30, 'social-studies': 29, 'computer-science': 38, pe: 44, spanish: 42,
};
const KINDS = ['auto', 'review', 'hands-on', 'habit'];

const readJson = async (name) => JSON.parse(await readFile(path.join(IN, name), 'utf8'));
const failures = [];
const warnings = [];
const facts = [];
const check = (ok, label, detail = '') => {
  if (ok) facts.push(`PASS — ${label}`);
  else failures.push(`FAIL — ${label}${detail ? `: ${detail}` : ''}`);
  return ok;
};
const sample = (list, n = 8) => (list.length > n ? `${list.slice(0, n).join(', ')} … (+${list.length - n})` : list.join(', '));
const countBy = (list, fn) => list.reduce((m, x) => ((m[fn(x)] = (m[fn(x)] ?? 0) + 1), m), {});
const norm = (s) => String(s ?? '')
  .replace(/<[^>]*>/g, ' ')
  .replace(/&amp;/g, '&').replace(/&nbsp;/g, ' ').replace(/&cent;/g, '\u00a2').replace(/&quot;/g, '"').replace(/&#39;|&rsquo;|&lsquo;/g, "'")
  .replace(/&ldquo;|&rdquo;/g, '"').replace(/&ndash;|&mdash;/g, '-').replace(/&[a-z]+;/g, ' ').replace(/&#\d+;/g, ' ')
  .replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/[–—]/g, '-')
  .replace(/\s+/g, ' ').trim().toLowerCase();

const standards = await readJson('standards.json');
const kinds = await readJson('kinds.json');
const prereqs = await readJson('prereqs.json');
const tracker = await readJson('_tracker_raw.json');

// ---- keys, subjects, counts -------------------------------------------------------------------
check(Array.isArray(standards) && standards.length === 249, 'standards.json has 249 rows', `found ${standards.length}`);
const byKey = new Map();
const dupKeys = [];
for (const s of standards) { if (byKey.has(s.key)) dupKeys.push(s.key); byKey.set(s.key, s); }
check(dupKeys.length === 0, 'every subject/code key is unique', sample(dupKeys));
const badKey = standards.filter((s) => s.key !== `${s.subject}/${s.code}`).map((s) => s.key);
check(badKey.length === 0, 'every key equals "<subject>/<code>"', sample(badKey));
const subjectCounts = countBy(standards, (s) => s.subject);
check(JSON.stringify(Object.keys(subjectCounts).sort()) === JSON.stringify(Object.keys(EXPECTED_SUBJECT_COUNTS).sort()),
  'subjects are exactly the seven planned subjects', Object.keys(subjectCounts).join(', '));
for (const [subject, n] of Object.entries(EXPECTED_SUBJECT_COUNTS)) {
  check(subjectCounts[subject] === n, `${subject} has ${n} benchmarks`, `found ${subjectCounts[subject] ?? 0}`);
}
const emptyText = standards.filter((s) => !s.text || !String(s.text).trim()).map((s) => s.key);
check(emptyText.length === 0, 'every benchmark has wording', sample(emptyText));

// Codes that repeat across subjects are why the key includes the subject.
const codeSubjects = new Map();
for (const s of standards) codeSubjects.set(s.code, [...(codeSubjects.get(s.code) ?? []), s.subject]);
const sharedCodes = [...codeSubjects].filter(([, subs]) => subs.length > 1).map(([c, subs]) => `${c} (${subs.join('+')})`);
facts.push(`INFO — codes used by more than one subject: ${sharedCodes.length ? sample(sharedCodes) : 'none'}`);
const scPrefix = standards.filter((s) => s.code.startsWith('SC.'));
facts.push(`INFO — codes beginning "SC.": ${JSON.stringify(countBy(scPrefix, (s) => s.subject))} (science and computer science share the prefix, so code alone does not identify the subject)`);

// Grade segment of each code.
const gradeSeg = (code) => code.split('.')[1];
const gradeBySubject = {};
for (const s of standards) {
  gradeBySubject[s.subject] ??= {};
  gradeBySubject[s.subject][gradeSeg(s.code)] = (gradeBySubject[s.subject][gradeSeg(s.code)] ?? 0) + 1;
}
const nonGrade2 = standards.filter((s) => gradeSeg(s.code) !== '2');
facts.push(`INFO — grade segment of codes by subject: ${JSON.stringify(gradeBySubject)}`);

// ---- classification ---------------------------------------------------------------------------
const badKind = standards.filter((s) => !KINDS.includes(s.kind)).map((s) => `${s.key}=${s.kind}`);
check(badKind.length === 0, 'every benchmark has a kind of auto, review, hands-on, or habit', sample(badKind));
const kindCounts = countBy(standards, (s) => s.kind);
const habits = standards.filter((s) => s.kind === 'habit');
check(habits.length === 20 && standards.length - habits.length === 229, '229 non-habit standards and 20 habits',
  `found ${standards.length - habits.length} and ${habits.length}`);
const kindsKeys = Object.keys(kinds);
const kindMismatch = standards.filter((s) => s.kind !== 'habit' && kinds[s.key] !== s.kind).map((s) => s.key);
const kindsUnknown = kindsKeys.filter((k) => !byKey.has(k));
const habitInKinds = habits.filter((s) => s.key in kinds).map((s) => s.key);
check(kindsKeys.length === 229 && kindMismatch.length === 0 && kindsUnknown.length === 0 && habitInKinds.length === 0,
  'kinds.json agrees with standards.json for all 229 non-habit standards',
  `mismatch ${sample(kindMismatch)} unknown ${sample(kindsUnknown)} habits-listed ${sample(habitInKinds)}`);
const habitBySubject = countBy(habits, (s) => s.subject);
const habitNotK12 = habits.filter((s) => gradeSeg(s.code) !== 'K12').map((s) => s.key);
const k12NotHabit = standards.filter((s) => gradeSeg(s.code) === 'K12' && s.kind !== 'habit' && s.subject !== 'spanish').map((s) => s.key);

// ---- provenance fields ------------------------------------------------------------------------
const badId = standards.filter((s) => !Number.isInteger(s.cpalmsId) || s.cpalmsId <= 0).map((s) => s.key);
check(badId.length === 0, 'every benchmark records a CPALMS id', sample(badId));
const idCounts = countBy(standards, (s) => s.cpalmsId);
const dupIds = Object.entries(idCounts).filter(([, n]) => n > 1).map(([id]) => id);
check(dupIds.length === 0, 'CPALMS ids are unique', sample(dupIds));
const badUrl = standards.filter((s) => s.cpalmsUrl !== `https://www.cpalms.org/PreviewStandard/Preview/${s.cpalmsId}`).map((s) => s.key);
check(badUrl.length === 0, 'every source link matches its CPALMS id', sample(badUrl));

// ---- tracker snapshot -------------------------------------------------------------------------
const trackerSubject = { ELA: 'ela', Math: 'math', Science: 'science', 'Social Studies': 'social-studies', 'Computer Science': 'computer-science', PE: 'pe', 'Physical Education': 'pe', Spanish: 'spanish' };
const trackerKeys = tracker.map((t) => `${trackerSubject[t.subject] ?? `?${t.subject}`}/${t.code}`);
const trackerMissing = trackerKeys.filter((k) => !byKey.has(k));
const notInTracker = [...byKey.keys()].filter((k) => !trackerKeys.includes(k));
check(tracker.length === 249 && trackerMissing.length === 0 && notInTracker.length === 0,
  'tracker snapshot and standards list contain the same 249 rows', `tracker-only ${sample(trackerMissing)} standards-only ${sample(notInTracker)}`);
const ALL_GRADES = /^\(All grades\)\s*/i;
const trackerPrefixed = tracker.filter((t) => ALL_GRADES.test(t.text)).length;
const trackerTextDiff = tracker.filter((t, i) => byKey.get(trackerKeys[i]) && norm(byKey.get(trackerKeys[i]).text) !== norm(t.text.replace(ALL_GRADES, ''))).map((t) => t.code);
facts.push(`INFO — ${trackerPrefixed} tracker rows begin with the note "(All grades)"; apart from that note their wording matches`);
const trackerIdDiff = tracker.filter((t, i) => byKey.get(trackerKeys[i]) && byKey.get(trackerKeys[i]).cpalmsId !== t.cpalmsId).map((t) => t.code);
check(trackerIdDiff.length === 0, 'tracker CPALMS ids match the standards list', sample(trackerIdDiff));
if (trackerTextDiff.length) warnings.push(`Wording differs between tracker snapshot and standards list for ${trackerTextDiff.length} rows: ${sample(trackerTextDiff)}`);
const trackerFields = [...new Set(tracker.flatMap((t) => Object.keys(t)))];
facts.push(`INFO — tracker snapshot fields: ${trackerFields.join(', ')} (no progress or status field is present)`);

// ---- prerequisites and teaching order ---------------------------------------------------------
const order = prereqs._order ?? {};
const prereqEntries = Object.entries(prereqs).filter(([k]) => k !== '_order');
const prereqUnknown = prereqEntries.flatMap(([k, v]) => [k, ...v]).filter((k) => !byKey.has(k));
check(prereqUnknown.length === 0, 'every prerequisite key refers to a known benchmark', sample([...new Set(prereqUnknown)]));
const prereqSubjects = [...new Set(prereqEntries.flatMap(([k, v]) => [k, ...v]).map((k) => k.split('/')[0]))];
const prereqHabit = prereqEntries.flatMap(([k, v]) => [k, ...v]).filter((k) => byKey.get(k)?.kind === 'habit');
check(prereqHabit.length === 0, 'no habit is used as a prerequisite or has one', sample(prereqHabit));
// cycles
const graph = new Map(prereqEntries);
const state = new Map();
let cycle = null;
const visit = (k, trail) => {
  if (cycle) return;
  if (state.get(k) === 2) return;
  if (state.get(k) === 1) { cycle = [...trail, k].join(' → '); return; }
  state.set(k, 1);
  for (const p of graph.get(k) ?? []) visit(p, [...trail, k]);
  state.set(k, 2);
};
for (const k of graph.keys()) visit(k, []);
check(!cycle, 'prerequisites contain no cycle', cycle ?? '');
const orderSubjects = Object.keys(order);
const mathNonHabit = standards.filter((s) => s.subject === 'math' && s.kind !== 'habit').map((s) => s.key);
const mathOrder = order.math ?? [];
const orderDup = mathOrder.filter((k, i) => mathOrder.indexOf(k) !== i);
const orderMissing = mathNonHabit.filter((k) => !mathOrder.includes(k));
const orderExtra = mathOrder.filter((k) => !mathNonHabit.includes(k));
check(orderDup.length === 0 && orderMissing.length === 0 && orderExtra.length === 0,
  'math teaching order lists every non-habit math standard exactly once',
  `duplicates ${sample(orderDup)} missing ${sample(orderMissing)} extra ${sample(orderExtra)}`);
const orderViolations = prereqEntries.flatMap(([k, v]) => v.filter((p) => mathOrder.indexOf(p) > mathOrder.indexOf(k)).map((p) => `${p} after ${k}`));
check(orderViolations.length === 0, 'every prerequisite comes before its dependent in the math order', sample(orderViolations));

// ---- live comparison with CPALMS --------------------------------------------------------------
const live = { ran: false, compared: 0, fetchFailed: [], codeMissing: [], textDiff: [], gradeDiff: [], notApproved: [], archived: [], statuses: {}, adopted: {} };
if (LIVE) {
  live.ran = true;
  await mkdir(CACHE, { recursive: true });
  for (const s of standards) {
    const file = path.join(CACHE, `${s.cpalmsId}.html`);
    let html = existsSync(file) ? await readFile(file, 'utf8') : null;
    if (!html || html.length < 2000) {
      try {
        const res = await fetch(`https://www.cpalms.org/PreviewStandard/LoadBenchmarkDetails?id=${s.cpalmsId}`, {
          headers: { 'user-agent': 'gek-standards-check' }, signal: AbortSignal.timeout(30000),
        });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        html = await res.text();
        await writeFile(file, html);
        await new Promise((r) => setTimeout(r, 250));
      } catch (err) {
        live.fetchFailed.push(`${s.key} (${err.message})`);
        continue;
      }
    }
    live.compared += 1;
    const page = norm(html);
    if (!page.includes(s.code.toLowerCase())) live.codeMissing.push(s.key);
    if (!page.includes(norm(s.text))) live.textDiff.push(s.key);
    const grade = /Grade:\s*<span>([^<]*)<\/span>/i.exec(html)?.[1]?.trim();
    const status = /Status:\s*<span>([^<]*)<\/span>/i.exec(html)?.[1]?.trim() ?? 'not stated';
    const adopted = /Date Adopted or Revised:\s*<span>([^<]*)<\/span>/i.exec(html)?.[1]?.trim() ?? 'not stated';
    live.statuses[status] = (live.statuses[status] ?? 0) + 1;
    live.adopted[`${s.subject} ${adopted}`] = (live.adopted[`${s.subject} ${adopted}`] ?? 0) + 1;
    if (grade !== undefined && grade !== '2' && gradeSeg(s.code) === '2') live.gradeDiff.push(`${s.key} (page says ${grade})`);
    if (status !== 'State Board Approved') live.notApproved.push(`${s.key} (${status})`);
    if (/class="[^"]*archivedStandard[^"]*"/i.test(html)) live.archived.push(s.key);
  }
  check(live.fetchFailed.length === 0, 'every CPALMS page could be fetched', sample(live.fetchFailed));
  check(live.codeMissing.length === 0, 'every CPALMS page shows the recorded code', sample(live.codeMissing));
  check(live.textDiff.length === 0, 'recorded wording appears on every CPALMS page', sample(live.textDiff));
  check(live.gradeDiff.length === 0, 'CPALMS lists grade 2 for every grade-2 code', sample(live.gradeDiff));
  check(live.archived.length === 0, 'no recorded benchmark is marked archived on CPALMS', sample(live.archived));
  if (live.notApproved.length) warnings.push(`CPALMS status is not "State Board Approved" for ${live.notApproved.length} rows: ${sample(live.notApproved)}`);
}

// ---- uncertainties a person must decide -------------------------------------------------------
const spanish = standards.filter((s) => s.subject === 'spanish');
const uncertainties = [
  `**Completeness is not proven.** These checks confirm that each of the 249 recorded rows is internally consistent${LIVE ? ' and still matches its CPALMS page' : ''}. They cannot show that no Grade 2 benchmark is missing, because the list was assembled from the family tracker rather than from a full CPALMS course listing.`,
  `**Spanish level is an assumption.** All ${spanish.length} Spanish rows use codes beginning \`${[...new Set(spanish.map((s) => s.code.split('.').slice(0, 3).join('.')))].join(', ')}\` (World Languages, grades K–12, Novice-Mid). World-language standards are organised by proficiency level, not grade, so choosing Novice-Mid for a second grader is the family's decision and should be confirmed by the parent.`,
  `**Habits are a local classification.** The ${habits.length} rows treated as habits (${Object.entries(habitBySubject).map(([k, v]) => `${k} ${v}`).join(', ')}) are K–12 practice standards${habitNotK12.length ? ` plus ${habitNotK12.length} others (${sample(habitNotK12)})` : ''}. Rating them as habits rather than teaching them as mastered lessons is a design choice, not something CPALMS specifies.${k12NotHabit.length ? ` ${k12NotHabit.length} non-Spanish K–12 rows are not treated as habits: ${sample(k12NotHabit)}.` : ''}`,
  `**Auto / review / hands-on is the previous build's judgment.** The split (${KINDS.filter((k) => k !== 'habit').map((k) => `${k} ${kindCounts[k] ?? 0}`).join(', ')}) decides which standards a computer may grade and which need parent sign-off. It was assigned by the superseded implementation and has not been reviewed by the parent. Each standard's kind should be re-confirmed when its lesson is authored.`,
  `**Prerequisites exist for math only and are unreviewed.** ${prereqEntries.length} math standards have prerequisites and only math has a teaching order (subjects with an order: ${orderSubjects.join(', ') || 'none'}; subjects with prerequisites: ${prereqSubjects.join(', ') || 'none'}). The other six subjects have no order or prerequisites yet. The math order is the previous build's proposal, not a curriculum sequence taken from a published source.`,
  `**No progress is recorded.** The tracker snapshot holds only ${trackerFields.join(', ')}. It says nothing about what was taught between August and November 2026, so nothing here may be treated as already covered.`,
  `**The snapshot is a point in time.** CPALMS can revise wording or adoption status. ${LIVE ? 'The comparison below reflects the pages as fetched on the report date.' : 'No live comparison was run for this report.'}`,
];
if (nonGrade2.length) {
  uncertainties.push(`**${nonGrade2.length} codes are not grade-specific.** Their grade segment is ${[...new Set(nonGrade2.map((s) => gradeSeg(s.code)))].join(', ')} (${Object.entries(countBy(nonGrade2, (s) => s.subject)).map(([k, v]) => `${k} ${v}`).join(', ')}). They apply across grades, so "Grade 2 mastery" of them needs a definition before lessons are written.`);
}

// ---- report -----------------------------------------------------------------------------------
const today = new Date().toISOString().slice(0, 10);
const lines = [
  '# Standards inventory validation',
  '',
  `Generated by \`node tools/validate-standards.mjs${LIVE ? ' --live' : ''}\` on ${today}. Do not edit by hand; re-run the tool.`,
  '',
  `**Result: ${failures.length === 0 ? 'all checks passed' : `${failures.length} check(s) failed`}; ${warnings.length} warning(s); ${uncertainties.length} open uncertainties for the parent.**`,
  '',
  'Passing means the retained inventory is internally consistent and matches its recorded sources. It does',
  'not make the inventory approved lesson content, and it does not settle the uncertainties listed below.',
  '',
  '## Counts',
  '',
  '| Subject | Benchmarks | Habits | Auto | Review | Hands-on |',
  '| --- | --- | --- | --- | --- | --- |',
  ...Object.keys(EXPECTED_SUBJECT_COUNTS).map((sub) => {
    const rows = standards.filter((s) => s.subject === sub);
    const c = countBy(rows, (s) => s.kind);
    return `| ${sub} | ${rows.length} | ${c.habit ?? 0} | ${c.auto ?? 0} | ${c.review ?? 0} | ${c['hands-on'] ?? 0} |`;
  }),
  `| **Total** | **${standards.length}** | **${kindCounts.habit ?? 0}** | **${kindCounts.auto ?? 0}** | **${kindCounts.review ?? 0}** | **${kindCounts['hands-on'] ?? 0}** |`,
  '',
  '## Checks',
  '',
  ...failures.map((f) => `- ${f}`),
  ...facts.map((f) => `- ${f}`),
  '',
  '## Comparison with CPALMS',
  '',
  ...(live.ran ? [
    `- Pages compared: ${live.compared} of ${standards.length}. Fetch failures: ${live.fetchFailed.length}.`,
    `- Recorded code not found on its page: ${live.codeMissing.length}${live.codeMissing.length ? ` (${sample(live.codeMissing)})` : ''}.`,
    `- Recorded wording not found on its page: ${live.textDiff.length}${live.textDiff.length ? ` (${sample(live.textDiff, 20)})` : ''}.`,
    `- CPALMS status: ${Object.entries(live.statuses).map(([k, v]) => `${k} ${v}`).join('; ')}.`,
    `- Adoption/revision date by subject: ${Object.entries(live.adopted).sort().map(([k, v]) => `${k} (${v})`).join('; ')}.`,
    `- Marked archived: ${live.archived.length}${live.archived.length ? ` (${sample(live.archived)})` : ''}.`,
    '- Source: `https://www.cpalms.org/PreviewStandard/LoadBenchmarkDetails?id=<cpalmsId>`. Fetched pages are kept in `.local-data-v2/standards-cache/` (private, not committed); delete that folder to force a fresh fetch.',
  ] : ['- Not run. Use `--live` to compare every row with its CPALMS page.']),
  '',
  '## Warnings',
  '',
  ...(warnings.length ? warnings.map((w) => `- ${w}`) : ['- None.']),
  '',
  '## Open uncertainties',
  '',
  'These are not errors in the data. They are assumptions that only the parent can confirm, and they stay',
  'open until that happens.',
  '',
  ...uncertainties.map((u, i) => `${i + 1}. ${u}`),
  '',
];
// The recorded report is the live comparison. An offline run checks and prints, but must not replace
// that record with one that says the comparison was not run.
if (LIVE) await writeFile(path.join(ROOT, 'docs', 'STANDARDS_VALIDATION.md'), lines.join('\n'));
else console.log('(Offline run: docs/STANDARDS_VALIDATION.md was left as it is. Use --live to refresh the recorded report.)');
console.log(lines.slice(4, 5).join('\n'));
for (const f of failures) console.log(f);
for (const w of warnings) console.log(`WARN — ${w}`);
process.exit(failures.length ? 1 : 0);
