import { API_ORIGIN, GAME_ORIGIN } from '../config.js';

export const $ = (id) => document.getElementById(id);

export class ApiFail extends Error {
  constructor(status, code) {
    super(code);
    this.status = status;
    this.code = code;
  }
}

export async function req(method, path, body) {
  const init = {
    method,
    credentials: 'include',
    cache: 'no-store',
    headers: body === undefined ? {} : { 'content-type': 'application/json' },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  };
  let reply;
  try {
    reply = await fetch(`${API_ORIGIN}${path}`, init);
  } catch {
    throw new ApiFail(0, 'no_connection');
  }
  const data = await reply.json().catch(() => null);
  if (reply.ok && data) return data;
  throw new ApiFail(reply.status, data?.error ?? `http_${reply.status}`);
}

export function readRef(k) {
  try {
    const v = sessionStorage.getItem(k);
    return v ? JSON.parse(v) : null;
  } catch {
    return null;
  }
}

export function writeRef(k, val) {
  try {
    if (val) sessionStorage.setItem(k, JSON.stringify(val));
    else sessionStorage.removeItem(k);
  } catch {
    /* storage blocked */
  }
}

export function hideWorkedPanel() {
  $('worked-panel').hidden = true;
  $('worked-continue').hidden = true;
  $('worked-heading').textContent = 'Worked answer';
  $('worked-answer').textContent = '';
  $('worked-explanation').textContent = '';
}

export function showWorkedPanel(worked, blocking, m = null) {
  if (!worked) return;
  $('worked-heading').textContent = blocking ? 'Answer explanation — press Continue to go on' : 'Answer check';
  $('worked-answer').textContent = worked.answerText ?? '';
  $('worked-explanation').textContent = worked.explanation ?? '';
  $('worked-panel').hidden = false;
  $('worked-continue').hidden = !blocking;
  if (blocking) {
    $('worked-continue').focus();
    requestAnimationFrame(() => { if (!m?.closed && m?.pendingContinue) $('worked-continue').focus(); });
  }
}

export function setControlsDisabled(disabled) {
  for (const id of ['pause', 'resume', 'leave', 'sound', 'calm', 'reduced']) $(id).disabled = disabled;
}

export function frameUrl(sitting, draftPass) {
  const entry = sitting.entry || 'index.html';
  const themeQ = sitting.theme ? `?t=${sitting.theme.id}.${sitting.theme.version}` : '';
  if (draftPass) return `${GAME_ORIGIN}/draft/${draftPass}/${entry}${themeQ}`;
  return `${GAME_ORIGIN}/b/${sitting.gameId}/${sitting.gameVersion}/${entry}${themeQ}`;
}

export const themeInfoFor = (s) => (
  s.theme ? { id: s.theme.id, version: s.theme.version, base: `${GAME_ORIGIN}/t/${s.theme.id}/${s.theme.version}/`, files: s.theme.files ?? [] } : null
);

export const press = (id, on) => $(id).setAttribute('aria-pressed', String(on));
