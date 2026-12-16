// Two children of one family with the released TEST lesson, and another family, for the checks of the
// learning record (docs/LEARNING_RECORD.md section 6). Tries of chosen days are written directly, in
// the form the server stores them, because the clock of a signed-in child cannot be moved by weeks.
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { memoryDatabase, DirectBrowser } from './direct.mjs';
import { directFamily } from './lesson-family.mjs';
import { signUp } from './client.mjs';
import { SoftAuthenticator } from './soft-authenticator.mjs';
import { LESSON, MARKING, operatorOf, releasedLesson } from './lesson-library.mjs';

export const at = (iso) => Date.parse(iso);
export const WRITTEN = 'TEST-PRIVATE-WORDS';
/** An answer for each question of the TEST worksheet, as the server stores it. */
const ANSWER = {
  'w-gp1': { number: 26 }, 'w-gp2': { fields: { lower: 50, sum: '7 + 8 = 15', upper: 60, words: 'fifty-three' } }, 'w-ip1': { option: 'o2' }, 'w-ip2': { options: ['o1', 'o3'] },
  'w-ip3': { words: 'three hundred forty-five' }, 'w-ip4': { number: 37 }, 'w-ip5': { hundreds: 2, ones: 4, tens: 3 }, 'w-ae1': { number: 40, text: 'TEST WORDS of a child' }, 'w-ext1': { text: 'TEST WORDS of a child' },
};
export const entry = (change = {}) => ({ id: randomUUID(), day: '2026-11-01', kind: 'reading', title: 'TEST: we read', subject: 'ela', minutes: 20, readings: [], note: 'TEST note', ...change });

/** @param {{ versions?: number, now?: number }} options how many versions are given; the parent's clock at the start (real time if none) */
export async function recordWorld({ versions = 1, now = null } = {}) {
  const db = memoryDatabase();
  const desk = await operatorOf(db);
  const clock = { t: now ?? Date.now() };
  const family = await directFamily(db, clock, { children: ['Adabelle', 'Benedikt'], approve: false, bystander: false });
  const [ada, ben] = family.children;
  const identity = {};
  for (let version = 1; version <= versions; version += 1) {
    const folder = await releasedLesson(db, desk, version);
    identity[version] = folder.identity;
    assert.equal((await family.parent.post('/api/parent/child-lessons/give', { lessonId: LESSON, version, sha256: folder.identity, childIds: [ada, ben] })).status, 200);
  }
  const stranger = new DirectBrowser(db, clock);
  await signUp(stranger, new SoftAuthenticator(), { children: ['Stranger'] });
  const { parent, student: a } = family;
  Object.assign(a.env, MARKING);
  const path = (child) => `/api/parent/children/${child}/record`;
  return {
    db, desk, clock, family, parent, a, ada, ben, stranger, identity, path, nobody: new DirectBrowser(db, clock), familyId: family.familyId, signIn: family.signIn,
    log: async (child, from, to) => {
      const res = await parent.get(`${path(child)}${from ? `?from=${from}&to=${to}` : ''}`);
      assert.equal(res.status, 200, JSON.stringify(res.json));
      return res.json;
    },
    write: (child, body) => parent.post(`${path(child)}/entries`, body),
    change: (child, id, body) => parent.request('PUT', `${path(child)}/entries/${id}`, body),
    remove: (child, id, revision) => parent.request('DELETE', `${path(child)}/entries/${id}`, { revision }),
    packet: (child, body) => parent.post(`${path(child)}/packet`, { subjects: ['math', 'ela', 'none'], samples: [], results: false, notes: false, ...body }),
  };
}

/** Store tries of a child: [question, number, result, received at, the computer's own time, answer]. */
export function addTries(w, child, list, version = 1) {
  const add = w.db.sqlite.prepare('INSERT INTO worksheet_try (family_id, child_id, id, lesson_id, version, sha256, question_id, try_number, answer, result, detail, client_at, received_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NULL, ?, ?)');
  for (const [question, number, result, received, client = received, answer = ANSWER[question]] of list) {
    add.run(w.familyId, child, randomUUID(), LESSON, version, w.identity[version], question, number, JSON.stringify(answer), result, client, received);
  }
}
