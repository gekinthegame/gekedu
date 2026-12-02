// Family slice F2: the lesson library (docs/FAMILY_TRACK_F2.md). Registered into the router by app.js.
//
// The library belongs to no family. Lesson files are imported into it as drafts; the operator
// previews a draft and RELEASES that exact version, and may later WITHDRAW it. A release reaches no
// child: each parent approves a released version for the children they choose (learning.js).
//
// This file is the only one that writes library_pack and library_event, and it registers operator
// routes only (tools/check-scope.mjs enforces both). Everything here goes through shared(), which
// refuses any statement that names a family's table, so library work cannot touch a family.
import { HttpError } from './http.js';
import { randomToken, sha256Hex } from './util.js';
import { shared } from './scope.js';
import { STAGES, TEST_EXEMPTION, MAX_PACK_BYTES, validatePack, materializeStage, passPercentOf } from './packs.js';

export const STAGE_LABEL = { learn: 'Learn', guided: 'Guided practice', practice: 'Practice', mastery: 'Mastery check', review: 'Review' };
const SHA256 = /^[0-9a-f]{64}$/;
const MAX_REASON = 200;

const parsed = new Map(); // sha256 -> parsed pack; content for a given hash never changes
/** The parsed lesson of a row that carries `content` and `sha256`. */
export const packOf = (row) => {
  if (!parsed.has(row.sha256)) {
    if (parsed.size > 500) parsed.clear();
    parsed.set(row.sha256, JSON.parse(row.content));
  }
  return parsed.get(row.sha256);
};

/** What is wrong with a lesson's text, as sentences; and whether it is a test pack with no theme. */
export function checkContent(config, row) {
  let problems;
  let exempt = false;
  try {
    const pack = JSON.parse(row.content);
    problems = validatePack(pack);
    exempt = pack?.themeExempt === TEST_EXEMPTION;
    if (pack && typeof pack === 'object' && (pack.packId !== row.pack_id || pack.version !== row.version)) problems.push('packId or version changed since import');
  } catch { problems = ['is not valid JSON']; }
  if (exempt && !config.allowTestPacks) problems.push('this is a test pack with no theme; this server does not allow test packs');
  return { problems, testPack: exempt };
}

/** Every screen of every step with its answer, for a parent or the operator. Generated questions are samples. */
export function previewOf(config, row) {
  const { problems } = checkContent(config, row);
  if (problems.filter((p) => !p.startsWith('this is a test pack')).length !== 0) return null;
  const pack = packOf(row);
  return Object.fromEntries(STAGES.map((stage) => [stage, {
    label: STAGE_LABEL[stage], passPercent: passPercentOf(pack, stage),
    items: materializeStage(pack, stage, 'preview').map(({ generator, ...item }) => ({ ...item, generated: Boolean(generator) })),
  }]));
}

const describe = (config, row) => ({
  packId: row.pack_id, version: row.version, title: row.title, standard: row.standard, state: row.state, sha256: row.sha256,
  importedAt: row.imported_at, releasedAt: row.released_at, withdrawnAt: row.withdrawn_at, withdrawnReason: row.withdrawn_reason,
  ...checkContent(config, row),
});

// ---- importing lesson files (called by the local server at start; never by a request) ------------
/**
 * Bring lesson files in as library drafts. A file whose version is already released or withdrawn
 * is refused if its text differs: a released version never changes, so an edit needs a new version
 * number.
 * @param {{name: string, text: string}[]} files
 * @returns {Promise<string[]>} problems, as sentences
 */
export async function importLibraryDrafts(rawDb, files, now) {
  const db = shared(rawDb);
  const problems = [];
  for (const { name, text } of files) {
    if (text.length > MAX_PACK_BYTES) { problems.push(`${name}: larger than ${MAX_PACK_BYTES} characters`); continue; }
    let pack;
    try { pack = JSON.parse(text); } catch { problems.push(`${name}: is not valid JSON`); continue; }
    if (typeof pack?.packId !== 'string' || pack.packId.length > 80 || !Number.isInteger(pack?.version) || pack.version < 1) {
      problems.push(`${name}: needs a packId and a whole-number version before it can be listed`);
      continue;
    }
    const sha256 = await sha256Hex(text);
    const title = typeof pack.title === 'string' && pack.title.trim() ? pack.title.trim().slice(0, 80) : '(untitled)';
    const standard = typeof pack.standard === 'string' ? pack.standard.slice(0, 80) : pack.packId;
    const existing = await db.first('SELECT state, sha256 FROM library_pack WHERE pack_id = ? AND version = ?', pack.packId, pack.version);
    if (!existing) {
      await db.batch([
        db.stmt("INSERT INTO library_pack (pack_id, version, standard, title, state, content, sha256, imported_at) VALUES (?, ?, ?, ?, 'draft', ?, ?, ?)",
          pack.packId, pack.version, standard, title, text, sha256, now),
        db.stmt("INSERT INTO library_event (at, event, pack_id, version, detail) VALUES (?, 'imported', ?, ?, ?)", now, pack.packId, pack.version, sha256.slice(0, 12)),
      ]);
    } else if (existing.sha256 === sha256) {
      // unchanged
    } else if (existing.state === 'draft') {
      const changeId = randomToken(12);
      await db.batch([
        db.stmt("UPDATE library_pack SET content = ?, sha256 = ?, title = ?, standard = ?, imported_at = ?, change_id = ? WHERE pack_id = ? AND version = ? AND state = 'draft'",
          text, sha256, title, standard, now, changeId, pack.packId, pack.version),
        db.stmt("INSERT INTO library_event (at, event, pack_id, version, detail) SELECT ?, 'draft_replaced', ?, ?, ? WHERE EXISTS (SELECT 1 FROM library_pack WHERE pack_id = ? AND version = ? AND change_id = ?)",
          now, pack.packId, pack.version, sha256.slice(0, 12), pack.packId, pack.version, changeId),
      ]);
    } else {
      problems.push(`${name}: ${pack.packId} version ${pack.version} is already ${existing.state} and cannot change. Give the edited pack a new version number.`);
    }
  }
  return problems;
}

// ---- the operator's library ------------------------------------------------------------------------
export function registerLibrary({ route, OPERATOR }) {
  const version = (c) => {
    const n = Number(c.params.version);
    if (!Number.isInteger(n) || n < 1) throw new HttpError(404, 'not_found');
    return n;
  };
  const libraryRow = (c) => shared(c.db).first('SELECT * FROM library_pack WHERE pack_id = ? AND version = ?', c.params.pack, version(c));

  // The library says nothing about any family: not who approved a version, nor how many.
  route('GET', '/api/operator/library', OPERATOR, async (c) => ({
    packs: (await shared(c.db).all('SELECT * FROM library_pack ORDER BY pack_id, version DESC')).map((row) => describe(c.config, row)),
    importProblems: c.env.packImportProblems ?? [],
  }));

  route('GET', '/api/operator/library/:pack/:version', OPERATOR, async (c) => {
    const row = await libraryRow(c);
    if (!row) throw new HttpError(404, 'not_found');
    return { pack: describe(c.config, row), preview: previewOf(c.config, row) };
  });

  // A release names the exact bytes the operator looked at. Three things are bound to the same
  // bytes: the hash the request names, the draft that is read and checked here, and the write.
  //   1. The request's hash must be the hash of the draft that was read: otherwise nothing is checked
  //      and nothing is written.
  //   2. The write releases only a draft that still has that same hash, so a draft replaced after
  //      the check (even by the very text the request named) is not released.
  // Each of the two is needed: (1) alone would release a draft replaced after the check; (2) alone
  // would let a request naming other bytes pass the check on these. The record is written only if
  // this request made the change, and names the hash that was checked and released.
  route('POST', '/api/operator/library/:pack/:version/release', OPERATOR, async (c) => {
    const row = await libraryRow(c);
    if (!row) throw new HttpError(404, 'not_found');
    if (row.state !== 'draft') throw new HttpError(409, 'not_a_draft', { state: row.state });
    if (typeof c.body.sha256 !== 'string' || !SHA256.test(c.body.sha256) || c.body.sha256 !== row.sha256) throw new HttpError(409, 'changed_since_preview');
    const { problems } = checkContent(c.config, row);
    if (problems.length) throw new HttpError(409, 'pack_invalid', { problems });
    if (packOf(row).theme) throw new HttpError(409, 'themes_not_available');
    const db = shared(c.db);
    const changeId = randomToken(12);
    await db.batch([
      db.stmt("UPDATE library_pack SET state = 'released', released_at = ?, change_id = ? WHERE pack_id = ? AND version = ? AND state = 'draft' AND sha256 = ?",
        c.now, changeId, row.pack_id, row.version, row.sha256),
      db.stmt("INSERT INTO library_event (at, event, pack_id, version, detail) SELECT ?, 'released', ?, ?, ? WHERE EXISTS (SELECT 1 FROM library_pack WHERE pack_id = ? AND version = ? AND change_id = ?)",
        c.now, row.pack_id, row.version, row.sha256.slice(0, 12), row.pack_id, row.version, changeId),
    ]);
    const now = await libraryRow(c);
    // The draft was replaced, or another request released it, between the check and the write.
    if (now.change_id !== changeId) throw new HttpError(409, now.state === 'draft' ? 'changed_since_preview' : 'not_a_draft', { state: now.state });
    return { ok: true, pack: describe(c.config, now) };
  });

  // A withdrawal cannot be undone. It is one change to one library row; every family's own
  // statements read it from there, and nothing is written in any family.
  route('POST', '/api/operator/library/:pack/:version/withdraw', OPERATOR, async (c) => {
    const reason = typeof c.body.reason === 'string' ? c.body.reason.trim() : '';
    if (reason.length < 1 || reason.length > MAX_REASON) throw new HttpError(400, 'invalid_request', { field: 'reason' });
    const row = await libraryRow(c);
    if (!row) throw new HttpError(404, 'not_found');
    // Whether it is released is decided by the write itself, below.
    const db = shared(c.db);
    const changeId = randomToken(12);
    await db.batch([
      db.stmt("UPDATE library_pack SET state = 'withdrawn', withdrawn_at = ?, withdrawn_reason = ?, change_id = ? WHERE pack_id = ? AND version = ? AND state = 'released'",
        c.now, reason, changeId, row.pack_id, row.version),
      db.stmt("INSERT INTO library_event (at, event, pack_id, version, detail) SELECT ?, 'withdrawn', ?, ?, ? WHERE EXISTS (SELECT 1 FROM library_pack WHERE pack_id = ? AND version = ? AND change_id = ?)",
        c.now, row.pack_id, row.version, reason, row.pack_id, row.version, changeId),
    ]);
    const now = await libraryRow(c);
    if (now.change_id !== changeId) throw new HttpError(409, 'not_released', { state: now.state });
    return { ok: true, pack: describe(c.config, now) };
  });
}
