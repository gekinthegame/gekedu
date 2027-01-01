// Parent preview of Format 2 stories and child story progress (Q1/Q2/Q7, #4719 auto voices, spec v2 5.1-5.3).
// Reuses the shared KIT_ROLE_FILES table, joinOptionsWithPictures, and createChoicePictureElement.
import { API_ORIGIN } from '../config.js';
import { api, ApiError, checkpoint, isSuperseded } from './api.js';
import { signInChangedElsewhere } from './identity.js';
import { when, onNodeRemoved } from './ui.js';
import { resolveClipUrl } from './story-ambient.js';
import { joinOptionsWithPictures, createChoicePictureElement, deriveMovableModel, VOICE_OFF_TEXT } from './story-player.js';
import { buildSheetsBlock, readSheets } from './story-sheets.js';

const enc = encodeURIComponent;

function previewAudio(clipUrl, { apiOrigin, doc, fetchFn, urlApi, cleanup }) {
  const url = resolveClipUrl(clipUrl, apiOrigin);
  if (!url) return null;
  // Option B (Ace #4820): fetch with credentials and play via blob: under media-src blob:,
  // revoking object URLs cleanly whenever replaced or when the card is torn down.
  const wrap = doc.createElement('div');
  wrap.setAttribute('class', 'parent-story-audio-wrap');
  const btn = doc.createElement('button');
  btn.setAttribute('type', 'button');
  btn.setAttribute('class', 'plain small parent-story-audio-btn');
  btn.setAttribute('data-clip-url', url);
  btn.textContent = 'Play clip';
  const status = doc.createElement('span');
  status.setAttribute('class', 'muted parent-story-audio-status');
  status.setAttribute('role', 'status');
  let audio = null;
  let blobUrl = null;
  let controller = null;
  const stop = () => {
    if (controller) { try { controller.abort(); } catch { /* ignore */ } controller = null; }
    if (audio) { try { audio.pause?.(); audio.removeAttribute?.('src'); } catch { /* ignore */ } }
    if (blobUrl) { try { urlApi?.revokeObjectURL?.(blobUrl); } catch { /* ignore */ } blobUrl = null; }
    btn.textContent = 'Play clip';
  };
  cleanup?.push(stop);
  btn.addEventListener('click', async () => {
    if (blobUrl && audio) {
      stop();
      return;
    }
    stop();
    status.textContent = '';
    const still = checkpoint();
    controller = typeof AbortController === 'function' ? new AbortController() : null;
    try {
      const res = await fetchFn(url, { method: 'GET', credentials: 'include', ...(controller ? { signal: controller.signal } : {}) });
      still();
      if (signInChangedElsewhere()) { stop(); return; }
      if (!res?.ok) { status.textContent = VOICE_OFF_TEXT; return; }
      const blob = await res.blob();
      still();
      if (signInChangedElsewhere()) { stop(); return; }
      blobUrl = urlApi?.createObjectURL?.(blob) ?? null;
      if (!blobUrl) { status.textContent = VOICE_OFF_TEXT; return; }
      audio = doc.createElement('audio');
      audio.setAttribute('controls', '');
      audio.setAttribute('preload', 'none');
      audio.setAttribute('class', 'parent-story-audio');
      audio.setAttribute('src', blobUrl);
      if ('src' in audio) audio.src = blobUrl;
      audio.addEventListener('ended', () => { stop(); });
      audio.addEventListener('error', () => { stop(); status.textContent = VOICE_OFF_TEXT; });
      wrap.append(audio);
      btn.textContent = 'Stop clip';
      const p = audio.play?.();
      if (p && typeof p.catch === 'function') p.catch(() => { stop(); status.textContent = VOICE_OFF_TEXT; });
    } catch (err) {
      if (isSuperseded(err) || err?.name === 'AbortError') return;
      stop();
      status.textContent = VOICE_OFF_TEXT;
    }
  });
  wrap.append(btn, status);
  return wrap;
}

/** Build the parent stories preview card from a `/api/parent/lesson-library/:lesson/:version/stories` payload. */
export function buildParentStoriesCard(data, { apiOrigin = API_ORIGIN, doc = globalThis.document, fetchFn = (...a) => globalThis.fetch(...a), urlApi = globalThis.URL } = {}) {
  const stories = Array.isArray(data?.stories) ? data.stories : [];
  if (stories.length === 0) return null;
  const theme = data.theme ?? null;
  const pack = data.choicePictures ?? null;
  const audioOpts = { apiOrigin, doc, fetchFn, urlApi, cleanup: [] };

  const pinBits = [];
  if (theme) pinBits.push(`Theme kit: ${theme.themeId} v${theme.version}`);
  if (pack) pinBits.push(`Choice pictures: ${pack.packId} v${pack.version}`);
  const scenePack = data.scenePictures && typeof data.scenePictures.packId === 'string' && Number.isInteger(data.scenePictures.version) ? data.scenePictures : null;
  if (scenePack) pinBits.push(`Scene pictures: ${scenePack.packId} v${scenePack.version}`);
  let sheetBlocks = 0;
  /** A scene's sheets, drawn by the module the child's page uses, with a line saying what shows when. */
  const sheetsPreview = (options, notes) => {
    const view = buildSheetsBlock({ ...options, scenePictures: scenePack, idBase: `pv${sheetBlocks}-sheet`, doc });
    if (!view) return null;
    sheetBlocks += 1;
    const wrap = doc.createElement('div');
    wrap.setAttribute('class', 'parent-story-sheets');
    const said = [...notes];
    if (view.hasIcons) said.push('The small helper pictures show from the second miss.');
    if (view.usable) said.push('The empty places for pieces show from the third miss.');
    const note = doc.createElement('p');
    note.setAttribute('class', 'muted');
    note.textContent = said.join(' ');
    wrap.append(note, view.block);
    return wrap;
  };

  const section = doc.createElement('section');
  section.setAttribute('class', 'card');
  section.setAttribute('id', 'parent-stories-card');

  const heading = doc.createElement('h2');
  heading.textContent = 'Narrated stories';
  section.append(heading);

  const q1Note = doc.createElement('p');
  q1Note.setAttribute('class', 'muted');
  q1Note.textContent = 'The short teaching section stays on the reading sheet and print pages. Stories are the Learn step and never count toward mastery or checks. Newly released voices are offered to children automatically.';
  section.append(q1Note);

  if (pinBits.length > 0) {
    const pins = doc.createElement('p');
    pins.setAttribute('class', 'muted');
    pins.setAttribute('id', 'parent-stories-pins');
    pins.textContent = pinBits.join(' · ');
    section.append(pins);
  }

  for (const story of stories) {
    const card = doc.createElement('article');
    card.setAttribute('class', 'parent-story-card');
    card.setAttribute('data-story', story.storyId);

    const stTitle = doc.createElement('h3');
    stTitle.textContent = story.title;
    card.append(stTitle);

    const meta = [];
    if (story.skill) meta.push(`Skill: ${story.skill}`);
    if (story.namedIdea) meta.push(`Idea named at the end: ${story.namedIdea}`);
    if (meta.length > 0) {
      const mp = doc.createElement('p');
      mp.setAttribute('class', 'muted');
      mp.textContent = meta.join(' · ');
      card.append(mp);
    }

    const voices = Array.isArray(story.voices) ? story.voices : [];
    const vp = doc.createElement('p');
    vp.setAttribute('class', 'muted');
    vp.textContent = story.clipsPending || voices.length === 0
      ? `Audio: ${VOICE_OFF_TEXT} (waiting for released recordings).`
      : `Released voices (offered automatically): ${voices.map((v) => v.displayName || v.voiceId).join(', ')}.`;
    card.append(vp);

    if (story.calmLine?.text) {
      const cp = doc.createElement('p');
      cp.textContent = `Calm line (miss 3): ${story.calmLine.text}`;
      card.append(cp);
      const ca = previewAudio(story.calmLine.clipUrl, audioOpts);
      if (ca) card.append(ca);
    }
    if (story.grownupTip) {
      const gp = doc.createElement('p');
      gp.textContent = `Grown-up tip: ${story.grownupTip}`;
      card.append(gp);
    }

    const scenes = Array.isArray(story.scenes) ? story.scenes : [];
    scenes.forEach((scene, i) => {
      const sc = doc.createElement('div');
      sc.setAttribute('class', 'parent-story-scene');
      sc.setAttribute('data-scene', scene.id);

      const sp = doc.createElement('p');
      const strong = doc.createElement('strong');
      strong.textContent = `Scene ${i + 1}: `;
      sp.append(strong, doc.createTextNode(scene.narration?.text ?? ''));
      sc.append(sp);

      if (scene.narration?.spoken && scene.narration.spoken !== scene.narration.text) {
        const spokenP = doc.createElement('p');
        spokenP.setAttribute('class', 'muted');
        spokenP.textContent = `Spoken form: ${scene.narration.spoken}`;
        sc.append(spokenP);
      }

      const audio = previewAudio(scene.narration?.clipUrl, audioOpts);
      if (audio) sc.append(audio);

      if (scene.art?.stage === 'plain') {
        const plainNote = doc.createElement('p');
        plainNote.setAttribute('class', 'muted');
        plainNote.textContent = 'Plain stage: no backdrop, moving layer or guide picture in this scene.';
        sc.append(plainNote);
      }
      // Help that brings sheets of its own shows them in place of the scene's, so they are drawn apart.
      const helpHasSheets = readSheets(scene.miss?.art, scenePack).length > 0;
      const helpParts = scene.miss ? { helpArt: scene.miss.art ?? null, marks: scene.miss.marks ?? null, model: deriveMovableModel(scene.miss) } : {};
      const ownSheets = sheetsPreview({ art: scene.art ?? null, ...(helpHasSheets ? {} : helpParts) }, ['Sheets the child sees:']);
      if (ownSheets) sc.append(ownSheets);
      const helpSheets = helpHasSheets ? sheetsPreview({ art: null, ...helpParts }, ['Sheets while help shows:']) : null;
      if (helpSheets) sc.append(helpSheets);

      if (scene.action?.kind === 'question' && scene.action.question) {
        const q = scene.action.question;
        const qp = doc.createElement('p');
        const qLabel = doc.createElement('strong');
        qLabel.textContent = 'Question: ';
        qp.append(qLabel, doc.createTextNode(q.prompt ?? ''));
        sc.append(qp);

        if (Array.isArray(q.data?.options)) {
          const ul = doc.createElement('ul');
          ul.setAttribute('class', 'parent-story-options');
          for (const opt of joinOptionsWithPictures(q, theme)) {
            const li = doc.createElement('li');
            li.setAttribute('class', 'parent-story-option');
            li.setAttribute('data-option-id', opt.id);
            const img = createChoicePictureElement(opt.picture, { size: 48, className: 'parent-choice-img', doc });
            if (img) li.append(img);
            const span = doc.createElement('span');
            span.textContent = opt.label;
            li.append(span);
            ul.append(li);
          }
          sc.append(ul);
        }

        if (Array.isArray(scene.action.answers) && scene.action.answers.length > 0) {
          const ap = doc.createElement('p');
          ap.textContent = `Answer: ${scene.action.answers.map((a) => a.text).join('; ')}`;
          sc.append(ap);
        }
        if (scene.action.explanation) {
          const ep = doc.createElement('p');
          ep.textContent = `Why: ${scene.action.explanation}`;
          sc.append(ep);
        }
        if (scene.miss) {
          const mp = doc.createElement('p');
          mp.setAttribute('class', 'muted');
          const bits = [];
          if (scene.miss.narration?.text) bits.push(`Hint: ${scene.miss.narration.text}`);
          if (scene.miss.pictureAfterMiss) bits.push(`Miss 1 picture: ${scene.miss.pictureAfterMiss}`);
          if (scene.miss.pictureThatStays) bits.push(`Miss 2 picture: ${scene.miss.pictureThatStays}`);
          if (Array.isArray(scene.miss.labels) && scene.miss.labels.length > 0) bits.push(`Labels: ${scene.miss.labels.join(', ')}`);
          if (scene.miss.childCanMove) bits.push(`Miss 3 movable: ${scene.miss.childCanMove}`);
          mp.textContent = bits.join(' · ');
          sc.append(mp);
          const ha = previewAudio(scene.miss.narration?.clipUrl, audioOpts);
          if (ha) sc.append(ha);
        }
      }
      card.append(sc);
    });
    section.append(card);
  }
  const stopAll = () => {
    for (const fn of audioOpts.cleanup) {
      try { fn(); } catch { /* ignore */ }
    }
  };
  section.storyCleanup = stopAll;
  onNodeRemoved(section, stopAll);
  return section;
}

/** Build a child's story progress card for a parent (Q2/S10 non-mastery notice). */
export function buildChildStoriesCard(data, { doc = globalThis.document } = {}) {
  const stories = Array.isArray(data?.stories) ? data.stories : [];
  if (stories.length === 0) return null;
  const section = doc.createElement('section');
  section.setAttribute('class', 'card');
  section.setAttribute('id', 'child-stories-card');
  const heading = doc.createElement('h2');
  heading.textContent = 'Story progress';
  section.append(heading);
  const note = doc.createElement('p');
  note.setAttribute('class', 'muted');
  note.textContent = 'Story tries stay separate and never count toward mastery or checks.';
  section.append(note);
  const ul = doc.createElement('ul');
  ul.setAttribute('class', 'list');
  for (const st of stories) {
    const li = doc.createElement('li');
    li.setAttribute('data-story', st.storyId);
    const status = st.timesFinished > 0
      ? `Finished ${st.timesFinished} ${st.timesFinished === 1 ? 'time' : 'times'}`
      : st.started
        ? `At scene ${(st.sceneIndex ?? 0) + 1} of ${st.sceneCount}`
        : 'Not started yet';
    const triesText = (st.scenes ?? []).filter((s) => s.tries > 0)
      .map((s) => `${s.sceneId}: ${s.tries} tries, ${s.misses} misses${s.lastAt ? ` (${when(s.lastAt)})` : ''}`)
      .join('; ');
    li.textContent = `${st.title} — ${status}${triesText ? `. ${triesText}` : ''}`;
    ul.append(li);
  }
  section.append(ul);
  return section;
}

/** Fetch and build the parent stories preview card; returns null quietly on 404 or Format 1 lessons. */
export async function loadParentStoriesCard(lesson) {
  try {
    const data = await api('GET', `/api/parent/lesson-library/${enc(lesson.lessonId)}/${lesson.version}/stories`);
    return buildParentStoriesCard(data);
  } catch (err) {
    if (isSuperseded(err)) throw err;
    if (err instanceof ApiError && err.status === 404) return null;
    return null;
  }
}

/** Fetch and build a child's story progress card; returns null quietly on 404 or Format 1 lessons. */
export async function loadChildStoriesCard(child, lesson) {
  try {
    const data = await api('GET', `/api/parent/children/${enc(child.id)}/child-lessons/${enc(lesson.lessonId)}/${lesson.version}/stories`);
    return buildChildStoriesCard(data);
  } catch (err) {
    if (isSuperseded(err)) throw err;
    if (err instanceof ApiError && err.status === 404) return null;
    return null;
  }
}
