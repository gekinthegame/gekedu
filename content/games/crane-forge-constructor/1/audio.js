(() => {
  'use strict';

  let ctx = null;
  let enabled = false;
  let paused = false;
  let stopped = false;
  let userInteracted = false;

  function activeContext() {
    if (!enabled || paused || stopped || !userInteracted) return null;
    if (!ctx) {
      const Ctor = window.AudioContext || window.webkitAudioContext;
      if (!Ctor) return null;
      try {
        ctx = new Ctor();
      } catch {
        return null;
      }
    }
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function tone(freqStart, freqEnd, durationSec, wave, gainPeak) {
    const audio = activeContext();
    if (!audio) return;
    try {
      const osc = audio.createOscillator();
      const gain = audio.createGain();
      const now = audio.currentTime;
      osc.type = wave;
      osc.frequency.setValueAtTime(freqStart, now);
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), now + durationSec);
      gain.gain.setValueAtTime(gainPeak, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + durationSec);
      osc.connect(gain);
      gain.connect(audio.destination);
      osc.start(now);
      osc.stop(now + durationSec);
    } catch {
      // Audio playback blocked or unavailable in this browser context.
    }
  }

  function syncPower() {
    if (!ctx) return;
    if (!enabled || paused || stopped) {
      if (ctx.state === 'running') {
        ctx.suspend().catch(() => {});
      }
    } else if (ctx.state === 'suspended' && userInteracted) {
      ctx.resume().catch(() => {});
    }
  }

  window.ForgeAudio = {
    unlock() {
      userInteracted = true;
      syncPower();
    },
    setEnabled(nextEnabled) {
      enabled = Boolean(nextEnabled);
      syncPower();
    },
    setPaused(nextPaused) {
      paused = Boolean(nextPaused);
      syncPower();
    },
    stop() {
      stopped = true;
      if (ctx) {
        ctx.close().catch(() => {});
        ctx = null;
      }
    },
    playZap(unit) {
      const pitch = unit === 'hundreds' ? 320 : unit === 'tens' ? 480 : 660;
      tone(pitch * 1.35, pitch, 0.09, 'sine', 0.12);
    },
    playSplit() {
      tone(220, 620, 0.16, 'triangle', 0.12);
    },
    playJump() {
      tone(340, 560, 0.1, 'sine', 0.1);
    },
    playLock() {
      tone(440, 660, 0.12, 'triangle', 0.12);
    },
    playRight() {
      tone(523, 784, 0.16, 'triangle', 0.14);
    },
    playRetry() {
      tone(300, 220, 0.16, 'sine', 0.1);
    },
    playFinish() {
      tone(523, 1046, 0.24, 'triangle', 0.14);
    },
  };
})();
