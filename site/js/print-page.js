// Lesson format part L4a (docs/LESSON_FORMAT_L4.md section 3.3): an author's print page, copied
// into a document of the application's own, element by element, through an allow-list.
//
// The page's text is parsed without being run. Nothing is taken on trust from it: an element or
// attribute that is not on the list is not copied, and the caller is told, so that a page is
// shown whole or not at all. Styles never arrive as a <style> element or a style attribute, which
// the site's security policy forbids: stylesheet text becomes a stylesheet object, and a style
// attribute is set through the element's style object.

const SVG_NS = 'http://www.w3.org/2000/svg';
const HTML_NS = 'http://www.w3.org/1999/xhtml';
const words = (text) => new Set(text.split(/\s+/).filter(Boolean));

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

/** Why this stylesheet text cannot be used, or null. The same rules as the lesson checker's. */
export function cssProblem(css) {
  if (/@import/i.test(css)) return 'uses @import';
  if (/image-set\s*\(|expression\s*\(/i.test(css)) return 'uses image-set or expression';
  for (const m of css.matchAll(/url\(\s*["']?([^"')]*)/gi)) if (!PICTURE_DATA.test(m[1].trim()) && !m[1].trim().startsWith('#')) return 'fetches a file with url()';
  return null;
}

/** Why this attribute cannot be copied, or null. */
function attrProblem(el, name, value) {
  const tag = el.localName;
  const svg = el.namespaceURI === SVG_NS;
  if (/^on/i.test(name)) return 'is a handler';
  if (/javascript\s*:/i.test(value)) return 'holds a script address';
  if (name === 'style') return cssProblem(value);
  if (/url\s*\(/i.test(value) && cssProblem(value)) return 'points outside the page';
  if (name.startsWith('data-') || name.startsWith('aria-')) return null;
  if (name === 'href' || name === 'xlink:href') return (tag === 'a' || tag === 'use') && value.trim().startsWith('#') ? null : 'points outside the page';
  if (name === 'src') return tag === 'img' && PICTURE_DATA.test(value.trim()) ? null : 'points outside the page';
  if (tag === 'input' && name === 'type') return INPUT_TYPES.has(value.toLowerCase()) ? null : 'is a kind of box a print page may not have';
  return (svg ? SVG_ATTRS : HTML_ATTRS).has(name) ? null : 'is not one a print page may have';
}

/** Copy the allowed attributes of `from` onto `to`, noting each one refused. */
function copyAttrs(from, to, refused) {
  for (const attr of from.attributes) {
    const why = attrProblem(from, attr.name, attr.value);
    if (why) refused.push(`<${from.localName} ${attr.name}> ${why}`);
    else if (attr.name === 'style') to.style.cssText = attr.value;
    else if (attr.namespaceURI) to.setAttributeNS(attr.namespaceURI, attr.name, attr.value);
    else to.setAttribute(attr.name, attr.value);
  }
  // A box drawn for an answer is for a pencil: it takes no typing and is never sent anywhere.
  if (to.localName === 'input' && !from.hasAttribute('type')) to.setAttribute('type', 'text');
}

/** A copy of `node` made by `doc`, or null when it is not copied. Comments are left out and are not a refusal. */
function copyNode(node, doc, refused) {
  if (node.nodeType === 3) return doc.createTextNode(node.data);
  if (node.nodeType !== 1) return null;
  const svg = node.namespaceURI === SVG_NS;
  if (!(svg ? SVG_TAGS : node.namespaceURI === HTML_NS ? HTML_TAGS : new Set()).has(node.localName)) {
    refused.push(`<${node.localName}> is not an element a print page may have`);
    return null;
  }
  const el = svg ? doc.createElementNS(SVG_NS, node.localName) : doc.createElement(node.localName);
  copyAttrs(node, el, refused);
  for (const child of node.childNodes) {
    const copy = copyNode(child, doc, refused);
    if (copy) el.append(copy);
  }
  return el;
}

/** The page's stylesheets in its own order, as text; a link to a stylesheet that was not sent is a refusal. */
function sheetsOf(head, styles, refused) {
  const sheets = [];
  for (const el of head.children) {
    const tag = el.localName;
    if (!HEAD_TAGS.has(tag)) refused.push(`<${tag}> is not an element a print page's head may have`);
    else if (tag === 'meta' && el.hasAttribute('http-equiv')) refused.push('<meta http-equiv> is not allowed');
    else if (tag === 'style') sheets.push(el.textContent);
    else if (tag === 'link') {
      const name = el.getAttribute('href') ?? '';
      if ((el.getAttribute('rel') ?? '').toLowerCase() !== 'stylesheet') refused.push('<link> is not a stylesheet');
      else if (!Object.hasOwn(styles, name)) refused.push(`<link href="${name.slice(0, 60)}"> names a stylesheet that was not sent`);
      else sheets.push(styles[name]);
    }
  }
  for (const css of sheets) if (cssProblem(css)) refused.push(`a stylesheet ${cssProblem(css)}`);
  return sheets;
}

/**
 * Make the author's page ready to put into `doc`, the application's own empty document.
 * Nothing is put there by this call. If `refused` is not empty the page must not be shown.
 * @param {string} html the page as the server sent it
 * @param {Record<string, string>} styles the stylesheets it may link, by name
 * @param {Document} doc the document that will hold the copy
 * @returns {{ refused: string[], title: string, put: () => void }}
 */
export function printPage(html, styles, doc) {
  const parsed = new DOMParser().parseFromString(html, 'text/html');
  const refused = [];
  const sheets = sheetsOf(parsed.head, styles, refused);
  const root = doc.createElement('html');
  const body = doc.createElement('body');
  copyAttrs(parsed.documentElement, root, refused);
  copyAttrs(parsed.body, body, refused);
  for (const child of parsed.body.childNodes) {
    const copy = copyNode(child, doc, refused);
    if (copy) body.append(copy);
  }
  const title = parsed.title;
  const put = () => {
    if (refused.length > 0) throw new Error('a refused print page cannot be shown');
    for (const [from, to] of [[root, doc.documentElement], [body, doc.body]]) {
      for (const attr of from.attributes) if (attr.name !== 'style') to.setAttribute(attr.name, attr.value);
      to.style.cssText = from.style.cssText;
    }
    doc.title = title;
    doc.body.replaceChildren(...body.childNodes);
    doc.adoptedStyleSheets = sheets.map((css) => {
      const sheet = new doc.defaultView.CSSStyleSheet();
      sheet.replaceSync(css);
      return sheet;
    });
  };
  return { refused: [...new Set(refused)], title, put };
}
