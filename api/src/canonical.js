// One written form for a value, whatever order its keys were given in, so two values can be
// compared as text. Used to decide whether an attempt id sent again carries the same answer.

/** JSON with every object's keys in sorted order. */
export function canonical(value) {
  if (Array.isArray(value)) return `[${value.map(canonical).join(',')}]`;
  if (value !== null && typeof value === 'object') {
    return `{${Object.keys(value).sort().map((key) => `${JSON.stringify(key)}:${canonical(value[key])}`).join(',')}}`;
  }
  return JSON.stringify(value) ?? 'null';
}

/**
 * Whether an incoming answer says the same as the answer that was stored after validation: every
 * field of the stored answer has the same value in the incoming one. Fields the server never
 * stored are not compared.
 */
export function sameStoredValue(stored, incoming) {
  if (incoming === null || typeof incoming !== 'object' || Array.isArray(incoming)) return false;
  return Object.keys(stored).every((key) => Object.hasOwn(incoming, key) && canonical(incoming[key]) === canonical(stored[key]));
}
