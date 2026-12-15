// Lesson format part L4a (docs/LESSON_FORMAT_L4.md section 3.3): what a print page may hold.
//
// One list, used twice: by the print screen when it copies an author's page (print-page.js), and
// by the lesson checker when it accepts a lesson (tools/lesson/print.mjs), so that a lesson the
// checker accepts is one the screen will show. Nothing here touches a page or a browser; it only
// answers "may a print page have this?". The checker's name must be raised whenever these rules
// change what is accepted (tools/lesson/check.mjs holds this file's fingerprint to make sure).

const words = (text) => new Set(text.toLowerCase().split(/\s+/).filter(Boolean));
const NO_TAGS = new Set();

const HTML_TAGS = words(`main header footer section article aside nav div span p h1 h2 h3 h4 h5 h6 ul ol li dl dt dd
  strong em b i u s small sub sup br hr wbr blockquote q cite pre code kbd abbr mark time figure figcaption
  table caption colgroup col thead tbody tfoot tr th td img a label input textarea`);
const SVG_TAGS = words('svg g line text tspan circle ellipse rect path polyline polygon title desc defs marker use');
const HTML_ATTRS = words(`class id lang dir role alt title hidden colspan rowspan span scope headers start reversed value
  width height for type disabled readonly size maxlength rows cols`);
const SVG_ATTRS = words(`class id lang role xmlns xmlns:xlink viewBox preserveAspectRatio width height x y x1 y1 x2 y2 cx cy r rx ry d points
  dx dy transform fill fill-opacity fill-rule stroke stroke-width stroke-linecap stroke-linejoin stroke-dasharray stroke-dashoffset
  stroke-opacity stroke-miterlimit opacity font-size font-weight font-family font-style text-anchor dominant-baseline letter-spacing
  textLength lengthAdjust marker-start marker-mid marker-end markerWidth markerHeight markerUnits refX refY orient focusable
  vector-effect shape-rendering text-rendering paint-order clip-rule visibility display`);
/** The kinds of box a print page may draw for an answer. None of them can send anything. */
const INPUT_TYPES = words('text number checkbox radio');
/** A picture carried inside the page itself, as the lesson checker allows. */
const PICTURE_DATA = /^data:image\/(png|webp|jpeg|gif);base64,[A-Za-z0-9+/=]+$/;
const HEAD_TAGS = words('title meta link style');

/** CSS text with its backslash escapes read as the browser reads them, so that "u\\72l(" is seen as "url(". */
const unescaped = (css) => css.replace(/\\([0-9a-f]{1,6})[ \t\n\r\f]?|\\([^\n\r\f0-9a-f])/gi, (whole, hex, other) => {
  if (other !== undefined) return other;
  const code = parseInt(hex, 16);
  return code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : '\ufffd';
});
/** Whether `text`, read as CSS, names anything with url() but a picture carried in the page or a place in the page. */
const urlFetches = (text) => [...text.matchAll(/url\(\s*["']?([^"')]*)/gi)].some((m) => !PICTURE_DATA.test(m[1].trim()) && !m[1].trim().startsWith('#'));
function plainCssProblem(css) {
  if (/@import/i.test(css)) return 'uses @import';
  if (/(image-set|expression|cross-fade|element|image|src)\s*\(/i.test(css)) return 'uses a function that can fetch or run';
  return urlFetches(css) ? 'fetches a file with url()' : null;
}
/**
 * Why this stylesheet text cannot be used, or null. The lesson checker's rules, applied to the
 * text as written and again with its escapes read, and wider: any function that can fetch.
 */
export function cssProblem(css) {
  return plainCssProblem(css) ?? plainCssProblem(unescaped(css));
}

/**
 * Why an element of this kind cannot be on a print page, or null.
 * @param {string} tag the element's name
 * @param {'html'|'svg'|'other'} kind what it is: an HTML element, part of a drawing, or neither
 */
export function elementProblem(tag, kind) {
  const allowed = kind === 'svg' ? SVG_TAGS : kind === 'html' ? HTML_TAGS : NO_TAGS;
  return allowed.has(tag.toLowerCase()) ? null : 'is not an element a print page may have';
}

/**
 * Why this attribute cannot be on a print page, or null. Names are compared without regard to
 * capitals, so a reader that keeps "viewBox" and one that reads "viewbox" get the same answer.
 * @param {string} tag the element's name
 * @param {boolean} svg whether the element is part of a drawing
 */
export function attrProblem(tag, svg, attrName, value) {
  const name = attrName.toLowerCase();
  if (/^on/i.test(name)) return 'is a handler';
  if (/javascript\s*:/i.test(value)) return 'holds a script address';
  if (name === 'style') return cssProblem(value);
  // A drawing's attribute is read as CSS by the browser, escapes and all.
  if (urlFetches(value) || urlFetches(unescaped(value))) return 'points outside the page';
  if (name.startsWith('data-') || name.startsWith('aria-')) return null;
  if (name === 'xmlns' || name === 'xmlns:xlink') return null;
  if (name === 'href' || name === 'xlink:href') return (tag === 'a' || tag === 'use') && value.trim().startsWith('#') ? null : 'points outside the page';
  if (name === 'src') return tag === 'img' && PICTURE_DATA.test(value.trim()) ? null : 'points outside the page';
  if (tag === 'input' && name === 'type') return INPUT_TYPES.has(value.trim().toLowerCase()) ? null : 'is a kind of box a print page may not have';
  return (svg ? SVG_ATTRS : HTML_ATTRS).has(name) ? null : 'is not one a print page may have';
}

/** What a <link> or <style> may carry besides its stylesheet: when it applies, and that it is CSS. Anything else could change whether or how it applies. */
const SHEET_ATTRS = { link: words('rel href media type'), style: words('media type') };
/**
 * Why this element cannot stand in a print page's head as it is, or null. A stylesheet link must
 * also name a stylesheet that is there; that is for the caller, who knows which are.
 * @param {string} tag
 * @param {Record<string, string>} attrs its attributes, names in lower case
 */
export function headProblem(tag, attrs) {
  if (!HEAD_TAGS.has(tag)) return `<${tag}> is not an element a print page's head may have`;
  if (tag === 'meta') return 'http-equiv' in attrs ? '<meta http-equiv> is not allowed' : null;
  if (tag === 'title') return null;
  const extra = Object.keys(attrs).find((name) => !SHEET_ATTRS[tag].has(name));
  if (extra) return `<${tag} ${extra}> is not one a print page's stylesheet may have`;
  const type = (attrs.type ?? '').trim().toLowerCase();
  if (type !== '' && type !== 'text/css') return `<${tag} type> is not text/css`;
  return tag === 'link' && (attrs.rel ?? '').toLowerCase() !== 'stylesheet' ? '<link> is not a stylesheet' : null;
}
