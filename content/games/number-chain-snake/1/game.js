(() => {
  'use strict';

  // Number Chain Snake: Pip slides to the answer leaf, and every right answer adds a link to the chain.
  // In the boss role each right answer unties one of 5 vines. When the host finishes, the scene and the words
  // keep the real count of vines untied, and only the saved state starts the next knot at 0.
  const MAX_LINKS = 40;
  const BOSS_VINES = 5;
  const chain = { length: 3, best: 3, streak: 0, boss: 0 };
  let inBoss = false;
  let ended = null;
  let target = null;
  let eaten = null;

  window.L5Core.start({
    id: 'number-chain-snake',
    version: 1,
    roleLabels: { tutorial: 'Warm-up', main: 'Chain hunt', bonus: 'Berry rush', boss: 'Tangle knot' },
    dealTicks: { tutorial: 600, main: 450, bonus: 250, boss: 450 },
    doneLabel: 'Chain done',
    sentWords: 'Pip slides over…',
    playLabel: 'Feed Pip',
    scene: window.SnakeScene,
    restore(state) {
      for (const key of ['length', 'best', 'streak', 'boss']) if (Number.isInteger(state[key]) && state[key] >= 0) chain[key] = state[key];
      chain.length = Math.max(3, Math.min(MAX_LINKS, chain.length));
      chain.boss = Math.min(BOSS_VINES, chain.boss);
      chain.best = Math.max(chain.best, chain.length);
    },
    saveFields: () => ({ ...chain }),
    streak: () => chain.streak,
    onItem(role) {
      inBoss = role === 'boss';
      target = null;
      eaten = null;
      ended = null;
    },
    onSubmit(value) {
      target = value.option ?? 'entry';
    },
    onRight(role) {
      chain.streak += 1;
      chain.length = Math.min(MAX_LINKS, chain.length + 1);
      chain.best = Math.max(chain.best, chain.length);
      eaten = target;
      if (role === 'boss') chain.boss = Math.min(BOSS_VINES, chain.boss + 1);
      return chain.length === MAX_LINKS ? 'Pip has the longest chain in the meadow!' : `Pip's chain has ${chain.length} links.`;
    },
    onWrong() {
      chain.streak = 0;
      target = null;
      return '';
    },
    onFinished(role) {
      if (role !== 'boss' && chain.boss === 0) return '';
      ended = chain.boss;
      chain.boss = 0;
      return `Vines untied: ${ended} of ${BOSS_VINES}.`;
    },
    statusLine: () => `Pip's chain: ${chain.length} links · longest: ${chain.best}${inBoss ? ` · vines untied: ${ended ?? chain.boss} of ${BOSS_VINES}` : ''}`,
    view: () => ({ length: chain.length, best: chain.best, boss: ended ?? chain.boss, bossMax: BOSS_VINES, bossCleared: false, target, eaten }),
  });
})();
