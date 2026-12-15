// Lesson format part L4a (docs/LESSON_FORMAT_L4.md section 3.3): an author's print page, copied
// into a document of the application's own, element by element, through an allow-list.
//
// The page's text is parsed without being run. Nothing is taken on trust from it: an element or
// attribute that is not on the list is not copied, and the caller is told, so that a page is
// shown whole or not at all. Styles never arrive as a <style> element or a style attribute, which
// the site's security policy forbids: stylesheet text becomes a stylesheet object, and a style
// attribute is set through the element's style object.

import { cssProblem, elementProblem, attrProblem, headProblem } from './print-rules.js';

const SVG_NS = 'http://www.w3.org/2000/svg';
const HTML_NS = 'http://www.w3.org/1999/xhtml';
/** Copy the allowed attributes of `from` onto `to`, noting each one refused. */
function copyAttrs(from, to, refused) {
  for (const attr of from.attributes) {
    const why = attrProblem(from.localName, from.namespaceURI === SVG_NS, attr.name, attr.value);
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
  const why = elementProblem(node.localName, svg ? 'svg' : node.namespaceURI === HTML_NS ? 'html' : 'other');
  if (why) {
    refused.push(`<${node.localName}> ${why}`);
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

/**
 * The page's stylesheets in its own order: each one's text and the media it is for (as the author
 * wrote on its <link> or <style>; empty means all). A link to a stylesheet that was not sent is a refusal.
 * @returns {{ css: string, media: string }[]}
 */
function sheetsOf(head, styles, refused) {
  const sheets = [];
  for (const el of head.children) {
    const tag = el.localName;
    const media = el.getAttribute('media') ?? '';
    const why = headProblem(tag, Object.fromEntries([...el.attributes].map((attr) => [attr.name, attr.value])));
    if (why) refused.push(why);
    else if (tag === 'style') sheets.push({ css: el.textContent, media });
    else if (tag === 'link') {
      // Trimmed as the lesson checker and the server trim it, so all three look for the same name.
      const name = (el.getAttribute('href') ?? '').trim();
      if (!Object.hasOwn(styles, name)) refused.push(`<link href="${name.slice(0, 60)}"> names a stylesheet that was not sent`);
      else sheets.push({ css: styles[name], media });
    }
  }
  for (const { css } of sheets) if (cssProblem(css)) refused.push(`a stylesheet ${cssProblem(css)}`);
  return sheets;
}

/** The stylesheet objects for `sheets`, made by `doc`'s own window, each for the media its author gave it. */
const sheetObjects = (sheets, doc) => sheets.map(({ css, media }) => {
  const sheet = new doc.defaultView.CSSStyleSheet({ media });
  sheet.replaceSync(css);
  return sheet;
});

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
    doc.adoptedStyleSheets = sheetObjects(sheets, doc);
  };
  return { refused: [...new Set(refused)], title, put };
}
