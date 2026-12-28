(() => {
  'use strict';

  const CAP = window.GameScene.CAP;
  const BOSS = 2;
  const saved = { sprouts: 0, beds: 0, stars: 0, boss: 0, bossSeen: 0 };
  let [shown, shownBoss, cleared, inBoss] = [0, 0, false, false];
  const clamp = (v, max) => (Number.isInteger(v) && v >= 0 ? Math.min(v, max) : 0);

  window.GKCore.start({
    id: 'k-garden-seed-counter',
    version: 1,
    roleLabels: { tutorial: 'Warm-up hop', main: 'Plant a seed', bonus: 'Sunny flower', boss: 'Rainbow watering' },
    sentWords: 'Hopping over…',
    playLabel: 'Plant!',
    scene: window.GameScene,
    restore(s) {
      saved.sprouts = clamp(s.sprouts, CAP - 1);
      saved.beds = clamp(s.beds, 9999);
      saved.stars = clamp(s.stars, 9999);
      saved.boss = clamp(s.boss, BOSS);
      saved.bossSeen = s.bossSeen === 1 || saved.boss > 0 ? 1 : 0;
      shown = saved.sprouts;
      shownBoss = saved.boss;
      inBoss = saved.bossSeen === 1;
      cleared = false;
    },
    saveFields: () => ({ ...saved }),
    stars: () => saved.stars,
    onItem(role) {
      if (role === 'boss') { saved.bossSeen = 1; inBoss = true; }
      shown = saved.sprouts;
      shownBoss = saved.boss;
      cleared = false;
    },
    onRight(role) {
      saved.stars += 1;
      if (role === 'boss') saved.boss = Math.min(BOSS, saved.boss + 1);
      shownBoss = saved.boss;
      saved.sprouts += 1;
      shown = saved.sprouts;
      if (saved.sprouts < CAP) return `${shown} of ${CAP} seeds bloomed.`;
      saved.beds += 1;
      saved.sprouts = 0;
      return 'Garden bed full! New bed ready.';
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
      if (earned === 0) return `Rainbow garden needs more water (0 of ${BOSS}).`;
      if (earned < BOSS) return `Rainbow flowers watered (${earned} of ${BOSS}).`;
      return `Rainbow garden bloomed (${earned} of ${BOSS})!`;
    },
    statusLine: () => `Seeds bloomed: ${shown} of ${CAP} · garden beds: ${saved.beds}${inBoss || shownBoss > 0 ? ` · rainbow water: ${shownBoss} of ${BOSS}` : ''}`,
    view: () => ({ sprouts: shown, beds: saved.beds, boss: shownBoss, bossMax: BOSS, bossCleared: cleared }),
  });
})();
