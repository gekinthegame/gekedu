(() => {
  'use strict';

  // Swap Fortify Defense: every right answer swaps the gears into a match and raises the next of Beeper's 8
  // shield panels. A full shield fortifies the gate, and what is saved is already the next, empty shield.
  // In the boss role each right answer knocks a light off the glitch drone; the host's finish stops it.
  const PANELS = window.FortifyScene.PANELS;
  const BOSS_LIGHTS = 5;
  const saved = { panels: 0, shields: 0, streak: 0, boss: 0 };
  let shown = 0;
  let cleared = 0;
  let stopped = false;

  const count = (value, max) => (Number.isInteger(value) && value >= 0 ? Math.min(value, max) : 0);

  let inBoss = false;

  window.L5Core.start({
    id: 'swap-fortify-defense',
    version: 1,
    roleLabels: { tutorial: 'Test run', main: 'Fortify the gate', bonus: 'Gear rush', boss: 'Glitch drone' },
    dealTicks: { tutorial: 600, main: 450, bonus: 250, boss: 450 },
    doneLabel: 'Gate is safe',
    sentWords: 'Beeper checks…',
    playLabel: 'Send gear',
    scene: window.FortifyScene,
    restore(state) {
      saved.panels = count(state.panels, PANELS - 1);
      saved.shields = count(state.shields, 9999);
      saved.streak = count(state.streak, 9999);
      saved.boss = count(state.boss, BOSS_LIGHTS);
      shown = saved.panels;
      cleared = saved.shields * PANELS + saved.panels;
    },
    saveFields: () => ({ ...saved }),
    streak: () => saved.streak,
    onItem(role) {
      inBoss = role === 'boss';
      shown = saved.panels;
      stopped = false;
    },
    onRight(role) {
      saved.streak += 1;
      cleared += 1;
      if (role === 'boss') saved.boss = Math.min(BOSS_LIGHTS, saved.boss + 1);
      saved.panels += 1;
      shown = saved.panels;
      if (saved.panels < PANELS) return `${saved.panels} shield panels are up.`;
      saved.shields += 1;
      saved.panels = 0;
      return 'The whole shield is up! The gate is fortified.';
    },
    onWrong() {
      saved.streak = 0;
      return '';
    },
    onFinished(role) {
      if (role !== 'boss' && saved.boss === 0) return '';
      stopped = true;
      saved.boss = 0;
      return 'The glitch drone is stopped.';
    },
    statusLine: () => `Beeper's shield: ${shown} of ${PANELS} panels · gates fortified: ${saved.shields}${inBoss ? ` · drone lights out: ${saved.boss} of ${BOSS_LIGHTS}` : ''}`,
    view: () => ({ panels: shown, shields: saved.shields, cleared, boss: saved.boss, bossMax: BOSS_LIGHTS, bossCleared: stopped }),
  });
})();
