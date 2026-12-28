#!/usr/bin/env node
/**
 * Self-contained validator for docs/handoffs/ag-gk-g1-pe-guidance/.
 * Checks:
 *  1. grade-k/pe-standards.json (40 rows) & grade-1/pe-standards.json (43 rows) match PE.2.* schema keys.
 *  2. Zero kind === "auto" rows; every row has peMode === "guidance-and-parent-log-only".
 *  3. Unique keys/codes; cpalmsId <-> cpalmsUrl exact parity (null <-> null).
 *  4. SOURCES.json counts, strand breakdowns, liveVerifiedEntries, and pendingInteractiveCpalmsIdLookup match exactly.
 *  5. Every PE.K.* / PE.1.* benchmark code referenced in GUIDANCE_GRADE_K.md, GUIDANCE_GRADE_1.md,
 *     and SAMPLE_ACTIVITY_LOG_ENTRIES.json exists in the corresponding grade JSON (plus full coverage check!).
 *  6. Every sample entry in SAMPLE_ACTIVITY_LOG_ENTRIES.json satisfies ACTIVITY_LOG_SCHEMA.json rules.
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const HERE = path.dirname(new URL(import.meta.url).pathname);
const readJson = (rel) => JSON.parse(fs.readFileSync(path.join(HERE, rel), 'utf8'));

const kRows = readJson('grade-k/pe-standards.json');
const g1Rows = readJson('grade-1/pe-standards.json');
const sources = readJson('SOURCES.json');
const schema = readJson('ACTIVITY_LOG_SCHEMA.json');
const samples = readJson('SAMPLE_ACTIVITY_LOG_ENTRIES.json');

const REQUIRED_KEYS = [
  'key', 'subject', 'subjectName', 'code', 'text', 'kind',
  'strand', 'cluster', 'clarifications', 'examples', 'cpalmsId', 'cpalmsUrl',
  'peMode', 'verification',
];
const VALID_STRANDS = new Set([
  'Movement Competency',
  'Cognitive Abilities',
  'Lifetime Fitness',
  'Responsible Behaviors and Values',
]);

function checkRows(rows, prefix, expectedCount) {
  assert.equal(rows.length, expectedCount, `${prefix} count mismatch`);
  const keys = new Set();
  const codes = new Set();
  for (const r of rows) {
    for (const k of REQUIRED_KEYS) assert.ok(k in r, `${r.code}: missing key ${k}`);
    assert.ok(r.code.startsWith(prefix), `bad prefix: ${r.code}`);
    assert.equal(r.key, `pe/${r.code}`);
    assert.equal(r.subject, 'pe');
    assert.equal(r.subjectName, 'Physical Education');
    assert.equal(r.kind, 'hands-on', `${r.code}: PE rows must never be auto`);
    assert.equal(r.peMode, 'guidance-and-parent-log-only');
    assert.ok(VALID_STRANDS.has(r.strand), `bad strand: ${r.strand}`);
    assert.ok(typeof r.text === 'string' && r.text.length > 10, `short text: ${r.code}`);
    assert.ok(Array.isArray(r.clarifications) && Array.isArray(r.examples));
    if (r.cpalmsId === null) {
      assert.equal(r.cpalmsUrl, null);
      assert.equal(r.verification, 'search-verified-cpalms-fldoe');
    } else {
      assert.ok(Number.isInteger(r.cpalmsId) && r.cpalmsId > 0);
      assert.equal(r.cpalmsUrl, `https://www.cpalms.org/PreviewStandard/Preview/${r.cpalmsId}`);
      assert.equal(r.verification, 'live-printstandard');
    }
    assert.ok(!keys.has(r.key), `dup key ${r.key}`);
    assert.ok(!codes.has(r.code), `dup code ${r.code}`);
    keys.add(r.key);
    codes.add(r.code);
  }
  return codes;
}

const kCodes = checkRows(kRows, 'PE.K.', 40);
const g1Codes = checkRows(g1Rows, 'PE.1.', 43);
const allCodes = new Set([...kCodes, ...g1Codes]);

// Verify SOURCES.json parity
assert.equal(sources.schemaCompatibility.inputsStandardsTouched, false);
assert.equal(sources.courses.length, 2);
const liveAll = [...kRows, ...g1Rows].filter((r) => r.cpalmsId !== null);
const pendingAll = [...kRows, ...g1Rows].filter((r) => r.cpalmsId === null).map((r) => r.code);
assert.equal(sources.liveVerifiedEntries.length, liveAll.length);
assert.deepEqual(sources.pendingInteractiveCpalmsIdLookup, pendingAll);
assert.deepEqual(sources.liveVerifiedEntries.map((x) => x.code), liveAll.map((x) => x.code));
for (const [idx, rows] of [[0, kRows], [1, g1Rows]]) {
  const c = sources.courses[idx];
  assert.equal(c.benchmarkCount, rows.length);
  assert.equal(c.livePrintStandardCount, rows.filter((r) => r.cpalmsId !== null).length);
  assert.equal(c.searchVerifiedIdPendingCount, rows.filter((r) => r.cpalmsId === null).length);
  for (const [strand, cnt] of Object.entries(c.strands)) {
    assert.equal(cnt, rows.filter((r) => r.strand === strand).length, `${c.label} strand ${strand}`);
  }
}

// Verify PE.2.* shared keys match inputs/standards/standards.json verbatim
const rootStandards = JSON.parse(fs.readFileSync(path.join(HERE, '../../../inputs/standards/standards.json'), 'utf8'));
const pe2Sample = rootStandards.find((r) => r.code && r.code.startsWith('PE.2.'));
assert.ok(pe2Sample, 'PE.2.* sample missing in inputs/standards/standards.json');
for (const k of sources.schemaCompatibility.sharedKeys) {
  assert.ok(k in pe2Sample, `shared key ${k} missing in PE.2.*`);
  assert.ok(k in kRows[0], `shared key ${k} missing in PE.K.*`);
  assert.ok(k in g1Rows[0], `shared key ${k} missing in PE.1.*`);
}

// Verify every PE.K.* / PE.1.* code mentioned in guidance markdowns exists (ignore wildcard/range suffixes)
function checkGuidanceRefs(file, validCodes, label) {
  const text = fs.readFileSync(path.join(HERE, file), 'utf8');
  const fullMatches = [...text.matchAll(/\bPE\.(?:K|1)\.[MCLR]\.[1-6]\.\d{1,2}\b/g)].map((m) => m[0]);
  for (const code of fullMatches) {
    assert.ok(validCodes.has(code), `${file}: unknown code ${code}`);
  }
  // Ensure every single benchmark from K or G1 is covered (either exact or within an explicit range like PE.K.L.4.1..6 / L.4.2–L.4.4)
  const covered = new Set(fullMatches);
  for (const m of text.matchAll(/\b([MCLR])\.([1-6])\.(\d{1,2})[–-](?:[MCLR]\.[1-6]\.)?(\d{1,2})\b/g)) {
    const [, st, num, lo, hi] = m;
    for (let i = Number(lo); i <= Number(hi); i++) covered.add(`PE.${label}.${st}.${num}.${i}`);
  }
  for (const m of text.matchAll(/\b([MCLR])\.([1-6])\.(\d{1,2})\b/g)) {
    const [, st, num, idx] = m;
    covered.add(`PE.${label}.${st}.${num}.${idx}`);
  }
  const missing = [...validCodes].filter((c) => !covered.has(c));
  assert.deepEqual(missing, [], `${file}: uncovered benchmark codes: ${missing.join(', ')}`);
}
checkGuidanceRefs('GUIDANCE_GRADE_K.md', kCodes, 'K');
checkGuidanceRefs('GUIDANCE_GRADE_1.md', g1Codes, '1');

// Validate SAMPLE_ACTIVITY_LOG_ENTRIES.json against ACTIVITY_LOG_SCHEMA.json
assert.ok(Array.isArray(samples) && samples.length >= 4);
const props = schema.properties;
for (const entry of samples) {
  for (const req of schema.required) {
    assert.ok(req in entry, `${entry.entryId}: missing required field ${req}`);
  }
  for (const k of Object.keys(entry)) {
    assert.ok(k in props, `${entry.entryId}: unexpected key ${k}`);
  }
  assert.equal(entry.schemaVersion, props.schemaVersion.const);
  assert.ok(new RegExp(props.entryId.pattern).test(entry.entryId));
  assert.ok(props.learnerGrade.enum.includes(entry.learnerGrade));
  assert.ok(new RegExp(props.activityDate.pattern).test(entry.activityDate));
  assert.ok(props.category.enum.includes(entry.category));
  assert.ok(typeof entry.activityTitle === 'string' && entry.activityTitle.length >= 1 && entry.activityTitle.length <= 120);
  assert.ok(Number.isInteger(entry.durationMinutes) && entry.durationMinutes >= 1 && entry.durationMinutes <= 360);
  assert.ok(props.intensity.enum.includes(entry.intensity));
  assert.ok(props.setting.enum.includes(entry.setting));
  assert.ok(props.equipment.enum.includes(entry.equipment));
  assert.equal(entry.adultSupervised, true);
  assert.equal(entry.parentConfirmed, true);
  assert.ok(new RegExp(props.recordedAt.pattern).test(entry.recordedAt));
  assert.ok(props.recordState.enum.includes(entry.recordState));
  assert.equal(entry.illustrativeExample, true, 'sample entries must be flagged illustrativeExample: true');
  assert.ok(Array.isArray(entry.benchmarkCodes) && entry.benchmarkCodes.length >= 1 && entry.benchmarkCodes.length <= 6);
  assert.equal(new Set(entry.benchmarkCodes).size, entry.benchmarkCodes.length);
  for (const bc of entry.benchmarkCodes) {
    assert.ok(allCodes.has(bc), `${entry.entryId}: unknown benchmarkCode ${bc}`);
    assert.ok(entry.learnerGrade === 0 ? bc.startsWith('PE.K.') : bc.startsWith('PE.1.'), `${entry.entryId}: grade mismatch on ${bc}`);
  }
  if ('waterSafetyCheck' in entry) {
    assert.ok(props.waterSafetyCheck.properties.mode.enum.includes(entry.waterSafetyCheck.mode));
    assert.equal(typeof entry.waterSafetyCheck.lifeguardPresent, 'boolean');
  }
}

console.log(JSON.stringify({
  ok: true,
  kindergarten: { count: kRows.length, livePrintStandard: kRows.filter((r) => r.cpalmsId !== null).length, pendingId: pendingAll.length },
  grade1: { count: g1Rows.length, livePrintStandard: g1Rows.filter((r) => r.cpalmsId !== null).length, pendingId: 0 },
  totalRows: kRows.length + g1Rows.length,
  autoRows: 0,
  sampleLogEntriesValidated: samples.length,
  allKAndG1CodesCoveredInGuidance: true,
}, null, 2));
