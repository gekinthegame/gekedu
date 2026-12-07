// The facts that make a few ownership conditions redundant (docs/FAMILY_TRACK.md check X11).
//
// tests/mutation-families.mjs removes each condition that keeps families and children apart and
// expects a test to notice. A few conditions cannot be noticed, because something else already
// guarantees the same thing. Each such claim names one of the facts below. If a fact stops being
// true, this file fails, and the condition it excused must be tested like any other.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { ROOT } from '../../tools/check-publishable.mjs';
import { memoryDatabase } from '../helpers/direct.mjs';

// The learning routes are spread over learning.js and the learning-*.js files beside it.
const SRC = path.join(ROOT, 'api', 'src');
const learning = readdirSync(SRC).filter((name) => /^learning(-[a-z]+)?\.js$/.test(name)).sort()
  .map((name) => readFileSync(path.join(SRC, name), 'utf8')).join('\n');
const source = `${readFileSync(path.join(ROOT, 'api', 'src', 'app.js'), 'utf8')}\n${learning}`;
/** The part of each UPDATE of `table` between SET and WHERE: the columns it changes. */
const changedBy = (table) => [...source.matchAll(new RegExp(`UPDATE\\s+${table}\\s+SET\\s+([\\s\\S]*?)\\bWHERE\\b`, 'gi'))].map((m) => m[1]);
const withDb = (run) => { const db = memoryDatabase(); try { run(db.sqlite); } finally { db.close(); } };
const primaryKey = (sqlite, table) => sqlite.prepare(`PRAGMA table_info("${table}")`).all().filter((c) => c.pk > 0).sort((a, b) => a.pk - b.pk).map((c) => c.name);
const foreignKeys = (sqlite, table) => {
  const byId = new Map();
  for (const row of sqlite.prepare(`PRAGMA foreign_key_list("${table}")`).all()) {
    const key = byId.get(row.id) ?? { to: row.table, from: [], columns: [] };
    key.from[row.seq] = row.from; key.columns[row.seq] = row.to;
    byId.set(row.id, key);
  }
  return [...byId.values()].map((k) => `(${k.from.join(', ')}) -> ${k.to}(${k.columns.join(', ')})`);
};

test('U1: a passkey, a child, a computer, and a sign-in each have one id that is unique across the whole service', () => withDb((sqlite) => {
  assert.deepEqual(primaryKey(sqlite, 'passkey'), ['id']);
  assert.deepEqual(primaryKey(sqlite, 'child'), ['id']);
  assert.deepEqual(primaryKey(sqlite, 'device'), ['id']);
  assert.deepEqual(primaryKey(sqlite, 'session'), ['token_hash']);
}));

test("U2: a sign-in can only name a child and a computer of its own family (the database refuses anything else)", () => withDb((sqlite) => {
  const keys = foreignKeys(sqlite, 'session');
  assert.ok(keys.includes('(family_id, child_id) -> child(family_id, id)'), keys.join('; '));
  assert.ok(keys.includes('(family_id, device_id) -> device(family_id, id)'), keys.join('; '));
  assert.equal(sqlite.prepare('PRAGMA foreign_keys').get().foreign_keys, 1, 'and foreign keys are enforced');
}));

test('U3: no statement moves a child, a computer, or a sign-in to another family, or deletes a child or a computer', () => {
  for (const table of ['child', 'device', 'session']) {
    const changes = changedBy(table);
    // (A sign-in is never updated at all; a child and a computer are, but never these columns.)
    assert.equal(changes.length >= 1, table !== 'session', `updates of ${table}: ${changes.length}`);
    for (const columns of changes) assert.doesNotMatch(columns, /\b(family_id|id|token_hash)\s*=/, `an update of ${table} changes: ${columns}`);
  }
  assert.doesNotMatch(source, /DELETE\s+FROM\s+(child|device|family)\b/i);
});

test('U4: a switch is recorded only as applied, so a write that ends by recording a switch is undone unless the switch really happened', () => withDb((sqlite) => {
  const sql = sqlite.prepare("SELECT sql FROM sqlite_master WHERE name = 'session_switch'").get().sql;
  assert.match(sql, /applied\s+INTEGER NOT NULL CHECK \(applied = 1\)/);
  // Every write that sets work aside ends by recording the switch.
  const uses = learning.split('\n').filter((line) => line.includes('setAsideOpen(') && !line.includes('const setAsideOpen'));
  assert.equal(uses.length, 2, 'work is set aside in two places');
  for (const line of uses) assert.match(line, /setAsideOpen\(.*recordSwitch\([^)]*\)\]/, `a write that sets work aside must end by recording the switch: ${line.trim()}`);
}));

test('U5: a review schedule exists only for a child who has that mastery, and mastery is never taken away', () => {
  const inserts = [...learning.matchAll(/INSERT INTO review_schedule[\s\S]*?ON CONFLICT/g)].map((m) => m[0]);
  assert.equal(inserts.length, 1, 'there is exactly one place a review schedule is created');
  assert.match(inserts[0], /EXISTS \(SELECT 1 FROM mastery WHERE child_id = @child AND standard = \?\)/);
  assert.doesNotMatch(source, /DELETE\s+FROM\s+(mastery|review_schedule)\b/i);
  for (const columns of changedBy('review_schedule')) assert.doesNotMatch(columns, /\b(family_id|child_id|standard)\s*=/);
});

test('U6: the token that marks "this request finished the step" is new and random for every request', () => {
  const made = [...learning.matchAll(/const token = ([^;]+);/g)].map((m) => m[1]);
  assert.deepEqual(made, ['randomToken(12)']);
  assert.match(learning, /completion_token = \?, first_try_correct/);
});

test('U7: a recovery code belongs to one family only', () => withDb((sqlite) => {
  const unique = sqlite.prepare('PRAGMA index_list("parent")').all().filter((i) => i.unique === 1)
    .map((i) => sqlite.prepare(`PRAGMA index_info("${i.name}")`).all().map((c) => c.name).join(','));
  assert.ok(unique.includes('recovery_hash'), unique.join('; '));
  assert.deepEqual(primaryKey(sqlite, 'parent'), ['family_id']);
}));
