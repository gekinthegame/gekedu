// Operator's Recordings panel for Format 2 lessons (docs/handoffs/claude-story-p2-operator-pack-ui-spec-v2/SPEC.md).
// Reads only the bounded operator summary and one-pack routes; sends only release/withdraw actions.
// Never plays recordings, never serves clips, never mutates local state optimistically after an action.
import { api, ApiError, isSuperseded } from './api.js';
import { h, when } from './ui.js';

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

/** Project only summary fields from a one-pack response so `clips` is never stored in summaries. */
function summaryFromPack(p, fallback = {}) {
  return {
    lessonId: p.lessonId ?? fallback.lessonId,
    version: p.version ?? fallback.version,
    identity: p.identity ?? fallback.identity,
    storyId: p.storyId ?? fallback.storyId,
    voiceId: p.voiceId ?? fallback.voiceId,
    revision: p.revision ?? fallback.revision,
    state: p.state ?? fallback.state,
    displayName: p.displayName ?? fallback.displayName,
    listenedBy: p.listenedBy !== undefined ? p.listenedBy : fallback.listenedBy,
    listenedOn: p.listenedOn !== undefined ? p.listenedOn : fallback.listenedOn,
    clipCount: typeof p.clipCount === 'number'
      ? p.clipCount
      : (Array.isArray(p.clips) ? p.clips.length : fallback.clipCount),
    forThisIdentity: typeof p.forThisIdentity === 'boolean' ? p.forThisIdentity : fallback.forThisIdentity,
    ingestedAt: p.ingestedAt !== undefined ? p.ingestedAt : fallback.ingestedAt,
    releasedAt: p.releasedAt !== undefined ? p.releasedAt : fallback.releasedAt,
    withdrawnAt: p.withdrawnAt !== undefined ? p.withdrawnAt : fallback.withdrawnAt,
  };
}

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
    if (a.storyId !== b.storyId) return a.storyId.localeCompare(b.storyId);
    if (a.voiceId !== b.voiceId) return a.voiceId.localeCompare(b.voiceId);
    return b.revision - a.revision;
  });
}

function groupByStory(packs) {
  const groups = new Map();
  for (const p of sortPacks(packs)) {
    if (!groups.has(p.storyId)) groups.set(p.storyId, []);
    groups.get(p.storyId).push(p);
  }
  return [...groups.entries()];
}

function releaseBlocker(pack, opened, lessonState, unlisted) {
  if (!pack.forThisIdentity) return 'Made for earlier files of this lesson.';
  if (unlisted) return 'This story is not listed in these lesson files.';
  if (lessonState === 'withdrawn') return 'This lesson version was withdrawn.';
  if (!pack.listenedBy || !pack.listenedOn) return 'Nobody has recorded listening to this. It cannot be released.';
  if (!opened) return 'Open this pack first to check whether its recordings have arrived.';
  if (!opened.store?.available) return 'This server has nowhere to keep recordings.';
  if (opened.store.missingCount > 0) return `${opened.store.missingCount} of ${pack.clipCount} have not arrived.`;
  return null;
}

function renderOpenedDetails(pack, opened, { lessonState, unlisted, locked, storyName, onAction }) {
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

  const blocker = pack.state === 'draft' ? releaseBlocker(pack, opened, lessonState, unlisted) : null;
  const desc = `${storyName} — ${pack.displayName} (${pack.voiceId}), revision ${pack.revision}`;
  const controls = [];
  if (pack.state === 'draft') {
    controls.push(h('div', { class: 'recording-action' },
      h('button', {
        class: 'small recording-release',
        'aria-label': `Release ${desc}`,
        disabled: locked || Boolean(blocker),
        onclick: (e) => onAction(e.currentTarget, 'release', pack),
      }, 'Release'),
      h('p', { class: 'muted' }, RELEASE_COPY),
      blocker ? h('p', { class: 'error recording-release-reason' }, blocker) : null));
  }
  if (pack.state === 'draft' || pack.state === 'released') {
    controls.push(h('div', { class: 'recording-action' },
      h('button', {
        class: 'plain small recording-withdraw',
        'aria-label': `Withdraw ${desc}`,
        disabled: locked,
        onclick: (e) => onAction(e.currentTarget, 'withdraw', pack),
      }, 'Withdraw'),
      h('p', { class: 'muted' }, WITHDRAW_COPY)));
  }

  return h('div', { class: 'recording-details', 'data-pack': packKey(pack) }, arrivalLine, controls);
}

function renderPackItem(pack, { opened, checking, lessonState, earlier, unlisted, locked, storyName, showStory, onOpen, onAction }) {
  const listened = pack.listenedBy && pack.listenedOn
    ? `Listened to by ${pack.listenedBy} on ${pack.listenedOn}`
    : 'Nobody has recorded listening to this. It cannot be released.';
  const times = [`Taken in ${when(pack.ingestedAt)}`];
  if (pack.releasedAt) times.push(`Released ${when(pack.releasedAt)}`);
  if (pack.withdrawnAt) times.push(`Withdrawn ${when(pack.withdrawnAt)}`);
  const desc = `${storyName} — ${pack.displayName} (${pack.voiceId}), revision ${pack.revision}`;

  return h('li', {
    class: 'recording-pack',
    'data-story': pack.storyId,
    'data-voice': pack.voiceId,
    'data-revision': String(pack.revision),
    'data-state': pack.state,
  },
  h('div', { class: 'recording-summary' },
    showStory ? h('p', { class: 'recording-story-label' }, `Story: ${storyName}`) : null,
    h('p', {},
      h('strong', {}, `${pack.displayName} (${pack.voiceId}), revision ${pack.revision}`),
      ' — ',
      h('span', { class: 'recording-state' }, STATE_LABEL[pack.state] ?? pack.state)),
    earlier && pack.identity ? h('p', { class: 'muted' }, `For earlier files: ${String(pack.identity).slice(0, 12)}…`) : null,
    h('p', { class: 'muted' }, `${plural(pack.clipCount, 'recording', 'recordings')} · ${listened}`),
    h('p', { class: 'muted' }, times.join(' · ')),
    !opened ? h('p', { class: 'muted recording-unchecked' }, checking ? 'Checking…' : 'Not checked yet') : null),
  h('div', { class: 'recording-controls' },
    h('button', {
      class: 'plain small recording-open',
      'aria-label': `${opened ? 'Check again' : 'Open'} ${desc}`,
      disabled: locked || checking,
      onclick: (e) => onOpen(e.currentTarget, pack),
    }, opened ? 'Check again' : 'Open')),
  opened ? renderOpenedDetails(pack, opened, { lessonState, unlisted, locked, storyName, onAction }) : null);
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
  const refreshWrap = h('p', { id: 'recordings-refresh-wrap' });
  const body = h('div', { id: 'recordings-body' });

  const stories = Array.isArray(lesson.stories) ? lesson.stories : [];
  const storyTitles = new Map(stories.map((s) => [s.storyId, s.title || s.storyId]));
  const storyLabel = (storyId) => {
    const title = storyTitles.get(storyId);
    return title && title !== storyId ? `${title} (${storyId})` : storyId;
  };

  let summaries = [];
  let nextCursor = null;
  let openedMap = new Map();
  let checkingSet = new Set();
  let openSeq = new Map();
  let gen = 0;
  let pageSeq = 0;
  let paging = false;
  const spentCursors = new Set();
  let firstReadOk = false;
  let inFlight = false;
  let unresolved = false;

  const isLocked = () => inFlight || unresolved;

  function renderRefreshControl() {
    if (!unresolved) {
      refreshWrap.replaceChildren();
      return;
    }
    refreshWrap.replaceChildren(h('button', {
      class: 'small',
      id: 'recordings-refresh',
      disabled: inFlight,
      onclick: async (e) => {
        if (inFlight) return;
        inFlight = true;
        e.currentTarget.disabled = true;
        draw();
        try {
          await reloadAll('');
        } catch (err) {
          if (isSuperseded(err)) return;
          unresolved = true;
          status.textContent = `Could not confirm the latest list from the server (${refusalText(err)}). Refresh before trying again.`;
        } finally {
          inFlight = false;
          draw();
        }
      },
    }, 'Refresh recordings'));
  }

  async function reloadAll(keepAlert = '') {
    const mine = ++gen;
    pageSeq += 1;
    paging = false;
    spentCursors.clear();
    checkingSet = new Set();
    openSeq = new Map();
    // Only fetch the first page on initial load/reload (<= 50 summaries); operator can page forward explicitly.
    const page = await api('GET', listUrl(lesson, null));
    if (mine !== gen) return false;
    summaries = Array.isArray(page?.packs) ? page.packs : [];
    nextCursor = typeof page?.next === 'string' && page.next ? page.next : null;
    openedMap = new Map();
    firstReadOk = true;
    unresolved = false;
    status.textContent = keepAlert || '';
    draw();
    return true;
  }

  async function loadMore() {
    if (!nextCursor || isLocked() || paging || spentCursors.has(nextCursor)) return;
    const cursor = nextCursor;
    const mine = gen;
    const minePage = ++pageSeq;
    paging = true;
    status.textContent = '';
    draw();
    try {
      const page = await api('GET', listUrl(lesson, cursor));
      if (mine !== gen || minePage !== pageSeq || spentCursors.has(cursor)) return;
      spentCursors.add(cursor);
      if (Array.isArray(page?.packs)) {
        const seen = new Set(summaries.map(packKey));
        for (const p of page.packs) {
          const k = packKey(p);
          if (!seen.has(k)) {
            summaries.push(p);
            seen.add(k);
          }
        }
      }
      nextCursor = typeof page?.next === 'string' && page.next ? page.next : null;
      paging = false;
      draw();
    } catch (err) {
      if (isSuperseded(err) || mine !== gen || minePage !== pageSeq || spentCursors.has(cursor)) return;
      // Preserve loaded rows and cursor; use exact SPEC A.5 refusal wording.
      paging = false;
      status.textContent = refusalText(err);
      draw();
    }
  }

  async function openPack(_button, pack) {
    if (isLocked()) return;
    const key = packKey(pack);
    const mineGen = gen;
    const seq = (openSeq.get(key) ?? 0) + 1;
    openSeq.set(key, seq);
    // Invalidate any prior presence check immediately while Open / Check again is pending (and if it fails).
    openedMap.delete(key);
    checkingSet.add(key);
    status.textContent = '';
    draw();
    try {
      const res = await api('GET', onePackUrl(pack));
      if (mineGen !== gen || openSeq.get(key) !== seq) return;
      checkingSet.delete(key);
      // Reconcile summary fields directly from the fresh pack returned by Open / Check again.
      if (res?.pack) {
        const idx = summaries.findIndex((s) => packKey(s) === key);
        const fresh = summaryFromPack(res.pack, idx >= 0 ? summaries[idx] : pack);
        if (idx >= 0) summaries[idx] = fresh;
        else summaries.push(fresh);
        openedMap.set(key, { pack: fresh, store: res.store });
      } else {
        openedMap.set(key, res);
      }
      draw();
    } catch (err) {
      if (isSuperseded(err) || mineGen !== gen || openSeq.get(key) !== seq) return;
      checkingSet.delete(key);
      openedMap.delete(key);
      const msg = refusalText(err);
      if (err instanceof ApiError && err.code === 'not_found') {
        inFlight = true;
        draw();
        try {
          await reloadAll(msg);
        } catch (reErr) {
          if (isSuperseded(reErr)) return;
          unresolved = true;
          status.textContent = `${msg} Could not confirm the latest list from the server (${refusalText(reErr)}). Refresh before trying again.`;
        } finally {
          inFlight = false;
          draw();
        }
      } else {
        status.textContent = msg;
        draw();
      }
    }
  }

  async function doAction(button, kind, pack) {
    if (isLocked()) return;
    status.textContent = '';
    // Immediately invalidate stale opened state and lock controls before sending the action.
    inFlight = true;
    gen += 1;
    pageSeq += 1;
    paging = false;
    checkingSet = new Set();
    openSeq = new Map();
    openedMap = new Map();
    button.disabled = true;
    draw();

    const endpoint = `/api/operator/story-packs/${enc(kind)}`;
    const payload = {
      lessonId: pack.lessonId,
      version: pack.version,
      storyId: pack.storyId,
      voiceId: pack.voiceId,
      revision: pack.revision,
    };

    let actionAlert = '';
    let confirmedRefusal = false;
    let ambiguousOutcome = false;
    try {
      await api('POST', endpoint, payload);
    } catch (err) {
      if (isSuperseded(err)) {
        inFlight = false;
        return;
      }
      if (err instanceof ApiError && (err.code === 'clip_missing' || Object.hasOwn(REFUSALS, err.code))) {
        confirmedRefusal = true;
        actionAlert = refusalText(err);
      } else {
        ambiguousOutcome = true;
        actionAlert = 'The reply was lost, so this change may already have been saved. Check the refreshed list before trying again.';
      }
    }

    // SPEC A.5: Always re-read summaries from the server after ANY action outcome.
    try {
      await reloadAll(actionAlert);
    } catch (reErr) {
      if (isSuperseded(reErr)) {
        inFlight = false;
        return;
      }
      unresolved = true;
      const reMsg = refusalText(reErr);
      if (confirmedRefusal) {
        status.textContent = `${actionAlert} Could not confirm the latest list from the server (${reMsg}). Refresh before trying again.`;
      } else if (ambiguousOutcome) {
        status.textContent = `Could not confirm whether that change saved or read the latest list from the server (${reMsg}). Do not repeat the action yet — refresh first.`;
      } else {
        status.textContent = `The action reply arrived, but the latest list could not be confirmed from the server (${reMsg}). Do not repeat the action yet — refresh first.`;
      }
    } finally {
      inFlight = false;
      draw();
    }
  }

  function renderAggregateGroups(packs, { earlier, unlisted }) {
    return groupByStory(packs).map(([storyId, groupPacks]) => {
      const name = storyLabel(storyId);
      return h('div', { class: 'recording-story-group', 'data-story': storyId },
        h('h4', { class: 'recording-story-heading' }, name),
        h('ul', { class: 'list' }, groupPacks.map((p) => renderPackItem(p, {
          opened: openedMap.get(packKey(p)) ?? null,
          checking: checkingSet.has(packKey(p)),
          lessonState: lesson.state,
          earlier,
          unlisted,
          locked: isLocked(),
          storyName: name,
          showStory: true,
          onOpen: openPack,
          onAction: doAction,
        }))));
    });
  }

  function draw() {
    renderRefreshControl();
    const currentStoryIds = new Set(stories.map((s) => s.storyId));
    const currentPacks = summaries.filter((p) => p.forThisIdentity);
    const earlierPacks = summaries.filter((p) => !p.forThisIdentity);
    const emptyText = !firstReadOk
      ? 'Could not check recordings yet'
      : (nextCursor ? 'No recording on this page' : 'No recording yet');
    const locked = isLocked();

    const sections = [];
    for (const st of stories) {
      const name = storyLabel(st.storyId);
      const groupPacks = sortPacks(currentPacks.filter((p) => p.storyId === st.storyId));
      sections.push(h('div', { class: 'recording-story', 'data-story': st.storyId },
        h('h3', {}, st.title || st.storyId),
        groupPacks.length
          ? h('ul', { class: 'list' }, groupPacks.map((p) => renderPackItem(p, {
            opened: openedMap.get(packKey(p)) ?? null,
            checking: checkingSet.has(packKey(p)),
            lessonState: lesson.state,
            earlier: false,
            unlisted: false,
            locked,
            storyName: name,
            showStory: false,
            onOpen: openPack,
            onAction: doAction,
          })))
          : h('p', { class: 'muted recording-empty' }, emptyText)));
    }

    const otherCurrent = currentPacks.filter((p) => !currentStoryIds.has(p.storyId));
    if (otherCurrent.length) {
      sections.push(h('div', { class: 'recording-story', id: 'recordings-other', 'data-story': '__other__' },
        h('h3', {}, 'Other recordings for these files'),
        ...renderAggregateGroups(otherCurrent, { earlier: false, unlisted: true })));
    }

    if (earlierPacks.length) {
      sections.push(h('div', { class: 'recording-earlier', id: 'recordings-earlier' },
        h('h3', {}, 'Recordings for earlier files of this lesson'),
        ...renderAggregateGroups(earlierPacks, { earlier: true, unlisted: false })));
    }

    if (nextCursor) {
      sections.push(h('p', {}, h('button', {
        class: 'plain small',
        id: 'recordings-load-more',
        disabled: locked || paging,
        onclick: () => loadMore(),
      }, paging ? 'Loading…' : 'Load more recordings')));
    }

    body.replaceChildren(...sections.filter(Boolean));
  }

  card.append(
    h('h2', {}, 'Recordings'),
    h('p', { class: 'muted', id: 'recordings-three-acts' }, THREE_ACTS),
    status,
    refreshWrap,
    body,
  );

  try {
    await reloadAll('');
  } catch (err) {
    if (!isSuperseded(err)) {
      unresolved = true;
      status.textContent = refusalText(err);
      draw();
    }
  }
  return card;
}
