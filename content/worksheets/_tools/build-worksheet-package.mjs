#!/usr/bin/env node
// Builds a worksheet package's print pages and its on-device studio files from the two
// canonical JSON files, so print and device show the same lesson text and the same tasks.
//
//   node content/worksheets/_tools/build-worksheet-package.mjs <package-dir>
//
// <package-dir> is a versioned lesson folder such as
// content/worksheets/grade-2/math/m1-l04-ma-2-nso-1-4/v1. Writes, in that folder:
// student-print.html, student-comic-print.html and parent-guide-print.html. Writes, in
// assets/previews/first-slice: <lesson>-worksheet-studio.html and <lesson>-worksheet-data.js.
// The studio page loads the shared worksheet-studio-runtime.js from the same folder.
import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { esc, numberLineSvg, figureSvg } from './print-parts.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
const STUDIO_DIR = path.join(ROOT, 'assets/previews/first-slice');
const readCss = (name) => readFileSync(path.join(path.dirname(fileURLToPath(import.meta.url)), name), 'utf8');
const CSS = { print: readCss('worksheet-print.css'), comic: readCss('worksheet-comic.css'), studio: readCss('worksheet-studio.css') };
// Pictures used when a lesson's world names none: the Skybridge guide and challenger.
const DEFAULT_ART = {
  guideIdle: { src: 'assets/themes/superheroes/v2/guide-idle.png', alt: 'Nova, the Skybridge guide' },
  guideEncourage: { src: 'assets/themes/superheroes/v2/guide-encourage.png', alt: 'Nova cheering you on' },
  challenger: { src: 'assets/games/superheroes/v1/boss-idle.png', alt: 'Captain Static' }
};
const SUBJECT_NAMES = { math: 'Math', ela: 'ELA', science: 'Science', 'social-studies': 'Social Studies', 'computer-science': 'Computer Science', spanish: 'Spanish' };
const artOf = (worksheet) => ({ ...DEFAULT_ART, ...worksheet.world.art });

function readPackage(dir) {
  const worksheet = JSON.parse(readFileSync(path.join(dir, 'student-worksheet.json'), 'utf8'));
  const key = JSON.parse(readFileSync(path.join(dir, 'parent-guide-and-key.json'), 'utf8'));
  if (worksheet.lessonId !== key.lessonId || worksheet.version !== key.version) {
    throw new Error('student-worksheet.json and parent-guide-and-key.json name different lessons or versions');
  }
  return { worksheet, key };
}

// Every graded task in package order, required tasks first, the optional extension last.
export function allTasks(worksheet) {
  const s = worksheet.sections;
  const ae = s.applyAndExplain;
  return [
    ...s.guidedPractice.map((t) => ({ ...t, group: 'guided' })),
    ...s.independentPractice.map((t) => ({ ...t, group: 'independent' })),
    { ...ae, group: 'apply' },
    ...(ae.optionalExtension ? [{ ...ae.optionalExtension, group: 'extension' }] : [])
  ];
}

function taskLabel(task) {
  return task.itemId.split('-').pop().toUpperCase();
}

// A label that already ends in = or ? reads as a sentence to finish; others get a colon.
const withColon = (label) => (/[=?]$/.test(label.trim()) ? label : `${label}:`);

function answerArea(task) {
  const c = task.deviceControl;
  if (c.type === 'integer-fields') {
    return `<div class="fields">${c.fields.map((f) => `<div class="field"><span>${esc(withColon(f.label))}</span><span class="blank"></span></div>`).join('')}</div>`;
  }
  if (c.type === 'choice-multi' || c.type === 'choice-single') {
    const how = c.type === 'choice-multi' ? 'Mark every correct answer.' : 'Mark one answer.';
    const box = c.type === 'choice-multi' ? 'box' : 'box round';
    return `<div class="how">${how}</div><div class="choices">${task.options.map((o) => `<div class="choice"><span class="${box}"></span>${esc(o)}</div>`).join('')}</div>`;
  }
  if (c.type === 'number-and-explanation') {
    return `<div class="fields"><div class="field"><span>${esc(withColon(c.numberLabel))}</span><span class="blank"></span></div></div><div class="how">${esc(c.explanationLabel)}:</div><div class="lines">${'<div class="line"></div>'.repeat(4)}</div>`;
  }
  throw new Error(`Unknown device control type ${c.type} in ${task.itemId}`);
}

function taskCard(task) {
  const line = [task.numberLine && numberLineSvg(task.numberLine), task.figure && figureSvg(task.figure)].filter(Boolean).map((svg) => `<div class="figure">${svg}</div>`).join('');
  const hint = task.hint ? `<div class="hint"><em>Hint:</em> ${esc(task.hint)}</div>` : '';
  const badge = task.group === 'extension' ? `<div class="tag">${esc(task.label)}</div>` : '';
  return `<div class="card${task.numberLine || task.figure ? ' wide' : ''}">${badge}<div><strong>${taskLabel(task)}.</strong> ${esc(task.prompt)}</div>${hint}${line}${answerArea(task)}</div>`;
}

/**
 * A section heading and its task grid. The heading and the grid's first row are kept together in
 * one unbreakable block, so print never leaves a heading alone at the foot of a page; the rest
 * of the grid breaks between cards as before.
 */
function taskGrid(heading, tasks, lead = '') {
  const wide = (task) => Boolean(task.numberLine || task.figure);
  const firstRow = wide(tasks[0]) || tasks.length < 2 || wide(tasks[1]) ? 1 : 2;
  const rest = tasks.slice(firstRow);
  const kept = `<div class="keep"><div class="tag">${esc(heading)}</div>
    ${lead}<div class="grid">${tasks.slice(0, firstRow).map(taskCard).join('')}</div></div>`;
  return rest.length ? `${kept}<div class="grid">${rest.map(taskCard).join('')}</div>` : kept;
}

/** The optional passage a child reads aloud, as one more teaching box: its title, then one paragraph per line of the story. */
function readAloudBox(passage) {
  if (!passage) return '';
  return `<div class="explain"><strong>${esc(passage.title)}</strong>${passage.paragraphs.map((x) => `<p>${esc(x)}</p>`).join('')}</div>`;
}

/** The optional parent-reviewed mission in the parent guide: steps, a checklist to mark by hand for two rounds, and, for reading, how to count. */
function missionSection(mission) {
  if (!mission) return '';
  const blank = '______';
  const [first, second] = mission.rounds ?? ['First reading', 'Second reading'];
  const rows = mission.checklist.map((c) => `<li><strong>${esc(c.skill)}:</strong> ${esc(c.lookFor)}<br>${esc(first)}: ${blank} ${esc(second)}: ${blank}</li>`).join('');
  const count = mission.oneMinuteCount ? `
  <p><strong>One-minute count:</strong> ${esc(mission.oneMinuteCount)}</p>
  <p>Words read correctly in one minute. ${esc(first)}: ${blank} ${esc(second)}: ${blank}</p>` : '';
  const norms = mission.norms ? `
  <p><strong>About the numbers:</strong> ${esc(mission.norms)}</p>` : '';
  return `<section class="section"><h2>${esc(mission.title ?? 'Read-aloud mission')}</h2><ol>${mission.steps.map((x) => `<li>${esc(x)}</li>`).join('')}</ol>
  <p><strong>Checklist:</strong> mark each one yes, almost or not yet.</p><ul>${rows}</ul>${count}
  <p>${esc(mission.practiceLabel ?? 'Words to practise')}: ${blank}${blank}${blank}${blank}</p>${norms}</section>`;
}

function studentBody(ws, comic) {
  const s = ws.sections;
  const g = s.goalAndPrep;
  const panel = comic ? 'panel' : 'section';
  const picture = (art) => (comic && art ? `<img class="art" src="${esc(art.src)}" alt="${esc(art.alt)}">` : '');
  const worked = s.workedExamples.map((w) => `<div class="card"><strong>${esc(w.title)}</strong><p><em>${esc(w.scenario)}</em></p><ol>${w.steps.map((x) => `<li>${esc(x)}</li>`).join('')}</ol>${w.numberLineDemo ? `<div class="figure">${numberLineSvg(w.numberLineDemo)}</div>` : ''}${w.figure ? `<div class="figure">${figureSvg(w.figure)}</div>` : ''}<div class="why"><strong>Why it works:</strong> ${esc(w.whyItWorks)}</div></div>`).join('');
  return `
  <section class="${panel}"><div class="tag">Section 1 · Goal and preparation</div>
    <p><strong>Goal:</strong> ${esc(g.childGoal)}</p>
    <p><strong>Remember:</strong></p><ul>${g.prerequisiteReminders.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>
    <p><strong>Words to know:</strong></p><ul>${g.vocabulary.map((v) => `<li><strong>${esc(v.term)}:</strong> ${esc(v.meaning)}</li>`).join('')}</ul>
    <p><strong>You need:</strong> ${esc(g.materials.print)}</p></section>
  <section class="${panel}"><div class="tag">Section 2 · Learn the idea</div>
    <div class="with-art">${picture(ws._art.guideIdle)}<h2>${esc(s.teachTheIdea.headline)}</h2></div>
    ${s.teachTheIdea.figure ? `<div class="figure">${figureSvg(s.teachTheIdea.figure)}</div>` : ''}
    ${s.teachTheIdea.explanations.map((e) => `<div class="explain"><strong>${esc(e.subheading)}</strong><p>${esc(e.body)}</p></div>`).join('')}${readAloudBox(s.teachTheIdea.readAloud)}</section>
  <section class="${panel}"><div class="tag">Section 3 · Worked examples</div>${worked}</section>
  <section class="${panel}">${taskGrid('Section 4 · Guided practice (the hints get smaller)', s.guidedPractice, picture(ws._art.guideEncourage))}</section>
  <section class="${panel}">${taskGrid('Section 5 · Practice on your own', s.independentPractice)}</section>
  <section class="${panel}"><div class="tag">Section 6 · Apply and explain</div>
    ${picture(ws._art.challenger)}${taskCard({ ...s.applyAndExplain, group: 'apply' })}
    ${s.applyAndExplain.optionalExtension ? taskCard({ ...s.applyAndExplain.optionalExtension, group: 'extension' }) : ''}</section>`;
}

function page({ title, css, toolbar, body }) {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${esc(title)}</title>
  <style>
${css}  </style>
</head>
<body>
  <div class="toolbar no-print">${toolbar}</div>
  <main class="sheet">${body}
  </main>
  <script src="print-toolbar.js"></script>
</body>
</html>
`;
}

function header(ws, eyebrow) {
  return `<header class="masthead"><div class="eyebrow">${esc(eyebrow)}</div><h1>${esc(ws.title)}</h1>
    <p>${esc(ws.world.settingIntroForNonGamers)}</p><div class="name-line"><span>Name:</span><span>Date:</span></div></header>`;
}

function studentPage(ws, comic, studioHref) {
  const id = `${ws.lessonId}@v${ws.version}`;
  const code = ws.standardCodes.FL[0].replace(`${ws.subject}/`, '');
  const links = [
    `<a href="${studioHref}">On-device worksheet</a>`,
    comic ? '<a href="student-print.html">Black-and-white sheet</a>' : '<a href="student-comic-print.html">Color comic sheet</a>',
    '<a href="parent-guide-print.html">Parent guide and key</a>',
    `<button type="button" id="printSheetBtn">Print this sheet</button>`
  ].join('');
  return page({
    title: `${ws.title} — ${comic ? 'Color comic student worksheet' : 'Black-and-white student worksheet'} (v${ws.version})`,
    css: comic ? CSS.comic : CSS.print,
    toolbar: `<div><strong>Student worksheet, no answers on it</strong> — ${esc(id)} · Florida ${esc(code)}</div><div class="links">${links}</div>`,
    body: header(ws, `Grade ${ws.grade} ${SUBJECT_NAMES[ws.subject]} · ${ws.lessonId.toUpperCase()} · Florida ${code}`) + studentBody(ws, comic)
  });
}

function keyLine(task, entry) {
  if (entry.fields) {
    const labels = Object.fromEntries((task.deviceControl.fields || []).map((f) => [f.fieldId, f.label]));
    const label = (k) => labels[k] || task.deviceControl.numberLabel || k;
    return Object.entries(entry.fields).map(([k, v]) => `${esc(withColon(label(k)))} <strong>${v}</strong>`).join('<br>');
  }
  if (entry.acceptedRanges) return Object.entries(entry.acceptedRanges).map(([k, [lo, hi]]) => `${esc(task.deviceControl.fields.find((f) => f.fieldId === k).label)}: any number from <strong>${lo}</strong> to <strong>${hi}</strong>`).join('<br>');
  if (entry.correctOptions) return `Correct choices: <strong>${entry.correctOptions.map(esc).join(', ')}</strong>`;
  if (entry.correctOption) return `Correct choice: <strong>${esc(entry.correctOption)}</strong>`;
  if (entry.number !== undefined) return `${esc(withColon(task.deviceControl.numberLabel))} <strong>${entry.number}</strong>`;
  throw new Error(`No answer form for ${task.itemId}`);
}

function keyEntry(key, task) {
  const k = key.answerKey;
  return k.guidedPractice[task.itemId] || k.independentPractice[task.itemId] || k.applyAndExplain[task.itemId];
}

function parentPage(ws, key) {
  const g = key.teachingWithoutGamesGuide;
  const rows = allTasks(ws).map((t) => {
    const e = keyEntry(key, t);
    if (!e) throw new Error(`Answer key has no entry for ${t.itemId}`);
    const more = [e.explanation, e.whyOthersAreWrong, e.sampleChildExplanation && `Sample explanation: ${e.sampleChildExplanation}`].filter(Boolean).map((x) => `<p>${esc(x)}</p>`).join('');
    const crit = e.parentReviewCriteria ? `<p><strong>What to look for:</strong></p><ul>${e.parentReviewCriteria.map((c) => `<li>${esc(c)}</li>`).join('')}</ul>` : '';
    return `<div class="card"><strong>${taskLabel(t)}.</strong> ${esc(t.prompt)}<div class="answer">${keyLine(t, e)}</div>${more}${crit}</div>`;
  }).join('');
  const body = `<header class="masthead"><div class="eyebrow">Parent only · keep separate from the student sheet</div><h1>${esc(ws.title)}</h1>
    <p><strong>Benchmark ${esc(ws.standardCodes.FL[0])}:</strong> ${esc(ws.benchmarkText)} · <strong>Time:</strong> ${esc(g.estimatedTimeMinutes)}</p></header>
  <section class="section"><h2>How to teach this lesson without the game</h2><ol>${g.howToIntroduce.map((x) => `<li>${esc(x)}</li>`).join('')}</ol></section>
  <section class="section"><h2>Mistakes to watch for</h2><ul>${g.commonMisconceptions.map((m) => `<li><strong>${esc(m.misconception)}</strong> ${esc(m.coachingPrompt)}</li>`).join('')}</ul></section>
  ${missionSection(key.mission)}<section class="section"><h2>Answer key</h2>${rows}</section>`;
  return page({
    title: `Parent guide and answer key — ${ws.title} (v${ws.version})`,
    css: CSS.print,
    toolbar: `<div><strong>Parent guide and answer key</strong> — ${esc(ws.lessonId)}@v${ws.version}</div><div class="links"><a href="student-print.html">Student sheet</a><button type="button" id="printSheetBtn">Print parent key</button></div>`,
    body
  });
}

function checksFromKey(ws, key) {
  return Object.fromEntries(allTasks(ws).map((t) => {
    const e = keyEntry(key, t);
    const pick = ['fields', 'acceptedRanges', 'correctIndices', 'correctIndex', 'number'];
    return [t.itemId, Object.fromEntries(pick.filter((p) => e[p] !== undefined).map((p) => [p, e[p]]))];
  }));
}

function studioPage(ws, dataFile) {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${esc(ws.title)} — On-device worksheet (v${ws.version})</title>
  <style>
${CSS.studio}  </style>
</head>
<body>
  <header class="top-bar">
    <div class="brand">${esc(ws.lessonId.toUpperCase())} · ${esc(ws.title)}</div>
    <div class="nav-row">
      <span class="save-pill" id="saveStatus" role="status">Ready</span>
      <a class="btn" id="printLink" href="#">Print sheet</a>
      <button type="button" class="btn" id="resetLessonBtn">Clear my answers</button>
    </div>
  </header>
  <main class="studio-wrap">
    <div class="alert" id="saveAlert" role="alert" hidden>
      <span id="saveAlertText"></span>
      <button type="button" class="btn" id="retrySaveBtn">Try saving again</button>
    </div>
    <article class="sheet-card" id="lessonRoot"></article>
  </main>
  <script src="${dataFile}"></script>
  <script src="worksheet-studio-runtime.js"></script>
</body>
</html>
`;
}

function build(packageDir) {
  const dir = path.resolve(packageDir);
  const { worksheet, key } = readPackage(dir);
  const toRoot = path.relative(dir, ROOT).split(path.sep).join('/');
  const last = worksheet.lessonId.split('/').pop();
  const slug = worksheet.subject === 'math' ? last : `${last}-${worksheet.subject}`;
  const studioName = `${slug}-worksheet-studio.html`;
  const dataName = `${slug}-worksheet-data.js`;
  const studioHref = `${toRoot}/assets/previews/first-slice/${studioName}`;
  const placeArt = (prefix) => Object.fromEntries(Object.entries(artOf(worksheet)).map(([k, v]) => [k, v && { ...v, src: `${prefix}/${v.src}` }]));
  const art = placeArt(toRoot);
  const ws = { ...worksheet, _art: art };
  writeFileSync(path.join(dir, 'student-print.html'), studentPage(ws, false, studioHref));
  writeFileSync(path.join(dir, 'student-comic-print.html'), studentPage(ws, true, studioHref));
  writeFileSync(path.join(dir, 'parent-guide-print.html'), parentPage(ws, key));
  const fromStudio = path.relative(STUDIO_DIR, dir).split(path.sep).join('/');
  const data = {
    packagePath: fromStudio,
    worksheet,
    checks: checksFromKey(worksheet, key),
    art: placeArt(path.relative(STUDIO_DIR, ROOT).split(path.sep).join('/'))
  };
  const banner = `// Generated by content/worksheets/_tools/build-worksheet-package.mjs from ${path.relative(ROOT, dir)}. Do not edit by hand.\n`;
  writeFileSync(path.join(STUDIO_DIR, dataName), `${banner}window.GEK_WORKSHEET_STUDIO = ${JSON.stringify(data)};\n`);
  writeFileSync(path.join(STUDIO_DIR, studioName), studioPage(worksheet, dataName));
  return [studioName, dataName];
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  if (!process.argv[2]) {
    console.error('Usage: node content/worksheets/_tools/build-worksheet-package.mjs <package-dir>');
    process.exit(2);
  }
  const written = build(process.argv[2]);
  console.log(`Built print pages in ${process.argv[2]} and ${written.join(', ')}`);
}
