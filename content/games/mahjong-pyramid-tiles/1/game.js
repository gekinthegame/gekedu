(() => {
  'use strict';

  const CAP = window.GameScene.CAP;
  const BOSS = 2; // Grade 2 deals two boss questions per stage.
  const saved = { tiles: 0, pyramids: 0, streak: 0, boss: 0 };
  let [shown, shownBoss, cleared, inBoss] = [0, 0, false, false];
  const clamp = (v, max) => (Number.isInteger(v) && v >= 0 ? Math.min(v, max) : 0);

  window.L5Core.start({
    id: 'mahjong-pyramid-tiles',
    version: 1,
    roleLabels: { tutorial: 'Top layer', main: 'Pyramid match', bonus: 'Gold pair', boss: 'Capstone boss' },
    dealTicks: { tutorial: 600, main: 450, bonus: 250, boss: 450 },
    sentWords: 'Checking tile pair…',
    playLabel: 'Clear tile',
    scene: window.GameScene,
    restore(s) {
      saved.tiles = clamp(s.tiles, CAP - 1);
      saved.pyramids = clamp(s.pyramids, 9999);
      saved.streak = clamp(s.streak, 9999);
      saved.boss = clamp(s.boss, BOSS);
      shown = saved.tiles;
      shownBoss = saved.boss;
      cleared = false;
    },
    saveFields: () => ({ ...saved }),
    streak: () => saved.streak,
    onItem(role) { inBoss = role === 'boss'; shown = saved.tiles; shownBoss = saved.boss; cleared = false; },
    onRight(role) {
      saved.streak += 1;
      if (role === 'boss') saved.boss = Math.min(BOSS, saved.boss + 1);
      shownBoss = saved.boss;
      saved.tiles += 1;
      shown = saved.tiles;
      if (saved.tiles < CAP) return `${shown} of ${CAP} tiles cleared.`;
      saved.pyramids += 1;
      saved.tiles = 0;
      return 'Pyramid cleared! A new tile stack is ready.';
    },
    onWrong() { saved.streak = 0; return ''; },
    onFinished(role) {
      const earned = saved.boss;
      shownBoss = earned;
      saved.boss = 0;
      cleared = earned >= BOSS;
      if (role !== 'boss' && !inBoss && earned === 0) return '';
      if (earned === 0) return `Capstone stayed sealed (0 of ${BOSS} seals).`;
      if (earned < BOSS) return `Capstone progress: ${earned} of ${BOSS} seals opened.`;
      return `Golden capstone uncovered (${earned} of ${BOSS} seals)!`;
    },
    statusLine: () => `Mahjong pyramid: ${shown} of ${CAP} tiles · stacks cleared: ${saved.pyramids}${inBoss || shownBoss > 0 ? ` · capstone seals: ${shownBoss} of ${BOSS}` : ''}`,
    view: () => ({ tiles: shown, pyramids: saved.pyramids, boss: shownBoss, bossMax: BOSS, bossCleared: cleared }),
  });
})();
