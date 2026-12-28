/**
 * Standalone record-level & log-level validator for PE Parent Activity Log v1.1.0.
 * Enforces everything JSON Schema Draft 2020-12 checks PLUS runtime calendar validity,
 * grade-matched published benchmark membership, and non-self-referential/acyclic
 * supersedesEntryId chains (closing all @chad #4009 findings).
 */

export function isCalendarDateValid(dateStr) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateStr);
  if (!m) return false;
  const [, ys, ms, ds] = m;
  const y = Number(ys), mo = Number(ms), d = Number(ds);
  if (mo < 1 || mo > 12 || d < 1 || d > 31) return false;
  const dt = new Date(Date.UTC(y, mo - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === mo - 1 && dt.getUTCDate() === d;
}

export function isUtcDateTimeValid(ts) {
  const m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2}):(\d{2})Z$/.exec(ts);
  if (!m) return false;
  const [, ys, ms, ds, hs, mins, ss] = m;
  if (!isCalendarDateValid(`${ys}-${ms}-${ds}`)) return false;
  const h = Number(hs), mi = Number(mins), s = Number(ss);
  return h >= 0 && h <= 23 && mi >= 0 && mi <= 59 && s >= 0 && s <= 59;
}

export function validateRecord(entry, schema, { kCodes, g1Codes, allowIllustrative = false } = {}) {
  const errors = [];
  if (!entry || typeof entry !== 'object' || Array.isArray(entry)) {
    return ['entry must be a JSON object'];
  }
  const props = schema.properties;
  for (const req of schema.required) {
    if (!(req in entry)) errors.push(`missing required field: ${req}`);
  }
  for (const k of Object.keys(entry)) {
    if (!(k in props)) errors.push(`unexpected field: ${k}`);
  }
  if (entry.schemaVersion !== props.schemaVersion.const) {
    errors.push(`schemaVersion must be ${props.schemaVersion.const}`);
  }
  if (typeof entry.entryId !== 'string' || !new RegExp(props.entryId.pattern).test(entry.entryId) || entry.entryId.length > props.entryId.maxLength) {
    errors.push(`invalid entryId: ${entry.entryId}`);
  }
  if (!props.learnerGrade.enum.includes(entry.learnerGrade)) {
    errors.push(`invalid learnerGrade: ${entry.learnerGrade}`);
  }
  if (typeof entry.activityDate !== 'string' || !isCalendarDateValid(entry.activityDate)) {
    errors.push(`invalid calendar activityDate: ${entry.activityDate}`);
  }
  if (!props.category.enum.includes(entry.category)) {
    errors.push(`invalid category: ${entry.category}`);
  }
  if (typeof entry.activityTitle !== 'string' || entry.activityTitle.length < 1 || entry.activityTitle.length > props.activityTitle.maxLength) {
    errors.push('invalid activityTitle');
  }
  if (!Number.isInteger(entry.durationMinutes) || entry.durationMinutes < 1 || entry.durationMinutes > 360) {
    errors.push(`invalid durationMinutes: ${entry.durationMinutes}`);
  }
  if (!props.intensity.enum.includes(entry.intensity)) errors.push(`invalid intensity: ${entry.intensity}`);
  if (!props.setting.enum.includes(entry.setting)) errors.push(`invalid setting: ${entry.setting}`);
  if (!props.equipment.enum.includes(entry.equipment)) errors.push(`invalid equipment: ${entry.equipment}`);
  if (entry.adultSupervised !== true) errors.push('adultSupervised must be true');
  if (entry.parentConfirmed !== true) errors.push('parentConfirmed must be true');
  if (typeof entry.recordedAt !== 'string' || !isUtcDateTimeValid(entry.recordedAt)) {
    errors.push(`invalid calendar/time recordedAt: ${entry.recordedAt}`);
  }
  if (!props.recordState.enum.includes(entry.recordState)) {
    errors.push(`invalid recordState: ${entry.recordState}`);
  }
  if (!allowIllustrative && entry.illustrativeExample === true) {
    errors.push('illustrativeExample must not be true on real records');
  }
  if (!Array.isArray(entry.benchmarkCodes) || entry.benchmarkCodes.length < 1 || entry.benchmarkCodes.length > 6) {
    errors.push('benchmarkCodes must be an array of 1..6 published codes');
  } else {
    if (new Set(entry.benchmarkCodes).size !== entry.benchmarkCodes.length) {
      errors.push('benchmarkCodes must be unique');
    }
    const allowed = entry.learnerGrade === 0 ? kCodes : entry.learnerGrade === 1 ? g1Codes : new Set();
    for (const bc of entry.benchmarkCodes) {
      if (typeof bc !== 'string' || !allowed.has(bc)) {
        errors.push(`benchmarkCode ${bc} is not a published code for learnerGrade ${entry.learnerGrade}`);
      }
    }
  }
  if ('waterSafetyCheck' in entry) {
    const wc = entry.waterSafetyCheck;
    if (!wc || typeof wc !== 'object' || Array.isArray(wc)) {
      errors.push('waterSafetyCheck must be an object');
    } else {
      for (const k of Object.keys(wc)) {
        if (!(k in props.waterSafetyCheck.properties)) errors.push(`unexpected waterSafetyCheck key: ${k}`);
      }
      if ('mode' in wc && !props.waterSafetyCheck.properties.mode.enum.includes(wc.mode)) {
        errors.push(`invalid waterSafetyCheck.mode: ${wc.mode}`);
      }
      if ('lifeguardPresent' in wc && typeof wc.lifeguardPresent !== 'boolean') {
        errors.push('waterSafetyCheck.lifeguardPresent must be boolean');
      }
      if ('notes' in wc && (typeof wc.notes !== 'string' || wc.notes.length > 240)) {
        errors.push('invalid waterSafetyCheck.notes');
      }
    }
  }
  if ('attachmentRefs' in entry) {
    if (!Array.isArray(entry.attachmentRefs) || entry.attachmentRefs.length > 4) {
      errors.push('attachmentRefs must be an array of <=4 items');
    } else {
      for (const ref of entry.attachmentRefs) {
        if (!ref || typeof ref !== 'object' || Array.isArray(ref)) {
          errors.push('attachmentRef must be object');
          continue;
        }
        for (const req of props.attachmentRefs.items.required) {
          if (!(req in ref)) errors.push(`attachmentRef missing ${req}`);
        }
        if (typeof ref.sha256 !== 'string' || !/^[0-9a-f]{64}$/.test(ref.sha256)) {
          errors.push(`invalid attachmentRef sha256: ${ref.sha256}`);
        }
        if (!props.attachmentRefs.items.properties.mediaType.enum.includes(ref.mediaType)) {
          errors.push(`invalid attachmentRef mediaType: ${ref.mediaType}`);
        }
      }
    }
  }
  if ('supersedesEntryId' in entry) {
    if (typeof entry.supersedesEntryId !== 'string' || !new RegExp(props.supersedesEntryId.pattern).test(entry.supersedesEntryId)) {
      errors.push(`invalid supersedesEntryId: ${entry.supersedesEntryId}`);
    } else if (entry.supersedesEntryId === entry.entryId) {
      errors.push(`self-reference forbidden: entry ${entry.entryId} cannot supersede itself`);
    }
  }
  return errors;
}

export function validateLog(entries, schema, opts = {}) {
  const errors = [];
  if (!Array.isArray(entries)) return ['log must be an array'];
  const byId = new Map();
  for (const e of entries) {
    const recErrs = validateRecord(e, schema, opts);
    for (const msg of recErrs) errors.push(`${e?.entryId ?? '?'}: ${msg}`);
    if (e && typeof e.entryId === 'string') {
      if (byId.has(e.entryId)) errors.push(`duplicate entryId: ${e.entryId}`);
      byId.set(e.entryId, e);
    }
  }
  // Cross-record supersede integrity: target must exist, match learnerGrade, and have no cycle
  for (const e of entries) {
    if (!e || typeof e.supersedesEntryId !== 'string' || e.supersedesEntryId === e.entryId) continue;
    const target = byId.get(e.supersedesEntryId);
    if (!target) {
      errors.push(`${e.entryId}: supersedesEntryId target missing: ${e.supersedesEntryId}`);
      continue;
    }
    if (target.learnerGrade !== e.learnerGrade) {
      errors.push(`${e.entryId}: supersedesEntryId ${e.supersedesEntryId} grade mismatch (${target.learnerGrade} vs ${e.learnerGrade})`);
    }
    const seen = new Set([e.entryId]);
    let cur = target;
    while (cur && typeof cur.supersedesEntryId === 'string') {
      if (seen.has(cur.entryId)) {
        errors.push(`${e.entryId}: supersede cycle detected involving ${cur.entryId}`);
        break;
      }
      seen.add(cur.entryId);
      cur = byId.get(cur.supersedesEntryId);
    }
  }
  return errors;
}
