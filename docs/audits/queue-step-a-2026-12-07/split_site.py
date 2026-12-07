import subprocess
src = subprocess.check_output(['git','show','HEAD:site/js/lesson.js']).decode().split('\n')
def seg(a, b, dedent=0, patch=None):
    out = []
    for line in src[a-1:b]:
        if line.strip():
            assert line.startswith(' '*dedent), (a, b, line)
            line = line[dedent:]
        out.append(line)
    text = '\n'.join(out)
    for old, new in (patch or []):
        assert old in text, (a, b, old)
        text = text.replace(old, new)
    return text
def write(name, parts): open(f'site/js/{name}', 'w').write('\n'.join(parts).rstrip('\n') + '\n')

write('lesson-pictures.js', ["// What a lesson screen says aloud and draws.",
  "import { h } from './ui.js';", '', seg(8, 8), '',
  "// Narration: the instruction is read aloud, and can be replayed.",
  seg(13, 13, 0, [("const canSpeak", "export const canSpeak")]), seg(14, 14, 0, [("function say", "export function say")]), seg(15, 20),
  seg(21, 21, 0, [("const hush", "export const hush")]), '', seg(24, 65)])

write('lesson-home.js', [seg(1, 2, 0, [("The student's side of Phase 2a: today's lesson and one stage at a time, one task per screen.", "The student's side of Phase 2a: today's lessons. One stage at a time is in lesson-session.js.")]),
  "import { api, ApiError, checkpoint, isSuperseded } from './api.js';", "import { h, show, act } from './ui.js';",
  "import { pendingCount, flush, savedLesson, adoptLegacyWork } from './outbox.js';", "import { identity, setIdentity, markSignedOut } from './identity.js';",
  "import { hush } from './lesson-pictures.js';", "import { STAGE_NAME, uuid, waitingNote, runSession } from './lesson-session.js';", '',
  seg(75, 95), '',
  "/** The server cannot be reached. Work that was already started can continue from this computer. */",
  "function offlineHome(render, saved) {", seg(113, 113, 2), seg(115, 126, 2), "}", '',
  "/** One tap on a lesson card: start a step, go back to unfinished work, or leave the open work for something else. */",
  "async function startWork({ render, error }, lesson, stage, sessionId) {", seg(143, 161, 4), "}", '',
  "/** The one thing suggested first for a lesson. */",
  "function mainOffer(lesson, go) {", seg(165, 181, 2), "  return body;", "}", '',
  "/** Everything else that may be done now: the check, a review, and other steps of the lesson. */",
  "function otherOffers(lesson, go) {", seg(163, 164, 2), seg(183, 212, 2), "  return more;", "}", '',
  "function lessonCard(home, lesson) {",
  "  const go = (button, stage, sessionId = uuid()) => act(button, home.error, () => startWork(home, lesson, stage, sessionId));",
  "  const body = mainOffer(lesson, go);", "  const more = otherOffers(lesson, go);", seg(213, 216, 2), "}", '',
  seg(97, 111), "  if (offline) return offlineHome(render, saved);", '', seg(129, 139),
  seg(219, 223, 0, [("todayData.lessons.map(card)", "todayData.lessons.map((lesson) => lessonCard({ render, error }, lesson))")]), seg(224, 227)])

P = [("record(item,", "record(s, item,"), ("explainFailure(outcome)", "explainFailure(q, outcome)"), ("standDown()", "standDown(s)")]
write('lesson-session.js', ["// One stage of a lesson, one task per screen.",
  "// Presentation is deliberately plain; story, sound cues, and celebrations arrive in Phase 2b.",
  "import { ApiError, checkpoint, isSuperseded } from './api.js';", "import { h, show, act } from './ui.js';",
  "import { StorageError, pendingOps, pendingCount, enqueue, flushFor, sendNow, saveLesson, forgetLesson } from './outbox.js';",
  "import { canSpeak, say, hush, picture } from './lesson-pictures.js';", '',
  seg(9, 10, 0, [("const uuid", "export const uuid"), ("const STAGE_NAME", "export const STAGE_NAME")]), '',
  seg(68, 73, 0, [("function waitingNote", "export function waitingNote")]), '',
  "// Every function below is given `s`, the stage on screen: { session, items, attempts, status, render }.",
  "const keep = (s) => { try { saveLesson({ session: s.session, items: s.items, attempts: s.attempts }); } catch { /* reported when an answer cannot be kept */ } };",
  "const triesFor = (s, item) => s.attempts.filter((a) => a.itemId === item.id);", seg(246, 246, 2),
  "const settled = (s, item) => {", "  const tries = triesFor(s, item);",
  "  if (s.session.assessment || item.type === 'explain') return tries.length > 0;",
  "  return tries.some((a) => a.correct) || tries.length >= s.session.triesBeforeAnswer;", "};", seg(252, 252, 2), '',
  "function showStatus(s, result) {", "  const { status, attempts } = s;", seg(256, 260, 2), "}", '',
  seg(263, 266, 2), "async function record(s, item, answer) {", "  const { session, attempts } = s;",
  seg(268, 292, 2, [("showStatus(result); return", "showStatus(s, result); return"), ("keep();\n", "keep(s);\n"), ("  showStatus(result);\n", "  showStatus(s, result);\n")]), "}", '',
  "const leave = async (s) => { hush(); await s.render(); };", seg(296, 296, 2), "function standDown(s) {",
  seg(298, 303, 2, [("onclick: () => render()", "onclick: () => s.render()")]), "}",
  "function frame(s, position, ...content) {", "  const { session, status } = s;",
  seg(305, 309, 0, [("const frame = (position, ...content) => show(", "return show("), ("onclick: leave }", "onclick: () => leave(s) }")]),
  "}", '',
  "async function finish(s) {", "  const { session } = s;",
  seg(312, 354, 2, [("(refused ? leave() : finish())", "(refused ? leave(s) : finish(s))"), ("onclick: leave }, 'Continue'", "onclick: () => leave(s) }, 'Continue'")]), "}", '',
  seg(368, 368, 4), "const explainFailure = (q, outcome) => {", seg(370, 372, 4, [("problem.textContent", "q.problem.textContent")]), "};", '',
  "/** A teaching screen: read it, then go on. */", "function explainScreen(s, q) {", "  const { item, index, position, problem, hear } = q;",
  seg(377, 384, 4, P + [("await step();", "await step(s);"), ("index === items.length - 1", "index === s.items.length - 1"), ("return frame(position,", "return frame(s, position,")]), "}", '',
  seg(401, 404, 4, [("const lock = (locked) => {", "const lock = ({ input, options }, locked) => {")]), '',
  "/** The child pressed Check, or Save answer in a check. */", "async function checkAnswer(s, q) {", "  const { session } = s;",
  "  const { item, input, options, check, next, feedback, problem } = q;",
  seg(406, 440, 4, P + [("if (chosen === null) return;", "if (q.chosen === null) return;"), ("answer = { index: chosen };", "answer = { index: q.chosen };"),
    ("lock(true);", "lock(q, true);"), ("triesFor(item)", "triesFor(s, item)"), ("if (options) { chosen = null;", "if (options) { q.chosen = null;")]), "}", '',
  "/** The controls of a question that takes an answer, kept on `q`: input or options, and the Check button. */",
  "function answerControls(s, q) {", "  const { item } = q;",
  seg(387, 400, 2, [("let chosen = null;", "q.chosen = null;"), ("const input = item.type", "q.input = item.type"), ("const options = item.type", "q.options = item.type"),
    ("chosen = i;", "q.chosen = i;"), ("of options.querySelectorAll", "of q.options.querySelectorAll"), ("check.disabled = false;", "q.check.disabled = false;")]),
  "  q.check = h('button', { id: 'check', disabled: item.type === 'choice', onclick: (e) => act(e.currentTarget, q.problem, () => checkAnswer(s, q)) }, s.session.assessment ? 'Save answer' : 'Check');",
  seg(442, 442, 2, [("if (input) input.addEventListener", "if (q.input) q.input.addEventListener"), ("!check.disabled && check.isConnected) check.click()", "!q.check.disabled && q.check.isConnected) q.check.click()")]), "}", '',
  "async function step(s) {", "  const { session, items } = s;",
  seg(358, 366, 2, [("!settled(item)", "!settled(s, item)"), ("return finish();", "return finish(s);")]),
  seg(374, 374, 2, [("onclick: () => step()", "onclick: () => step(s)")]),
  "  const q = { item, index, position, feedback, problem, hear, next };", "  if (item.type === 'explain') return explainScreen(s, q);", '',
  "  answerControls(s, q);", "  const { input, options, check } = q;",
  seg(444, 451, 2, [("frame(position,", "frame(s, position,"), ("triesFor(item)", "triesFor(s, item)")]), "}", '',
  seg(230, 233, 0, [("async function runSession", "export async function runSession")]), seg(234, 241, 0), seg(254, 254, 0),
  "  const s = { session, items, attempts, status, render };", "  keep(s);", "  showStatus(s);", "  await step(s);", "}"])
write('lesson.js', ["// The student's side of Phase 2a. Today's lessons are in lesson-home.js, one stage at a time is in",
  "// lesson-session.js, and narration and pictures are in lesson-pictures.js.",
  "export { studentHome } from './lesson-home.js';", "export { picture } from './lesson-pictures.js';"])
