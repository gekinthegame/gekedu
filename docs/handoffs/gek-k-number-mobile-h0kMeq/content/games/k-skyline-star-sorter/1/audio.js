(() => {
  'use strict';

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
      try { ctx = new Ctor(); } catch { return null; }
    }
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    return ctx;
  }

  function chime(from, to, seconds, wave = 'sine', peak = 0.09) {
    const audio = context();
    if (!audio) return;
    try {
      const osc = audio.createOscillator();
      const gain = audio.createGain();
      const now = audio.currentTime;
      osc.type = wave;
      osc.frequency.setValueAtTime(from, now);
      osc.frequency.exponentialRampToValueAtTime(Math.max(80, to), now + seconds);
      gain.gain.setValueAtTime(peak, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + seconds);
      osc.connect(gain);
      gain.connect(audio.destination);
      osc.start(now);
      osc.stop(now + seconds);
    } catch {
      // Audio unavailable; remain quiet.
    }
  }

  function syncPower() {
    if (!ctx) return;
    if (!enabled || paused || stopped) {
      if (ctx.state === 'running') ctx.suspend().catch(() => {});
    } else if (ctx.state === 'suspended' && touched) ctx.resume().catch(() => {});
  }

  window.GKAudio = {
    unlock() { touched = true; syncPower(); },
    setEnabled(on) { enabled = Boolean(on); syncPower(); },
    setPaused(on) { paused = Boolean(on); syncPower(); },
    stop() {
      stopped = true;
      if (ctx) { ctx.close().catch(() => {}); ctx = null; }
    },
    playTap() { chime(480, 560, 0.08, 'triangle', 0.07); },
    playSend() { chime(420, 580, 0.1, 'triangle', 0.08); },
    playRight() { chime(523, 784, 0.2, 'sine', 0.11); },
    playTryAgain() { chime(330, 294, 0.18, 'sine', 0.07); },
    playFinish() { chime(523, 988, 0.26, 'triangle', 0.1); },
  };
})();
