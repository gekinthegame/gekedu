import test from 'node:test';
import assert from 'node:assert/strict';
import { createDeadlineWatchers, admitSession } from '../../site/js/play-deadlines.js';

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const tick = () => new Promise((resolve) => setImmediate(resolve));

function makeMount(role, actorSessionId = 'sess-1') {
  return {
    actorKey: role === 'operator' ? actorSessionId : `fam-1:${actorSessionId}`,
    actorSessionId,
    sitting: { id: 'sit-1' },
    closed: false,
    idleTimer: null,
    idlePreTimer: null,
    idleUntil: null,
    idleEndsAt: null,
    idleLimitMs: null,
    lastIdleSentAt: -Infinity,
    passTimer: null,
    draftUntil: null,
    lastDraftSentAt: -Infinity,
  };
}

function closeMount(m) {
  m.closed = true;
  clearTimeout(m.idleTimer);
  clearTimeout(m.idlePreTimer);
  clearTimeout(m.passTimer);
}

for (const roleParam of ['parent', 'operator']) {
  test(`L5B-2 (${roleParam}): clears at last confirmed idle deadline when offline without 5s extension`, async () => {
    let t = 1000;
    const events = [];
    const m = makeMount(roleParam);
    try {
      const watchers = createDeadlineWatchers({
        roleParam,
        apiPrefix: `/api/${roleParam}/game-previews`,
        activePath: `/api/${roleParam}/active`,
        signInChangedElsewhere: () => false,
        onSignOut: (target) => { closeMount(target); events.push(['signout', t]); },
        onDraftExpired: (target) => { closeMount(target); events.push(['draft', t]); },
        onLostConnection: (target) => { closeMount(target); events.push(['lost', t]); },
        nowFn: () => t,
        readActor: async () => undefined,
        requestFn: async () => { throw Object.assign(new Error('offline'), { status: 0 }); },
        readStorage: () => null,
        writeStorage: () => {},
      });

      watchers.scheduleIdleTimer(m, { limitMs: 400, leftMs: 120, endsInMs: 5000 }, 1000);
      t = 1130;
      await sleep(160);
      assert.equal(m.closed, true);
      assert.deepEqual(events, [['signout', 1130]]);
    } finally {
      closeMount(m);
    }
  });

  test(`L5B-2 (${roleParam}): clears at idle deadline while session check is stalled and drops late reply`, async () => {
    let t = 2000;
    let releaseActor;
    let actorCalls = 0;
    const events = [];
    const m = makeMount(roleParam);
    try {
      const watchers = createDeadlineWatchers({
        roleParam,
        apiPrefix: `/api/${roleParam}/game-previews`,
        activePath: `/api/${roleParam}/active`,
        signInChangedElsewhere: () => false,
        onSignOut: (target) => { closeMount(target); events.push(['signout', t]); },
        onDraftExpired: (target) => { closeMount(target); events.push(['draft', t]); },
        onLostConnection: (target) => { closeMount(target); events.push(['lost', t]); },
        nowFn: () => t,
        readActor: () => {
          actorCalls += 1;
          return new Promise((resolve) => { releaseActor = resolve; });
        },
        requestFn: async () => ({ sitting: { draftPassLeftMs: 60000 } }),
        readStorage: () => null,
        writeStorage: () => {},
      });

      watchers.scheduleIdleTimer(m, { limitMs: 500, leftMs: 100, endsInMs: 5000 }, 2000);
      const pendingCheck = watchers.checkActorNow(m);
      assert.equal(actorCalls, 1);
      assert.equal(m.closed, false);

      t = 2110;
      await sleep(130);
      assert.equal(m.closed, true);
      assert.deepEqual(events, [['signout', 2110]]);

      releaseActor({
        role: roleParam, sessionId: m.actorSessionId, key: m.actorKey,
        idle: { limitMs: 500, leftMs: 500, endsInMs: 5000 }, sentAt: 2000,
      });
      await pendingCheck;
      assert.equal(m.closed, true);
      assert.equal(events.length, 1);
    } finally {
      closeMount(m);
    }
  });

  test(`L5B-2 (${roleParam}): connected cross-tab renewal extends via pre-probe and UNTIL_KEY, ignoring invalid bounds`, async () => {
    let t = 1000;
    let sharedUntil = null;
    const written = [];
    let probeCalls = 0;
    const events = [];
    const m = makeMount(roleParam, 'sess-live');
    try {
      const watchers = createDeadlineWatchers({
        roleParam,
        apiPrefix: `/api/${roleParam}/game-previews`,
        activePath: `/api/${roleParam}/active`,
        signInChangedElsewhere: () => false,
        onSignOut: (target) => { closeMount(target); events.push(['signout', t]); },
        onDraftExpired: (target) => { closeMount(target); events.push(['draft', t]); },
        onLostConnection: () => {},
        nowFn: () => t,
        readActor: async () => {
          probeCalls += 1;
          if (probeCalls === 1) {
            t += 50;
            return {
              role: roleParam, sessionId: 'sess-live', key: m.actorKey,
              idle: { limitMs: 1000, leftMs: 900, endsInMs: 10000 }, sentAt: 1000,
            };
          }
          return {
            role: roleParam, sessionId: 'sess-live', key: m.actorKey,
            idle: { limitMs: 1000, leftMs: 100, endsInMs: 10000 }, sentAt: t,
          };
        },
        requestFn: async () => ({ sitting: { draftPassLeftMs: 60000 } }),
        readStorage: () => sharedUntil,
        writeStorage: (role, session, until) => { written.push({ role, session, until }); },
      });

      // limitMs=1000 => margin=200, left=500 > 450 => pre-probe fires at ~300ms.
      watchers.scheduleIdleTimer(m, { limitMs: 1000, leftMs: 500, endsInMs: 10000 }, 1000);
      await sleep(380);
      assert.equal(probeCalls >= 1, true);
      assert.equal(m.closed, false);
      assert.equal(m.idleUntil, 1900);
      assert.equal(written.at(-1)?.until, 1900);

      // Valid later renewal from another tab within limitMs from now (1050 + 1000 = 2050).
      sharedUntil = { session: 'sess-live', until: 2020 };
      watchers.learnFromTabs(m);
      assert.equal(m.idleUntil, 2020);

      // Over-limit or wrong-session entries are ignored.
      sharedUntil = { session: 'sess-live', until: 99999 };
      watchers.learnFromTabs(m);
      assert.equal(m.idleUntil, 2020);

      sharedUntil = { session: 'other-sess', until: 2040 };
      watchers.learnFromTabs(m);
      assert.equal(m.idleUntil, 2020);
      assert.equal(events.length, 0);
    } finally {
      closeMount(m);
    }
  });
}

test('L5B-2: counts remaining time from sentAt and rejects out-of-order older replies', () => {
  let t = 5000;
  const events = [];
  const m = makeMount('parent');
  try {
    const watchers = createDeadlineWatchers({
      roleParam: 'parent',
      apiPrefix: '/api/parent/game-previews',
      activePath: '/api/parent/active',
      signInChangedElsewhere: () => false,
      onSignOut: (target) => { closeMount(target); events.push(['signout', t]); },
      onDraftExpired: () => {},
      onLostConnection: () => {},
      nowFn: () => t,
      readActor: async () => null,
      requestFn: async () => ({}),
      readStorage: () => null,
      writeStorage: () => {},
    });

    watchers.scheduleIdleTimer(m, { limitMs: 1000, leftMs: 500, endsInMs: 5000 }, 5100);
    watchers.scheduleIdleTimer(m, { limitMs: 1000, leftMs: 900, endsInMs: 5000 }, 4900);
    assert.equal(m.idleUntil, 5600);

    // Reply sent at 5200 with leftMs=200 arrives after deadline (t=5450 >= 5400): must close at once.
    t = 5450;
    watchers.scheduleIdleTimer(m, { limitMs: 1000, leftMs: 200, endsInMs: 5000 }, 5200);
    assert.equal(m.closed, true);
    assert.deepEqual(events, [['signout', 5450]]);
  } finally {
    closeMount(m);
  }
});

test('L5B-2 (operator): draft deadline expires locally while GET stalls and drops late reply', async () => {
  let t = 1000;
  let releaseGet;
  const events = [];
  const m = makeMount('operator');
  try {
    const watchers = createDeadlineWatchers({
      roleParam: 'operator',
      apiPrefix: '/api/operator/game-previews',
      activePath: '/api/operator/active',
      signInChangedElsewhere: () => false,
      onSignOut: (target) => { closeMount(target); events.push(['signout', t]); },
      onDraftExpired: (target) => { closeMount(target); events.push(['draft', t]); },
      onLostConnection: () => {},
      nowFn: () => t,
      readActor: async () => ({
        role: 'operator', sessionId: m.actorSessionId, key: m.actorKey,
        idle: { limitMs: 10000, leftMs: 10000, endsInMs: 50000 }, sentAt: t,
      }),
      requestFn: () => new Promise((resolve) => { releaseGet = resolve; }),
      readStorage: () => null,
      writeStorage: () => {},
    });

    watchers.scheduleIdleTimer(m, { limitMs: 10000, leftMs: 10000, endsInMs: 50000 }, 1000);
    watchers.scheduleDraftTimer(m, 100, 1000);
    const pendingDraft = watchers.checkActorNow(m);
    await tick();
    assert.equal(typeof releaseGet, 'function');

    t = 1120;
    await sleep(140);
    assert.equal(m.closed, true);
    assert.deepEqual(events, [['draft', 1120]]);

    releaseGet({ sitting: { draftPassLeftMs: 5000 } });
    await pendingDraft;
    assert.equal(events.length, 1);
  } finally {
    closeMount(m);
  }
});

test('L5B-2 (operator): draft deadline expires locally when offline and rejects out-of-order draft replies', async () => {
  let t = 3000;
  const events = [];
  const m = makeMount('operator');
  try {
    const watchers = createDeadlineWatchers({
      roleParam: 'operator',
      apiPrefix: '/api/operator/game-previews',
      activePath: '/api/operator/active',
      signInChangedElsewhere: () => false,
      onSignOut: (target) => { closeMount(target); events.push(['signout', t]); },
      onDraftExpired: (target) => { closeMount(target); events.push(['draft', t]); },
      onLostConnection: () => {},
      nowFn: () => t,
      readActor: async () => ({
        role: 'operator', sessionId: m.actorSessionId, key: m.actorKey,
        idle: { limitMs: 10000, leftMs: 10000, endsInMs: 50000 }, sentAt: t,
      }),
      requestFn: async () => { throw Object.assign(new Error('offline'), { status: 0 }); },
      readStorage: () => null,
      writeStorage: () => {},
    });

    watchers.scheduleIdleTimer(m, { limitMs: 1000, leftMs: 1000, endsInMs: 5000 }, 3000);
    watchers.scheduleDraftTimer(m, 120, 3000);
    // Out-of-order older draft reply must be ignored.
    watchers.scheduleDraftTimer(m, 9000, 2900);
    assert.equal(m.draftUntil, 3120);

    // Offline GET failure must not extend draftUntil.
    await watchers.checkActorNow(m);
    assert.equal(m.draftUntil, 3120);
    assert.equal(m.closed, false);

    t = 3130;
    await sleep(160);
    assert.equal(m.closed, true);
    assert.deepEqual(events, [['draft', 3130]]);
  } finally {
    closeMount(m);
  }
});

for (const roleParam of ['parent', 'operator']) {
  test(`L5B-2 (${roleParam}): idle expiry marks cleared-session lock before sign-out; draft expiry does not`, () => {
    let t = 1000;
    const order = [];
    const mIdle = makeMount(roleParam, 'sess-idle');
    const mDraft = makeMount(roleParam, 'sess-draft');
    try {
      const watchers = createDeadlineWatchers({
        roleParam,
        apiPrefix: `/api/${roleParam}/game-previews`,
        activePath: `/api/${roleParam}/active`,
        signInChangedElsewhere: () => false,
        onSignOut: (target) => { closeMount(target); order.push(['signout', target.actorSessionId]); },
        onDraftExpired: (target) => { closeMount(target); order.push(['draft', target.actorSessionId]); },
        onLostConnection: () => {},
        nowFn: () => t,
        readActor: async () => null,
        requestFn: async () => ({}),
        readStorage: () => null,
        writeStorage: () => {},
        markClearedFn: (role, sid) => { order.push(['mark', role, sid]); },
        reopenClearedFn: () => {},
      });

      watchers.scheduleIdleTimer(mIdle, { limitMs: 500, leftMs: 100, endsInMs: 5000 }, 1000);
      t = 1110;
      assert.equal(watchers.enforceDeadlines(mIdle), false);
      assert.deepEqual(order, [['mark', roleParam, 'sess-idle'], ['signout', 'sess-idle']]);

      if (roleParam === 'operator') {
        order.length = 0;
        watchers.scheduleIdleTimer(mDraft, { limitMs: 5000, leftMs: 5000, endsInMs: 10000 }, 1110);
        watchers.scheduleDraftTimer(mDraft, 50, 1110);
        t = 1170;
        assert.equal(watchers.enforceDeadlines(mDraft), false);
        assert.deepEqual(order, [['draft', 'sess-draft']]);
      }
    } finally {
      closeMount(mIdle);
      closeMount(mDraft);
    }
  });

  test(`L5B-2 (${roleParam}): admitSession respects cleared lock, active tab Web Lock, reopen race, and offline logout`, async () => {
    const ended = [];
    let cleared = null;
    let shown = false;
    let liftDuringCheck = false;
    let offline = false;

    const opts = {
      checkCleared: (_role, sid) => cleared === sid,
      shownElsewhere: async () => {
        if (liftDuringCheck) cleared = null;
        return shown;
      },
      endSession: async (role, sid) => {
        if (offline) throw new Error('offline');
        ended.push([role, sid]);
      },
    };

    assert.equal(await admitSession(roleParam, 'sess-1', opts), 'open');

    // Cleared for an older session never blocks a newer session.
    cleared = 'sess-old';
    assert.equal(await admitSession(roleParam, 'sess-new', opts), 'open');

    // Cleared and shown in another active tab -> passkey without ending server session.
    cleared = 'sess-1';
    shown = true;
    assert.equal(await admitSession(roleParam, 'sess-1', opts), 'passkey');
    assert.equal(ended.length, 0);

    // Cleared and no other tab holds lock -> ends exact session and retries.
    shown = false;
    assert.equal(await admitSession(roleParam, 'sess-1', opts), 'again');
    assert.deepEqual(ended, [[roleParam, 'sess-1']]);

    // Lock lifted while checking -> returns again without ending session.
    liftDuringCheck = true;
    assert.equal(await admitSession(roleParam, 'sess-1', opts), 'again');
    assert.equal(ended.length, 1);

    // Offline logout failure -> stays blocked.
    liftDuringCheck = false;
    cleared = 'sess-1';
    offline = true;
    assert.equal(await admitSession(roleParam, 'sess-1', opts), 'blocked');
  });

  test(`L5B-2 (${roleParam}): active heartbeat reopens cleared lock only while mount is live`, async () => {
    let t = 1000;
    let releaseBeat;
    const reopened = [];
    const m = makeMount(roleParam, 'sess-live');
    try {
      const watchers = createDeadlineWatchers({
        roleParam,
        apiPrefix: `/api/${roleParam}/game-previews`,
        activePath: `/api/${roleParam}/active`,
        signInChangedElsewhere: () => false,
        onSignOut: (target) => { closeMount(target); },
        onDraftExpired: () => {},
        onLostConnection: () => {},
        nowFn: () => t,
        readActor: async () => null,
        requestFn: () => new Promise((resolve) => { releaseBeat = resolve; }),
        readStorage: () => null,
        writeStorage: () => {},
        markClearedFn: () => {},
        reopenClearedFn: (role, sid) => { reopened.push([role, sid]); },
      });

      watchers.scheduleIdleTimer(m, { limitMs: 1000, leftMs: 500, endsInMs: 5000 }, 1000);
      watchers.heartbeat(m);
      await tick();
      releaseBeat({ ok: true, idle: { limitMs: 1000, leftMs: 1000, endsInMs: 5000 } });
      await tick();
      assert.deepEqual(reopened, [[roleParam, 'sess-live']]);

      // Late heartbeat reply arriving after mount expired/closed must NOT reopen lock.
      reopened.length = 0;
      watchers.heartbeat(m);
      await tick();
      t = 2500;
      assert.equal(watchers.enforceDeadlines(m), false);
      releaseBeat({ ok: true, idle: { limitMs: 1000, leftMs: 1000, endsInMs: 5000 } });
      await tick();
      assert.deepEqual(reopened, []);
    } finally {
      closeMount(m);
    }
  });
}
