/**
 * Standalone record-level & log-level validator for PE Parent Activity Log v1.1.0 (Freeze 3).
 *
 * Enforces FULL parity with ACTIVITY_LOG_SCHEMA.json (Draft 2020-12 strict-compatible) —
 * including every nested field, type, min/max length, pattern, enum, and additionalProperties: false —
 * PLUS runtime calendar validity, grade-matched published benchmark membership, self-reference
 * rejection, acyclic supersede chains, and double-counting prevention:
 *   - Portfolio totals/durations count ONLY entries with recordState === "active".
 *   - Every entry referenced by a non-voided ("active" or "superseded") entry's supersedesEntryId
 *     MUST have recordState === "superseded" (never "active" or "voided").
 *   - At most one non-voided entry may supersede the same target entryId (linear chains, no forks).
 *   - Voided entries do not consume a successor slot and cannot be superseded directly.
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

function checkStringSchema(val, spec, label, errors) {
  if (typeof val !== 'string') {
    errors.push(`${label} must be a string`);
    return false;
  }
  if (spec.minLength !== undefined && val.length < spec.minLength) {
    errors.push(`${label} length ${val.length} is below minLength ${spec.minLength}`);
    return false;
  }
  if (spec.maxLength !== undefined && val.length > spec.maxLength) {
    errors.push(`${label} length ${val.length} exceeds maxLength ${spec.maxLength}`);
    return false;
  }
  if (spec.pattern !== undefined && !new RegExp(spec.pattern).test(val)) {
    errors.push(`invalid ${label}: ${val}`);
    return false;
  }
  if (spec.enum !== undefined && !spec.enum.includes(val)) {
    errors.push(`invalid ${label}: ${val}`);
    return false;
  }
  return true;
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
  if (schema.additionalProperties === false) {
    for (const k of Object.keys(entry)) {
      if (!(k in props)) errors.push(`unexpected field: ${k}`);
    }
  }
  if (entry.schemaVersion !== props.schemaVersion.const) {
    errors.push(`schemaVersion must be ${props.schemaVersion.const}`);
  }
  checkStringSchema(entry.entryId, props.entryId, 'entryId', errors);
  if (!Number.isInteger(entry.learnerGrade) || !props.learnerGrade.enum.includes(entry.learnerGrade)) {
    errors.push(`invalid learnerGrade: ${entry.learnerGrade}`);
  }
  if (checkStringSchema(entry.activityDate, props.activityDate, 'activityDate', errors) && !isCalendarDateValid(entry.activityDate)) {
    errors.push(`invalid calendar activityDate: ${entry.activityDate}`);
  }
  checkStringSchema(entry.category, props.category, 'category', errors);
  checkStringSchema(entry.activityTitle, props.activityTitle, 'activityTitle', errors);
  if (!Number.isInteger(entry.durationMinutes) || entry.durationMinutes < props.durationMinutes.minimum || entry.durationMinutes > props.durationMinutes.maximum) {
    errors.push(`invalid durationMinutes: ${entry.durationMinutes}`);
  }
  checkStringSchema(entry.intensity, props.intensity, 'intensity', errors);
  checkStringSchema(entry.setting, props.setting, 'setting', errors);
  checkStringSchema(entry.equipment, props.equipment, 'equipment', errors);
  if (entry.adultSupervised !== props.adultSupervised.const) {
    errors.push('adultSupervised must be true');
  }
  if (entry.parentConfirmed !== props.parentConfirmed.const) {
    errors.push('parentConfirmed must be true');
  }
  if (checkStringSchema(entry.recordedAt, props.recordedAt, 'recordedAt', errors) && !isUtcDateTimeValid(entry.recordedAt)) {
    errors.push(`invalid calendar/time recordedAt: ${entry.recordedAt}`);
  }
  checkStringSchema(entry.recordState, props.recordState, 'recordState', errors);

  if ('illustrativeExample' in entry) {
    if (typeof entry.illustrativeExample !== 'boolean') {
      errors.push('illustrativeExample must be a boolean');
    } else if (!allowIllustrative && entry.illustrativeExample === true) {
      errors.push('illustrativeExample must not be true on real records');
    }
  }

  for (const optTextKey of ['adaptationsUsed', 'learnerReflection', 'parentNotes']) {
    if (optTextKey in entry) {
      checkStringSchema(entry[optTextKey], props[optTextKey], optTextKey, errors);
    }
  }

  const bcSpec = props.benchmarkCodes;
  if (!Array.isArray(entry.benchmarkCodes) || entry.benchmarkCodes.length < bcSpec.minItems || entry.benchmarkCodes.length > bcSpec.maxItems) {
    errors.push(`benchmarkCodes must be an array of ${bcSpec.minItems}..${bcSpec.maxItems} published codes`);
  } else {
    if (bcSpec.uniqueItems && new Set(entry.benchmarkCodes).size !== entry.benchmarkCodes.length) {
      errors.push('benchmarkCodes must be unique');
    }
    const schemaEnum = new Set(bcSpec.items.enum);
    const allowed = entry.learnerGrade === 0 ? kCodes : entry.learnerGrade === 1 ? g1Codes : new Set();
    for (const bc of entry.benchmarkCodes) {
      if (typeof bc !== 'string' || !schemaEnum.has(bc) || !allowed.has(bc)) {
        errors.push(`benchmarkCode ${bc} is not a published code for learnerGrade ${entry.learnerGrade}`);
      }
    }
  }

  if ('waterSafetyCheck' in entry) {
    const wcSpec = props.waterSafetyCheck;
    const wc = entry.waterSafetyCheck;
    if (!wc || typeof wc !== 'object' || Array.isArray(wc)) {
      errors.push('waterSafetyCheck must be an object');
    } else {
      if (wcSpec.additionalProperties === false) {
        for (const k of Object.keys(wc)) {
          if (!(k in wcSpec.properties)) errors.push(`unexpected waterSafetyCheck key: ${k}`);
        }
      }
      if ('mode' in wc) {
        checkStringSchema(wc.mode, wcSpec.properties.mode, 'waterSafetyCheck.mode', errors);
      }
      if ('lifeguardPresent' in wc && typeof wc.lifeguardPresent !== 'boolean') {
        errors.push('waterSafetyCheck.lifeguardPresent must be boolean');
      }
      if ('notes' in wc) {
        checkStringSchema(wc.notes, wcSpec.properties.notes, 'waterSafetyCheck.notes', errors);
      }
    }
  }

  if ('attachmentRefs' in entry) {
    const attSpec = props.attachmentRefs;
    const itemSpec = attSpec.items;
    if (!Array.isArray(entry.attachmentRefs) || entry.attachmentRefs.length > attSpec.maxItems) {
      errors.push(`attachmentRefs must be an array of <=${attSpec.maxItems} items`);
    } else {
      for (let i = 0; i < entry.attachmentRefs.length; i++) {
        const ref = entry.attachmentRefs[i];
        if (!ref || typeof ref !== 'object' || Array.isArray(ref)) {
          errors.push(`attachmentRefs[${i}] must be object`);
          continue;
        }
        for (const req of itemSpec.required) {
          if (!(req in ref)) errors.push(`attachmentRefs[${i}] missing ${req}`);
        }
        if (itemSpec.additionalProperties === false) {
          for (const k of Object.keys(ref)) {
            if (!(k in itemSpec.properties)) errors.push(`unexpected attachmentRefs[${i}] key: ${k}`);
          }
        }
        if ('relativePath' in ref) {
          checkStringSchema(ref.relativePath, itemSpec.properties.relativePath, `attachmentRefs[${i}].relativePath`, errors);
        }
        if ('sha256' in ref) {
          checkStringSchema(ref.sha256, itemSpec.properties.sha256, `attachmentRefs[${i}].sha256`, errors);
        }
        if ('mediaType' in ref) {
          checkStringSchema(ref.mediaType, itemSpec.properties.mediaType, `attachmentRefs[${i}].mediaType`, errors);
        }
      }
    }
  }

  if ('supersedesEntryId' in entry) {
    const ok = checkStringSchema(entry.supersedesEntryId, props.supersedesEntryId, 'supersedesEntryId', errors);
    if (ok && entry.supersedesEntryId === entry.entryId) {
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
  // Cross-record supersede integrity & double-counting prevention:
  //  - target must exist, match learnerGrade, and contain no cycles
  //  - for any non-voided ("active" or "superseded") correction, target MUST have recordState === "superseded"
  //  - at most one non-voided correction may supersede the same target entryId (no forks)
  const nonVoidedSuccessors = new Map();
  for (const e of entries) {
    if (!e || typeof e.supersedesEntryId !== 'string' || e.supersedesEntryId.length === 0 || e.supersedesEntryId === e.entryId) continue;
    const target = byId.get(e.supersedesEntryId);
    if (!target) {
      errors.push(`${e.entryId}: supersedesEntryId target missing: ${e.supersedesEntryId}`);
      continue;
    }
    if (target.learnerGrade !== e.learnerGrade) {
      errors.push(`${e.entryId}: supersedesEntryId ${e.supersedesEntryId} grade mismatch (${target.learnerGrade} vs ${e.learnerGrade})`);
    }
    if (e.recordState !== 'voided') {
      if (target.recordState !== 'superseded') {
        errors.push(`${e.entryId}: supersedesEntryId ${e.supersedesEntryId} must target a "superseded" record (found "${target.recordState}") to prevent double counting`);
      }
      if (!nonVoidedSuccessors.has(e.supersedesEntryId)) nonVoidedSuccessors.set(e.supersedesEntryId, []);
      nonVoidedSuccessors.get(e.supersedesEntryId).push(e.entryId);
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
  for (const [targetId, succs] of nonVoidedSuccessors.entries()) {
    if (succs.length > 1) {
      errors.push(`multiple non-voided corrections (${succs.join(', ')}) supersede ${targetId}; form a linear chain to prevent double counting`);
    }
  }
  return errors;
}
