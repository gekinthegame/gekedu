// Numbers written in words, and the parent's five marking rules for them (D27, 2026-12-08):
//   1. Capital letters, extra spaces, spaces at the ends and commas are ignored.
//   2. A hyphen or a single space between the tens word and the ones word are both right.
//   3. "and" straight after "hundred" is accepted; the key shows the form without it.
//   4. Any digit in the answer makes it wrong.
//   5. A misspelling is wrong ("fourty").
// Whole numbers from 0 to 999,999.

const ONES = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine'];
const TEENS = ['ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'];
const TENS = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];
export const MAX_WORDS_NUMBER = 999_999;

function belowThousand(n) {
  const parts = [];
  if (n >= 100) parts.push(ONES[Math.floor(n / 100)], 'hundred');
  const rest = n % 100;
  if (rest >= 20) parts.push(rest % 10 === 0 ? TENS[rest / 10] : `${TENS[Math.floor(rest / 10)]}-${ONES[rest % 10]}`);
  else if (rest >= 10) parts.push(TEENS[rest - 10]);
  else if (rest > 0) parts.push(ONES[rest]);
  return parts.join(' ');
}

/** The one form a key shows: lower case, a hyphen in twenty-one, no "and", no commas. */
export function canonicalWords(n) {
  if (!Number.isSafeInteger(n) || n < 0 || n > MAX_WORDS_NUMBER) return null;
  if (n === 0) return ONES[0];
  const thousands = Math.floor(n / 1000);
  const rest = n % 1000;
  return [thousands > 0 ? `${belowThousand(thousands)} thousand` : '', rest > 0 ? belowThousand(rest) : ''].filter(Boolean).join(' ');
}

const digitWord = (word) => { const i = ONES.indexOf(word); return i >= 1 ? i : null; };
const tensWord = (word) => { const i = TENS.indexOf(word); return i >= 2 ? i * 10 : null; };

/** Reads the tens and ones at the front of the words: "forty-five", "forty five", "forty", "twelve", "five". */
function takeTensOnes(words) {
  const first = words[0];
  if (first === undefined) return null;
  const teen = TEENS.indexOf(first);
  if (teen >= 0) return { value: 10 + teen, used: 1 };
  if (first.includes('-')) {
    const [tens, ones, more] = first.split('-');
    const value = more === undefined && tensWord(tens) !== null && digitWord(ones) !== null ? tensWord(tens) + digitWord(ones) : null;
    return value === null ? null : { value, used: 1 };
  }
  if (tensWord(first) !== null) {
    const ones = digitWord(words[1]);
    return ones === null ? { value: tensWord(first), used: 1 } : { value: tensWord(first) + ones, used: 2 };
  }
  return digitWord(first) === null ? null : { value: digitWord(first), used: 1 };
}

/** Reads a number from 1 to 999 at the front of the words. "and" may follow "hundred" only when more follows. */
function takeBelowThousand(words) {
  let value = 0;
  let used = 0;
  if (digitWord(words[0]) !== null && words[1] === 'hundred') {
    value = digitWord(words[0]) * 100;
    used = 2;
    const hasAnd = words[2] === 'and';
    const rest = takeTensOnes(words.slice(hasAnd ? 3 : 2));
    if (rest) return { value: value + rest.value, used: used + (hasAnd ? 1 : 0) + rest.used };
    return hasAnd ? null : { value, used };
  }
  return takeTensOnes(words);
}

/**
 * The number a child's words say, by the five rules, or null when they are not a number in words.
 * @param {string} answer what the child wrote
 * @returns {number|null}
 */
export function wordsValue(answer) {
  if (typeof answer !== 'string' || /[0-9]/.test(answer)) return null;
  const words = answer.toLowerCase().replace(/,/g, ' ').trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return null;
  if (words.length === 1 && words[0] === ONES[0]) return 0;
  const first = takeBelowThousand(words);
  if (!first) return null;
  if (first.used === words.length) return first.value;
  if (words[first.used] !== 'thousand') return null;
  const after = words.slice(first.used + 1);
  if (after.length === 0) return first.value * 1000;
  const rest = takeBelowThousand(after);
  return rest && rest.used === after.length ? first.value * 1000 + rest.value : null;
}

/**
 * Every count a text gives for a thing: "2 hundreds", "two hundreds" and "twenty-one dots" each
 * give a number for their noun. Used to hold a figure's description to the figure.
 * @param {string} text
 * @param {string} noun a pattern for the thing counted, such as "hundreds?"
 * @returns {number[]} the counts, in the order they appear
 */
export function countsOf(text, noun) {
  const found = [...String(text).matchAll(new RegExp(`(\\d+|[A-Za-z]+(?:-[A-Za-z]+)?)\\s+(?:${noun})(?![A-Za-z-])`, 'g'))];
  return found.map((m) => (/^\d+$/.test(m[1]) ? Number(m[1]) : wordsValue(m[1]))).filter((n) => n !== null);
}
