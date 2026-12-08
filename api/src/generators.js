// Versioned question generators. A generated question is identified by generator id + version +
// parameters + seed + index, and the same identity always rebuilds the same question and answer.
// The server uses this both to hand questions to the browser and to grade them later, so nothing
// the browser sends can change what the right answer is.
//
// A generator version is never edited once a pack using it has been approved: a change in behaviour
// is a new version number, registered beside the old one.
//
// One dated exception, by the parent's direct instruction of 2026-12-08 and for this repair only
// (docs/QUESTION_SENSE_REPAIR.md): three version-1 generators could ask a question that gives away
// its own answer ("What number is 6?"). They are corrected in place, but ONLY for sessions created
// after the repair. Such a session's seed begins with CORRECTED_SEED_MARK, which no earlier seed
// can contain. A seed without the mark takes exactly the old draw, so every question of a session
// that already exists is rebuilt as it was asked. The mark keeps this meaning for good: it must
// never be reused for another behaviour. This exception does not loosen the rule above.

// Deterministic randomness.
function fnv1a(text) {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i += 1) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}
function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
/** A random source that depends only on the given identity parts. */
export function rngFor(...parts) {
  const rand = mulberry32(fnv1a(parts.join('|')));
  return {
    int: (min, max) => min + Math.floor(rand() * (max - min + 1)),
    shuffle: (list) => {
      const out = [...list];
      for (let i = out.length - 1; i > 0; i -= 1) {
        const j = Math.floor(rand() * (i + 1));
        [out[i], out[j]] = [out[j], out[i]];
      }
      return out;
    },
  };
}

// Number helpers.
const ONES = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve',
  'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'];
const TENS = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];

/** Word form for 0 to 1,000, without "and" (four hundred sixty-two). */
export function numberWords(n) {
  if (!Number.isInteger(n) || n < 0 || n > 1000) throw new RangeError(`numberWords supports 0 to 1000 (got ${n})`);
  if (n === 1000) return 'one thousand';
  const parts = [];
  const hundreds = Math.floor(n / 100);
  const rest = n % 100;
  if (hundreds) parts.push(`${ONES[hundreds]} hundred`);
  if (rest >= 20) parts.push(rest % 10 ? `${TENS[Math.floor(rest / 10)]}-${ONES[rest % 10]}` : TENS[Math.floor(rest / 10)]);
  else if (rest > 0 || n === 0) parts.push(ONES[rest]);
  return parts.join(' ');
}

/** Expanded form with the zero parts left out: 407 -> "400 + 7". */
export function expandedForm(n) {
  const parts = [Math.floor(n / 100) * 100, Math.floor((n % 100) / 10) * 10, n % 10].filter((p) => p > 0);
  return parts.length ? parts.join(' + ') : '0';
}

/** Three wrong numbers a child might plausibly choose instead of n, all different, all 0 to 1000. */
function nearMisses(n, rng) {
  const h = Math.floor(n / 100);
  const t = Math.floor((n % 100) / 10);
  const o = n % 10;
  const candidates = [
    h * 100 + o * 10 + t,       // tens and ones swapped
    t * 100 + h * 10 + o,       // hundreds and tens swapped
    o * 100 + t * 10 + h,       // read backwards
    h * 10 + t,                 // a place dropped
    n + 10, n - 10, n + 100, n - 100, n + 1, n - 1,
  ];
  const out = [];
  for (const c of rng.shuffle(candidates)) {
    if (c !== n && c >= 0 && c <= 1000 && !out.includes(c)) out.push(c);
    if (out.length === 3) break;
  }
  return out;
}

const range = (params) => {
  const min = params?.min;
  const max = params?.max;
  if (!Number.isInteger(min) || !Number.isInteger(max) || min < 0 || max > 1000 || min > max) return null;
  return { min, max };
};
const rangeProblem = (params) => {
  const r = range(params);
  if (!r) return 'params need whole numbers min and max with 0 <= min <= max <= 1000';
  if (r.max - r.min < 30) return 'the range must span at least 30 numbers so questions do not repeat';
  return null;
};

function choiceQuestion({ prompt, narration, correct, wrong, rng, visual }) {
  const options = rng.shuffle([correct, ...wrong]);
  return { type: 'choice', prompt, narration, options, answer: { index: options.indexOf(correct) }, ...(visual ? { visual } : {}) };
}

// The registry.
// ask(n, rng) builds the question about the number n. faulty(n) says that question would teach
// nothing (see the exception at the top). `key` names what is being asked, so the caller can keep
// the questions within one stage distinct.
/** The seed of every session created since the question repair begins with this. */
export const CORRECTED_SEED_MARK = 'q2.';
const corrected = (seed) => String(seed).startsWith(CORRECTED_SEED_MARK);
const nonZeroParts = (n) => [Math.floor(n / 100), Math.floor((n % 100) / 10), n % 10].filter((d) => d > 0).length;
const onePart = (n) => nonZeroParts(n) < 2;
const never = () => false;

const GENERATORS = {
  'expanded-to-standard@1': {
    faulty: onePart,   // "What number is 6?" shows its own answer
    ask(n) {
      const expanded = expandedForm(n);
      return {
        type: 'number-entry', prompt: `What number is ${expanded}?`,
        narration: `What number is ${expanded.replaceAll('+', 'plus')}?`,
        answer: { equals: n }, hint: 'Each part tells you one digit: hundreds, then tens, then ones.',
      };
    },
  },
  'blocks-to-standard@1': {
    faulty: (n) => n === 0,   // an empty picture
    ask(n) {
      return {
        type: 'number-entry', prompt: 'What number do the blocks show?', narration: 'What number do the blocks show?',
        visual: { kind: 'base-ten', value: n },
        answer: { equals: n }, hint: 'Count the hundreds squares, then the tens rods, then the single ones.',
      };
    },
  },
  'word-to-standard@1': {
    faulty: never,
    ask(n, rng) {
      const words = numberWords(n);
      return {
        ...choiceQuestion({ prompt: `Which number is "${words}"?`, narration: `Which number is ${words}?`, correct: String(n), wrong: nearMisses(n, rng).map(String), rng }),
        hint: 'Say the words slowly. The word before "hundred" is the first digit.',
      };
    },
  },
  'standard-to-expanded@1': {
    faulty: onePart,   // the right choice for 300 would be "300": nothing is expanded
    ask(n, rng) {
      return {
        ...choiceQuestion({ prompt: `Which one shows ${n} in expanded form?`, narration: `Which one shows ${n} in expanded form?`, correct: expandedForm(n), wrong: nearMisses(n, rng).map(expandedForm), rng }),
        hint: 'Expanded form breaks the number into hundreds, tens, and ones.',
      };
    },
  },
  'standard-to-word@1': {
    faulty: never,
    ask(n, rng) {
      return {
        ...choiceQuestion({ prompt: `Which words say ${n}?`, narration: 'Which words say this number?', correct: numberWords(n), wrong: nearMisses(n, rng).map(numberWords), rng }),
        hint: 'Read the hundreds digit first, then the tens and ones together.',
      };
    },
  },
};

/** The numbers of a range that a generator may ask about in a session created since the repair. */
export function usableNumbers(id, version, params) {
  const def = GENERATORS[generatorKey(id, version)];
  const r = range(params);
  if (!def || !r) return [];
  const out = [];
  for (let n = r.min; n <= r.max; n += 1) if (!def.faulty(n)) out.push(n);
  return out;
}
/** For the checks: the generator's own question about n, and whether it counts n as faulty. */
export const questionAbout = (id, version, n, rng) => GENERATORS[generatorKey(id, version)].ask(n, rng);
export const isFaulty = (id, version, n) => GENERATORS[generatorKey(id, version)].faulty(n);

/**
 * One question. The first draw is the same for every seed. Only a session created since the
 * repair (a marked seed) replaces a faulty number, by one more draw from the usable numbers of the
 * range, so nothing loops. An unmarked seed keeps whatever was drawn.
 */
function make(id, version, params, rng, repair) {
  const def = GENERATORS[generatorKey(id, version)];
  let n = rng.int(params.min, params.max);
  if (repair && def.faulty(n)) {
    const usable = usableNumbers(id, version, params);
    if (usable.length > 0) n = usable[rng.int(0, usable.length - 1)];
  }
  return { key: `n${n}`, question: def.ask(n, rng) };
}

/**
 * For a session created since the repair, when the re-rolls all landed on numbers already used:
 * one draw from the usable numbers the stage has not asked yet. Null only when none is left, which
 * a lesson that passed validatePack cannot reach.
 */
function firstUnused({ id, version, params, seed, slot, index, taken }) {
  const name = generatorKey(id, version);
  const left = usableNumbers(id, version, params).filter((n) => !taken.has(`${name}:n${n}`));
  if (left.length === 0) return null;
  const rng = rngFor(name, JSON.stringify(params), seed, slot, index, 'unused');
  const n = left[rng.int(0, left.length - 1)];
  taken.add(`${name}:n${n}`);
  return GENERATORS[name].ask(n, rng);
}

export const generatorKey = (id, version) => `${id}@${version}`;
export const knownGenerator = (id, version) => Object.hasOwn(GENERATORS, generatorKey(id, version));
/** A problem with this generator entry, or null. */
export function generatorProblem(id, version, params) {
  const def = GENERATORS[generatorKey(id, version)];
  if (!def) return `unknown generator ${id} version ${version}`;
  const problem = rangeProblem(params);
  if (problem) return problem;
  if (usableNumbers(id, version, params).length < 30) return 'the range must hold at least 30 numbers that make a sensible question';
  return null;
}

/**
 * Build `count` questions for one generator entry. Each question depends only on (generator,
 * version, params, seed, slot, index). If a question repeats one already used in the stage (same
 * `key` within `taken`), a deterministic re-roll picks the next candidate, so the result is still a
 * pure function of the inputs. A session created since the repair cannot run out of re-rolls while
 * an unused usable number remains (firstUnused); an earlier session behaves exactly as it did.
 */
export function generate({ id, version, params, seed, slot, count, taken }) {
  const def = GENERATORS[generatorKey(id, version)];
  if (!def) throw new Error(`unknown generator ${id} version ${version}`);
  const out = [];
  for (let index = 0; index < count; index += 1) {
    let made = null;
    for (let reroll = 0; reroll < 200 && !made; reroll += 1) {
      const candidate = make(id, version, params, rngFor(generatorKey(id, version), JSON.stringify(params), seed, slot, index, reroll), corrected(seed));
      const key = `${generatorKey(id, version)}:${candidate.key}`;
      if (!taken.has(key)) { taken.add(key); made = candidate.question; }
    }
    if (!made && corrected(seed)) made = firstUnused({ id, version, params, seed, slot, index, taken });
    if (!made) throw new Error(`generator ${id} could not make ${count} distinct questions`);
    out.push({ id: `g${slot}.${index}`, generator: { id, version, params, seed, slot, index }, ...made });
  }
  return out;
}
