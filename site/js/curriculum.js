// Lesson format part L4b (docs/LESSON_FORMAT_L4.md section 5): the parent's curriculum view.
//
// The lessons GEK has released, in the curriculum's own order, and under each one where every
// child of the family stands with it. From a lesson: read it (which is also where it is given to a
// child), print it, and see a child's work. Printing asks for nothing but a released lesson.
import { api, ApiError, isSuperseded } from './api.js';
import { h, when, act, explain } from './ui.js';
import { supersede } from './identity.js';
import { childWorkScreen } from './child-work.js';
import { printScreen } from './print-view.js';
import { showParentLesson } from './lessons.js';

const enc = encodeURIComponent;
const SUBJECT = { math: 'Math', ela: 'English Language Arts', science: 'Science', 'social-studies': 'Social Studies', spanish: 'Spanish', 'computer-science': 'Computer Science' };
const gradeName = (grade) => (grade === 0 ? 'Kindergarten' : `Grade ${grade}`);
const count = (n, one, many) => `${n} ${n === 1 ? one : many}`;
/** A lesson version as a button's spoken name says it, so that two Read buttons are not the same to a screen reader. */
const named = (lesson) => `${lesson.title}, version ${lesson.version}`;

/** The lessons as the reply orders them, cut into runs that share a grade, subject and map. */
function groupsOf(lessons) {
  const groups = [];
  for (const lesson of lessons) {
    const last = groups.at(-1);
    if (last && last.grade === lesson.grade && last.subject === lesson.subject && last.map === lesson.map) last.lessons.push(lesson);
    else groups.push({ grade: lesson.grade, subject: lesson.subject, map: lesson.map, lessons: [lesson] });
  }
  return groups;
}

/**
 * One line saying which places hold no lesson between `after` and `before`, or null when none are.
 * It says only that: a place may be empty because nothing was released there, a version was withdrawn, or its files could not be read.
 */
function gapLine(after, before) {
  const from = after + 1;
  const to = before - 1;
  if (to < from) return null; // also two versions of one lesson, which share a place
  return h('p', { class: 'muted curriculum-gap', 'data-from': String(from), 'data-to': String(to) },
    from === to ? `Lesson ${from} is not available.` : `Lessons ${from} to ${to} are not available.`);
}

/** How far a child has worked on a lesson they were given. */
function workWords(lesson, row) {
  if (row.tried === 0 && row.lastWorkedAt === null) return 'not started';
  const tried = `${row.tried} of ${count(lesson.questions, 'question', 'questions')} tried`;
  return row.lastWorkedAt === null ? tried : `${tried}, last worked ${when(row.lastWorkedAt)}`;
}

/** One child's line under a lesson. */
function childLine(lesson, child, row, seeWork) {
  if (!row) return lesson.withdrawn ? null : h('div', { class: 'curriculum-child muted', 'data-child': child.id, 'data-state': 'none' }, `${child.displayName}: not given.`);
  const state = lesson.withdrawn ? 'withdrawn' : row.state;
  const lead = { approved: `${child.displayName} has it`, stopped: `Stopped for ${child.displayName}`, withdrawn: `${child.displayName} had it; GEK withdrew this lesson` }[state];
  return h('div', { class: 'curriculum-child', 'data-child': child.id, 'data-state': state },
    h('span', {}, `${lead}: ${workWords(lesson, row)}.`),
    h('button', { class: 'plain small curriculum-work', 'data-child': child.id, 'aria-label': `See ${child.displayName}'s work on ${named(lesson)}`, onclick: (e) => seeWork(e.currentTarget, child, lesson) }, 'See their work'));
}

/** What a lesson builds on: the released lesson that teaches each standard, or the standard's code. */
function buildsOn(lesson, lessons) {
  if (lesson.prerequisites.length === 0) return null;
  const names = lesson.prerequisites.map((code) => {
    const taught = lessons.find((other) => other.standard === code && !other.withdrawn);
    return taught ? `${taught.title} (${SUBJECT[taught.subject] ?? taught.subject}, map ${taught.map}, lesson ${taught.position})` : `${code} (no lesson available)`;
  });
  return h('div', { class: 'muted curriculum-builds-on' }, `Builds on: ${names.join('; ')}.`);
}

/**
 * The card when the curriculum could not be fetched: it says so and offers to try again, and the
 * rest of the parent's screen is drawn as usual. It is never shown as an empty curriculum.
 */
function failedCard(render, err) {
  const error = h('p', { class: 'error', id: 'lesson-library-error', role: 'alert' }, `The curriculum could not be loaded. ${explain(err)}`);
  return h('section', { class: 'card', id: 'lesson-library-card', 'data-loaded': 'false' },
    h('h2', {}, 'Curriculum'), error,
    h('p', {}, h('button', { class: 'plain', id: 'curriculum-again', onclick: (e) => act(e.currentTarget, error, () => render()) }, 'Try again')));
}

export async function parentLessonsCard(render) {
  let reply;
  try {
    reply = await api('GET', '/api/parent/curriculum');
  } catch (err) {
    // A reply overtaken by a newer screen, and a sign-in that has ended, are for the page as a whole to deal with.
    if (isSuperseded(err) || (err instanceof ApiError && err.status === 401)) throw err;
    return failedCard(render, err);
  }
  const { children, lessons, unavailable } = reply;
  const error = h('p', { class: 'error', id: 'lesson-library-error', role: 'alert' });
  /**
   * A tap that leaves this screen. From the tap on, anything the page asked for earlier is out of
   * date (as opening a lesson always was). A lesson that is no longer there is said in plain
   * words: this list was drawn before GEK withdrew it, and stays as it is until drawn again.
   */
  const leave = (button, fn) => {
    supersede();
    return act(button, error, async () => {
      try {
        await fn();
      } catch (err) {
        if (!(err instanceof ApiError) || err.status !== 404) throw err;
        error.textContent = 'That lesson cannot be opened now; GEK may have withdrawn it. Reload this page to see the curriculum as it is now.';
      }
    });
  };
  const open = (lesson) => (e) => leave(e.currentTarget, () => showParentLesson(lesson, render));
  const seeWork = (button, child, lesson) => leave(button, () => childWorkScreen(child, lesson, render));
  const print = (lesson) => (e) => leave(e.currentTarget, () => printScreen(`/api/parent/lesson-library/${enc(lesson.lessonId)}/${lesson.version}/print`, render));

  const lessonRow = (lesson) => h('li', { 'data-lesson': lesson.lessonId, 'data-version': String(lesson.version), 'data-position': String(lesson.position), 'data-withdrawn': String(lesson.withdrawn) },
    h('div', { class: 'row spread' },
      h('span', {}, h('strong', {}, `Lesson ${lesson.position}: ${lesson.title}`), h('span', { class: 'muted' }, ` — ${lesson.standard}, ${count(lesson.questions, 'question', 'questions')}, version ${lesson.version}`)),
      lesson.withdrawn ? h('span', { class: 'muted curriculum-withdrawn' }, 'Withdrawn by GEK') : h('span', {},
        h('button', { class: 'plain small lesson-preview', 'aria-label': `Read ${named(lesson)}`, onclick: open(lesson) }, 'Read'),
        h('button', { class: 'plain small curriculum-print', 'aria-label': `Print ${named(lesson)}`, onclick: print(lesson) }, 'Print'))),
    buildsOn(lesson, lessons),
    children.map((child) => childLine(lesson, child, lesson.children.find((row) => row.childId === child.id), seeWork)));

  /** A map's lessons in order: runs of lessons, and between them a line for each run of places not released. */
  const mapBody = (g) => {
    const parts = [];
    let reached = 0;
    for (const lesson of g.lessons) {
      const gap = gapLine(reached, lesson.position);
      if (gap || parts.length === 0) parts.push(gap, h('ul', { class: 'list curriculum-lessons' }));
      parts.at(-1).append(lessonRow(lesson));
      reached = Math.max(reached, lesson.position);
    }
    return parts;
  };
  const group = (g) => h('div', { class: 'curriculum-group', 'data-grade': String(g.grade), 'data-subject': g.subject, 'data-map': String(g.map) },
    h('h3', {}, `${gradeName(g.grade)} ${SUBJECT[g.subject] ?? g.subject}, map ${g.map}`), mapBody(g));

  return h('section', { class: 'card', id: 'lesson-library-card', 'data-loaded': 'true' },
    h('h2', {}, 'Curriculum'),
    h('p', { class: 'muted' }, 'The lessons GEK has released, in the order they are meant to be taught. Read a lesson to see every question and its answer, then give a lesson to a child to work on their own screen. You can print any lesson here at any time, whether or not a child has it.'),
    lessons.length === 0 ? h('p', { class: 'muted', id: 'no-lesson-library' }, 'None yet.') : null,
    h('div', { id: 'lesson-library-list' }, groupsOf(lessons).map(group)),
    unavailable ? h('p', { class: 'muted', id: 'curriculum-unavailable' }, `${count(unavailable, 'lesson is', 'lessons are')} not shown because ${unavailable === 1 ? 'its' : 'their'} files could not be read. Tell GEK.`) : null,
    error,
  );
}
