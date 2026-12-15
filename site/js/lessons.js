// Lessons in the new format (docs/LESSON_FORMAT.md section 11).
//   Operator: lesson folders on this computer arrive as drafts. Read a draft's reading sheet,
//     release those exact files, withdraw a released version.
//   Parent: read the released lessons and their reading sheets, give a version to a child, who
//     can then open and answer its worksheet, and read that child's work (docs/LESSON_FORMAT_L3.md).
//   Both: see and print the lesson's print pages (docs/LESSON_FORMAT_L4.md).
import { api } from './api.js';
import { h, show, when, act } from './ui.js';
import { supersede } from './identity.js';
import { sheetView } from './sheet-view.js';
import { childWorkScreen } from './child-work.js';
import { printScreen } from './print-view.js';

const enc = encodeURIComponent;
const lessonUrl = (base, lesson) => `${base}/${enc(lesson.lessonId)}/${lesson.version}`;
const STATE = { draft: 'Draft (no family can see it)', released: 'Released (parents can read it)', withdrawn: 'Withdrawn' };
const BLOCKER = {
  recheck_needed: 'It was accepted by an earlier lesson checker. Put its folder back in content/lessons and start the server again, so it is checked again.',
  test_lessons_not_allowed: 'It is a test lesson with no theme, and this server does not allow test lessons.',
  games_not_available: 'It names a game. Lessons with a game cannot be released until games can draw a lesson’s questions.',
};
/**
 * A tap that opens one lesson. From the tap on, anything this page asked for earlier is out of
 * date, so a slower reply for a lesson opened before cannot replace this one (audit finding L2-I1).
 */
const opening = (error, fn) => (e) => { supersede(); return act(e.currentTarget, error, fn); };
const line = (lesson) => `${lesson.lessonId}, ${lesson.standard}, version ${lesson.version}`;

/**
 * One lesson version's reading sheet. `stateText` says what this version is; `actions` are the
 * cards under the sheet. `print` is { url, again }: where this reader's print pages are, and how
 * to draw this lesson afresh on the way back.
 */
function sheetScreen({ lesson, sheet, files }, render, stateText, actions, print) {
  // If this lesson cannot be drawn again on the way back from its print pages, Back goes to the list (`render`).
  const printError = h('p', { class: 'error', id: 'lesson-print-error', role: 'alert' });
  // Opening the print pages supersedes what this page asked for before, as opening a lesson does.
  const openPrint = (e) => { supersede(); return act(e.currentTarget, printError, () => printScreen(print.url, print.again, render)); };
  show(
    h('div', { class: 'row spread' }, h('h1', { id: 'lesson-title' }, lesson.title), h('button', { class: 'plain', id: 'lesson-back', onclick: () => render() }, 'Back')),
    h('p', { id: 'lesson-state' }, `${line(lesson)}. ${stateText}`),
    lesson.testLesson ? h('p', { class: 'muted', id: 'lesson-test' }, 'This is an invented test lesson. It exists to prove the library works.') : null,
    h('section', { class: 'card' },
      h('h2', {}, 'Reading sheet'),
      h('p', { class: 'muted' }, 'Every question a child could meet, with its answer rule and where it is used. The lesson checker accepted these files; it cannot tell whether the lesson teaches well. That is for a person to read here.'),
      sheetView(sheet),
      h('details', { id: 'lesson-sheet-plain' },
        h('summary', {}, 'The same sheet as plain text'),
        h('p', { class: 'muted' }, 'This is the sheet exactly as the lesson checker made it. It also holds what the view above leaves out: each answer box’s short code, the answer key as its author typed it, and each picture’s drawing numbers.'),
        h('pre', { class: 'sheet', id: 'lesson-sheet', tabindex: '0' }, sheet))),
    files ? h('section', { class: 'card' },
      h('h2', {}, 'Files'),
      h('p', { class: 'muted', id: 'lesson-identity' }, `Identity of these files: ${lesson.sha256}`),
      h('ul', { class: 'list', id: 'lesson-files' }, files.map((file) => h('li', {}, h('span', {}, file.path), h('span', { class: 'muted' }, ` ${file.bytes} bytes`)))),
      h('p', { class: 'muted' }, 'The checker holds the words and drawings of the print pages to the lesson.')) : null,
    h('section', { class: 'card', id: 'lesson-print-card' },
      h('h2', {}, 'Print pages'),
      h('p', { class: 'muted' }, 'The student sheet and the parent guide, as their author laid them out, to read on the screen or print. The guide holds the answers; it is never sent to a child.'),
      h('p', {}, h('button', { class: 'plain', id: 'lesson-print', onclick: openPrint }, 'See and print them')),
      printError),
    actions,
  );
}

export async function operatorLessonsCard(render) {
  const { lessons, importProblems } = await api('GET', '/api/operator/lessons');
  const error = h('p', { class: 'error', id: 'lessons-error', role: 'alert' });
  const showLesson = async (lesson) => {
    const data = await api('GET', lessonUrl('/api/operator/lessons', lesson));
    const problem = h('p', { class: 'error', id: 'lesson-error', role: 'alert' });
    const reason = h('input', { type: 'text', id: 'withdraw-lesson-reason', maxlength: '200', autocomplete: 'off' });
    const actions = [];
    if (data.lesson.state === 'draft') {
      actions.push(h('section', { class: 'card' },
        h('h2', {}, 'Release this version'),
        h('p', {}, 'Releasing lets every parent read this lesson. It reaches no child by itself: each parent chooses which of their own children may open it and answer its worksheet on the screen. A released version can never be changed; an edit needs a new version number.'),
        data.lesson.blockers.length ? h('ul', { class: 'problems', id: 'lesson-blockers' }, data.lesson.blockers.map((code) => h('li', {}, BLOCKER[code] ?? code))) : null,
        h('button', { id: 'release-lesson', disabled: data.lesson.blockers.length > 0, onclick: (ev) => act(ev.currentTarget, problem, async () => {
          // The exact files whose sheet was just shown are what gets released.
          await api('POST', `${lessonUrl('/api/operator/lessons', lesson)}/release`, { sha256: data.lesson.sha256 });
          await render();
        }) }, 'I have read the reading sheet. Release it.'),
        problem));
    }
    if (data.lesson.state === 'released') {
      actions.push(h('section', { class: 'card' },
        h('h2', {}, 'Withdraw this version'),
        h('p', { class: 'error' }, 'This cannot be undone. No parent will be able to read this version. To offer the lesson again, release a new version.'),
        h('label', { for: 'withdraw-lesson-reason' }, 'Reason'), reason,
        h('p', {}, h('button', { id: 'withdraw-lesson', onclick: (ev) => act(ev.currentTarget, problem, async () => {
          await api('POST', `${lessonUrl('/api/operator/lessons', lesson)}/withdraw`, { reason: reason.value });
          await render();
        }) }, 'Withdraw it')),
        problem));
    }
    sheetScreen(data, render, `${STATE[data.lesson.state]}.${data.lesson.state === 'withdrawn' ? ` Withdrawn ${when(data.lesson.withdrawnAt)}: ${data.lesson.withdrawnReason}` : ''}`, actions,
      { url: `${lessonUrl('/api/operator/lessons', lesson)}/print`, again: () => showLesson(lesson) });
  };
  const open = (lesson) => opening(error, () => showLesson(lesson));
  return h('section', { class: 'card', id: 'operator-lessons' },
    h('h2', {}, 'Lessons in the new format'),
    h('p', { class: 'muted' }, 'Lesson folders in content/lessons on this computer are checked each time the server starts. The ones the checker accepts arrive here as drafts. Nothing here says anything about any family.'),
    importProblems.length ? h('ul', { class: 'problems', id: 'lesson-import-problems' }, importProblems.map((p) => h('li', {}, p))) : null,
    lessons.length === 0 ? h('p', { class: 'muted', id: 'no-lessons' }, 'No lessons in the new format yet.') : null,
    h('ul', { class: 'list', id: 'lessons-list' }, lessons.map((lesson) => h('li', { 'data-lesson': lesson.lessonId, 'data-version': String(lesson.version), 'data-state': lesson.state },
      h('span', {}, h('strong', {}, lesson.title), h('span', { class: 'muted' }, ` — ${line(lesson)}. ${STATE[lesson.state]}.`),
        lesson.blockers.length ? h('span', { class: 'error' }, ' Cannot be released yet.') : null),
      h('button', { class: 'plain small lesson-open', onclick: open(lesson) }, lesson.state === 'draft' ? 'Review' : 'View')))),
    error,
  );
}

/** One child's line under a lesson: has it (Stop), had it stopped (Bring back), or a box to tick. */
function childLine(child, row, withdrawn, change, seeWork) {
  const path = (action) => `/api/parent/children/${enc(child.id)}/child-lessons/${enc(row.lessonId)}/${row.version}/${action}`;
  const button = (cls, action, label) => h('button', { class: `plain small ${cls}`, 'data-child': child.id, onclick: (e) => change(e.currentTarget, () => api('POST', path(action), {})) }, label);
  const work = h('button', { class: 'plain small child-lesson-work', 'data-child': child.id, onclick: (e) => seeWork(e.currentTarget, child) }, 'See their work');
  if (row.state === 'approved') return h('li', { 'data-child': child.id, 'data-state': 'approved' }, h('span', {}, `${child.displayName} has this lesson${withdrawn ? ', but cannot open it now.' : '.'}`), work, button('child-lesson-stop', 'stop', 'Stop'));
  return h('li', { 'data-child': child.id, 'data-state': 'stopped' }, h('span', {}, `Stopped for ${child.displayName}.`), work, withdrawn ? null : button('child-lesson-back', 'bring-back', 'Bring back'));
}

/**
 * The parent's card under a released lesson's reading sheet: give exactly this version to the
 * children ticked, and stop it or bring it back for a child who has it. `again` draws the lesson afresh.
 */
async function giveCard(lesson, again) {
  const [me, mine] = await Promise.all([api('GET', '/api/parent/me'), api('GET', '/api/parent/child-lessons')]);
  const rows = new Map(mine.lessons.filter((l) => l.lessonId === lesson.lessonId && l.version === lesson.version).map((l) => [l.childId, l]));
  const error = h('p', { class: 'error', id: 'give-lesson-error', role: 'alert' });
  const change = (button, fn) => act(button, error, async () => { await fn(); await again(); });
  // Opening a child's work supersedes what this page asked for before, as opening a lesson does.
  const seeWork = (button, child) => { supersede(); return act(button, error, () => childWorkScreen(child, lesson, again)); };
  const without = me.children.filter((k) => !rows.has(k.id));
  const boxes = without.map((k) => h('input', { type: 'checkbox', class: 'give-to', 'data-child': k.id, id: `give-to-${k.id}` }));
  const give = (e) => {
    const childIds = without.filter((k, i) => boxes[i].checked).map((k) => k.id);
    if (childIds.length === 0) { error.textContent = 'Tick at least one child first.'; return null; }
    // The identity is the one whose reading sheet is on this page.
    return change(e.currentTarget, () => api('POST', '/api/parent/child-lessons/give', { lessonId: lesson.lessonId, version: lesson.version, sha256: lesson.sha256, childIds }));
  };
  return h('section', { class: 'card', id: 'give-lesson' },
    h('h2', {}, 'Give this lesson to a child'),
    h('p', {}, 'A child you give it to can open this lesson on their own screen: the teaching, the worked examples and the practice questions. They answer each question on the screen and are told whether it is right, never what the answer is. Every answer they have checked is kept for you to read here. The answers on this page are never sent to a child.'),
    me.children.length === 0 ? h('p', { class: 'muted', id: 'give-no-children' }, 'Add a child first.') : null,
    rows.size ? h('ul', { class: 'list', id: 'child-lesson-list' }, me.children.filter((k) => rows.has(k.id)).map((k) => childLine(k, rows.get(k.id), rows.get(k.id).withdrawn, change, seeWork))) : null,
    without.length ? [
      h('div', { class: 'child-picker' }, without.map((k, i) => h('label', { for: `give-to-${k.id}` }, boxes[i], k.displayName))),
      h('p', {}, h('button', { id: 'give-lesson-button', onclick: give }, 'I have read it. Give it to the children I ticked.')),
    ] : null,
    error);
}

export async function parentLessonsCard(render) {
  const { lessons } = await api('GET', '/api/parent/lesson-library');
  const error = h('p', { class: 'error', id: 'lesson-library-error', role: 'alert' });
  const showLesson = async (lesson) => {
    const data = await api('GET', lessonUrl('/api/parent/lesson-library', lesson));
    const card = await giveCard(data.lesson, () => showLesson(lesson));
    sheetScreen(data, render, 'Released.', [card], { url: `${lessonUrl('/api/parent/lesson-library', lesson)}/print`, again: () => showLesson(lesson) });
  };
  const open = (lesson) => opening(error, () => showLesson(lesson));
  return h('section', { class: 'card', id: 'lesson-library-card' },
    h('h2', {}, 'New lessons to read'),
    h('p', { class: 'muted' }, 'Lessons in the new format that GEK has released. You can read every question and its answer, then give a lesson to a child to work on their own screen.'),
    lessons.length === 0 ? h('p', { class: 'muted', id: 'no-lesson-library' }, 'None yet.') : null,
    h('ul', { class: 'list', id: 'lesson-library-list' }, lessons.map((lesson) => h('li', { 'data-lesson': lesson.lessonId, 'data-version': String(lesson.version) },
      h('span', {}, h('strong', {}, lesson.title), h('span', { class: 'muted' }, ` — ${line(lesson)}`)),
      h('button', { class: 'plain small lesson-preview', onclick: open(lesson) }, 'Read')))),
    error,
  );
}
