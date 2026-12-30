// AG-11 DS-6: consistent versioned family data export (`GET /api/parent/export`).
// Runs inside a single atomic database batch so concurrent child/parent writes never produce
// a torn snapshot, and includes only explicit parent-visible domain fields (no secrets, hashes,
// tokens, Stripe identifiers, internal tombstones, cleared drafts, audit logs, or previews).
import { hasAccess } from './billing-state.js';
import { HttpError } from './http.js';
import { scoped, shared } from './scope.js';

const tryJson = (raw) => {
  if (raw === null || raw === undefined) return null;
  try { return JSON.parse(raw); } catch { return raw; }
};

function groupApprovals(rows) {
  const byReq = new Map();
  for (const r of rows) {
    let entry = byReq.get(r.request_id);
    if (!entry) {
      entry = { createdAt: r.created_at, pairs: [] };
      byReq.set(r.request_id, entry);
    }
    entry.pairs.push({ childId: r.child_id, packId: r.pack_id, version: r.version, sha256: r.sha256 });
  }
  return [...byReq.values()];
}

function buildQueries(q, s) {
  return [
    q.stmt('SELECT id, origin, created_at FROM family WHERE id = @family'),
    s.stmt('SELECT zone FROM record_zone WHERE id = 1'),
    q.stmt('SELECT created_at, recovery_created_at, recovery_hash IS NOT NULL AS has_code FROM parent WHERE family_id = @family'),
    q.stmt("SELECT COUNT(*) AS n FROM passkey WHERE family_id = @family AND owner = 'family'"),
    q.stmt('SELECT label, approved_at, last_seen_at FROM device WHERE family_id = @family ORDER BY approved_at, rowid'),
    q.stmt('SELECT id, display_name, created_at FROM child WHERE family_id = @family ORDER BY created_at, rowid'),
    q.stmt('SELECT pack_id, version, standard, title, state, content, sha256, library_sha256, imported_at, approved_at, retired_at FROM pack_version WHERE family_id = @family ORDER BY pack_id, version'),
    q.stmt('SELECT child_id, pack_id, version, state, approved_at, changed_at FROM child_lesson WHERE family_id = @family ORDER BY child_id, pack_id, version'),
    q.stmt(
      `SELECT cl.child_id, cl.lesson_id, cl.version, l.title, cl.sha256, cl.state, cl.approved_at, cl.changed_at,
              cg.game_id, cg.game_version, cg.manifest_sha256
         FROM child_library_lesson cl
         JOIN library_lesson l ON l.lesson_id = cl.lesson_id AND l.version = cl.version
         LEFT JOIN child_lesson_game cg ON cg.family_id = cl.family_id AND cg.child_id = cl.child_id
           AND cg.lesson_id = cl.lesson_id AND cg.lesson_version = cl.version
        WHERE cl.family_id = @family ORDER BY cl.child_id, cl.lesson_id, cl.version`,
    ),
    q.stmt(
      `SELECT ar.id AS request_id, ar.created_at, ap.child_id, ap.pack_id, ap.version, ap.sha256
         FROM approval_request ar
         JOIN approval_request_pair ap ON ap.family_id = ar.family_id AND ap.request_id = ar.id
        WHERE ar.family_id = @family ORDER BY ar.created_at, ar.id, ap.child_id, ap.pack_id, ap.version`,
    ),
    q.stmt(
      `SELECT id, child_id, pack_id, pack_version, standard, stage, required, status, started_at, completed_at,
              school_day, started_day, first_try_correct, percent, passed, counted, set_aside
         FROM learning_session WHERE family_id = @family ORDER BY started_at, id`,
    ),
    q.stmt('SELECT id, child_id, session_id, item_id, try_number, answer, client_at, received_at, correct, assisted, score_bearing FROM attempt WHERE family_id = @family ORDER BY received_at, id'),
    q.stmt('SELECT child_id, pack_id, from_session, to_session, created_at FROM session_switch WHERE family_id = @family ORDER BY created_at, id'),
    q.stmt('SELECT child_id, pack_id, created_at FROM session_switch_refused WHERE family_id = @family ORDER BY created_at, id'),
    q.stmt('SELECT child_id, standard, mastered_at, mastered_day, session_id FROM mastery WHERE family_id = @family ORDER BY child_id, mastered_at, standard'),
    q.stmt('SELECT child_id, standard, school_day, session_id, percent FROM mastery_day WHERE family_id = @family ORDER BY child_id, school_day, standard'),
    q.stmt('SELECT child_id, standard, due_day, step, updated_at, last_session_id FROM review_schedule WHERE family_id = @family ORDER BY child_id, standard'),
    q.stmt('SELECT child_id, session_id, school_day, standard, pack_id, pack_version, title, stage, summary, minutes, created_at FROM activity_log WHERE family_id = @family ORDER BY id'),
    q.stmt('SELECT id, child_id, lesson_id, version, sha256, question_id, try_number, answer, result, detail, client_at, received_at FROM worksheet_try WHERE family_id = @family ORDER BY received_at, id'),
    q.stmt('SELECT child_id, lesson_id, version, question_id, value, revision, saved_at FROM worksheet_draft WHERE family_id = @family AND value IS NOT NULL ORDER BY child_id, lesson_id, version, question_id'),
    q.stmt('SELECT id, child_id, day, kind, title, subject, minutes, readings, note, lesson_id, version, revision, created_at, changed_at FROM record_entry WHERE family_id = @family AND removed_at IS NULL ORDER BY day, created_at, id'),
    q.stmt('SELECT free_access, status, paid_until, ends_at FROM family_billing WHERE family_id = @family'),
    q.stmt(
      `SELECT s.id, s.child_id, s.lesson_id, s.lesson_version, s.stage_name, s.mode,
              s.game_id, s.game_version, g.title AS game_title, g.state AS game_state,
              s.theme_id, s.theme_version, s.finished, s.created_at, s.completed_at, s.ended_at
         FROM child_game_sitting s
         JOIN library_game g ON g.game_id = s.game_id AND g.version = s.game_version
        WHERE s.family_id = @family ORDER BY s.child_id, s.created_at, s.id`,
    ),
    q.stmt(
      `SELECT sitting_id, idx, item_id, identity, role, item_type, prompt, data_json, no_clock
         FROM child_game_item
        WHERE family_id = @family ORDER BY sitting_id, idx`,
    ),
    q.stmt(
      `SELECT sitting_id, item_id, created_at
         FROM child_game_hint
        WHERE family_id = @family ORDER BY sitting_id, item_id`,
    ),
    q.stmt(
      `SELECT id, sitting_id, item_id, try_number, value_json, correct, done, scored, assisted, worked_json, created_at
         FROM child_game_try
        WHERE family_id = @family ORDER BY sitting_id, item_id, try_number`,
    ),
    q.stmt('SELECT child_id, lesson_id, version, sha256, story_id, kind, round, scene_index, done, times_finished, finished_at, started_at, updated_at FROM story_progress WHERE family_id = @family ORDER BY child_id, lesson_id, version, story_id'),
    q.stmt('SELECT child_id, lesson_id, version, sha256, story_id, scene_id, kind, tries, misses, last_result, first_at, last_at FROM story_scene_tries WHERE family_id = @family ORDER BY child_id, lesson_id, version, story_id, scene_id'),
  ];
}

function shapeGameSittings(sitR, itemR, hintR, tryR) {
  const hintsByKey = new Map(hintR.map((h) => [`${h.sitting_id}\0${h.item_id}`, h.created_at]));
  const triesByKey = new Map();
  for (const t of tryR) {
    const k = `${t.sitting_id}\0${t.item_id}`;
    if (!triesByKey.has(k)) triesByKey.set(k, []);
    triesByKey.get(k).push({
      id: t.id,
      tryNumber: t.try_number,
      value: tryJson(t.value_json),
      correct: t.correct === 1,
      done: t.done === 1,
      scored: t.scored === 1,
      assisted: t.assisted === 1,
      worked: t.worked_json ? tryJson(t.worked_json) : null,
      at: t.created_at,
    });
  }
  const itemsBySitting = new Map();
  for (const it of itemR) {
    const k = `${it.sitting_id}\0${it.item_id}`;
    if (!itemsBySitting.has(it.sitting_id)) itemsBySitting.set(it.sitting_id, []);
    const hintAt = hintsByKey.get(k) ?? null;
    itemsBySitting.get(it.sitting_id).push({
      idx: it.idx,
      itemId: it.item_id,
      identity: it.identity,
      role: it.role,
      itemType: it.item_type,
      prompt: it.prompt,
      data: tryJson(it.data_json),
      noClock: it.no_clock === 1,
      hintUsed: hintAt !== null,
      hintUsedAt: hintAt,
      tries: triesByKey.get(k) ?? [],
    });
  }
  return sitR.map((s) => ({
    id: s.id,
    childId: s.child_id,
    lessonId: s.lesson_id,
    lessonVersion: s.lesson_version,
    stageName: s.stage_name,
    mode: s.mode,
    gameId: s.game_id,
    gameVersion: s.game_version,
    gameTitle: s.game_title,
    gameWithdrawn: s.game_state === 'withdrawn',
    themeId: s.theme_id,
    themeVersion: s.theme_version,
    finished: s.finished === 1,
    createdAt: s.created_at,
    completedAt: s.completed_at,
    endedAt: s.ended_at,
    items: itemsBySitting.get(s.id) ?? [],
  }));
}

function shapeExport(c, results) {
  const [
    famR, zoneR, parR, keyCountR, devR, childR, packR, clR, cllR, appR,
    sessR, attR, swAppR, swRefR, mastR, mdayR, revR, actR, wtryR, wdraftR, recR, billR,
    gsitR, gitemR, ghintR, gtryR, splaceR, striesR,
  ] = results.map((r) => r.results);
  const family = famR[0];
  if (!family) throw new HttpError(404, 'not_found');
  const parent = parR[0];
  const billingRow = billR[0] ?? null;
  const sessionSwitches = [
    ...swAppR.map((r) => ({ childId: r.child_id, packId: r.pack_id, fromSessionId: r.from_session, toSessionId: r.to_session, createdAt: r.created_at, outcome: 'applied' })),
    ...swRefR.map((r) => ({ childId: r.child_id, packId: r.pack_id, createdAt: r.created_at, outcome: 'refused' })),
  ].sort((a, b) => a.createdAt - b.createdAt);

  return {
    schemaVersion: 1,
    exportedAt: c.now,
    recordTimeZone: zoneR[0]?.zone ?? c.config.schoolTz,
    family: { id: family.id, origin: family.origin, createdAt: family.created_at },
    parent: { createdAt: parent.created_at, passkeyCount: keyCountR[0].n, recoveryCreatedAt: parent.recovery_created_at, hasRecoveryCode: Boolean(parent.has_code) },
    devices: devR.map((d) => ({ label: d.label, approvedAt: d.approved_at, lastSeenAt: d.last_seen_at })),
    children: childR.map((k) => ({ id: k.id, displayName: k.display_name, createdAt: k.created_at })),
    packs: packR.map((p) => ({
      packId: p.pack_id, version: p.version, standard: p.standard, title: p.title, state: p.state, sha256: p.sha256,
      importedAt: p.imported_at, approvedAt: p.approved_at, retiredAt: p.retired_at,
      ...(p.library_sha256 === null && p.content !== null ? { content: p.content } : {}),
    })),
    childLessons: clR.map((r) => ({ childId: r.child_id, packId: r.pack_id, version: r.version, state: r.state, approvedAt: r.approved_at, changedAt: r.changed_at })),
    childLibraryLessons: cllR.map((r) => ({
      childId: r.child_id, lessonId: r.lesson_id, version: r.version, title: r.title, sha256: r.sha256, state: r.state, approvedAt: r.approved_at, changedAt: r.changed_at,
      game: r.game_id ? { gameId: r.game_id, gameVersion: r.game_version, manifestSha256: r.manifest_sha256 } : null,
    })),
    approvals: groupApprovals(appR),
    learningSessions: sessR.map((r) => ({
      id: r.id, childId: r.child_id, packId: r.pack_id, packVersion: r.pack_version, standard: r.standard, stage: r.stage,
      required: r.required, status: r.status, startedAt: r.started_at, completedAt: r.completed_at, schoolDay: r.school_day, startedDay: r.started_day,
      firstTryCorrect: r.first_try_correct, percent: r.percent,
      passed: r.passed === null ? null : r.passed === 1, counted: r.counted === null ? null : r.counted === 1, setAside: r.set_aside === 1,
    })),
    attempts: attR.map((r) => ({
      id: r.id, childId: r.child_id, sessionId: r.session_id, itemId: r.item_id, tryNumber: r.try_number,
      answer: tryJson(r.answer), clientAt: r.client_at, receivedAt: r.received_at,
      correct: r.correct === 1, assisted: r.assisted === 1, scoreBearing: r.score_bearing === 1,
    })),
    sessionSwitches,
    mastery: mastR.map((r) => ({ childId: r.child_id, standard: r.standard, masteredAt: r.mastered_at, masteredDay: r.mastered_day, sessionId: r.session_id })),
    masteryDays: mdayR.map((r) => ({ childId: r.child_id, standard: r.standard, schoolDay: r.school_day, sessionId: r.session_id, percent: r.percent })),
    reviewSchedule: revR.map((r) => ({ childId: r.child_id, standard: r.standard, dueDay: r.due_day, step: r.step, updatedAt: r.updated_at, lastSessionId: r.last_session_id })),
    activityLog: actR.map((r) => ({
      childId: r.child_id, sessionId: r.session_id, schoolDay: r.school_day, standard: r.standard,
      packId: r.pack_id, packVersion: r.pack_version, title: r.title, stage: r.stage, summary: r.summary, minutes: r.minutes, createdAt: r.created_at,
    })),
    worksheetTries: wtryR.map((r) => ({
      id: r.id, childId: r.child_id, lessonId: r.lesson_id, version: r.version, sha256: r.sha256,
      questionId: r.question_id, tryNumber: r.try_number, answer: tryJson(r.answer), result: r.result,
      feedback: r.detail ? tryJson(r.detail) : null, clientAt: r.client_at, receivedAt: r.received_at,
    })),
    worksheetDrafts: wdraftR.map((r) => ({
      childId: r.child_id, lessonId: r.lesson_id, version: r.version, questionId: r.question_id,
      value: tryJson(r.value), revision: r.revision, savedAt: r.saved_at,
    })),
    learningRecord: recR.map((r) => ({
      id: r.id, childId: r.child_id, day: r.day, kind: r.kind, title: r.title, subject: r.subject, minutes: r.minutes,
      readings: tryJson(r.readings), note: r.note, lessonId: r.lesson_id, version: r.version, revision: r.revision, createdAt: r.created_at, changedAt: r.changed_at,
    })),
    gameSittings: shapeGameSittings(gsitR, gitemR, ghintR, gtryR),
    // Lesson Format 2 stories: the child's place in each, and a count of tries for each scene. No answer is kept.
    storyProgress: splaceR.map((r) => ({
      childId: r.child_id, lessonId: r.lesson_id, version: r.version, sha256: r.sha256, storyId: r.story_id, kind: r.kind,
      timesThrough: r.round, sceneIndex: r.scene_index, done: r.done === 1, timesFinished: r.times_finished, finishedAt: r.finished_at, startedAt: r.started_at, updatedAt: r.updated_at,
    })),
    storySceneTries: striesR.map((r) => ({
      childId: r.child_id, lessonId: r.lesson_id, version: r.version, sha256: r.sha256, storyId: r.story_id, sceneId: r.scene_id, kind: r.kind,
      tries: r.tries, misses: r.misses, lastResult: r.last_result, firstAt: r.first_at, lastAt: r.last_at,
    })),
    billing: {
      access: hasAccess(c, billingRow),
      freeAccess: billingRow?.free_access === 1,
      status: billingRow?.status ?? null,
      paidUntil: billingRow?.paid_until ?? null,
      endsAt: billingRow?.ends_at ?? null,
    },
  };
}

export async function exportFamilyData(c) {
  const q = scoped(c.db, { familyId: c.session.familyId });
  const results = await q.batch(buildQueries(q, shared(c.db)));
  const payload = shapeExport(c, results);
  const datePart = new Date(c.now).toISOString().slice(0, 10);
  return {
    __raw: true,
    status: 200,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'content-disposition': `attachment; filename="gek-family-export-${datePart}.json"`,
    },
    body: JSON.stringify(payload, null, 2),
  };
}

export function registerDataExport({ route, PARENT }) {
  route('GET', '/api/parent/export', PARENT, exportFamilyData);
}
