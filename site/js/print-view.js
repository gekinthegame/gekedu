// Lesson format part L4a (docs/LESSON_FORMAT_L4.md section 3.3): the screen that shows a lesson's
// print pages and prints them. Used by the parent, the child and the operator; the server decides
// which pages each of them is sent.
//
// A page is shown in a frame of the application's own. The frame may not run script, so nothing
// in an author's page can act, whatever it holds. Print prints the frame alone.
import { api, checkpoint, isSuperseded } from './api.js';
import { h, show, act } from './ui.js';
import { printPage } from './print-page.js';
import { countUseIn } from './idle.js';

/** An empty page of the application's own. A srcdoc page is laid out in standards mode, as the author's pages are. */
const EMPTY = '<!doctype html><html><head><meta charset="utf-8"></head><body></body></html>';
const MOST_REFUSALS = 8;

function labelOf(page, pages) {
  if (page.kind === 'guide') return 'Parent guide (with the answers)';
  const sheets = pages.filter((p) => p.kind === 'student');
  return sheets.length === 1 ? 'Student sheet' : `Student sheet ${sheets.indexOf(page) + 1}`;
}

/** A fresh frame holding nothing. It may not run script; it may open the print dialog. */
function emptyFrame() {
  const frame = h('iframe', { class: 'print-frame', id: 'print-frame', sandbox: 'allow-same-origin allow-modals', title: 'The page to print' });
  frame.srcdoc = EMPTY;
  return frame;
}

/**
 * Show the print pages at `url`. `back` returns to where the reader came from; if that place cannot
 * be drawn any more (the version was withdrawn meanwhile, say), the reader is told and Back then
 * goes `home`, which is the reader's first screen (audit finding of room message #506).
 * @param {string} url the role's own print address for one lesson version
 * @param {() => unknown} back
 * @param {() => unknown} [home]
 */
export async function printScreen(url, back, home = back) {
  const still = checkpoint();
  const data = await api('GET', url);
  still();
  const holder = h('div', { class: 'print-holder', id: 'print-holder' });
  const refusal = h('div', { class: 'error', id: 'print-refused', role: 'alert', hidden: true });
  const print = h('button', { id: 'print-button', disabled: true, onclick: () => holder.querySelector('iframe')?.contentWindow.print() }, 'Print');
  let chosen = -1;
  const leaveError = h('p', { class: 'error', id: 'print-back-error', role: 'alert' });
  let wayBack = back;
  const leave = (e) => act(e.currentTarget, leaveError, async () => {
    try {
      await wayBack();
    } catch (err) {
      if (isSuperseded(err) || wayBack === home) throw err;
      // The place this screen was opened from is gone. Say so, and let the next press go to the start.
      wayBack = home;
      leaveError.textContent = 'The lesson you came from cannot be opened now; it may have been withdrawn. Press Back again to go to the start.';
    }
  });
  const choices = data.pages.map((page, i) => h('button', { class: 'plain print-choice', 'data-path': page.path, 'data-kind': page.kind, 'aria-pressed': 'false', onclick: () => choose(i) }, labelOf(page, data.pages)));

  /** What the page could not be shown for, in words. */
  const refuse = (refused) => {
    holder.replaceChildren();
    refusal.replaceChildren(
      h('p', {}, 'This page cannot be shown here, so it cannot be printed from here. It holds something a print page may not have:'),
      h('ul', {}, refused.slice(0, MOST_REFUSALS).map((why) => h('li', {}, why)), refused.length > MOST_REFUSALS ? h('li', {}, `and ${refused.length - MOST_REFUSALS} more`) : null),
      h('p', {}, 'Nothing was left out to make it fit: a page is shown whole or not at all. Please tell GEK.'));
    refusal.hidden = false;
  };

  function choose(i) {
    chosen = i;
    choices.forEach((button, at) => button.setAttribute('aria-pressed', String(at === i)));
    print.disabled = true;
    refusal.hidden = true;
    const frame = emptyFrame();
    frame.addEventListener('load', () => {
      if (chosen !== i || !frame.isConnected) return;
      const doc = frame.contentDocument;
      const page = printPage(data.pages[i].html, data.styles, doc);
      if (page.refused.length > 0) { refuse(page.refused); return; }
      page.put();
      countUseIn(doc);   // what happens inside a frame is not seen outside it
      const fit = () => { frame.style.height = `${doc.documentElement.scrollHeight}px`; };
      new ResizeObserver(fit).observe(doc.body);
      fit();
      frame.dataset.shown = data.pages[i].path;
      print.disabled = false;
    }, { once: true });
    holder.replaceChildren(frame);
  }

  show(h('div', { class: 'print-view', id: 'print-view' },
    h('div', { class: 'row spread' }, h('h1', { id: 'print-title' }, data.title), h('button', { class: 'plain', id: 'print-back', onclick: leave }, 'Back')),
    h('p', { class: 'muted', id: 'print-about' }, `Version ${data.version}. These pages are shown as their author laid them out. Press Print here to print the page below; the browser’s own print command would print this screen instead.`),
    h('div', { class: 'row print-bar', id: 'print-bar' }, choices.length > 1 ? choices : null, print),
    leaveError,
    refusal,
    holder));
  window.scrollTo(0, 0);
  if (data.pages.length > 0) choose(0);
}
