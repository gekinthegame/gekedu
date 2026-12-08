// The grown-ups' side of lessons (docs/FAMILY_TRACK_F2.md).
//   Operator: the library. Preview a draft, release that exact version, withdraw a released one.
//   Parent: the lessons the family has taken and the released library; approve a lesson for the
//     children chosen, stop it for a child, bring it back; and what each child actually did.
// A release reaches no child. Only a parent's approval does, child by child.
import { api, checkpoint } from './api.js';
import { h, show, when, act } from './ui.js';
import { picture } from './lesson.js';
import { uncountedSection } from './uncounted.js';

const enc = encodeURIComponent;
const short = (sha256) => sha256.slice(0, 12);
const lessonPath = (childId, pack, action) => `/api/parent/children/${enc(childId)}/lessons/${enc(pack.packId)}/${pack.version}/${action}`;

// Preview: every screen with its answer.
function previewItem(item, n) {
  const answer = item.type === 'choice' ? item.options[item.answer.index] : item.type === 'number-entry' ? String(item.answer.equals) : null;
  return h('li', { class: 'preview-item' },
    h('p', {}, h('strong', {}, `${n}. ${item.prompt}`), item.generated ? h('span', { class: 'muted' }, ' (sample; the numbers change each time)') : null),
    item.text ? h('div', { class: 'explain' }, item.text.split('\n').map((line) => h('p', {}, line))) : null,
    // The same drawing the student sees, made by the same code, with its value stated for the grown-up.
    item.visual ? h('div', { class: 'preview-visual' }, picture(item.visual), h('p', { class: 'muted' }, `Picture: base-ten blocks showing ${item.visual.value}`)) : null,
    item.options ? h('p', {}, 'Choices: ', item.options.join('  |  ')) : null,
    answer !== null ? h('p', { class: 'ok' }, `Answer: ${answer}`) : null,
    item.hint ? h('p', { class: 'muted' }, `Hint after a wrong try: ${item.hint}`) : null,
    item.narration ? h('p', { class: 'muted' }, `Read aloud: ${item.narration}`) : null,
  );
}
/** The preview screen. `stateText` says what this version is; `actions` are the cards under the screens. */
function previewScreen({ pack, preview }, render, stateText, actions = []) {
  show(
    h('div', { class: 'row spread' }, h('h1', { id: 'preview-title' }, pack.title), h('button', { class: 'plain', id: 'preview-back', onclick: () => render() }, 'Back')),
    h('p', { id: 'preview-state' }, `${pack.standard}, version ${pack.version}. ${stateText}`),
    pack.testPack ? h('p', { class: 'muted', id: 'preview-test-pack' }, 'This is a plain test lesson with no theme. It exists to prove the lesson works before the playful layer is added.') : null,
    pack.problems.length ? h('div', { class: 'card' }, h('h2', {}, 'Problems with this lesson'), h('ul', { class: 'problems', id: 'preview-problems' }, pack.problems.map((p) => h('li', {}, p)))) : null,
    preview ? Object.entries(preview).map(([stage, part]) => h('section', { class: 'card', 'data-preview-stage': stage },
      h('h2', {}, `${part.label}${part.passPercent ? ` (pass mark ${part.passPercent}% of first tries)` : ''}`),
      h('ol', { class: 'preview-list' }, part.items.map((item, i) => previewItem(item, i + 1))))) : null,
    actions,
  );
}

// Parent: approving, for the children chosen.
/** Tick boxes, one per child. Returns { node, chosen() }. A family with one child has it ticked. */
function childPicker(children, name) {
  const boxes = children.map((k) => h('input', { type: 'checkbox', class: 'approve-for', 'data-child': k.id, id: `${name}-${k.id}`, checked: children.length === 1 }));
  return {
    node: h('div', { class: 'child-picker' }, children.map((k, i) => h('label', { for: `${name}-${k.id}` }, boxes[i], k.displayName))),
    chosen: () => children.filter((k, i) => boxes[i].checked),
  };
}

/**
 * The last step before anything is approved: every child and every lesson, version, and the start
 * of its hash, listed. `items` is [{ pack, children }]. One press sends one request; pressing again
 * sends the same request, which the server applies once.
 */
function confirmApproval(items, render) {
  const error = h('p', { class: 'error', id: 'approve-error', role: 'alert' });
  const requestId = crypto.randomUUID();
  const pairs = items.flatMap(({ pack, children }) => children.map((k) => ({ pack, child: k })));
  show(
    h('div', { class: 'row spread' }, h('h1', { id: 'approve-title' }, 'Approve these lessons?'), h('button', { class: 'plain', id: 'approve-back', onclick: () => render() }, 'Back')),
    h('p', {}, 'Each child named here will be able to start the lesson beside their name. You can stop a lesson for a child later, and bring it back.'),
    h('ul', { class: 'list', id: 'approve-confirm' }, pairs.map(({ pack, child }) => h('li', { 'data-child': child.id, 'data-pack': pack.packId, 'data-version': String(pack.version) },
      h('span', {}, h('strong', {}, child.displayName), ': ', pack.title, h('span', { class: 'muted' }, ` — ${pack.standard}, version ${pack.version}, ${short(pack.sha256)}`))))),
    h('button', { id: 'approve-confirmed', onclick: (e) => act(e.currentTarget, error, async () => {
      await api('POST', '/api/parent/lessons/approve', {
        requestId, items: items.map(({ pack, children }) => ({ packId: pack.packId, version: pack.version, sha256: pack.sha256, childIds: children.map((k) => k.id) })),
      });
      await render();
    }) }, pairs.length === 1 ? 'I have read every screen. Approve it.' : `I have read every screen. Approve all ${pairs.length}.`),
    error,
  );
}

// Parent: the family's lessons, and the library.
export async function lessonsCard(render) {
  const [mine, library] = await Promise.all([api('GET', '/api/parent/packs'), api('GET', '/api/parent/library')]);
  const { children } = mine;
  const nameOf = Object.fromEntries(children.map((k) => [k.id, k.displayName]));
  const error = h('p', { class: 'error', id: 'packs-error', role: 'alert' });
  const sourceText = (pack) => (pack.source === 'library' ? 'From the library.' : 'From before the library.');
  const usable = (pack) => pack.state === 'approved' && !pack.withdrawn;
  const viewMine = (pack) => (e) => act(e.currentTarget, error, async () => previewScreen(
    await api('GET', `/api/parent/packs/${enc(pack.packId)}/${pack.version}`), render,
    `${sourceText(pack)}${pack.state === 'retired' ? ' Retired before the library.' : ''}${pack.withdrawn ? ` Withdrawn by GEK on ${when(pack.withdrawn.at)}: ${pack.withdrawn.reason}` : ''}`,
  ));
  const change = (childId, pack, action) => (e) => act(e.currentTarget, error, async () => { await api('POST', lessonPath(childId, pack, action), {}); await render(); });
  // One line per child: whether they have this version, and the one thing that can be done about it.
  const childLine = (pack, k) => h('li', { class: 'lesson-child', 'data-child': k.id, 'data-state': k.state },
    h('span', {}, h('strong', {}, nameOf[k.id]), ': ', k.state === 'approved' ? 'approved' : k.state === 'stopped' ? 'stopped' : 'not approved'),
    k.state === 'approved' ? h('button', { class: 'plain small lesson-stop', onclick: change(k.id, pack, 'stop') }, `Stop for ${nameOf[k.id]}`) : null,
    k.state === 'stopped' && usable(pack) ? h('button', { class: 'plain small lesson-bring-back', onclick: change(k.id, pack, 'bring-back') }, `Bring back for ${nameOf[k.id]}`) : null,
    k.state === 'none' && usable(pack) ? h('button', { class: 'plain small lesson-approve', onclick: () => confirmApproval([{ pack, children: [{ id: k.id, displayName: nameOf[k.id] }] }], render) }, `Approve for ${nameOf[k.id]}`) : null,
  );
  const mineList = h('ul', { class: 'lesson-list', id: 'pack-list' }, mine.packs.map((pack) => h('li', { 'data-pack': pack.packId, 'data-version': String(pack.version), 'data-state': pack.state, 'data-source': pack.source },
    h('div', { class: 'row spread' },
      h('span', {}, h('strong', {}, pack.title), h('span', { class: 'muted' }, ` — ${pack.standard}, version ${pack.version}. ${sourceText(pack)}`)),
      h('button', { class: 'plain small pack-preview', onclick: viewMine(pack) }, 'View')),
    pack.state === 'retired' ? h('p', { class: 'muted lesson-retired' }, 'Retired before the library. It stays in the record and cannot be approved again.') : null,
    pack.withdrawn ? h('p', { class: 'error lesson-withdrawn' }, `Withdrawn by GEK on ${when(pack.withdrawn.at)}: ${pack.withdrawn.reason} Work already started can be finished; nothing new can start.`) : null,
    pack.state === 'approved' ? h('ul', { class: 'list' }, pack.children.map((k) => childLine(pack, k))) : null,
  )));

  // The library: released versions the family has not taken. Tick lessons and children, then confirm.
  const offered = library.packs.filter((pack) => !pack.differentInFamily);
  const picks = offered.map((pack) => h('input', { type: 'checkbox', class: 'library-pick', 'data-pack': pack.packId, 'data-version': String(pack.version), id: `pick-${pack.packId}-${pack.version}` }));
  const picker = childPicker(children, 'library-child');
  const viewLibrary = (pack) => (e) => act(e.currentTarget, error, async () => {
    const data = await api('GET', `/api/parent/library/${enc(pack.packId)}/${pack.version}`);
    const forChildren = childPicker(children, 'preview-child');
    const problem = h('p', { class: 'error', id: 'preview-error', role: 'alert' });
    previewScreen(data, render, 'Released to the library. Not approved for any of your children.', [h('section', { class: 'card' },
      h('h2', {}, 'Approve this lesson'),
      h('p', {}, 'Choose who it is for. The approved version can never be changed; an edit arrives as a new version for you to look at.'),
      forChildren.node,
      h('button', { id: 'approve-pack', disabled: children.length === 0, onclick: () => {
        const chosen = forChildren.chosen();
        if (chosen.length === 0) { problem.textContent = 'Tick at least one child.'; return; }
        confirmApproval([{ pack: data.pack, children: chosen }], render);
      } }, 'Approve for the children ticked'),
      problem)]);
  });
  const libraryList = h('ul', { class: 'list', id: 'library-list' }, library.packs.map((pack) => h('li', { 'data-pack': pack.packId, 'data-version': String(pack.version), 'data-different': String(pack.differentInFamily) },
    h('label', { for: `pick-${pack.packId}-${pack.version}` }, pack.differentInFamily ? null : picks[offered.indexOf(pack)],
      h('strong', {}, pack.title), h('span', { class: 'muted' }, ` — ${pack.standard}, version ${pack.version}`)),
    pack.differentInFamily
      ? h('span', { class: 'muted library-different' }, 'You already have a different lesson under this number from before the library.')
      : h('button', { class: 'plain small library-preview', onclick: viewLibrary(pack) }, 'Preview'))));

  return h('div', { id: 'lessons' },
    h('section', { class: 'card', id: 'lessons-card' },
      h('h2', {}, "Your family's lessons"),
      mine.packs.length === 0 ? h('p', { class: 'muted', id: 'no-packs' }, 'No lessons yet. Lessons you approve from the library appear here.') : mineList,
      error),
    h('section', { class: 'card', id: 'library-card' },
      h('h2', {}, 'Library'),
      h('p', { class: 'muted' }, 'Lessons GEK has released. None reaches a child until you approve it for that child.'),
      library.packs.length === 0 ? h('p', { class: 'muted', id: 'no-library' }, 'Nothing new in the library.') : libraryList,
      offered.length && children.length ? h('div', { id: 'library-approve' },
        h('p', {}, 'Approve the lessons ticked above for:'), picker.node,
        h('button', { id: 'library-approve-button', onclick: () => {
          const chosenPacks = offered.filter((pack, i) => picks[i].checked);
          const chosenChildren = picker.chosen();
          if (chosenPacks.length === 0 || chosenChildren.length === 0) { error.textContent = 'Tick at least one lesson and one child.'; return; }
          confirmApproval(chosenPacks.map((pack) => ({ pack, children: chosenChildren })), render);
        } }, 'Approve these lessons')) : null,
      offered.length && children.length === 0 ? h('p', { class: 'muted' }, 'Add a child first; lessons are approved for a child.') : null),
  );
}

// Operator: the library.
const LIBRARY_STATE = {
  draft: 'Draft (no family can see it)', released: 'Released (parents can approve it for their children)', withdrawn: 'Withdrawn',
};
export async function operatorLibraryCard(render) {
  const { packs, importProblems } = await api('GET', '/api/operator/library');
  const error = h('p', { class: 'error', id: 'library-error', role: 'alert' });
  const open = (pack) => (e) => act(e.currentTarget, error, async () => {
    const data = await api('GET', `/api/operator/library/${enc(pack.packId)}/${pack.version}`);
    const problem = h('p', { class: 'error', id: 'preview-error', role: 'alert' });
    const reason = h('input', { type: 'text', id: 'withdraw-reason', maxlength: '200', autocomplete: 'off' });
    const actions = [];
    if (data.pack.state === 'draft') {
      actions.push(h('section', { class: 'card' },
        h('h2', {}, 'Release this version'),
        h('p', {}, 'Releasing makes it available to every family. It reaches no child until that child’s own parent approves it. A released version can never be changed; an edit needs a new version number.'),
        h('button', { id: 'release-pack', disabled: data.pack.problems.length > 0, onclick: (ev) => act(ev.currentTarget, problem, async () => {
          // The exact text that was just shown is what gets released.
          await api('POST', `/api/operator/library/${enc(pack.packId)}/${pack.version}/release`, { sha256: data.pack.sha256 });
          await render();
        }) }, 'I have read every screen. Release it.'),
        problem));
    }
    if (data.pack.state === 'released') {
      actions.push(h('section', { class: 'card' },
        h('h2', {}, 'Withdraw this version'),
        h('p', { class: 'error' }, 'This cannot be undone. No child anywhere will be able to start new work on this version, and no parent will be able to approve it or bring it back. Work already started can be finished. To offer the lesson again, release a new version.'),
        h('label', { for: 'withdraw-reason' }, 'Reason (parents will see this)'), reason,
        h('p', {}, h('button', { id: 'withdraw-pack', onclick: (ev) => act(ev.currentTarget, problem, async () => {
          await api('POST', `/api/operator/library/${enc(pack.packId)}/${pack.version}/withdraw`, { reason: reason.value });
          await render();
        }) }, 'Withdraw it')),
        problem));
    }
    previewScreen(data, render,
      `${LIBRARY_STATE[data.pack.state]}.${data.pack.state === 'withdrawn' ? ` Withdrawn ${when(data.pack.withdrawnAt)}: ${data.pack.withdrawnReason}` : ''}`, actions);
  });
  return h('section', { class: 'card', id: 'operator-library' },
    h('h2', {}, 'Lesson library'),
    h('p', { class: 'muted' }, 'Lesson files on this computer arrive here as drafts. The library shows nothing about any family: not who approved a lesson, nor how many.'),
    importProblems.length ? h('ul', { class: 'problems', id: 'import-problems' }, importProblems.map((p) => h('li', {}, p))) : null,
    packs.length === 0 ? h('p', { class: 'muted', id: 'no-library' }, 'No lessons yet.') : null,
    h('ul', { class: 'list', id: 'library-list' }, packs.map((pack) => h('li', { 'data-pack': pack.packId, 'data-version': String(pack.version), 'data-state': pack.state },
      h('span', {}, h('strong', {}, pack.title), h('span', { class: 'muted' }, ` — ${pack.standard}, version ${pack.version}. ${LIBRARY_STATE[pack.state]}.`),
        pack.problems.length ? h('span', { class: 'error' }, ` ${pack.problems.length} problem${pack.problems.length === 1 ? '' : 's'}.`) : null),
      h('button', { class: 'plain small library-open', onclick: open(pack) }, pack.state === 'draft' ? 'Review' : 'View')))),
    error,
  );
}

// What the student did.
/** @param child { id, displayName } the child whose work is shown. */
export async function learningCard(render, child) {
  const still = checkpoint();
  const [data, session] = await Promise.all([api('GET', `/api/parent/learning?child=${encodeURIComponent(child.id)}`), api('GET', '/api/session')]);
  const error = h('p', { class: 'error', id: 'learning-error', role: 'alert' });
  if (data.lessons.length === 0) return null;
  // Answers kept in this browser that the server did not count, for this family's child only.
  const notCounted = session.role === 'parent' && session.family ? await uncountedSection(`${session.family}.${child.id}`, render) : null;
  // Reading this browser's storage takes time; a sign-in change meanwhile ends this card (QB-I1).
  still();
  const nextText = (l) => {
    if (l.action === 'resume') return l.open?.sessionId === l.sessionId ? `In the middle of ${l.stage}.` : `Set aside: ${l.stage}.`;
    if (l.action === 'start') return `Next: ${l.stage}.`;
    if (l.action === 'wait') return l.until ? `Nothing due until ${l.until}.` : 'Nothing due.';
    return 'Nothing can be started: the lesson is stopped, retired or withdrawn for this child.';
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
    notCounted,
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
