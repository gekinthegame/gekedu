// Families kept apart, over real HTTP (docs/FAMILY_TRACK.md checks X1 to X6, X8, X13, X14).
//
// One server holds family A (two children) and family B (one child), each with its own copy of the
// lesson approved. Every route is tried by every kind of caller; then B's parent, B's limited
// recovery session, B's child, A's other child, and the operator each try to reach A's records by
// their real ids. Nothing of A's may be read or changed, and a real id that belongs to someone else
// must look exactly like an id that does not exist.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { DatabaseSync } from 'node:sqlite';
import path from 'node:path';
import { routeTable } from '../../api/src/app.js';
import { FAMILY_TABLES, LEARNING_TABLES } from '../../api/src/scope.js';
import { runServer, sleep } from '../helpers/server.mjs';
import { Browser, signUp, setupOperator, parentLogin, studentLogin, PICTURES, WRONG_PICTURES } from '../helpers/client.mjs';
import { SoftAuthenticator } from '../helpers/soft-authenticator.mjs';
import { httpFamily, approveLesson, stopLesson, PACK, P, right } from '../helpers/lesson-family.mjs';

let server;
let A;            // family A: children Adabelle and Benedikt
let B;            // family B: child Cyprian
let ben;          // A's second child, signed in on A's laptop
let operator;     // a browser signed in as the operator
let operatorKey;
let recoveryA;    // a browser holding A's limited recovery session
let recoveryB;
let fresh;        // replies captured before any family existed
let ids;          // real ids belonging to family A

const anonymous = () => new Browser(server);
/** A browser that carries a family's approved-computer cookie and nothing else. */
const onLaptop = (family) => { const b = new Browser(server); b.cookies.set('gek_d', family.laptop.cookies.get('gek_d')); return b; };
const reply = (res) => [res.status, res.json];

/** Columns that change merely because someone signed in or was seen; left out when a family's rows are compared. */
const CHANGES_BY_USE = new Set(['last_seen_at', 'last_used_at', 'sign_count']);
/** Every row that belongs to one family, straight from the database file, as one string. */
function rowsOf(familyId) {
  const db = new DatabaseSync(path.join(server.dataDir, 'gek.sqlite'), { readOnly: true });
  try {
    const out = {};
    for (const table of [...FAMILY_TABLES, ...LEARNING_TABLES]) {
      const column = table === 'family' ? 'id' : 'family_id';
      // Sessions come and go as people sign in; everything else must stay exactly as it was.
      if (table === 'session') continue;
      out[table] = db.prepare(`SELECT * FROM ${table} WHERE ${column} = ? ORDER BY rowid`).all(familyId).map((row) => {
        return Object.fromEntries(Object.entries(row).filter(([column]) => !CHANGES_BY_USE.has(column)));
      });
    }
    return JSON.stringify(out);
  } finally { db.close(); }
}

before(async () => {
  server = await runServer();
  // What an unapproved computer is told while no family exists at all (compared again in X5).
  const nobody = anonymous();
  fresh = {
    children: reply(await nobody.get('/api/student/children')),
    login: reply(await nobody.post('/api/student/login', { childId: 'made-up-child-id', pictures: PICTURES })),
    session: (await nobody.get('/api/session')).json,
    health: reply(await nobody.get('/api/health')),
  };
  operator = anonymous();
  ({ passkey: operatorKey } = await setupOperator(operator));
  assert.equal((await operator.put('/api/operator/signup', { open: true })).status, 200);

  A = await httpFamily({ server, children: ['Adabelle', 'Benedikt'] });   // two real families here; no extra bystander
  B = await httpFamily({ server, children: ['Cyprian'] });
  // One child at a time is signed in on a computer, so Benedikt uses a second computer of family A's.
  const desk = new Browser(server);
  assert.equal((await parentLogin(desk, A.passkey)).status, 200);
  assert.equal((await desk.post('/api/parent/devices/approve', { label: 'Desk computer' })).status, 200);
  ben = new Browser(server);
  ben.cookies.set('gek_d', desk.cookies.get('gek_d'));
  ben.childId = A.children[1];
  assert.equal((await studentLogin(ben, ben.childId)).status, 200);
  // A has work in every table: a finished step, an open step with answers, a set-aside check.
  await A.play('learn');
  const guided = await A.start('guided');
  await A.answerAll(guided.json.session.id, { finish: false, only: 2 });
  const check = await A.start('mastery', { switchId: randomUUID(), setAside: guided.json.session.id });
  assert.equal(check.status, 200);
  const me = (await A.parent.get('/api/parent/me')).json;
  const done = (await A.overview()).sessions.find((s) => s.status === 'completed');
  ids = {
    family: A.familyId, child: A.children[0], sibling: A.children[1], device: me.devices[0].id, passkey: me.passkeys[0].id,
    openSession: guided.json.session.id, checkSession: check.json.session.id, doneSession: done.id,
    item: guided.json.items[3].id, attempt: (await A.detail(guided.json.session.id)).attempts[0].attemptId,
  };
  recoveryA = anonymous();
  recoveryB = anonymous();
  const codes = {};
  for (const [family, holder, key] of [[A, recoveryA, 'A'], [B, recoveryB, 'B']]) {
    codes[key] = (await family.parent.post('/api/parent/recovery-code/rotate')).json.recoveryCode;
    assert.equal((await holder.post('/api/parent/recover', { recoveryCode: codes[key] })).status, 200);
  }
});
after(async () => { await server?.stop(); });

// X1
// Who may call each route. The list is written out here and compared with the server's own list, so a
// route added later fails this test until someone decides, in writing, who may call it.
const WHO = {
  'GET /api/health': 'anyone', 'GET /api/session': 'anyone', 'POST /api/logout': 'anyone',
  'POST /api/signup/begin': 'anyone', 'POST /api/signup/finish': 'anyone',
  'POST /api/parent/login/begin': 'anyone', 'POST /api/parent/login/finish': 'anyone', 'POST /api/parent/recover': 'anyone',
  'POST /api/parent/passkeys/begin': ['parent', 'parent-recovery'], 'POST /api/parent/passkeys/finish': ['parent', 'parent-recovery'],
  'GET /api/parent/me': ['parent'], 'GET /api/parent/audit': ['parent'], 'DELETE /api/parent/passkeys/:id': ['parent'],
  'POST /api/parent/recovery-code/rotate': ['parent'], 'POST /api/parent/devices/approve': ['parent'], 'POST /api/parent/devices/:id/revoke': ['parent'],
  'POST /api/parent/children': ['parent'], 'PUT /api/parent/children/:id': ['parent'], 'POST /api/parent/children/:id/unlock': ['parent'],
  'GET /api/student/children': 'approved computer', 'POST /api/student/login': 'approved computer',
  'GET /api/student/me': ['student'],
  'POST /api/operator/setup/begin': 'anyone', 'POST /api/operator/setup/finish': 'anyone',
  'POST /api/operator/login/begin': 'anyone', 'POST /api/operator/login/finish': 'anyone', 'POST /api/operator/recover': 'anyone',
  'POST /api/operator/passkeys/begin': ['operator', 'operator-recovery'], 'POST /api/operator/passkeys/finish': ['operator', 'operator-recovery'],
  'GET /api/operator/overview': ['operator'], 'PUT /api/operator/signup': ['operator'],
  'DELETE /api/operator/passkeys/:id': ['operator'], 'POST /api/operator/recovery-code/rotate': ['operator'],
  'GET /api/operator/library': ['operator'], 'GET /api/operator/library/:pack/:version': ['operator'],
  'POST /api/operator/library/:pack/:version/release': ['operator'], 'POST /api/operator/library/:pack/:version/withdraw': ['operator'],
  'GET /api/parent/packs': ['parent'], 'GET /api/parent/packs/:pack/:version': ['parent'],
  'GET /api/parent/library': ['parent'], 'GET /api/parent/library/:pack/:version': ['parent'],
  'POST /api/parent/lessons/approve': ['parent'],
  'POST /api/parent/children/:id/lessons/:pack/:version/stop': ['parent'], 'POST /api/parent/children/:id/lessons/:pack/:version/bring-back': ['parent'],
  'GET /api/parent/learning': ['parent'], 'GET /api/parent/learning/sessions/:id': ['parent'],
  'GET /api/student/today': ['student'], 'POST /api/student/sessions': ['student'], 'GET /api/student/sessions/:id': ['student'],
  'POST /api/student/sessions/:id/attempts': ['student'], 'POST /api/student/sessions/:id/complete': ['student'],
  // Lessons in the new format (docs/LESSON_FORMAT.md section 11): the operator's, and what a parent may read. No student route.
  'GET /api/operator/lessons': ['operator'], 'GET /api/operator/lessons/:lesson/:version': ['operator'], 'GET /api/operator/lessons/:lesson/:version/print': ['operator'],
  'GET /api/operator/lessons/:lesson/:version/games': ['operator'], 'POST /api/operator/lessons/:lesson/:version/games': ['operator'],
  'GET /api/operator/games': ['operator'], 'GET /api/operator/games/:game/:version': ['operator'],
  'POST /api/operator/games/:game/:version/release': ['operator'], 'POST /api/operator/games/:game/:version/withdraw': ['operator'],
  'POST /api/operator/game-previews': ['operator'], 'GET /api/operator/game-previews/:id': ['operator'],
  'POST /api/operator/game-previews/:id/attempts': ['operator'], 'POST /api/operator/game-previews/:id/continue': ['operator'],
  'POST /api/operator/game-previews/:id/skip': ['operator'], 'POST /api/operator/game-previews/:id/hint': ['operator'],
  'POST /api/operator/game-previews/:id/state': ['operator'], 'POST /api/operator/game-previews/:id/end': ['operator'],
  'POST /api/operator/game-previews/:id/resume': ['operator'],
  'POST /api/parent/game-previews': ['parent'], 'GET /api/parent/game-previews/:id': ['parent'],
  'POST /api/parent/game-previews/:id/attempts': ['parent'], 'POST /api/parent/game-previews/:id/continue': ['parent'],
  'POST /api/parent/game-previews/:id/skip': ['parent'], 'POST /api/parent/game-previews/:id/hint': ['parent'],
  'POST /api/parent/game-previews/:id/state': ['parent'], 'POST /api/parent/game-previews/:id/end': ['parent'],
  'POST /api/operator/lessons/:lesson/:version/release': ['operator'], 'POST /api/operator/lessons/:lesson/:version/withdraw': ['operator'],
  'GET /api/parent/curriculum': ['parent'], 'POST /api/parent/active': ['parent'], 'POST /api/operator/active': ['operator'],
  'GET /api/parent/billing': ['parent'], 'POST /api/parent/billing/checkout': ['parent'], 'POST /api/parent/billing/portal': ['parent'], 'POST /api/parent/billing/refresh': ['parent'],
  'PUT /api/operator/free-access': ['operator'], 'POST /api/stripe/webhook': 'anyone',
  // The home Wi-Fi link (docs/HOME_WIFI.md): the parent's code on this computer; the two steps exist over the link only.
  'POST /api/parent/home-link/code': ['parent'], 'POST /api/home-link/begin': 'anyone', 'POST /api/home-link/finish': 'anyone',
  'GET /api/parent/lesson-library': ['parent'], 'GET /api/parent/lesson-library/:lesson/:version': ['parent'], 'GET /api/parent/lesson-library/:lesson/:version/print': ['parent'],
  // Part L3a (docs/LESSON_FORMAT_L3.md): a parent gives a lesson to a child; the child opens its worksheet.
  'GET /api/parent/child-lessons': ['parent'], 'POST /api/parent/child-lessons/give': ['parent'],
  'POST /api/parent/children/:id/child-lessons/:lesson/:version/game': ['parent'],
  'POST /api/parent/children/:id/child-lessons/:lesson/:version/stop': ['parent'], 'POST /api/parent/children/:id/child-lessons/:lesson/:version/bring-back': ['parent'],
  'GET /api/student/worksheets': ['student'], 'GET /api/student/worksheets/:lesson/:version': ['student'], 'GET /api/student/worksheets/:lesson/:version/print': ['student'],
  // Part L3b: a child's drafts and tries, and the parent's reading of them.
  'GET /api/student/worksheets/:lesson/:version/work': ['student'], 'POST /api/student/worksheets/:lesson/:version/drafts': ['student'],
  'POST /api/student/worksheets/:lesson/:version/clear': ['student'], 'POST /api/student/worksheets/:lesson/:version/tries': ['student'],
  'POST /api/student/worksheets/:lesson/:version/game-sittings': ['student'],
  'GET /api/student/game-sittings/:id': ['student'],
  'POST /api/student/game-sittings/:id/attempts': ['student'],
  'POST /api/student/game-sittings/:id/continue': ['student'],
  'POST /api/student/game-sittings/:id/skip': ['student'],
  'POST /api/student/game-sittings/:id/hint': ['student'],
  'POST /api/student/game-sittings/:id/state': ['student'],
  'GET /api/parent/children/:id/child-lessons/:lesson/:version/work': ['parent'],
  // Lesson Format 2: stories, their recordings, and the operator's release of a recording.
  'GET /api/student/stories/:lesson/:version': ['student'], 'GET /api/student/stories/:lesson/:version/:story/scene': ['student'],
  'POST /api/student/stories/:lesson/:version/:story/answer': ['student'], 'POST /api/student/stories/:lesson/:version/:story/next': ['student'],
  'POST /api/student/stories/:lesson/:version/:story/again': ['student'],
  'GET /api/parent/lesson-library/:lesson/:version/stories': ['parent'], 'GET /api/parent/children/:id/child-lessons/:lesson/:version/stories': ['parent'],
  'GET /api/student/story-media/:lesson/v:version/:identity/:voice/r:revision/:file': ['student'],
  'GET /api/parent/story-media/:lesson/v:version/:identity/:voice/r:revision/:file': ['parent'],
  'GET /api/operator/story-packs': ['operator'], 'GET /api/operator/story-packs/one': ['operator'], 'POST /api/operator/story-packs/release': ['operator'], 'POST /api/operator/story-packs/withdraw': ['operator'],
  'GET /api/parent/children/:id/record': ['parent'],
  'POST /api/parent/children/:id/record/packet': ['parent'],
  'POST /api/parent/children/:id/record/entries': ['parent'],
  'PUT /api/parent/children/:id/record/entries/:entry': ['parent'],
  'DELETE /api/parent/children/:id/record/entries/:entry': ['parent'],
  'GET /api/parent/export': ['parent'],
  'POST /api/parent/children/:id/delete/begin': ['parent'],
  'POST /api/parent/children/:id/delete/finish': ['parent'],
  'POST /api/parent/family/delete/begin': ['parent'],
  'POST /api/parent/family/delete/finish': ['parent'],
};

test('X1: every route the server has is in the written list of who may call it, and the two agree', () => {
  const served = Object.fromEntries(routeTable().map((r) => [`${r.method} ${r.path}`, r.roles === null ? (r.approvedDevice ? 'approved computer' : 'anyone') : r.roles]));
  assert.deepEqual(Object.keys(served).sort(), Object.keys(WHO).sort(), 'a route was added or removed without updating who may call it');
  assert.deepEqual(served, WHO);
});

test('X1: every route refuses every kind of caller it is not for, and nothing of family A changes', async () => {
  const beforeRows = rowsOf(A.familyId);
  // Real ids of family A are put into every path, so a refusal cannot be an accident of a bad id.
  const pathOf = (route) => route.path
    .replace('/passkeys/:id', `/passkeys/${encodeURIComponent(ids.passkey)}`).replace('/devices/:id', `/devices/${ids.device}`)
    .replace('/children/:id', `/children/${ids.child}`).replace('/sessions/:id', `/sessions/${ids.openSession}`)
    .replace(':pack', P).replace(':version', '1');
  const callers = {
    anonymous: { browser: anonymous(), family: null, operator: null },
    'approved computer, signed out': { browser: onLaptop(A), family: null, operator: null },
    student: { browser: B.student, family: 'student', operator: null },
    parent: { browser: B.parent, family: 'parent', operator: null },
    'parent in recovery': { browser: recoveryB, family: 'parent-recovery', operator: null },
    operator: { browser: operator, family: null, operator: 'operator' },
  };
  let refusals = 0;
  for (const route of routeTable()) {
    if (route.roles === null) continue;
    const operatorSide = route.path.startsWith('/api/operator/');
    for (const [name, caller] of Object.entries(callers)) {
      const role = operatorSide ? caller.operator : caller.family;
      if (role && route.roles.includes(role)) continue;   // allowed: exercised by the tests of that feature
      const res = await caller.browser.request(route.method, pathOf(route), route.method === 'GET' || route.method === 'DELETE' ? undefined : {});
      // No sign-in on that side at all: not signed in. A sign-in of the wrong kind: forbidden.
      const expected = role ? [403, { error: 'forbidden' }] : [401, { error: 'not_signed_in' }];
      assert.deepEqual(reply(res), expected, `${name} calling ${route.method} ${route.path}`);
      refusals += 1;
    }
  }
  // Worked out from the written list, not from the loop above: six callers for each private route,
  // less the one or two kinds of caller that route is for.
  const expected = Object.entries(WHO).filter(([, who]) => Array.isArray(who)).reduce((n, [route, who]) => {
    const side = route.includes('/api/operator/') ? ['operator'] : ['student', 'parent', 'parent-recovery'];
    return n + 6 - who.filter((role) => side.includes(role)).length;
  }, 0);
  assert.equal(refusals, expected, 'every refusal in the list was actually tried');
  assert.ok(refusals > 100);
  assert.equal(rowsOf(A.familyId), beforeRows, 'not one row of family A changed');
});

// X1, X2, X4, X5: by their real ids
test("X1, X2: another family's parent cannot read or change family A's records, and a real id looks like one that does not exist", async () => {
  const beforeRows = rowsOf(A.familyId);
  const nothing = { child: 'no-such-child-0001', device: 'no-such-device-01', passkey: 'bm8tc3VjaC1wYXNza2V5', session: randomUUID() };
  const b = B.parent;
  const own = B.children[0];
  const pairs = [
    // [what, a call with A's real id, the same call with an id that does not exist]
    ['learning record of a child', () => b.get(`/api/parent/learning?child=${ids.child}`), () => b.get(`/api/parent/learning?child=${nothing.child}`)],
    ['a session, naming their child', () => b.get(`/api/parent/learning/sessions/${ids.doneSession}?child=${ids.child}`), () => b.get(`/api/parent/learning/sessions/${nothing.session}?child=${nothing.child}`)],
    ['a session, under my own child', () => b.get(`/api/parent/learning/sessions/${ids.doneSession}?child=${own}`), () => b.get(`/api/parent/learning/sessions/${nothing.session}?child=${own}`)],
    ['rename a child', () => b.put(`/api/parent/children/${ids.child}`, { displayName: 'Taken' }), () => b.put(`/api/parent/children/${nothing.child}`, { displayName: 'Taken' })],
    ['change a child\'s pictures', () => b.put(`/api/parent/children/${ids.child}`, { pictures: WRONG_PICTURES }), () => b.put(`/api/parent/children/${nothing.child}`, { pictures: WRONG_PICTURES })],
    ['unlock a child', () => b.post(`/api/parent/children/${ids.child}/unlock`), () => b.post(`/api/parent/children/${nothing.child}/unlock`)],
    ['remove a computer', () => b.post(`/api/parent/devices/${ids.device}/revoke`), () => b.post(`/api/parent/devices/${nothing.device}/revoke`)],
    ['remove a passkey', () => b.delete(`/api/parent/passkeys/${encodeURIComponent(ids.passkey)}`), () => b.delete(`/api/parent/passkeys/${nothing.passkey}`)],
  ];
  for (const [what, real, missing] of pairs) {
    const [a, m] = [await real(), await missing()];
    assert.deepEqual(reply(a), reply(m), `${what}: a real id of another family and a missing id get the same reply`);
    assert.equal(a.status, 404, what);
    assert.equal(JSON.stringify(a.json).includes('Adabelle') || JSON.stringify(a.json).includes(ids.family), false, what);
  }
  // Lists and totals show only the caller's own family.
  const me = (await b.get('/api/parent/me')).json;
  assert.deepEqual([me.family, me.children.map((k) => k.displayName), me.devices.length, me.passkeys.length], [B.familyId, ['Cyprian'], 1, 1], 'family A has two computers and two children; family B sees only its own one of each');
  const dump = JSON.stringify([me, (await b.get('/api/parent/audit')).json, (await b.get('/api/parent/learning')).json, (await b.get('/api/parent/packs')).json]);
  for (const secret of ['Adabelle', 'Benedikt', ids.family, ids.child, ids.sibling, ids.device, ids.passkey, ids.openSession, ids.doneSession]) assert.equal(dump.includes(secret), false, secret);
  assert.deepEqual((await b.get('/api/parent/learning')).json.sessions, [], 'family B has done no work, whatever family A has done');
  // The limited recovery session of family B can do nothing here either (and is not signed in to A).
  assert.deepEqual(reply(await recoveryB.get(`/api/parent/learning?child=${ids.child}`)), [403, { error: 'forbidden' }]);
  assert.equal(rowsOf(A.familyId), beforeRows, 'not one row of family A changed');
});

test("X1, X2, X4: a child of another family, and a sibling, cannot read, answer, or finish this child's work", async () => {
  const beforeRows = rowsOf(A.familyId);
  for (const [who, other] of [['a child of family B', B.student], ["this child's own sibling", ben]]) {
    const missing = randomUUID();
    const read = await other.get(`/api/student/sessions/${ids.openSession}`);
    assert.deepEqual(reply(read), reply(await other.get(`/api/student/sessions/${missing}`)), `${who} reading`);
    assert.deepEqual(reply(read), [404, { error: 'not_found' }]);
    const body = { attemptId: randomUUID(), itemId: ids.item, answer: { index: 0 } };
    const answer = await other.post(`/api/student/sessions/${ids.openSession}/attempts`, body);
    assert.deepEqual(reply(answer), reply(await other.post(`/api/student/sessions/${missing}/attempts`, body)), `${who} answering`);
    assert.equal(answer.status, 404);
    const finish = await other.post(`/api/student/sessions/${ids.checkSession}/complete`, {});
    assert.deepEqual(reply(finish), reply(await other.post(`/api/student/sessions/${missing}/complete`, {})), `${who} finishing`);
    assert.equal(finish.status, 404);
    // Their own lesson list shows their own work only.
    const mine = await other.get('/api/student/today');
    assert.equal(JSON.stringify(mine.json).includes(ids.openSession) || JSON.stringify(mine.json).includes(ids.checkSession), false, who);
    assert.equal(mine.json.lessons.find((l) => l.packId === PACK).open, null, `${who} has nothing open`);
    assert.equal(mine.headers.get('x-gek-as') === `${ids.family}.${ids.child}`, false);
  }
  assert.equal(rowsOf(A.familyId), beforeRows, 'not one row of family A changed');
});

test('X4: a request that says it is for one child while another is signed in is refused before anything is written', async () => {
  const beforeA = rowsOf(A.familyId);
  const beforeB = rowsOf(B.familyId);
  const forAda = `${A.familyId}.${A.children[0]}`;
  const body = { attemptId: randomUUID(), itemId: ids.item, answer: { index: 0 } };
  for (const [who, other] of [["Adabelle's sibling", ben], ['a child of family B', B.student]]) {
    for (const [what, send] of [
      ['an answer', () => other.post(`/api/student/sessions/${ids.openSession}/attempts`, body, { headers: { 'x-gek-for': forAda } })],
      ['a start', () => other.post('/api/student/sessions', { sessionId: randomUUID(), packId: PACK, stage: 'learn' }, { headers: { 'x-gek-for': forAda } })],
      ['a finish', () => other.post(`/api/student/sessions/${ids.openSession}/complete`, {}, { headers: { 'x-gek-for': forAda } })],
      ['a change that names nobody', () => other.post('/api/student/sessions', { sessionId: randomUUID(), packId: PACK, stage: 'learn' }, { headers: { 'x-gek-for': null } })],
    ]) {
      const res = await send();
      assert.deepEqual(reply(res), [409, { error: 'wrong_child' }], `${who}: ${what}`);
      // The reply says who is really signed in, so the page that sent it knows it is not theirs.
      assert.notEqual(res.headers.get('x-gek-as'), forAda);
    }
  }
  assert.equal(rowsOf(A.familyId), beforeA);
  assert.equal(rowsOf(B.familyId), beforeB, 'and nothing was written for the child who was signed in');
});

// X3
test('X3: the same lesson, with the very same ids, played by two families and two siblings: nothing collides or is shared', async () => {
  // Benedikt (A's second child) and Cyprian (family B) deliberately use identical session, answer, and switch ids.
  const sessionId = randomUUID();
  const switchId = randomUUID();
  const players = [['Benedikt', ben, A], ['Cyprian', B.student, B]];
  const started = {};
  for (const [name, who] of players) {
    const res = await who.post('/api/student/sessions', { sessionId, packId: PACK, stage: 'learn', switchId });
    assert.equal(res.status, 200, `${name}: ${JSON.stringify(res.json)}`);
    assert.equal(res.json.session.id, sessionId);
    started[name] = res.json;
  }
  const attemptIds = started.Benedikt.items.map(() => randomUUID());
  for (const [name, who] of players) {
    for (const [i, item] of started[name].items.entries()) {
      const res = await who.post(`/api/student/sessions/${sessionId}/attempts`, { attemptId: attemptIds[i], itemId: item.id, answer: { seen: true } });
      assert.equal(res.status, 200, `${name} answer ${i}: ${JSON.stringify(res.json)}`);
    }
    assert.equal((await who.post(`/api/student/sessions/${sessionId}/complete`, {})).status, 200, name);
  }
  // Each child's record holds exactly their own one completed Learn, with their own four answers.
  for (const [name, who, family] of players) {
    const view = (await family.parent.get(`/api/parent/learning?child=${who.childId}`)).json;
    assert.deepEqual(view.sessions.map((s) => [s.id, s.stage, s.status, s.attempts]), [[sessionId, 'learn', 'completed', 4]], name);
    assert.equal(view.activityLog.length, 1, name);
    const detail = (await family.parent.get(`/api/parent/learning/sessions/${sessionId}?child=${who.childId}`)).json;
    assert.deepEqual(detail.attempts.map((a) => a.attemptId), attemptIds, name);
  }
  // Adabelle, in the same family as Benedikt, is where she was: her own record is not touched by his.
  const ada = await A.overview();
  assert.deepEqual(ada.sessions.map((s) => s.stage).sort(), ['guided', 'learn', 'mastery']);
  assert.equal(ada.sessions.some((s) => s.id === sessionId), false);

  // Mastery days and the daily limit are each child's own: Benedikt uses both of today's tries and fails,
  // Cyprian passes once; neither affects the other, or Adabelle.
  for (let i = 0; i < 2; i += 1) {
    const check = await ben.post('/api/student/sessions', { sessionId: randomUUID(), packId: PACK, stage: 'mastery' });
    assert.equal(check.status, 200);
    const { items } = (await A.parent.get(`/api/parent/learning/sessions/${check.json.session.id}?child=${ben.childId}`)).json;
    for (const item of items) await ben.post(`/api/student/sessions/${check.json.session.id}/attempts`, { attemptId: randomUUID(), itemId: item.itemId, answer: item.type === 'choice' ? { index: (item.answer.index + 1) % item.options.length } : { value: item.answer.equals + 1 } });
    assert.equal((await ben.post(`/api/student/sessions/${check.json.session.id}/complete`, {})).json.passed, false);
  }
  const third = await ben.post('/api/student/sessions', { sessionId: randomUUID(), packId: PACK, stage: 'mastery' });
  assert.deepEqual([third.status, third.json.next.check.reason], [409, 'tries-used-today']);
  const cyCheck = await B.play('mastery');
  assert.deepEqual([cyCheck.done.passed, cyCheck.done.counted], [true, true]);
  const state = async (who) => {
    const res = await who.get('/api/student/today');
    assert.equal(res.status, 200, 'the other child remains signed in after a device change');
    return res.json.lessons.find((l) => l.packId === PACK);
  };
  assert.deepEqual([(await state(ben)).check.triesToday, (await state(ben)).passDays], [2, 0]);
  assert.deepEqual([(await state(B.student)).check.triesToday, (await state(B.student)).passDays], [1, 1]);
  const adaState = await state(A.student);
  assert.deepEqual([adaState.check.triesToday, adaState.passDays, adaState.check.action], [1, 0, 'resume'], 'Adabelle has her one unfinished check, and both of her remaining tries are unaffected');
});

// X5
test('X5: a computer shows and admits only the children of the one family that approved it', async () => {
  const onA = onLaptop(A);
  const onB = onLaptop(B);
  const listA = await onA.get('/api/student/children');
  const listB = await onB.get('/api/student/children');
  assert.deepEqual([listA.status, listB.status], [200, 200], 'both families retain their approved computers');
  assert.deepEqual(listA.json.children.map((k) => k.displayName), ['Adabelle', 'Benedikt']);
  assert.deepEqual(listB.json.children.map((k) => [k.id, k.displayName]), [[B.children[0], 'Cyprian']]);
  // Adabelle's right pictures, on family B's computer: refused exactly like wrong pictures.
  const crossed = await onB.post('/api/student/login', { childId: ids.child, pictures: PICTURES });
  const wrong = await onB.post('/api/student/login', { childId: B.children[0], pictures: WRONG_PICTURES });
  assert.deepEqual(reply(crossed), [401, { error: 'wrong_pictures', locked: false }]);
  assert.deepEqual(reply(crossed), reply(wrong));
  assert.equal(onB.cookies.has('gek_s'), false);
  assert.equal((await studentLogin(onB, B.children[0])).status, 200);
  // A computer approved by one family cannot be approved by another.
  const parentB = new Browser(server);
  await parentLogin(parentB, B.passkey);
  parentB.cookies.set('gek_d', A.laptop.cookies.get('gek_d'));
  assert.deepEqual(reply(await parentB.post('/api/parent/devices/approve', { label: 'Mine now' })), [409, { error: 'device_of_another_family' }]);
  assert.equal((await parentB.get('/api/parent/me')).json.deviceOfAnotherFamily, true);
  assert.deepEqual((await onLaptop(A).get('/api/student/children')).json.children.map((k) => k.displayName), ['Adabelle', 'Benedikt'], "family A's computer is still family A's");
  // A child's sign-in is tied to the computer it was made on: carried to another approved computer,
  // of the same family or of another, it is not a sign-in at all.
  const cy = onLaptop(B);
  assert.equal((await studentLogin(cy, B.children[0])).status, 200);
  assert.deepEqual([(await cy.get('/api/student/me')).status, (await A.student.get('/api/student/me')).status], [200, 200], 'both sign-ins work where they were made');
  for (const [where, deviceCookie] of [["another family's approved computer", A.laptop.cookies.get('gek_d')], ["the same family's other computer", ben.cookies.get('gek_d')]]) {
    const moved = anonymous();
    const signIn = where.startsWith('another') ? cy.cookies.get('gek_s') : A.student.cookies.get('gek_s');
    moved.cookies.set('gek_s', signIn);
    moved.cookies.set('gek_d', deviceCookie);
    assert.deepEqual([(await moved.get('/api/session')).json.role, (await moved.get('/api/student/me')).status, (await moved.get('/api/student/today')).status], [null, 401, 401], where);
  }
  // A computer nobody approved is told the same thing with many families as it was with none.
  const nobody = anonymous();
  assert.deepEqual(reply(await nobody.get('/api/student/children')), fresh.children);
  assert.deepEqual(reply(await nobody.post('/api/student/login', { childId: ids.child, pictures: PICTURES })), fresh.login);
  assert.deepEqual(fresh.children, [403, { error: 'device_not_approved' }]);
});

// X6
test("X6: the operator can reach no family's data, and no family can reach the operator's side", async () => {
  const beforeRows = rowsOf(A.familyId);
  const overview = await operator.get('/api/operator/overview');
  assert.equal(overview.status, 200);
  assert.equal(overview.json.families, 2);
  const dump = JSON.stringify(overview.json);
  for (const secret of ['Adabelle', 'Benedikt', 'Cyprian', A.familyId, B.familyId, ids.child, ids.device, ids.passkey, ids.openSession]) assert.equal(dump.includes(secret), false, `the operator's page shows nothing of a family: ${secret}`);
  assert.deepEqual(Object.keys(overview.json).sort(), ['families', 'passkeys', 'recoveryCodeCreatedAt', 'signup']);
  // The operator's sign-in, added to a browser with nothing else, opens no family route at all.
  for (const route of routeTable().filter((r) => r.roles !== null && !r.path.startsWith('/api/operator/'))) {
    const pathName = route.path.replace(':id', ids.child).replace(':pack', P).replace(':version', '1');
    const res = await operator.request(route.method, pathName, route.method === 'GET' || route.method === 'DELETE' ? undefined : {});
    assert.deepEqual(reply(res), [401, { error: 'not_signed_in' }], `${route.method} ${route.path}`);
  }
  // Even with a child's approved computer, the operator's sign-in is not a child's or a parent's.
  const both = onLaptop(A);
  both.cookies.set('gek_o', operator.cookies.get('gek_o'));
  assert.equal((await both.get('/api/session')).json.role, null);
  assert.equal((await both.get('/api/student/today')).status, 401);
  // An operator cookie presented as a family cookie, and a family cookie presented as the operator's: both nothing.
  const swapped = anonymous();
  swapped.cookies.set('gek_s', operator.cookies.get('gek_o'));
  assert.equal((await swapped.get('/api/parent/me')).status, 401);
  const swappedBack = anonymous();
  swappedBack.cookies.set('gek_o', A.parent.cookies.get('gek_s'));
  assert.equal((await swappedBack.get('/api/operator/overview')).status, 401);
  // One browser can hold both sign-ins; each works on its own side only, and ending one leaves the other.
  const one = anonymous();
  for (const [k, v] of A.parent.cookies) one.cookies.set(k, v);
  one.cookies.set('gek_o', operator.cookies.get('gek_o'));
  const state = (await one.get('/api/session')).json;
  assert.deepEqual([state.role, state.operator, state.family], ['parent', 'operator', A.familyId]);
  assert.deepEqual([(await one.get('/api/parent/me')).status, (await one.get('/api/operator/overview')).status], [200, 200]);
  // The operator's passkey is not a parent's passkey.
  assert.deepEqual(reply(await parentLogin(anonymous(), operatorKey)), [401, { error: 'passkey_rejected' }]);
  assert.equal(rowsOf(A.familyId), beforeRows);
});

// X8
test('X8: wrong pictures lock one child on one computer; a sibling, another computer, and another family are not affected', async () => {
  const tries = onLaptop(A);
  for (let i = 0; i < 5; i += 1) assert.equal((await tries.post('/api/student/login', { childId: ids.child, pictures: WRONG_PICTURES })).status, 401);
  assert.equal((await tries.post('/api/student/login', { childId: ids.child, pictures: PICTURES })).status, 429, 'Adabelle is locked on this computer');
  assert.equal((await studentLogin(onLaptop(A), ids.sibling)).status, 200, 'Benedikt, on the same computer, is not');
  assert.equal((await studentLogin(onLaptop(B), B.children[0])).status, 200, 'family B is not');
  const me = (await A.parent.get('/api/parent/me')).json;
  assert.deepEqual(me.children.map((k) => [k.displayName, k.lockedUntil !== null]), [['Adabelle', true], ['Benedikt', false]]);
  assert.equal((await B.parent.get('/api/parent/me')).json.children[0].lockedUntil, null);
  // Guesses spread across two children do not add up to more than five against either.
  const spread = onLaptop(A);
  for (let i = 0; i < 4; i += 1) assert.equal((await spread.post('/api/student/login', { childId: ids.sibling, pictures: WRONG_PICTURES })).status, 401);
  assert.equal((await studentLogin(onLaptop(A), ids.sibling)).status, 200, 'four wrong tries for Benedikt, with Adabelle already locked, still leave Benedikt able to sign in');
  // Another family cannot unlock her; her own parent can.
  assert.equal((await B.parent.post(`/api/parent/children/${ids.child}/unlock`)).status, 404);
  assert.equal((await tries.post('/api/student/login', { childId: ids.child, pictures: PICTURES })).status, 429);
  assert.equal((await A.parent.post(`/api/parent/children/${ids.child}/unlock`)).status, 200);
  assert.equal((await studentLogin(tries, ids.child)).status, 200);
});

// X13
test('X13: nothing about any family is in what a signed-out visitor is told, in errors, or in what the server prints', async () => {
  const nobody = anonymous();
  assert.deepEqual(reply(await nobody.get('/api/health')), fresh.health, 'health says the same with two families as with none');
  const session = (await nobody.get('/api/session')).json;
  assert.deepEqual({ ...session, signupOpen: false, operatorSetUp: false }, fresh.session, 'the session reply differs only in the two operator switches');
  const replies = [
    await nobody.get('/api/health'), await nobody.get('/api/session'), await nobody.post('/api/signup/begin'), await nobody.post('/api/parent/login/begin'),
    await nobody.post('/api/parent/recover', { recoveryCode: 'AAAAA-AAAAA-AAAAA-AAAAA-AAAAA' }), await nobody.post('/api/operator/login/begin'),
    await nobody.get(`/api/parent/learning?child=${ids.child}`), await nobody.get(`/api/student/sessions/${ids.openSession}`), await nobody.get('/api/student/children'),
    await nobody.post('/api/student/login', { childId: ids.child, pictures: PICTURES }), await nobody.get('/api/nothing-here'),
    await nobody.request('POST', '/api/student/login', undefined, { rawBody: '{not json', headers: { 'content-type': 'application/json' } }),
  ];
  const told = JSON.stringify(replies.map((r) => [r.json, [...r.headers.entries()]])) + server.output();
  for (const secret of ['Adabelle', 'Benedikt', 'Cyprian', A.familyId, B.familyId, ids.child, ids.sibling, ids.device, ids.passkey, ids.openSession, ids.doneSession]) {
    assert.equal(told.includes(secret), false, `"${secret}" appeared in a public reply or in the server's output`);
  }
});

// X14
test("X14: a family's lessons are its own; stopping one for a child cannot reach another family", async () => {
  const stateOf = async (family) => (await family.parent.get('/api/parent/packs')).json.packs.map((p) => [p.packId, p.version, p.state, p.children.map((k) => k.state).join()]);
  assert.deepEqual(await stateOf(A), [[PACK, 1, 'approved', 'approved,approved']]);
  assert.deepEqual(await stateOf(B), [[PACK, 1, 'approved', 'approved']]);
  // Family B stops the lesson for its child. Family A's is untouched and A's children carry on.
  const stopped = await stopLesson(B.parent, B.children[0]);
  assert.equal(stopped.status, 200);
  assert.deepEqual(await stateOf(B), [[PACK, 1, 'approved', 'stopped']]);
  assert.deepEqual(await stateOf(A), [[PACK, 1, 'approved', 'approved,approved']]);
  // (Earlier tests signed other children in on these computers, which ended this sign-in.)
  B.student = await B.studentFor(B.children[0]);
  const cy = (await B.student.get('/api/student/today')).json.lessons.find((l) => l.packId === PACK);
  assert.equal(cy.lesson.steps.find((s) => s.stage === 'guided').startable, false, "family B's child can start nothing new on the stopped lesson");
  const practice = await ben.post('/api/student/sessions', { sessionId: randomUUID(), packId: PACK, stage: 'guided' });
  assert.equal(practice.status, 200, "family A's child still starts a step of family A's lesson");
  const { items } = practice.json;
  const detail = (await A.parent.get(`/api/parent/learning/sessions/${practice.json.session.id}?child=${ben.childId}`)).json;
  assert.equal(items.length, detail.items.length);
  assert.equal((await ben.post(`/api/student/sessions/${practice.json.session.id}/attempts`, { attemptId: randomUUID(), itemId: detail.items[0].itemId, answer: right(detail.items[0]) })).status, 200);
  assert.equal(JSON.stringify((await B.parent.get('/api/parent/audit')).json).includes('lesson_stopped'), true);
  assert.equal(JSON.stringify((await A.parent.get('/api/parent/audit')).json).includes('lesson_stopped'), false);
});

test('X14: on an installation of its own, lesson files are library drafts, and no family has a lesson until one is released and approved', async () => {
  // Without the test-only seeding: this is what `npm start` does.
  const plain = await runServer({ env: { GEK_TEST_SEED_PACKS: '0' } });
  try {
    const desk = new Browser(plain);
    await setupOperator(desk);
    assert.equal((await desk.put('/api/operator/signup', { open: true })).status, 200);
    const first = new Browser(plain);
    await signUp(first, new SoftAuthenticator(), { children: ['One'] });
    const second = new Browser(plain);
    await signUp(second, new SoftAuthenticator(), { children: ['Two'] });
    const drafts = (await desk.get('/api/operator/library')).json;
    assert.deepEqual([drafts.packs.map((p) => [p.packId, p.state]), drafts.importProblems], [[[PACK, 'draft']], []], 'drafts only: nothing is released');
    for (const family of [first, second]) {
      assert.deepEqual((await family.get('/api/parent/packs')).json.packs, [], 'no family has taken anything');
      assert.deepEqual((await family.get('/api/parent/library')).json.packs, [], 'a draft is not offered to any family');
      assert.equal((await family.get(`/api/parent/library/${P}/1`)).status, 404);
      const refused = await family.post('/api/parent/lessons/approve', { requestId: randomUUID(), items: [{ packId: PACK, version: 1, sha256: drafts.packs[0].sha256, childIds: [family.childId] }] });
      assert.deepEqual([refused.status, refused.json.error], [409, 'not_available'], 'a draft cannot be approved by a family');
    }
  } finally { await plain.stop(); }
});

test("X14: a lesson approved by one family is not approved for another, whose child is offered nothing", async () => {
  // Two more families. Each is offered the released lesson; only the first approves it.
  const make = async (name) => {
    const parent = new Browser(server);
    await signUp(parent, new SoftAuthenticator(), { children: [name] });
    assert.equal((await parent.post('/api/parent/devices/approve', { label: 'Laptop' })).status, 200);
    assert.equal((await parent.put(`/api/parent/children/${parent.childId}`, { pictures: PICTURES })).status, 200);
    const child = new Browser(server);
    child.cookies.set('gek_d', parent.cookies.get('gek_d'));
    assert.equal((await studentLogin(child, parent.childId)).status, 200);
    return { parent, child };
  };
  const C = await make('Thirdfamily');
  const D = await make('Fourthfamily');
  const stateOf = async (family) => (await family.parent.get('/api/parent/packs')).json.packs.map((p) => [p.packId, p.version, p.state]);
  const offered = async (family) => (await family.parent.get('/api/parent/library')).json.packs.map((p) => [p.packId, p.version]);
  assert.deepEqual([await stateOf(C), await stateOf(D), await offered(C), await offered(D)], [[], [], [[PACK, 1]], [[PACK, 1]]]);
  // With nothing approved for them, neither child is offered a lesson, though two other families have it approved or stopped.
  for (const family of [C, D]) {
    assert.deepEqual((await family.child.get('/api/student/today')).json.lessons, []);
    assert.deepEqual((await family.parent.get('/api/parent/learning')).json.lessons, []);
    assert.equal((await family.child.post('/api/student/sessions', { sessionId: randomUUID(), packId: PACK, stage: 'learn' })).status, 409);
  }
  await approveLesson(C.parent);
  assert.deepEqual([await stateOf(C), await stateOf(D), await offered(C), await offered(D)], [[[PACK, 1, 'approved']], [], [], [[PACK, 1]]], "family C's approval is family C's only");
  assert.equal((await C.child.get('/api/student/today')).json.lessons.length, 1);
  assert.deepEqual((await D.child.get('/api/student/today')).json.lessons, [], "family D's child is still offered nothing");
  const refused = await D.child.post('/api/student/sessions', { sessionId: randomUUID(), packId: PACK, stage: 'learn' });
  assert.deepEqual([refused.status, refused.json.error], [409, 'stage_not_available']);
  assert.equal((await C.child.post('/api/student/sessions', { sessionId: randomUUID(), packId: PACK, stage: 'learn' })).status, 200);

  // The limit on children is per family: D fills up; C is not affected, and D is stopped at its own limit.
  for (let i = 0; i < 11; i += 1) assert.equal((await D.parent.post('/api/parent/children', { displayName: `Child ${i + 2}` })).status, 200);
  assert.deepEqual([(await D.parent.post('/api/parent/children', { displayName: 'One too many' })).json.error], ['too_many_children']);
  assert.equal((await C.parent.post('/api/parent/children', { displayName: 'Second of C' })).status, 200);
  assert.deepEqual([(await C.parent.get('/api/parent/me')).json.children.length, (await D.parent.get('/api/parent/me')).json.children.length], [2, 12]);

  // Each family's recovery code has its own date; replacing one leaves the others' dates alone.
  const dates = async () => Promise.all([A, B, C, D].map(async (family) => (await family.parent.get('/api/parent/me')).json.recoveryCodeCreatedAt));
  const before = await dates();
  await sleep(20);
  assert.equal((await D.parent.post('/api/parent/recovery-code/rotate')).status, 200);
  const after = await dates();
  assert.deepEqual(after.slice(0, 3), before.slice(0, 3));
  assert.ok(after[3] > before[3] && after[3] > Math.max(...before.slice(0, 3)), "family D's date moved, and is its own");
});
