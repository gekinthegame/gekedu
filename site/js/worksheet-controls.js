// The controls a child answers a worksheet question with (docs/LESSON_FORMAT_L3.md section 4),
// following the author's on-device preview: labelled boxes, buttons that stay pressed for choices,
// a larger box for words. Each control writes straight into the question's draft and says so.
import { h } from './ui.js';
import { PIECES } from './worksheet-answers.js';

const PIECE_NAME = { hundreds: 'Hundreds', tens: 'Tens', ones: 'Ones' };
const FIELD_HELP = { equation: 'Write a number sentence, like 8 + 7 = 15.', 'number-words': 'Write the number in words.' };
let made = 0;
const nextId = () => { made += 1; return `ws-box-${made}`; };

/** A labelled box. `numeric` boxes take digits only, at most `max` of them. */
function box(label, value, onInput, { numeric = false, max = 200, unit = null, help = null } = {}) {
  const id = nextId();
  const input = h('input', { type: 'text', id, class: numeric ? 'ws-box ws-number' : 'ws-box ws-text', inputmode: numeric ? 'numeric' : null, maxlength: String(max), autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false' });
  input.value = value;
  input.addEventListener('input', () => onInput(input.value));
  return h('div', { class: 'ws-field' }, h('label', { for: id }, label), h('span', { class: 'ws-entry' }, input, unit ? h('span', { class: 'ws-unit' }, unit) : null), help ? h('span', { class: 'muted ws-help' }, help) : null);
}

function wordsBox(label, value, onInput) {
  const id = nextId();
  const area = h('textarea', { id, class: 'ws-words', rows: '4', maxlength: '2000' });
  area.value = value;
  area.addEventListener('input', () => onInput(area.value));
  return h('div', { class: 'ws-field' }, h('label', { for: id }, label), area);
}

/** Buttons that stay pressed. One may be pressed, or several when `many`. */
function choices(q, draft, changed) {
  const many = q.type === 'choose-many';
  const buttons = q.data.options.map((o) => h('button', { type: 'button', class: 'plain ws-choice', 'data-option': o.id, 'aria-pressed': 'false' }, o.label));
  const pressed = (id) => (many ? draft.options.includes(id) : draft.option === id);
  const paint = () => buttons.forEach((b) => b.setAttribute('aria-pressed', String(pressed(b.dataset.option))));
  buttons.forEach((b) => b.addEventListener('click', () => {
    const id = b.dataset.option;
    // The chosen ids are kept in the order the lesson lists them, whatever order they were pressed in.
    if (many) draft.options = q.data.options.map((o) => o.id).filter((x) => (x === id ? !pressed(id) : pressed(x)));
    else draft.option = pressed(id) ? null : id;
    paint();
    changed();
  }));
  paint();
  return [h('p', { class: 'muted ws-how' }, many ? 'Choose every correct answer.' : 'Choose one answer.'), h('div', { class: 'ws-choices', role: 'group', 'aria-label': many ? 'Choose every correct answer' : 'Choose one answer' }, buttons)];
}

const BUILDERS = {
  'choose-one': choices,
  'choose-many': choices,
  'multi-field': (q, d, changed) => q.data.fields.map((f) => box(f.label, d.fields[f.id], (v) => { d.fields[f.id] = v; changed(); },
    f.kind === 'number' ? { numeric: true, max: f.maxDigits, unit: f.unit } : { max: f.kind === 'equation' ? 40 : 200, unit: f.unit, help: FIELD_HELP[f.kind] })),
  'build-number': (q, d, changed) => PIECES.filter((piece) => q.data.pieces.includes(piece)).map((piece) => box(PIECE_NAME[piece], d[piece], (v) => { d[piece] = v; changed(); }, { numeric: true, max: 2 })),
  'number-words': (q, d, changed) => [box('Your answer, in words', d.words, (v) => { d.words = v; changed(); })],
  written: (q, d, changed) => [wordsBox('Your answer, in your own words', d.text, (v) => { d.text = v; changed(); })],
  'value-and-written': (q, d, changed) => [
    box(q.data.valueLabel, d.number, (v) => { d.number = v; changed(); }, { numeric: true, max: q.data.maxDigits, unit: q.data.unit }),
    wordsBox(q.data.writtenLabel, d.text, (v) => { d.text = v; changed(); }),
  ],
  'number-entry': (q, d, changed) => [box('Your answer', d.number, (v) => { d.number = v; changed(); }, { numeric: true, max: q.data.maxDigits, unit: q.data.unit })],
};

/**
 * @param {object} q a worksheet question
 * @param {object} draft its draft; the controls change it in place
 * @param {() => void} changed called after each change
 * @returns {HTMLElement} the controls, showing what the draft holds
 */
export function controlsFor(q, draft, changed) {
  const build = Object.hasOwn(BUILDERS, q.type) ? BUILDERS[q.type] : null;
  return h('div', { class: 'ws-controls' }, build ? build(q, draft, changed) : h('p', { class: 'muted' }, 'This question cannot be answered on the screen.'));
}
