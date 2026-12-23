(() => {
  'use strict';

  const CAP = window.GameScene.CAP;
  const BOSS = 2;
  const saved = { finds: 0, dives: 0, streak: 0, boss: 0 };
  let [shown, shownBoss, cleared, inBoss] = [0, 0, false, false];
  const clamp = (v, max) => (Number.isInteger(v) && v >= 0 ? Math.min(v, max) : 0);

  window.L5Core.start({
    id: 'sonar-grid-treasure',
    version: 1,
    roleLabels: { tutorial: 'Test ping', main: 'Scan the grid', bonus: 'Deep echo', boss: 'Calm whirlpool' },
    dealTicks: { tutorial: 600, main: 450, bonus: 250, boss: 450 },
    sentWords: 'Pinging sonar…',
    playLabel: 'Send ping',
    scene: window.GameScene,
    restore(s) {
      saved.finds = clamp(s.finds, CAP - 1);
      saved.dives = clamp(s.dives, 9999);
      saved.streak = clamp(s.streak, 9999);
      saved.boss = clamp(s.boss, BOSS);
      shown = saved.finds;
      shownBoss = saved.boss;
      cleared = false;
    },
    saveFields: () => ({ ...saved }),
    streak: () => saved.streak,
    onItem(role) { inBoss = role === 'boss'; shown = saved.finds; shownBoss = saved.boss; cleared = false; },
    onRight(role) {
      saved.streak += 1;
      if (role === 'boss') saved.boss = Math.min(BOSS, saved.boss + 1);
      shownBoss = saved.boss;
      saved.finds += 1;
      shown = saved.finds;
      if (saved.finds < CAP) return `${shown} of ${CAP} treasures pinged.`;
      saved.dives += 1;
      saved.finds = 0;
      return 'Grid cleared! New reef mapped.';
    },
    onWrong() { saved.streak = 0; return ''; },
    onFinished(role) {
      const earned = saved.boss;
      shownBoss = earned;
      saved.boss = 0;
      cleared = earned >= BOSS;
      if (role !== 'boss' && !inBoss && earned === 0) return '';
      if (earned === 0) return `Whirlpool stayed swirling (0 of ${BOSS} calm pings).`;
      if (earned < BOSS) return `Whirlpool slowed (${earned} of ${BOSS} calm pings).`;
      return `Whirlpool calmed (${earned} of ${BOSS} calm pings)!`;
    },
    statusLine: () => `Treasures pinged: ${shown} of ${CAP} · reef dives: ${saved.dives}${inBoss || shownBoss > 0 ? ` · whirlpool pings left: ${BOSS - shownBoss} of ${BOSS}` : ''}`,
    view: () => ({ finds: shown, dives: saved.dives, boss: shownBoss, bossMax: BOSS, bossCleared: cleared }),
  });
})();
