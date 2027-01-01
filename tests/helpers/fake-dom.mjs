// A small stand-in for a page, enough to run the story player, its tray and its sheets under
// `node --test` and read back what they drew. No layout: sizes and positions are the browser
// check's to measure. It keeps what a test asks about: the tree, attributes, properties set by
// the code (hidden, disabled, value, style), listeners, and where the focus is.
//
// Selectors understood: tag, #id, .class, [attr], [attr="value"], :not(...), joined in a compound;
// a space for "anywhere inside", ">" for "directly inside", and a comma for "either".

class ClassList {
  constructor(el) { this.el = el; }
  list() { return (this.el.attrs.class ?? '').split(/\s+/).filter(Boolean); }
  contains(name) { return this.list().includes(name); }
  add(...names) { this.el.attrs.class = [...new Set([...this.list(), ...names])].join(' '); }
  remove(...names) { this.el.attrs.class = this.list().filter((one) => !names.includes(one)).join(' '); }
  toggle(name, on = !this.contains(name)) { if (on) this.add(name); else this.remove(name); return on; }
}

export class FakeNode {}

export class FakeText extends FakeNode {
  constructor(text) { super(); this.textContent = String(text); this.parentNode = null; }
  remove() { this.parentNode?._drop(this); }
}

function compound(text) {
  const tests = [];
  let rest = text;
  const take = (pattern, make) => {
    const found = pattern.exec(rest);
    if (!found) return false;
    rest = rest.slice(found[0].length);
    tests.push(make(found));
    return true;
  };
  while (rest.length > 0) {
    const took = take(/^:not\(([^()]+)\)/, (m) => { const inner = compound(m[1]); return (el) => !inner(el); })
      || take(/^#([\w-]+)/, (m) => (el) => el.attrs.id === m[1])
      || take(/^\.([\w-]+)/, (m) => (el) => el.classList.contains(m[1]))
      || take(/^\[([\w-]+)="([^"]*)"\]/, (m) => (el) => el.getAttribute(m[1]) === m[2])
      || take(/^\[([\w-]+)\]/, (m) => (el) => el.hasAttribute(m[1]))
      || take(/^\*/, () => () => true)
      || take(/^[a-zA-Z][\w-]*/, (m) => (el) => el.tagName === m[0].toUpperCase());
    if (!took) throw new Error(`fake-dom: selector not understood: ${text}`);
  }
  return (el) => tests.every((one) => one(el));
}

function matcher(selector) {
  const ways = selector.split(',').map((one) => {
    const parts = one.trim().replace(/\s*>\s*/g, ' > ').split(/\s+/);
    const steps = [];
    let direct = false;
    for (const part of parts) {
      if (part === '>') { direct = true; continue; }
      steps.push({ test: compound(part), direct });
      direct = false;
    }
    return (el) => {
      const fits = (node, at) => {
        if (!steps[at].test(node)) return false;
        if (at === 0) return true;
        if (steps[at].direct) return node.parentNode instanceof FakeElement && fits(node.parentNode, at - 1);
        for (let up = node.parentNode; up instanceof FakeElement; up = up.parentNode) if (fits(up, at - 1)) return true;
        return false;
      };
      return fits(el, steps.length - 1);
    };
  });
  return (el) => ways.some((one) => one(el));
}

export class FakeElement extends FakeNode {
  constructor(tag, doc = null, ns = null) {
    super();
    this.tagName = String(tag).toUpperCase();
    this.ownerDocument = doc;
    this.ns = ns;
    this.attrs = {};
    this.dataset = {};
    this.style = {};
    this.children = [];
    this.parentNode = null;
    this.listeners = new Map();
    this.disabled = false;
    this.hidden = false;
    this.value = '';
    this.classList = new ClassList(this);
    this.focusCalls = 0;
    this.scrolledIntoView = 0;
    this.playCalls = 0;
    this.pauseCalls = 0;
  }
  setAttribute(name, value) {
    const text = String(value);
    this.attrs[name] = text;
    if (name === 'disabled') this.disabled = true;
    if (name === 'hidden') this.hidden = true;
    if (name.startsWith('data-')) this.dataset[name.slice(5).replace(/-([a-z])/g, (_, ch) => ch.toUpperCase())] = text;
  }
  getAttribute(name) {
    if (name === 'disabled') return this.disabled ? '' : null;
    return Object.hasOwn(this.attrs, name) ? this.attrs[name] : null;
  }
  hasAttribute(name) { return name === 'disabled' ? Boolean(this.disabled) : Object.hasOwn(this.attrs, name); }
  removeAttribute(name) {
    delete this.attrs[name];
    if (name === 'disabled') this.disabled = false;
    if (name === 'hidden') this.hidden = false;
    if (name.startsWith('data-')) delete this.dataset[name.slice(5).replace(/-([a-z])/g, (_, ch) => ch.toUpperCase())];
  }
  get id() { return this.attrs.id ?? ''; }
  get className() { return this.attrs.class ?? ''; }
  set className(value) { this.attrs.class = String(value); }
  get textContent() {
    if (this._text !== undefined && this.children.length === 0) return this._text;
    return this.children.map((child) => child.textContent).join('');
  }
  set textContent(value) {
    for (const child of this.children) child.parentNode = null;
    this.children = [];
    this._text = String(value);
  }
  _own(nodes) {
    const out = [];
    for (const one of nodes) {
      if (one === null || one === undefined || one === false) continue;
      const node = one instanceof FakeNode ? one : new FakeText(one);
      node.parentNode?._drop(node);
      node.parentNode = this;
      out.push(node);
    }
    // Text set as a whole becomes a text node once something stands beside it.
    if (this._text !== undefined && this._text !== '' && this.children.length === 0) {
      const text = new FakeText(this._text);
      text.parentNode = this;
      this.children.push(text);
    }
    this._text = undefined;
    return out;
  }
  append(...nodes) { const own = this._own(nodes); this.children.push(...own); }
  appendChild(node) { this.append(node); return node; }
  prepend(...nodes) { const own = this._own(nodes); this.children.unshift(...own); }
  replaceChildren(...nodes) {
    for (const child of this.children) child.parentNode = null;
    this.children = [];
    this._text = undefined;
    this.append(...nodes);
  }
  _drop(child) {
    const at = this.children.indexOf(child);
    if (at >= 0) this.children.splice(at, 1);
    child.parentNode = null;
  }
  remove() { this.parentNode?._drop(this); }
  contains(node) {
    for (let at = node; at; at = at.parentNode) if (at === this) return true;
    return false;
  }
  closest(selector) {
    const fits = matcher(selector);
    for (let at = this; at instanceof FakeElement; at = at.parentNode) if (fits(at)) return at;
    return null;
  }
  matches(selector) { return matcher(selector)(this); }
  get isConnected() { return this.ownerDocument ? this.ownerDocument.body.contains(this) : false; }
  get nextElementSibling() {
    const all = (this.parentNode?.children ?? []).filter((one) => one instanceof FakeElement);
    return all[all.indexOf(this) + 1] ?? null;
  }
  get previousElementSibling() {
    const all = (this.parentNode?.children ?? []).filter((one) => one instanceof FakeElement);
    return all[all.indexOf(this) - 1] ?? null;
  }
  addEventListener(type, fn) {
    if (!this.listeners.has(type)) this.listeners.set(type, []);
    this.listeners.get(type).push(fn);
  }
  removeEventListener(type, fn) {
    const list = this.listeners.get(type) ?? [];
    const at = list.indexOf(fn);
    if (at >= 0) list.splice(at, 1);
  }
  /** Run this element's listeners; with `bubbles`, its ancestors' too, as focusin and click do in a page. */
  dispatch(type, event = {}, { bubbles = false } = {}) {
    const evt = { type, target: this, preventDefault() {}, stopPropagation() {}, ...event };
    for (let at = this; at instanceof FakeElement; at = bubbles ? at.parentNode : null) {
      evt.currentTarget = at;
      for (const fn of [...(at.listeners.get(type) ?? [])]) fn(evt);
    }
  }
  click() { if (!this.disabled) this.dispatch('click', {}, { bubbles: true }); }
  focus(options) {
    this.focusCalls += 1;
    this.focusOptions = options ?? null;
    if (this.ownerDocument) this.ownerDocument.activeElement = this;
    this.dispatch('focusin', {}, { bubbles: true });
  }
  scrollIntoView(options) {
    this.scrolledIntoView += 1;
    if (this.ownerDocument) this.ownerDocument.scrolls.push({ el: this, options: options ?? null });
  }
  /** Where the element is on screen: whatever the test's page says (`doc.rectOf`), or nowhere known. */
  getBoundingClientRect() { return this.ownerDocument?.rectOf?.(this) ?? null; }
  play() { this.playCalls += 1; return Promise.resolve(); }
  pause() { this.pauseCalls += 1; }
  /** Every element inside this one, in page order. */
  all() {
    const out = [];
    const walk = (node) => {
      if (!(node instanceof FakeElement)) return;
      out.push(node);
      for (const child of node.children) walk(child);
    };
    for (const child of this.children) walk(child);
    return out;
  }
  querySelector(selector) { const fits = matcher(selector); return this.all().find(fits) ?? null; }
  querySelectorAll(selector) { const fits = matcher(selector); return this.all().filter(fits); }
}

/**
 * A page: { doc, win, storage, body }. `doc.scrolls` lists every scrollIntoView the code asked for,
 * and every move of the whole page (`el: null`). A test may set `doc.rectOf` to say where an element is.
 */
export function fakePage() {
  const doc = { activeElement: null, scrolls: [] };
  doc.createElement = (tag) => new FakeElement(tag, doc);
  doc.createElementNS = (ns, tag) => new FakeElement(tag, doc, ns);
  doc.createTextNode = (text) => new FakeText(text);
  doc.body = doc.createElement('body');
  doc.getElementById = (id) => doc.body.all().find((el) => el.attrs.id === id) ?? null;
  doc.querySelector = (selector) => doc.body.querySelector(selector);
  doc.querySelectorAll = (selector) => doc.body.querySelectorAll(selector);
  const listeners = new Map();
  const win = {
    matchMedia: () => ({ matches: false }),
    scrollTo: () => { doc.scrolls.push({ el: null, options: 'window' }); },
    scrollBy: (options) => { doc.scrolls.push({ el: null, options: options ?? null }); },
    addEventListener: (type, fn) => { listeners.set(type, [...(listeners.get(type) ?? []), fn]); },
    removeEventListener: (type, fn) => { listeners.set(type, (listeners.get(type) ?? []).filter((one) => one !== fn)); },
  };
  doc.defaultView = win;
  const kept = new Map();
  const storage = { getItem: (key) => kept.get(key) ?? null, setItem: (key, value) => kept.set(key, String(value)), removeItem: (key) => kept.delete(key) };
  return { doc, win, storage, body: doc.body };
}

/** Every word a reader could be given by what is inside `root`: its text and every attribute value. */
export function everyWord(root) {
  const parts = [root.textContent];
  for (const el of [root, ...root.all()]) parts.push(...Object.values(el.attrs));
  return parts.join('\n');
}

/** True when the element, or something it stands in, is hidden from assistive technology. */
export const hiddenFromReaders = (el) => Boolean(el.closest('[aria-hidden="true"]'));
