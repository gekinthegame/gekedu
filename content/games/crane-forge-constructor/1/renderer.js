(() => {
  'use strict';

  const BASE_W = 960;
  const BASE_H = 270;
  const ART_SOURCES = {
    stage1: 'art/stage-1.webp',
    stage2: 'art/stage-2.webp',
    stage3: 'art/stage-3-boss.webp',
    nova1: 'art/nova-run-1.png',
    nova2: 'art/nova-run-2.png',
    nova3: 'art/nova-run-3.png',
    nova4: 'art/nova-run-4.png',
    novaDash: 'art/guide-dash.png',
    bossIdle: 'art/boss-idle.png',
    bossHit: 'art/boss-hit.png',
    bossWin: 'art/boss-victory.png',
    leoTalk: 'art/hq-leo-talk.png',
    leoCheer: 'art/hq-leo-cheer.png',
    cloud100: 'art/minion-cloud-100.png',
    cloud10: 'art/minion-cloud-10.png',
    cloud1: 'art/minion-cloud-1.png',
    cloudSplit: 'art/minion-cloud-split.png',
  };

  const UNIT_META = {
    hundreds: { key: 'cloud100', label: '100', color: '#f59e0b' },
    tens: { key: 'cloud10', label: '10', color: '#38bdf8' },
    ones: { key: 'cloud1', label: '1', color: '#34d399' },
  };

  let canvas = null;
  let ctx = null;
  const images = {};
  let cloudBoxes = [];

  const sceneState = {
    mode: 'fast',
    reducedMotion: false,
    paused: false,
    pending: false,
    finished: false,
    sceneRole: 'main',
    bossPhase: 'none',
    item: null,
    counts: { hundreds: 0, tens: 0, ones: 0 },
    typedValue: '',
    novaX: 180,
    jumpTicks: 0,
    aimedUnit: null,
    outcomeKind: null,
    reactionTicks: 0,
    beamUnit: null,
    beamTicks: 0,
    phase: 0,
  };

  function loadArt() {
    if (typeof Image !== 'function') return;
    for (const [key, src] of Object.entries(ART_SOURCES)) {
      const img = new Image();
      img.src = src;
      images[key] = img;
    }
  }

  function readyImg(key) {
    const img = images[key];
    return img && img.complete && img.naturalWidth > 0 ? img : null;
  }

  function syncCanvasScale() {
    if (!canvas || !ctx) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const wantW = Math.round(BASE_W * dpr);
    const wantH = Math.round(BASE_H * dpr);
    if (canvas.width !== wantW || canvas.height !== wantH) {
      canvas.width = wantW;
      canvas.height = wantH;
    }
    if (typeof ctx.setTransform === 'function') {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
  }

  function drawBackdrop(role) {
    const bgKey = role === 'boss' ? 'stage3' : role === 'bonus' ? 'stage2' : 'stage1';
    const bg = readyImg(bgKey);
    if (!bg) {
      ctx.fillStyle = '#0f2544';
      ctx.fillRect(0, 0, BASE_W, BASE_H);
      return;
    }
    const animate = sceneState.mode === 'fast' && !sceneState.reducedMotion && !sceneState.paused;
    const shift = animate ? (sceneState.phase * 18) % BASE_W : 0;
    ctx.drawImage(bg, -shift, 0, BASE_W, BASE_H);
    if (shift > 0) {
      ctx.drawImage(bg, BASE_W - shift, 0, BASE_W, BASE_H);
    }
    ctx.fillStyle = 'rgba(9, 23, 44, 0.35)';
    ctx.fillRect(0, 0, BASE_W, BASE_H);
  }

  function drawDeckAndLeo(celebrating) {
    ctx.fillStyle = '#1e3a5f';
    ctx.fillRect(0, 244, BASE_W, 26);
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(0, 244, BASE_W, 4);

    ctx.fillStyle = '#0d203b';
    ctx.fillRect(14, 14, 108, 108);
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 2;
    ctx.strokeRect(14, 14, 108, 108);

    const leo = readyImg(celebrating ? 'leoCheer' : 'leoTalk');
    if (leo) {
      ctx.drawImage(leo, 20, 18, 96, 76);
    }
    ctx.fillStyle = '#fef08a';
    ctx.font = 'bold 24px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('LEO', 68, 115);
  }

  function drawNova(celebrating) {
    const animate = sceneState.mode === 'fast' && !sceneState.reducedMotion && !sceneState.paused;
    const frameIndex = animate ? (Math.floor(sceneState.phase * 6) % 4) + 1 : 1;
    const jumping = sceneState.jumpTicks > 0;
    const key = celebrating || jumping ? 'novaDash' : `nova${frameIndex}`;
    const sprite = readyImg(key) || readyImg('nova1');
    const jumpArc = jumping ? Math.sin((sceneState.jumpTicks / 6) * Math.PI) * 52 : 0;
    const bob = animate && !jumping ? Math.sin(sceneState.phase * 6) * 3 : 0;
    const drawY = 152 - jumpArc + bob;

    if (sprite) {
      ctx.drawImage(sprite, sceneState.novaX, drawY, 92, 92);
    } else {
      ctx.fillStyle = '#fde047';
      ctx.fillRect(sceneState.novaX + 18, drawY + 12, 52, 74);
    }
  }

  function drawBossSprite() {
    if (sceneState.sceneRole !== 'boss' || sceneState.bossPhase === 'none') return;
    const bossKey =
      sceneState.bossPhase === 'victory'
        ? 'bossWin'
        : sceneState.bossPhase === 'hit'
          ? 'bossHit'
          : 'bossIdle';
    const boss = readyImg(bossKey);
    if (boss) {
      ctx.drawImage(boss, 796, 16, 144, 144);
    }
  }

  function drawStack({ x, y, count, w, h, cols, gap, color }) {
    const shown = Math.min(count, 30);
    ctx.fillStyle = color;
    ctx.strokeStyle = '#081529';
    ctx.lineWidth = 1.5;
    for (let i = 0; i < shown; i += 1) {
      const col = i % cols;
      const row = Math.floor(i / cols);
      const bx = x + col * (w + gap);
      const by = y - row * (h + gap);
      ctx.fillRect(bx, by, w, h);
      ctx.strokeRect(bx, by, w, h);
    }
  }

  function computeCloudBoxes() {
    const pieces = sceneState.item?.data?.pieces || [];
    if (!pieces.length) return [];
    const span = sceneState.sceneRole === 'boss' ? 430 : 520;
    const stepX = span / pieces.length;
    const animate = sceneState.mode === 'fast' && !sceneState.reducedMotion && !sceneState.paused;
    return pieces.map((unit, idx) => {
      const cx = 290 + stepX * idx + stepX * 0.5;
      const bob = animate ? Math.sin(sceneState.phase * 2.5 + idx) * 4 : 0;
      const cy = 62 + bob;
      return { unit, cx, cy, r: 44 };
    });
  }

  function drawBuildScene() {
    cloudBoxes = computeCloudBoxes();
    for (const box of cloudBoxes) {
      const meta = UNIT_META[box.unit];
      if (sceneState.aimedUnit === box.unit) {
        ctx.strokeStyle = '#fde047';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(box.cx, box.cy, 44, 0, Math.PI * 2);
        ctx.stroke();
      }
      if (sceneState.beamUnit === box.unit && sceneState.beamTicks > 0) {
        ctx.strokeStyle = meta.color;
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.moveTo(sceneState.novaX + 46, 178);
        ctx.lineTo(box.cx, box.cy);
        ctx.stroke();
      }
      const cloud = readyImg(meta.key);
      if (cloud) {
        ctx.drawImage(cloud, box.cx - 38, box.cy - 38, 76, 76);
      } else {
        ctx.fillStyle = meta.color;
        ctx.beginPath();
        ctx.arc(box.cx, box.cy, 32, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 24px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`+${meta.label}`, box.cx, box.cy + 58);
    }

    drawStack({ x: 278, y: 224, count: sceneState.counts.hundreds, w: 22, h: 14, cols: 6, gap: 3, color: '#f59e0b' });
    drawStack({ x: 468, y: 218, count: sceneState.counts.tens, w: 12, h: 20, cols: 10, gap: 3, color: '#38bdf8' });
    drawStack({ x: 658, y: 226, count: sceneState.counts.ones, w: 11, h: 11, cols: 10, gap: 4, color: '#34d399' });
  }

  function drawEntryScene() {
    cloudBoxes = [];
    const boxX = 330;
    const boxY = 58;
    const boxW = 360;
    const boxH = 128;
    ctx.fillStyle = '#0b1f3a';
    ctx.fillRect(boxX, boxY, boxW, boxH);
    ctx.strokeStyle = sceneState.pending ? '#fde047' : '#38bdf8';
    ctx.lineWidth = 3;
    ctx.strokeRect(boxX, boxY, boxW, boxH);

    ctx.fillStyle = '#93c5fd';
    ctx.font = 'bold 24px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('BEACON DISPLAY', boxX + boxW / 2, boxY + 38);

    ctx.fillStyle = '#fde047';
    ctx.font = 'bold 48px ui-monospace, monospace';
    ctx.fillText(sceneState.typedValue || '---', boxX + boxW / 2, boxY + 102);
  }

  function outcomeBannerSpec() {
    if (sceneState.pending) {
      return { label: 'LOCKED IN', bg: 'rgba(11, 31, 58, 0.92)', border: '#fde047', text: '#fde047' };
    }
    if (sceneState.reactionTicks > 0 && sceneState.outcomeKind) {
      if (sceneState.outcomeKind === 'right') {
        return { label: '✓ SPAN LOCKED!', bg: 'rgba(20, 83, 45, 0.92)', border: '#4ade80', text: '#ffffff' };
      }
      if (sceneState.outcomeKind === 'retry') {
        return { label: '✗ TRY AGAIN', bg: 'rgba(127, 29, 29, 0.92)', border: '#fca5a5', text: '#ffffff' };
      }
      return { label: '✗ ITEM DONE', bg: 'rgba(120, 53, 15, 0.92)', border: '#fde047', text: '#ffffff' };
    }
    return null;
  }

  function drawStatusTag() {
    const spec = outcomeBannerSpec();
    if (!spec) return;
    ctx.fillStyle = spec.bg;
    ctx.fillRect(350, 12, 260, 42);
    ctx.strokeStyle = spec.border;
    ctx.lineWidth = 2;
    ctx.strokeRect(350, 12, 260, 42);
    ctx.fillStyle = spec.text;
    ctx.font = 'bold 24px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(spec.label, 480, 41);
  }

  function render() {
    if (!canvas || !ctx) return;
    syncCanvasScale();
    const celebrating = sceneState.outcomeKind === 'right' && sceneState.reactionTicks > 0;
    drawBackdrop(sceneState.sceneRole);
    drawDeckAndLeo(celebrating);
    drawNova(celebrating);
    drawBossSprite();

    if (sceneState.item?.itemType === 'build-number') {
      drawBuildScene();
    } else if (sceneState.item?.itemType === 'number-entry') {
      drawEntryScene();
    } else {
      cloudBoxes = [];
    }
    drawStatusTag();
  }

  window.ForgeRenderer = {
    attach(canvasEl) {
      canvas = canvasEl;
      ctx = canvasEl && typeof canvasEl.getContext === 'function' ? canvasEl.getContext('2d') : null;
      loadArt();
      syncCanvasScale();
      render();
    },
    update(patch) {
      Object.assign(sceneState, patch);
      render();
    },
    advance(dtSec) {
      if (sceneState.mode === 'fast' && !sceneState.reducedMotion && !sceneState.paused) {
        sceneState.phase += dtSec;
      }
      render();
    },
    nearestUnit(xPos) {
      if (!cloudBoxes.length) return null;
      let best = cloudBoxes[0];
      let bestDist = Math.abs(xPos + 46 - best.cx);
      for (let i = 1; i < cloudBoxes.length; i += 1) {
        const dist = Math.abs(xPos + 46 - cloudBoxes[i].cx);
        if (dist < bestDist) {
          best = cloudBoxes[i];
          bestDist = dist;
        }
      }
      return best.unit;
    },
    hitTest(clientX, clientY) {
      if (!canvas || typeof canvas.getBoundingClientRect !== 'function') return null;
      const rect = canvas.getBoundingClientRect();
      if (!rect.width || !rect.height) return null;
      const x = ((clientX - rect.left) / rect.width) * BASE_W;
      const y = ((clientY - rect.top) / rect.height) * BASE_H;
      for (const box of cloudBoxes) {
        if (Math.hypot(x - box.cx, y - box.cy) <= box.r) {
          return { unit: box.unit, x: Math.max(120, Math.min(760, box.cx - 46)) };
        }
      }
      return null;
    },
  };
})();
