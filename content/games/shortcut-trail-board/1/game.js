(() => {
  'use strict';

  // Shortcut Trail Board: every right answer moves Samuel one leg along his 24-space town trail, and three
  // legs end on a bridge that skips ahead. Eight legs reach the town hall, and what is saved is already the
  // next trip, back at the harbor. In the boss role each right answer sets a stepping stone across the
  // river; the host's finish completes the crossing.
  const LEGS = window.TrailScene.LEGS.length;
  const STONES = 5;
  const saved = { legs: 0, trips: 0, streak: 0, boss: 0 };
  let shown = 0;
  let walked = 0;
  let crossed = false;
  let inBoss = false;

  const count = (value, max) => (Number.isInteger(value) && value >= 0 ? Math.min(value, max) : 0);
  const spaceAfter = (legs) => window.TrailScene.spaceAfter(legs);

  window.L5Core.start({
    id: 'shortcut-trail-board',
    version: 1,
    roleLabels: { tutorial: 'Practice walk', main: 'Walk the trail', bonus: 'Market rush', boss: 'River crossing' },
    dealTicks: { tutorial: 600, main: 450, bonus: 250, boss: 450 },
    doneLabel: 'Trail walked',
    sentWords: 'Samuel checks…',
    playLabel: 'Take the step',
    scene: window.TrailScene,
    restore(state) {
      saved.legs = count(state.legs, LEGS - 1);
      saved.trips = count(state.trips, 9999);
      saved.streak = count(state.streak, 9999);
      saved.boss = count(state.boss, STONES);
      shown = saved.legs;
      walked = saved.trips * LEGS + saved.legs;
    },
    saveFields: () => ({ ...saved }),
    streak: () => saved.streak,
    onItem(role) {
      shown = saved.legs;
      crossed = false;
      inBoss = role === 'boss';
    },
    onRight(role) {
      saved.streak += 1;
      walked += 1;
      if (role === 'boss') saved.boss = Math.min(STONES, saved.boss + 1);
      const leg = window.TrailScene.LEGS[saved.legs];
      saved.legs += 1;
      shown = saved.legs;
      if (saved.legs < LEGS) return leg.bridge ? `A bridge! Samuel skips from space ${leg.to} to space ${leg.bridge}.` : `Samuel is on space ${leg.to}.`;
      saved.trips += 1;
      saved.legs = 0;
      return 'Samuel reached the town hall!';
    },
    onWrong() {
      saved.streak = 0;
      return '';
    },
    onFinished(role) {
      if (role !== 'boss' && saved.boss === 0) return '';
      crossed = true;
      saved.boss = 0;
      return 'Samuel crossed the river.';
    },
    statusLine: () => `Samuel's trail: space ${spaceAfter(shown)} of 24 · trips to the town hall: ${saved.trips}${inBoss ? ` · stepping stones: ${saved.boss} of ${STONES}` : ''}`,
    view: () => ({ legs: shown, trips: saved.trips, walked, boss: saved.boss, bossMax: STONES, bossCleared: crossed }),
  });
})();
