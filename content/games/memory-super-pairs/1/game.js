(() => {
  'use strict';

  const CAP = window.GameScene.CAP;
  const BOSS = 2;
  const saved = { matched: 0, decks: 0, streak: 0, boss: 0 };
  let [shown, shownBoss, cleared, inBoss] = [0, 0, false, false];
  const clamp = (v, max) => (Number.isInteger(v) && v >= 0 ? Math.min(v, max) : 0);

  window.L5Core.start({
    id: 'memory-super-pairs',
    version: 1,
    roleLabels: { tutorial: 'Warm-up pair', main: 'Match the pair', bonus: 'Gold pair', boss: 'Star-flip deck' },
    dealTicks: { tutorial: 600, main: 450, bonus: 250, boss: 450 },
    sentWords: 'Flipping pair…',
    playLabel: 'Match pair',
    scene: window.GameScene,
    restore(s) {
      saved.matched = clamp(s.matched, CAP - 1);
      saved.decks = clamp(s.decks, 9999);
      saved.streak = clamp(s.streak, 9999);
      saved.boss = clamp(s.boss, BOSS);
      shown = saved.matched;
      shownBoss = saved.boss;
      cleared = false;
    },
    saveFields: () => ({ ...saved }),
    streak: () => saved.streak,
    onItem(role) { inBoss = role === 'boss'; shown = saved.matched; shownBoss = saved.boss; cleared = false; },
    onRight(role) {
      saved.streak += 1;
      if (role === 'boss') saved.boss = Math.min(BOSS, saved.boss + 1);
      shownBoss = saved.boss;
      saved.matched += 1;
      shown = saved.matched;
      if (saved.matched < CAP) return `${shown} of ${CAP} pairs matched.`;
      saved.decks += 1;
      saved.matched = 0;
      return 'Full deck cleared! Fresh mosaic dealt.';
    },
    onWrong() { saved.streak = 0; return ''; },
    onFinished(role) {
      const earned = saved.boss;
      shownBoss = earned;
      saved.boss = 0;
      cleared = earned >= BOSS;
      if (role !== 'boss' && !inBoss && earned === 0) return '';
      if (earned === 0) return `Star-flip deck still has ${BOSS} of ${BOSS} pairs left.`;
      if (earned < BOSS) return `Star-flip deck progress: ${earned} of ${BOSS} pairs matched.`;
      return `Star-flip deck complete (${earned} of ${BOSS} pairs)!`;
    },
    statusLine: () => `Pairs matched: ${shown} of ${CAP} · decks cleared: ${saved.decks}${inBoss || shownBoss > 0 ? ` · star pairs left: ${BOSS - shownBoss} of ${BOSS}` : ''}`,
    view: () => ({ matched: shown, decks: saved.decks, boss: shownBoss, bossMax: BOSS, bossCleared: cleared }),
  });
})();
