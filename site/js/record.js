// The parent's page "Learning record" for one child (docs/LEARNING_RECORD.md section 3): the log of
// the days chosen, the parent's own entries, and the packet to print.
//
// Everything chosen here lives in this one showing of the page. Leaving it, another child and the
// end of the sign-in replace the page, and with it the choice, the preview and the typed name.
import { api } from './api.js';
import { h, show, act } from './ui.js';
import { entryForm, removeButton } from './record-entry.js';
import { printCard } from './record-packet.js';
import { dayWords, subjectName, lineWords, sourceWords, WORKSHEET_DAY } from './record-words.js';

/** One line of the log, with what the parent may do with it. */
function lineItem(line, { path, zone, error, edit, reload }) {
  const buttons = [];
  if (line.source === 'parent') buttons.push(h('button', { class: 'plain small entry-change', onclick: () => edit({ entry: line }) }, 'Change'), removeButton({ path, entry: line, error, done: reload }));
  if (line.kind === 'worksheet') {
    buttons.push(h('button', { class: 'plain small add-readings', onclick: () => edit({ line }) }, line.readings ? 'Change the readings' : 'Add readings'));
    if (line.readings) buttons.push(removeButton({ path, entry: line.readings, error, done: reload }));
  }
  return h('li', { class: 'record-line', 'data-kind': line.kind, 'data-day': line.day, 'data-line': line.id },
    h('div', {},
      h('div', {}, h('strong', {}, `${dayWords(line.day)}: ${line.title}`), h('span', { class: 'muted' }, ` — ${subjectName(line.subject)}`)),
      lineWords(line, zone).map((text) => h('div', { class: text.startsWith('Note: ') ? 'record-note' : '' }, text)),
      line.kind === 'worksheet' && !line.readings ? h('div', { class: 'muted' }, 'Titles of the readings inside this lesson are not recorded by the application. Add the ones you used.') : null,
      h('div', { class: 'muted' }, sourceWords(line))),
    buttons.length ? h('div', { class: 'row' }, buttons) : null);
}

/** Show one child's learning record. `back` returns to the parent's page. */
export async function recordScreen(child, back) {
  const path = `/api/parent/children/${encodeURIComponent(child.id)}/record`;
  const error = h('p', { class: 'error', id: 'record-error', role: 'alert' });
  const said = h('p', { id: 'record-said', role: 'status' });
  const body = h('div', { id: 'record-body' });
  const formHost = h('div', {});
  const from = h('input', { type: 'date', id: 'record-from', required: true });
  const to = h('input', { type: 'date', id: 'record-to', required: true });
  let turn = 0;

  async function load(span) {
    turn += 1;
    const mine = turn;
    body.replaceChildren();   // the old days, with their preview, go at once
    const data = await api('GET', span ? `${path}?from=${encodeURIComponent(span.from)}&to=${encodeURIComponent(span.to)}` : path);
    if (mine === turn) draw(data);
  }
  function draw(data) {
    [from.value, to.value] = [data.from, data.to];
    for (const field of [from, to]) field.max = data.today;
    const span = { from: data.from, to: data.to };
    // Told on the page itself: the form is gone by then.
    const reload = (text = '') => { formHost.replaceChildren(); said.textContent = text; return act(null, error, () => load(span)); };
    const edit = (what) => {
      said.textContent = '';
      formHost.replaceChildren(entryForm({ path, today: data.today, ...what, done: reload, close: () => formHost.replaceChildren() }));
      formHost.scrollIntoView({ block: 'nearest' });
      formHost.querySelector('input, textarea')?.focus();
    };
    body.replaceChildren(
      h('p', {}, h('button', { id: 'add-entry', onclick: () => edit({}) }, 'Add an entry')),
      h('section', { class: 'card', id: 'record-log' },
        h('h2', {}, `${data.lines.length} ${data.lines.length === 1 ? 'line' : 'lines'}, the oldest day first`),
        data.lines.length === 0 ? h('p', { class: 'muted', id: 'record-empty' }, 'Nothing is recorded for these days.') : h('ul', { class: 'list' }, data.lines.map((line) => lineItem(line, { path, zone: data.zone, error, edit, reload }))),
        h('p', { class: 'muted' }, `Days are in the time zone ${data.zone}. ${WORKSHEET_DAY}`)),
      printCard({ path, data }));
  }

  const choose = h('button', { type: 'submit', id: 'record-show' }, 'Show these days');
  const screen = [
    h('div', { class: 'row spread' }, h('h1', { id: 'record-title' }, `Learning record: ${child.displayName}`), h('button', { class: 'plain', id: 'record-back', onclick: (e) => act(e.currentTarget, error, back) }, 'Back')),
    h('p', {}, 'What the application recorded, and what you write yourself: books, PE, outings, work on paper. You decide what goes into a print.'),
    h('form', { class: 'row', id: 'record-days', onsubmit: (e) => { e.preventDefault(); said.textContent = ''; act(choose, error, () => load({ from: from.value, to: to.value })); } },
      h('label', { for: 'record-from' }, 'From'), from, h('label', { for: 'record-to' }, 'to'), to, choose),
    error, said, formHost, body,
  ];
  // The first answer is waited for before the page is replaced, so a failure is told where the parent is.
  await load();
  show(screen);
  window.scrollTo(0, 0);
}

/** The card on the parent's page that opens it. */
export const recordCard = (children, back, error) => (children.length === 0 ? null : h('section', { class: 'card', id: 'record-card' },
  h('h2', {}, 'Learning record and packet to print'),
  h('p', {}, 'The log of each day, your own entries, and samples of work for your portfolio.'),
  h('p', { class: 'row' }, children.map((k) => h('button', { class: 'plain open-record', 'data-child': k.id, onclick: (e) => act(e.currentTarget, error, () => recordScreen(k, back)) }, children.length === 1 ? 'Open the learning record' : `Open ${k.displayName}'s record`)))));
