// Leaving a worksheet (docs/LESSON_FORMAT_L3.md section 4.3). Back saves what is waiting first. If that
// cannot be done, Back never leaves: the child is told beside the button they pressed, with a way to try
// again and a separate button that leaves without saving (audit findings SITE-MATH-2 and SITE-MATH-3).
// Any change to an answer closes that message, so a choice to leave is never about newer work.
import { h, act } from './ui.js';

const LOST = 'If you leave now, they are lost.';
const WHY = {
  unsaved: `Your latest answers are not saved yet: the server cannot be reached. ${LOST}`,
  'other-screen': 'An answer was changed on another screen, so what you wrote here is not saved. If you leave now, what is here is lost and the other answer is kept.',
  saving: `Your latest answers are not saved yet. ${LOST}`,
  saved: 'Your work is saved now. You can go back.',
};

/**
 * @param {ReturnType<typeof import('./worksheet-save.js').draftSaver>} saver
 * @param {(questionId: string) => void} showQuestion brings a question that waits for the child's choice into view
 * @param {() => Promise<void>} go leaves the worksheet
 */
export function leaving(saver, showQuestion, go) {
  let state = 'saved';
  /** The Back button that was pressed, while the message beside it is open. */
  let pressed = null;
  // A plain line: a box of its own inside the panel would leave it no room on a phone with large text.
  const note = h('p', { id: 'worksheet-leave-note', tabindex: '-1' });
  const retry = h('button', { type: 'button', id: 'worksheet-leave-retry', onclick: (e) => act(e.currentTarget, null, async () => {
    await saver.flush();
    if (pressed) (saver.unsaved() ? note : pressed).focus();
  }) }, 'Try saving again');
  const question = h('button', { type: 'button', id: 'worksheet-leave-question', onclick: () => showQuestion(saver.asksAbout()) }, 'Show me that question');
  const anyway = h('button', { type: 'button', class: 'plain', id: 'worksheet-leave-anyway', onclick: (e) => act(e.currentTarget, null, leave) }, 'Leave without saving');
  const panel = h('div', { class: 'worksheet-note', id: 'worksheet-leave', role: 'group', 'aria-labelledby': 'worksheet-leave-note' }, note, h('p', { class: 'row' }, retry, question, anyway));

  async function leave() { saver.stop(); await go(); }
  function close() { pressed = null; panel.remove(); }
  function draw() {
    note.textContent = WHY[state];
    retry.hidden = state !== 'unsaved' && state !== 'saving';
    question.hidden = state !== 'other-screen';
    anyway.hidden = state === 'saved';
  }
  function openBeside(button) {
    pressed = button;
    draw();
    button.parentElement.after(panel);
    note.focus({ preventScroll: true });
    // Taller than the screen (a small phone with large text): its beginning is what must be seen.
    panel.scrollIntoView({ block: panel.offsetHeight > window.innerHeight ? 'start' : 'center' });
  }
  return {
    /** A Back button was pressed. */
    back: (e) => { const button = e.currentTarget; return act(button, null, async () => {
      close();
      await saver.flush();
      if (saver.unsaved()) openBeside(button); else await leave();
    }); },
    /** The child changed an answer. */
    edited: close,
    /** The saver's state changed; "saving" is passing, so an open message waits for what comes of it. */
    told(name) { state = name; if (pressed && name !== 'saving') draw(); },
  };
}
