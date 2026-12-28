(() => {
  'use strict';

  const CAP = window.GameScene.CAP;
  const BOSS = 2;
  const saved = { lanterns: 0, groves: 0, stars: 0, boss: 0, bossSeen: 0 };
  let [shown, shownBoss, cleared, inBoss] = [0, 0, false, false];
  const clamp = (v, max) => (Number.isInteger(v) && v >= 0 ? Math.min(v, max) : 0);

  window.GKCore.start({
    id: 'g1-keypad-120-calm',
    version: 1,
    roleLabels: { tutorial: 'Warm-up lantern', main: 'Light a lantern', bonus: 'Bonus glow', boss: 'Starry show' },
    sentWords: 'Lighting lantern…',
    playLabel: 'Light!',
    scene: window.GameScene,
    restore(s) {
      saved.lanterns = clamp(s.lanterns, CAP - 1);
      saved.groves = clamp(s.groves, 9999);
      saved.stars = clamp(s.stars, 9999);
      saved.boss = clamp(s.boss, BOSS);
      saved.bossSeen = s.bossSeen === 1 || saved.boss > 0 ? 1 : 0;
      shown = saved.lanterns;
      shownBoss = saved.boss;
      inBoss = saved.bossSeen === 1;
      cleared = false;
    },
    saveFields: () => ({ ...saved }),
    stars: () => saved.stars,
    onItem(role) {
      if (role === 'boss') { saved.bossSeen = 1; inBoss = true; }
      shown = saved.lanterns;
      shownBoss = saved.boss;
      cleared = false;
    },
    onRight(role) {
      saved.stars += 1;
      if (role === 'boss') saved.boss = Math.min(BOSS, saved.boss + 1);
      shownBoss = saved.boss;
      saved.lanterns += 1;
      shown = saved.lanterns;
      if (saved.lanterns < CAP) return `${shown} of ${CAP} lanterns lit.`;
      saved.groves += 1;
      saved.lanterns = 0;
      return 'Grove full! New lantern row ready.';
    },
    onWrong() { return ''; },
    onFinished(role) {
      const earned = saved.boss;
      const sawBoss = role === 'boss' || inBoss || saved.bossSeen === 1 || earned > 0;
      shownBoss = earned;
      saved.boss = 0;
      saved.bossSeen = 0;
      inBoss = false;
      cleared = earned >= BOSS;
      if (!sawBoss) return '';
      if (earned === 0) return `Starry lanterns wait for light (0 of ${BOSS}).`;
      if (earned < BOSS) return `Starry lanterns glowing partway (${earned} of ${BOSS}).`;
      return `Starry lanterns lit up (${earned} of ${BOSS})!`;
    },
    statusLine: () => `Lanterns lit: ${shown} of ${CAP} · groves lit: ${saved.groves}${inBoss || shownBoss > 0 ? ` · starry show: ${shownBoss} of ${BOSS}` : ''}`,
    view: () => ({ lanterns: shown, groves: saved.groves, boss: shownBoss, bossMax: BOSS, bossCleared: cleared }),
  });
})();
