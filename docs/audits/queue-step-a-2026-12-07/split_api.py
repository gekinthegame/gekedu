import re, subprocess, sys
src = subprocess.check_output(['git','show','HEAD:api/src/learning.js']).decode().split('\n')
def seg(a, b, dedent=2, patch=None):
    """Original lines a..b (1-based, inclusive). Code lines lose `dedent` leading spaces; lines that
    continue a template literal are kept byte for byte, so every SQL statement is unchanged."""
    out, inside = [], False
    pre = '\n'.join(src[:a-1])
    inside = pre.count('`') % 2 == 1
    for line in src[a-1:b]:
        if inside or not line.strip(): new = line
        else:
            assert line.startswith(' '*dedent), (a, b, line)
            new = line[dedent:]
        if line.count('`') % 2 == 1: inside = not inside
        out.append(new)
    text = '\n'.join(out)
    for old, newt in (patch or []):
        assert old in text, (a, b, old)
        text = text.replace(old, newt)
    return text
def calls(text):
    text = re.sub(r'\b(describeSession|payloadOf|refuse|notAvailable|recordSwitch|bringForward|attempt)\(', r'\1(t, ', text)
    text = re.sub(r'\b(switched|refused|recordedRefusal|openNow|changed)\(\)', r'\1(t)', text)
    return text.replace('setAsideOpen(', 'setAsideOpen(t, open, ')
def fn(a, b, name, dedent=2):
    """A route's handler, lines a..b, as a named function."""
    text = seg(a, b, dedent)
    lines = text.split('\n')
    assert re.match(r"route\('(GET|POST)', '[^']+', (PARENT|STUDENT), async \(c\) => \{$", lines[0]), lines[0]
    assert lines[-1] == '});', lines[-1]
    lines[0] = f'async function {name}(c) {{'; lines[-1] = '}'
    return '\n'.join(lines)
def write(name, parts):
    open(f'api/src/{name}', 'w').write('\n'.join(parts).rstrip('\n') + '\n')

# ---------------------------------------------------------------- learning-base.js
base = ["""// What the learning routes share: the rules' numbers, school days, and how a session is read.
// Every query goes through the request's doorway (scope.js): c.q. For a student it is that child
// of that family. For a parent it is their family, with the child they asked about.
import { HttpError } from './http.js';
import { ASSESSMENT_STAGES, TEST_EXEMPTION, materializeStage, itemForStudent } from './packs.js';
import { STAGE_LABEL, packOf } from './library.js';
""", seg(22, 44, 0), '', seg(46, 72, 0), '', seg(75, 81, 0), '',
  seg(101, 104), '', seg(126, 136), '', seg(246, 247), '', seg(249, 266), '', seg(268, 271), '', seg(273, 279)]
text = '\n'.join(base)
text = re.sub(r'^(const|function|async function) ', r'export \1 ', text, flags=re.M)
open('api/src/learning-base.js', 'w').write(text.rstrip('\n') + '\n')

# ---------------------------------------------------------------- learning-state.js
state = ["""// What comes next for one lesson and one child.
// Two separate offers are worked out: the lesson's own steps, and the check. The mastery check
// can be started whatever steps have been done (docs/PHASE_2B.md, slice 0). The top-level
// action/stage is the one thing suggested first, kept for the lesson list and the parent's view.
import { packOf } from './library.js';
import { CHECKS_PER_DAY, LESSON_STAGES, PACK_SELECT, addDays, first, all, packRow, currentFor, today, usable } from './learning-base.js';
""", seg(142, 145), '',
"/** What is stored about one lesson for this child. */",
"async function lessonFacts(c, packId) {", seg(148, 169),
"  return { packId, day, standard, mastered, passDays, unfinished, open, current, titleRow, usableNow, done, optional: Boolean(mastered) || passDays.length > 0 };",
"}", "const unfinishedOf = (f, stage) => f.unfinished.find((u) => u.stage === stage) ?? null;", '',
"// The lesson's own steps. Once a check has been passed they are optional, never required again.",
"function lessonSteps(f) {", "  const { done, usableNow, optional } = f;",
seg(175, 175), "  return LESSON_STAGES.map((stage, i) => {",
seg(177, 186, 2, [('const u = unfinishedOf(stage);', 'const u = unfinishedOf(f, stage);')]), "  });", "}", '',
"// The check: a mastery check until the standard is mastered, then spaced reviews.",
"async function lessonCheck(c, f) {", "  const { day, standard, mastered, passDays, usableNow } = f;",
seg(191, 214, 2, [("unfinishedOf('review')", "unfinishedOf(f, 'review')"), ("unfinishedOf('mastery')", "unfinishedOf(f, 'mastery')")]),
"  return check;", "}", '',
"/** The one thing suggested first, from the steps and the check. */",
"function suggestion(f, base, steps, check) {", "  const { open, unfinished, current, usableNow, mastered, optional, done } = f;",
"  const checkStage = check.kind;", "  const firstTimeThrough = steps.find((step) => step.timesDone === 0) ?? null;",
seg(222, 243, 2, [("unfinishedOf(checkStage)", "unfinishedOf(f, checkStage)"), ("unfinishedOf(step.stage)", "unfinishedOf(f, step.stage)")]),
"}", '',
"export async function lessonState(c, packId) {", "  const f = await lessonFacts(c, packId);",
"  const { standard, day, mastered, passDays, open, unfinished, titleRow, optional } = f;",
"  const steps = lessonSteps(f);", "  const check = await lessonCheck(c, f);",
seg(171, 171), seg(217, 221), "  return suggestion(f, base, steps, check);", "}"]
write('learning-state.js', state)

# ---------------------------------------------------------------- learning-parent.js
parent = ["""// The parent's lessons: what the family holds, what the library offers, and approving, stopping
// and bringing back a lesson for one child (family slice F2, docs/FAMILY_TRACK_F2.md).
import { HttpError } from './http.js';
import { randomToken, sha256Hex } from './util.js';
import { checkContent, previewOf } from './library.js';
import { UUID, SHA256, CHILD_ID, MAX_APPROVAL_PAIRS, PACK_SELECT, NOT_WITHDRAWN, first, all, stmt, packRow } from './learning-base.js';
""", seg(282, 295), '', seg(297, 297), fn(298, 310, 'heldPacks'), '',
seg(312, 317, 2, [("route('GET', '/api/parent/packs/:pack/:version', PARENT, async (c) => {", "async function heldPack(c) {"), ("});", "}")]), '',
seg(319, 334, 2, [("route('GET', '/api/parent/library', PARENT, async (c) => ({", "const libraryList = async (c) => ({"), ("}));", "});")]), '',
seg(336, 338), '', fn(340, 347, 'libraryPack'), '', seg(349, 355), '', seg(357, 371),
"/** The request, checked: its pairs of child and lesson, the versions they name, and its hash. */",
"async function approvalRequest(c) {", seg(373, 397), "  return { requestId, pairs, versions, payload };", "}", '',
seg(399, 400, 4), "async function recordedApproval(c, requestId, payload) {", seg(402, 405, 4), "}", '',
seg(414, 414, 4), "async function approvalRefusal(c, versions) {", seg(416, 430, 4), "}", '',
"/** Every statement of the one atomic write, ending with the guard. */",
"function approvalWrites(c, { requestId, pairs, versions, payload }) {", seg(435, 476), "  return writes;", "}", '',
"async function approve(c) {", "  const request = await approvalRequest(c);", "  const { requestId, pairs, versions, payload } = request;",
"  const before = await recordedApproval(c, requestId, payload);", "  if (before) return before;", '',
seg(410, 413), "  const stopped = await approvalRefusal(c, versions);", "  if (stopped) throw stopped;", '',
"  try {", "    await c.q.batch(approvalWrites(c, request));",
seg(479, 487, 2, [("const replay = await recorded();", "const replay = await recordedApproval(c, requestId, payload);"), ("throw (await refusal()) ??", "throw (await approvalRefusal(c, versions)) ??")]),
"}", '', seg(490, 499), '', seg(501, 502), fn(503, 514, 'stopLesson'), '', seg(516, 521), fn(522, 540, 'bringBack'), '',
"""export function registerParentLessons(route, PARENT) {
  route('GET', '/api/parent/packs', PARENT, heldPacks);
  route('GET', '/api/parent/packs/:pack/:version', PARENT, heldPack);
  route('GET', '/api/parent/library', PARENT, libraryList);
  route('GET', '/api/parent/library/:pack/:version', PARENT, libraryPack);
  route('POST', '/api/parent/lessons/approve', PARENT, approve);
  route('POST', '/api/parent/children/:id/lessons/:pack/:version/stop', PARENT, stopLesson);
  route('POST', '/api/parent/children/:id/lessons/:pack/:version/bring-back', PARENT, bringBack);
}"""]
write('learning-parent.js', parent)

# ---------------------------------------------------------------- learning-record.js
record = ["""// The parent's view of what one child did: lessons, sittings and the activity log.
import { HttpError } from './http.js';
import { materializeStage } from './packs.js';
import { STAGE_LABEL, packOf } from './library.js';
import { first, all, packRow, packIdsFor, today, stateOf, sessionRow } from './learning-base.js';
import { lessonState } from './learning-state.js';
""", fn(543, 564, 'learningRecord'), '', fn(566, 593, 'sitting'), '',
"""export function registerParentRecord(route, PARENT) {
  route('GET', '/api/parent/learning', PARENT, learningRecord);
  route('GET', '/api/parent/learning/sessions/:id', PARENT, sitting);
}"""]
write('learning-record.js', record)

# ---------------------------------------------------------------- learning-start.js
D = "  const { c, switchId, packId } = t;"
start = ["""// Starting a step, returning to unfinished work, or switching from the open work to something else.""",
"//", seg(604, 616),
"""import { HttpError } from './http.js';
import { randomToken } from './util.js';
import { STAGES, materializeStage } from './packs.js';
import { packOf } from './library.js';
import { CHECKS_PER_DAY, LESSON_STAGES, UUID, NOT_WITHDRAWN, first, stmt, currentFor, today, sessionRow, sessionPayload } from './learning-base.js';
import { lessonState } from './learning-state.js';

/** One request, checked: what it names. Every helper below is given this as `t`. */
function tapOf(c) {""", seg(618, 624),
"  return { c, sessionId, packId, stage, switchId: optionalId(c.body.switchId, 'switchId'), expectOpen: optionalId(c.body.setAside, 'setAside') };", "}", '',
seg(627, 627, 4, [("async (id, resumed = true) =>", "async ({ c }, id, resumed = true) =>")]),
seg(628, 633, 4, [("const switched = () =>", "const switched = ({ c, switchId, packId }) =>"), ("const refused = () =>", "const refused = ({ c, switchId, packId }) =>")]),
seg(634, 635, 4, [("async () =>", "async ({ c, packId }) =>")]),
calls(seg(636, 648, 4, [("const payloadOf = async (id, resumed = true) => {", "const payloadOf = async (T, id, resumed = true) => {\n" + D.replace('= t', '= T'))])).replace('(t, ', '(T, ').replace('(t)', '(T)').replace('T, id, resumed = true) => {', 't, id, resumed = true) => {').replace('= T;', '= t;').replace('(T, ', '(t, ').replace('(T)', '(t)'),
seg(649, 651, 4),
calls(seg(652, 657, 4, [("const refuse = async (error) => {", "const refuse = async (X, error) => {\n" + D)])).replace('const refuse = async (X, error)', 'const refuse = async (t, error)'),
seg(658, 658, 4, [("const openNow = () =>", "const openNow = ({ c, packId }) =>")]),
"const changed = async (t) => refuse(t, new HttpError(409, 'session_changed', { next: await lessonState(t.c, t.packId) }));",
"const notAvailable = async (t, next) => refuse(t, new HttpError(409, 'stage_not_available', { next: next ?? await lessonState(t.c, t.packId) }));", '',
seg(675, 679, 4, [("const recordSwitch = (fromId, toId) =>", "const recordSwitch = ({ c, switchId, packId }, fromId, toId) =>")]),
seg(680, 686, 4, [("const setAsideOpen = (toId) =>", "const setAsideOpen = ({ c }, open, toId) =>")]),
seg(687, 692, 4, [("const bringForward = (toId) =>", "const bringForward = ({ c, packId }, toId) =>")]),
seg(693, 693, 4),
"const attempt = async (t, writes, toId) => {", "  const { c, stage } = t;", calls(seg(695, 711, 4)), '',
"// Returning to work that was set aside, or to work that is open or already finished.",
"async function returnTo(t, dest, open) {", "  const { expectOpen } = t;", calls(seg(714, 721, 4)), "}", '',
"async function startNew(t, open) {", "  const { c, sessionId, packId, stage, expectOpen } = t;", calls(seg(724, 780, 2)), "}", '',
"async function run(t) {", "  const { c, sessionId, packId, stage } = t;", calls(seg(663, 674, 2)).rstrip('\n'),
"  return dest ? returnTo(t, dest, open) : startNew(t, open);", "}", '',
"export async function startSession(c) {", "  const t = tapOf(c);", seg(782, 787, 2, [("return await run();", "return await run(t);")]), "}"]
write('learning-start.js', start)

# ---------------------------------------------------------------- learning-student.js
student = ["""// The student's lesson: today's list, one session, each answer, and finishing a step.
// The server is the authority throughout: it chooses the questions, grades every answer against
// the approved text, and decides what counts.
import { HttpError } from './http.js';
import { randomToken } from './util.js';
import { ASSESSMENT_STAGES, materializeStage, passPercentOf, normaliseAnswer, gradeAnswer } from './packs.js';
import { STAGE_LABEL, packOf } from './library.js';
import {
  REVIEW_GAPS, MAX_TRIES_STORED, LESSON_STAGES, UUID, activeMinutes, addDays, first, all, stmt, packRow, packIdsFor, today,
  stateOf, sessionPayload, sessionRow, completionResult,
} from './learning-base.js';
import { lessonState } from './learning-state.js';
import { startSession } from './learning-start.js';
""", fn(596, 600, 'todaysLessons'), '', fn(790, 794, 'session'), '', fn(796, 852, 'recordAttempt'), '',
"/** What the first tries of this step add up to. Refused if a question has no first try. */",
"async function stageResult(c, s, pack) {", seg(864, 887),
"  return { required, firstTryCorrect, percent, passed, day, token, minutes, summary };", "}", '',
"async function completionWrites(c, s, pack, result) {", "  const { firstTryCorrect, percent, passed, day, token, minutes, summary } = result;",
seg(888, 929), "  return writes;", "}", '',
"async function complete(c) {", seg(855, 863), "  const result = await stageResult(c, s, pack);",
"  await c.q.batch(await completionWrites(c, s, pack, result));", '',
seg(932, 934, 2, [("{ required }", "{ required: result.required }")]), "}", '',
"""export function registerStudent(route, STUDENT) {
  route('GET', '/api/student/today', STUDENT, todaysLessons);
  route('POST', '/api/student/sessions', STUDENT, startSession);
  route('GET', '/api/student/sessions/:id', STUDENT, session);
  route('POST', '/api/student/sessions/:id/attempts', STUDENT, recordAttempt);
  route('POST', '/api/student/sessions/:id/complete', STUDENT, complete);
}"""]
write('learning-student.js', student)

# ---------------------------------------------------------------- learning.js
main = [seg(1, 12, 0), """//
// The routes are in learning-parent.js, learning-record.js and learning-student.js; what they share
// is in learning-base.js; "what comes next" is in learning-state.js; starting work is in
// learning-start.js.
import { HttpError } from './http.js';
import { scoped, crossFamily } from './scope.js';
import { CHILD_ID, schoolDay } from './learning-base.js';
import { registerParentLessons } from './learning-parent.js';
import { registerParentRecord } from './learning-record.js';
import { registerStudent } from './learning-student.js';

export { REVIEW_GAPS, CHECKS_PER_DAY, MAX_APPROVAL_PAIRS, IDLE_LIMIT_MS, activeMinutes, schoolDay, addDays } from './learning-base.js';
""", seg(83, 96, 0), '', seg(105, 117), '',
"export function registerLearning({ route: plainRoute, PARENT, STUDENT }) {", seg(99, 100, 0), seg(118, 124, 0),
"  registerParentLessons(route, PARENT);", "  registerParentRecord(route, PARENT);", "  registerStudent(route, STUDENT);", "}"]
write('learning.js', main)
