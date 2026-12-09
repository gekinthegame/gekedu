// A small reader of the print pages (docs/LESSON_FORMAT.md section 4). It reads a page's elements,
// attributes and text so the checker can compare what a page says with the lesson. It runs nothing
// and fetches nothing. Tag and attribute names are read in lower case.

const VOID = new Set(['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'source', 'track', 'wbr']);
const RAW = new Set(['script', 'style']);
const NAMED = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };
const TAG = /<(\/?)([a-zA-Z][a-zA-Z0-9:-]*)((?:[^>"']|"[^"]*"|'[^']*')*)>/y;
const ATTR = /([^\s"'=<>/]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+)))?/g;

export function decode(text) {
  return text.replace(/&(#x[0-9a-f]+|#[0-9]+|[a-z]+);/gi, (whole, name) => {
    if (name[0] !== '#') return NAMED[name.toLowerCase()] ?? whole;
    const code = name[1].toLowerCase() === 'x' ? parseInt(name.slice(2), 16) : parseInt(name.slice(1), 10);
    return code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : whole;
  });
}

function attrsOf(source) {
  const attrs = {};
  for (const m of source.matchAll(ATTR)) {
    const name = m[1].toLowerCase();
    if (!(name in attrs)) attrs[name] = decode(m[2] ?? m[3] ?? m[4] ?? '');
  }
  return attrs;
}

/** Where the next piece that is not a tag ends: a comment, a declaration, or text up to the next "<". */
function skipTo(source, i) {
  if (source.startsWith('<!--', i)) { const end = source.indexOf('-->', i + 4); return { end: end < 0 ? source.length : end + 3, text: false }; }
  if (source.startsWith('<!', i) || source.startsWith('<?', i)) { const end = source.indexOf('>', i); return { end: end < 0 ? source.length : end + 1, text: false }; }
  const next = source.indexOf('<', i + 1);
  return { end: next < 0 ? source.length : next, text: true };
}

/**
 * @param {string} source a page
 * @returns {{ tag: string, attrs: object, children: object[], parent: object|null }} the root; a
 *   text node is { text, parent }
 */
export function parseHtml(source) {
  const root = { tag: '#root', attrs: {}, children: [], parent: null };
  let node = root;
  let i = 0;
  while (i < source.length) {
    TAG.lastIndex = i;
    const m = source[i] === '<' ? TAG.exec(source) : null;
    if (!m) {
      const piece = skipTo(source, i);
      if (piece.text) node.children.push({ text: decode(source.slice(i, piece.end)), parent: node });
      i = piece.end;
      continue;
    }
    i = TAG.lastIndex;
    const tag = m[2].toLowerCase();
    if (m[1]) {
      let open = node;
      while (open !== root && open.tag !== tag) open = open.parent;
      if (open !== root) node = open.parent;
      continue;
    }
    const el = { tag, attrs: attrsOf(m[3].replace(/\/\s*$/, '')), children: [], parent: node };
    node.children.push(el);
    if (RAW.has(tag)) {
      const close = source.toLowerCase().indexOf(`</${tag}`, i);
      const end = close < 0 ? source.length : close;
      el.children.push({ text: source.slice(i, end), parent: el });
      i = end;
    }
    if (!VOID.has(tag) && !/\/\s*$/.test(m[3])) node = el;
  }
  return root;
}

export const isElement = (node) => typeof node.tag === 'string';

/** Every element below this one, in the order of the page. */
export function elementsIn(node) {
  const out = [];
  for (const child of node.children ?? []) {
    if (!isElement(child)) continue;
    out.push(child, ...elementsIn(child));
  }
  return out;
}

/** The words inside an element, as a reader sees them. Style and script hold no words. */
export function textOf(node) {
  if (!isElement(node)) return node.text;
  if (RAW.has(node.tag)) return '';
  return node.children.map(textOf).join('');
}

/** The nearest element at or above this one that has the attribute. */
export function closest(node, attr) {
  let at = node;
  while (at && !(isElement(at) && attr in at.attrs)) at = at.parent;
  return at ?? null;
}
