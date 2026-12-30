// Story recordings on this computer (docs/handoffs/claude-story-p2-local-audio-and-child-lessons-spec-v2,
// part 1, and claude-story-p2-operator-pack-ui-spec-v2, C.2).
//
//   <data folder>/story-media/
//     clips/<sha256>.mp3                    recordings, named by their own hash
//     stages/<stage>/ingest/<story>.<voice>.r<revision>.json   signed packs of one verified stage
//     installed.json                        the inventory, written last by the install step
//
// The server never writes here. It reads the inventory once, at start, and only what the inventory
// names. It trusts the inventory's hashes, not its claims: every pack file and every clip is hashed
// again when it is read, and every pack's signature is checked by ingestVoicePack.
import { constants, lstatSync, realpathSync } from 'node:fs';
import { open } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import path from 'node:path';
import { ingestVoicePack } from '../../api/src/story-media.js';

export const INSTALLED_SCHEMA = 'gek-story-media-installed/1';
export const NO_KEY_LINE = 'Not checked this start: no key is set. If this pack was taken in before, it is unchanged.';
const MAX_CLIP_BYTES = 1_000_000;
const MAX_PACK_BYTES = 262_144;
const MAX_INVENTORY_BYTES = 8_000_000;
const SHA256 = /^[0-9a-f]{64}$/;
const PACK_PATH = /^stages\/([0-9a-f]{64})\/ingest\/([a-z0-9][a-z0-9-]{0,40})\.([a-z]{2}_[a-z0-9]{1,30})\.r([1-9][0-9]{0,6})\.json$/;
const sha = (bytes) => createHash('sha256').update(bytes).digest('hex');
const whole = (n, min, max) => Number.isInteger(n) && n >= min && n <= max;

/** True if `dir` is a real folder, not a link to one. */
function plainFolder(dir) {
  try { const s = lstatSync(dir); return s.isDirectory() && !s.isSymbolicLink(); } catch { return false; }
}

/**
 * The bytes of one regular file of at most `max` bytes, or a sentence saying why not. A link is
 * never followed, and the folder the file is in must really be inside `root`.
 */
async function readPlain(root, relative, max) {
  const file = path.join(root, relative);
  let inside;
  try { inside = realpathSync(path.dirname(file)) === path.join(realpathSync(root), path.dirname(relative)); } catch { return { problem: 'it is not there' }; }
  if (!inside) return { problem: 'its folder is a link to somewhere else' };
  let handle;
  try {
    handle = await open(file, constants.O_RDONLY | constants.O_NOFOLLOW);
  } catch (err) {
    return { problem: err.code === 'ENOENT' ? 'it is not there' : err.code === 'ELOOP' || err.code === 'EMLINK' ? 'it is a link, not a file' : `it cannot be read (${err.code ?? 'error'})` };
  }
  try {
    const stat = await handle.stat();
    if (!stat.isFile()) return { problem: 'it is not a file' };
    if (stat.size > max) return { problem: `it is larger than ${max} bytes` };
    return { bytes: new Uint8Array(await handle.readFile()) };
  } catch (err) {
    return { problem: `it cannot be read (${err.code ?? 'error'})` };
  } finally {
    await handle.close();
  }
}

/**
 * The clip store the application is given (env.storyMedia). `get` answers null unless the name is a
 * SHA-256, the file is a regular file of at most 1,000,000 bytes, and the bytes read have that hash.
 */
export function localClipStore(dataDir) {
  const root = path.join(dataDir, 'story-media');
  return {
    get: async (digest) => {
      if (typeof digest !== 'string' || !SHA256.test(digest)) return null;
      // A story-media folder that is a link is not read. A clips folder that is one is refused by readPlain.
      if (!plainFolder(root)) return null;
      const read = await readPlain(root, path.join('clips', `${digest}.mp3`), MAX_CLIP_BYTES);
      return read.bytes && read.bytes.length > 0 && sha(read.bytes) === digest ? read.bytes : null;
    },
  };
}

/** Why the inventory cannot be used, as a sentence, or null. */
function inventoryProblem(inventory) {
  if (!inventory || typeof inventory !== 'object' || Array.isArray(inventory)) return 'it is not an inventory';
  if (inventory.schema !== INSTALLED_SCHEMA) return `its schema is not ${INSTALLED_SCHEMA}`;
  if (!Array.isArray(inventory.stages)) return 'it has no list of stages';
  const seen = new Set();
  for (const stage of inventory.stages) {
    if (!stage || typeof stage !== 'object' || !SHA256.test(stage.stage ?? '') || !whole(stage.installedAt, 0, Number.MAX_SAFE_INTEGER) || !Array.isArray(stage.packs)) return 'a stage in it is not written as a stage';
    if (seen.has(stage.stage)) return `it lists stage ${stage.stage.slice(0, 12)} twice`;
    seen.add(stage.stage);
    for (const pack of stage.packs) {
      const named = pack && typeof pack === 'object' && typeof pack.path === 'string' ? PACK_PATH.exec(pack.path) : null;
      if (!named || named[1] !== stage.stage) return `a pack path in stage ${stage.stage.slice(0, 12)} is not stages/<stage>/ingest/<story>.<voice>.r<revision>.json`;
      if (!whole(pack.bytes, 1, MAX_PACK_BYTES) || !SHA256.test(pack.sha256 ?? '')) return `${pack.path}: its size or hash is not written as one`;
      if (!Array.isArray(pack.clips) || pack.clips.length < 1 || pack.clips.length > 40
        || !pack.clips.every((clip) => clip && SHA256.test(clip.sha256 ?? '') && whole(clip.bytes, 1, MAX_CLIP_BYTES))) return `${pack.path}: its list of recordings is not written as one`;
    }
  }
  return null;
}

/**
 * Take in every pack the inventory names, as drafts. One bad file does not stop the others.
 * A missing story-media folder or a missing inventory means none, and is no problem.
 * @returns {Promise<{ file: string, problem: string }[]>} what could not be taken in
 */
export async function takeInInstalled(db, config, dataDir, now) {
  const root = path.join(dataDir, 'story-media');
  const INVENTORY = 'story-media/installed.json';
  try { lstatSync(root); } catch { return []; }
  if (!plainFolder(root)) return [{ file: 'story-media', problem: 'it is not a folder; no recording was taken in' }];
  const listed = await readPlain(root, 'installed.json', MAX_INVENTORY_BYTES);
  if (listed.problem === 'it is not there') return [];
  if (listed.problem) return [{ file: INVENTORY, problem: `${listed.problem}; no recording was taken in` }];
  let inventory;
  try { inventory = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(listed.bytes)); } catch { return [{ file: INVENTORY, problem: 'it is not JSON; no recording was taken in' }]; }
  const why = inventoryProblem(inventory);
  if (why) return [{ file: INVENTORY, problem: `${why}; no recording was taken in` }];

  const problems = [];
  for (const stage of inventory.stages) {
    for (const entry of stage.packs) {
      const file = `story-media/${entry.path}`;
      const refuse = (problem) => problems.push({ file, problem });
      const read = await readPlain(root, entry.path, MAX_PACK_BYTES);
      if (read.problem) { refuse(read.problem); continue; }
      if (read.bytes.length !== entry.bytes || sha(read.bytes) !== entry.sha256) { refuse('it is not the file that was installed: its size or hash differs from the inventory'); continue; }
      let pack;
      try { pack = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(read.bytes)); } catch { refuse('it is not JSON'); continue; }
      const [, , storyId, voiceId, revision] = PACK_PATH.exec(entry.path);
      if (!pack || pack.storyId !== storyId || pack.voiceId !== voiceId || pack.revision !== Number(revision)) { refuse('its story, voice or revision is not the one its file name says'); continue; }
      // The size of a clip is not signed. What vouches for it here is the inventory, which must agree with the pack, in the pack's order.
      const same = Array.isArray(pack.clips) && pack.clips.length === entry.clips.length && pack.clips.every((clip, i) => clip && clip.sha256 === entry.clips[i].sha256 && clip.bytes === entry.clips[i].bytes);
      if (!same) { refuse('its recordings are not the ones the inventory lists for it'); continue; }
      if (!config.storyPackKey) { refuse(NO_KEY_LINE); continue; }
      let refusal;
      try { refusal = await ingestVoicePack(db, config, pack, now); } catch (err) { refusal = `it could not be stored: ${err.message}`; }
      if (refusal) refuse(refusal);
    }
  }
  return problems;
}
