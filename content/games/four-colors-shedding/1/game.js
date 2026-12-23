(() => {
  'use strict';

  const CAP = window.GameScene.CAP;
  const BOSS = 2;
  const saved = { shed: 0, hands: 0, streak: 0, boss: 0 };
  let [shown, shownBoss, cleared, inBoss] = [0, 0, false, false];
  const clamp = (v, max) => (Number.isInteger(v) && v >= 0 ? Math.min(v, max) : 0);

  window.L5Core.start({
    id: 'four-colors-shedding',
    version: 1,
    roleLabels: { tutorial: 'Practice deal', main: 'Play a card', bonus: 'Wild round', boss: 'Final hand boss' },
    dealTicks: { tutorial: 600, main: 450, bonus: 250, boss: 450 },
    sentWords: 'Playing card…',
    playLabel: 'Play card',
    scene: window.GameScene,
    restore(s) {
      saved.shed = clamp(s.shed, CAP - 1);
      saved.hands = clamp(s.hands, 9999);
      saved.streak = clamp(s.streak, 9999);
      saved.boss = clamp(s.boss, BOSS);
      shown = saved.shed;
      shownBoss = saved.boss;
      cleared = false;
    },
    saveFields: () => ({ ...saved }),
    streak: () => saved.streak,
    onItem(role) { inBoss = role === 'boss'; shown = saved.shed; shownBoss = saved.boss; cleared = false; },
    onRight(role) {
      saved.streak += 1;
      if (role === 'boss') saved.boss = Math.min(BOSS, saved.boss + 1);
      shownBoss = saved.boss;
      saved.shed += 1;
      shown = saved.shed;
      if (saved.shed < CAP) return `${shown} of ${CAP} cards played.`;
      saved.hands += 1;
      saved.shed = 0;
      return 'Empty hand! New round dealt.';
    },
    onWrong() { saved.streak = 0; return ''; },
    onFinished(role) {
      const earned = saved.boss;
      shownBoss = earned;
      saved.boss = 0;
      cleared = earned >= BOSS;
      if (role !== 'boss' && !inBoss && earned === 0) return '';
      if (earned === 0) return `Final hand still has ${BOSS} of ${BOSS} boss cards left.`;
      if (earned < BOSS) return `Boss hand progress: ${earned} of ${BOSS} cards played.`;
      return `Last Wild card played (${earned} of ${BOSS} boss cards)!`;
    },
    statusLine: () => `Cards played: ${shown} of ${CAP} · hands won: ${saved.hands}${inBoss || shownBoss > 0 ? ` · boss cards left: ${BOSS - shownBoss} of ${BOSS}` : ''}`,
    view: () => ({ shed: shown, hands: saved.hands, boss: shownBoss, bossMax: BOSS, bossCleared: cleared }),
  });
})();
