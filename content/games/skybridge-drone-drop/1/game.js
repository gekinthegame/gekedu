(() => {
  'use strict';

  // Skybridge Drone Drop (L5 #12b): supports build-number, number-entry, and choose-one under the
  // host-graded L5 section 6 contract (zero local questions, zero local grading).
  const SEAWALL = window.GameScene.CAP;
  const BOSS_WAVES = 2; // Grade 2 deals two boss questions per stage.
  const saved = { bags: 0, walls: 0, streak: 0, boss: 0 };
  let [shown, shownBoss, cleared, inBoss] = [0, 0, false, false];
  const clamp = (v, max) => (Number.isInteger(v) && v >= 0 ? Math.min(v, max) : 0);

  window.L5Core.start({
    id: 'skybridge-drone-drop',
    version: 1,
    roleLabels: { tutorial: 'Quarry warmup', main: 'Build seawall', bonus: 'Express drop', boss: 'Super Surge boss' },
    dealTicks: { tutorial: 600, main: 450, bonus: 250, boss: 450 },
    sentWords: 'Drone dropping bags…',
    playLabel: 'Drop & Lock in',
    scene: window.GameScene,
    restore(state) {
      saved.bags = clamp(state.bags, SEAWALL - 1);
      saved.walls = clamp(state.walls, 9999);
      saved.streak = clamp(state.streak, 9999);
      saved.boss = clamp(state.boss, BOSS_WAVES);
      shown = saved.bags;
      shownBoss = saved.boss;
      cleared = false;
    },
    saveFields: () => ({ ...saved }),
    streak: () => saved.streak,
    onItem(role) { inBoss = role === 'boss'; shown = saved.bags; shownBoss = saved.boss; cleared = false; },
    onRight(role) {
      saved.streak += 1;
      if (role === 'boss') saved.boss = Math.min(BOSS_WAVES, saved.boss + 1);
      shownBoss = saved.boss;
      saved.bags += 1;
      shown = saved.bags;
      if (saved.bags < SEAWALL) return `Seawall section ${shown} of ${SEAWALL} reinforced.`;
      saved.walls += 1;
      saved.bags = 0;
      return 'Full seawall completed! Ready for the next storm section.';
    },
    onWrong() { saved.streak = 0; return ''; },
    onFinished(role) {
      const earned = saved.boss;
      shownBoss = earned;
      saved.boss = 0;
      cleared = earned >= BOSS_WAVES;
      if (role !== 'boss' && !inBoss && earned === 0) return '';
      if (earned === 0) return `Super Surge stayed active (0 of ${BOSS_WAVES} calm steps).`;
      if (earned < BOSS_WAVES) return `Super Surge slowed (${earned} of ${BOSS_WAVES} calm steps).`;
      return `Super Surge calmed (${earned} of ${BOSS_WAVES} calm steps)!`;
    },
    statusLine: () => `Seawall: ${shown} of ${SEAWALL} pallets · walls built: ${saved.walls}${inBoss || shownBoss > 0 ? ` · surge calm steps: ${shownBoss} of ${BOSS_WAVES}` : ''}`,
    view: () => ({ bags: shown, walls: saved.walls, boss: shownBoss, bossMax: BOSS_WAVES, bossCleared: cleared }),
  });
})();
