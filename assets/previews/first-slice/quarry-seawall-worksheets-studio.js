// Quarry Seawall Interactive Worksheets Studio runtime (39/39 required tasks + 3 extensions, fault-safe localStorage)
(() => {
  const DRAFT_KEY = 'gek_quarry_seawall_ws_draft_v1';
  const MAX_H = 20, MAX_T = 200, MAX_O = 2000;
  const BUNDLE = window.QUARRY_SEAWALL_STUDIO_DATA || { lessons: [], controls: {} };
  const { lessons: LESSONS, controls: CONTROLS } = BUNDLE;
  const isObj = (v) => typeof v === 'object' && v !== null && !Array.isArray(v);
  const emptyDraft = () => ({ activeLesson: 'm2-l01', inputs: {}, multi: {}, pad: { h: 0, t: 0, o: 0 } });

  // Explicit AG0046 -> canonical itemId migration table keyed by exact question identity (QG-R4)
  const LEGACY_ID_MAP = {
    'l01-gp1': 'm2-l01-gp1', 'l01-gp2': 'm2-l01-gp2', 'l01-gp3': 'm2-l01-gp3',
    'l01-ip1': 'm2-l01-ip1', 'l01-ip2': 'm2-l01-ip3', 'l01-ip3': 'm2-l01-ip4',
    'l01-ip4': 'm2-l01-ip5', 'l01-ip5': 'm2-l01-ip6', 'l01-ip6': 'm2-l01-ip7', 'l01-ae1': 'm2-l01-ae1',
    'l04-gp1': 'm2-l04-gp1', 'l04-gp2': 'm2-l04-gp2', 'l04-ip1': 'm2-l04-ip1',
    'l04-ip2': 'm2-l04-ip3', 'l04-ip3': 'm2-l04-ip4', 'l04-ip4': 'm2-l04-ip8', 'l04-ip5': 'm2-l04-ip6', 'l04-ae1': 'm2-l04-ae1',
    'l05-gp1': 'm2-l05-gp1', 'l05-gp2': 'm2-l05-gp2', 'l05-gp3': 'm2-l05-gp3',
    'l05-ip1': 'm2-l05-ip1', 'l05-ip2': 'm2-l05-ip3', 'l05-ip3': 'm2-l05-ip5',
    'l05-ip4': 'm2-l05-ip6', 'l05-ip5': 'm2-l05-ip7', 'l05-ae1': 'm2-l05-ae1'
  };

  const VALID_INPUT_KEYS = new Set();
  const VALID_MULTI_KEYS = new Set();
  for (const [id, c] of Object.entries(CONTROLS)) {
    if (c.kind === 'number') VALID_INPUT_KEYS.add(id);
    else if (c.kind === 'multi') VALID_MULTI_KEYS.add(id);
    else if (c.kind === 'num-and-eq') { VALID_INPUT_KEYS.add(`${id}_num`); VALID_INPUT_KEYS.add(`${id}_eq`); }
    else if (c.kind === 'two-numbers' || c.kind === 'pair-sum-100') { VALID_INPUT_KEYS.add(`${id}_a`); VALID_INPUT_KEYS.add(`${id}_b`); }
    else if (c.kind === 'choice-and-number') { VALID_INPUT_KEYS.add(`${id}_choice`); VALID_INPUT_KEYS.add(`${id}_num`); }
    else if (c.kind === 'partial-sums-3digit') ['h', 't', 'o', 'total'].forEach((s) => VALID_INPUT_KEYS.add(`${id}_${s}`));
    else { VALID_INPUT_KEYS.add(`${id}_num`); VALID_INPUT_KEYS.add(`${id}_txt`); }
  }

  function resolveInputKey(k) {
    if (VALID_INPUT_KEYS.has(k)) return { key: k, migrated: false };
    const m = /^([a-z0-9-]+?)(_(?:num|txt))?$/.exec(k);
    if (!m || !LEGACY_ID_MAP[m[1]]) return null;
    const mapped = `${LEGACY_ID_MAP[m[1]]}${m[2] || ''}`;
    return VALID_INPUT_KEYS.has(mapped) ? { key: mapped, migrated: true } : null;
  }

  function parseDraftFields(p, d) {
    let bad = false, migrated = false;
    if (typeof p.activeLesson === 'string') {
      if (LESSONS.some((l) => l.id === p.activeLesson)) d.activeLesson = p.activeLesson; else bad = true;
    } else if (p.activeLesson !== undefined) bad = true;
    if (isObj(p.inputs)) {
      const legacyEntries = [];
      for (const [k, v] of Object.entries(p.inputs)) {
        const res = typeof v === 'string' ? resolveInputKey(k) : null;
        if (!res) { bad = true; continue; }
        if (res.migrated) { migrated = true; legacyEntries.push([res.key, v]); } else d.inputs[res.key] = v;
      }
      for (const [k, v] of legacyEntries) if (!(k in d.inputs)) d.inputs[k] = v;
    } else if (p.inputs !== undefined) bad = true;
    if (isObj(p.multi)) {
      for (const [k, v] of Object.entries(p.multi)) {
        const isCanon = VALID_MULTI_KEYS.has(k);
        const mapped = isCanon ? k : (LEGACY_ID_MAP[k] && VALID_MULTI_KEYS.has(LEGACY_ID_MAP[k]) ? LEGACY_ID_MAP[k] : null);
        const okArr = Array.isArray(v) && v.every((n) => Number.isInteger(n) && n >= 0 && n < 10);
        if (!mapped || !okArr) { bad = true; continue; }
        if (!isCanon) migrated = true;
        if (isCanon || !(mapped in d.multi)) d.multi[mapped] = v;
      }
    } else if (p.multi !== undefined) bad = true;
    if (isObj(p.pad)) {
      const { h, t, o } = p.pad;
      const okPad = Number.isInteger(h) && Number.isInteger(t) && Number.isInteger(o) && h >= 0 && h <= MAX_H && t >= 0 && t <= MAX_T && o >= 0 && o <= MAX_O;
      if (okPad) d.pad = { h, t, o }; else bad = true;
    } else if (p.pad !== undefined) bad = true;
    return { bad, migrated };
  }

  // QG-R4: before anything is written, copy an unrecognised draft's exact bytes to a key of its own
  // and show the answers that were recognised. If that copy cannot be made, the draft stays in
  // 'damaged' mode and saveDraft() writes nothing until the parent explicitly resets storage.
  let heldKey = '';
  function holdDraft(raw, recovered) {
    const key = `${DRAFT_KEY}.held.${Date.now()}`;
    try {
      window.localStorage.setItem(key, raw);
      if (window.localStorage.getItem(key) !== raw) throw new Error('ReadbackMismatch');
      heldKey = key;
      return { data: recovered, mode: 'held', unsaved: false, errName: '' };
    } catch (err) {
      return { data: recovered, mode: 'damaged', unsaved: false, errName: err && err.name ? err.name : 'StorageWriteError' };
    }
  }

  function loadDraft() {
    let raw = null;
    try { raw = window.localStorage.getItem(DRAFT_KEY); } catch { return { data: emptyDraft(), mode: 'unavailable', unsaved: false, errName: '' }; }
    if (!raw) return { data: emptyDraft(), mode: 'ready', unsaved: false, errName: '' };
    try {
      const p = JSON.parse(raw);
      if (!isObj(p)) return holdDraft(raw, emptyDraft());
      const d = emptyDraft();
      const { bad, migrated } = parseDraftFields(p, d);
      if (bad) return holdDraft(raw, d);
      if (migrated) {
        try {
          const payload = JSON.stringify(d);
          window.localStorage.setItem(DRAFT_KEY, payload);
          if (window.localStorage.getItem(DRAFT_KEY) !== payload) throw new Error('ReadbackMismatch');
        } catch (err) {
          return { data: d, mode: 'write-failed', unsaved: true, errName: err && err.name ? err.name : 'StorageWriteError' };
        }
      }
      return { data: d, mode: 'restored', unsaved: false, errName: '' };
    } catch { return holdDraft(raw, emptyDraft()); }
  }

  const init = loadDraft();
  let state = init.data, saveMode = init.mode, hasUnsavedChanges = init.unsaved, lastErrorName = init.errName;
  const clearNode = (n) => { while (n && n.firstChild) n.removeChild(n.firstChild); };

  function el(tag, opts = {}, kids = []) {
    const node = document.createElement(tag);
    if (opts.className) node.className = opts.className;
    if (opts.text !== undefined) node.textContent = String(opts.text);
    if (opts.type) node.type = opts.type;
    if (opts.value !== undefined) node.value = String(opts.value);
    if (opts.placeholder) node.placeholder = opts.placeholder;
    if (opts.style) Object.assign(node.style, opts.style);
    if (opts.attrs) for (const [k, v] of Object.entries(opts.attrs)) node.setAttribute(k, String(v));
    if (opts.onClick) node.addEventListener('click', opts.onClick);
    if (opts.onInput) node.addEventListener('input', opts.onInput);
    for (const c of kids) if (c) node.appendChild(c);
    return node;
  }

  function applyAlertPillStyle(pill, text) {
    pill.textContent = text;
    Object.assign(pill.style, { background: '#FEE2E2', color: '#991B1B', borderColor: '#DC2626', cursor: 'pointer' });
  }

  function updateSaveStatusUi() {
    const pill = document.getElementById('saveStatusPill'), banner = document.getElementById('saveFailureBanner'), bannerTxt = document.getElementById('saveFailureText');
    const showAlert = saveMode === 'write-failed' || (saveMode === 'unavailable' && hasUnsavedChanges);
    const blocked = saveMode === 'damaged' && hasUnsavedChanges;
    if (banner) {
      banner.style.display = showAlert || blocked ? 'flex' : 'none';
      if (showAlert && bannerTxt) bannerTxt.textContent = `⚠️ Local storage write failed (${lastErrorName || 'storage blocked'}) — your latest edits are NOT saved and will revert or be lost if you reload!`;
      if (blocked && bannerTxt) bannerTxt.textContent = `⚠️ An earlier draft could not be read and a safe copy could not be made (${lastErrorName || 'storage error'}). Nothing is being saved over it. Use "Reset Storage & Save Current Work" only if you want to replace it with what is on screen now.`;
    }
    if (!pill) return;
    if (showAlert) return applyAlertPillStyle(pill, '⚠️ Save Failed (Unsaved Edits) — Click to Retry');
    if (saveMode === 'damaged') return applyAlertPillStyle(pill, '⚠️ Earlier Draft Unreadable — Not Saving Over It (Click to Reset Storage)');
    Object.assign(pill.style, { background: '', color: '', borderColor: '', cursor: '' });
    if (saveMode === 'unavailable') pill.textContent = 'Local Storage Unavailable — Draft Not Saved';
    else if (saveMode === 'saved') pill.textContent = heldKey ? '✓ Draft Saved Locally (Unreadable Earlier Draft Kept Separately)' : '✓ Draft Saved Locally';
    else if (saveMode === 'held') pill.textContent = 'Unreadable Earlier Draft Kept Separately — Readable Answers Shown';
    else if (saveMode === 'restored') pill.textContent = 'Saved Draft Restored';
    else pill.textContent = 'Draft Auto-Save Ready';
  }

  function saveDraft() {
    hasUnsavedChanges = true;
    if (saveMode === 'damaged') { updateSaveStatusUi(); return false; }
    try {
      const payload = JSON.stringify(state);
      window.localStorage.setItem(DRAFT_KEY, payload);
      if (window.localStorage.getItem(DRAFT_KEY) !== payload) throw new Error('ReadbackMismatch');
      hasUnsavedChanges = false; lastErrorName = ''; saveMode = 'saved';
      updateSaveStatusUi();
      return true;
    } catch (err) {
      lastErrorName = err && err.name ? err.name : 'StorageWriteError';
      saveMode = 'write-failed';
      updateSaveStatusUi();
      return false;
    }
  }

  function formatVerifiedFeedback(fbNode, okText) {
    if (saveDraft()) { fbNode.textContent = `✓ ${okText}`; fbNode.style.color = '#15803D'; }
    else {
      fbNode.textContent = `⚠️ Math checks out, BUT SAVE FAILED (${lastErrorName || 'storage error'}) — this answer is NOT saved and will revert on reload! Click Retry Save above.`;
      fbNode.style.color = '#B91C1C';
    }
  }

  function setErrorFeedback(fbNode, msg, isAmber = false) {
    const persisted = saveDraft();
    fbNode.textContent = persisted ? msg : `${msg} (⚠️ Save also failed: ${lastErrorName || 'storage error'})`;
    fbNode.style.color = persisted && isAmber ? '#B45309' : '#B91C1C';
  }

  function evaluateWrittenOrStory(itemId, ctrl, fbNode) {
    const numRaw = (state.inputs[`${itemId}_num`] || '').trim(), numVal = Number(numRaw), txt = (state.inputs[`${itemId}_txt`] || '').trim();
    if (!numRaw || !Number.isFinite(numVal) || txt.length < 18) return setErrorFeedback(fbNode, 'Enter the numeric answer AND write a complete sentence explanation or story!', true);
    if (numVal !== ctrl.ans) return setErrorFeedback(fbNode, `${numVal} is ${numVal < ctrl.ans ? 'too low' : 'too high'} — re-check each step!`);
    if (ctrl.kind === 'story-author') {
      const hasNums = ctrl.requiredNums.every((n) => txt.includes(n));
      const hasWord = !ctrl.requireWord || txt.toLowerCase().includes(ctrl.requireWord);
      const leaks = new RegExp(`\\b${ctrl.ans}\\b`).test(txt);
      if (!hasNums || !hasWord || !txt.includes('?') || leaks) {
        const msg = leaks
          ? 'Keep the final answer out of your story so the reader solves for it, and end with a "?" question!'
          : `Include ${ctrl.requiredNums.join(', ')}${ctrl.requireWord ? ` and "${ctrl.requireWord}"` : ''} and end with a "?" question!`;
        return setErrorFeedback(fbNode, msg, true);
      }
      return formatVerifiedFeedback(fbNode, 'Numeric answer matches and your real-world story is saved locally for parent review!');
    }
    return formatVerifiedFeedback(fbNode, 'Numeric answer verified and explanation saved locally for parent review!');
  }

  function evaluateCompoundTask(itemId, ctrl, fbNode) {
    const numAt = (suffix) => Number((state.inputs[`${itemId}_${suffix}`] || '').trim());
    if (ctrl.kind === 'num-and-eq') {
      const eqNorm = (state.inputs[`${itemId}_eq`] || '').replace(/\s+/g, '');
      if (numAt('num') !== ctrl.ans) return setErrorFeedback(fbNode, 'Re-check part (a): unbundle 1 ten into 10 ones before subtracting!');
      if (!ctrl.validEquations.includes(eqNorm)) return setErrorFeedback(fbNode, 'For part (b), write the addition equation using your difference and the subtracted part (part + part = whole)!', true);
      return formatVerifiedFeedback(fbNode, 'Difference and inverse addition check equation both verified & saved!');
    }
    if (ctrl.kind === 'two-numbers') {
      if (numAt('a') !== ctrl.ansA) return setErrorFeedback(fbNode, 'Re-check Step 1!');
      if (numAt('b') !== ctrl.ansB) return setErrorFeedback(fbNode, 'Step 1 is right! Now complete Step 2 for part (b).');
      return formatVerifiedFeedback(fbNode, 'Both Step 1 and Step 2 answers verified & saved!');
    }
    if (ctrl.kind === 'choice-and-number') {
      if (Number(state.inputs[`${itemId}_choice`]) !== ctrl.ansChoiceIdx) return setErrorFeedback(fbNode, 'Re-read which story/meaning matches the subtraction in the equation!', true);
      if (numAt('num') !== ctrl.ans) return setErrorFeedback(fbNode, 'Story match is right! Re-check the numeric calculation for ?.');
      return formatVerifiedFeedback(fbNode, 'Story match and calculation both verified & saved!');
    }
    if (ctrl.kind === 'partial-sums-3digit') {
      if (numAt('h') !== ctrl.ansH || numAt('t') !== ctrl.ansT || numAt('o') !== ctrl.ansO) return setErrorFeedback(fbNode, 'Re-check part (a): add hundreds + hundreds, tens + tens, and ones + ones separately!');
      if (numAt('total') !== ctrl.ansTotal) return setErrorFeedback(fbNode, 'Partial sums are right! Add them together for part (b).');
      return formatVerifiedFeedback(fbNode, 'Place-value partial sums and final 3-digit sum verified & saved!');
    }
    if (ctrl.kind === 'pair-sum-100') {
      const a = numAt('a'), b = numAt('b');
      const ok = Number.isInteger(a) && Number.isInteger(b) && a >= 11 && b >= 11 && a !== b && a % 10 !== 0 && b % 10 !== 0 && a + b === 100;
      if (!ok) return setErrorFeedback(fbNode, 'Enter two DIFFERENT 2-digit numbers (neither ending in 0) that add up to 100!', true);
      return formatVerifiedFeedback(fbNode, `${a} + ${b} = 100! Challenge pair verified & saved!`);
    }
    return evaluateWrittenOrStory(itemId, ctrl, fbNode);
  }

  function evaluateStructuredTask(itemId, ctrl, fbNode) {
    if (ctrl.kind === 'number') {
      const raw = (state.inputs[itemId] || '').trim(), val = Number(raw);
      if (!raw || !Number.isFinite(val)) return setErrorFeedback(fbNode, 'Enter a whole number first!', true);
      if (val !== ctrl.ans) return setErrorFeedback(fbNode, `${val} is ${val < ctrl.ans ? 'too low' : 'too high'} — check your regrouping!`);
      return formatVerifiedFeedback(fbNode, 'Correct seawall calculation! (Saved to local draft)');
    }
    if (ctrl.kind === 'multi') {
      const picks = (state.multi[itemId] || []).slice().sort((a, b) => a - b);
      if (!picks.length) return setErrorFeedback(fbNode, 'Select at least one matching choice!', true);
      const ok = picks.length === ctrl.ansIndices.length && picks.every((v, i) => v === ctrl.ansIndices[i]);
      if (!ok) return setErrorFeedback(fbNode, 'Not quite all of them yet — solve each option step by step and re-check!');
      return formatVerifiedFeedback(fbNode, 'You found every matching choice! (Saved to local draft)');
    }
    return evaluateCompoundTask(itemId, ctrl, fbNode);
  }

  const makeBoundInput = (key, cls, type, placeholder, ariaLabel) => el('input', {
    className: cls, type, value: state.inputs[key] || '', placeholder, attrs: { 'aria-label': ariaLabel },
    onInput: (e) => { state.inputs[key] = e.target.value; saveDraft(); }
  });
  const labeledInput = (txt, key, cls, type, ph, aria) => el('label', { className: 'field-lbl', text: txt }, [makeBoundInput(key, cls, type, ph, aria)]);
  const actionRow = (kids) => el('div', { className: 'nav-row', style: { marginTop: '8px' } }, kids);
  const checkBtn = (text, onClick) => el('button', { type: 'button', className: 'btn btn-primary', text, onClick });

  function appendCompoundControls(card, itemId, ctrl, runCheck) {
    if (ctrl.kind === 'num-and-eq') {
      card.appendChild(actionRow([labeledInput(ctrl.numLabel, `${itemId}_num`, 'num-input', 'number', '?', `${itemId} difference`), labeledInput(ctrl.eqLabel, `${itemId}_eq`, 'eq-input', 'text', ctrl.eqPlaceholder, `${itemId} check equation`), checkBtn('Check Both Parts', runCheck)]));
      return true;
    }
    if (ctrl.kind === 'two-numbers') {
      card.appendChild(actionRow([labeledInput(ctrl.labelA, `${itemId}_a`, 'num-input', 'number', 'Step 1', `${itemId} step 1`), labeledInput(ctrl.labelB, `${itemId}_b`, 'num-input', 'number', 'Step 2', `${itemId} step 2`), checkBtn('Check Step 1 & 2', runCheck)]));
      return true;
    }
    if (ctrl.kind === 'choice-and-number') {
      const choiceRow = el('div', { style: { marginTop: '8px' } }), choiceBtns = [];
      ctrl.choices.forEach((ch, idx) => {
        const b = el('button', { type: 'button', className: `choice-btn${state.inputs[`${itemId}_choice`] === String(idx) ? ' picked' : ''}`, text: ch, onClick: () => {
          state.inputs[`${itemId}_choice`] = String(idx);
          choiceBtns.forEach((btn, bi) => btn.classList.toggle('picked', bi === idx));
          saveDraft();
        } });
        choiceBtns.push(b); choiceRow.appendChild(b);
      });
      card.appendChild(choiceRow);
      card.appendChild(actionRow([labeledInput(ctrl.numLabel, `${itemId}_num`, 'num-input', 'number', '?', `${itemId} numeric answer`), checkBtn('Check Both Parts', runCheck)]));
      return true;
    }
    if (ctrl.kind === 'partial-sums-3digit') {
      card.appendChild(actionRow([
        labeledInput('(a) Hundreds:', `${itemId}_h`, 'num-input', 'number', '100s', `${itemId} hundreds sum`),
        labeledInput('+ Tens:', `${itemId}_t`, 'num-input', 'number', '10s', `${itemId} tens sum`),
        labeledInput('+ Ones:', `${itemId}_o`, 'num-input', 'number', '1s', `${itemId} ones sum`),
        labeledInput('(b) Final Sum:', `${itemId}_total`, 'num-input', 'number', 'Total', `${itemId} final sum`),
        checkBtn('Check Breakdown & Sum', runCheck)
      ]));
      return true;
    }
    if (ctrl.kind === 'pair-sum-100') {
      card.appendChild(actionRow([makeBoundInput(`${itemId}_a`, 'num-input', 'number', 'Number 1', `${itemId} first 2-digit number`), el('strong', { text: '+' }), makeBoundInput(`${itemId}_b`, 'num-input', 'number', 'Number 2', `${itemId} second 2-digit number`), el('strong', { text: '= 100' }), checkBtn('Check Pair', runCheck)]));
      return true;
    }
    return false;
  }

  function appendTaskControls(card, itemId, promptText, ctrl, fb) {
    const runCheck = () => evaluateStructuredTask(itemId, ctrl, fb);
    if (ctrl.kind === 'number') { card.appendChild(actionRow([makeBoundInput(itemId, 'num-input', 'number', 'Answer', promptText), checkBtn('Check', runCheck)])); return; }
    if (ctrl.kind === 'multi') {
      const row = el('div', { style: { marginTop: '8px' } }), cur = new Set(state.multi[itemId] || []);
      (ctrl.options || []).forEach((opt, idx) => {
        const b = el('button', { type: 'button', className: `choice-btn${cur.has(idx) ? ' picked' : ''}`, text: `${String.fromCharCode(65 + idx)}. ${opt}`, onClick: () => {
          if (cur.has(idx)) cur.delete(idx); else cur.add(idx);
          state.multi[itemId] = [...cur]; b.classList.toggle('picked', cur.has(idx)); saveDraft();
        } });
        row.appendChild(b);
      });
      card.appendChild(row);
      card.appendChild(el('button', { type: 'button', className: 'btn btn-primary', text: 'Check Selected', style: { marginTop: '6px' }, onClick: runCheck }));
      return;
    }
    if (appendCompoundControls(card, itemId, ctrl, runCheck)) return;
    const ph = ctrl.kind === 'story-author'
      ? `Write your complete real-world story using ${ctrl.requiredNums.join(', ')}${ctrl.requireWord ? ` and "${ctrl.requireWord}"` : ''}, ending with a question (?)`
      : 'Write your explanation in complete sentences...';
    const area = el('textarea', { className: 'story-area', placeholder: ph, attrs: { 'aria-label': `Written response for ${itemId}` }, onInput: (e) => { state.inputs[`${itemId}_txt`] = e.target.value; saveDraft(); } });
    area.value = state.inputs[`${itemId}_txt`] || '';
    card.appendChild(area);
    card.appendChild(actionRow([makeBoundInput(`${itemId}_num`, 'num-input', 'number', 'Value of ?', `Numeric value for ${itemId}`), checkBtn('Check & Save for Parent Review', runCheck)]));
  }

  function buildItemCard(prefixLabel, item, cardClass = 'task-card') {
    const ctrl = Object.assign({}, CONTROLS[item.itemId] || { kind: 'number', ans: 0 }, item.options ? { options: item.options } : {});
    const card = el('div', { className: cardClass, attrs: { 'data-item-id': item.itemId } });
    card.appendChild(el('div', { text: `${prefixLabel} ${item.prompt}`, style: { fontWeight: '800' } }));
    if (item.hint) card.appendChild(el('div', { text: `Helper Hint: ${item.hint}`, style: { fontSize: '13px', color: '#0369A1', marginTop: '3px' } }));
    const fb = el('div', { className: 'feedback', attrs: { role: 'status' } });
    appendTaskControls(card, item.itemId, item.prompt, ctrl, fb);
    card.appendChild(fb);
    return card;
  }

  function buildSandbagRegroupPad() {
    const box = el('div', { className: 'pad-box' }), label = el('div', { style: { fontWeight: '900', fontSize: '15px', marginBottom: '8px' } });
    let capHit = false;
    const sync = () => {
      const base = `Interactive Sandbag Work-Mat: ${state.pad.h} 100-Pallets · ${state.pad.t} 10-Bundles · ${state.pad.o} Single Bags  (Total = ${state.pad.h * 100 + state.pad.t * 10 + state.pad.o})`;
      label.textContent = capHit ? `${base} — Mat limit reached (${MAX_H} Pallets / ${MAX_T} Bundles / ${MAX_O} Bags)` : base;
    };
    sync();
    const padBtn = (cls, text, fn) => el('button', { type: 'button', className: `btn ${cls}`, text, onClick: () => { capHit = false; fn(); sync(); saveDraft(); } });
    box.appendChild(label);
    box.appendChild(el('div', { className: 'nav-row', style: { marginBottom: '8px' } }, [
      padBtn('btn-primary', '+100 Pallet', () => { if (state.pad.h < MAX_H) state.pad.h++; else capHit = true; }),
      padBtn('btn-light', '-100', () => { if (state.pad.h > 0) state.pad.h--; }),
      padBtn('btn-primary', '+10 Bundle', () => { if (state.pad.t < MAX_T) state.pad.t++; else capHit = true; }),
      padBtn('btn-light', '-10', () => { if (state.pad.t > 0) state.pad.t--; }),
      padBtn('btn-primary', '+1 Sandbag', () => { if (state.pad.o < MAX_O) state.pad.o++; else capHit = true; }),
      padBtn('btn-light', '-1', () => { if (state.pad.o > 0) state.pad.o--; })
    ]));
    box.appendChild(el('div', { className: 'nav-row' }, [
      padBtn('btn-light', '✂ Unbundle 100 → 10 Bundles', () => { if (state.pad.h >= 1) { if (state.pad.t + 10 <= MAX_T) { state.pad.h--; state.pad.t += 10; } else capHit = true; } }),
      padBtn('btn-light', 'Strap 10 Bundles → 100', () => { if (state.pad.t >= 10) { if (state.pad.h < MAX_H) { state.pad.t -= 10; state.pad.h++; } else capHit = true; } }),
      padBtn('btn-light', '✂ Unbundle 10 → 10 Bags', () => { if (state.pad.t >= 1) { if (state.pad.o + 10 <= MAX_O) { state.pad.t--; state.pad.o += 10; } else capHit = true; } }),
      padBtn('btn-light', 'Strap 10 Bags → 10', () => { if (state.pad.o >= 10) { if (state.pad.t < MAX_T) { state.pad.o -= 10; state.pad.t++; } else capHit = true; } }),
      padBtn('btn-light', 'Clear Mat', () => { state.pad = { h: 0, t: 0, o: 0 }; })
    ]));
    return box;
  }

  function renderInstructionSections(root, ws) {
    const sec = ws.sections;
    root.appendChild(el('section', { className: 'sec-card' }, [
      el('span', { className: 'sec-badge', text: 'Section 1 · Goal & Preparation' }),
      el('p', { text: `Learning Goal: ${sec.goalAndPrep.childGoal}`, style: { margin: '4px 0', fontWeight: '800', color: '#1E3A8A' } }),
      el('ul', { style: { margin: '6px 0 8px 18px', padding: '0' } }, sec.goalAndPrep.prerequisiteReminders.map((r) => el('li', { text: r }))),
      el('div', { text: 'Key Vocabulary:', style: { fontWeight: '800', marginTop: '6px' } }),
      el('ul', { style: { margin: '4px 0 6px 18px', padding: '0' } }, sec.goalAndPrep.vocabulary.map((v) => el('li', { text: `${v.term}: ${v.meaning}` }))),
      el('div', { text: `Materials: ${sec.goalAndPrep.materials.onDevice}`, style: { fontSize: '13px', color: '#334155' } })
    ]));
    root.appendChild(el('section', { className: 'sec-card' }, [
      el('span', { className: 'sec-badge', text: 'Section 2 · Teach the Idea (No Game Needed!)' }),
      el('h2', { text: sec.teachTheIdea.headline, style: { margin: '2px 0 8px', fontSize: '18px' } }),
      ...sec.teachTheIdea.explanations.map((e) => el('div', { style: { marginBottom: '8px' } }, [el('strong', { text: e.subheading }), el('p', { text: e.body, style: { margin: '2px 0 0' } })]))
    ]));
    root.appendChild(el('section', { className: 'sec-card' }, [
      el('span', { className: 'sec-badge', text: 'Section 3 · Worked Examples' }),
      ...sec.workedExamples.map((w) => el('div', { className: 'example-card' }, [
        el('strong', { text: w.title }), el('div', { text: w.scenario, style: { fontStyle: 'italic', margin: '3px 0' } }),
        el('ol', { style: { margin: '4px 0 4px 18px', padding: '0' } }, w.steps.map((st) => el('li', { text: st }))),
        el('div', { text: `Why it works: ${w.whyItWorks}`, style: { fontSize: '13px', color: '#1E3A8A', fontWeight: '700' } })
      ]))
    ]));
  }

  function renderStudio() {
    const tabs = document.getElementById('lessonTabs'), root = document.getElementById('lessonRoot');
    clearNode(tabs); clearNode(root);
    const lesson = LESSONS.find((l) => l.id === state.activeLesson) || LESSONS[0];
    if (!lesson) return;
    const ws = lesson.worksheet, sec = ws.sections;
    for (const l of LESSONS) {
      tabs.appendChild(el('button', { type: 'button', className: `tab-btn${l.id === lesson.id ? ' active' : ''}`, text: l.tabLabel, onClick: () => { state.activeLesson = l.id; saveDraft(); renderStudio(); } }));
    }
    root.appendChild(el('div', { className: 'print-strip' }, [
      el('div', {}, [el('strong', { text: `Print Anytime (No Gameplay Required) — ${lesson.std.replace('math/', '')}` }), el('div', { text: 'Student sheets contain zero answers; the Parent Teaching Guide & Key prints separately.', style: { fontSize: '13px', color: '#334155' } })]),
      el('div', { className: 'nav-row' }, [
        el('a', { className: 'btn btn-accent', text: '🎨 Color Comic Print', attrs: { href: `${lesson.dir}/student-comic-print.html`, target: '_blank' } }),
        el('a', { className: 'btn btn-light', text: '🖨️ Ink-Saver B&W Print', attrs: { href: `${lesson.dir}/student-print.html`, target: '_blank' } }),
        el('a', { className: 'btn btn-primary', text: '🔑 Separate Parent Guide & Key', attrs: { href: `${lesson.dir}/parent-guide-print.html`, target: '_blank' } })
      ])
    ]));
    root.appendChild(el('h1', { text: ws.title, style: { margin: '0 0 6px', fontSize: '23px' } }));
    root.appendChild(el('p', { text: ws.world.settingIntroForNonGamers, style: { margin: '0 0 14px', color: '#334155', fontSize: '14px' } }));
    renderInstructionSections(root, ws);
    root.appendChild(buildSandbagRegroupPad());

    const reqSec = el('section', { className: 'sec-card' });
    const addGroup = (badge, items, prefixFn) => {
      reqSec.appendChild(el('h3', { className: 'sub-badge', text: badge }));
      items.forEach((it, idx) => reqSec.appendChild(buildItemCard(prefixFn(idx), it, 'task-card')));
    };
    addGroup('Section 4 · Guided Practice (Fading Helper Hints)', sec.guidedPractice, (i) => `GP-${i + 1}.`);
    addGroup('Section 5 · Independent Practice', sec.independentPractice, (i) => `${i + 1}.`);
    addGroup('Section 6 · Apply & Explain', sec.applyAndExplain, () => 'Apply & Explain:');
    root.appendChild(reqSec);
    if (sec.optionalExtension) {
      root.appendChild(el('section', { className: 'sec-card' }, [
        el('span', { className: 'sec-badge', text: 'Optional Extension Challenge' }),
        buildItemCard('Optional Extension:', sec.optionalExtension, 'extension-card')
      ]));
    }
    updateSaveStatusUi();
  }

  const bindClick = (id, fn) => { const n = document.getElementById(id); if (n) n.addEventListener('click', fn); };
  bindClick('retrySaveBtn', () => saveDraft());
  bindClick('clearStorageRetryBtn', () => {
    if (saveMode === 'damaged') saveMode = 'ready';
    let removed = true;
    try { window.localStorage.removeItem(DRAFT_KEY); } catch { removed = false; }
    if (!removed) lastErrorName = 'RemoveBlocked';
    saveDraft();
  });
  bindClick('saveStatusPill', () => {
    if (saveMode === 'write-failed' || (saveMode === 'unavailable' && hasUnsavedChanges)) { saveDraft(); return; }
    if (saveMode === 'damaged') { saveMode = 'ready'; saveDraft(); renderStudio(); }
  });
  bindClick('clearLessonDraftBtn', () => {
    const lesson = LESSONS.find((l) => l.id === state.activeLesson) || LESSONS[0];
    if (!lesson) return;
    const sec = lesson.worksheet.sections;
    const allIds = [...sec.guidedPractice, ...sec.independentPractice, ...sec.applyAndExplain, ...(sec.optionalExtension ? [sec.optionalExtension] : [])].map((x) => x.itemId);
    for (const id of allIds) {
      for (const k of Object.keys(state.inputs)) if (k === id || k.startsWith(`${id}_`)) delete state.inputs[k];
      delete state.multi[id];
    }
    state.pad = { h: 0, t: 0, o: 0 }; saveDraft(); renderStudio();
  });

  renderStudio();
})();
