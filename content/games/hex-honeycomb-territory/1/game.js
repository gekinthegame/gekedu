(() => {
  'use strict';

  // Hex Honeycomb Territory: every right answer claims the next hex of Bramble's grove. A full grove is
  // counted, and what is saved is already the next, empty grove. In the boss role each right answer wins
  // back one of Grumble's 5 hexes. When the host finishes, the scene and the words keep the real count of
  // hexes won back, and only the saved state starts the next round at 0.
  const BOSS_HEXES = 5;
  const CELLS = window.HexScene.CELLS;
  const saved = { claimed: 0, groves: 0, streak: 0, boss: 0 };
  let shown = 0;
  let fresh = -1;
  let inBoss = false;
  let ended = null;

  const count = (value, max) => (Number.isInteger(value) && value >= 0 ? Math.min(value, max) : 0);

  window.L5Core.start({
    id: 'hex-honeycomb-territory',
    version: 1,
    roleLabels: { tutorial: 'Warm-up hive', main: 'Grow the grove', bonus: 'Honey rush', boss: 'Grumble’s hexes' },
    dealTicks: { tutorial: 600, main: 450, bonus: 250, boss: 450 },
    doneLabel: 'Round over',
    sentWords: 'Bramble checks the hex…',
    playLabel: 'Claim hex',
    scene: window.HexScene,
    restore(state) {
      saved.claimed = count(state.claimed, CELLS - 1);
      saved.groves = count(state.groves, 9999);
      saved.streak = count(state.streak, 9999);
      saved.boss = count(state.boss, BOSS_HEXES);
      shown = saved.claimed;
    },
    saveFields: () => ({ ...saved }),
    streak: () => saved.streak,
    onItem(role) {
      inBoss = role === 'boss';
      fresh = -1;
      shown = saved.claimed;
      ended = null;
    },
    onRight(role) {
      saved.streak += 1;
      if (role === 'boss') saved.boss = Math.min(BOSS_HEXES, saved.boss + 1);
      fresh = saved.claimed;
      saved.claimed += 1;
      shown = saved.claimed;
      if (saved.claimed < CELLS) return `The grove has ${saved.claimed} ${saved.claimed === 1 ? 'hex' : 'hexes'}.`;
      saved.groves += 1;
      saved.claimed = 0;
      return 'The whole grove is grown! A new one starts.';
    },
    onWrong() {
      saved.streak = 0;
      return '';
    },
    onFinished(role) {
      if (role !== 'boss' && saved.boss === 0) return '';
      ended = saved.boss;
      saved.boss = 0;
      return `Hexes won back from Grumble: ${ended} of ${BOSS_HEXES}.`;
    },
    statusLine: () => `Bramble's grove: ${shown} of ${CELLS} hexes · groves grown: ${saved.groves}${inBoss ? ` · hexes won back: ${ended ?? saved.boss} of ${BOSS_HEXES}` : ''}`,
    view: () => ({ claimed: shown, groves: saved.groves, boss: ended ?? saved.boss, bossMax: BOSS_HEXES, bossCleared: false, fresh }),
  });
})();
