// Pools and draws (docs/LESSON_FORMAT.md section 3.8): which questions a sitting can reach, and
// the exact questions one sitting is dealt. Pure functions over an already checked lesson.
//
// The dealing method is frozen for format 1 (docs/LESSON_FORMAT_SPEC.md section 8). Changing any
// step of it changes what an old sitting rebuilds to, so it is a new format version, never an edit.
import { createHash } from 'node:crypto';

export const DRAW_METHOD = 'gek-lesson-draw/1';

/** The text filled into a family's pattern for one row. */
export const fill = (text, values) => text.replace(/\{([a-z][a-z0-9]*)\}/g, (whole, name) => (name in values ? String(values[name]) : whole));
export function fillData(value, values) {
  if (typeof value === 'string') return fill(value, values);
  if (Array.isArray(value)) return value.map((v) => fillData(v, values));
  if (value !== null && typeof value === 'object') return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, fillData(v, values)]));
  return value;
}
export const placeholdersIn = (texts) => [...new Set(texts.flatMap((t) => [...t.matchAll(/\{([a-z][a-z0-9]*)\}/g)].map((m) => m[1])))];

/**
 * Every question a child could meet, by identity: a written question's id, or family/row.
 * @returns {Map<string, { identity: string, type: string, prompt: string, hint?: string, data: object, figure?: object, family?: string }>}
 */
export function itemsOf(lesson) {
  const items = new Map();
  for (const q of lesson.questions) items.set(q.id, { identity: q.id, ...q });
  for (const family of lesson.families) {
    for (const row of family.rows) {
      const identity = `${family.id}/${row.id}`;
      const item = { identity, type: family.type, prompt: fill(family.prompt, row.values), data: fillData(family.data, row.values), family: family.id };
      if ('passageId' in family) item.passageId = family.passageId;
      if ('hint' in family) item.hint = fill(family.hint, row.values);
      items.set(identity, item);
    }
  }
  return items;
}

/** Every sitting of a lesson: each game stage and each check, with its draws in order. */
export function sittingsOf(lesson) {
  const stages = lesson.stages.map((stage) => ({ kind: 'stage', name: stage.name, draws: stage.segments.map((s) => s.draw), roles: stage.segments.map((s) => s.role) }));
  const checks = Object.entries(lesson.checks).map(([name, check]) => ({ kind: 'check', name, draws: check.draws, passPercent: check.passPercent }));
  return [...stages, ...checks];
}

/** Every place an identity can be reached from in one sitting: [identity, "pool p" | "by name"]. */
export function reachOf(lesson, sitting) {
  const places = [];
  const pools = new Set();
  for (const draw of sitting.draws) {
    if ('named' in draw) for (const identity of draw.named) places.push([identity, 'by name']);
    else pools.add(draw.pool);
  }
  for (const pool of pools) for (const identity of lesson.pools[pool] ?? []) places.push([identity, `pool ${pool}`]);
  return places;
}
export const asked = (sitting) => sitting.draws.reduce((sum, draw) => sum + ('named' in draw ? draw.named.length : draw.count), 0);
export const reachable = (lesson, sitting) => new Set(reachOf(lesson, sitting).map(([identity]) => identity));

/** A stream of whole numbers from 0 to 2^32 - 1, fixed by the key text. */
function stream(keyText) {
  let block = Buffer.alloc(0);
  let at = 0;
  let counter = 0;
  return () => {
    if (at + 4 > block.length) {
      block = createHash('sha256').update(`${keyText}\n${counter}`, 'utf8').digest();
      counter += 1;
      at = 0;
    }
    at += 4;
    return block.readUInt32BE(at - 4);
  };
}

/**
 * The one order of a pool for one sitting: sorted by identity, then shuffled once.
 * @param {{ lessonHash: string, sitting: { kind: string, name: string }, pool: string, seed: string, members: string[] }} input
 */
export function poolOrder({ lessonHash, sitting, pool, seed, members }) {
  const order = [...members].sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));
  const next = stream([DRAW_METHOD, lessonHash, `${sitting.kind}:${sitting.name}`, pool, seed].join('\n'));
  for (let i = order.length - 1; i > 0; i -= 1) {
    const limit = Math.floor(2 ** 32 / (i + 1)) * (i + 1);
    let n = next();
    while (n >= limit) n = next();
    const j = n % (i + 1);
    [order[i], order[j]] = [order[j], order[i]];
  }
  return order;
}

/**
 * The questions of one sitting, draw by draw. Each pool is shuffled once for the sitting; draws
 * from it take the next questions of that order, so nothing is handed out twice.
 * @param {object} lesson a lesson the checker accepted
 * @param {string} lessonHash the identity of the lesson version's folder
 * @param {{ kind: 'stage'|'check', name: string, draws: object[] }} sitting one of sittingsOf(lesson)
 * @param {string} seed the session's seed
 * @returns {string[][]} the identities each draw is given, in order
 */
export function dealSitting(lesson, lessonHash, sitting, seed) {
  if (typeof seed !== 'string' || seed.length === 0 || seed.length > 80) throw new Error('a sitting needs a seed of 1 to 80 characters');
  const orders = new Map();
  const taken = new Map();
  const given = new Set();
  return sitting.draws.map((draw) => {
    let identities = draw.named;
    if ('pool' in draw) {
      if (!orders.has(draw.pool)) orders.set(draw.pool, poolOrder({ lessonHash, sitting, pool: draw.pool, seed, members: lesson.pools[draw.pool] }));
      const from = taken.get(draw.pool) ?? 0;
      identities = orders.get(draw.pool).slice(from, from + draw.count);
      taken.set(draw.pool, from + draw.count);
      if (identities.length !== draw.count) throw new Error(`pool ${draw.pool} ran out in ${sitting.kind} ${sitting.name}`);
    }
    for (const identity of identities) {
      if (given.has(identity)) throw new Error(`${identity} would be asked twice in ${sitting.kind} ${sitting.name}`);
      given.add(identity);
    }
    return [...identities];
  });
}
