// Folders that each break one rule about how a lesson's parts fit together (docs/LESSON_FORMAT.md
// F2, F6, F7, F8). Each case names the one rule that must refuse it and a sentence it must say.
import { STANDIN } from './lesson-fixture.mjs';

const q = (f, id) => f.lesson.questions.find((x) => x.id === id);
const fam = (f, id) => f.lesson.families.find((x) => x.id === id);
const stage = (f, n) => f.lesson.stages[n - 1];
const entry = (f, id) => f.key.entries[id];
function add(f, question, keyEntry) {
  f.lesson.questions.push(question);
  f.key.entries[question.id] = keyEntry;
}
const written = (f, id) => add(f, { id, type: 'written', prompt: `TEST QUESTION ${id}: explain.`, data: {} }, { guide: ['TEST GUIDE.'] });
const choice = (f, id) => add(f, { id, type: 'choose-one', prompt: `TEST QUESTION ${id}: choose.`, data: { options: [{ id: 'o1', label: 'TEST A' }, { id: 'o2', label: 'TEST B' }] } }, { answer: 'o1', explanation: 'TEST EXPLANATION.' });

export const MEANING_CASES = [
  { rule: 'standard-known', name: 'F6: a standard that does not exist', change: (f) => { f.lesson.standard = 'math/MA.9.ZZ.1.1'; }, expect: /math\/MA\.9\.ZZ\.1\.1 is not in the standards list/ },
  { rule: 'standard-known', name: 'a thinking habit as the assessed standard', change: (f) => { f.lesson.standard = 'math/MA.K12.MTR.1.1'; }, expect: /is a thinking habit/ },
  { rule: 'standard-known', name: 'a standard of another subject', change: (f) => { f.lesson.standard = 'ela/ELA.2.C.1.1'; }, expect: /belongs to ela, not math/ },
  { rule: 'prerequisites-known', name: 'F6: a prerequisite that does not exist', change: (f) => { f.lesson.prerequisites = ['math/MA.9.ZZ.1.1']; }, expect: /the prerequisite math\/MA\.9\.ZZ\.1\.1 is not in the standards list/ },
  { rule: 'prerequisites-known', name: 'a lesson that is its own prerequisite', change: (f) => { f.lesson.prerequisites = ['math/MA.2.NSO.1.4']; }, expect: /its own prerequisite/ },
  { rule: 'habits-known', name: 'a habit that is not one', change: (f) => { f.lesson.habits = ['math/MA.2.NSO.1.3']; }, expect: /is not a thinking habit/ },
  { rule: 'duplicate-questions', name: 'F8: duplicate rows', change: (f) => { fam(f, 'g-fam').rows[1].values.n = 11; }, expect: /g-fam\/r2 and g-fam\/r1 come out as the same question/ },
  { rule: 'duplicate-questions', name: 'two written questions that are the same', change: (f) => { q(f, 'g-n2').prompt = q(f, 'g-n1').prompt; }, expect: /g-n2 and g-n1 come out as the same question/ },
  { rule: 'duplicate-questions', name: 'L1-I1: a worksheet question copied into the mastery check with its data typed in another order', change: (f) => { add(f, { id: 'c-dup', type: 'number-entry', prompt: q(f, 'w-ip4').prompt, data: { unit: 'TEST UNIT', maxDigits: 2 } }, entry(f, 'w-ip4')); f.lesson.checks.mastery.draws[1].named.push('c-dup'); }, expect: /c-dup and w-ip4 come out as the same question/ },
  { rule: 'duplicate-questions', name: 'L1-I1: the same copy with its data typed in the same order', change: (f) => { add(f, { id: 'c-dup', type: 'number-entry', prompt: q(f, 'w-ip4').prompt, data: { maxDigits: 2, unit: 'TEST UNIT' } }, entry(f, 'w-ip4')); f.lesson.checks.mastery.draws[1].named.push('c-dup'); }, expect: /c-dup and w-ip4 come out as the same question/ },
  { rule: 'duplicate-questions', name: 'L1-I1: two questions whose options are typed with label before id', change: (f) => { add(f, { id: 'w-dup', type: 'choose-one', prompt: q(f, 'w-ip1').prompt, data: { options: q(f, 'w-ip1').data.options.map((o) => ({ label: o.label, id: o.id })) } }, entry(f, 'w-ip1')); }, expect: /w-dup and w-ip1 come out as the same question/ },
  { rule: 'pool-members', name: 'a pool that names no question', change: (f) => { f.lesson.pools['check-pool'].push('nope'); }, expect: /pool check-pool: nope is not a question of this lesson/ },
  { rule: 'worksheet-questions', name: 'a worksheet that names no question', change: (f) => { f.lesson.worksheet.guided.push('nope'); }, expect: /"guided": nope is not a question/ },
  { rule: 'worksheet-questions', name: 'one question in two worksheet sections', change: (f) => { f.lesson.worksheet.independent.push('w-gp1'); }, expect: /worksheet: w-gp1 is used more than once/ },
  { rule: 'draw-references', name: 'a stage that draws from a pool that does not exist', change: (f) => { stage(f, 2).segments.push({ role: 'main', draw: { pool: 'missing-pool', count: 1 } }); }, expect: /stage stage-2 draw 2: there is no pool named missing-pool/ },
  { rule: 'draw-references', name: 'a check that names no question', change: (f) => { f.lesson.checks.review.draws[1].named.push('nope'); }, expect: /check review draw 2: nope is not a question/ },
  { rule: 'stage-game', name: 'game stages with no game', change: (f) => { f.lesson.game = null; }, expect: /a lesson with no game has no game stages/ },
  { rule: 'stage-game', name: 'a game with no stage', change: (f) => { f.lesson.stages = []; }, expect: /needs at least one game stage/ },
  { rule: 'stage-game', name: 'a role the game does not list', change: (f) => { stage(f, 1).segments[0].role = 'boss'; }, expect: /the role "boss" is not on the game's list/ },
  { rule: 'draw-overlap', name: 'F8: a named question that is also in the stage\'s pool', change: (f) => { stage(f, 1).segments[0].draw.named = ['g-fam/r1']; }, expect: /stage stage-1: g-fam\/r1 can be reached twice \(by name and pool game-pool\)/ },
  { rule: 'draw-overlap', name: 'F8: overlapping pools in one stage', change: (f) => { f.lesson.pools['other-pool'] = ['g-fam/r8', 'g-n2']; stage(f, 1).segments.push({ role: 'bonus', draw: { pool: 'other-pool', count: 1 } }); }, expect: /g-fam\/r8 can be reached twice \(pool game-pool and pool other-pool\)/ },
  { rule: 'draw-overlap', name: 'a check that names one question twice', change: (f) => { f.lesson.checks.review.draws.push({ named: ['c-f1'] }); }, expect: /check review: c-f1 can be reached twice/ },
  { rule: 'draw-capacity', name: 'F8: a stage asking more than its pool holds', change: (f) => { stage(f, 1).segments[3].draw.count = 5; }, expect: /stage stage-1: asks for 9 from pool game-pool, which holds 8/ },
  { rule: 'draw-capacity', name: 'a check asking more than its pool holds', change: (f) => { f.lesson.checks.mastery.draws[0].count = 13; }, expect: /check mastery: asks for 13 from pool check-pool, which holds 12/ },
  { rule: 'check-size', name: 'a mastery check of 7', change: (f) => { f.lesson.checks.mastery.draws[0].count = 5; }, expect: /check mastery: asks 7 questions; it needs at least 8/ },
  { rule: 'check-size', name: 'a review of 3', change: (f) => { f.lesson.checks.review.draws = [{ pool: 'check-pool', count: 3 }]; }, expect: /check review: asks 3 questions; it needs at least 4/ },
  { rule: 'check-separate', name: 'F8: a check question also on the worksheet', change: (f) => { f.lesson.worksheet.extension.push('c-w1'); }, expect: /check mastery: c-w1 is also used by the worksheet/ },
  { rule: 'check-separate', name: 'F8: a check question also in a game stage', change: (f) => { stage(f, 2).segments[0].draw.named.push('c-fam/r1'); }, expect: /c-fam\/r1 is also used by stage stage-2/ },
  { rule: 'check-no-hint', name: 'F3: a check question with a hint', change: (f) => { q(f, 'c-m1').hint = 'TEST HINT.'; }, expect: /check mastery: c-m1 has a hint/ },
  { rule: 'check-no-hint', name: 'a check family with a hint', change: (f) => { fam(f, 'c-fam').hint = 'TEST HINT about {n}.'; }, expect: /c-fam\/r1 has a hint/ },
  { rule: 'host-check', name: 'F7: a check containing written work', change: (f) => { written(f, 'c-x1'); f.lesson.checks.review.draws[1].named.push('c-x1'); }, expect: /check review: c-x1 is a written, which a check cannot hold/ },
  { rule: 'host-check', name: 'a check containing value-and-written', change: (f) => { add(f, { ...q(f, 'w-ae1'), id: 'c-x2', prompt: 'TEST CHECK QUESTION D.' }, entry(f, 'w-ae1')); f.lesson.checks.mastery.draws[1].named.push('c-x2'); }, expect: /c-x2 is a value-and-written, which a check cannot hold/ },
  { rule: 'host-game', name: 'F7: a stage that names a type its bundle does not list', change: (f) => { choice(f, 'g-x1'); stage(f, 2).segments[0].draw.named.push('g-x1'); }, expect: /stage stage-2: g-x1 is a choose-one, which the pinned game does not list/ },
  { rule: 'host-game', name: 'F7: a stage that can reach such a type through a pool', change: (f) => { choice(f, 'g-x1'); f.lesson.pools['mixed-pool'] = ['g-n2', 'g-x1']; stage(f, 2).segments = [{ role: 'main', draw: { pool: 'mixed-pool', count: 1 } }]; }, expect: /stage stage-2: g-x1 is a choose-one/ },
  { rule: 'host-game', name: 'a stage question with a unit a game cannot be sent', change: (f) => { q(f, 'g-n2').data.unit = 'TEST UNIT'; }, expect: /g-n2 cannot be sent to a game: its data needs no field "unit"/ },
  { rule: 'host-game', name: 'a stage question with a figure', change: (f) => { q(f, 'g-n3').figure = { kind: 'base-ten', hundreds: 1, tens: 0, ones: 0, description: 'TEST DESCRIPTION: 1 hundred.' }; }, expect: /g-n3 has a figure, which a game cannot be sent/ },
  { rule: 'host-game', name: 'a stage question with a prompt too long for a game', change: (f) => { q(f, 'g-n4').prompt = `TEST GAME QUESTION 4: ${'long '.repeat(70)}`; }, expect: /g-n4 has a prompt too long for a game/ },
  { rule: 'key-complete', name: 'a question with no key entry', change: (f) => { delete f.key.entries['g-fam/r3']; }, expect: /there is no entry for g-fam\/r3/ },
  { rule: 'key-complete', name: 'a key entry for no question', change: (f) => { f.key.entries.ghost = { answer: { is: 1 }, explanation: 'TEST.' }; }, expect: /the entry ghost is not a question/ },
  { rule: 'key-rule', name: 'an answer too long for the box', change: (f) => { entry(f, 'w-gp1').answer = { is: 100 }; }, expect: /entry w-gp1: "is" must be a whole number from 0 to 99/ },
  { rule: 'key-rule', name: 'a number rule of two kinds', change: (f) => { entry(f, 'w-gp1').answer = { is: 26, oneOf: [26, 27] }; }, expect: /exactly one of/ },
  { rule: 'key-rule', name: 'a range written backwards', change: (f) => { entry(f, 'w-ip4').answer = { from: 39, to: 35 }; }, expect: /"from" must be below "to"/ },
  { rule: 'key-rule', name: 'a choice that was not offered', change: (f) => { entry(f, 'w-ip1').answer = 'o9'; }, expect: /entry w-ip1: the answer must be the id of one of the question's options/ },
  { rule: 'key-rule', name: 'an empty set of choices', change: (f) => { entry(f, 'w-ip2').answer = []; }, expect: /must list one or more different ids/ },
  { rule: 'key-rule', name: 'a misspelled number in the key', change: (f) => { entry(f, 'w-ip3').answer = { words: 'three hundred fourty-five' }; }, expect: /the words must be a whole number/ },
  { rule: 'key-rule', name: 'key words not in the key\'s form', change: (f) => { entry(f, 'c-w1').answer = { words: 'Twenty One' }; }, expect: /in the key's form/ },
  { rule: 'key-rule', name: 'an equation sample that is false', change: (f) => { entry(f, 'w-gp2').answer.sum.sample = '8 + 7 = 16'; }, expect: /field sum: the sample must be an equation this rule marks right/ },
  { rule: 'key-rule', name: 'L1-I3: an equation sample that the marker would not take as an answer', change: (f) => { entry(f, 'w-gp2').answer.sum.sample = `8${' '.repeat(10)}+${' '.repeat(10)}7${' '.repeat(10)}=${' '.repeat(10)}15`; }, expect: /at most 40 characters as typed/ },
  { rule: 'key-rule', name: 'a field with no rule', change: (f) => { delete entry(f, 'w-gp2').answer.upper; }, expect: /one rule for each field: lower, upper, sum, words/ },
  { rule: 'key-rule', name: 'a number that the pieces cannot build', change: (f) => { entry(f, 'g-b1').answer = 999; }, expect: /999 cannot be built/ },
  { rule: 'key-rule', name: 'an answer for written work', change: (f) => { entry(f, 'w-ext1').answer = 'TEST'; }, expect: /entry w-ext1: "answer" is not a field of the format/ },
  { rule: 'key-rule', name: 'written work with nothing for the parent to look for', change: (f) => { entry(f, 'w-ae1').guide = []; }, expect: /guide must list 1 to 8 things/ },
  { rule: 'key-rule', name: 'no explanation', change: (f) => { delete entry(f, 'w-ip5').explanation; }, expect: /entry w-ip5: "explanation" is missing/ },
  { rule: 'game-bundle', name: 'a pin that is not the bundle\'s hash', options: { bundle: STANDIN }, change: (f) => { f.lesson.game.manifestSha256 = '0'.repeat(64); }, expect: /the pin does not match the bundle folder/ },
  { rule: 'game-bundle', name: 'a copied list that is not the manifest\'s', options: { bundle: STANDIN }, change: (f) => { f.lesson.game.roles = ['main', 'bonus', 'boss']; }, expect: /itemTypes and roles are not the lists in the bundle's manifest/ },
  { rule: 'game-bundle', name: 'a folder that is not a bundle', options: { bundle: '/nonexistent-bundle-folder' }, expect: /is not a valid bundle/ },
  { rule: 'game-answer', name: 'L5 5.3: a stage question whose answer, written out, is one character more than a game can be told', change: (f) => { longAnswer(f, 201); }, expect: /stage stage-2: g-n2 has an answer of 201 characters written out; a game can be told 200/ },
  { rule: 'game-answer', name: 'L5 5.3: the same through a pool', change: (f) => { longAnswer(f, 201); f.lesson.pools['mixed-pool'] = ['g-n2', 'g-n3']; stage(f, 2).segments = [{ role: 'main', draw: { pool: 'mixed-pool', count: 1 } }]; }, expect: /stage stage-2: g-n2 has an answer of 201 characters/ },
];

/** Gives the stage question g-n2 a set of accepted numbers that takes `characters` to write out: 200 or 201. */
export function longAnswer(f, characters) {
  q(f, 'g-n2').data = { maxDigits: 4 };
  const three = characters === 200 ? [101, 102] : [101];
  entry(f, 'g-n2').answer = { oneOf: [...three, ...Array.from({ length: 34 - three.length }, (_, i) => 1000 + i)] };
}
