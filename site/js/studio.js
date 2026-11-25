// The parent's side of Phase 2a: review a lesson draft and approve or retire it, and inspect what
// the student actually did (every answer, and the dated activity log).
import { api } from './api.js';
import { h, show, when, act } from './ui.js';
import { picture } from './lesson.js';

const enc = encodeURIComponent;
const STATE_TEXT = { draft: 'Draft (the student cannot see it)', approved: 'Approved', retired: 'Retired' };

// ---- lessons: list, preview, approve, retire ----------------------------------------------------
export async function lessonsCard(render) {
  const { packs, importProblems } = await api('GET', '/api/parent/packs');
  const error = h('p', { class: 'error', id: 'packs-error', role: 'alert' });
  return h('section', { class: 'card', id: 'lessons-card' },
    h('h2', {}, 'Lessons'),
    importProblems.length ? h('ul', { class: 'problems', id: 'import-problems' }, importProblems.map((p) => h('li', {}, p))) : null,
    packs.length === 0 ? h('p', { class: 'muted', id: 'no-packs' }, 'No lessons yet.') : null,
    h('ul', { class: 'list', id: 'pack-list' }, packs.map((pack) => h('li', { 'data-pack': pack.packId, 'data-version': String(pack.version), 'data-state': pack.state },
      h('span', {}, h('strong', {}, pack.title), h('span', { class: 'muted' }, ` — ${pack.standard}, version ${pack.version}. ${STATE_TEXT[pack.state]}.`),
        pack.problems.length ? h('span', { class: 'error' }, ` ${pack.problems.length} problem${pack.problems.length === 1 ? '' : 's'}.`) : null),
      h('span', { class: 'row' },
        h('button', { class: 'plain small pack-preview', onclick: (e) => act(e.currentTarget, error, () => previewScreen(pack.packId, pack.version, render)) }, pack.state === 'draft' ? 'Review' : 'View'),
        pack.state === 'approved' ? h('button', { class: 'plain small pack-retire', onclick: (e) => act(e.currentTarget, error, async () => {
          await api('POST', `/api/parent/packs/${enc(pack.packId)}/${pack.version}/retire`, {});
          await render();
        }) }, 'Retire') : null),
    ))),
    error,
  );
}

function previewItem(item, n) {
  const answer = item.type === 'choice' ? item.options[item.answer.index] : item.type === 'number-entry' ? String(item.answer.equals) : null;
  return h('li', { class: 'preview-item' },
    h('p', {}, h('strong', {}, `${n}. ${item.prompt}`), item.generated ? h('span', { class: 'muted' }, ' (sample; the numbers change each time)') : null),
    item.text ? h('div', { class: 'explain' }, item.text.split('\n').map((line) => h('p', {}, line))) : null,
    // The same drawing the student sees, made by the same code, with its value stated for the parent.
    item.visual ? h('div', { class: 'preview-visual' }, picture(item.visual), h('p', { class: 'muted' }, `Picture: base-ten blocks showing ${item.visual.value}`)) : null,
    item.options ? h('p', {}, 'Choices: ', item.options.join('  |  ')) : null,
    answer !== null ? h('p', { class: 'ok' }, `Answer: ${answer}`) : null,
    item.hint ? h('p', { class: 'muted' }, `Hint after a wrong try: ${item.hint}`) : null,
    item.narration ? h('p', { class: 'muted' }, `Read aloud: ${item.narration}`) : null,
  );
}

async function previewScreen(packId, version, render) {
  const { pack, preview } = await api('GET', `/api/parent/packs/${enc(packId)}/${version}`);
  const error = h('p', { class: 'error', id: 'preview-error', role: 'alert' });
  show(
    h('div', { class: 'row spread' }, h('h1', { id: 'preview-title' }, pack.title), h('button', { class: 'plain', id: 'preview-back', onclick: () => render() }, 'Back')),
    h('p', { id: 'preview-state' }, `${pack.standard}, version ${pack.version}. ${STATE_TEXT[pack.state]}.`),
    pack.testPack ? h('p', { class: 'muted', id: 'preview-test-pack' }, 'This is a plain test lesson with no theme. It exists to prove the lesson works before the playful layer is added.') : null,
    pack.problems.length ? h('div', { class: 'card' }, h('h2', {}, 'Problems to fix before this can be approved'), h('ul', { class: 'problems', id: 'preview-problems' }, pack.problems.map((p) => h('li', {}, p)))) : null,
    preview ? Object.entries(preview).map(([stage, part]) => h('section', { class: 'card', 'data-preview-stage': stage },
      h('h2', {}, `${part.label}${part.passPercent ? ` (pass mark ${part.passPercent}% of first tries)` : ''}`),
      h('ol', { class: 'preview-list' }, part.items.map((item, i) => previewItem(item, i + 1))))) : null,
    pack.state === 'draft' ? h('section', { class: 'card' },
      h('h2', {}, 'Approve this lesson'),
      h('p', {}, 'Approving lets the student start it. The approved version can never be changed; an edit needs a new version number.'),
      h('button', { id: 'approve-pack', disabled: pack.problems.length > 0, onclick: (e) => act(e.currentTarget, error, async () => {
        // The exact text that was just shown is what gets approved.
        await api('POST', `/api/parent/packs/${enc(packId)}/${version}/approve`, { sha256: pack.sha256 });
        await render();
      }) }, 'I have read every screen. Approve it.')) : null,
    error,
  );
}

// ---- what the student did -----------------------------------------------------------------------
/** @param child { id, displayName } the child whose work is shown. */
export async function learningCard(render, child) {
  const data = await api('GET', `/api/parent/learning?child=${encodeURIComponent(child.id)}`);
  const error = h('p', { class: 'error', id: 'learning-error', role: 'alert' });
  if (data.lessons.length === 0) return null;
  const nextText = (l) => {
    if (l.action === 'resume') return l.open?.sessionId === l.sessionId ? `In the middle of ${l.stage}.` : `Set aside: ${l.stage}.`;
    if (l.action === 'start') return `Next: ${l.stage}.`;
    if (l.action === 'wait') return l.until ? `Nothing due until ${l.until}.` : 'Nothing due.';
    return 'Waiting on content: no approved version.';
  };
  // What was actually done, per step. A step that was never started is "not done": passing a
  // check makes the lesson optional, it does not mark any step as finished.
  const STEP = { learn: 'Learn', guided: 'Guided practice', practice: 'Practice' };
  const stepsText = (l) => (l.lesson?.steps ?? []).map((step) => `${STEP[step.stage]}: ${
    step.state === 'done' ? (step.timesDone > 1 ? `done ${step.timesDone} times` : 'done')
      : step.state === 'open' ? `in progress (${step.answers} answers)`
        : step.state === 'set-aside' ? `set aside (${step.answers} answers kept)${step.timesDone ? `, done ${step.timesDone === 1 ? 'once' : `${step.timesDone} times`} before` : ''}`
          : 'not done'}`).join('. ') + (l.lesson?.optional && !(l.lesson.steps ?? []).every((step) => step.timesDone > 0) ? '. A check was passed, so the remaining steps are optional. ' : '. ');
  const checkText = (l) => (l.check?.kind === 'mastery' ? `Checks started today: ${l.check.triesToday} of ${l.check.triesPerDay}. ` : '');
  return h('section', { class: 'card', id: 'learning-card', 'data-child': child.id },
    h('h2', {}, 'Learning record: ', h('span', { id: 'learning-child' }, child.displayName)),
    h('ul', { class: 'list', id: 'lesson-states' }, data.lessons.map((l) => h('li', { 'data-pack': l.packId },
      h('span', {}, h('strong', {}, l.title), h('span', { class: 'muted' }, ` — ${l.standard}`)),
      h('span', { class: 'lesson-steps muted' }, ' ', stepsText(l)),
      h('span', { class: 'lesson-state' },
        l.mastered ? `Mastered on ${l.masteredDay}. ` : `Mastery checks passed on ${l.passDays} of 2 days${l.passDayList.length ? ` (${l.passDayList.map((d) => d.day).join(', ')})` : ''}. `,
        l.review ? `Next review ${l.review.dueDay}. ` : '', checkText(l), nextText(l))))),
    h('h3', {}, 'Activity log'),
    data.activityLog.length === 0 ? h('p', { class: 'muted' }, 'Nothing yet.') : h('table', { id: 'activity-log' },
      h('thead', {}, h('tr', {}, ['Date', 'Lesson', 'What was done', 'Active minutes (estimate)', ''].map((t) => h('th', {}, t)))),
      h('tbody', {}, data.activityLog.map((e) => h('tr', { 'data-session': e.sessionId },
        h('td', {}, e.schoolDay), h('td', {}, e.title), h('td', {}, e.summary), h('td', {}, `about ${e.minutes}`),
        h('td', {}, h('button', { class: 'plain small show-attempts', onclick: (ev) => act(ev.currentTarget, error, () => attemptsScreen(e.sessionId, render, child)) }, 'Answers')))))),
    data.sessions.some((s) => s.status === 'in-progress') ? h('p', { class: 'muted', id: 'open-session' },
      'Unfinished: ', data.sessions.filter((s) => s.status === 'in-progress').map((s) => h('button', { class: 'plain small show-attempts', onclick: (ev) => act(ev.currentTarget, error, () => attemptsScreen(s.id, render, child)) }, `${s.stage}${s.setAside ? ', set aside' : ''} (${s.attempts} answers so far)`))) : null,
    error,
  );
}

async function attemptsScreen(sessionId, render, child) {
  const { session, attempts, items } = await api('GET', `/api/parent/learning/sessions/${sessionId}?child=${encodeURIComponent(child.id)}`);
  const scored = session.status === 'completed' && session.stage !== 'learn';
  show(
    h('div', { class: 'row spread' }, h('h1', { id: 'attempts-title' }, `${session.title}: ${session.stageLabel}`), h('button', { class: 'plain', id: 'attempts-back', onclick: () => render() }, 'Back')),
    h('p', { id: 'attempts-summary' },
      session.status === 'completed' ? `Completed on ${session.schoolDay}. ` : 'Not finished yet. ',
      scored ? `${session.firstTryCorrect} of ${session.required} right on the first try (${session.percent}%). ` : '',
      session.stage === 'mastery' && session.status === 'completed' ? (session.passed ? (session.counted ? 'Passed; counts as a mastery day.' : 'Passed, but another check had already counted that day.') : 'Not passed.') : '',
      ` Lesson version ${session.packVersion}.`),
    h('p', { class: 'muted' }, 'Every answer is listed in the order it arrived. Only the first try at each question counts toward the score.'),
    h('table', { id: 'attempts-table' },
      h('thead', {}, h('tr', {}, ['Question', 'Try', 'Answer given', 'Expected', 'Right?', 'Counts', 'Received'].map((t) => h('th', {}, t)))),
      h('tbody', {}, attempts.map((a) => h('tr', { 'data-item': a.itemId, 'data-try': String(a.tryNumber), 'data-correct': String(a.correct) },
        h('td', {}, a.prompt), h('td', {}, String(a.tryNumber)), h('td', {}, a.given), h('td', {}, a.expected ?? ''),
        h('td', { class: a.correct ? 'ok' : 'error' }, a.correct ? 'yes' : 'no'), h('td', {}, a.scoreBearing ? 'first try' : 'later try'), h('td', {}, when(a.receivedAt)))))),
    attempts.length < items.length ? h('p', { class: 'muted' }, `${items.length} questions in this sitting.`) : null,
  );
}
