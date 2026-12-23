// Short tones made in the page. Nothing is loaded. Sound starts only after the child has pressed
// something, stops on pause and stop, and is silent whenever the host says sound is off.
(() => {
  'use strict';
  const TUNES = {
    pick: [[330, 0.09]],
    tick: [[880, 0.03]],
    lock: [[262, 0.09]],
    right: [[523, 0.1], [659, 0.14]],
    wrong: [[262, 0.16]],
    end: [[523, 0.1], [659, 0.1], [784, 0.2]],
  };
  let ctx = null;
  let on = true;
  let unlocked = false;

  function unlock() {
    if (unlocked) return;
    unlocked = true;
    try {
      const Make = window.AudioContext || window.webkitAudioContext;
      if (Make) ctx = new Make();
    } catch {
      ctx = null;
    }
  }

  // `step` moves a tune up a five-note scale, so each pad has a sound of its own.
  const SCALE = [0, 2, 4, 7, 9, 12];
  function play(name, step = 0) {
    if (!on || !ctx || ctx.state !== 'running' || !TUNES[name]) return;
    let at = ctx.currentTime;
    const up = 2 ** ((SCALE[step] ?? 0) / 12);
    for (const [note, seconds] of TUNES[name]) {
      const pitch = note * up;
      const tone = ctx.createOscillator();
      const level = ctx.createGain();
      tone.type = 'triangle';
      tone.frequency.value = pitch;
      level.gain.setValueAtTime(name === 'tick' ? 0.04 : 0.12, at);
      level.gain.linearRampToValueAtTime(0, at + seconds);
      tone.connect(level).connect(ctx.destination);
      tone.start(at);
      tone.stop(at + seconds);
      at += seconds;
    }
  }

  // "held" is the host's pause. Turning sound on while the game is paused must not start it again.
  let held = false;
  const settle = () => {
    if (!ctx) return;
    if (on && !held) { if (ctx.state === 'suspended') ctx.resume(); } else if (ctx.state === 'running') ctx.suspend();
  };
  const quiet = () => { held = true; settle(); };
  const wake = () => { held = false; settle(); };

  window.BeatSound = {
    unlock,
    play,
    quiet,
    wake,
    set(value) { on = value === true; settle(); },
  };
})();
