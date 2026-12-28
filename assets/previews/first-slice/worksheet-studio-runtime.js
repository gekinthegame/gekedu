// On-device worksheet runtime. Renders one lesson from window.GEK_WORKSHEET_STUDIO (built from the
// lesson's student-worksheet.json), checks answers locally, and keeps a draft in localStorage.
// A draft that cannot be read is never overwritten: it is copied aside first, and if that copy
// cannot be made, nothing is saved until the child or parent chooses to clear it.
(() => {
  const DATA = window.GEK_WORKSHEET_STUDIO;
  const WS = DATA.worksheet;
  const DRAFT_KEY = `gek_ws_draft_${WS.lessonId}_v${WS.version}`;
  const SVG_NS = 'http://www.w3.org/2000/svg';
  const MAX_TEXT = 4000;
  const sections = WS.sections;
  const ae = sections.applyAndExplain;
  const SAY = {
    correct: 'Correct.',
    fieldsRetry: 'Check your work and try again.',
    chooseManyRetry: 'Not yet. Check each choice on its own.',
    chooseOneRetry: 'Not yet. Check each choice again.',
    numberMissing: 'Write your answer as a whole number first.',
    numberRetry: 'Not yet. Check your number again.',
    explanationMissing: 'The number is right. Now write a sentence that explains how you know.',
    explanationSaved: 'The number is right. Your explanation is saved for a grown-up to read.',
    ...WS.deviceFeedback
  };
  const TASKS = [...sections.guidedPractice, ...sections.independentPractice, ae, ...(ae.optionalExtension ? [ae.optionalExtension] : [])];

  const valueKeys = new Map();
  const choiceSizes = new Map();
  for (const t of TASKS) {
    const c = t.deviceControl;
    if (c.type === 'integer-fields') c.fields.forEach((f) => valueKeys.set(`${t.itemId}.${f.fieldId}`, true));
    if (c.type === 'number-and-explanation') ['number', 'explanation'].forEach((f) => valueKeys.set(`${t.itemId}.${f}`, true));
    if (c.type === 'choice-multi' || c.type === 'choice-single') choiceSizes.set(t.itemId, t.options.length);
  }
  const emptyDraft = () => ({ schema: 1, lessonId: WS.lessonId, version: WS.version, values: {}, choices: {} });
  const isPlainObject = (v) => typeof v === 'object' && v !== null && !Array.isArray(v);

  function validChoice(id, list) {
    const size = choiceSizes.get(id);
    return size !== undefined && Array.isArray(list) && new Set(list).size === list.length && list.every((n) => Number.isInteger(n) && n >= 0 && n < size);
  }

  // Returns the recognised parts of a stored draft and whether anything was not recognised.
  function readDraft(parsed) {
    const draft = emptyDraft();
    if (!isPlainObject(parsed) || parsed.lessonId !== WS.lessonId || parsed.version !== WS.version) return { draft, complete: false };
    let complete = parsed.schema === 1 && isPlainObject(parsed.values) && isPlainObject(parsed.choices);
    for (const [k, v] of Object.entries(isPlainObject(parsed.values) ? parsed.values : {})) {
      if (valueKeys.has(k) && typeof v === 'string' && v.length <= MAX_TEXT) draft.values[k] = v; else complete = false;
    }
    for (const [k, v] of Object.entries(isPlainObject(parsed.choices) ? parsed.choices : {})) {
      if (validChoice(k, v)) draft.choices[k] = v; else complete = false;
    }
    return { draft, complete };
  }

  function writeVerified(key, payload) {
    window.localStorage.setItem(key, payload);
    if (window.localStorage.getItem(key) !== payload) throw new Error('The saved copy did not read back the same');
  }

  const store = { mode: 'ready', locked: false, unsaved: false, error: '', heldKey: '' };

  function holdUnreadable(raw) {
    const heldKey = `${DRAFT_KEY}.held.${Date.now()}`;
    try {
      writeVerified(heldKey, raw);
      store.heldKey = heldKey;
      store.mode = 'held';
    } catch (err) {
      store.locked = true;
      store.mode = 'locked';
      store.error = err && err.message ? err.message : 'storage error';
    }
  }

  function loadDraft() {
    let raw;
    try { raw = window.localStorage.getItem(DRAFT_KEY); } catch { store.mode = 'unavailable'; return emptyDraft(); }
    if (raw === null) return emptyDraft();
    let parsed;
    try { parsed = JSON.parse(raw); } catch { parsed = null; }
    const { draft, complete } = readDraft(parsed);
    if (complete) { store.mode = 'restored'; return draft; }
    holdUnreadable(raw);
    return draft;
  }

  let state = loadDraft();

  function saveDraft() {
    store.unsaved = true;
    if (store.locked) return renderStatus();
    try {
      writeVerified(DRAFT_KEY, JSON.stringify(state));
      store.unsaved = false;
      store.error = '';
      if (store.mode !== 'held') store.mode = 'saved';
    } catch (err) {
      store.error = err && err.message ? err.message : 'storage error';
    }
    return renderStatus();
  }

  function clearAll() {
    state = emptyDraft();
    store.locked = false;
    store.mode = 'ready';
    saveDraft();
    renderLesson();
  }

  const $ = (id) => document.getElementById(id);
  const STATUS_TEXT = {
    ready: 'Ready', saved: 'Answers saved on this device', restored: 'Your saved answers are back',
    held: 'Some earlier answers could not be opened; a copy is kept', unavailable: 'This device cannot save answers', locked: 'Not saving yet'
  };

  function alertText() {
    if (store.locked) return `Your earlier answers could not be opened, and a safe copy could not be made (${store.error}). Nothing will be saved over them. Ask a grown-up, or choose "Clear my answers" to start fresh.`;
    if (store.unsaved && store.mode === 'unavailable') return 'This device is not letting the page save. Your answers will be lost if you reload.';
    if (store.unsaved) return `Saving did not work (${store.error}). Your latest answers are not saved yet.`;
    return '';
  }

  function renderStatus() {
    const pill = $('saveStatus');
    const text = alertText();
    pill.textContent = text ? 'Not saved' : STATUS_TEXT[store.mode];
    pill.classList.toggle('problem', Boolean(text) || store.mode === 'held');
    $('saveAlert').hidden = !text;
    $('saveAlertText').textContent = text;
    $('retrySaveBtn').hidden = store.locked || store.mode === 'unavailable';
    return !store.unsaved;
  }

  function el(tag, props = {}, kids = []) {
    const node = document.createElement(tag);
    for (const [k, v] of Object.entries(props)) {
      if (k === 'text') node.textContent = String(v);
      else if (k === 'className') node.className = v;
      else if (k.startsWith('on')) node.addEventListener(k.slice(2).toLowerCase(), v);
      else node.setAttribute(k, String(v));
    }
    kids.filter(Boolean).forEach((c) => node.appendChild(c));
    return node;
  }
  const list = (tag, items, make) => el(tag, {}, items.map((x) => el('li', {}, make(x))));
  const strongLead = (lead, rest) => [el('strong', { text: lead }), document.createTextNode(` ${rest}`)];

  function svg(tag, attrs, text) {
    const node = document.createElementNS(SVG_NS, tag);
    for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, String(v));
    if (text !== undefined) node.textContent = String(text);
    return node;
  }

  function numberLine(line) {
    const W = 560, PAD = 28;
    const x = (v) => (PAD + ((v - line.min) / (line.max - line.min)) * (W - 2 * PAD)).toFixed(1);
    const points = (line.marked || []).map((m) => (line.hideMarkedValue ? `Point ${m.label} is on the tick ${(m.value - line.min) / line.step} jumps to the right of ${line.min}` : `${m.label} is marked`));
    const root = svg('svg', { viewBox: `0 0 ${W} 96`, class: 'number-line', role: 'img', 'aria-label': `Number line from ${line.min} to ${line.max} with jumps of ${line.step}. ${points.join('. ')}.` });
    root.appendChild(svg('line', { x1: PAD, y1: 52, x2: W - PAD, y2: 52, stroke: 'currentColor', 'stroke-width': 2.4 }));
    for (let v = line.min; v <= line.max; v += line.step) {
      const ten = v % 10 === 0;
      root.appendChild(svg('line', { x1: x(v), x2: x(v), y1: ten ? 38 : 44, y2: ten ? 66 : 60, stroke: 'currentColor', 'stroke-width': ten ? 2.4 : 1.6 }));
      if (ten || !line.hideMarkedValue) root.appendChild(svg('text', { x: x(v), y: 84, 'text-anchor': 'middle', 'font-size': ten ? 15 : 13, 'font-weight': ten ? 800 : 500, fill: 'currentColor' }, v));
    }
    for (const m of line.marked || []) {
      root.appendChild(svg('circle', { cx: x(m.value), cy: 52, r: 7, fill: 'currentColor' }));
      root.appendChild(svg('text', { x: x(m.value), y: 24, 'text-anchor': 'middle', 'font-size': 15, 'font-weight': 800, fill: 'currentColor' }, m.label));
    }
    return root;
  }

  function tenFrames(figure) {
    const box = 30, gap = 26, frameW = 5 * box;
    const width = figure.frames.length * frameW + (figure.frames.length - 1) * gap + 8;
    const root = svg('svg', { viewBox: `0 0 ${width} ${2 * box + 32}`, class: 'number-line', style: 'max-width: 420px', role: 'img', 'aria-label': figure.description });
    figure.frames.forEach((frame, f) => {
      const left = 4 + f * (frameW + gap);
      for (let i = 0; i < 10; i += 1) {
        const x = left + (i % 5) * box, y = 4 + Math.floor(i / 5) * box;
        root.appendChild(svg('rect', { x, y, width: box, height: box, fill: 'none', stroke: 'currentColor', 'stroke-width': 2 }));
        if (i < frame.filled) root.appendChild(svg('circle', { cx: x + box / 2, cy: y + box / 2, r: 10, fill: 'currentColor' }));
        else if (i < frame.filled + (frame.ringed || 0)) root.appendChild(svg('circle', { cx: x + box / 2, cy: y + box / 2, r: 9, fill: 'none', stroke: 'currentColor', 'stroke-width': 3 }));
      }
      if (frame.caption) root.appendChild(svg('text', { x: left + frameW / 2, y: 2 * box + 24, 'text-anchor': 'middle', 'font-size': 14, 'font-weight': 700, fill: 'currentColor' }, frame.caption));
    });
    return root;
  }

  function pairs(fig) {
    const step = 34, cols = Math.ceil(fig.count / 2);
    const root = svg('svg', { viewBox: `0 0 ${cols * step + 8} 74`, class: 'number-line', style: `max-width: ${Math.max(cols * step + 8, 120)}px`, role: 'img', 'aria-label': fig.description });
    for (let i = 0; i < fig.count; i += 1) {
      const cx = 20 + Math.floor(i / 2) * step, cy = i % 2 === 0 ? 20 : 54;
      const leftOver = fig.count % 2 === 1 && i === fig.count - 1;
      root.appendChild(svg('circle', leftOver ? { cx, cy, r: 11, fill: 'none', stroke: 'currentColor', 'stroke-width': 3 } : { cx, cy, r: 12, fill: 'currentColor' }));
    }
    return root;
  }

  function figure(fig) {
    if (fig.kind === 'beacon-towers') return numberLine({ min: 0, max: 100, step: 10 });
    if (fig.kind === 'ten-frames') return tenFrames(fig);
    if (fig.kind === 'pairs') return pairs(fig);
    return numberLine(fig);
  }

  // Answers are checked here for local feedback only. Written work is kept for a grown-up to review.
  const CHECKS = DATA.checks;
  const valueOf = (task, field) => (state.values[`${task.itemId}.${field}`] || '').trim();
  const asWhole = (raw) => (/^\d{1,3}$/.test(raw) ? Number(raw) : null);

  function checkFields(task) {
    const check = CHECKS[task.itemId];
    const fields = task.deviceControl.fields;
    if (fields.some((f) => valueOf(task, f.fieldId) === '')) return { tone: 'retry', text: 'Fill in every box first.' };
    if (fields.some((f) => asWhole(valueOf(task, f.fieldId)) === null)) return { tone: 'retry', text: 'Use whole numbers only, like 40.' };
    const wrong = fields.filter((f) => {
      const n = asWhole(valueOf(task, f.fieldId));
      if (check.acceptedRanges) return n < check.acceptedRanges[f.fieldId][0] || n > check.acceptedRanges[f.fieldId][1];
      return n !== check.fields[f.fieldId];
    });
    if (wrong.length === 0) return { tone: 'ok', text: SAY.correct };
    return { tone: 'problem', text: `Not yet. Look again at: ${wrong.map((f) => f.label).join('; ')}. ${SAY.fieldsRetry}` };
  }

  function checkChoices(task) {
    const picked = state.choices[task.itemId] || [];
    if (picked.length === 0) return { tone: 'retry', text: 'Choose an answer first.' };
    const check = CHECKS[task.itemId];
    const want = check.correctIndices || [check.correctIndex];
    const same = picked.length === want.length && want.every((i) => picked.includes(i));
    if (same) return { tone: 'ok', text: SAY.correct };
    return { tone: 'problem', text: task.deviceControl.type === 'choice-multi' ? SAY.chooseManyRetry : SAY.chooseOneRetry };
  }

  function checkExplanation(task) {
    const n = asWhole(valueOf(task, 'number'));
    if (n === null) return { tone: 'retry', text: SAY.numberMissing };
    if (n !== CHECKS[task.itemId].number) return { tone: 'problem', text: SAY.numberRetry };
    if (valueOf(task, 'explanation').length < 15) return { tone: 'retry', text: SAY.explanationMissing };
    return { tone: 'ok', text: SAY.explanationSaved };
  }

  function runCheck(task) {
    const type = task.deviceControl.type;
    if (type === 'integer-fields') return checkFields(task);
    if (type === 'number-and-explanation') return checkExplanation(task);
    return checkChoices(task);
  }

  function numberField(task, fieldId, label) {
    const id = `${task.itemId}-${fieldId}`;
    const input = el('input', { id, className: 'num-input', type: 'text', inputmode: 'numeric', autocomplete: 'off', maxlength: 3 });
    input.value = state.values[`${task.itemId}.${fieldId}`] || '';
    input.addEventListener('input', () => { state.values[`${task.itemId}.${fieldId}`] = input.value; saveDraft(); });
    return el('div', { className: 'field-row' }, [el('label', { for: id, text: label }), input]);
  }

  function choiceGroup(task) {
    const multi = task.deviceControl.type === 'choice-multi';
    const group = el('div', { className: 'choice-group', role: 'group', 'aria-label': multi ? 'Choose every correct answer' : 'Choose one answer' });
    task.options.forEach((label, i) => {
      const picked = () => (state.choices[task.itemId] || []).includes(i);
      const btn = el('button', { type: 'button', className: 'choice-btn', 'aria-pressed': picked(), text: label });
      btn.addEventListener('click', () => {
        const now = state.choices[task.itemId] || [];
        state.choices[task.itemId] = multi ? (picked() ? now.filter((n) => n !== i) : [...now, i].sort()) : [i];
        group.querySelectorAll('.choice-btn').forEach((b, j) => b.setAttribute('aria-pressed', String((state.choices[task.itemId] || []).includes(j))));
        saveDraft();
      });
      group.appendChild(btn);
    });
    return el('div', {}, [el('p', { text: multi ? 'Choose every correct answer.' : 'Choose one answer.' }), group]);
  }

  function explanationArea(task) {
    const id = `${task.itemId}-explanation`;
    const area = el('textarea', { id, className: 'text-area', maxlength: MAX_TEXT });
    area.value = state.values[`${task.itemId}.explanation`] || '';
    area.addEventListener('input', () => { state.values[`${task.itemId}.explanation`] = area.value; saveDraft(); });
    return el('div', {}, [el('label', { for: id, text: task.deviceControl.explanationLabel }), area]);
  }

  function controlsFor(task) {
    const c = task.deviceControl;
    if (c.type === 'integer-fields') return c.fields.map((f) => numberField(task, f.fieldId, f.label));
    if (c.type === 'number-and-explanation') return [numberField(task, 'number', c.numberLabel), explanationArea(task)];
    return [choiceGroup(task)];
  }

  function taskCard(task, label) {
    const feedback = el('div', { className: 'feedback', role: 'status' });
    const check = el('button', { type: 'button', className: 'btn btn-check', text: 'Check my answer' });
    check.addEventListener('click', () => {
      const result = runCheck(task);
      const saved = saveDraft();
      feedback.className = `feedback ${saved ? result.tone : 'problem'}`;
      feedback.textContent = saved ? result.text : `${result.text} Your answer is not saved yet; see the message at the top.`;
    });
    return el('section', { className: 'task', id: task.itemId, 'aria-label': label }, [
      task.label ? el('div', { className: 'tag', text: task.label }) : null,
      el('p', {}, strongLead(`${label}.`, task.prompt)),
      task.hint ? el('p', { className: 'hint' }, strongLead('Hint:', task.hint)) : null,
      task.numberLine ? numberLine(task.numberLine) : null,
      task.figure ? figure(task.figure) : null,
      ...controlsFor(task),
      el('div', { className: 'actions' }, [check]),
      feedback
    ]);
  }

  const label = (task) => task.itemId.split('-').pop().toUpperCase();
  const section = (tag, kids) => el('section', { className: 'section' }, [el('div', { className: 'tag', text: tag }), ...kids]);
  const art = (picture) => (picture ? el('img', { className: 'art', src: picture.src, alt: picture.alt }) : null);

  function workedExample(w) {
    return el('div', { className: 'task' }, [
      el('h3', { text: w.title }), el('p', {}, [el('em', { text: w.scenario })]),
      el('ol', {}, w.steps.map((s) => el('li', { text: s }))),
      w.numberLineDemo ? numberLine(w.numberLineDemo) : null,
      w.figure ? figure(w.figure) : null,
      el('p', {}, strongLead('Why it works:', w.whyItWorks))
    ]);
  }

  function renderLesson() {
    const g = sections.goalAndPrep;
    const t = sections.teachTheIdea;
    const root = $('lessonRoot');
    while (root.firstChild) root.removeChild(root.firstChild);
    root.append(
      el('header', {}, [art(DATA.art.guideIdle), el('h1', { text: WS.title }), el('p', { text: WS.world.settingIntroForNonGamers })]),
      section('Section 1 · Goal and preparation', [
        el('p', {}, strongLead('Goal:', g.childGoal)), el('h3', { text: 'Remember' }), list('ul', g.prerequisiteReminders, (x) => [document.createTextNode(x)]),
        el('h3', { text: 'Words to know' }), list('ul', g.vocabulary, (v) => strongLead(`${v.term}:`, v.meaning)), el('p', {}, strongLead('You need:', g.materials.onDevice))
      ]),
      section('Section 2 · Learn the idea', [el('h2', { text: t.headline }), t.figure ? figure(t.figure) : null, ...t.explanations.map((e) => el('div', {}, [el('h3', { text: e.subheading }), el('p', { text: e.body })])), t.readAloud ? el('div', {}, [el('h3', { text: t.readAloud.title }), ...t.readAloud.paragraphs.map((x) => el('p', { text: x }))]) : null]),
      section('Section 3 · Worked examples', sections.workedExamples.map(workedExample)),
      section('Section 4 · Guided practice (the hints get smaller)', sections.guidedPractice.map((x) => taskCard(x, label(x)))),
      section('Section 5 · Practice on your own', sections.independentPractice.map((x) => taskCard(x, label(x)))),
      section('Section 6 · Apply and explain', [art(DATA.art.challenger), taskCard(ae, label(ae)), ae.optionalExtension ? taskCard(ae.optionalExtension, label(ae.optionalExtension)) : null])
    );
  }

  let confirmClear = false;
  $('printLink').setAttribute('href', `${DATA.packagePath}/student-print.html`);
  $('retrySaveBtn').addEventListener('click', saveDraft);
  $('resetLessonBtn').addEventListener('click', (ev) => {
    if (!confirmClear) { confirmClear = true; ev.currentTarget.textContent = 'Press again to clear every answer'; return; }
    confirmClear = false;
    ev.currentTarget.textContent = 'Clear my answers';
    clearAll();
  });
  renderLesson();
  renderStatus();
})();
