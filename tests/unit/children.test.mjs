// Learning records are each child's own (docs/FAMILY_TRACK.md checks X3 and X4, over several days).
//
// One child goes all the way: lesson, two passed checks on two days, mastery, a review. A sibling
// and a child of another family, on the same database, must be exactly where they started: nothing
// of the first child's shows in their lesson state, their parent's record, or their limits. Then
// each of them does some work of their own, and the first child's record must not move either.
// The handler is called directly so the test can move the clock.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { memoryDatabase } from '../helpers/direct.mjs';
import { directFamily, lessonCalls, PACK, DAY, LESSON_STEPS } from '../helpers/lesson-family.mjs';
import { studentLogin, parentLogin } from '../helpers/client.mjs';

const lessonOf = async (who) => (await who.get('/api/student/today')).json.lessons.find((l) => l.packId === PACK);
const summary = (l) => ({
  mastered: l.mastered, passDays: l.passDays, open: l.open?.stage ?? null, setAside: l.setAside.map((s) => s.stage),
  steps: l.lesson.steps.map((s) => [s.stage, s.timesDone, s.state]), optional: l.lesson.optional,
  check: [l.check.kind, l.check.action, l.check.triesToday ?? null, l.check.reason ?? null], action: [l.action, l.stage ?? null],
});
const FRESH = {
  mastered: false, passDays: 0, open: null, setAside: [],
  steps: [['learn', 0, 'not-done'], ['guided', 0, 'not-done'], ['practice', 0, 'not-done']], optional: false,
  check: ['mastery', 'start', 0, null], action: ['start', 'learn'],
};
const recordOf = async (parent, child) => {
  const r = (await parent.get(`/api/parent/learning?child=${child}`)).json;
  return { sessions: r.sessions.length, log: r.activityLog.length, lesson: r.lessons.map((l) => [l.passDays, l.mastered, l.masteredDay, l.review?.dueDay ?? null, l.passDayList.length]) };
};

test('X3, X4: one child reaching mastery and review changes nothing for a sibling or for another family, and the reverse', async () => {
  const db = memoryDatabase();
  try {
    const clock = { t: Date.parse('2026-12-01T15:00:00Z') };
    const A = await directFamily(db, clock, { children: ['Firstchild', 'Sibling'] });
    const B = await directFamily(db, clock, { children: ['Otherfamily'] });
    const [first, sibling] = A.children;
    const other = B.children[0];
    // Each child has their own client. (One child at a time per computer, so the sibling gets a second one.)
    const desk = A.parent;
    const second = new desk.constructor(db, clock);
    assert.equal((await parentLogin(second, A.passkey)).status, 200);
    assert.equal((await second.post('/api/parent/devices/approve', { label: 'Second computer' })).status, 200);
    const sib = new desk.constructor(db, clock);
    sib.cookies.set('gek_d', second.cookies.get('gek_d'));
    sib.childId = sibling;
    assert.equal((await studentLogin(sib, sibling)).status, 200);
    const signInAll = async () => {
      await A.signIn();
      await B.signIn();
      assert.equal((await studentLogin(sib, sibling)).status, 200);
    };
    const untouched = async (when) => {
      assert.deepEqual(summary(await lessonOf(sib)), FRESH, `the sibling, ${when}`);
      assert.deepEqual(summary(await lessonOf(B.student)), FRESH, `the other family's child, ${when}`);
      assert.deepEqual(await recordOf(A.parent, sibling), { sessions: 0, log: 0, lesson: [[0, false, null, null, 0]] }, `the sibling's record, ${when}`);
      assert.deepEqual(await recordOf(B.parent, other), { sessions: 0, log: 0, lesson: [[0, false, null, null, 0]] }, `the other family's record, ${when}`);
    };

    // Day 1: the first child does the whole lesson and passes a check.
    for (const stage of LESSON_STEPS) await A.play(stage);
    assert.deepEqual([(await A.play('mastery')).done.counted], [true]);
    await untouched('after a first passed check');
    // Day 2: a second pass. Mastered; a review is scheduled.
    clock.t += DAY; await signInAll();
    assert.deepEqual([(await A.play('mastery')).done.counted], [true]);
    assert.equal((await lessonOf(A.student)).mastered, true);
    await untouched('after mastery');
    // Day 3: the review is due and is passed. A step is repeated, another is left open, a check is set aside.
    clock.t += DAY; await signInAll();
    assert.deepEqual([(await lessonOf(A.student)).check.kind, (await lessonOf(A.student)).check.action], ['review', 'start']);
    assert.equal((await A.play('review')).done.passed, true);
    await A.play('learn');
    const openPractice = await A.start('practice');
    await A.answerAll(openPractice.json.session.id, { finish: false, only: 3 });
    await untouched('after a review and more work');
    const firstRecord = JSON.stringify([await recordOf(A.parent, first), summary(await lessonOf(A.student)), (await A.parent.get(`/api/parent/learning?child=${first}`)).json]);

    // Now the others work, on the same day, using the same lesson.
    const sibCalls = lessonCalls({ parent: A.parent, student: sib });
    const otherCalls = lessonCalls({ parent: B.parent, student: B.student });
    // The sibling tries the check twice and fails both: their own daily limit, nobody else's.
    for (let i = 0; i < 2; i += 1) assert.equal((await sibCalls.play('mastery', { wrongCount: 10 })).done.passed, false);
    const third = await sibCalls.start('mastery');
    assert.deepEqual([third.status, third.json.next.check.reason], [409, 'tries-used-today']);
    // The other family's child passes once, then leaves a step open and sets it aside for another.
    assert.deepEqual([(await otherCalls.play('mastery')).done.counted], [true]);
    const open = await otherCalls.start('learn');
    await otherCalls.answerAll(open.json.session.id, { finish: false, only: 1 });
    assert.equal((await otherCalls.start('guided', { setAside: open.json.session.id })).status, 200);

    assert.deepEqual(summary(await lessonOf(sib)), { ...FRESH, check: ['mastery', 'wait', 2, 'tries-used-today'], action: ['start', 'learn'], steps: FRESH.steps });
    const otherNow = summary(await lessonOf(B.student));
    assert.deepEqual([otherNow.mastered, otherNow.passDays, otherNow.open, otherNow.setAside, otherNow.optional, otherNow.check], [false, 1, 'guided', ['learn'], true, ['mastery', 'wait', 1, 'next-check-another-day']]);
    assert.deepEqual(await recordOf(A.parent, sibling), { sessions: 2, log: 2, lesson: [[0, false, null, null, 0]] });
    assert.deepEqual(await recordOf(B.parent, other), { sessions: 3, log: 1, lesson: [[1, false, null, null, 1]] });
    // And the first child's record did not move at all.
    assert.equal(JSON.stringify([await recordOf(A.parent, first), summary(await lessonOf(A.student)), (await A.parent.get(`/api/parent/learning?child=${first}`)).json]), firstRecord);

    // Next day: each child's schedule is their own. The other family's child can pass again and is
    // then mastered with their own review date; the sibling has two fresh tries; the first child's
    // next review is still on the date their own passed review set.
    clock.t += DAY; await signInAll();
    const firstReview = (await A.parent.get(`/api/parent/learning?child=${first}`)).json.lessons[0].review;
    // (Their open practice is set aside for the check, as the page would do.)
    const theirOpen = (await lessonOf(B.student)).open.sessionId;
    assert.deepEqual([(await otherCalls.play('mastery', {}, { setAside: theirOpen })).done.counted, (await lessonOf(B.student)).mastered], [true, true]);
    assert.deepEqual([(await lessonOf(sib)).check.triesToday, (await lessonOf(sib)).check.action], [0, 'start']);
    assert.deepEqual((await A.parent.get(`/api/parent/learning?child=${first}`)).json.lessons[0].review, firstReview);
    assert.notEqual((await B.parent.get(`/api/parent/learning?child=${other}`)).json.lessons[0].review.dueDay, firstReview.dueDay);
    assert.equal((await lessonOf(sib)).mastered, false);
    // The first child's open practice is still theirs, where they left it.
    const mine = await lessonOf(A.student);
    assert.deepEqual([mine.open.stage, mine.open.answers, mine.open.sessionId], ['practice', 3, openPractice.json.session.id]);
    // Retiring family B's copy of the lesson reports B's unfinished work only.
    const packs = (await B.parent.get('/api/parent/packs')).json.packs;
    const retired = await B.parent.post(`/api/parent/packs/${encodeURIComponent(PACK)}/${packs[0].version}/retire`, {});
    assert.deepEqual([retired.status, retired.json.sessionsStillOpen], [200, 2], "family B's two unfinished steps, and not family A's one");
  } finally { db.close(); }
});
