// Small checks shared by the lesson format's rules (docs/LESSON_FORMAT_SPEC.md). No file access.

export const ID = /^[a-z][a-z0-9-]{0,39}$/;
export const ROW_ID = /^[a-z0-9][a-z0-9-]{0,39}$/;
export const HEX64 = /^[0-9a-f]{64}$/;
export const STANDARD_KEY = /^[a-z][a-z-]{1,30}\/[A-Za-z0-9.]{3,40}$/;

export const isObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
export const isText = (v, max) => typeof v === 'string' && v.trim().length > 0 && v.length <= max;
export const whole = (v, min, max) => Number.isSafeInteger(v) && v >= min && v <= max;
export const isList = (v, min, max) => Array.isArray(v) && v.length >= min && v.length <= max;
export const distinct = (v) => new Set(v).size === v.length;

/** Text as a reader sees it: runs of spaces and line breaks count as one space. */
export const norm = (s) => String(s).replace(/\s+/g, ' ').trim();

/**
 * An object with exactly these fields. Says what is missing and what is not a field of the format.
 * @returns {boolean} whether the value is an object (so its fields can be looked at)
 */
export function fields(bad, where, value, required, optional = []) {
  if (!isObject(value)) { bad(`${where}: must be an object`); return false; }
  for (const name of required) if (!(name in value)) bad(`${where}: "${name}" is missing`);
  for (const name of Object.keys(value)) {
    if (!required.includes(name) && !optional.includes(name)) bad(`${where}: "${name}" is not a field of the format`);
  }
  return true;
}

/** Does this text contain this whole number, not as part of a longer number? */
export const mentionsNumber = (text, n) => new RegExp(`(^|[^0-9])${n}([^0-9]|$)`).test(String(text));

/** One text for a piece of plain data, the same whatever order an object's fields were typed in. A list keeps its order. */
export function canon(value) {
  if (Array.isArray(value)) return `[${value.map(canon).join(',')}]`;
  if (isObject(value)) return `{${Object.keys(value).sort().map((k) => `${JSON.stringify(k)}:${canon(value[k])}`).join(',')}}`;
  return JSON.stringify(value) ?? 'null';
}

/** Every text found anywhere inside a piece of plain data. */
export function textsIn(value) {
  if (typeof value === 'string') return [value];
  if (Array.isArray(value)) return value.flatMap(textsIn);
  if (isObject(value)) return Object.values(value).flatMap(textsIn);
  return [];
}
