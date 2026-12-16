// Days of the learning record (docs/LEARNING_RECORD.md section 3.1). A day is a date in the school's
// time zone. That zone is noted in the database once: the day of a worksheet is worked out from the
// time its answer came in, so another zone would move work that was done to another day.
import { HttpError } from './http.js';
import { shared } from './scope.js';
import { addDays } from './learning-base.js';

export const MOST_DAYS = 366;

/** A real calendar date written as YYYY-MM-DD. */
export function isDay(text) {
  if (typeof text !== 'string' || !/^[12]\d{3}-\d{2}-\d{2}$/.test(text)) return false;
  const at = new Date(`${text}T00:00:00Z`);
  return !Number.isNaN(at.getTime()) && at.toISOString().slice(0, 10) === text;
}

const formats = new Map(); // time zone -> the formatter that writes a time as a date there
/** The date of a time in a zone, or null for a number that is no time. */
export function dayOf(zone, ms) {
  if (!formats.has(zone)) formats.set(zone, new Intl.DateTimeFormat('en-CA', { timeZone: zone, year: 'numeric', month: '2-digit', day: '2-digit' }));
  if (!Number.isFinite(new Date(ms).getTime())) return null;
  const day = formats.get(zone).format(new Date(ms));
  return isDay(day) ? day : null;
}

/** The days offered first: from the latest 1 August up to today. */
export function firstSpan(today) {
  const year = Number(today.slice(0, 4));
  return { from: today.slice(5) >= '08-01' ? `${year}-08-01` : `${year - 1}-08-01`, to: today };
}

/** The days asked for, both counted in. */
export function spanOf(from, to) {
  if (!isDay(from) || !isDay(to) || from > to) throw new HttpError(400, 'bad_days');
  if (addDays(from, MOST_DAYS - 1) < to) throw new HttpError(400, 'too_many_days');
  return { from, to };
}

/** The first millisecond of a day in a zone. A day there begins within a day of the same date's midnight in UTC. */
function beginningOf(zone, day) {
  const midnight = Date.parse(`${day}T00:00:00Z`);
  let [before, from] = [midnight - 24 * 3600 * 1000, midnight + 24 * 3600 * 1000];
  while (from - before > 1) {
    const middle = Math.floor((before + from) / 2);
    if (dayOf(zone, middle) < day) before = middle; else from = middle;
  }
  return from;
}
/** The first and the last millisecond of those days. What is read between them is of those days, so a limit on it counts nothing else. */
export const timesOf = (zone, { from, to }) => [beginningOf(zone, from), beginningOf(zone, addDays(to, 1)) - 1];

export class ZoneError extends Error {}
const notedZone = async (db) => (await shared(db).first('SELECT zone FROM record_zone WHERE id = 1'))?.zone ?? null;
/** Refuse to work with another zone than the one noted. Writes nothing. */
export async function checkZone(db, zone) {
  const noted = await notedZone(db);
  if (noted !== null && noted !== zone) {
    throw new ZoneError(`SCHOOL_TZ is "${zone}", but the learning records here are kept in "${noted}". With another time zone, work that was done would move to another day. Set SCHOOL_TZ=${noted} and start again.`);
  }
  return noted;
}
/** Note the zone if none is noted yet, then check it. Of two that start together, the first is kept. */
export async function noteZone(db, zone) {
  if (await checkZone(db, zone) !== null) return;
  await shared(db).run('INSERT INTO record_zone (id, zone) VALUES (1, ?) ON CONFLICT (id) DO NOTHING', zone);
  await checkZone(db, zone);
}
