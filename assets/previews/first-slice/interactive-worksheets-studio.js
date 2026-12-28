// Interactive Worksheets Studio runtime (offline file:// compatible, zero innerHTML)
const DRAFT_KEY = 'gek_ws_preview_draft_v1';

function createEmptyState() {
  return { fields: {}, pads: {} };
}

function isPlainRecord(val) {
  return typeof val === 'object' && val !== null && !Array.isArray(val);
}

function sanitizePadRecord(rawPad) {
  if (!isPlainRecord(rawPad)) return null;
  if (Array.isArray(rawPad.picks)) {
    const slot = Number.isInteger(rawPad.activeSlot) && rawPad.activeSlot >= 0 ? rawPad.activeSlot : 0;
    const picks = rawPad.picks.map((pk) => (Number.isInteger(pk) && pk >= 0 && pk <= 10 ? pk : null));
    return { activeSlot: slot, picks };
  }
  if (Array.isArray(rawPad.seq)) {
    return { seq: rawPad.seq.filter((n) => Number.isInteger(n)) };
  }
  const h = Number(rawPad.h);
  const t = Number(rawPad.t);
  const o = Number(rawPad.o);
  if (!Number.isInteger(h) || h < 0 || !Number.isInteger(t) || t < 0 || !Number.isInteger(o) || o < 0) {
    return null;
  }
  return { h: Math.min(1000, h), t: Math.min(1000, t), o: Math.min(1000, o) };
}

function loadValidatedDraft() {
  let raw = null;
  try {
    raw = window.localStorage.getItem(DRAFT_KEY);
  } catch (err) {
    return { state: createEmptyState(), status: 'unavailable', detail: String(err) };
  }
  if (raw === null || raw === '') {
    return { state: createEmptyState(), status: 'ready', detail: '' };
  }
  let parsed = null;
  try {
    parsed = JSON.parse(raw);
  } catch (err) {
    return { state: createEmptyState(), status: 'damaged', detail: String(err) };
  }
  if (!isPlainRecord(parsed)) {
    return { state: createEmptyState(), status: 'damaged', detail: 'Draft root is not an object' };
  }
  if ((parsed.fields !== undefined && !isPlainRecord(parsed.fields)) ||
      (parsed.pads !== undefined && !isPlainRecord(parsed.pads))) {
    return { state: createEmptyState(), status: 'damaged', detail: 'Draft fields/pads shape invalid' };
  }
  const clean = createEmptyState();
  let hadInvalidEntry = false;
  if (parsed.fields) {
    for (const [k, v] of Object.entries(parsed.fields)) {
      if (typeof v === 'string' || typeof v === 'boolean') clean.fields[k] = v;
      else if (typeof v === 'number' && Number.isFinite(v)) clean.fields[k] = String(v);
      else hadInvalidEntry = true;
    }
  }
  if (parsed.pads) {
    for (const [k, v] of Object.entries(parsed.pads)) {
      const cleanPad = sanitizePadRecord(v);
      if (cleanPad) clean.pads[k] = cleanPad;
      else hadInvalidEntry = true;
    }
  }
  return {
    state: clean,
    status: hadInvalidEntry ? 'damaged' : 'loaded',
    detail: hadInvalidEntry ? 'Ignored malformed draft entries' : ''
  };
}

const loadedDraft = loadValidatedDraft();
let state = loadedDraft.state;
let draftDamaged = loadedDraft.status === 'damaged';
window.DRAFT_KEY = DRAFT_KEY;
window.state = state;

function clearNode(node) {
  if (!node) return;
  while (node.firstChild) node.removeChild(node.firstChild);
}

function makeEl(tag, opts = {}, children = []) {
  const el = document.createElement(tag);
  if (opts.className) el.className = opts.className;
  if (opts.text !== undefined) el.textContent = String(opts.text);
  if (opts.type) el.type = opts.type;
  if (opts.value !== undefined) el.value = String(opts.value);
  if (opts.title) el.title = opts.title;
  if (opts.disabled) el.disabled = true;
  if (opts.style) Object.assign(el.style, opts.style);
  if (opts.attrs) {
    for (const [k, v] of Object.entries(opts.attrs)) el.setAttribute(k, String(v));
  }
  if (opts.onClick) el.addEventListener('click', opts.onClick);
  if (opts.onInput) el.addEventListener('input', opts.onInput);
  if (opts.onChange) el.addEventListener('change', opts.onChange);
  for (const child of children) {
    if (child) el.appendChild(child);
  }
  return el;
}

function updateSavePillUi() {
  const pill = document.getElementById('saveStatusPill');
  if (!pill) return;
  if (draftDamaged) {
    pill.textContent = '⚠️ Damaged Local Draft Ignored — Click Here to Reset Storage';
    pill.style.background = '#FEE2E2';
    pill.style.color = '#991B1B';
    pill.style.borderColor = '#DC2626';
    pill.style.cursor = 'pointer';
    return;
  }
  pill.style.background = '';
  pill.style.color = '';
  pill.style.borderColor = '';
  pill.style.cursor = '';
  if (loadedDraft.status === 'unavailable') {
    pill.textContent = 'Local Storage Unavailable — Draft Not Saved';
  } else if (loadedDraft.status === 'loaded') {
    pill.textContent = 'Saved Draft Restored';
  } else {
    pill.textContent = 'Draft Auto-Save Ready';
  }
}

function saveDraft() {
  const pill = document.getElementById('saveStatusPill');
  try {
    window.localStorage.setItem(DRAFT_KEY, JSON.stringify(state));
    draftDamaged = false;
    if (pill) {
      pill.style.background = '';
      pill.style.color = '';
      pill.style.borderColor = '';
      pill.style.cursor = '';
      pill.textContent = `Draft Saved (${new Date().toLocaleTimeString()})`;
    }
  } catch (err) {
    if (pill) pill.textContent = `Local Storage Unavailable — Draft Not Saved (${err ? 'offline' : ''})`;
  }
}
window.saveDraft = saveDraft;

function toggleComicTheme() {
  const isComic = document.body.classList.toggle('comic-mode');
  const btn = document.getElementById('styleToggleBtn');
  if (btn) btn.textContent = isComic ? '🎨 Style: Comic Color' : '📄 Style: Clean Classic';
}
window.toggleComicTheme = toggleComicTheme;

function switchTab(tab) {
  const map = [
    ['curr', 'viewCurr', 'tabBtnCurr'],
    ['l1', 'viewL1', 'tabBtnL1'],
    ['l2', 'viewL2', 'tabBtnL2'],
    ['l3', 'viewL3', 'tabBtnL3'],
    ['l5', 'viewL5', 'tabBtnL5']
  ];
  for (const [code, viewId, btnId] of map) {
    const viewEl = document.getElementById(viewId);
    const btnEl = document.getElementById(btnId);
    if (viewEl) viewEl.style.display = tab === code ? 'block' : 'none';
    if (btnEl) btnEl.setAttribute('aria-selected', String(tab === code));
  }
  window.scrollTo({ top: 0, behavior: 'auto' });
}
window.switchTab = switchTab;

function renderStaticBlocks(elId, h, t, o) {
  const host = document.getElementById(elId);
  if (!host) return;
  clearNode(host);
  const row = makeEl('div', { style: { display: 'flex', flexWrap: 'wrap', gap: '8px', alignItems: 'flex-end' } });
  for (let i = 0; i < h; i++) {
    row.appendChild(makeEl('img', { attrs: { src: '../../shared/v1/math/base-ten-flat.svg', alt: '100', width: '44', height: '44' } }));
  }
  if (t === 0) {
    row.appendChild(makeEl('span', {
      text: '0 Tens',
      style: { border: '1.5px dashed #64748B', padding: '4px 8px', borderRadius: '6px', fontSize: '12px', fontWeight: '700' }
    }));
  }
  for (let i = 0; i < t; i++) {
    row.appendChild(makeEl('img', { attrs: { src: '../../shared/v1/math/base-ten-rod.svg', alt: '10', width: '8', height: '44' } }));
  }
  for (let i = 0; i < o; i++) {
    row.appendChild(makeEl('img', { attrs: { src: '../../shared/v1/math/base-ten-unit.svg', alt: '1', width: '12', height: '12' } }));
  }
  host.appendChild(row);
}

function ensurePadCounts(padId) {
  const cur = state.pads[padId];
  if (!isPlainRecord(cur) || !Number.isInteger(cur.h) || !Number.isInteger(cur.t) || !Number.isInteger(cur.o)) {
    state.pads[padId] = { h: 0, t: 0, o: 0 };
  }
  return state.pads[padId];
}

function renderStampCanvasShapes(canvasEl, p) {
  clearNode(canvasEl);
  if (p.h === 0 && p.t === 0 && p.o === 0) {
    canvasEl.appendChild(makeEl('span', {
      text: 'Empty pad — use the buttons or H / T / O count boxes above to stamp Squares (100), Lines (10), and Dots (1)!',
      style: { color: '#64748B', fontSize: '13px' }
    }));
    return;
  }
  const appendCapped = (count, cls, titleTxt, bodyTxt, unitName) => {
    const shown = Math.min(40, count);
    for (let i = 0; i < shown; i++) {
      canvasEl.appendChild(makeEl('span', { className: cls, title: titleTxt, text: bodyTxt }));
    }
    if (count > shown) {
      canvasEl.appendChild(makeEl('span', {
        text: `+${count - shown} more ${unitName} (${count} total)`,
        style: { fontSize: '12px', fontWeight: '800', padding: '2px 8px', borderRadius: '999px', background: '#DBEAFE', color: '#1E3A8A', border: '1.5px solid #1E40AF' }
      }));
    }
  };
  appendCapped(p.h, 'sh-sq', '100', '100', 'Hundreds');
  appendCapped(p.t, 'sh-ln', '10', '', 'Tens');
  appendCapped(p.o, 'sh-dt', '1', '', 'Ones');
}

function buildStampPadControls(padId, host) {
  const titleEl = makeEl('strong', { style: { fontSize: '13px' } });
  const btnDefs = [
    ['+□ 100', () => modPad(padId, 'h', 1)],
    ['-100', () => modPad(padId, 'h', -1)],
    ['+| 10', () => modPad(padId, 't', 1)],
    ['-10', () => modPad(padId, 't', -1)],
    ['+● 1', () => modPad(padId, 'o', 1)],
    ['-1', () => modPad(padId, 'o', -1)],
    ['Split 100→10T', () => splitPad(padId)],
    ['Split 10→10O', () => splitTenPad(padId)],
    ['Clear', () => resetPad(padId)]
  ];
  const btnRow = makeEl('div', { style: { display: 'flex', flexWrap: 'wrap', gap: '5px' } },
    btnDefs.map(([lbl, fn]) => makeEl('button', { type: 'button', className: 'btn', text: lbl, onClick: fn }))
  );
  const makeCountInput = (placeKey, placeLbl) => {
    const inp = makeEl('input', {
      type: 'number',
      attrs: { min: '0', max: '1000', 'aria-label': `${placeLbl} count for ${padId}` },
      style: { width: '68px', padding: '4px 6px', fontWeight: '800', border: '1.5px solid #475569', borderRadius: '6px' },
      onInput: () => {
        const rawVal = inp.value.trim();
        const n = rawVal === '' ? 0 : Number(rawVal);
        if (Number.isInteger(n) && n >= 0 && n <= 1000) {
          const p = ensurePadCounts(padId);
          p[placeKey] = n;
          syncStampPadView(padId);
          saveDraft();
        }
      }
    });
    const wrap = makeEl('label', {
      style: { display: 'inline-flex', alignItems: 'center', gap: '4px', fontSize: '12px', fontWeight: '800' }
    }, [makeEl('span', { text: `${placeLbl}:` }), inp]);
    return { wrap, inp };
  };
  const hCtl = makeCountInput('h', 'H');
  const tCtl = makeCountInput('t', 'T');
  const oCtl = makeCountInput('o', 'O');
  const directRow = makeEl('div', {
    style: { display: 'flex', flexWrap: 'wrap', gap: '10px', alignItems: 'center', marginTop: '6px' }
  }, [
    makeEl('span', { text: 'Direct Counts (any valid trade up to 1,000):', style: { fontSize: '12px', color: '#334155', fontWeight: '700' } }),
    hCtl.wrap, tCtl.wrap, oCtl.wrap
  ]);
  const topRow = makeEl('div', {
    style: { display: 'flex', flexWrap: 'wrap', gap: '6px', alignItems: 'center', justifyContent: 'space-between' }
  }, [titleEl, btnRow]);
  const canvasEl = makeEl('div', { className: 'stamp-canvas' });
  const root = makeEl('div', { className: 'stamp-pad' }, [topRow, directRow, canvasEl]);
  clearNode(host);
  host.appendChild(root);
  host._padRefs = { titleEl, canvasEl, hInp: hCtl.inp, tInp: tCtl.inp, oInp: oCtl.inp, label: 'Shorthand Block Stamp Pad' };
}

function syncStampPadView(padId, labelOverride) {
  const host = document.getElementById(padId);
  if (!host) return;
  if (!host._padRefs) buildStampPadControls(padId, host);
  const refs = host._padRefs;
  if (labelOverride) refs.label = labelOverride;
  const p = ensurePadCounts(padId);
  const total = 100 * p.h + 10 * p.t + p.o;
  refs.titleEl.textContent = `${refs.label}: ${p.h} Hundreds · ${p.t} Tens · ${p.o} Ones (= ${total})`;
  if (document.activeElement !== refs.hInp) refs.hInp.value = String(p.h);
  if (document.activeElement !== refs.tInp) refs.tInp.value = String(p.t);
  if (document.activeElement !== refs.oInp) refs.oInp.value = String(p.o);
  renderStampCanvasShapes(refs.canvasEl, p);
}

function mountStampPad(padId, label) {
  ensurePadCounts(padId);
  syncStampPadView(padId, label || 'Shorthand Block Stamp Pad');
}
window.mountStampPad = mountStampPad;

function modPad(padId, k, d) {
  const p = ensurePadCounts(padId);
  p[k] = Math.max(0, Math.min(1000, p[k] + d));
  syncStampPadView(padId);
  saveDraft();
}
window.modPad = modPad;

function splitPad(padId) {
  const p = ensurePadCounts(padId);
  if (p.h >= 1 && p.t + 10 <= 1000) {
    p.h -= 1;
    p.t += 10;
    syncStampPadView(padId);
    saveDraft();
  }
}
window.splitPad = splitPad;

function splitTenPad(padId) {
  const p = ensurePadCounts(padId);
  if (p.t >= 1 && p.o + 10 <= 1000) {
    p.t -= 1;
    p.o += 10;
    syncStampPadView(padId);
    saveDraft();
  }
}
window.splitTenPad = splitTenPad;

function resetPad(padId) {
  state.pads[padId] = { h: 0, t: 0, o: 0 };
  syncStampPadView(padId);
  saveDraft();
}
window.resetPad = resetPad;

function clearLessonDraft(prefix) {
  for (const k of Object.keys(state.fields)) {
    if (k.startsWith(`${prefix}_`)) delete state.fields[k];
  }
  for (const k of Object.keys(state.pads)) {
    if (k.includes(`_${prefix}_`)) delete state.pads[k];
  }
  saveDraft();
  window.location.reload();
}
window.clearLessonDraft = clearLessonDraft;

const NL_CONFIGS = {
  nl_l3_gp1: { min: 200, max: 300, step: 10, slots: ['240'] },
  nl_l3_ip1: { min: 0, max: 1000, step: 100, slots: ['A (300)', 'B (800)'] },
  nl_l3_ip2: { min: 700, max: 800, step: 10, slots: ['C (720)', 'D (790)'] }
};

function mountNumberLineWidget(nlId) {
  const cfg = NL_CONFIGS[nlId];
  const host = document.getElementById(nlId);
  if (!cfg || !host) return;
  if (!isPlainRecord(state.pads[nlId]) || !Array.isArray(state.pads[nlId].picks)) {
    state.pads[nlId] = { activeSlot: 0, picks: cfg.slots.map(() => null) };
  }
  const st = state.pads[nlId];
  clearNode(host);
  if (cfg.slots.length > 1) {
    const slotRow = makeEl('div', {
      style: { display: 'flex', gap: '8px', marginBottom: '8px', flexWrap: 'wrap', alignItems: 'center' }
    }, [makeEl('span', { text: 'Now plotting:', style: { fontSize: '13px', fontWeight: '800' } })]);
    cfg.slots.forEach((lbl, idx) => {
      slotRow.appendChild(makeEl('button', {
        type: 'button',
        className: `btn${st.activeSlot === idx ? ' btn-primary' : ''}`,
        text: `Blimp ${lbl}${st.picks[idx] !== null ? ' ✓' : ''}`,
        onClick: () => setNlSlot(nlId, idx)
      }));
    });
    host.appendChild(slotRow);
  }
  const grid = makeEl('div', {
    style: { display: 'grid', gridTemplateColumns: 'repeat(11,1fr)', gap: '4px', alignItems: 'end', padding: '10px 6px', background: '#FFFFFF', border: '2px solid #94A3B8', borderRadius: '10px' }
  });
  for (let t = 0; t <= 10; t++) {
    const isMajor = t === 0 || t === 5 || t === 10;
    const val = cfg.min + t * cfg.step;
    const badges = [];
    st.picks.forEach((pk, idx) => { if (pk === t) badges.push(cfg.slots[idx].split(' ')[0]); });
    const picked = badges.length > 0;
    grid.appendChild(makeEl('div', { style: { textAlign: 'center' } }, [
      makeEl('div', { text: picked ? `🎈${badges.join(',')}` : '', style: { minHeight: '22px', fontSize: '11.5px', fontWeight: '900', color: '#1D4ED8' } }),
      makeEl('button', {
        type: 'button',
        className: `btn${picked ? ' btn-accent' : ''}`,
        text: '|',
        style: { width: '100%', justifyContent: 'center', padding: isMajor ? '9px 2px' : '6px 2px', fontSize: '12px' },
        attrs: { 'aria-label': `Tick ${t} of 10${isMajor ? ` (${val})` : ''}` },
        onClick: () => pickNlTick(nlId, t)
      }),
      makeEl('div', { text: isMajor ? val.toLocaleString() : '·', style: { minHeight: '18px', fontSize: '11.5px', fontWeight: '800', marginTop: '3px' } })
    ]));
  }
  host.appendChild(grid);
}
window.mountNumberLineWidget = mountNumberLineWidget;

function setNlSlot(nlId, slotIdx) {
  state.pads[nlId].activeSlot = slotIdx;
  mountNumberLineWidget(nlId);
}
window.setNlSlot = setNlSlot;

function pickNlTick(nlId, tickIdx) {
  const st = state.pads[nlId];
  st.picks[st.activeSlot] = tickIdx;
  if (st.picks.length > 1 && st.activeSlot === 0 && st.picks[1] === null) st.activeSlot = 1;
  mountNumberLineWidget(nlId);
  saveDraft();
}
window.pickNlTick = pickNlTick;

const ORD_CONFIGS = {
  ord_l3_gp4: { nums: [419, 194, 491, 409], dirLabel: 'Least → Greatest' },
  ord_l3_ip5: { nums: [763, 673, 736, 637], dirLabel: 'Least → Greatest' },
  ord_l3_ip6: { nums: [508, 850, 580, 805], dirLabel: 'Greatest → Least' }
};

function mountOrderWidget(ordId) {
  const cfg = ORD_CONFIGS[ordId];
  const host = document.getElementById(ordId);
  if (!cfg || !host) return;
  if (!isPlainRecord(state.pads[ordId]) || !Array.isArray(state.pads[ordId].seq)) {
    state.pads[ordId] = { seq: [] };
  }
  const seq = state.pads[ordId].seq;
  clearNode(host);
  const cardsRow = makeEl('div', { style: { display: 'flex', gap: '8px', flexWrap: 'wrap' } },
    cfg.nums.map((n) => {
      const used = seq.includes(n);
      return makeEl('button', {
        type: 'button',
        className: `btn${used ? '' : ' btn-primary'}`,
        text: `🎈 ${n}`,
        disabled: used,
        style: used ? { opacity: '0.45' } : undefined,
        onClick: () => pushOrd(ordId, n)
      });
    })
  );
  const actionsRow = makeEl('div', { style: { display: 'flex', gap: '6px' } }, [
    makeEl('button', { type: 'button', className: 'btn', text: 'Undo', onClick: () => undoOrd(ordId) }),
    makeEl('button', { type: 'button', className: 'btn', text: 'Clear', onClick: () => clearOrd(ordId) })
  ]);
  const slotsLine = makeEl('div', { style: { fontSize: '13.5px', fontWeight: '800' } }, [
    makeEl('span', { text: `${cfg.dirLabel}:  ` })
  ]);
  [0, 1, 2, 3].forEach((i) => {
    slotsLine.appendChild(makeEl('span', {
      text: seq[i] !== undefined ? String(seq[i]) : '___',
      style: { display: 'inline-flex', minWidth: '68px', justifyContent: 'center', padding: '6px 10px', border: '2px solid #0F172A', borderRadius: '8px', background: '#FFF', fontWeight: '900' }
    }));
    if (i < 3) slotsLine.appendChild(makeEl('span', { text: ' → ', style: { fontWeight: '900' } }));
  });
  host.appendChild(makeEl('div', { className: 'stamp-pad' }, [
    makeEl('div', { style: { display: 'flex', flexWrap: 'wrap', gap: '8px', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' } }, [cardsRow, actionsRow]),
    slotsLine
  ]));
}
window.mountOrderWidget = mountOrderWidget;

function pushOrd(ordId, n) {
  const seq = state.pads[ordId].seq;
  if (!seq.includes(n) && seq.length < 4) {
    seq.push(n);
    mountOrderWidget(ordId);
    saveDraft();
  }
}
window.pushOrd = pushOrd;

function undoOrd(ordId) {
  state.pads[ordId].seq.pop();
  mountOrderWidget(ordId);
  saveDraft();
}
window.undoOrd = undoOrd;

function clearOrd(ordId) {
  state.pads[ordId].seq = [];
  mountOrderWidget(ordId);
  saveDraft();
}
window.clearOrd = clearOrd;

function valOf(id) {
  const el = document.getElementById(id);
  return el ? String(el.value || '') : '';
}

function checkedOf(id) {
  const el = document.getElementById(id);
  return Boolean(el && el.checked);
}

function normInt(v) {
  const s = String(v || '').trim().replace(/,/g, '');
  return /^\d+$/.test(s) ? Number(s) : NaN;
}

function normWord(v) {
  return String(v || '').toLowerCase().trim().replace(/\s+/g, ' ');
}

function parseStrictAdditionTerms(raw) {
  const trimmed = String(raw || '').trim();
  if (!trimmed || trimmed.startsWith('+') || trimmed.endsWith('+') || /\+\s*\+/.test(trimmed)) return null;
  const parts = trimmed.split('+').map((s) => s.trim().replace(/,/g, ''));
  if (!parts.length || !parts.every((p) => /^\d+$/.test(p))) return null;
  return parts.map(Number);
}

function checkExpandedPlaceValue(raw, target) {
  const nums = parseStrictAdditionTerms(raw);
  if (!nums || nums.length > 3) return false;
  const sum = nums.reduce((a, b) => a + b, 0);
  if (sum !== target) return false;
  const nonZero = nums.filter((n) => n > 0).sort((a, b) => b - a);
  const h = Math.floor(target / 100) * 100;
  const t = Math.floor((target % 100) / 10) * 10;
  const o = target % 10;
  const expected = [h, t, o].filter((n) => n > 0);
  if (target === 0) return nums.length === 1 && nums[0] === 0;
  return JSON.stringify(nonZero) === JSON.stringify(expected);
}
window.checkExpandedPlaceValue = checkExpandedPlaceValue;

function termsPartitionMatchesCounts(terms, counts) {
  const nonZeroTerms = terms.filter((n) => n > 0);
  const targetH = counts.h * 100;
  const targetT = counts.t * 10;
  const targetO = counts.o;
  const nonZeroPlaces = (targetH > 0 ? 1 : 0) + (targetT > 0 ? 1 : 0) + (targetO > 0 ? 1 : 0);
  if (nonZeroPlaces >= 2 && nonZeroTerms.length < 2) return false;
  if (nonZeroTerms.length > 30) return false;

  function assignIdx(idx, sumH, sumT, sumO) {
    if (idx === nonZeroTerms.length) {
      return sumH === targetH && sumT === targetT && sumO === targetO;
    }
    const v = nonZeroTerms[idx];
    if (v % 100 === 0 && sumH + v <= targetH && assignIdx(idx + 1, sumH + v, sumT, sumO)) return true;
    if (v % 10 === 0 && sumT + v <= targetT && assignIdx(idx + 1, sumH, sumT + v, sumO)) return true;
    if (sumO + v <= targetO && assignIdx(idx + 1, sumH, sumT, sumO + v)) return true;
    return false;
  }
  return assignIdx(0, 0, 0, 0);
}

function checkDecompositionEquationMatchesCounts(raw, counts, target, altBundledCounts = null) {
  const str = String(raw || '').trim();
  if (!str || str.startsWith('=') || str.endsWith('=')) return false;
  const sides = str.split('=');
  if (sides.length > 2) return false;
  const parsedSides = [];
  for (const side of sides) {
    const terms = parseStrictAdditionTerms(side);
    if (!terms) return false;
    if (terms.reduce((a, b) => a + b, 0) !== target) return false;
    parsedSides.push(terms);
  }
  const candidateCounts = altBundledCounts ? [counts, altBundledCounts] : [counts];
  return parsedSides.some((terms) => {
    const hasPlus = terms.length >= 2 || ((counts.h > 0 ? 1 : 0) + (counts.t > 0 ? 1 : 0) + (counts.o > 0 ? 1 : 0) <= 1);
    return hasPlus && candidateCounts.some((c) => termsPartitionMatchesCounts(terms, c));
  });
}
window.checkDecompositionEquationMatchesCounts = checkDecompositionEquationMatchesCounts;

function showRes(id, kind, text) {
  const el = document.getElementById(id);
  if (!el) return;
  el.className = `result-tag ${kind === 'ok' ? 'res-ok' : kind === 'parent' ? 'res-parent' : 'res-retry'}`;
  el.textContent = `${kind === 'ok' ? '[✓ Correct] ' : kind === 'parent' ? '[Saved for Parent Review] ' : '[! Try Again] '}${text}`;
}

function gradeL1Guided() {
  const g1 = normInt(valOf('l1_gp1_std')) === 354 && checkExpandedPlaceValue(valOf('l1_gp1_exp'), 354) && normWord(valOf('l1_gp1_wrd')) === 'three hundred fifty-four';
  showRes('res_l1_gp1', g1 ? 'ok' : 'retry', g1 ? '354 = 300 + 50 + 4 = three hundred fifty-four!' : 'Check standard (354), expanded (300 + 50 + 4), and hyphenated word form.');

  const p2 = ensurePadCounts('builder_l1_gp2');
  const g2 = p2.h === 6 && p2.t === 0 && p2.o === 9 && normInt(valOf('l1_gp2_std')) === 609 && checkExpandedPlaceValue(valOf('l1_gp2_exp'), 609);
  showRes('res_l1_gp2', g2 ? 'ok' : 'retry', g2 ? 'Great zero-tens guard on 609!' : 'Stamp 6 Hundreds, 0 Tens, 9 Ones, and write 609 and 600 + 9.');

  const g3 = normInt(valOf('l1_gp3_std')) === 742 && normWord(valOf('l1_gp3_wrd')) === 'seven hundred forty-two';
  showRes('res_l1_gp3', g3 ? 'ok' : 'retry', g3 ? 'Unscrambled 742 (seven hundred forty-two)!' : 'Remember 700 is hundreds, 40 is tens (spelled forty-two), 2 is ones.');

  const g4 = normWord(valOf('l1_gp4_wrd')) === 'eight hundred fourteen' && checkExpandedPlaceValue(valOf('l1_gp4_exp'), 840);
  showRes('res_l1_gp4', g4 ? 'ok' : 'retry', g4 ? 'Nailed teen (eight hundred fourteen) vs. tens (800 + 40)!' : 'Check eight hundred fourteen and 800 + 40.');
}

function gradeL1() {
  gradeL1Guided();
  const i1 = normInt(valOf('l1_ip1_std')) === 276 && checkExpandedPlaceValue(valOf('l1_ip1_exp'), 276) && normWord(valOf('l1_ip1_wrd')) === 'two hundred seventy-six';
  showRes('res_l1_ip1', i1 ? 'ok' : 'retry', i1 ? 'All 3 forms of 276 match!' : 'Check 276, 200 + 70 + 6, and two hundred seventy-six.');

  const i2 = normInt(valOf('l1_ip2_std')) === 503 && normWord(valOf('l1_ip2_wrd')) === 'five hundred three';
  showRes('res_l1_ip2', i2 ? 'ok' : 'retry', i2 ? '503 = five hundred three!' : 'Check zero tens in 503 and make sure there is no word "and".');

  const i3 = normInt(valOf('l1_ip3_as')) === 0 && normWord(valOf('l1_ip3_aw')) === 'zero' &&
    normInt(valOf('l1_ip3_bs')) === 68 && checkExpandedPlaceValue(valOf('l1_ip3_be'), 68) && normWord(valOf('l1_ip3_bw')) === 'sixty-eight';
  showRes('res_l1_ip3', i3 ? 'ok' : 'retry', i3 ? 'Both 0 (zero) and 68 (60 + 8, sixty-eight) are right!' : 'Check Tray A (0, zero) and Tray B (68, 60 + 8, sixty-eight).');

  const i4 = normInt(valOf('l1_ip4_std')) === 319 && checkExpandedPlaceValue(valOf('l1_ip4_exp'), 319);
  showRes('res_l1_ip4', i4 ? 'ok' : 'retry', i4 ? '319 = 300 + 10 + 9!' : 'Nineteen is 1 ten (10) and 9 ones (9).');

  const checkedRadio = document.querySelector('input[name="l1_ip5"]:checked');
  const r5 = checkedRadio ? checkedRadio.value : '';
  showRes('res_l1_ip5', r5 === '950' ? 'ok' : 'retry', r5 === '950' ? '950 is nine hundred fifty!' : 'Nine hundred fifty has 9 hundreds, 5 tens, and 0 ones.');

  const i6 = normInt(valOf('l1_ip6_std')) === 936 && normWord(valOf('l1_ip6_wrd')) === 'nine hundred thirty-six';
  showRes('res_l1_ip6', i6 ? 'ok' : 'retry', i6 ? '936 = nine hundred thirty-six!' : 'Put 900 first, then 30, then 6.');

  const i7 = checkExpandedPlaceValue(valOf('l1_ip7_exp'), 708) && normWord(valOf('l1_ip7_wrd')) === 'seven hundred eight';
  showRes('res_l1_ip7', i7 ? 'ok' : 'retry', i7 ? '708 = 700 + 8 = seven hundred eight!' : 'Check expanded form (700 + 8) and word form (seven hundred eight).');

  const i8 = normInt(valOf('l1_ip8_std')) === 1000 && normWord(valOf('l1_ip8_wrd')) === 'one thousand';
  showRes('res_l1_ip8', i8 ? 'ok' : 'retry', i8 ? '1,000 = one thousand!' : '10 hundreds make 1,000 (one thousand).');

  const aeAuto = normInt(valOf('l1_ae_std')) === 805 && checkExpandedPlaceValue(valOf('l1_ae_exp'), 805);
  const hasTxt = valOf('l1_ae_txt').trim().length >= 10;
  showRes('res_l1_ae', (aeAuto && hasTxt) ? 'parent' : 'retry', (aeAuto && hasTxt) ? '805 & 800 + 5 verified! Written explanation saved for Parent Review.' : 'Enter 805, 800 + 5, and write a sentence explaining why 85 is eighty-five.');
}
window.gradeL1 = gradeL1;

function checkTwoDistinctWaysItem(padIdA, eqIdA, padIdB, eqIdB, target, resId) {
  const pA = ensurePadCounts(padIdA);
  const pB = ensurePadCounts(padIdB);
  const valA = 100 * pA.h + 10 * pA.t + pA.o;
  const valB = 100 * pB.h + 10 * pB.t + pB.o;
  const distinct = !(pA.h === pB.h && pA.t === pB.t && pA.o === pB.o);
  const eqAOk = checkDecompositionEquationMatchesCounts(valOf(eqIdA), pA, target);
  const eqBOk = checkDecompositionEquationMatchesCounts(valOf(eqIdB), pB, target);
  const ok = valA === target && valB === target && distinct && eqAOk && eqBOk;
  showRes(
    resId,
    ok ? 'ok' : 'retry',
    ok
      ? `Two distinct valid ways to make ${target} (${pA.h}H+${pA.t}T+${pA.o}O and ${pB.h}H+${pB.t}T+${pB.o}O) with matching equations verified!`
      : `Stamp two DIFFERENT combinations that both total ${target}, and write a matching addition equation for each way's blocks.`
  );
}

function gradeL2() {
  const pGp1 = ensurePadCounts('stamp_l2_gp1');
  const okGp1 = pGp1.h === 1 && pGp1.t === 15 && pGp1.o === 3 && checkDecompositionEquationMatchesCounts(valOf('l2_gp1_eq'), pGp1, 253);
  showRes('res_l2_gp1', okGp1 ? 'ok' : 'retry', okGp1 ? '1H + 15T + 3O (100 + 150 + 3 = 253)!' : 'Stamp 1 Hundred, 15 Tens, and 3 Ones, and write the matching equation (100 + 150 + 3 = 253).');

  const okGp2 = normInt(valOf('l2_gp2_std')) === 538 &&
    checkDecompositionEquationMatchesCounts(valOf('l2_gp2_eq'), { h: 4, t: 13, o: 8 }, 538, { h: 5, t: 3, o: 8 });
  showRes('res_l2_gp2', okGp2 ? 'ok' : 'retry', okGp2 ? 'Composed 400 + 130 + 8 = 538!' : 'Bundle 10 tens into 1 hundred: write 538 and 400 + 130 + 8 = 538.');

  const pGp3 = ensurePadCounts('stamp_l2_gp3');
  const okGp3 = pGp3.h <= 3 && (100 * pGp3.h + 10 * pGp3.t + pGp3.o === 426) && checkDecompositionEquationMatchesCounts(valOf('l2_gp3_eq'), pGp3, 426);
  showRes('res_l2_gp3', okGp3 ? 'ok' : 'retry', okGp3 ? `Accepted valid decomposition (${pGp3.h}H + ${pGp3.t}T + ${pGp3.o}O = 426) & matching equation!` : 'Use 3 or fewer Hundreds totaling 426, and write an equation matching your stamped blocks.');

  checkTwoDistinctWaysItem('stamp_l2_gp4a', 'l2_gp4a_eq', 'stamp_l2_gp4b', 'l2_gp4b_eq', 308, 'res_l2_gp4');
  checkTwoDistinctWaysItem('stamp_l2_ip1a', 'l2_ip1a_eq', 'stamp_l2_ip1b', 'l2_ip1b_eq', 534, 'res_l2_ip1');

  const okIp2 = normInt(valOf('l2_ip2_std')) === 274 &&
    checkDecompositionEquationMatchesCounts(valOf('l2_ip2_eq'), { h: 1, t: 17, o: 4 }, 274, { h: 2, t: 7, o: 4 });
  const okIp3 = normInt(valOf('l2_ip3_std')) === 638 &&
    checkDecompositionEquationMatchesCounts(valOf('l2_ip3_eq'), { h: 6, t: 2, o: 18 }, 638, { h: 6, t: 3, o: 8 });
  showRes('res_l2_ip23', (okIp2 && okIp3) ? 'ok' : 'retry', (okIp2 && okIp3) ? '274 (100 + 170 + 4 = 274) and 638 (600 + 20 + 18 = 638) composed accurately!' : 'Enter both totals (274 and 638) and matching equations (100 + 170 + 4 = 274 and 600 + 20 + 18 = 638).');

  const pIp4 = ensurePadCounts('stamp_l2_ip4');
  const okIp4 = pIp4.h <= 3 && (100 * pIp4.h + 10 * pIp4.t + pIp4.o === 517) && checkDecompositionEquationMatchesCounts(valOf('l2_ip4_eq'), pIp4, 517);
  showRes('res_l2_ip4', okIp4 ? 'ok' : 'retry', okIp4 ? `Accepted valid jammed-chute build (${pIp4.h}H + ${pIp4.t}T + ${pIp4.o}O = 517) & matching equation!` : 'Stamp 3 or fewer Hundreds totaling 517 and write an equation matching your stamped blocks.');

  const okIp5 = checkedOf('l2_ip5_0') && checkedOf('l2_ip5_1') && checkedOf('l2_ip5_2') && !checkedOf('l2_ip5_3') && checkedOf('l2_ip5_4');
  showRes('res_l2_ip5', okIp5 ? 'ok' : 'retry', okIp5 ? 'Found all 4 expressions equal to 460 (A, B, C, E)!' : 'Check every expression carefully—note that D (300 + 60 + 10) equals 370, not 460!');

  const okIp6 = normInt(valOf('l2_ip6_a')) === 12 && normInt(valOf('l2_ip6_b')) === 15;
  showRes('res_l2_ip6', okIp6 ? 'ok' : 'retry', okIp6 ? '12 tens and 15 ones!' : '(a) 600 + ?0 + 5 = 725; (b) 700 + 10 + ? = 725.');

  checkTwoDistinctWaysItem('stamp_l2_ip7a', 'l2_ip7a_eq', 'stamp_l2_ip7b', 'l2_ip7b_eq', 604, 'res_l2_ip7');

  const okAe = normInt(valOf('l2_ae_nova')) === 284 && normInt(valOf('l2_ae_leo')) === 284 && valOf('l2_ae_txt').trim().length >= 10;
  showRes('res_l2_ae', okAe ? 'parent' : 'retry', okAe ? 'Both equal 284! Written explanation saved for Parent Review.' : 'Find both totals (284 and 284) and explain Leo\'s fair trade.');
}
window.gradeL2 = gradeL2;

function gradeL3() {
  const gp1Ok = normInt(valOf('l3_gp1_step')) === 10 && state.pads.nl_l3_gp1 && state.pads.nl_l3_gp1.picks[0] === 4;
  showRes('res_l3_gp1', gp1Ok ? 'ok' : 'retry', gp1Ok ? '1 tick = 10, and Blimp 240 plotted on the 4th tick!' : 'Enter 10 for the tick jump and click the 4th tick after 200 (1 tick left of 250) for 240.');

  const gp2Ok = valOf('l3_gp2_sym') === '>' && valOf('l3_gp2_plc') === 'tens';
  showRes('res_l3_gp2', gp2Ok ? 'ok' : 'retry', gp2Ok ? '573 > 537 (7 tens > 3 tens broke the tie)!' : 'Compare hundreds (tied at 5), then check tens (7 tens vs. 3 tens).');

  const gp3Ok = valOf('l3_gp3_sym') === '<';
  showRes('res_l3_gp3', gp3Ok ? 'ok' : 'retry', gp3Ok ? '609 < 690 (0 tens < 9 tens)!' : 'Compare tens: 609 has 0 tens while 690 has 9 tens.');

  const gp4Ok = JSON.stringify((state.pads.ord_l3_gp4 || {}).seq) === JSON.stringify([194, 409, 419, 491]);
  showRes('res_l3_gp4', gp4Ok ? 'ok' : 'retry', gp4Ok ? '194 < 409 < 419 < 491!' : 'Order from smallest to largest: 194 first, then compare tens of 409, 419, and 491.');

  const ip1Picks = (state.pads.nl_l3_ip1 || { picks: [] }).picks;
  showRes('res_l3_ip1', (ip1Picks[0] === 3 && ip1Picks[1] === 8) ? 'ok' : 'retry', (ip1Picks[0] === 3 && ip1Picks[1] === 8) ? 'Blimp A plotted at 300 and Blimp B plotted at 800!' : 'Ticks count by 100s: plot Blimp A on tick 3 (300) and Blimp B on tick 8 (800).');

  const ip2Picks = (state.pads.nl_l3_ip2 || { picks: [] }).picks;
  showRes('res_l3_ip2', (ip2Picks[0] === 2 && ip2Picks[1] === 9) ? 'ok' : 'retry', (ip2Picks[0] === 2 && ip2Picks[1] === 9) ? 'Blimp C plotted at 720 and Blimp D plotted at 790!' : 'Ticks count by 10s: plot Blimp C on tick 2 (720) and Blimp D on tick 9 (790).');

  const ip3Ok = normInt(valOf('l3_ip3_p')) === 460 && normInt(valOf('l3_ip3_q')) === 485;
  showRes('res_l3_ip3', ip3Ok ? 'ok' : 'retry', ip3Ok ? 'Point P = 460 and halfway Point Q = 485!' : 'Check P (6th tick after 400) and Q (halfway between 480 and 490).');

  const ip4Ok = valOf('l3_ip4_a') === '<' && valOf('l3_ip4_b') === '<' && valOf('l3_ip4_c') === '=' && valOf('l3_ip4_d') === '>';
  showRes('res_l3_ip4', ip4Ok ? 'ok' : 'retry', ip4Ok ? 'All 4 comparisons (<, <, =, >) are spot-on!' : 'Re-check hundreds, tens, and ones for each pair (remember 300 + 70 + 6 = 376!).');

  const ip5Ok = JSON.stringify((state.pads.ord_l3_ip5 || {}).seq) === JSON.stringify([637, 673, 736, 763]);
  showRes('res_l3_ip5', ip5Ok ? 'ok' : 'retry', ip5Ok ? 'Least to Greatest: 637, 673, 736, 763!' : 'Start with the 600s (637 then 673), then the 700s (736 then 763).');

  const ip6Ok = JSON.stringify((state.pads.ord_l3_ip6 || {}).seq) === JSON.stringify([850, 805, 580, 508]);
  showRes('res_l3_ip6', ip6Ok ? 'ok' : 'retry', ip6Ok ? 'Greatest to Least: 850, 805, 580, 508!' : 'Careful: put the LARGEST number first (850 > 805 > 580 > 508)!');

  const ip7Ok = !checkedOf('l3_ip7_0') && checkedOf('l3_ip7_1') && checkedOf('l3_ip7_2') && !checkedOf('l3_ip7_3') && checkedOf('l3_ip7_4');
  showRes('res_l3_ip7', ip7Ok ? 'ok' : 'retry', ip7Ok ? 'Zapped Blimps B (365), C (509), and E (592)!' : 'Check which numbers are BOTH greater than 350 AND less than 600.');

  const ip8Ok = normInt(valOf('l3_ip8_l')) === 540 && normInt(valOf('l3_ip8_r')) === 504 && valOf('l3_ip8_sym') === '>';
  showRes('res_l3_ip8', ip8Ok ? 'ok' : 'retry', ip8Ok ? '540 > 504!' : 'Write 540 for five hundred forty, 504 for five hundred four, and compare them.');

  const extRaw = valOf('l3_ext_num').trim();
  const extMsg = extRaw ? (normInt(extRaw) === 468 ? ' ★ Bonus Riddle 468 solved!' : ' (Hint for optional riddle: check even numbers > 467!)') : '';
  const aeOk = valOf('l3_ae_sym') === '<' && valOf('l3_ae_txt').trim().length >= 10;
  showRes('res_l3_ae', aeOk ? 'parent' : 'retry', aeOk ? `89 < 301 verified! Written explanation saved for Parent Review.${extMsg}` : 'Select < for 89 < 301 and write a sentence explaining why 89 has 0 hundreds while 301 has 3 hundreds.');
}
window.gradeL3 = gradeL3;

function gradeL5() {
  const gp1Ok = normInt(valOf('l5_gp1_tl')) === 537 && normInt(valOf('l5_gp1_tm')) === 557 && normInt(valOf('l5_gp1_hl')) === 447 && normInt(valOf('l5_gp1_hm')) === 647;
  showRes('res_l5_gp1', gp1Ok ? 'ok' : 'retry', gp1Ok ? 'Compass locked: 537, 557, 447, and 647!' : 'Check each shift from 547: 10 less = 537, 10 more = 557, 100 less = 447, 100 more = 647.');

  const gp2Ok = normInt(valOf('l5_gp2_a')) === 406 && normInt(valOf('l5_gp2_b')) === 496;
  showRes('res_l5_gp2', gp2Ok ? 'ok' : 'retry', gp2Ok ? '396 + 10 = 406 (39 tens -> 40 tens) and 396 + 100 = 496!' : 'Read 396 as 39 tens and 6 ones: 1 more ten makes 40 tens and 6 ones (406), and 100 more is 496.');

  const gp3Ok = normInt(valOf('l5_gp3_a')) === 593 && normInt(valOf('l5_gp3_b')) === 503;
  showRes('res_l5_gp3', gp3Ok ? 'ok' : 'retry', gp3Ok ? '603 - 10 = 593 (60 tens -> 59 tens) and 603 - 100 = 503!' : 'Read 603 as 60 tens and 3 ones: 1 less ten is 59 tens (593), and 100 less is 503.');

  const gp4Ok = normInt(valOf('l5_gp4_1')) === 375 && normInt(valOf('l5_gp4_2')) === 385 && normInt(valOf('l5_gp4_3')) === 285;
  showRes('res_l5_gp4', gp4Ok ? 'ok' : 'retry', gp4Ok ? '275 -> 375 -> 385 -> 285!' : 'Follow one arrow at a time: 275 + 100 = 375, then + 10 = 385, then - 100 = 285.');

  const ip1Ok = normInt(valOf('l5_ip1_tl')) === 718 && normInt(valOf('l5_ip1_tm')) === 738 && normInt(valOf('l5_ip1_hl')) === 628 && normInt(valOf('l5_ip1_hm')) === 828;
  showRes('res_l5_ip1', ip1Ok ? 'ok' : 'retry', ip1Ok ? 'All 4 compass shifts from 728 verified!' : 'Check 728: 10 less (718), 10 more (738), 100 less (628), and 100 more (828).');

  const ip2Ok = normInt(valOf('l5_ip2_a')) === 502 && normInt(valOf('l5_ip2_b')) === 809;
  showRes('res_l5_ip2', ip2Ok ? 'ok' : 'retry', ip2Ok ? '502 and 809!' : 'Use total tens: 49 tens + 1 ten = 50 tens (502), and 79 tens + 1 ten = 80 tens (809).');

  const ip3Ok = normInt(valOf('l5_ip3_a')) === 498 && normInt(valOf('l5_ip3_b')) === 290;
  showRes('res_l5_ip3', ip3Ok ? 'ok' : 'retry', ip3Ok ? '498 and 290!' : 'Use total tens: 50 tens - 1 ten = 49 tens (498), and 30 tens - 1 ten = 29 tens (290).');

  const ip4Ok = normInt(valOf('l5_ip4_a')) === 64 && normInt(valOf('l5_ip4_b')) === 1000;
  showRes('res_l5_ip4', ip4Ok ? 'ok' : 'retry', ip4Ok ? '64 and 1,000!' : '164 - 100 leaves 64, and 900 + 100 reaches 1,000.');

  const ip5Ok = normInt(valOf('l5_ip5_1')) === 496 && normInt(valOf('l5_ip5_2')) === 506 && normInt(valOf('l5_ip5_3')) === 606 && normInt(valOf('l5_ip5_4')) === 596;
  showRes('res_l5_ip5', ip5Ok ? 'ok' : 'retry', ip5Ok ? '486 -> 496 -> 506 -> 606 -> 596!' : 'Check each step carefully (especially 496 + 10 = 506 and 606 - 10 = 596).');

  const ip6Ok = valOf('l5_ip6_a') === '+100' && valOf('l5_ip6_b') === '-10' && valOf('l5_ip6_c') === '-10' && valOf('l5_ip6_d') === '-100';
  showRes('res_l5_ip6', ip6Ok ? 'ok' : 'retry', ip6Ok ? 'All 4 elevator jumps (+100, -10, -10, -100) identified!' : 'Check which place changed and whether the floor went up or down (note 804 -> 794 is -10!).');

  const ip7Ok = checkedOf('l5_ip7_0') && checkedOf('l5_ip7_1') && checkedOf('l5_ip7_2') && !checkedOf('l5_ip7_3') && checkedOf('l5_ip7_4');
  showRes('res_l5_ip7', ip7Ok ? 'ok' : 'retry', ip7Ok ? 'Found all 4 clues equal to 510 (A, B, C, E)!' : 'Check each clue—note D (100 more than 400) equals 500, not 510.');

  const ip8Ok = normInt(valOf('l5_ip8_s1')) === 705 && normInt(valOf('l5_ip8_s2')) === 605;
  showRes('res_l5_ip8', ip8Ok ? 'ok' : 'retry', ip8Ok ? 'Step 1 = 705 and Final Floor = 605!' : 'First find 10 more than 695 (705), then find 100 less than 705 (605).');

  const extRaw = valOf('l5_ext_num').trim();
  const extMsg = extRaw ? (normInt(extRaw) === 494 ? ' ★ Bonus Riddle Floor 494 solved (and 100 more is 594)!' : ' (Hint for optional riddle: find 10 less than 504!)') : '';
  const aeOk = normInt(valOf('l5_ae_val')) === 307 && valOf('l5_ae_txt').trim().length >= 10;
  showRes('res_l5_ae', aeOk ? 'parent' : 'retry', aeOk ? `307 verified! Written explanation saved for Parent Review.${extMsg}` : 'Enter 307 and write a sentence explaining how 29 tens + 1 ten bundles into 30 tens (307).');
}
window.gradeL5 = gradeL5;

function initStudioUiBindings() {
  updateSavePillUi();
  const pill = document.getElementById('saveStatusPill');
  if (pill) {
    pill.addEventListener('click', () => {
      if (draftDamaged) saveDraft();
    });
  }
  document.querySelectorAll('[data-switch-tab]').forEach((btn) => {
    btn.addEventListener('click', () => switchTab(btn.getAttribute('data-switch-tab')));
  });
  document.querySelectorAll('[data-clear-draft]').forEach((btn) => {
    btn.addEventListener('click', () => clearLessonDraft(btn.getAttribute('data-clear-draft')));
  });
  const styleBtn = document.getElementById('styleToggleBtn');
  if (styleBtn) styleBtn.addEventListener('click', toggleComicTheme);
  const gradeMap = [
    ['gradeL1Btn', gradeL1],
    ['gradeL2Btn', gradeL2],
    ['gradeL3Btn', gradeL3],
    ['gradeL5Btn', gradeL5]
  ];
  for (const [id, fn] of gradeMap) {
    const btn = document.getElementById(id);
    if (btn) btn.addEventListener('click', fn);
  }
  document.querySelectorAll('[data-draft]').forEach((el) => {
    const key = el.type === 'radio' ? el.name : el.id;
    if (el.type === 'checkbox') {
      el.checked = Boolean(state.fields[key]);
      el.addEventListener('change', () => { state.fields[key] = el.checked; saveDraft(); });
    } else if (el.type === 'radio') {
      if (state.fields[key] === el.value) el.checked = true;
      el.addEventListener('change', () => { if (el.checked) { state.fields[key] = el.value; saveDraft(); } });
    } else {
      if (typeof state.fields[key] === 'string') el.value = state.fields[key];
      el.addEventListener('input', () => { state.fields[key] = el.value; saveDraft(); });
    }
  });

  renderStaticBlocks('vis-l1-gp1', 3, 5, 4);
  renderStaticBlocks('vis-l1-ip1', 2, 7, 6);
  renderStaticBlocks('vis-l1-ip2', 5, 0, 3);
  mountStampPad('builder_l1_gp2', 'Skybridge Forge Builder');
  mountStampPad('stamp_l2_gp1', 'Shorthand Block Stamp Pad');
  mountStampPad('stamp_l2_gp3', 'Shorthand Block Stamp Pad');
  mountStampPad('stamp_l2_gp4a', 'Way 1 Stamp Pad');
  mountStampPad('stamp_l2_gp4b', 'Way 2 Stamp Pad');
  mountStampPad('stamp_l2_ip1a', 'Way 1 Stamp Pad');
  mountStampPad('stamp_l2_ip1b', 'Way 2 Stamp Pad');
  mountStampPad('stamp_l2_ip4', 'Shorthand Block Stamp Pad');
  mountStampPad('stamp_l2_ip7a', 'Way 1 Stamp Pad');
  mountStampPad('stamp_l2_ip7b', 'Way 2 Stamp Pad');
  mountNumberLineWidget('nl_l3_gp1');
  mountNumberLineWidget('nl_l3_ip1');
  mountNumberLineWidget('nl_l3_ip2');
  mountOrderWidget('ord_l3_gp4');
  mountOrderWidget('ord_l3_ip5');
  mountOrderWidget('ord_l3_ip6');
}

initStudioUiBindings();
