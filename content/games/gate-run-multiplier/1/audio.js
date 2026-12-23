// Short tones made in the page. Nothing is loaded. Sound starts only after the child has pressed
// something, stops on pause and stop, and is silent whenever the host says sound is off.
(() => {
  'use strict';
  const TUNES = {
    pick: [[440, 0.06]],
    lock: [[330, 0.09]],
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

  function play(name) {
    if (!on || !ctx || ctx.state !== 'running' || !TUNES[name]) return;
    let at = ctx.currentTime;
    for (const [pitch, seconds] of TUNES[name]) {
      const tone = ctx.createOscillator();
      const level = ctx.createGain();
      tone.type = 'triangle';
      tone.frequency.value = pitch;
      level.gain.setValueAtTime(0.12, at);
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

  window.GateSound = {
    unlock,
    play,
    quiet,
    wake,
    set(value) { on = value === true; settle(); },
  };
})();
