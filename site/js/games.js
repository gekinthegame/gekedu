// Games (docs/LESSON_FORMAT_L5.md section 3).
//   Operator: game folders on this computer arrive as drafts. Play a draft to its end with a lesson
//     that names it, release those exact files, withdraw a released version, and offer a later
//     released version to a lesson that is already released.
//   Parent: choose which offered game version, or none, comes with a lesson for each child.
// A game holds no questions and no answers: the lesson supplies them and the server marks them.
import { api } from './api.js';
import { h, show, when, act } from './ui.js';
import { supersede } from './identity.js';

const enc = encodeURIComponent;
const gameUrl = (game) => `/api/operator/games/${enc(game.gameId)}/${game.version}`;
const lessonGamesUrl = (lesson) => `/api/operator/lessons/${enc(lesson.lessonId)}/${lesson.version}/games`;
const STATE = { draft: 'Draft (no family can choose it)', released: 'Released', withdrawn: 'Withdrawn' };
const BLOCKER = {
  recheck_needed: 'It was accepted by an earlier game checker. Put its folder back in content/games and start the server again, so it is checked again.',
  game_not_played: 'Nobody has played these exact files to the end with a lesson on this computer yet.',
};
// The version leads, so two versions with one title can be told apart where a narrow screen cuts the line.
const named = (game) => `Version ${game.version}: ${game.title}`;
const sameGame = (a, b) => Boolean(a && b) && a.gameId === b.gameId && a.version === b.version;

/** Where a signed-in parent or operator plays one game version with one lesson version. */
export function playLink(role, game, lesson, mode, stage) {
  const draft = role === 'operator' && game.state === 'draft' ? '&draft=1' : '';
  return `/play.html?role=${role}${draft}&b=${enc(`${game.gameId}.${game.version}`)}&lessonId=${enc(lesson.lessonId)}&lessonVersion=${lesson.version}${stage ? `&stage=${enc(stage)}` : ''}&mode=${mode}`;
}
/**
 * Play links for every practice stage of the lesson, each in both modes: a child can play each
 * stage, so an adult can too. A check is never played here. `lesson.stages` is missing only where
 * the server could not read the lesson; then one pair of links plays its first stage.
 */
function playLinks(role, game, lesson) {
  const stages = lesson.stages?.length ? lesson.stages : [null];
  const link = (stage, mode) => h('a', { class: 'game-play', 'data-mode': mode, 'data-stage': stage?.name ?? '', href: playLink(role, game, lesson, mode, stage?.name) },
    `Play${stage ? ` ${stage.name}` : ''}${mode === 'calm' ? ' in Calm mode' : ''}`);
  return h('ul', { class: 'list game-stages' }, stages.map((stage) => h('li', { 'data-stage': stage?.name ?? '' },
    stage ? h('span', {}, `Practice stage ${stage.name}`, h('span', { class: 'muted' }, ` — parts: ${stage.roles.join(', ')}`)) : null,
    h('span', { class: 'row' }, link(stage, 'fast'), link(stage, 'calm')))));
}

/** The lessons a game version can be played with: the ones that name this game and are not withdrawn. */
function playCard(game, lessons) {
  const mine = lessons.filter((lesson) => lesson.game?.gameId === game.gameId && lesson.state !== 'withdrawn');
  return h('section', { class: 'card', id: 'game-play-card' },
    h('h2', {}, 'Play it with a lesson'),
    h('p', { class: 'muted' }, 'A game shows the questions of the lesson it is played with, one practice stage at a time. A child can play every stage, so play each one. Playing here is a preview: it counts for no child and reaches no family. Calm mode has no clock and no motion.'),
    mine.length === 0 ? h('p', { class: 'muted', id: 'game-no-lessons' }, 'No lesson on this computer names this game yet.') : null,
    h('ul', { class: 'list', id: 'game-lessons' }, mine.map((lesson) => h('li', { 'data-lesson': lesson.lessonId, 'data-version': String(lesson.version) },
      h('span', {}, h('strong', {}, lesson.title), h('span', { class: 'muted' }, ` — ${lesson.lessonId}, version ${lesson.version}`)),
      playLinks('operator', game, lesson)))));
}

function releaseCard(game, render) {
  const problem = h('p', { class: 'error', id: 'game-error', role: 'alert' });
  const played = h('input', { type: 'checkbox', id: 'game-played' });
  const release = (ev) => act(ev.currentTarget, problem, async () => {
    if (!played.checked) { problem.textContent = 'Tick the box first, if you played it to its end.'; return; }
    // The exact files that were played are what gets released.
    await api('POST', `${gameUrl(game)}/release`, { manifestSha256: game.manifestSha256, played: true });
    await render();
  });
  return h('section', { class: 'card' },
    h('h2', {}, 'Release this version'),
    h('p', {}, 'Releasing lets a lesson that names this game be released with it, and lets parents choose it for a child. A released version can never be changed; a new game needs a new version number.'),
    game.blockers.length ? h('ul', { class: 'problems', id: 'game-blockers' }, game.blockers.map((code) => h('li', {}, BLOCKER[code] ?? code))) : null,
    h('label', { for: 'game-played' }, played, ' I played this version to its end myself.'),
    h('p', {}, h('button', { id: 'release-game', disabled: game.blockers.length > 0, onclick: release }, 'Release it')),
    problem);
}

function withdrawCard(game, render) {
  const problem = h('p', { class: 'error', id: 'game-error', role: 'alert' });
  const reason = h('input', { type: 'text', id: 'withdraw-game-reason', maxlength: '200', autocomplete: 'off' });
  const withdraw = (ev) => act(ev.currentTarget, problem, async () => {
    await api('POST', `${gameUrl(game)}/withdraw`, { reason: reason.value });
    await render();
  });
  return h('section', { class: 'card' },
    h('h2', {}, 'Withdraw this version'),
    h('p', { class: 'error' }, 'This cannot be undone. Nobody will be able to choose this version or begin with it. It changes no lesson and no child’s work.'),
    h('label', { for: 'withdraw-game-reason' }, 'Reason'), reason,
    h('p', {}, h('button', { id: 'withdraw-game', onclick: withdraw }, 'Withdraw it')),
    problem);
}

async function gameScreen(shown, lessons, render) {
  const { game, files } = await api('GET', gameUrl(shown));
  const withdrawn = game.state === 'withdrawn' ? ` Withdrawn ${when(game.withdrawnAt)}: ${game.withdrawnReason}` : '';
  show(
    h('div', { class: 'row spread' }, h('h1', { id: 'game-title' }, game.title), h('button', { class: 'plain', id: 'game-back', onclick: () => render() }, 'Back')),
    h('p', { id: 'game-state' }, `${game.gameId}, version ${game.version}. ${STATE[game.state]}.${withdrawn}`),
    h('section', { class: 'card' },
      h('h2', {}, 'What it can show'),
      h('p', { id: 'game-item-types' }, `Question kinds: ${game.itemTypes.join(', ')}.`),
      h('p', { id: 'game-roles' }, `Parts of a practice stage it can play: ${game.roles.join(', ')}.`),
      game.notes.length ? h('ul', { class: 'problems', id: 'game-notes' }, game.notes.map((note) => h('li', {}, note))) : null),
    game.state === 'withdrawn' ? null : playCard(game, lessons),
    h('section', { class: 'card' },
      h('h2', {}, 'Files'),
      h('p', { class: 'muted', id: 'game-identity' }, `Identity of these files: ${game.manifestSha256}`),
      h('ul', { class: 'list', id: 'game-files' }, files.map((file) => h('li', {}, h('span', {}, file.path), h('span', { class: 'muted' }, ` ${file.bytes} bytes`))))),
    game.state === 'draft' ? releaseCard(game, render) : null,
    game.state === 'released' ? withdrawCard(game, render) : null,
  );
}

/** The operator's list of game versions on this computer. */
export async function operatorGamesCard(render, loaded = api('GET', '/api/operator/lessons')) {
  const [{ games, importProblems }, { lessons }] = await Promise.all([api('GET', '/api/operator/games'), loaded]);
  const error = h('p', { class: 'error', id: 'games-error', role: 'alert' });
  // A tap that opens a game supersedes what this page asked for before, as opening a lesson does.
  const open = (game) => (e) => { supersede(); return act(e.currentTarget, error, () => gameScreen(game, lessons, render)); };
  return h('section', { class: 'card', id: 'operator-games' },
    h('h2', {}, 'Games'),
    h('p', { class: 'muted' }, 'Game folders in content/games on this computer are checked each time the server starts. The ones the checker accepts arrive here as drafts. A game reaches a child only through a released lesson that names it, and only when that child’s parent chooses it.'),
    importProblems.length ? h('ul', { class: 'problems', id: 'game-import-problems' }, importProblems.map((p) => h('li', {}, p))) : null,
    games.length === 0 ? h('p', { class: 'muted', id: 'no-games' }, 'No games yet.') : null,
    h('ul', { class: 'list', id: 'games-list' }, games.map((game) => h('li', { 'data-game': game.gameId, 'data-version': String(game.version), 'data-state': game.state },
      h('span', {}, h('strong', {}, named(game)), h('span', { class: 'muted' }, ` — ${game.gameId}. ${STATE[game.state]}.`),
        game.blockers.length ? h('span', { class: 'error' }, ' Cannot be released yet.') : null),
      h('button', { class: 'plain small game-open', onclick: open(game) }, game.state === 'draft' ? 'Review' : 'View')))),
    error);
}

/** One later version of the lesson's game that could be offered to parents. */
function offerLine(lesson, game, again, problem) {
  const played = h('input', { type: 'checkbox', class: 'offer-played', id: `offer-played-${game.version}` });
  const offer = (ev) => act(ev.currentTarget, problem, async () => {
    if (!played.checked) { problem.textContent = 'Tick the box first, if you played it to its end with this lesson.'; return; }
    await api('POST', lessonGamesUrl(lesson), { sha256: lesson.sha256, game: { gameId: game.gameId, version: game.version, manifestSha256: game.manifestSha256 }, played: true });
    await again();
  });
  return h('li', { 'data-version': String(game.version) },
    h('span', {}, named(game)), playLinks('operator', game, lesson),
    h('label', { for: `offer-played-${game.version}` }, played, ' I played it to its end with this lesson.'),
    h('button', { class: 'plain small offer-game', onclick: offer }, 'Offer it to parents'));
}

/**
 * The operator's card under a lesson that names a game: the version the lesson was made with, the
 * versions parents may choose, and later released versions that can be offered. `again` draws the lesson afresh.
 */
export async function lessonGamesCard(lesson, again) {
  if (!lesson.hasGame) return null;
  const [{ pin, games: offered }, { games: all }] = await Promise.all([api('GET', lessonGamesUrl(lesson)), api('GET', '/api/operator/games')]);
  const problem = h('p', { class: 'error', id: 'lesson-game-error', role: 'alert' });
  const pinned = all.find((game) => sameGame(game, pin));
  const later = lesson.state !== 'released' ? [] : all.filter((game) => game.gameId === pin.gameId && game.version > pin.version && game.state === 'released' && !offered.some((o) => o.version === game.version));
  return h('section', { class: 'card', id: 'lesson-games' },
    h('h2', {}, 'Game'),
    // The pin stays on show for good. The links go when either side is withdrawn: the server plays neither.
    h('div', { id: 'lesson-game-pin' }, h('p', {}, `This lesson was made with ${pin.gameId}, version ${pin.version}.`),
      lesson.state === 'withdrawn' ? h('p', { class: 'muted', id: 'lesson-game-no-play' }, 'This lesson is withdrawn, so its game cannot be played with it.') : null,
      pinned && pinned.state !== 'withdrawn' && lesson.state !== 'withdrawn' ? playLinks('operator', pinned, lesson) : null),
    h('p', { class: 'muted' }, 'The practice questions, the worksheet and the check stay the same whichever game version is used. Offering a later version changes no child’s game: each parent chooses.'),
    offered.length ? h('ul', { class: 'list', id: 'lesson-games-offered' }, offered.map((game) => h('li', { 'data-version': String(game.version), 'data-state': game.state },
      h('span', {}, named(game), h('span', { class: 'muted' }, ` — ${game.pinned ? 'made with the lesson' : `offered ${when(game.offeredAt)}`}. ${STATE[game.state]}.`))))) : null,
    later.length ? [h('h3', {}, 'Later versions you can offer'), h('ul', { class: 'list', id: 'lesson-games-later' }, later.map((game) => offerLine(lesson, game, again, problem)))] : null,
    problem);
}

const asValue = (game) => (game ? `${game.gameId} ${game.version}` : 'none');

/**
 * A parent's choice among the game versions offered for a lesson: one of them, or no game.
 * `current` is undefined when nothing was chosen yet; then the parent has to choose before going on.
 * Returns the control and `chosen()`: the game, null for no game, or undefined for no choice yet.
 */
export function gameChooser(lesson, id, current) {
  const options = [
    current === undefined ? h('option', { value: '' }, 'Choose…') : null,
    ...lesson.games.map((game) => h('option', { value: asValue(game), selected: sameGame(game, current) }, named(game))),
    current && !lesson.games.some((game) => sameGame(game, current)) ? h('option', { value: 'gone', selected: true, disabled: true }, `${named(current)} (no longer offered)`) : null,
    h('option', { value: 'none', selected: current === null }, 'No game'),
  ];
  const select = h('select', { id, class: 'game-choice' }, options);
  const chosen = () => {
    if (select.value === 'none') return null;
    const game = lesson.games.find((g) => asValue(g) === select.value);
    return game ? { gameId: game.gameId, version: game.version, manifestSha256: game.manifestSha256 } : undefined;
  };
  return { select, chosen };
}

/** For a parent: try each offered game version with this lesson before choosing. Nothing is kept for any child. */
export function parentPlayLines(lesson) {
  return h('ul', { class: 'list', id: 'lesson-games-try' }, lesson.games.map((game) => h('li', { 'data-version': String(game.version) },
    h('span', {}, named(game)), playLinks('parent', game, lesson))));
}

/**
 * In words that wrap: the game version saved for a child, and whether a newer one is offered now.
 * The saved version goes on until the parent changes it; nothing here changes it.
 */
export function savedGameLines(lesson, name, saved) {
  const newer = saved ? lesson.games.filter((game) => game.gameId === saved.gameId && game.version > saved.version).map((game) => game.version) : [];
  return [
    h('p', { class: 'game-saved' }, saved ? `${name} plays ${named(saved)}.` : `${name} plays no game with this lesson.`),
    newer.length ? h('p', { class: 'game-newer' }, `Version ${Math.max(...newer)} is offered now. ${name} keeps version ${saved.version} until you change it.`) : null,
  ];
}
