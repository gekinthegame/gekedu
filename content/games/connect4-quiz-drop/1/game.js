(() => {
  'use strict';

  const CAP = window.GameScene.CAP;
  const BOSS = 2;
  const saved = { discs: 0, racks: 0, streak: 0, boss: 0 };
  let [shown, shownBoss, cleared, inBoss] = [0, 0, false, false];
  const clamp = (v, max) => (Number.isInteger(v) && v >= 0 ? Math.min(v, max) : 0);

  window.L5Core.start({
    id: 'connect4-quiz-drop',
    version: 1,
    roleLabels: { tutorial: 'Practice drop', main: 'Drop your disc', bonus: 'Combo column', boss: 'Trixie Bot match' },
    dealTicks: { tutorial: 600, main: 450, bonus: 250, boss: 450 },
    sentWords: 'Dropping disc…',
    playLabel: 'Drop disc',
    scene: window.GameScene,
    restore(s) {
      saved.discs = clamp(s.discs, CAP - 1);
      saved.racks = clamp(s.racks, 9999);
      saved.streak = clamp(s.streak, 9999);
      saved.boss = clamp(s.boss, BOSS);
      shown = saved.discs;
      shownBoss = saved.boss;
      cleared = false;
    },
    saveFields: () => ({ ...saved }),
    streak: () => saved.streak,
    onItem(role) { inBoss = role === 'boss'; shown = saved.discs; shownBoss = saved.boss; cleared = false; },
    onRight(role) {
      saved.streak += 1;
      if (role === 'boss') saved.boss = Math.min(BOSS, saved.boss + 1);
      shownBoss = saved.boss;
      saved.discs += 1;
      shown = saved.discs;
      if (saved.discs < CAP) return `${shown} of ${CAP} discs dropped.`;
      saved.racks += 1;
      saved.discs = 0;
      return 'Rack filled! Four in a row won.';
    },
    onWrong() { saved.streak = 0; return ''; },
    onFinished(role) {
      const earned = saved.boss;
      shownBoss = earned;
      saved.boss = 0;
      cleared = earned >= BOSS;
      if (role !== 'boss' && !inBoss && earned === 0) return '';
      if (earned === 0) return `Trixie Bot match ended with 0 of ${BOSS} rounds won.`;
      if (earned < BOSS) return `Trixie Bot match progress: ${earned} of ${BOSS} rounds won.`;
      return `Trixie Bot outsmarted (${earned} of ${BOSS} rounds won)!`;
    },
    statusLine: () => `Discs dropped: ${shown} of ${CAP} · racks won: ${saved.racks}${inBoss || shownBoss > 0 ? ` · Trixie rounds left: ${BOSS - shownBoss} of ${BOSS}` : ''}`,
    view: () => ({ discs: shown, racks: saved.racks, boss: shownBoss, bossMax: BOSS, bossCleared: cleared }),
  });
})();
