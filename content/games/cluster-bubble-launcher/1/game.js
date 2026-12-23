(() => {
  'use strict';

  const CAP = window.GameScene.CAP;
  const BOSS = 2; // Grade 2 deals two boss questions per stage.
  const saved = { pops: 0, clusters: 0, streak: 0, boss: 0 };
  let [shown, shownBoss, cleared, inBoss] = [0, 0, false, false];
  const clamp = (v, max) => (Number.isInteger(v) && v >= 0 ? Math.min(v, max) : 0);

  window.L5Core.start({
    id: 'cluster-bubble-launcher',
    version: 1,
    roleLabels: { tutorial: 'Warmup bubbles', main: 'Pop cluster', bonus: 'Bonus volley', boss: 'Giant bubble boss' },
    dealTicks: { tutorial: 600, main: 450, bonus: 250, boss: 450 },
    sentWords: 'Launching bubble…',
    playLabel: 'Pop!',
    scene: window.GameScene,
    restore(s) {
      saved.pops = clamp(s.pops, CAP - 1);
      saved.clusters = clamp(s.clusters, 9999);
      saved.streak = clamp(s.streak, 9999);
      saved.boss = clamp(s.boss, BOSS);
      shown = saved.pops;
      shownBoss = saved.boss;
      cleared = false;
    },
    saveFields: () => ({ ...saved }),
    streak: () => saved.streak,
    onItem(role) { inBoss = role === 'boss'; shown = saved.pops; shownBoss = saved.boss; cleared = false; },
    onRight(role) {
      saved.streak += 1;
      if (role === 'boss') saved.boss = Math.min(BOSS, saved.boss + 1);
      shownBoss = saved.boss;
      saved.pops += 1;
      shown = saved.pops;
      if (saved.pops < CAP) return `${shown} of ${CAP} bubbles popped.`;
      saved.clusters += 1;
      saved.pops = 0;
      return 'Cluster cleared! Fresh bubbles drifting in.';
    },
    onWrong() { saved.streak = 0; return ''; },
    onFinished(role) {
      const earned = saved.boss;
      shownBoss = earned;
      saved.boss = 0;
      cleared = earned >= BOSS;
      if (role !== 'boss' && !inBoss && earned === 0) return '';
      if (earned === 0) return `Giant bubble stayed up (0 of ${BOSS} boss pops).`;
      if (earned < BOSS) return `Giant bubble shrank (${earned} of ${BOSS} boss pops).`;
      return `Giant bubble calmed (${earned} of ${BOSS} boss pops)!`;
    },
    statusLine: () => `Bubble cluster: ${shown} of ${CAP} · clusters cleared: ${saved.clusters}${inBoss || shownBoss > 0 ? ` · boss pops: ${shownBoss} of ${BOSS}` : ''}`,
    view: () => ({ pops: shown, clusters: saved.clusters, boss: shownBoss, bossMax: BOSS, bossCleared: cleared }),
  });
})();
