// The published message shapes and the table of what is legal when (harness/protocol.mjs), for
// docs/GAME_INTEGRATION_CONTRACT.md sections 6, 7, 9 and 12.
import test from 'node:test';
import assert from 'node:assert/strict';
import { FROM_HOST, FROM_BUNDLE, BUNDLE_LEGAL, HOST_LEGAL, LIMITS, checkMessage, legalNow, answerShape, stateOk, jsonBytes, plainData } from '../../harness/protocol.mjs';

const ok = (table, m) => assert.deepEqual(checkMessage(table, m), { ok: true, type: m.type }, JSON.stringify(m));
const no = (table, m, why) => { const r = checkMessage(table, m); assert.equal(r.ok, false); if (why) assert.match(r.why, why); };

test('every message a bundle may send, in its exact shape', () => {
  ok(FROM_BUNDLE, { gek: 1, type: 'ready', contract: 1, id: 'standin', version: 1 });
  ok(FROM_BUNDLE, { gek: 1, type: 'need-item' });
  ok(FROM_BUNDLE, { gek: 1, type: 'answer', itemId: 'i1', value: { number: 4 } });
  ok(FROM_BUNDLE, { gek: 1, type: 'skipped', itemId: 'i1', reason: 'timeout' });
  ok(FROM_BUNDLE, { gek: 1, type: 'hint-request', itemId: 'i1' });
  ok(FROM_BUNDLE, { gek: 1, type: 'pause-request' });
  ok(FROM_BUNDLE, { gek: 1, type: 'save-state', state: { v: 1, streak: 2 } });
  ok(FROM_BUNDLE, { gek: 1, type: 'announce', text: 'Wave 2 of 5' });
  ok(FROM_BUNDLE, { gek: 1, type: 'error', message: 'the engine failed' });
  ok(FROM_BUNDLE, { gek: 1, type: 'enter-place', placeId: 'p3' });
  ok(FROM_BUNDLE, { gek: 1, type: 'race-request' });
  ok(FROM_BUNDLE, { gek: 1, type: 'race-lap', lap: 2, ms: 41200 });
  ok(FROM_BUNDLE, { gek: 1, type: 'race-end', laps: 3, ms: 120000 });
  assert.deepEqual(Object.keys(FROM_BUNDLE).sort(), Object.keys(BUNDLE_LEGAL).sort(), 'every bundle message has a rule for when it is legal');
});

test('a bundle message with a wrong, missing or extra field is refused', () => {
  no(FROM_BUNDLE, { gek: 1, type: 'ready', contract: 2, id: 'a', version: 1 });
  no(FROM_BUNDLE, { gek: 1, type: 'ready', contract: 1, id: 'a' }, /"version"/);
  no(FROM_BUNDLE, { gek: 1, type: 'answer', itemId: 'i1', value: { number: 4 }, correct: true }, /no field "correct"/);
  no(FROM_BUNDLE, { gek: 1, type: 'answer', itemId: 7, value: {} });
  no(FROM_BUNDLE, { gek: 1, type: 'skipped', itemId: 'i1', reason: 'left' });
  no(FROM_BUNDLE, { gek: 1, type: 'announce', text: 'x'.repeat(LIMITS.textChars + 1) });
  no(FROM_BUNDLE, { gek: 1, type: 'race-lap', lap: 1.5, ms: 3 });
  no(FROM_BUNDLE, { gek: 1, type: 'race-lap', lap: 1, ms: Infinity }, /plain data/);
  no(FROM_BUNDLE, { gek: 2, type: 'need-item' }, /not a message of this contract/);
  no(FROM_BUNDLE, 'hello', /not an object/);
  no(FROM_BUNDLE, null);
  no(FROM_BUNDLE, [{ gek: 1 }]);
  const unknown = checkMessage(FROM_BUNDLE, { gek: 1, type: 'finished', summary: { done: 3 } });
  assert.deepEqual([unknown.ok, unknown.unknown], [false, true], 'a host message sent by a bundle is an unknown type: ignored');
});

test('size, depth and things that are not plain data', () => {
  no(FROM_BUNDLE, { gek: 1, type: 'save-state', state: 'x'.repeat(LIMITS.messageBytes) }, /too large/);
  no(FROM_BUNDLE, { gek: 1, type: 'save-state', state: { a: { b: { c: { d: { e: { f: 1 } } } } } } }, /plain data/);
  ok(FROM_BUNDLE, { gek: 1, type: 'save-state', state: { a: { b: { c: { d: 1 } } } } });
  const loop = { gek: 1, type: 'save-state' }; loop.state = loop;
  no(FROM_BUNDLE, loop, /plain data/);
  for (const odd of [new Date(), new Map(), new Uint8Array(2), NaN, undefined, () => 1, 10n]) assert.equal(plainData({ a: odd }), false, String(odd));
  assert.equal(jsonBytes('é'), 4, 'two bytes for é, plus the quotes');
  assert.equal(jsonBytes('😀'), 6);
  assert.equal(stateOk({ s: 'é'.repeat(2043) }), true, '2043 two-byte letters and the wrapping come to 4,094 bytes');
  assert.equal(stateOk({ s: 'é'.repeat(2045) }), false, 'bytes are counted, not characters');
  assert.equal(stateOk(null), true);
});

test('every message the host may send, in its exact shape', () => {
  const item = { gek: 1, type: 'item', itemId: 'i1', itemType: 'number-entry', prompt: 'Type the number.', data: { maxDigits: 3 }, tryNumber: 1, role: 'boss', index: 2, of: 5 };
  ok(FROM_HOST, item);
  ok(FROM_HOST, { gek: 1, type: 'init', mode: 'calm', reducedMotion: false, sound: true, preview: false, theme: null, state: null, itemTypes: ['number-entry'], total: 5, done: 0 });
  ok(FROM_HOST, { gek: 1, type: 'init', mode: 'fast', reducedMotion: true, sound: false, preview: true, theme: { id: 'plain', version: 1, base: 'http://127.0.0.1:1/t/plain/1/', files: ['badge.svg'] }, state: { v: 1 },
    places: [{ id: 'p1', label: 'Forge', state: 'locked' }], track: ['t1'], vehicle: { shape: 'kart', upgrades: [] }, race: { available: false } });
  ok(FROM_HOST, { gek: 1, type: 'result', itemId: 'i1', correct: false, done: false, feedback: 'Look again.' });
  ok(FROM_HOST, { gek: 1, type: 'rejected', itemId: 'i1', reason: 'not-kept' });
  ok(FROM_HOST, { gek: 1, type: 'race-start', drivers: 3, nickname: null });
  no(FROM_HOST, { gek: 1, type: 'race-start', drivers: 3, nickname: 'Zed' }, /nickname/);
  no(FROM_HOST, { ...item, answer: 462 }, /no field "answer"/);
  no(FROM_HOST, { ...item, itemType: 'pick-target' });
  no(FROM_HOST, { gek: 1, type: 'result', itemId: 'i1', correct: true }, /"done"/);
  assert.deepEqual(Object.keys(FROM_HOST).sort(), Object.keys(HOST_LEGAL).sort(), 'every host message has a rule for when it is legal');
});

test('what a bundle may send, and when', () => {
  const game = (state, more = {}) => ({ state, paused: false, kind: 'game', mode: 'fast', ...more });
  assert.equal(legalNow('ready', game('connecting')), true);
  assert.equal(legalNow('ready', game('idle')), false);
  assert.equal(legalNow('need-item', game('idle')), true);
  assert.equal(legalNow('need-item', game('requested')), false, 'asking twice is not legal');
  assert.equal(legalNow('answer', game('showing')), true);
  assert.equal(legalNow('answer', game('pending')), false, 'one answer at a time');
  assert.equal(legalNow('answer', game('showing', { paused: true })), false);
  assert.equal(legalNow('skipped', game('showing')), true);
  assert.equal(legalNow('skipped', game('showing', { mode: 'calm' })), false, 'nothing times out in calm mode');
  assert.equal(legalNow('pause-request', game('pending')), true, 'pausing while an answer is pending is legal');
  assert.equal(legalNow('save-state', game('pending', { paused: true })), true);
  assert.equal(legalNow('enter-place', game('idle')), false, 'a map message from a game');
  assert.equal(legalNow('enter-place', { state: 'roam', paused: false, kind: 'map', mode: 'calm' }), true);
  assert.equal(legalNow('race-lap', { state: 'roam', paused: false, kind: 'map', mode: 'fast' }), false);
  assert.equal(legalNow('answer', { state: 'roam', paused: false, kind: 'map', mode: 'fast' }), false);
  assert.equal(HOST_LEGAL.pause.includes('pending'), true, 'the host may pause while an answer is pending');
  assert.equal(HOST_LEGAL.item.includes('pending'), false);
});

test('an answer is checked for shape only, never for being right', () => {
  const number = { type: 'number-entry', data: { maxDigits: 3 } };
  assert.equal(answerShape(number, { number: 999 }).ok, true);
  assert.equal(answerShape(number, { number: 1000 }).ok, false);
  assert.equal(answerShape(number, { number: -1 }).ok, false);
  assert.equal(answerShape(number, { number: 4, correct: true }).ok, false);
  assert.equal(answerShape(number, {}).ok, false, 'blank is not an answer');
  const blocks = { type: 'build-number', data: { shown: 'digits', pieces: ['tens', 'ones'], caps: { hundreds: 9, tens: 20, ones: 20 } } };
  assert.equal(answerShape(blocks, { hundreds: 0, tens: 13, ones: 4 }).ok, true);
  assert.equal(answerShape(blocks, { hundreds: 0, tens: 2, ones: 2 }).ok, true, 'a wrong sum is still a possible answer');
  assert.equal(answerShape(blocks, { hundreds: 1, tens: 3, ones: 4 }).ok, false, 'a piece that was not offered cannot be used');
  assert.equal(answerShape(blocks, { hundreds: 0, tens: 21, ones: 0 }).ok, false);
  assert.equal(answerShape(blocks, { tens: 1, ones: 1 }).ok, false);
  const choice = { type: 'choose-one', data: { options: [{ id: 'a', label: 'A' }, { id: 'b', label: 'B' }] } };
  assert.equal(answerShape(choice, { option: 'b' }).ok, true);
  assert.equal(answerShape(choice, { option: 'c' }).ok, false, 'only an option that was offered');
});

// Codex audit GH-I4: what an item carries is checked against the shape published for its type, on
// the message itself, not only by a separate table.
test('an item message carries exactly the data published for its type', () => {
  const item = (itemType, data) => ({ gek: 1, type: 'item', itemId: 'i1', itemType, prompt: 'A fixture.', data, tryNumber: 1 });
  const options = [{ id: 'a', label: 'A' }, { id: 'b', label: 'B' }];
  const blocks = { shown: 'digits', pieces: ['tens', 'ones'], caps: { hundreds: 9, tens: 20, ones: 20 } };

  ok(FROM_HOST, item('number-entry', { maxDigits: 3 }));
  ok(FROM_HOST, item('number-entry', { maxDigits: 3, picture: 'three hundreds blocks' }));
  no(FROM_HOST, item('number-entry', {}), /"maxDigits"/);
  no(FROM_HOST, item('number-entry', { maxDigits: 'two' }), /"maxDigits"/);
  no(FROM_HOST, item('number-entry', { maxDigits: 5 }), /"maxDigits"/);
  no(FROM_HOST, item('number-entry', { maxDigits: 2, answer: 42 }), /no field "answer"/);
  no(FROM_HOST, item('number-entry', null), /data/);
  no(FROM_HOST, item('number-entry', [3]), /data/);

  ok(FROM_HOST, item('choose-one', { options }));
  no(FROM_HOST, item('choose-one', {}), /"options"/);
  no(FROM_HOST, item('choose-one', { options: [options[0]] }), /"options"/);
  no(FROM_HOST, item('choose-one', { options: [options[0], { id: 'b', label: 'B', correct: true }] }), /"options"/);
  no(FROM_HOST, item('choose-one', { options, answer: 'a' }), /no field "answer"/);
  no(FROM_HOST, item('choose-one', { options: 'a,b' }), /"options"/);

  ok(FROM_HOST, item('build-number', blocks));
  no(FROM_HOST, item('build-number', { ...blocks, total: 134 }), /no field "total"/);
  no(FROM_HOST, item('build-number', { shown: 'digits', pieces: ['tens'] }), /"caps"/);
  no(FROM_HOST, item('build-number', { ...blocks, pieces: ['thousands'] }), /"pieces"/);
  no(FROM_HOST, item('build-number', { ...blocks, caps: { hundreds: 9, tens: 20 } }), /"caps"/);
  no(FROM_HOST, item('build-number', { ...blocks, shown: 'picture' }), /"shown"/);

  // Data that fits another type does not fit this one.
  no(FROM_HOST, item('number-entry', { options }));
  no(FROM_HOST, item('choose-one', { maxDigits: 3 }));
});
