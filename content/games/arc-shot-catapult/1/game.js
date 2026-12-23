(() => {
  'use strict';

  // Arc Shot Catapult: every right answer lights the next lantern on Lanternkeep's wall. A wall of 10 counts
  // as lit, and what is saved is already the next, dark wall. In the boss role each right answer knocks a
  // plank off the siege tower; the host's finish topples the rest.
  const WALL = window.CatapultScene.WALL;
  const BOSS_PLANKS = 5;
  const saved = { lit: 0, walls: 0, streak: 0, boss: 0 };
  let shown = 0;
  let cleared = false;

  const count = (value, max) => (Number.isInteger(value) && value >= 0 ? Math.min(value, max) : 0);

  let inBoss = false;

  window.L5Core.start({
    id: 'arc-shot-catapult',
    version: 1,
    roleLabels: { tutorial: 'Practice shots', main: 'Light the wall', bonus: 'Quick volley', boss: 'Siege tower' },
    dealTicks: { tutorial: 600, main: 450, bonus: 250, boss: 450 },
    doneLabel: 'Wall alight',
    sentWords: 'The stone flies…',
    playLabel: 'Launch',
    scene: window.CatapultScene,
    restore(state) {
      saved.lit = count(state.lit, WALL - 1);
      saved.walls = count(state.walls, 9999);
      saved.streak = count(state.streak, 9999);
      saved.boss = count(state.boss, BOSS_PLANKS);
      shown = saved.lit;
    },
    saveFields: () => ({ ...saved }),
    streak: () => saved.streak,
    onItem(role) {
      inBoss = role === 'boss';
      shown = saved.lit;
      cleared = false;
    },
    onRight(role) {
      saved.streak += 1;
      if (role === 'boss') saved.boss = Math.min(BOSS_PLANKS, saved.boss + 1);
      saved.lit += 1;
      shown = saved.lit;
      if (saved.lit < WALL) return `${saved.lit} lanterns are lit.`;
      saved.walls += 1;
      saved.lit = 0;
      return 'The whole wall is alight! A new wall waits.';
    },
    onWrong() {
      saved.streak = 0;
      return '';
    },
    onFinished(role) {
      if (role !== 'boss' && saved.boss === 0) return '';
      cleared = true;
      saved.boss = 0;
      return 'The siege tower is toppled.';
    },
    statusLine: () => `Lanternkeep wall: ${shown} of ${WALL} lanterns · walls lit: ${saved.walls}${inBoss ? ` · tower planks down: ${saved.boss} of ${BOSS_PLANKS}` : ''}`,
    view: () => ({ lit: shown, walls: saved.walls, boss: saved.boss, bossMax: BOSS_PLANKS, bossCleared: cleared }),
  });
})();
