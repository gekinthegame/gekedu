// The parent's lessons: what the family holds, what the library offers, and approving, stopping
// and bringing back a lesson for one child (family slice F2, docs/FAMILY_TRACK_F2.md).
import { requireAccess } from './billing-state.js';
import { HttpError } from './http.js';
import { randomToken, sha256Hex } from './util.js';
import { checkContent, previewOf } from './library.js';
import { UUID, SHA256, CHILD_ID, MAX_APPROVAL_PAIRS, PACK_SELECT, NOT_WITHDRAWN, first, all, stmt, packRow } from './learning-base.js';

const withdrawnOf = (row) => (row.library_state === 'withdrawn' ? { at: row.withdrawn_at, reason: row.withdrawn_reason } : null);
const describePack = (c, row) => ({
  packId: row.pack_id, version: row.version, title: row.title, standard: row.standard, state: row.state, sha256: row.sha256,
  importedAt: row.imported_at, approvedAt: row.approved_at, retiredAt: row.retired_at,
  // Where the family got it: the library, or its own copy from before the library existed.
  source: row.library_sha256 ? 'library' : 'own', withdrawn: withdrawnOf(row),
  ...checkContent(c.config, row),
});
const packVersion = (c) => {
  const n = Number(c.params.version);
  if (!Number.isInteger(n) || n < 1) throw new HttpError(404, 'not_found');
  return n;
};
const familyChildren = (c) => all(c.q, 'SELECT id, display_name FROM child WHERE family_id = @family ORDER BY created_at, rowid');

// Every version this family has taken, and for each of its children whether that child has it.
async function heldPacks(c) {
  const children = await familyChildren(c);
  const given = await all(c.q, 'SELECT child_id, pack_id, version, state FROM child_lesson WHERE family_id = @family');
  const stateOfChild = new Map(given.map((g) => [`${g.child_id}|${g.pack_id}|${g.version}`, g.state]));
  const rows = await all(c.q, `${PACK_SELECT} WHERE p.family_id = @family ORDER BY p.pack_id, p.version DESC`);
  return {
    children: children.map((k) => ({ id: k.id, displayName: k.display_name })),
    packs: rows.map((row) => ({
      ...describePack(c, row),
      children: children.map((k) => ({ id: k.id, state: stateOfChild.get(`${k.id}|${row.pack_id}|${row.version}`) ?? 'none' })),
    })),
  };
}

async function heldPack(c) {
  const row = await packRow(c, c.params.pack, packVersion(c));
  if (!row) throw new HttpError(404, 'not_found');
  // The parent's preview shows every screen with its answer.
  return { pack: describePack(c, row), preview: previewOf(c.config, row) };
}

// Released library versions this family has not taken. No lesson text is in the list.
const libraryList = async (c) => ({
  children: (await familyChildren(c)).map((k) => ({ id: k.id, displayName: k.display_name })),
  packs: (await all(c.q,
    `SELECT l.pack_id, l.version, l.title, l.standard, l.sha256, l.released_at,
              EXISTS (SELECT 1 FROM pack_version p WHERE p.family_id = @family AND p.pack_id = l.pack_id AND p.version = l.version) AS different
       FROM library_pack l
       WHERE l.state = 'released'
         AND NOT EXISTS (SELECT 1 FROM pack_version p WHERE p.family_id = @family AND p.pack_id = l.pack_id AND p.version = l.version AND p.sha256 = l.sha256)
       ORDER BY l.standard, l.pack_id, l.version DESC`,
  )).map((r) => ({
    packId: r.pack_id, version: r.version, title: r.title, standard: r.standard, sha256: r.sha256, releasedAt: r.released_at,
    // The family holds another lesson under this number from before the library: not approvable here.
    differentInFamily: r.different === 1,
  })),
});

// A parent may read released library versions; nothing of any family is in a library row.
const releasedRow = (c, packId, version) => first(c.q,
  "SELECT l.* FROM library_pack l WHERE l.pack_id = ? AND l.version = ? AND l.state = 'released'", packId, version);

async function libraryPack(c) {
  const row = await releasedRow(c, c.params.pack, packVersion(c));
  if (!row) throw new HttpError(404, 'not_found');
  return {
    pack: { packId: row.pack_id, version: row.version, title: row.title, standard: row.standard, sha256: row.sha256, releasedAt: row.released_at, ...checkContent(c.config, row) },
    preview: previewOf(c.config, row),
  };
}

// An audit entry that is written only if THIS request made the change it describes: the change
// stamped the child's row with `changeId` in the same atomic write.
const auditIfChanged = (c, event, detail, childId, packId, version, changeId) => stmt(c.q,
  `INSERT INTO audit_event (family_id, child_id, at, event, role, device_id, detail)
     SELECT @family, ?, ?, ?, ?, ?, ? WHERE EXISTS (SELECT 1 FROM child_lesson WHERE family_id = @family AND child_id = ? AND pack_id = ? AND version = ? AND change_id = ?)`,
  childId, c.now, event, c.session.role, c.device?.id ?? null, detail, childId, packId, version, changeId,
);

// Approve lessons for children. Body: { requestId, items: [{ packId, version, sha256, childIds: [...] }] }
//   requestId  chosen by the browser for one press of the button; sending the same request again
//              changes nothing, and the same id with different contents is refused
//   sha256     the exact bytes the parent previewed
//
// Two paths, decided per item by what the family already has:
//   the family HAS this pack and version (an own copy or a pointer): the hash must be the family
//     row's, the row approved, and rule 3 must hold; only child_lesson rows are written;
//   the family does NOT have it: the library row must be released with that hash; the family's
//     pointer row is inserted, then the child_lesson rows.
//
// Everything is one atomic write, and all of it or none of it happens. The write ends by
// recording the request with `applied` computed as "every pair named is now approved for that
// child on an approved family version with that hash that is not withdrawn"; the table accepts
// only 1, so if anything did not line up the whole write, audit entries included, is undone.
/** The request, checked: its pairs of child and lesson, the versions they name, and its hash. */
async function approvalRequest(c) {
  const { requestId, items } = c.body;
  if (typeof requestId !== 'string' || !UUID.test(requestId)) throw new HttpError(400, 'invalid_request', { field: 'requestId' });
  if (!Array.isArray(items) || items.length < 1 || items.length > MAX_APPROVAL_PAIRS) throw new HttpError(400, 'invalid_request', { field: 'items' });
  const pairs = [];
  for (const item of items) {
    if (!item || typeof item.packId !== 'string' || item.packId.length < 1 || item.packId.length > 80 || !Number.isInteger(item.version) || item.version < 1
      || typeof item.sha256 !== 'string' || !SHA256.test(item.sha256) || !Array.isArray(item.childIds) || item.childIds.length < 1) {
      throw new HttpError(400, 'invalid_request', { field: 'items' });
    }
    for (const childId of item.childIds) {
      if (typeof childId !== 'string' || !CHILD_ID.test(childId)) throw new HttpError(400, 'invalid_request', { field: 'childIds' });
      pairs.push({ childId, packId: item.packId, version: item.version, sha256: item.sha256 });
    }
  }
  if (pairs.length > MAX_APPROVAL_PAIRS) throw new HttpError(400, 'too_many_pairs', { max: MAX_APPROVAL_PAIRS });
  const keyOf = (p) => `${p.childId}|${p.packId}|${p.version}`;
  // The same child and lesson named twice, or one lesson named with two hashes, is a malformed request.
  if (new Set(pairs.map(keyOf)).size !== pairs.length) throw new HttpError(400, 'invalid_request', { field: 'items', reason: 'duplicate' });
  const versions = new Map();
  for (const p of pairs) {
    const key = `${p.packId}|${p.version}`;
    if (versions.has(key) && versions.get(key).sha256 !== p.sha256) throw new HttpError(400, 'invalid_request', { field: 'items', reason: 'duplicate' });
    versions.set(key, p);
  }
  const payload = await sha256Hex(pairs.map((p) => `${keyOf(p)}|${p.sha256}`).sort().join('\n'));
  return { requestId, pairs, versions, payload };
}

// This exact request was already applied. Describe that; never apply it again, so an old
// request cannot undo a Stop made after it.
async function recordedApproval(c, requestId, payload) {
  const row = await first(c.q, 'SELECT payload_sha256, pairs, retired_at FROM approval_request WHERE family_id = @family AND id = ?', requestId);
  if (!row) return null;
  if (row.retired_at !== null) throw new HttpError(409, 'request_retired');
  if (row.payload_sha256 !== payload) throw new HttpError(409, 'request_id_conflict');
  return { ok: true, approved: row.pairs, repeated: true };
}

/** Why an item cannot be approved as things stand now, or null. */
async function approvalRefusal(c, versions) {
  for (const p of versions.values()) {
    const item = { packId: p.packId, version: p.version };
    const held = await packRow(c, p.packId, p.version);
    const library = await first(c.q, 'SELECT l.state, l.sha256 FROM library_pack l WHERE l.pack_id = ? AND l.version = ?', p.packId, p.version);
    if (held) {
      if (held.state !== 'approved') return new HttpError(409, 'retired', { item });
      if (held.sha256 !== p.sha256) return new HttpError(409, library?.sha256 === p.sha256 ? 'different_lesson_in_family' : 'changed_since_preview', { item });
      if (held.library_state === 'withdrawn') return new HttpError(409, 'not_available', { item });
    } else {
      if (!library) return new HttpError(404, 'not_found', { item });
      if (library.state !== 'released') return new HttpError(409, 'not_available', { item });
      if (library.sha256 !== p.sha256) return new HttpError(409, 'changed_since_preview', { item });
    }
  }
  return null;
}

/** Every statement of the one atomic write, ending with the guard. */
function approvalWrites(c, { requestId, pairs, versions, payload }) {
  const writes = [];
  for (const p of pairs) {
    // The pairs of this request, each for a child of this family only.
    writes.push(stmt(c.q,
      'INSERT INTO approval_request_pair (family_id, request_id, child_id, pack_id, version, sha256) SELECT @family, ?, k.id, ?, ?, ? FROM child k WHERE k.id = ? AND k.family_id = @family',
      requestId, p.packId, p.version, p.sha256, p.childId));
  }
  for (const p of versions.values()) {
    // The family takes a released library version it does not have yet, as a pointer.
    writes.push(stmt(c.q,
      `INSERT INTO pack_version (family_id, pack_id, version, standard, title, state, content, sha256, library_sha256, imported_at, approved_at)
         SELECT @family, l.pack_id, l.version, l.standard, l.title, 'approved', NULL, l.sha256, l.sha256, ?, ?
         FROM library_pack l
         WHERE l.pack_id = ? AND l.version = ? AND l.sha256 = ? AND l.state = 'released'
           AND NOT EXISTS (SELECT 1 FROM pack_version p WHERE p.family_id = @family AND p.pack_id = l.pack_id AND p.version = l.version)`,
      c.now, c.now, p.packId, p.version, p.sha256));
  }
  for (const p of pairs) {
    const changeId = randomToken(12);
    writes.push(
      stmt(c.q,
        // For a child of this family only. Whether the lesson may be approved at all is decided
        // once, by the guard at the end of this write. (A family that does not hold the version
        // cannot give it to a child: the database refuses the row, and the write is undone.)
        `INSERT INTO child_lesson (family_id, child_id, pack_id, version, state, approved_at, changed_at, change_id)
           SELECT @family, k.id, ?, ?, 'approved', ?, ?, ? FROM child k WHERE k.id = ? AND k.family_id = @family
           ON CONFLICT (child_id, pack_id, version) DO UPDATE SET state = 'approved', changed_at = excluded.changed_at, change_id = excluded.change_id
             WHERE child_lesson.state = 'stopped'`,
        p.packId, p.version, c.now, c.now, changeId, p.childId),
      auditIfChanged(c, 'lesson_approved', `${p.packId} v${p.version} ${p.sha256.slice(0, 12)} for ${p.childId}`, p.childId, p.packId, p.version, changeId),
    );
  }
  // The guard. It always runs, and `applied` is always 0 or 1.
  writes.push(stmt(c.q,
    `INSERT INTO approval_request (family_id, id, created_at, pairs, payload_sha256, applied)
       VALUES (@family, ?, ?, ?, ?, (
         SELECT COUNT(*) FROM approval_request_pair rp
           JOIN child_lesson cl ON cl.child_id = rp.child_id AND cl.pack_id = rp.pack_id AND cl.version = rp.version
           JOIN pack_version p ON p.family_id = rp.family_id AND p.pack_id = rp.pack_id AND p.version = rp.version
         WHERE rp.family_id = @family AND rp.request_id = ? AND cl.state = 'approved' AND p.state = 'approved' AND p.sha256 = rp.sha256 AND ${NOT_WITHDRAWN}
       ) = ?)`,
    requestId, c.now, pairs.length, payload, requestId, pairs.length));
  return writes;
}

async function approve(c) {
  const request = await approvalRequest(c);
  const { requestId, pairs, versions, payload } = request;
  const before = await recordedApproval(c, requestId, payload);
  if (before) return before;

  // Another family's child and a child that does not exist get the same reply.
  for (const childId of new Set(pairs.map((p) => p.childId))) {
    if (!(await first(c.q, 'SELECT 1 AS x FROM child WHERE id = ? AND family_id = @family', childId))) throw new HttpError(404, 'not_found');
  }
  const stopped = await approvalRefusal(c, versions);
  if (stopped) throw stopped;

  try {
    await c.q.batch(approvalWrites(c, request));
  } catch (err) {
    if (!/constraint/i.test(String(err?.message))) throw err;      // a real failure, not a lost race
    // Nothing was written. Either a copy of this request got there first, or something changed
    // between the look and the write: say which.
    const replay = await recordedApproval(c, requestId, payload);
    if (replay) return replay;
    throw (await approvalRefusal(c, versions)) ?? new HttpError(409, 'not_available');
  }
  return { ok: true, approved: pairs.length, repeated: false };
}

/** The child named in the path, if it is this family's; and their row for the version named. */
const childLesson = async (c) => {
  const childId = c.params.id;
  if (!CHILD_ID.test(childId) || !(await first(c.q, 'SELECT 1 AS x FROM child WHERE id = ? AND family_id = @family', childId))) throw new HttpError(404, 'not_found');
  const version = packVersion(c);
  const read = () => first(c.q, 'SELECT state, change_id FROM child_lesson WHERE family_id = @family AND child_id = ? AND pack_id = ? AND version = ?', childId, c.params.pack, version);
  const row = await read();
  if (!row) throw new HttpError(404, 'not_found');
  return { childId, packId: c.params.pack, version, read };
};

// Stop a lesson for one child: no new work starts for that child; started work can be finished.
// Nothing of the child's earlier work, mastery or reviews changes. Stopping twice changes nothing.
async function stopLesson(c) {
  const { childId, packId, version, read } = await childLesson(c);
  const changeId = randomToken(12);
  await c.q.batch([
    stmt(c.q, "UPDATE child_lesson SET state = 'stopped', changed_at = ?, change_id = ? WHERE family_id = @family AND child_id = ? AND pack_id = ? AND version = ? AND state = 'approved'",
      c.now, changeId, childId, packId, version),
    auditIfChanged(c, 'lesson_stopped', `${packId} v${version} for ${childId}`, childId, packId, version, changeId),
  ]);
  const open = await first(c.q, "SELECT COUNT(*) AS n FROM learning_session WHERE family_id = @family AND child_id = ? AND pack_id = ? AND pack_version = ? AND status = 'in-progress'", childId, packId, version);
  const now = await read();
  return { ok: true, state: now.state, changed: now.change_id === changeId, sessionsStillOpen: open.n };
}

// Bring a stopped lesson back for one child. Rules 2 and 3 are checked at the moment of writing.
// The order of the answers:
//   1. A version that is withdrawn, or retired in this family, is refused (409 not_available)
//      whatever the child's state, including a child for whom it is still approved. Nothing is written.
//   2. Otherwise a stopped lesson becomes approved (changed: true), recorded once.
//   3. Otherwise it was already approved: nothing changes and nothing is recorded (changed: false).
async function bringBack(c) {
  const { childId, packId, version, read } = await childLesson(c);
  const changeId = randomToken(12);
  await c.q.batch([
    stmt(c.q,
      `UPDATE child_lesson SET state = 'approved', changed_at = ?, change_id = ?
         WHERE family_id = @family AND child_id = ? AND pack_id = ? AND version = ? AND state = 'stopped'
           AND EXISTS (SELECT 1 FROM pack_version p WHERE p.family_id = @family AND p.pack_id = child_lesson.pack_id AND p.version = child_lesson.version AND p.state = 'approved' AND ${NOT_WITHDRAWN})`,
      c.now, changeId, childId, packId, version),
    auditIfChanged(c, 'lesson_brought_back', `${packId} v${version} for ${childId}`, childId, packId, version, changeId),
  ]);
  const now = await read();
  const changed = now.change_id === changeId;
  if (!changed) {
    const usable = await first(c.q, `SELECT 1 AS x FROM pack_version p WHERE p.family_id = @family AND p.pack_id = ? AND p.version = ? AND p.state = 'approved' AND ${NOT_WITHDRAWN}`, packId, version);
    if (!usable || now.state !== 'approved') throw new HttpError(409, 'not_available');
  }
  return { ok: true, state: now.state, changed };
}

export function registerParentLessons(route, PARENT) {
  route('GET', '/api/parent/packs', PARENT, heldPacks);
  route('GET', '/api/parent/packs/:pack/:version', PARENT, heldPack);
  route('GET', '/api/parent/library', PARENT, libraryList);
  route('GET', '/api/parent/library/:pack/:version', PARENT, libraryPack);
  route('POST', '/api/parent/lessons/approve', PARENT, async (c) => { await requireAccess(c); return approve(c); });
  route('POST', '/api/parent/children/:id/lessons/:pack/:version/stop', PARENT, stopLesson);
  route('POST', '/api/parent/children/:id/lessons/:pack/:version/bring-back', PARENT, bringBack);
}
