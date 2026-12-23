(() => {
  'use strict';

  // Short made-up tones, only after the child has touched the game, and only when the host says sound is on.
  let ctx = null;
  let enabled = false;
  let paused = false;
  let stopped = false;
  let touched = false;

  function context() {
    if (!enabled || paused || stopped || !touched) return null;
    if (!ctx) {
      const Ctor = window.AudioContext || window.webkitAudioContext;
      if (!Ctor) return null;
      try {
        ctx = new Ctor();
      } catch {
        return null;
      }
    }
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    return ctx;
  }

  function tone(from, to, seconds, wave, peak) {
    const audio = context();
    if (!audio) return;
    try {
      const osc = audio.createOscillator();
      const gain = audio.createGain();
      const now = audio.currentTime;
      osc.type = wave;
      osc.frequency.setValueAtTime(from, now);
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, to), now + seconds);
      gain.gain.setValueAtTime(peak, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + seconds);
      osc.connect(gain);
      gain.connect(audio.destination);
      osc.start(now);
      osc.stop(now + seconds);
    } catch {
      // The browser refused to play; the game goes on without sound.
    }
  }

  function syncPower() {
    if (!ctx) return;
    if (!enabled || paused || stopped) {
      if (ctx.state === 'running') ctx.suspend().catch(() => {});
    } else if (ctx.state === 'suspended' && touched) ctx.resume().catch(() => {});
  }

  window.L5Audio = {
    unlock() { touched = true; syncPower(); },
    setEnabled(on) { enabled = Boolean(on); syncPower(); },
    setPaused(on) { paused = Boolean(on); syncPower(); },
    stop() {
      stopped = true;
      if (ctx) { ctx.close().catch(() => {}); ctx = null; }
    },
    playPick() { tone(520, 640, 0.07, 'triangle', 0.08); },
    playLock() { tone(440, 660, 0.1, 'triangle', 0.1); },
    playRight() { tone(523, 784, 0.16, 'triangle', 0.13); },
    playRetry() { tone(300, 220, 0.16, 'sine', 0.09); },
    playRun() { tone(392, 1046, 0.3, 'triangle', 0.13); },
    playFinish() { tone(523, 1046, 0.24, 'triangle', 0.13); },
  };
})();
