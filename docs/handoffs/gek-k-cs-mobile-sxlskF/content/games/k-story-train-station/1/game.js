(() => {
  'use strict';

  const CAP = window.GameScene.CAP;
  const BOSS = 2;
  const saved = { stops: 0, trips: 0, stars: 0, boss: 0, bossSeen: 0 };
  let [shown, shownBoss, cleared, inBoss] = [0, 0, false, false];
  const clamp = (v, max) => (Number.isInteger(v) && v >= 0 ? Math.min(v, max) : 0);

  window.GKCore.start({
    id: 'k-story-train-station',
    version: 1,
    roleLabels: { tutorial: 'Warm-up stop', main: 'Roll the train', bonus: 'Express stop', boss: 'Golden engine' },
    sentWords: 'Train rolling…',
    playLabel: 'All aboard!',
    scene: window.GameScene,
    restore(s) {
      saved.stops = clamp(s.stops, CAP - 1);
      saved.trips = clamp(s.trips, 9999);
      saved.stars = clamp(s.stars, 9999);
      saved.boss = clamp(s.boss, BOSS);
      saved.bossSeen = s.bossSeen === 1 || saved.boss > 0 ? 1 : 0;
      shown = saved.stops;
      shownBoss = saved.boss;
      inBoss = saved.bossSeen === 1;
      cleared = false;
    },
    saveFields: () => ({ ...saved }),
    stars: () => saved.stars,
    onItem(role) {
      if (role === 'boss') { saved.bossSeen = 1; inBoss = true; }
      shown = saved.stops;
      shownBoss = saved.boss;
      cleared = false;
    },
    onRight(role) {
      saved.stars += 1;
      if (role === 'boss') saved.boss = Math.min(BOSS, saved.boss + 1);
      shownBoss = saved.boss;
      saved.stops += 1;
      shown = saved.stops;
      if (saved.stops < CAP) return `${shown} of ${CAP} station stops lit.`;
      saved.trips += 1;
      saved.stops = 0;
      return 'Full story trip! Next train ready.';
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
      if (earned === 0) return `Golden engine waits at the station (0 of ${BOSS} tickets).`;
      if (earned < BOSS) return `Golden engine progress: ${earned} of ${BOSS} tickets.`;
      return `Golden engine departed (${earned} of ${BOSS} tickets)!`;
    },
    statusLine: () => `Station stops: ${shown} of ${CAP} · story trips: ${saved.trips}${inBoss || shownBoss > 0 ? ` · golden tickets: ${shownBoss} of ${BOSS}` : ''}`,
    view: () => ({ stops: shown, trips: saved.trips, boss: shownBoss, bossMax: BOSS, bossCleared: cleared }),
  });
})();
