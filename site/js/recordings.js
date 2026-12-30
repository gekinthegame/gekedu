// Operator's Recordings panel for Format 2 lessons (docs/handoffs/claude-story-p2-operator-pack-ui-spec-v2/SPEC.md).
// Reads only the bounded operator summary and one-pack routes; sends only release/withdraw actions.
// Never plays recordings, never serves clips, never mutates local state optimistically after an action.
import { api, ApiError, isSuperseded } from './api.js';
import { h, when, act } from './ui.js';

const enc = encodeURIComponent;
const STATE_LABEL = { draft: 'Draft', released: 'Released', withdrawn: 'Withdrawn' };
const THREE_ACTS = 'Releasing a recording makes a voice available; releasing the lesson is done on this same screen, separately; a parent gives the lesson to a child. A recording can be released while its lesson is still a draft, and that releases nothing else.';
const RELEASE_COPY = 'Makes this recording available when the lesson is released and given to a child. It replaces the revision of this voice released until now for this story.';
const WITHDRAW_COPY = 'Stops new requests for this revision. Another voice may play, or the story goes on with captions.';

export const REFUSALS = {
  not_listened: 'Nobody has recorded listening to these recordings. Make a new revision with the listening record.',
  lesson_changed: "This lesson's files changed after these recordings were made. They need a new pack for the files as they are now.",
  media_unavailable: 'This server has nowhere to keep recordings.',
  pack_withdrawn: 'This revision was withdrawn. Make a new revision.',
  pack_changed: 'Someone else changed this at the same moment. Look again.',
  not_found: 'This pack is no longer here. Look again.',
  invalid_request: 'The page sent something this server did not accept. Load the page again.',
};

/** Exact plain-English refusal wording from SPEC Part A.5. */
export function refusalText(err) {
  if (err instanceof ApiError) {
    if (err.code === 'clip_missing') {
      const clipId = typeof err.data?.clipId === 'string' && err.data.clipId ? err.data.clipId : 'unknown';
      return `A recording has not arrived, or is not the one the pack names: ${clipId}.`;
    }
    if (Object.hasOwn(REFUSALS, err.code)) return REFUSALS[err.code];
  }
  return 'That did not work. Look again, and try once more.';
}

const packKey = (p) => `${p.lessonId}\0${p.version}\0${p.storyId}\0${p.voiceId}\0${p.revision}`;
const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;

function listUrl(lesson, cursor) {
  const params = new URLSearchParams();
  if (lesson) {
    params.set('lesson', lesson.lessonId);
    params.set('version', String(lesson.version));
  }
  if (cursor) params.set('cursor', cursor);
  const qs = params.toString();
  return qs ? `/api/operator/story-packs?${qs}` : '/api/operator/story-packs';
}

function onePackUrl(p) {
  const params = new URLSearchParams({
    lesson: p.lessonId,
    version: String(p.version),
    story: p.storyId,
    voice: p.voiceId,
    revision: String(p.revision),
  });
  return `/api/operator/story-packs/one?${params.toString()}`;
}

function sortPacks(packs) {
  return [...packs].sort((a, b) => {
    if (a.voiceId !== b.voiceId) return a.voiceId.localeCompare(b.voiceId);
    return b.revision - a.revision;
  });
}

function releaseBlocker(pack, opened, lessonState) {
  if (!pack.forThisIdentity) return 'Made for earlier files of this lesson.';
  if (lessonState === 'withdrawn') return 'This lesson version was withdrawn.';
  if (!pack.listenedBy || !pack.listenedOn) return 'Nobody has recorded listening to this. It cannot be released.';
  if (!opened) return 'Open this pack first to check whether its recordings have arrived.';
  if (!opened.store?.available) return 'This server has nowhere to keep recordings.';
  if (opened.store.missingCount > 0) return `${opened.store.missingCount} of ${pack.clipCount} have not arrived.`;
  return null;
}

function renderOpenedDetails(pack, opened, lessonState, onAction) {
  const store = opened.store;
  let arrivalLine;
  if (!store?.available) {
    arrivalLine = h('p', { class: 'error recording-store-status' }, 'This server has nowhere to keep recordings');
  } else if (store.missingCount === 0) {
    arrivalLine = h('p', { class: 'ok recording-store-status' },
      pack.clipCount === 1 ? 'All 1 recording is here' : `All ${pack.clipCount} recordings are here`);
  } else {
    const missing = Array.isArray(store.missing) ? store.missing : [];
    arrivalLine = h('p', { class: 'error recording-store-status' },
      `${store.missingCount} of ${pack.clipCount} have not arrived${missing.length ? `: ${missing.join(', ')}` : ''}`);
  }

  const blocker = pack.state === 'draft' ? releaseBlocker(pack, opened, lessonState) : null;
  const controls = [];
  if (pack.state === 'draft') {
    controls.push(h('div', { class: 'recording-action' },
      h('button', {
        class: 'small recording-release',
        disabled: Boolean(blocker),
        onclick: (e) => onAction(e.currentTarget, 'release', pack),
      }, 'Release'),
      h('p', { class: 'muted' }, RELEASE_COPY),
      blocker ? h('p', { class: 'error recording-release-reason' }, blocker) : null));
  }
  if (pack.state === 'draft' || pack.state === 'released') {
    controls.push(h('div', { class: 'recording-action' },
      h('button', {
        class: 'plain small recording-withdraw',
        onclick: (e) => onAction(e.currentTarget, 'withdraw', pack),
      }, 'Withdraw'),
      h('p', { class: 'muted' }, WITHDRAW_COPY)));
  }

  return h('div', { class: 'recording-details', 'data-pack': packKey(pack) }, arrivalLine, controls);
}

function renderPackItem(pack, { opened, lessonState, earlier, onOpen, onAction }) {
  const listened = pack.listenedBy && pack.listenedOn
    ? `Listened to by ${pack.listenedBy} on ${pack.listenedOn}`
    : 'Nobody has recorded listening to this. It cannot be released.';
  const times = [`Taken in ${when(pack.ingestedAt)}`];
  if (pack.releasedAt) times.push(`Released ${when(pack.releasedAt)}`);
  if (pack.withdrawnAt) times.push(`Withdrawn ${when(pack.withdrawnAt)}`);

  return h('li', {
    class: 'recording-pack',
    'data-story': pack.storyId,
    'data-voice': pack.voiceId,
    'data-revision': String(pack.revision),
    'data-state': pack.state,
  },
  h('div', { class: 'recording-summary' },
    h('p', {},
      h('strong', {}, `${pack.displayName} (${pack.voiceId}), revision ${pack.revision}`),
      ' — ',
      h('span', { class: 'recording-state' }, STATE_LABEL[pack.state] ?? pack.state)),
    earlier && pack.identity ? h('p', { class: 'muted' }, `For earlier files: ${String(pack.identity).slice(0, 12)}…`) : null,
    h('p', { class: 'muted' }, `${plural(pack.clipCount, 'recording', 'recordings')} · ${listened}`),
    h('p', { class: 'muted' }, times.join(' · ')),
    !opened ? h('p', { class: 'muted recording-unchecked' }, 'Not checked yet') : null),
  h('div', { class: 'recording-controls' },
    h('button', {
      class: 'plain small recording-open',
      onclick: (e) => onOpen(e.currentTarget, pack),
    }, opened ? 'Check again' : 'Open')),
  opened ? renderOpenedDetails(pack, opened, lessonState, onAction) : null);
}

/**
 * Operator home sub-list of recording import problems (placed beneath #lesson-import-problems).
 * Calls the bounded summary list once (no clip list, no clip store touches).
 */
export async function recordingImportProblems() {
  let problems = [];
  let loadError = null;
  try {
    const res = await api('GET', listUrl(null, null));
    problems = Array.isArray(res?.importProblems) ? res.importProblems : [];
  } catch (err) {
    if (isSuperseded(err)) return null;
    loadError = refusalText(err);
  }
  if (!problems.length && !loadError) return null;
  return h('div', { id: 'recording-import-section' },
    h('h3', {}, 'Recording problems'),
    loadError
      ? h('p', { class: 'error', id: 'recording-import-error', role: 'alert' }, loadError)
      : h('ul', { class: 'problems', id: 'recording-import-problems' },
        problems.map((p) => h('li', {}, `${p.file}: ${p.problem}`))));
}

/**
 * Build the "Recordings" card for one Format 2 lesson version on the operator's lesson screen.
 * Only summaries are fetched initially (<= 50/page); clip presence is checked per pack on Open.
 */
export async function recordingsCard(lesson) {
  const card = h('section', { class: 'card', id: 'lesson-recordings' });
  const status = h('p', { class: 'error', id: 'recordings-error', role: 'alert' });
  const body = h('div', { id: 'recordings-body' });

  let summaries = [];
  let nextCursor = null;
  let openedMap = new Map();
  let gen = 0;

  async function reloadAll(keepAlert = '') {
    const mine = ++gen;
    // Only fetch the first page on initial load/reload (<= 50 summaries); operator can page forward explicitly.
    const page = await api('GET', listUrl(lesson, null));
    if (mine !== gen) return;
    summaries = Array.isArray(page?.packs) ? page.packs : [];
    nextCursor = typeof page?.next === 'string' && page.next ? page.next : null;
    openedMap = new Map();
    status.textContent = keepAlert || '';
    draw();
  }

  async function loadMore(button) {
    if (!nextCursor) return;
    const cursor = nextCursor;
    const mine = gen;
    await act(button, status, async () => {
      const page = await api('GET', listUrl(lesson, cursor));
      if (mine !== gen) return;
      if (Array.isArray(page?.packs)) {
        const seen = new Set(summaries.map(packKey));
        for (const p of page.packs) {
          if (!seen.has(packKey(p))) {
            summaries.push(p);
            seen.add(packKey(p));
          }
        }
      }
      nextCursor = typeof page?.next === 'string' && page.next ? page.next : null;
      draw();
    });
  }

  async function openPack(button, pack) {
    const mine = gen;
    status.textContent = '';
    button.disabled = true;
    try {
      const res = await api('GET', onePackUrl(pack));
      if (mine !== gen) return;
      openedMap.set(packKey(pack), res);
      draw();
    } catch (err) {
      if (isSuperseded(err)) return;
      const msg = refusalText(err);
      if (err instanceof ApiError && err.code === 'not_found') {
        try { await reloadAll(msg); } catch (reErr) { if (!isSuperseded(reErr)) status.textContent = msg; }
      } else {
        status.textContent = msg;
      }
    } finally {
      button.disabled = false;
    }
  }

  async function doAction(button, kind, pack) {
    status.textContent = '';
    button.disabled = true;
    const endpoint = `/api/operator/story-packs/${enc(kind)}`;
    const payload = {
      lessonId: pack.lessonId,
      version: pack.version,
      storyId: pack.storyId,
      voiceId: pack.voiceId,
      revision: pack.revision,
    };
    try {
      await api('POST', endpoint, payload);
      // Always re-read from the server instead of mutating local state.
      await reloadAll('');
    } catch (err) {
      if (isSuperseded(err)) return;
      const msg = refusalText(err);
      if (err instanceof ApiError && (err.code === 'pack_changed' || err.code === 'not_found' || err.code === 'pack_withdrawn')) {
        try { await reloadAll(msg); } catch (reErr) { if (!isSuperseded(reErr)) status.textContent = msg; }
      } else {
        status.textContent = msg;
      }
    } finally {
      button.disabled = false;
    }
  }

  function draw() {
    const stories = Array.isArray(lesson.stories) ? lesson.stories : [];
    const currentStoryIds = new Set(stories.map((s) => s.storyId));
    const currentPacks = summaries.filter((p) => p.forThisIdentity);
    const earlierPacks = summaries.filter((p) => !p.forThisIdentity);
    const emptyText = nextCursor ? 'No recording on this page' : 'No recording yet';

    const sections = [];
    for (const st of stories) {
      const groupPacks = sortPacks(currentPacks.filter((p) => p.storyId === st.storyId));
      sections.push(h('div', { class: 'recording-story', 'data-story': st.storyId },
        h('h3', {}, st.title || st.storyId),
        groupPacks.length
          ? h('ul', { class: 'list' }, groupPacks.map((p) => renderPackItem(p, {
            opened: openedMap.get(packKey(p)) ?? null,
            lessonState: lesson.state,
            earlier: false,
            onOpen: openPack,
            onAction: doAction,
          })))
          : h('p', { class: 'muted recording-empty' }, emptyText)));
    }

    const otherCurrent = sortPacks(currentPacks.filter((p) => !currentStoryIds.has(p.storyId)));
    if (otherCurrent.length) {
      sections.push(h('div', { class: 'recording-story', 'data-story': '__other__' },
        h('h3', {}, 'Other recordings for these files'),
        h('ul', { class: 'list' }, otherCurrent.map((p) => renderPackItem(p, {
          opened: openedMap.get(packKey(p)) ?? null,
          lessonState: lesson.state,
          earlier: false,
          onOpen: openPack,
          onAction: doAction,
        })))));
    }

    if (earlierPacks.length) {
      sections.push(h('div', { class: 'recording-earlier', id: 'recordings-earlier' },
        h('h3', {}, 'Recordings for earlier files of this lesson'),
        h('ul', { class: 'list' }, sortPacks(earlierPacks).map((p) => renderPackItem(p, {
          opened: openedMap.get(packKey(p)) ?? null,
          lessonState: lesson.state,
          earlier: true,
          onOpen: openPack,
          onAction: doAction,
        })))));
    }

    if (nextCursor) {
      sections.push(h('p', {}, h('button', {
        class: 'plain small',
        id: 'recordings-load-more',
        onclick: (e) => loadMore(e.currentTarget),
      }, 'Load more recordings')));
    }

    body.replaceChildren(...sections.filter(Boolean));
  }

  card.append(
    h('h2', {}, 'Recordings'),
    h('p', { class: 'muted', id: 'recordings-three-acts' }, THREE_ACTS),
    status,
    body,
  );

  try {
    await reloadAll('');
  } catch (err) {
    if (!isSuperseded(err)) status.textContent = refusalText(err);
  }
  return card;
}
