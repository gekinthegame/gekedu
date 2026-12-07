// The parent's view of what one child did: lessons, sittings and the activity log.
import { HttpError } from './http.js';
import { materializeStage } from './packs.js';
import { STAGE_LABEL, packOf } from './library.js';
import { first, all, packRow, packIdsFor, today, stateOf, sessionRow } from './learning-base.js';
import { lessonState } from './learning-state.js';

async function learningRecord(c) {
  const lessons = [];
  for (const packId of await packIdsFor(c)) {
    lessons.push({
      ...(await lessonState(c, packId)),
      passDayList: (await all(c.q, 'SELECT school_day, percent FROM mastery_day WHERE child_id = @child AND standard = ? ORDER BY school_day', packId)).map((r) => ({ day: r.school_day, percent: r.percent })),
      masteredDay: (await first(c.q, 'SELECT mastered_day FROM mastery WHERE child_id = @child AND standard = ?', packId))?.mastered_day ?? null,
      review: await first(c.q, 'SELECT due_day AS dueDay, step FROM review_schedule WHERE child_id = @child AND standard = ?', packId),
    });
  }
  const sessions = await all(c.q,
    `SELECT s.id, s.pack_id AS packId, s.pack_version AS packVersion, s.stage, s.status, s.started_at AS startedAt, s.completed_at AS completedAt,
              s.school_day AS schoolDay, s.started_day AS startedDay, s.set_aside AS setAside, s.required, s.first_try_correct AS firstTryCorrect, s.percent, s.passed, s.counted,
              (SELECT COUNT(*) FROM attempt a WHERE a.child_id = s.child_id AND a.session_id = s.id) AS attempts
       FROM learning_session s WHERE s.child_id = @child ORDER BY s.started_at DESC, s.rowid DESC LIMIT 200`,
  );
  const activityLog = await all(c.q,
    `SELECT school_day AS schoolDay, standard, title, stage, summary, minutes, pack_version AS packVersion, session_id AS sessionId, created_at AS createdAt
       FROM activity_log WHERE child_id = @child ORDER BY id DESC LIMIT 300`,
  );
  return { today: today(c), lessons, sessions, activityLog };
}

async function sitting(c) {
  const s = await sessionRow(c, c.params.id);
  if (!s) throw new HttpError(404, 'not_found');
  const pack = packOf(await packRow(c, s.pack_id, s.pack_version));
  const list = materializeStage(pack, s.stage, s.seed);
  const items = Object.fromEntries(list.map((item) => [item.id, item]));
  const attempts = await all(c.q, 'SELECT * FROM attempt WHERE child_id = @child AND session_id = ? ORDER BY received_at, rowid', s.id);
  const expected = (item) => (item.type === 'choice' ? item.options[item.answer.index] : item.type === 'number-entry' ? String(item.answer.equals) : null);
  return {
    // Every question of this sitting, in order, with the approved answer. Parent only.
    items: list.map((item) => ({ itemId: item.id, type: item.type, prompt: item.prompt, expected: expected(item), answer: item.answer ?? null, options: item.options ?? null })),
    session: {
      id: s.id, packId: s.pack_id, packVersion: s.pack_version, packSha256: s.pack_sha256, title: pack.title, stage: s.stage,
      stageLabel: STAGE_LABEL[s.stage], status: s.status, state: stateOf(s), startedAt: s.started_at, completedAt: s.completed_at, schoolDay: s.school_day,
      required: s.required, firstTryCorrect: s.first_try_correct, percent: s.percent, passed: s.passed, counted: s.counted,
    },
    attempts: attempts.map((a) => {
      const item = items[a.item_id];
      const answer = JSON.parse(a.answer);
      const shown = (value) => (item.type === 'choice' ? item.options[value.index] : item.type === 'number-entry' ? String(value.value ?? value.equals) : 'viewed');
      return {
        attemptId: a.id, itemId: a.item_id, prompt: item.prompt, tryNumber: a.try_number, given: shown(answer),
        expected: item.type === 'explain' ? null : shown(item.answer), correct: a.correct === 1, scoreBearing: a.score_bearing === 1,
        assisted: a.assisted === 1, receivedAt: a.received_at, clientAt: a.client_at,
      };
    }),
  };
}

export function registerParentRecord(route, PARENT) {
  route('GET', '/api/parent/learning', PARENT, learningRecord);
  route('GET', '/api/parent/learning/sessions/:id', PARENT, sitting);
}
