// Compare the words a child sees or hears. Never use this normalization for audio pins.
import { wordsValue } from './words.mjs';

export const words = text => text.trim().split(/\s+/u).filter(Boolean).length;
export const phrase = text => text.normalize('NFKC').toLowerCase()
  .replace(/[\u00ad\u200b]/gu, '').replace(/[^\p{L}\p{M}\p{N}]+/gu, ' ').trim();
export const contains = (text, part) => Boolean(phrase(part)) && ` ${phrase(text)} `.includes(` ${phrase(part)} `);
export const spoken = n => n.spoken ?? n.text;

// Child-facing copy only. Skills, teacher notes, asset keys and filenames are not child copy.
const adultTerms = [
  /\b(?:MA|ELA|SC|SS|PE|CS|WL)\s*\.\s*(?:K|\d+)\s*\.[a-z\d.]+/i,
  /\b(?:TEKS|B\.?E\.?S\.?T\.? standards?|standard codes?|benchmark|rubric|skill id|learning objective)\b/i,
  /\b(?:unknowns?|equations?|addends?|minuend|subtrahend|regroup(?:ing|ed)?|decompos\w*|bar models?|place.value strategy)\b/i,
  /\b(?:Kokoro|narration.manifest|prototype|audio slots?|TTS|GitHub|JSON|schema|manifest|localStorage|WAV|MP3|developer|inteli3|[a-z]{2}_[a-z0-9_-]+)\b/i,
];
export function childCopy(text, where, fail) {
  const clean = text.normalize('NFKC').replace(/[\p{Pd}\s]+/gu, ' ');
  for (const term of adultTerms) {
    const hit = clean.match(term);
    if (hit) fail('S14', `${where}: adult term or code "${hit[0]}"`);
  }
}

export function checkScript(text, where, fail, caption = true) {
  childCopy(text, where, fail);
  if (caption && words(text) > 40) fail('S2', `${where}: ${words(text)} words exceeds 40`);
  // A formatted amount, fraction or decimal does not acquire a second word from punctuation.
  const clean = text.normalize('NFKC');
  if (words(clean) < 2 || (clean.match(/[\p{L}\p{N}]+/gu) ?? []).length < 2 ||
      !/\p{L}/u.test(clean)) fail('S17', `${where}: a single word or bare number cannot be a clip`);
}

// Consume the longest whole-number name first, so "twenty-one" cannot also
// stand in for a separate option "one". Both picture review and S19 use this.
function numberTokens(text) {
  const tokens = phrase(text.replace(/(\d),(?=\d{3}\b)/g, '$1')).split(' ');
  const numeric = [];
  for (let i = 0; i < tokens.length; i++) {
    const token = tokens[i];
    let n = /^\d+$/.test(token) ? Number(token) : null;
    if (n == null && wordsValue(token) != null) {
      for (let end = Math.min(tokens.length, i + 9); end > i; end--) {
        n = wordsValue(tokens.slice(i, end).join(' '));
        if (n != null) { i = end - 1; break; }
      }
    }
    numeric.push(n ?? token);
  }
  return numeric;
}

// Only the spoken-choice comparison expands operators. Ordinary punctuation
// normalization would turn both "2 + 1" and "2 − 1" into "2 1".
const operators = {
  '+': 'plus', '−': 'minus', '×': 'times', '*': 'times', '÷': 'divided by', '/': 'divided by',
  '=': 'equals', '<': 'less than', '>': 'greater than', '≤': 'less than or equal to', '≥': 'greater than or equal to',
};
function choiceWords(text) {
  const expanded = text.normalize('NFKC')
    .replace(/(\d)\s*\p{Pd}\s*(?=\d)/gu, '$1 minus ')
    .replace(/(\d)\.(?=\d)/gu, '$1 point ')
    .replace(/[+−×*÷/=<>≤≥]/gu, sign => ` ${operators[sign]} `);
  return numberTokens(expanded).join(' ');
}
export function saysOption(text, label) {
  const expected = choiceWords(label);
  return Boolean(expected) && ` ${choiceWords(text)} `.includes(` ${expected} `);
}

// Grouped trays are prompts for picture review, never grounds for rejection.
function quantities(text) {
  const numeric = numberTokens(text);
  const found = new Set(numeric.filter(Number.isFinite));
  const grouped = /(\d+) (?:trays?|groups?|bundles?|rods?) of (\d+)(?: (?:and |plus )?(\d+) (?:singles?|ones?|single gears?))?/g;
  for (const [, count, size, extra] of numeric.join(' ').matchAll(grouped)) {
    found.add(Number(count) * Number(size) + Number(extra ?? 0));
  }
  return found;
}

export function pictureNotes(narration, description, note) {
  const amounts = quantities(narration.text);
  const pictured = quantities(description);
  const missing = [...amounts].filter(n => !pictured.has(n));
  if (missing.length) note(`S11 ${narration.clip}: compare ${missing.join(', ')} with the picture, groups and direction.`);
  if (!amounts.size) note(`A2 ${narration.clip}: no evident quantity. Review the picture in context.`);
}

// Keep each protected sentence intact. A decimal point within a number is not a sentence end.
export function protectedText(blocks) {
  const sentences = new Map();
  for (const block of blocks) {
    if (block.kind !== 'passage') continue;
    // Quotation marks and closing brackets can sit between the stop and the space.
    const lines = block.text.split(/[.!?。！？]+["'\p{Pf}\p{Pe}]*(?=\s|$)/u);
    for (const line of [block.text, ...lines]) {
      const normalized = phrase(line);
      if (normalized) sentences.set(normalized, block.id);
    }
  }
  return sentences;
}

// Each state is the length (in words) of an unfinished protected sentence. A correct
// first try goes straight to the next scene. Misses add reachable prefixes separately.
// Never join different voices, caption and spoken paths, or sibling alternatives.
function splitAcross(story, field, sentence) {
  const target = sentence.split(' ');
  function advance(previous, narration) {
    const tokens = phrase(field(narration)).split(' ');
    const next = new Set();
    for (const offset of previous) {
      const count = Math.min(target.length - offset, tokens.length);
      if (tokens.slice(0, count).every((word, i) => word === target[offset + i])) {
        if (offset + count === target.length) return null;
        next.add(offset + count);
      }
    }
    for (let len = 1; len < target.length && len <= tokens.length; len++) {
      if (tokens.slice(-len).every((word, i) => word === target[i])) next.add(len);
    }
    return next;
  }
  let states = new Set();
  for (const scene of story.scenes) {
    states = advance(states, scene.narration);
    if (!states) return true;
    if (!scene.miss) continue;
    let misses = new Set(states);
    for (const clip of [scene.miss.narration, scene.miss.narration, story.calmLine].filter(Boolean)) {
      misses = advance(misses, clip);
      if (!misses) return true;
      for (const offset of misses) states.add(offset);
    }
  }
  return false;
}

export function checkSilence(story, scripts, labels, passages, fail, note) {
  const copies = [...scripts.flatMap(n => [n.text, spoken(n)]), ...labels];
  for (const [sentence, id] of passages) {
    if (copies.some(text => contains(text, sentence))) {
      fail('S18', `${story.id}: independent reading from ${id} appears in story copy`);
    } else if ([n => n.text, spoken].some(field => splitAcross(story, field, sentence))) {
      note(`S18 ${story.id}: review passage ${id} split across reachable clips.`);
    }
  }
}
