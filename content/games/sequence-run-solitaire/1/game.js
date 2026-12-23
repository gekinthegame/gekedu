(() => {
  'use strict';

  // Sequence Run Solitaire: every right answer plays the next card onto Sunny's trail run. A full run of 8
  // goes to the done pile, and what is saved is already the next, empty run. In the boss role each right
  // answer turns over one of the outlaw's 5 cards. When the host finishes, the scene and the words keep the
  // real count of cards turned over, and only the saved state starts the next stack at 0.
  const RUN = window.SolitaireScene.RUN;
  const BOSS_CARDS = 5;
  const saved = { run: 0, runs: 0, streak: 0, boss: 0 };
  let shown = 0;
  let inBoss = false;
  let ended = null;

  const count = (value, max) => (Number.isInteger(value) && value >= 0 ? Math.min(value, max) : 0);

  window.L5Core.start({
    id: 'sequence-run-solitaire',
    version: 1,
    roleLabels: { tutorial: 'Practice deal', main: 'Trail run', bonus: 'Bonus deal', boss: 'Outlaw stack' },
    dealTicks: { tutorial: 600, main: 450, bonus: 250, boss: 450 },
    doneLabel: 'Round over',
    sentWords: 'Card played…',
    playLabel: 'Play card',
    scene: window.SolitaireScene,
    restore(state) {
      saved.run = count(state.run, RUN - 1);
      saved.runs = count(state.runs, 9999);
      saved.streak = count(state.streak, 9999);
      saved.boss = count(state.boss, BOSS_CARDS);
      shown = saved.run;
    },
    saveFields: () => ({ ...saved }),
    streak: () => saved.streak,
    onItem(role) {
      inBoss = role === 'boss';
      shown = saved.run;
      ended = null;
    },
    onRight(role) {
      saved.streak += 1;
      if (role === 'boss') saved.boss = Math.min(BOSS_CARDS, saved.boss + 1);
      saved.run += 1;
      shown = saved.run;
      if (saved.run < RUN) return '';
      saved.runs += 1;
      saved.run = 0;
      return 'A whole trail run! The cards go to the done pile.';
    },
    onWrong() {
      saved.streak = 0;
      return '';
    },
    onFinished(role) {
      if (role !== 'boss' && saved.boss === 0) return '';
      ended = saved.boss;
      saved.boss = 0;
      return `Outlaw cards turned over: ${ended} of ${BOSS_CARDS}.`;
    },
    statusLine: () => `Trail run: ${shown} of ${RUN} cards · runs done: ${saved.runs}${inBoss ? ` · outlaw cards turned over: ${ended ?? saved.boss} of ${BOSS_CARDS}` : ''}`,
    view: () => ({ run: shown, runs: saved.runs, boss: ended ?? saved.boss, bossMax: BOSS_CARDS, bossCleared: false }),
  });
})();
