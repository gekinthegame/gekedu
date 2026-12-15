// The print pages held to the lesson (docs/LESSON_FORMAT.md section 4). The pages are the author's
// own layout; the checker treats them as a second copy and compares what they say, part by part,
// with lesson.json and key.json. Each rule is one entry of PRINT_RULES.
import { TYPES, printParts, answerSpaces } from './marking.mjs';
import { verifyDrawing } from './figures.mjs';
import { elementsIn, textOf, closest, isElement } from './html.mjs';
import { norm } from './shapes.mjs';
import { TEACHING_SECTIONS, QUESTION_SECTIONS } from './rules-shape.mjs';
// What the print screen will show (docs/LESSON_FORMAT_L4.md). The checker holds a page to the same list, so an accepted lesson can be printed.
import { cssProblem, elementProblem, attrProblem, headProblem } from '../../site/js/print-rules.js';

const GUIDE_PARTS = ['answer', 'explanation', 'guide', 'sample'];
const BLOCK_ATTRS = ['data-block', 'data-question', 'data-answer'];
const REFUSED_TAGS = new Set(['script', 'iframe', 'frame', 'frameset', 'object', 'embed', 'applet', 'form', 'base', 'audio', 'video', 'source', 'portal']);
const ADDRESS_ATTRS = new Set(['href', 'src', 'srcset', 'action', 'formaction', 'poster', 'data', 'xlink:href', 'background', 'ping', 'manifest']);
const PICTURE_DATA = /^data:image\/(png|webp|jpeg|gif);base64,[A-Za-z0-9+/=]+$/;
const FIELDS = new Set(['input', 'textarea', 'select']);
/** Attributes whose words a reader may see or hear, though they are not text on the page. */
const SPOKEN_ATTRS = ['alt', 'title', 'placeholder', 'aria-label'];

const students = (ctx) => ctx.pages.filter((p) => p.kind === 'student');
const guides = (ctx) => ctx.pages.filter((p) => p.kind === 'guide');
const blockOf = (el) => BLOCK_ATTRS.map((attr) => closest(el.parent ?? el, attr)).filter(Boolean).sort((a, b) => depth(b) - depth(a))[0] ?? null;
const depth = (el) => { let n = 0; for (let at = el; at; at = at.parent) n += 1; return n; };
const within = (blockEl, attr) => elementsIn(blockEl).filter((el) => attr in el.attrs && blockOf(el) === blockEl);
const partsOf = (blockEl) => within(blockEl, 'data-part').map((el) => ({ role: el.attrs['data-part'], text: norm(textOf(el)), el }));

/** What a student page must hold, in order: every teaching block, then every worksheet question. */
export function expectedBlocks({ lesson, items }) {
  const teaching = TEACHING_SECTIONS.flatMap((section) => lesson.teaching[section].map((block) => ({ attr: 'data-block', id: block.id, section, block })));
  const questions = QUESTION_SECTIONS.flatMap((section) => (lesson.worksheet[section] ?? []).map((id, i) => ({ attr: 'data-question', id, section, number: i + 1, item: items.get(id) })));
  return [...teaching, ...questions];
}
const nameOf = (want) => (want.attr === 'data-block' ? `teaching block ${want.id}` : `question ${want.id}`);

/** The marked blocks of a page that the lesson knows, each with what the lesson expects of it. */
function knownBlocks(ctx, page, attrs) {
  const expected = new Map(expectedBlocks(ctx).map((want) => [`${want.attr}=${want.id}`, want]));
  const seen = new Set();
  const out = [];
  for (const el of elementsIn(page.root)) {
    const attr = attrs.find((a) => a in el.attrs);
    const want = attr ? expected.get(`${attr === 'data-answer' ? 'data-question' : attr}=${el.attrs[attr]}`) : null;
    if (!want || seen.has(want)) continue;
    seen.add(want);
    out.push({ el, want });
  }
  return out;
}

function printFiles({ lesson, files }, bad) {
  const listed = [...lesson.print.student, lesson.print.guide];
  for (const rel of listed) if (!files.has(rel)) bad(`${rel}: listed in lesson.json but not in the folder`);
  for (const rel of files.keys()) if (rel.endsWith('.html') && !listed.includes(rel)) bad(`${rel}: is in the folder but not listed in lesson.json`);
}

/** Why this stylesheet text may not be used, or null: the print screen's own rule, which also reads CSS escapes ("u\\72l(" is url(). */
const styleProblem = cssProblem;
function addressProblem(el, name, value, files) {
  const v = value.trim();
  if (v.startsWith('#')) return null;
  if (el.tag === 'img' && name === 'src' && PICTURE_DATA.test(v)) return null;
  const sheet = el.tag === 'link' && name === 'href' && (el.attrs.rel ?? '').toLowerCase() === 'stylesheet';
  if (sheet && /^[a-z0-9][a-z0-9._-]{0,60}\.css$/.test(v) && files.has(`print/${v}`)) return null;
  return `${el.tag} ${name}="${v.slice(0, 60)}" points outside the page`;
}
/** Plain pages: no script, no handlers, nothing fetched from anywhere but the lesson's own stylesheets. */
function printPlain({ pages, files }, bad) {
  for (const page of pages) {
    for (const el of elementsIn(page.root)) {
      if (REFUSED_TAGS.has(el.tag)) bad(`${page.rel}: has a <${el.tag}> element, which a plain print page may not`);
      if (el.tag === 'meta' && 'http-equiv' in el.attrs) bad(`${page.rel}: has a <meta http-equiv>, which a plain print page may not`);
      if (el.tag === 'link' && (el.attrs.rel ?? '').toLowerCase() !== 'stylesheet') bad(`${page.rel}: has a <link> that is not a stylesheet`);
      if (el.tag === 'style' && styleProblem(textOf(el.children[0] ?? { text: '' }))) bad(`${page.rel}: a <style> ${styleProblem(textOf(el.children[0]))}`);
      for (const [name, value] of Object.entries(el.attrs)) {
        if (name.startsWith('on')) bad(`${page.rel}: <${el.tag}> has an inline handler (${name})`);
        if (/javascript\s*:/i.test(value)) bad(`${page.rel}: <${el.tag}> ${name} holds a script address`);
        if (name === 'style' && styleProblem(value)) bad(`${page.rel}: a style attribute ${styleProblem(value)}`);
        const why = ADDRESS_ATTRS.has(name) ? addressProblem(el, name, value, files) : null;
        if (why) bad(`${page.rel}: ${why}`);
      }
    }
  }
  for (const [rel, bytes] of files) {
    const why = rel.endsWith('.css') ? styleProblem(bytes.toString('utf8')) : null;
    if (why) bad(`${rel}: ${why}`);
  }
}

const inside = (el, tag) => { for (let at = el.parent; at; at = at.parent) if (at.tag === tag) return true; return false; };
/**
 * Showable: every element and attribute is one the print screen copies, so the screen shows the
 * page whole. The screen refuses a page for anything else, and a lesson nobody can print is not
 * one to accept. The list is the screen's own (site/js/print-rules.js).
 */
function printShowable({ pages }, bad) {
  for (const page of pages) {
    for (const el of elementsIn(page.root)) {
      if (el.tag === 'html' || el.tag === 'head' || el.tag === 'body') {
        if (el.tag !== 'head') for (const [name, value] of Object.entries(el.attrs)) if (attrProblem(el.tag, false, name, value)) bad(`${page.rel}: <${el.tag} ${name}> ${attrProblem(el.tag, false, name, value)}`);
        continue;
      }
      if (el.parent?.tag === 'head') {
        const why = headProblem(el.tag, el.attrs);
        if (why) bad(`${page.rel}: ${why}`);
        continue;
      }
      if (inside(el, 'head')) { bad(`${page.rel}: <${el.tag}> is inside an element of the head`); continue; }
      const svg = el.tag === 'svg' || inside(el, 'svg');
      const why = elementProblem(el.tag, svg ? 'svg' : 'html');
      if (why) bad(`${page.rel}: <${el.tag}> ${why}`);
      for (const [name, value] of Object.entries(el.attrs)) if (attrProblem(el.tag, svg, name, value)) bad(`${page.rel}: <${el.tag} ${name}> ${attrProblem(el.tag, svg, name, value)}`);
    }
  }
}

/** Says how the blocks found on a page differ from the lesson's, or nothing when they are the same. */
function orderProblems(found, wanted) {
  const out = [];
  const missing = wanted.filter((id) => !found.includes(id));
  const extra = found.filter((id) => !wanted.includes(id));
  const repeated = [...new Set(found.filter((id, i) => found.indexOf(id) !== i))];
  if (missing.length > 0) out.push(`is missing ${missing.join(', ')}`);
  if (extra.length > 0) out.push(`has ${[...new Set(extra)].join(', ')}, which the lesson does not`);
  if (repeated.length > 0) out.push(`shows ${repeated.join(', ')} more than once`);
  const at = found.findIndex((id, i) => id !== wanted[i]);
  if (out.length === 0 && at >= 0) out.push(`is not in the lesson's order: ${found[at]} appears where ${wanted[at]} belongs`);
  return out;
}

/** Completeness, order and numbering: every block once, in the lesson's order, in its section. */
function printBlocks(ctx, bad) {
  const wanted = expectedBlocks(ctx);
  for (const page of students(ctx)) {
    const found = elementsIn(page.root).filter((el) => 'data-block' in el.attrs || 'data-question' in el.attrs).map((el) => ('data-block' in el.attrs ? `teaching block ${el.attrs['data-block']}` : `question ${el.attrs['data-question']}`));
    for (const why of orderProblems(found, wanted.map(nameOf))) bad(`${page.rel}: ${why}`);
    for (const { el, want } of knownBlocks(ctx, page, ['data-block', 'data-question'])) {
      if (closest(el, 'data-section')?.attrs['data-section'] !== want.section) bad(`${page.rel}: ${nameOf(want)} is not inside the section marked "${want.section}"`);
      if (want.attr !== 'data-question') continue;
      const shown = partsOf(el).filter((p) => p.role === 'number').map((p) => p.text.replace(/[^0-9]/g, ''));
      if (el.attrs['data-number'] !== String(want.number) || shown.join() !== String(want.number)) bad(`${page.rel}: ${nameOf(want)} must be numbered ${want.number} in its section, once, in a part marked "number"`);
    }
  }
  for (const page of guides(ctx)) {
    const found = elementsIn(page.root).filter((el) => 'data-answer' in el.attrs).map((el) => `question ${el.attrs['data-answer']}`);
    for (const why of orderProblems(found, wanted.filter((w) => w.attr === 'data-question').map(nameOf))) bad(`${page.rel}: the answers: ${why}`);
  }
}

const blockParts = (block) => (block.kind === 'list' ? block.items.map((t) => ['item', t]) : block.kind === 'vocabulary' ? [['term', block.term], ['meaning', block.meaning]] : [[block.kind, block.text]]);
/** The first difference between the parts a page shows and the parts the lesson has, as a sentence. */
function partsProblem(found, wanted) {
  for (let i = 0; i < Math.max(found.length, wanted.length); i += 1) {
    const [role, text] = wanted[i] ?? [];
    const have = found[i];
    if (!have) return `the ${role} "${norm(text)}" is missing`;
    if (role === undefined || have.role !== role) return `has a part marked "${have.role}" ("${have.text}") where the lesson has ${role === undefined ? 'nothing more' : `a ${role}`}`;
    if (have.text !== norm(text)) return `the ${role} reads "${have.text}"; the lesson's says "${norm(text)}"`;
  }
  return null;
}

/** Words must match: every marked part says what the lesson says for that part. */
function printWords(ctx, bad) {
  for (const page of students(ctx)) {
    for (const { el, want } of knownBlocks(ctx, page, ['data-block', 'data-question'])) {
      const parts = partsOf(el).filter((p) => !GUIDE_PARTS.includes(p.role));
      const wanted = want.block ? blockParts(want.block) : printParts(want.item);
      const why = partsProblem(parts.filter((p) => !want.item || (p.role !== 'number' && p.role !== 'hint')), wanted);
      if (why) bad(`${page.rel}: ${nameOf(want)}: ${why}`);
      const hints = want.item ? parts.filter((p) => p.role === 'hint') : [];
      if (hints.length > 1 || (hints.length === 1 && hints[0].text !== norm(want.item.hint ?? ''))) bad(`${page.rel}: ${nameOf(want)}: the hint is not the lesson's hint for this question`);
    }
  }
}

function printFigures(ctx, bad) {
  for (const page of students(ctx)) {
    const placed = new Set();
    for (const { el, want } of knownBlocks(ctx, page, ['data-block', 'data-question'])) {
      const figure = (want.block ?? want.item).figure;
      const drawn = within(el, 'data-figure');
      drawn.forEach((d) => placed.add(d));
      if (drawn.length !== (figure ? 1 : 0)) { bad(`${page.rel}: ${nameOf(want)} shows ${drawn.length} figure(s); the lesson has ${figure ? 'one' : 'none'}`); continue; }
      if (figure) for (const why of verifyDrawing(drawn[0], figure)) bad(`${page.rel}: ${nameOf(want)} figure: ${why}`);
    }
    if (elementsIn(page.root).some((el) => 'data-figure' in el.attrs && !placed.has(el))) bad(`${page.rel}: a marked figure sits outside the block it belongs to`);
  }
}

const filled = (el) => norm(textOf(el)) !== '' || el.children.some(isElement) || (el.attrs.value ?? '') !== '' || 'checked' in el.attrs;
function printAnswerSpaces(ctx, bad) {
  for (const page of students(ctx)) {
    for (const el of elementsIn(page.root)) {
      if ('data-answer-space' in el.attrs && filled(el)) bad(`${page.rel}: an answer space is not empty${closest(el, 'data-question') ? ` (question ${closest(el, 'data-question').attrs['data-question']})` : ''}`);
      if (FIELDS.has(el.tag) && !('data-answer-space' in el.attrs)) bad(`${page.rel}: a <${el.tag}> is not marked as an answer space`);
    }
    for (const { el, want } of knownBlocks(ctx, page, ['data-question'])) {
      const spaces = within(el, 'data-answer-space').map((s) => s.attrs['data-answer-space']);
      const wanted = answerSpaces(want.item);
      if (wanted === 'some' && spaces.length === 0) bad(`${page.rel}: ${nameOf(want)} has no place marked for the child to write`);
      if (Array.isArray(wanted) && spaces.join() !== wanted.join()) bad(`${page.rel}: ${nameOf(want)} needs one answer space for each of: ${wanted.join(', ')}`);
    }
  }
}

function printNoGuide(ctx, bad) {
  for (const page of students(ctx)) {
    for (const el of elementsIn(page.root)) {
      if ('data-answer' in el.attrs || GUIDE_PARTS.includes(el.attrs['data-part'])) bad(`${page.rel}: a student page holds a part of the parent guide (${el.attrs['data-answer'] ?? el.attrs['data-part']})`);
    }
  }
}

/** The parent guide's answers are compared with key.json the same way the questions are compared with the lesson. */
function printGuideAnswers(ctx, bad) {
  for (const page of guides(ctx)) {
    for (const { el, want } of knownBlocks(ctx, page, ['data-answer'])) {
      const entry = ctx.key.entries[want.id];
      const parts = partsOf(el);
      const answers = TYPES[want.item.type].answers(want.item, entry);
      const shown = parts.filter((p) => p.role === 'answer');
      const same = shown.length === answers.length && answers.every((a, i) => shown[i].text === norm(a.text) && shown[i].el.attrs['data-field'] === a.field);
      if (!same) bad(`${page.rel}: the answer to ${want.id} reads "${shown.map((p) => p.text).join('; ')}"; the key's is "${answers.map((a) => a.text).join('; ')}"`);
      const wanted = [...('explanation' in entry ? [['explanation', entry.explanation]] : []), ...(entry.guide ?? []).map((t) => ['guide', t]), ...('sample' in entry ? [['sample', entry.sample]] : [])];
      const why = partsProblem(parts.filter((p) => p.role !== 'answer'), wanted);
      if (why) bad(`${page.rel}: the answer to ${want.id}: ${why}`);
    }
  }
}

/** Text on a page that no rule compares: titles, name lines, decoration, and words held in attributes. Listed for a person to read. */
export function unmarkedText(root) {
  const out = [];
  const visit = (node, held) => {
    if (!isElement(node)) { if (!held && norm(node.text) !== '') out.push(norm(node.text)); return; }
    if (node.tag === 'style' || node.tag === 'script') return;
    for (const name of SPOKEN_ATTRS) if (norm(node.attrs[name] ?? '') !== '' && !(name === 'aria-label' && 'data-figure' in node.attrs)) out.push(`[${name}] ${norm(node.attrs[name])}`);
    const holds = held || 'data-part' in node.attrs || 'data-figure' in node.attrs;
    for (const child of node.children) visit(child, holds);
  };
  visit(root, false);
  return out;
}

/** One entry on one line: the removal check takes a line out and expects a test to fail. */
export const PRINT_RULES = [
  ['print-files', printFiles],
  ['print-plain', printPlain],
  ['print-showable', printShowable],
  ['print-blocks', printBlocks],
  ['print-words', printWords],
  ['print-figures', printFigures],
  ['print-answer-spaces', printAnswerSpaces],
  ['print-no-guide', printNoGuide],
  ['print-guide-answers', printGuideAnswers],
];
