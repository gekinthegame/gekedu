(() => {
  'use strict';

  // Skybridge UFO Skyline Defense (L5 #8): host-driven state & progress only (zero local questions,
  // zero local grading, honest completion status, separate displayed vs saved boss progress).
  const SHIELDS = window.GameScene.CAP;
  const BOSS_BARS = 2; // Grade 2 deals two boss questions per stage.
  const saved = { shields: 0, waves: 0, streak: 0, boss: 0 };
  let [shown, shownBoss, cleared, inBoss] = [0, 0, false, false];
  const clamp = (v, max) => (Number.isInteger(v) && v >= 0 ? Math.min(v, max) : 0);

  window.L5Core.start({
    id: 'skybridge-ufo-defense',
    version: 1,
    roleLabels: { tutorial: 'Skyline warmup', main: 'UFO wave', bonus: 'Radar bonus', boss: 'Mothership boss' },
    dealTicks: { tutorial: 600, main: 450, bonus: 250, boss: 450 },
    sentWords: 'Firing wide laser…',
    playLabel: 'Lock radar',
    scene: window.GameScene,
    restore(state) {
      saved.shields = clamp(state.shields, SHIELDS - 1);
      saved.waves = clamp(state.waves, 9999);
      saved.streak = clamp(state.streak, 9999);
      saved.boss = clamp(state.boss, BOSS_BARS);
      shown = saved.shields;
      shownBoss = saved.boss;
      cleared = false;
    },
    saveFields: () => ({ ...saved }),
    streak: () => saved.streak,
    onItem(role) { inBoss = role === 'boss'; shown = saved.shields; shownBoss = saved.boss; cleared = false; },
    onRight(role) {
      saved.streak += 1;
      if (role === 'boss') saved.boss = Math.min(BOSS_BARS, saved.boss + 1);
      shownBoss = saved.boss;
      saved.shields += 1;
      shown = saved.shields;
      if (saved.shields < SHIELDS) return `Skyline shield charged ${shown} of ${SHIELDS}.`;
      saved.waves += 1;
      saved.shields = 0;
      return 'Skyline wave cleared! Charging the next shield ring.';
    },
    onWrong() { saved.streak = 0; return ''; },
    onFinished(role) {
      const earned = saved.boss;
      shownBoss = earned;
      saved.boss = 0;
      cleared = earned >= BOSS_BARS;
      if (role !== 'boss' && !inBoss && earned === 0) return '';
      if (earned === 0) return `Mothership stayed shielded (0 of ${BOSS_BARS} bars down).`;
      if (earned < BOSS_BARS) return `Mothership shield weakened (${earned} of ${BOSS_BARS} bars down).`;
      return `Mothership shield lowered (${earned} of ${BOSS_BARS} bars down)!`;
    },
    statusLine: () => `Skyline shields: ${shown} of ${SHIELDS} · waves cleared: ${saved.waves}${inBoss || shownBoss > 0 ? ` · mothership bars down: ${shownBoss} of ${BOSS_BARS}` : ''}`,
    view: () => ({ shields: shown, waves: saved.waves, boss: shownBoss, bossMax: BOSS_BARS, bossCleared: cleared }),
  });
})();
