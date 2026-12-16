// Worked-answer calculation for game sittings (docs/LESSON_FORMAT_L5.md section 5.3).
// Pure functions only: never imports tools/lesson (check K12).

const MAX_GAME_MESSAGE = 200;

/**
 * Find one valid construction within piece caps using the deterministic greedy rule:
 * as many hundreds as allowed, then tens, then ones; an omitted piece counts as 0.
 */
export function greedyBuild(target, pieces, caps) {
  if (!Number.isSafeInteger(target) || target < 0 || !Array.isArray(pieces) || !caps) return null;
  const cap = (name) => (pieces.includes(name) ? caps[name] ?? 0 : 0);
  let left = target;
  const hundreds = Math.min(cap('hundreds'), Math.floor(left / 100));
  left -= hundreds * 100;
  const tens = Math.min(cap('tens'), Math.floor(left / 10));
  left -= tens * 10;
  const ones = Math.min(cap('ones'), left);
  left -= ones;
  return left === 0 ? { hundreds, tens, ones } : null;
}

/** Format a hundreds/tens/ones build as a clear sum equation (e.g. "200 + 140 + 2 = 342"). */
export function formatBuildSum(build, total) {
  const terms = [build.hundreds * 100, build.tens * 10, build.ones].filter((n) => n > 0);
  const lhs = terms.length > 0 ? terms.join(' + ') : '0';
  return `${lhs} = ${total}`;
}

function numberRuleLabel(rule) {
  if (rule && typeof rule === 'object') {
    if ('is' in rule) return String(rule.is);
    if ('oneOf' in rule) return rule.oneOf.join(', ');
    if ('from' in rule && 'to' in rule) return `${rule.from} to ${rule.to}`;
  }
  return '';
}

function boundGameMessage(text) {
  if (typeof text !== 'string' || text.length === 0 || text.length > MAX_GAME_MESSAGE) return null;
  return text;
}

/**
 * Compute the worked answer shown in the host panel after an item finishes (right answer or third
 * miss). Never called or attached while retries remain. `gameMessage` stays within GC's 200-char
 * limit without silent truncation; the host panel always keeps the full answer and explanation.
 */
export function workedAnswer({ itemType, data, keyEntry, value, correct }) {
  const explanation = typeof keyEntry?.explanation === 'string' ? keyEntry.explanation : '';
  if (itemType === 'build-number') {
    const target = keyEntry.answer;
    if (correct) {
      const sum = formatBuildSum(value, target);
      return {
        kind: 'child-build',
        sum,
        answerText: sum,
        explanation,
        gameMessage: boundGameMessage(sum),
      };
    }
    const way = greedyBuild(target, data.pieces, data.caps);
    const sum = way ? formatBuildSum(way, target) : String(target);
    const labeled = `One way: ${sum}`;
    return {
      kind: 'one-way',
      sum,
      answerText: labeled,
      explanation,
      gameMessage: boundGameMessage(labeled),
    };
  }

  if (itemType === 'number-entry') {
    const answerText = correct ? String(value.number) : numberRuleLabel(keyEntry.answer);
    return {
      kind: correct ? 'right-number' : 'reveal-number',
      sum: answerText,
      answerText,
      explanation,
      gameMessage: boundGameMessage(answerText),
    };
  }

  const wantedId = correct ? value.option : keyEntry.answer;
  const label = data?.options?.find((o) => o.id === wantedId)?.label ?? '';
  return {
    kind: correct ? 'right-choice' : 'reveal-choice',
    sum: label,
    answerText: label,
    explanation,
    gameMessage: boundGameMessage(label),
  };
}
