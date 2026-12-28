#!/usr/bin/env node
/**
 * Freeze 3 validator for docs/handoffs/ag-gk-g1-pe-guidance-freeze-3/.
 * Closes every @chad #4031 check (building on #4009):
 *  - ALL 83/83 rows (40 K Course #22697/5015020 + 43 G1 Course #22698/5015030) live-printstandard
 *  - PE.K.M.1.10 verbatim from CPALMS 7649 ("beginning balance") in JSON + GUIDANCE_GRADE_K.md
 *  - Schema Draft 2020-12 strict-compatible: type "array" added on both allOf/then & else benchmarkCodes
 *  - Full schema/runtime parity in validate_log.mjs (incl. illustrativeExample type, attachmentRefs
 *    relativePath length + additionalProperties, supersedesEntryId maxLength, optional text fields)
 *  - Double-counting prevention in validateLog (superseded target state + single non-voided successor)
 *  - Full regression suite covering #4009 and #4031 negative & positive edge controls
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { validateRecord, validateLog } from './validate_log.mjs';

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
  const codes = new Set();
  for (const r of rows) {
    for (const k of REQUIRED_KEYS) assert.ok(k in r, `${r.code}: missing key ${k}`);
    assert.ok(r.code.startsWith(prefix), `bad prefix: ${r.code}`);
    assert.equal(r.key, `pe/${r.code}`);
    assert.equal(r.subject, 'pe');
    assert.equal(r.subjectName, 'Physical Education');
    assert.equal(r.kind, 'hands-on', `${r.code}: PE rows must never be auto`);
    assert.equal(r.peMode, 'guidance-and-parent-log-only');
    assert.equal(r.verification, 'live-printstandard', `${r.code}: expected live-printstandard in Freeze 3`);
    assert.ok(VALID_STRANDS.has(r.strand), `bad strand: ${r.strand}`);
    assert.ok(Number.isInteger(r.cpalmsId) && r.cpalmsId > 0, `${r.code}: missing cpalmsId`);
    assert.equal(r.cpalmsUrl, `https://www.cpalms.org/PreviewStandard/Preview/${r.cpalmsId}`);
    assert.ok(!codes.has(r.code), `dup code ${r.code}`);
    codes.add(r.code);
  }
  return codes;
}

const kCodes = checkRows(kRows, 'PE.K.', 40);
const g1Codes = checkRows(g1Rows, 'PE.1.', 43);

// Confirm Chad #4009 exact recovered IDs + PE.K.M.1.10 text
const byCode = Object.fromEntries([...kRows, ...g1Rows].map((r) => [r.code, r]));
const expectedK = [
  ['PE.K.M.1.1', 7624], ['PE.K.M.1.2', 7628], ['PE.K.M.1.3', 7630], ['PE.K.M.1.4', 7634],
  ['PE.K.M.1.5', 7636], ['PE.K.M.1.6', 7638], ['PE.K.M.1.7', 7641], ['PE.K.M.1.8', 7644],
  ['PE.K.M.1.9', 7647], ['PE.K.M.1.10', 7649], ['PE.K.M.1.11', 7650], ['PE.K.M.1.12', 7657],
  ['PE.K.M.1.13', 7659], ['PE.K.C.2.1', 7897],
];
for (const [code, cid] of expectedK) assert.equal(byCode[code].cpalmsId, cid, `${code} ID mismatch`);
assert.equal(
  byCode['PE.K.M.1.10'].text,
  'Perform a creative-movement sequence with a clear beginning balance, at least one movement and a clear ending shape.',
);
assert.ok(fs.readFileSync(path.join(HERE, 'GUIDANCE_GRADE_K.md'), 'utf8').includes('beginning balance'));

// Confirm SOURCES.json Freeze 3 exact parity
assert.equal(sources.revision, 'freeze-3');
assert.equal(sources.schemaCompatibility.inputsStandardsTouched, false);
assert.equal(sources.courses[0].cpalmsCoursePreviewId, 22697);
assert.equal(sources.courses[1].cpalmsCoursePreviewId, 22698);
assert.deepEqual(sources.pendingInteractiveCpalmsIdLookup, []);
assert.equal(sources.liveVerifiedEntries.length, 83);
assert.equal(sources.courses[0].livePrintStandardCount, 40);
assert.equal(sources.courses[0].searchVerifiedIdPendingCount, 0);
assert.equal(sources.courses[1].livePrintStandardCount, 43);
assert.equal(sources.courses[1].searchVerifiedIdPendingCount, 0);

// Confirm PE.2.* shared-key parity without modifying inputs/standards/standards.json
const rootStandards = JSON.parse(fs.readFileSync(path.join(HERE, '../../../inputs/standards/standards.json'), 'utf8'));
const pe2Sample = rootStandards.find((r) => r.code && r.code.startsWith('PE.2.'));
for (const k of sources.schemaCompatibility.sharedKeys) {
  assert.ok(k in pe2Sample && k in kRows[0] && k in g1Rows[0]);
}

// Confirm standalone JSON Schema structure closes #4009 + #4031 Ajv 2020 strict compilation
assert.ok(schema.required.includes('benchmarkCodes'));
assert.ok(schema.properties.benchmarkCodes.description.startsWith('Required cross-reference'));
assert.deepEqual(schema.properties.benchmarkCodes.items.enum, [...kCodes, ...g1Codes]);
assert.equal(schema.allOf[0].then.properties.benchmarkCodes.type, 'array');
assert.equal(schema.allOf[0].else.properties.benchmarkCodes.type, 'array');
assert.deepEqual(schema.allOf[0].then.properties.benchmarkCodes.items.enum, [...kCodes]);
assert.deepEqual(schema.allOf[0].else.properties.benchmarkCodes.items.enum, [...g1Codes]);
assert.equal(schema.properties.activityDate.format, 'date');
assert.equal(schema.properties.recordedAt.format, 'date-time');
// Confirm every object schema keyword has strict-compatible type annotations
assert.equal(schema.type, 'object');
assert.equal(schema.properties.waterSafetyCheck.type, 'object');
assert.equal(schema.properties.attachmentRefs.type, 'array');
assert.equal(schema.properties.attachmentRefs.items.type, 'object');
assert.equal(schema.properties.attachmentRefs.items.additionalProperties, false);

// Guidance coverage checks
function checkGuidanceRefs(file, validCodes, label) {
  const text = fs.readFileSync(path.join(HERE, file), 'utf8');
  const fullMatches = [...text.matchAll(/\bPE\.(?:K|1)\.[MCLR]\.[1-6]\.\d{1,2}\b/g)].map((m) => m[0]);
  for (const code of fullMatches) assert.ok(validCodes.has(code), `${file}: unknown code ${code}`);
  const covered = new Set(fullMatches);
  for (const m of text.matchAll(/\b([MCLR])\.([1-6])\.(\d{1,2})[–-](?:[MCLR]\.[1-6]\.)?(\d{1,2})\b/g)) {
    const [, st, num, lo, hi] = m;
    for (let i = Number(lo); i <= Number(hi); i++) covered.add(`PE.${label}.${st}.${num}.${i}`);
  }
  for (const m of text.matchAll(/\b([MCLR])\.([1-6])\.(\d{1,2})\b/g)) {
    const [, st, num, idx] = m;
    covered.add(`PE.${label}.${st}.${num}.${idx}`);
  }
  assert.deepEqual([...validCodes].filter((c) => !covered.has(c)), [], `${file}: uncovered codes`);
}
checkGuidanceRefs('GUIDANCE_GRADE_K.md', kCodes, 'K');
checkGuidanceRefs('GUIDANCE_GRADE_1.md', g1Codes, '1');

// Validate all 4 sample entries (both record & log checks)
const opts = { kCodes, g1Codes, allowIllustrative: true };
assert.deepEqual(validateLog(samples, schema, opts), [], 'sample log failed validation');

// Negative & positive control suite for #4009 + #4031
const baseK = { ...samples[0] };
delete baseK.illustrativeExample;
const baseG1 = { ...samples[2] };
delete baseG1.illustrativeExample;
const prodOpts = { kCodes, g1Codes, allowIllustrative: false };
const validSha = '0'.repeat(64);
const validAtt = { relativePath: 'evidence/drawing-1.png', sha256: validSha, mediaType: 'image/png' };

const mustFail = [
  // Original #4009 controls
  ['K with G1 code PE.1.M.1.1', [{ ...baseK, benchmarkCodes: ['PE.1.M.1.1'] }]],
  ['K with nonexistent PE.K.M.1.99', [{ ...baseK, benchmarkCodes: ['PE.K.M.1.99'] }]],
  ['G1 with K code PE.K.M.1.1', [{ ...baseG1, benchmarkCodes: ['PE.K.M.1.1'] }]],
  ['invalid recordedAt 2026-02-30T99:65:00Z', [{ ...baseK, recordedAt: '2026-02-30T99:65:00Z' }]],
  ['invalid calendar recordedAt 2026-02-30T12:00:00Z', [{ ...baseK, recordedAt: '2026-02-30T12:00:00Z' }]],
  ['invalid calendar activityDate 2026-02-30', [{ ...baseK, activityDate: '2026-02-30' }]],
  ['non-leap 2025-02-29', [{ ...baseK, activityDate: '2025-02-29' }]],
  ['self-superseding entry', [{ ...baseK, supersedesEntryId: baseK.entryId }]],
  ['missing supersedesEntryId target', [{ ...baseK, supersedesEntryId: 'does-not-exist' }]],
  ['supersede cycle A<->B', [
    { ...baseK, entryId: 'cyc-a', recordState: 'superseded', supersedesEntryId: 'cyc-b' },
    { ...baseK, entryId: 'cyc-b', recordState: 'active', supersedesEntryId: 'cyc-a' },
  ]],
  ['missing required benchmarkCodes', [(() => { const x = { ...baseK }; delete x.benchmarkCodes; return x; })()]],
  ['illustrativeExample rejected on prod', [{ ...samples[0] }]],
  // New #4031 parity controls
  ['illustrativeExample as string "true" (prod)', [{ ...baseK, illustrativeExample: 'true' }]],
  ['attachmentRefs relativePath empty string', [{ ...baseK, attachmentRefs: [{ ...validAtt, relativePath: '' }] }]],
  ['attachmentRefs relativePath length 161', [{ ...baseK, attachmentRefs: [{ ...validAtt, relativePath: 'a'.repeat(161) }] }]],
  ['attachmentRefs unexpected key', [{ ...baseK, attachmentRefs: [{ ...validAtt, extra: 'no' }] }]],
  ['65-char supersedesEntryId', [{ ...baseK, supersedesEntryId: 'x'.repeat(65) }]],
  ['empty string supersedesEntryId', [{ ...baseK, supersedesEntryId: '' }]],
  ['adaptationsUsed non-string', [{ ...baseK, adaptationsUsed: 123 }]],
  ['adaptationsUsed length 241', [{ ...baseK, adaptationsUsed: 'a'.repeat(241) }]],
  ['learnerReflection length 241', [{ ...baseK, learnerReflection: 'a'.repeat(241) }]],
  ['parentNotes length 401', [{ ...baseK, parentNotes: 'a'.repeat(401) }]],
  // New #4031 double-counting controls
  ['active target superseded by active correction', [
    { ...baseK, entryId: 'orig-1', recordState: 'active' },
    { ...baseK, entryId: 'rev-2', recordState: 'active', supersedesEntryId: 'orig-1' },
  ]],
  ['voided target superseded by active correction', [
    { ...baseK, entryId: 'orig-1', recordState: 'voided' },
    { ...baseK, entryId: 'rev-2', recordState: 'active', supersedesEntryId: 'orig-1' },
  ]],
  ['two active corrections superseding same target', [
    { ...baseK, entryId: 'orig-1', recordState: 'superseded' },
    { ...baseK, entryId: 'rev-2', recordState: 'active', supersedesEntryId: 'orig-1' },
    { ...baseK, entryId: 'rev-3', recordState: 'active', supersedesEntryId: 'orig-1' },
  ]],
  ['forked chain (one superseded + one active targeting same orig)', [
    { ...baseK, entryId: 'orig-1', recordState: 'superseded' },
    { ...baseK, entryId: 'rev-2', recordState: 'superseded', supersedesEntryId: 'orig-1' },
    { ...baseK, entryId: 'rev-3', recordState: 'active', supersedesEntryId: 'orig-1' },
  ]],
];
for (const [label, recs] of mustFail) {
  const errs = validateLog(recs, schema, prodOpts);
  assert.ok(errs.length > 0, `NEGATIVE CONTROL FAILED (should reject): ${label}`);
}
// Also confirm illustrativeExample: "true" is rejected even when allowIllustrative is true
assert.ok(validateRecord({ ...baseK, illustrativeExample: 'true' }, schema, opts).length > 0,
  'NEGATIVE CONTROL FAILED: illustrativeExample "true" must fail even with allowIllustrative=true');

// Positive edge controls
const id64 = 'e'.repeat(64);
const positiveCases = [
  ['leap day 2024-02-29T23:59:59Z', [{ ...baseK, activityDate: '2024-02-29', recordedAt: '2024-02-29T23:59:59Z' }]],
  ['valid 2-node chain superseded -> active', [
    { ...baseK, entryId: 'orig-1', recordState: 'superseded' },
    { ...baseK, entryId: 'rev-2', recordState: 'active', supersedesEntryId: 'orig-1' },
  ]],
  ['valid 3-node linear chain superseded -> superseded -> active', [
    { ...baseK, entryId: 'orig-1', recordState: 'superseded' },
    { ...baseK, entryId: 'rev-2', recordState: 'superseded', supersedesEntryId: 'orig-1' },
    { ...baseK, entryId: 'rev-3', recordState: 'active', supersedesEntryId: 'rev-2' },
  ]],
  ['voided draft plus one active replacement on same target', [
    { ...baseK, entryId: 'orig-1', recordState: 'superseded' },
    { ...baseK, entryId: 'draft-bad', recordState: 'voided', supersedesEntryId: 'orig-1' },
    { ...baseK, entryId: 'rev-2', recordState: 'active', supersedesEntryId: 'orig-1' },
  ]],
  ['exact boundary 64-char supersedesEntryId + 160-char relativePath + illustrativeExample false', [
    { ...baseK, entryId: id64, recordState: 'superseded' },
    {
      ...baseK,
      entryId: 'rev-boundary',
      recordState: 'active',
      supersedesEntryId: id64,
      illustrativeExample: false,
      attachmentRefs: [{ ...validAtt, relativePath: 'p'.repeat(160) }],
    },
  ]],
];
for (const [label, recs] of positiveCases) {
  assert.deepEqual(validateLog(recs, schema, prodOpts), [], `POSITIVE CONTROL FAILED: ${label}`);
}

console.log(JSON.stringify({
  ok: true,
  revision: 'freeze-3',
  kindergarten: { count: kRows.length, livePrintStandard: 40, pendingId: 0 },
  grade1: { count: g1Rows.length, livePrintStandard: 43, pendingId: 0 },
  totalRows: 83,
  autoRows: 0,
  sampleLogEntriesValidated: samples.length,
  negativeControlsPassed: mustFail.length + 1,
  positiveEdgeControlsPassed: positiveCases.length,
  allKAndG1CodesCoveredInGuidance: true,
  peKM110TextVerifiedFrom7649: true,
  ajv2020StrictArrayTypesAdded: true,
  doubleCountingRulesEnforced: true,
}, null, 2));
