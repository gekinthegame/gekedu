// The card that makes a packet to print (docs/LEARNING_RECORD.md sections 3.4 and 5): the parent's
// choice, the preview, and Print. What is printed is what is shown, and what is shown is what the
// record holds at that moment: every change of the choice clears the preview, an answer asked for
// before that is not used, and Print asks the server once more.
import { api } from './api.js';
import { h, act } from './ui.js';
import { countUseIn } from './idle.js';
import { emptyFrame } from './print-view.js';
import { putPacket } from './record-print.js';
import { dayWords, subjectName, SAMPLE_READING } from './record-words.js';

const keyOf = (line) => `${line.lessonId} ${line.version}`;
const tick = (attrs, text, checked, change) => {
  const box = h('input', { type: 'checkbox', ...attrs, onchange: () => change(box.checked) });
  box.checked = checked;
  return h('label', { class: 'record-tick' }, box, ' ', text);
};

/** The worksheets on these lines, each version once, with the days it was worked on. */
function worksheetsOf(lines) {
  const sheets = new Map();
  for (const line of lines.filter((l) => l.kind === 'worksheet')) {
    if (!sheets.has(keyOf(line))) sheets.set(keyOf(line), { lessonId: line.lessonId, version: line.version, title: line.title, days: [] });
    sheets.get(keyOf(line)).days.push(line.day);
  }
  return sheets;
}

/**
 * The preview and the two buttons. `choice()` says what to ask the server for, and `nameOf()` what
 * was typed for the cover. `clear` is called whenever either of them changes.
 */
function previewer({ path, choice, nameOf }) {
  const error = h('p', { class: 'error', id: 'packet-error', role: 'alert' });
  const said = h('p', { id: 'packet-said', role: 'status' });
  const holder = h('div', { class: 'print-holder', id: 'packet-holder' });
  const print = h('button', { id: 'packet-print', disabled: true, onclick: pressPrint }, 'Print');
  let turn = 0;       // counts every change of the choice
  let shown = null;   // the packet in the preview

  function clear() {
    turn += 1;
    shown = null;
    holder.replaceChildren();
    print.disabled = true;
    said.textContent = '';
    error.textContent = '';
  }
  function put(packet) {
    const frame = emptyFrame();
    frame.id = 'packet-frame';
    frame.title = 'The learning record to print';
    const mine = turn;
    frame.addEventListener('load', () => {
      if (mine !== turn || !frame.isConnected) return;
      const doc = frame.contentDocument;
      putPacket(doc, packet, nameOf());
      countUseIn(doc);   // what happens inside a frame is not seen outside it
      const fit = () => { frame.style.height = `${doc.documentElement.scrollHeight}px`; };
      new ResizeObserver(fit).observe(doc.body);
      fit();
      frame.dataset.shown = packet.mark;
      shown = packet;
      print.disabled = false;
    }, { once: true });
    holder.replaceChildren(frame);
  }
  /** The packet as chosen now; null if the choice moved on, or the page was left, meanwhile. */
  async function ask() {
    const mine = turn;
    const wanted = () => mine === turn && holder.isConnected;
    try {
      const packet = await api('POST', `${path}/packet`, choice());
      return wanted() ? packet : null;
    } catch (err) {
      if (!wanted()) return null;
      throw err;
    }
  }
  async function preview() {
    clear();
    const packet = await ask();
    if (packet) put(packet);
  }
  /** A finished button comes back on; Print only if there is something to print. */
  async function pressPrint() {
    await act(print, error, printNow);
    print.disabled = shown === null;
  }
  /** Print what is shown, if it is still what the record holds. */
  async function printNow() {
    const before = shown;
    if (!before) return;
    said.textContent = '';   // what was said about an earlier press is over, and the same words may come again
    let packet;
    try { packet = await ask(); } catch (err) { clear(); throw err; }
    if (!packet || shown !== before) return;
    if (packet.mark === before.mark) { holder.querySelector('iframe').contentWindow.print(); return; }
    clear();
    put(packet);
    said.textContent = 'The record has changed since you looked at it, so nothing was printed. This is how it is now. Look at it, then press Print again.';
  }
  return {
    clear,
    nodes: [h('p', { class: 'row' }, h('button', { id: 'packet-preview', onclick: (e) => act(e.currentTarget, error, preview) }, 'Show the packet'), print), error, said, holder],
  };
}

/** The choice of subjects and, within them, of samples. `moved` is told of every change. */
function contentChoice(lines, moved) {
  const subjects = new Set(lines.map((l) => l.subject));
  const samples = new Map();
  const host = h('div', { id: 'sample-list' });
  const drawSamples = () => {
    const fitting = worksheetsOf(lines.filter((l) => subjects.has(l.subject)));
    for (const key of samples.keys()) if (!fitting.has(key)) samples.delete(key);
    const sampleTick = ([key, sheet]) => h('p', {}, tick({ class: 'pick-sample', 'data-sample': key }, `${sheet.title} (version ${sheet.version}; ${sheet.days.map(dayWords).join(', ')})`, samples.has(key),
      (on) => { moved(); if (on) samples.set(key, sheet); else samples.delete(key); }));
    host.replaceChildren(...(fitting.size ? [...fitting].map(sampleTick) : [h('p', { class: 'muted' }, 'There is no worksheet in these days and subjects.')]));
  };
  drawSamples();
  const subjectTick = (id) => h('p', {}, tick({ class: 'pick-subject', 'data-subject': id }, subjectName(id), true, (on) => { moved(); if (on) subjects.add(id); else subjects.delete(id); drawSamples(); }));
  return {
    says: () => ({ subjects: [...subjects], samples: [...samples.values()].map(({ lessonId, version }) => ({ lessonId, version })) }),
    nodes: [
      h('fieldset', {}, h('legend', {}, 'Subjects'), subjects.size ? [...subjects].sort().map(subjectTick) : h('p', { class: 'muted' }, 'Nothing is recorded for these days.')),
      h('fieldset', {}, h('legend', {}, 'Samples of work'), h('p', { class: 'muted', id: 'sample-warning' }, `${SAMPLE_READING} If a sample needs it, choose another one, or print the log alone.`), host),
    ],
  };
}

/** The card for the days in `data`, the record as the page shows it. */
export function printCard({ path, data }) {
  const also = { results: true, notes: false };   // the parent's choice (docs/LEARNING_RECORD.md section 8)
  const name = h('input', { type: 'text', id: 'packet-name-typed', maxlength: '100', autocomplete: 'off' });
  const content = contentChoice(data.lines, () => view.clear());
  const view = previewer({ path, choice: () => ({ from: data.from, to: data.to, ...content.says(), ...also }), nameOf: () => name.value.trim() });
  name.addEventListener('input', view.clear);
  return h('section', { class: 'card', id: 'packet-card' },
    h('h2', {}, 'Print a packet'),
    h('p', {}, 'A cover, the log of the days shown above, and the samples of work you choose. The answer key is never in it.'),
    content.nodes,
    h('fieldset', {}, h('legend', {}, 'Also show'),
      h('p', {}, tick({ id: 'packet-results' }, 'What was right and what was not', also.results, (on) => { view.clear(); also.results = on; })),
      h('p', {}, tick({ id: 'packet-notes' }, 'My notes', also.notes, (on) => { view.clear(); also.notes = on; }))),
    h('p', {}, h('label', { for: 'packet-name-typed' }, 'Name on the cover, if it should be another than the one used here. It stays on this page: it is not sent and not kept.'), name),
    view.nodes);
}
