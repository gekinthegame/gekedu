// Which stylesheets a print page links (docs/LESSON_FORMAT_L4.md section 3.2).
//
// The page is read here the way the lesson checker's own reader reads it (tools/lesson/html.mjs):
// the same tags, the same attributes, the same character references, comments and the text of
// <script> and <style> passed over. The checker accepted the page on that reading and made sure
// every stylesheet it links is in the folder, so the names found here are files the store holds.
// Nothing of the checker is loaded by the application (check K12), so the reading is written out
// again here; a test holds the two to the same answer.

const RAW = new Set(['script', 'style']);
const NAMED = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };
const TAG = /<(\/?)([a-zA-Z][a-zA-Z0-9:-]*)((?:[^>"']|"[^"]*"|'[^']*')*)>/y;
const ATTR = /([^\s"'=<>/]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+)))?/g;
/** A stylesheet's name: a plain file name in the print folder, as the checker requires. */
const PLAIN_NAME = /^[a-z0-9][a-z0-9._-]{0,60}\.css$/;

const decode = (text) => text.replace(/&(#x[0-9a-f]+|#[0-9]+|[a-z]+);/gi, (whole, name) => {
  if (name[0] !== '#') return NAMED[name.toLowerCase()] ?? whole;
  const code = name[1].toLowerCase() === 'x' ? parseInt(name.slice(2), 16) : parseInt(name.slice(1), 10);
  return code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : whole;
});

function attrsOf(source) {
  const attrs = {};
  for (const m of source.matchAll(ATTR)) {
    const name = m[1].toLowerCase();
    if (!(name in attrs)) attrs[name] = decode(m[2] ?? m[3] ?? m[4] ?? '');
  }
  return attrs;
}

/** Where the piece at `i` that is not a tag ends: a comment, a declaration, or text up to the next "<". */
function pieceEnd(source, i) {
  const until = (mark, from, extra) => { const end = source.indexOf(mark, from); return end < 0 ? source.length : end + extra; };
  if (source.startsWith('<!--', i)) return until('-->', i + 4, 3);
  if (source.startsWith('<!', i) || source.startsWith('<?', i)) return until('>', i, 1);
  return until('<', i + 1, 0);
}

/**
 * The names of the stylesheets `html` links, in the page's order, each once.
 * @param {string} html a print page
 * @returns {string[]}
 */
export function stylesheetLinks(html) {
  const names = [];
  let i = 0;
  while (i < html.length) {
    TAG.lastIndex = i;
    const m = html[i] === '<' ? TAG.exec(html) : null;
    if (!m) { i = pieceEnd(html, i); continue; }
    i = TAG.lastIndex;
    const tag = m[2].toLowerCase();
    if (m[1]) continue;
    if (RAW.has(tag)) { const close = html.toLowerCase().indexOf(`</${tag}`, i); i = close < 0 ? html.length : close; continue; }
    if (tag !== 'link') continue;
    const attrs = attrsOf(m[3].replace(/\/\s*$/, ''));
    const name = (attrs.href ?? '').trim();
    if ((attrs.rel ?? '').toLowerCase() === 'stylesheet' && PLAIN_NAME.test(name) && !names.includes(name)) names.push(name);
  }
  return names;
}
