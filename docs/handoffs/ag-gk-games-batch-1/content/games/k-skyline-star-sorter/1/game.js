(() => {
  'use strict';

  const CAP = window.GameScene.CAP;
  const BOSS = 2;
  const saved = { starsLit: 0, skies: 0, stars: 0, boss: 0, bossSeen: 0 };
  let [shown, shownBoss, cleared, inBoss] = [0, 0, false, false];
  const clamp = (v, max) => (Number.isInteger(v) && v >= 0 ? Math.min(v, max) : 0);

  window.GKCore.start({
    id: 'k-skyline-star-sorter',
    version: 1,
    roleLabels: { tutorial: 'Warm-up star', main: 'Sort a star', bonus: 'Bright beam', boss: 'Moon comet' },
    sentWords: 'Gliding up…',
    playLabel: 'Shine!',
    scene: window.GameScene,
    restore(s) {
      saved.starsLit = clamp(s.starsLit, CAP - 1);
      saved.skies = clamp(s.skies, 9999);
      saved.stars = clamp(s.stars, 9999);
      saved.boss = clamp(s.boss, BOSS);
      saved.bossSeen = s.bossSeen === 1 || saved.boss > 0 ? 1 : 0;
      shown = saved.starsLit;
      shownBoss = saved.boss;
      inBoss = saved.bossSeen === 1;
      cleared = false;
    },
    saveFields: () => ({ ...saved }),
    stars: () => saved.stars,
    onItem(role) {
      if (role === 'boss') { saved.bossSeen = 1; inBoss = true; }
      shown = saved.starsLit;
      shownBoss = saved.boss;
      cleared = false;
    },
    onRight(role) {
      saved.stars += 1;
      if (role === 'boss') saved.boss = Math.min(BOSS, saved.boss + 1);
      shownBoss = saved.boss;
      saved.starsLit += 1;
      shown = saved.starsLit;
      if (saved.starsLit < CAP) return `${shown} of ${CAP} stars sorted.`;
      saved.skies += 1;
      saved.starsLit = 0;
      return 'Sky full of stars! New sky ready.';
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
      if (earned === 0) return `Moon comet still glowing (0 of ${BOSS} stars).`;
      if (earned < BOSS) return `Moon comet progress: ${earned} of ${BOSS} stars.`;
      return `Moon comet lit up (${earned} of ${BOSS} stars)!`;
    },
    statusLine: () => `Stars sorted: ${shown} of ${CAP} · skies lit: ${saved.skies}${inBoss || shownBoss > 0 ? ` · comet stars: ${shownBoss} of ${BOSS}` : ''}`,
    view: () => ({ starsLit: shown, skies: saved.skies, boss: shownBoss, bossMax: BOSS, bossCleared: cleared }),
  });
})();
