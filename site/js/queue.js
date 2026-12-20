// The rules of the answer queue (docs/ANSWER_QUEUE_REPAIR.md). Nothing here touches storage or the
// network, so every rule can be tested on its own. queue-store.js applies these rules inside
// database transactions; outbox.js does the sending.
//
// Words used throughout:
//   operation  an answer ('attempt') or a "finished" ('complete') waiting to reach the server
//   session    one step of a lesson. Once a "finished" is kept, its session is closed to answers
//   outcome    what one send came to: stored, refused, changed, or one of the ways of waiting

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const plain = (value) => value !== null && typeof value === 'object' && !Array.isArray(value);

/**
 * The three things a page ever queues, and nothing else:
 *   an answer:      { opId, kind: 'attempt', sessionId, body: { attemptId (= opId), itemId, answer, clientAt? } }
 *   a game answer:  { opId, kind: 'game-attempt', sessionId, body: { attemptId (= opId), itemId, value } }
 *   a finish:       { opId, kind: 'complete', sessionId, body: {} }
 * Anything else is damage. An entry with a missing or unknown kind is never sent as a finish, and
 * an answer with no body is never dropped as if it had been sent.
 */
export function wellFormed(op) {
  if (!plain(op) || typeof op.opId !== 'string' || !UUID.test(op.opId)) return false;
  if (typeof op.sessionId !== 'string' || !UUID.test(op.sessionId) || !plain(op.body)) return false;
  if (op.kind === 'complete') return Object.keys(op.body).length === 0;
  if (op.kind === 'game-attempt') {
    const { attemptId, itemId, value } = op.body;
    return attemptId === op.opId && typeof itemId === 'string' && itemId.length > 0 && itemId.length <= 64 && plain(value);
  }
  if (op.kind !== 'attempt') return false;
  const { attemptId, itemId, answer, clientAt } = op.body;
  return attemptId === op.opId && typeof itemId === 'string' && itemId.length > 0 && itemId.length <= 60
    && plain(answer) && (clientAt === undefined || clientAt === null || Number.isSafeInteger(clientAt));
}

const MAX_EXPLANATION_CHARS = 600;
const MAX_GAME_MESSAGE_CHARS = 200;

function formatBuildValueSum(value) {
  const total = 100 * value.hundreds + 10 * value.tens + value.ones;
  const terms = [value.hundreds * 100, value.tens * 10, value.ones].filter((n) => n > 0);
  return `${terms.length > 0 ? terms.join(' + ') : '0'} = ${total}`;
}

function submittedValueSpec(value) {
  if (!plain(value)) return null;
  const keys = Object.keys(value).sort().join(',');
  if (keys === 'number' && Number.isSafeInteger(value.number) && value.number >= 0) {
    return { rightKind: 'right-number', wrongKind: 'reveal-number', rightSum: String(value.number) };
  }
  if (keys === 'hundreds,ones,tens'
    && ['hundreds', 'tens', 'ones'].every((k) => Number.isSafeInteger(value[k]) && value[k] >= 0)) {
    return { rightKind: 'child-build', wrongKind: 'one-way', rightSum: formatBuildValueSum(value) };
  }
  if (keys === 'option' && typeof value.option === 'string' && value.option.trim().length > 0) {
    return { rightKind: 'right-choice', wrongKind: 'reveal-choice', rightSum: null };
  }
  return null;
}

function validWorkedAnswer(worked, value, correct, reveal) {
  if (!plain(worked)) return false;
  const spec = submittedValueSpec(value);
  if (!spec) return false;
  const expectedKind = correct ? spec.rightKind : spec.wrongKind;
  if (worked.kind !== expectedKind) return false;
  if (typeof worked.sum !== 'string' || worked.sum.trim().length === 0) return false;
  if (correct && spec.rightSum !== null && worked.sum !== spec.rightSum) return false;
  const expectedAnswerText = expectedKind === 'one-way' ? `One way: ${worked.sum}` : worked.sum;
  if (worked.answerText !== expectedAnswerText) return false;
  if (typeof worked.explanation !== 'string' || worked.explanation.length > MAX_EXPLANATION_CHARS) return false;
  if (expectedAnswerText.length <= MAX_GAME_MESSAGE_CHARS) {
    return worked.gameMessage === expectedAnswerText && reveal === expectedAnswerText;
  }
  return worked.gameMessage === null && reveal === undefined;
}

/** Strict bound receipt check before settling or deleting a queued game-attempt (L5C-D3, L5C-I4). */
export function validGameAttemptReceipt(reply, op, who) {
  if (!plain(reply) || !plain(op) || typeof who !== 'string' || who.length === 0) return false;
  if (reply.saved !== true || reply.owner !== who || reply.sittingId !== op.sessionId) return false;
  if (reply.attemptId !== op.opId || reply.itemId !== op.body?.itemId) return false;
  if (!Number.isInteger(reply.tryNumber) || reply.tryNumber < 1 || reply.tryNumber > 3) return false;
  if (typeof reply.correct !== 'boolean' || typeof reply.done !== 'boolean' || typeof reply.pendingContinue !== 'boolean') return false;
  if (reply.done !== (reply.correct || reply.tryNumber === 3)) return false;
  if (reply.pendingContinue !== (!reply.correct && reply.done)) return false;
  if (!reply.done) return reply.worked === undefined && reply.reveal === undefined;
  return validWorkedAnswer(reply.worked, op.body?.value, reply.correct, reply.reveal);
}

/** JSON with every object's keys in sorted order, so equal content always gives equal text. */
export function canonical(value) {
  if (Array.isArray(value)) return `[${value.map(canonical).join(',')}]`;
  if (plain(value)) return `{${Object.keys(value).sort().map((key) => `${JSON.stringify(key)}:${canonical(value[key])}`).join(',')}}`;
  return JSON.stringify(value) ?? 'null';
}

/** What would be sent for an operation, as text. Two operations with the same text are the same. */
export const contentOf = ({ opId, kind, sessionId, body }) => canonical({ opId, kind, sessionId, body });

/** SHA-256 of an operation's content, in hex. */
export async function digestOf(op) {
  const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(contentOf(op)));
  return [...new Uint8Array(bytes)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

const TRY_LATER = new Set([408, 429]);
/**
 * What a failed send came to. `error` has { status, code, data } as the API client reports it.
 *   offline      no reply, or the server is in trouble: sending stops for every session
 *   signed-out   nobody, or somebody else, is signed in: sending stops for every session
 *   unavailable  the lesson's file is missing: this session waits, others go on
 *   changed      a "finished" named an out-of-date count: it is sent again with the new one
 *   refused      refused for good
 */
export function outcomeOf(error, kind) {
  const { status, code } = error;
  const attempts = Number.isSafeInteger(error.data?.attempts) ? error.data.attempts : null;
  if (status === 0) return { state: 'offline' };
  if (status === 401 || status === 403 || code === 'wrong_child') return { state: 'signed-out' };
  if (kind === 'game-attempt' && (status >= 500 || TRY_LATER.has(status))) return { state: 'unavailable' };
  if (status >= 500 || TRY_LATER.has(status)) return { state: 'offline' };
  if (status === 409 && code === 'content_unavailable') return { state: 'unavailable' };
  if (status === 409 && code === 'session_changed' && kind === 'complete') return { state: 'changed', attempts };
  return { state: 'refused', code, attempts };
}
/** Outcomes after which nothing more is sent in this pass. */
export const stopsSending = (outcome) => outcome.state === 'offline' || outcome.state === 'signed-out';

/** True when the server's count of answers is higher than the one held; one that is not higher changes nothing. */
export const raisesCount = (session, count) => Number.isSafeInteger(count) && (session?.seen === undefined || count > session.seen);

const SHUT = new Set(['closing', 'closed', 'stopped']);
/** Whether a session with this record (or none) takes a new answer. */
export const admits = (session) => !SHUT.has(session?.state);

/** The session record after a "finished" with this id is kept. Null when it must not be kept. */
export function closingWith(session, owner, sessionId, opId) {
  const base = session ?? { owner, sessionId };
  if (base.state === 'stopped') return null;
  if (base.state === 'closing' || base.state === 'closed') return base;
  return { ...base, state: 'closing', closedBy: opId, reason: null };
}

/**
 * What a reply does to a "finished" and to its session. `others` are the ids of the other
 * "finished" operations of the session that are still waiting, earliest first.
 * Returns { discard: true }, or { settle: 'stored' | 'refused' | null, session } where settle null
 * leaves the operation waiting and session null leaves the session record as it is.
 */
export function finishedReply({ op, session, sentVersion, outcome, others }) {
  if (!op || op.state !== 'waiting' || op.version !== sentVersion) return { discard: true };
  if (outcome.state === 'changed') return { settle: null, session: null };
  if (outcome.state === 'stored') return { settle: 'stored', session: { ...session, state: 'closed', reason: null } };
  // Refused for good. Only the "finished" that is closing the session can reopen it.
  if (session?.closedBy !== op.opId || session.state !== 'closing') return { settle: 'refused', session: null };
  if (others.length > 0) return { settle: 'refused', session: { ...session, closedBy: others[0] } };
  if (outcome.code === 'stage_incomplete') return { settle: 'refused', session: { ...session, state: 'unfinished', closedBy: null, reason: outcome.code } };
  return { settle: 'refused', session: { ...session, state: 'stopped', closedBy: null, reason: outcome.code } };
}

/**
 * What a reply does to the record of an old-list answer. Returns the new record, or null for no
 * change. A dismissed record is never replaced, so a notice the parent hid cannot come back.
 */
export function oldAnswerReply(record, identity, outcome, bytes, now) {
  if (outcome.state !== 'stored' && outcome.state !== 'refused') return null;
  if (!record) {
    return outcome.state === 'stored' ? { ...identity, state: 'stored' } : { ...identity, state: 'refused', reason: outcome.code, at: now, bytes };
  }
  if (record.state === 'refused' && outcome.state === 'stored') return { ...identity, state: 'stored' };
  return null;
}

/**
 * A session found closing although the "finished" named as closing it will not be sent: that is
 * damage. `closers` are the ids of the "finished" operations of the session that will be sent,
 * earliest first. While one of them remains the session stays closing, now closed by the earliest
 * of them, so no answer is admitted that it could overtake (audit finding QB-R3). Only with none
 * left does the session become unfinished and take answers again. Returns the same record when
 * nothing is wrong.
 */
export function soundClosing(session, closers) {
  if (session?.state !== 'closing' || closers.includes(session.closedBy)) return session;
  if (closers.length > 0) return { ...session, closedBy: closers[0] };
  return { ...session, state: 'unfinished', closedBy: null, reason: 'damage' };
}

const CHOICE_UNKNOWN = 'a choice';
/** What the parent is shown for an uncounted answer: no name and no answer key. */
export function labelFor(session, stageName, item, answer) {
  const given = item.type === 'choice' ? (item.options?.[answer.index] ?? CHOICE_UNKNOWN) : item.type === 'number-entry' ? String(answer.value) : 'Read the screen';
  return { title: session.title, step: stageName, question: item.prompt, answer: given };
}
