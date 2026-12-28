#!/usr/bin/env node
// The author's print template for the lesson format (docs/LESSON_FORMAT_SPEC.md section 5).
// Writes a lesson folder's plain print pages, marked so the checker can compare them with
// lesson.json and key.json: no script, nothing fetched but the folder's own stylesheet.
//
//   node content/worksheets/_tools/lesson-print.mjs <lesson-folder> [--notes <parent-notes.json>]
//
// The parent's teaching notes live outside the version folder, in parent-notes.json beside it
// ({ estimatedTimeMinutes, howToIntroduce, commonMisconceptions, checkCoverage, keyPicture, mission }, where
// keyPicture is a number line with shaded zones, or { kind: "ten-frames", frames, legend }, or { kind: "pairs", sets }); --notes names
// another file. They print on the parent guide as unmarked text and pictures, which the reading
// sheet lists for a person to read. The guide also shows the pinned theme's card banner.
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { TYPES, printParts, answerSpaces } from '../../../tools/lesson/marking.mjs';
import { itemsOf } from '../../../tools/lesson/draws.mjs';
import { esc } from './print-parts.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const SECTION_NAMES = {
  goal: 'Section 1 · Goal and preparation', teach: 'Section 2 · Learn the idea', worked: 'Section 3 · Worked examples',
  guided: 'Section 4 · Guided practice (the hints get smaller)', independent: 'Section 5 · Practice on your own',
  apply: 'Section 6 · Apply and explain', extension: 'Optional challenge'
};
const GUIDE_NAMES = { guided: 'Guided practice', independent: 'On your own', apply: 'Apply and explain', extension: 'Optional challenge' };
const SUBJECT_NAMES = { math: 'Math', ela: 'ELA', science: 'Science', 'social-studies': 'Social Studies', 'computer-science': 'Computer Science', spanish: 'Spanish' };
/** How a grade is headed on paper: grade 0 is Kindergarten. */
const gradeLabel = (grade) => (grade === 0 ? 'Kindergarten' : `Grade ${grade}`);
const range = (from, to) => Array.from({ length: to - from + 1 }, (_, i) => from + i);
const part = (role, text, tag = 'span', more = '') => `<${tag} data-part="${role}"${more}>${esc(text)}</${tag}>`;
const imgAttrs = (figure, cls) => `class="${cls}" role="img" aria-label="${esc(figure.description)}" xmlns="http://www.w3.org/2000/svg"`;

function numberLine(f) {
  const width = 560;
  const x = (v) => (28 + ((v - f.min) / (f.max - f.min)) * (width - 56)).toFixed(1);
  const ticks = range(0, (f.max - f.min) / f.step).map((i) => f.min + i * f.step).map((v) => {
    const ten = v % 10 === 0;
    return `<line data-tick="${v}" x1="${x(v)}" x2="${x(v)}" y1="${ten ? 38 : 44}" y2="${ten ? 66 : 60}" stroke="#000" stroke-width="${ten ? 2.4 : 1.6}"/>`;
  });
  const labels = f.labels.map((v) => `<text data-label="${v}" x="${x(v)}" y="84" text-anchor="middle" font-size="15" font-weight="700">${v}</text>`);
  const point = f.point
    ? [`<circle data-point="${f.point.name}" cx="${x(f.point.at)}" cy="52" r="7" fill="#000"/>`, `<text data-point-name x="${x(f.point.at)}" y="24" text-anchor="middle" font-size="16" font-weight="800">${f.point.name}</text>`]
    : [];
  return `<svg data-figure="number-line" ${imgAttrs(f, 'figure')} viewBox="0 0 ${width} 96"><line x1="28" x2="${width - 28}" y1="52" y2="52" stroke="#000" stroke-width="2.4"/>${[...ticks, ...labels, ...point].join('')}</svg>`;
}

const dot = (kind, cx, cy, more = '') => {
  const paint = kind === 'ringed' || kind === 'left-over' ? 'r="9" fill="none" stroke="#000" stroke-width="3"' : 'r="10" fill="#000"';
  return `<circle data-dot="${kind}"${more} cx="${cx}" cy="${cy}" ${paint}/>`;
};

function tenFrames(f) {
  const box = 30;
  const frames = f.frames.map((frame, n) => {
    const left = 4 + n * (5 * box + 26);
    const place = (i) => [left + (i % 5) * box, 4 + Math.floor(i / 5) * box];
    const boxes = range(0, 9).map((i) => `<rect data-box="${i + 1}" x="${place(i)[0]}" y="${place(i)[1]}" width="${box}" height="${box}" fill="none" stroke="#000" stroke-width="2"/>`);
    const dots = range(0, frame.filled + frame.ringed - 1).map((i) => dot(i < frame.filled ? 'filled' : 'ringed', place(i)[0] + box / 2, place(i)[1] + box / 2));
    return `<g data-frame="${n + 1}">${[...boxes, ...dots].join('')}</g>`;
  });
  return `<svg data-figure="ten-frames" ${imgAttrs(f, 'figure frames')} viewBox="0 0 ${f.frames.length * (5 * box + 26)} ${2 * box + 8}">${frames.join('')}</svg>`;
}

function pairs(f) {
  const full = Math.floor(f.count / 2);
  const cx = (c) => 20 + (c - 1) * 34;
  const dots = range(1, full).flatMap((c) => [dot('paired', cx(c), 20, ` data-column="${c}" data-row="top"`), dot('paired', cx(c), 54, ` data-column="${c}" data-row="bottom"`)]);
  if (f.count % 2 === 1) dots.push(dot('left-over', cx(full + 1), 20, ` data-column="${full + 1}" data-row="top"`));
  return `<svg data-figure="pairs" ${imgAttrs(f, 'figure dots')} viewBox="0 0 ${Math.max(cx(full + 1) + 20, 120)} 74">${dots.join('')}</svg>`;
}

/** Base-ten blocks as the lesson's shorthand: a square for each hundred, a tall bar for each ten, a small square for each one. */
function baseTen(f) {
  const piece = (kind, x, y, w, h, fill) => `<rect data-piece="${kind}" x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}" stroke="#000" stroke-width="2"/>`;
  const out = [];
  let x = 4;
  for (let i = 0; i < f.hundreds; i += 1) { out.push(piece('hundreds', x, 4, 46, 46, 'none')); x += 54; }
  if (f.hundreds && (f.tens || f.ones)) x += 10;
  const tensCols = Math.min(f.tens, 10);
  for (let i = 0; i < f.tens; i += 1) out.push(piece('tens', x + (i % 10) * 12, 4 + Math.floor(i / 10) * 54, 8, 46, '#000'));
  if (f.tens) x += tensCols * 12 + 12;
  for (let i = 0; i < f.ones; i += 1) out.push(piece('ones', x + (i % 5) * 12, 4 + Math.floor(i / 5) * 12, 8, 8, '#000'));
  if (f.ones) x += 5 * 12;
  const rows = Math.max(1, Math.ceil(f.tens / 10), Math.ceil(Math.ceil(f.ones / 5) * 12 / 54));
  return `<svg data-figure="base-ten" ${imgAttrs(f, 'figure blocks')} viewBox="0 0 ${x + 4} ${rows * 54 + 4}">${out.join('')}</svg>`;
}

function figure(f) {
  if (f.kind === 'base-ten') return baseTen(f);
  if (f.kind === 'number-line') return numberLine(f);
  if (f.kind === 'ten-frames') return tenFrames(f);
  if (f.kind === 'pairs') return pairs(f);
  throw new Error(`The print template has no drawing for figure kind ${f.kind}`);
}

function block(b) {
  let body;
  if (b.kind === 'list') body = `<ul>${b.items.map((t) => part('item', t, 'li')).join('')}</ul>`;
  else if (b.kind === 'vocabulary') body = `<p>${part('term', b.term, 'strong')}: ${part('meaning', b.meaning)}</p>`;
  else body = part(b.kind, b.text, 'p', b.kind === 'step' ? ' class="step"' : '');
  return `<div class="block block-${b.kind}" data-block="${b.id}">${body}${b.figure ? figure(b.figure) : ''}</div>`;
}

const LONG_KINDS = ['equation', 'number-words'];
const hasLongField = (item) => item.type === 'multi-field' && item.data.fields.some((f) => LONG_KINDS.includes(f.kind));

// A written answer gets ruled lines, so a sentence or two fits by hand (C58-3, CS-P1).
const WRITING_LINES = 4;
const writing = () => `<div class="field writing">Write your answer on the lines.<span class="space line" data-answer-space></span>${'<span class="rule" aria-hidden="true"></span>'.repeat(WRITING_LINES - 1)}</div>`;

function question(item, number) {
  const spaces = answerSpaces(item);
  // An equation or number-words field gets a long blank, so a whole equation or number fits on paper.
  const long = (name) => item.type === 'multi-field' && LONG_KINDS.includes(item.data.fields.find((f) => f.id === name)?.kind);
  const space = (name) => `<span class="space${long(name) ? ' long' : ''}" data-answer-space${name ? `="${name}"` : ''}></span>`;
  let named = 0;
  const body = printParts(item).map(([role, text]) => {
    if (role === 'prompt') return part('prompt', text, 'p');
    if (role === 'option') return `<div class="option"><span class="box${item.type === 'choose-one' ? ' round' : ''}"></span>${part('option', text)}</div>`;
    const tail = ['field-label', 'value-label', 'written-label'].includes(role) && Array.isArray(spaces) ? space(spaces[named++]) : '';
    const cls = role === 'written-label' ? ' class="field written"' : ' class="field"';
    return `<div${cls}>${part(role, text)}${tail}</div>`;
  });
  const wide = item.figure || item.type === 'value-and-written' || item.type === 'written' || hasLongField(item) ? ' wide' : '';
  return `<div class="question${wide}" data-question="${item.identity}" data-number="${number}"><p class="qhead">${part('number', `${number}.`, 'strong')}</p>${body.join('')}${item.hint ? `<p class="hint">Hint: ${part('hint', item.hint)}</p>` : ''}${item.figure ? figure(item.figure) : ''}${spaces === 'some' ? (item.type === 'written' ? writing() : `<div class="field">Answer: ${space()}</div>`) : ''}</div>`;
}

const page = (title, body, kind = 'student') => `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<link rel="stylesheet" href="sheet.css">
</head>
<body>
<main class="sheet${kind === 'guide' ? ' guide' : ''}">
${body}
</main>
</body>
</html>
`;

const section = (name, inner, grid = false) => `<section class="section" data-section="${name}"><h2>${SECTION_NAMES[name]}</h2>${grid ? `<div class="grid">${inner.join('')}</div>` : inner.join('')}</section>`;

function studentPage(lesson) {
  const items = itemsOf(lesson);
  const code = lesson.standard.replace(`${lesson.subject}/`, '');
  const head = `<header class="masthead"><p class="eyebrow">${gradeLabel(lesson.grade)} ${SUBJECT_NAMES[lesson.subject]} · Map ${lesson.map}, lesson ${lesson.position} · Florida ${esc(code)}</p><h1>${esc(lesson.title)}</h1><p class="name-line"><span>Name:</span><span>Date:</span></p></header>`;
  const teaching = ['goal', 'teach', 'worked'].map((s) => section(s, lesson.teaching[s].map(block)));
  const work = ['guided', 'independent', 'apply', 'extension'].filter((s) => s in lesson.worksheet)
    .map((s) => section(s, lesson.worksheet[s].map((id, i) => question(items.get(id), i + 1)), s === 'guided' || s === 'independent'));
  return page(`${lesson.title} (student sheet, version ${lesson.version})`, [head, ...teaching, ...work].join('\n'));
}

// ---- Parent guide (colored, for a person; the checker compares only its marked answer parts) ----
const ROOT = path.resolve(HERE, '../../..');
const TONES = { guided: 'teal', independent: 'blue', apply: 'violet', extension: 'amber' };
const ICON_WARN = '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.5 22.5 21h-21Z" fill="#F59E0B" stroke="#92400E" stroke-width="1.5" stroke-linejoin="round"/><path d="M12 9v5.5" stroke="#0F172A" stroke-width="2.4" stroke-linecap="round"/><circle cx="12" cy="17.6" r="1.4" fill="#0F172A"/></svg>';
const ICON_TRY = '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10" fill="#0E7490"/><path d="m7 12.5 3.2 3.2L17 9" fill="none" stroke="#FFFFFF" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';

/** The theme's card banner as a data: picture, after checking the theme file is the one the lesson pins. */
function themeBanner(lesson) {
  const dir = path.join(ROOT, 'assets', 'themes', lesson.theme.themeId, `v${lesson.theme.version}`);
  const manifest = readFileSync(path.join(dir, 'theme.json'));
  if (createHash('sha256').update(manifest).digest('hex') !== lesson.theme.manifestSha256) throw new Error(`The theme file in ${dir} is not the one lesson.json pins`);
  const banner = JSON.parse(manifest).assets?.cardBanner;
  if (!banner) return '';
  const bytes = readFileSync(path.join(dir, banner.path));
  if (createHash('sha256').update(bytes).digest('hex') !== banner.sha256) throw new Error(`${banner.path} does not match its theme entry`);
  return `<img class="banner" src="data:${banner.mimeType};base64,${bytes.toString('base64')}" alt="${esc(banner.alt)}" width="${banner.width}" height="${banner.height}">`;
}

/** A colored number line for the parent: optional shaded zones, a halfway mark and a point. Not a marked figure. */
function colorLine(f) {
  const width = 560;
  const x = (v) => 28 + ((v - f.min) / (f.max - f.min)) * (width - 56);
  const n = (v) => v.toFixed(1);
  const step = f.step ?? 1;
  const zones = (f.zones ?? []).map((z) => {
    const left = x(z.from) - 9;
    const right = x(z.to) + 9;
    return `<rect class="zone-${z.tone}" x="${n(left)}" y="34" width="${n(right - left)}" height="36" rx="8"/><text class="zone-text-${z.tone}" x="${n((left + right) / 2)}" y="112" text-anchor="middle" font-size="13" font-weight="700">${esc(z.label)}</text>`;
  });
  const ticks = [];
  for (let v = f.min; v <= f.max; v += step) {
    const ten = (f.tens ?? []).includes(v) || v % 10 === 0;
    ticks.push(`<line x1="${n(x(v))}" x2="${n(x(v))}" y1="${ten ? 36 : 44}" y2="${ten ? 68 : 60}" stroke="#0F172A" stroke-width="${ten ? 3 : 1.6}"/>`);
  }
  const labels = (f.labels ?? []).map((v) => `<text x="${n(x(v))}" y="88" text-anchor="middle" font-size="14" font-weight="${v % 10 === 0 ? 800 : 600}" fill="#0F172A">${v}</text>`);
  const towers = (f.tens ?? []).map((v) => `<path d="M${n(x(v) - 7)} 30 L${n(x(v))} 14 L${n(x(v) + 7)} 30 Z" fill="#1D4ED8"/>`);
  const half = 'halfway' in f ? `<circle cx="${n(x(f.halfway))}" cy="52" r="9" fill="#FFFFFF" stroke="#B45309" stroke-width="3"/><text x="${n(x(f.halfway))}" y="24" text-anchor="middle" font-size="12" font-weight="800" fill="#92400E">halfway</text>` : '';
  const point = f.point ? `<circle cx="${n(x(f.point.at))}" cy="52" r="8" fill="#DC2626" stroke="#FFFFFF" stroke-width="2"/><text x="${n(x(f.point.at))}" y="24" text-anchor="middle" font-size="14" font-weight="800" fill="#B91C1C">${esc(f.point.name)} = ${f.point.at}</text>` : '';
  const tall = f.zones?.length ? 124 : 100;
  return `<svg class="picture" viewBox="0 0 ${width} ${tall}" role="img" aria-label="${esc(f.description)}" xmlns="http://www.w3.org/2000/svg">${zones.join('')}<line x1="28" x2="${width - 28}" y1="52" y2="52" stroke="#0F172A" stroke-width="2.4"/>${[...ticks, ...towers, ...labels].join('')}${half}${point}</svg>`;
}

/** The same picture the child sees, in color, with the point's number written in for the parent. */
function answerPicture(figure) {
  if (figure?.kind === 'pairs') return colorPairs([{ count: figure.count, label: '' }], `${figure.description} For the parent: ${figure.count} is ${figure.count % 2 ? 'odd' : 'even'}.`);
  if (figure?.kind !== 'number-line') return '';
  const labels = range(0, (figure.max - figure.min) / figure.step).map((i) => figure.min + i * figure.step);
  const words = figure.point ? `${figure.description} For the parent: Point ${figure.point.name} is at ${figure.point.at}.` : figure.description;
  return colorLine({ ...figure, labels, description: words });
}

const countOf = (draws) => draws.reduce((sum, d) => sum + ('pool' in d ? d.count : d.named.length), 0);
function checkMeter(name, check) {
  const total = countOf(check.draws);
  const pass = Math.ceil((total * check.passPercent) / 100);
  const dots = range(1, total).map((i) => `<circle cx="${10 + (i - 1) * 20}" cy="10" r="7" class="${i <= pass ? 'dot-pass' : 'dot-spare'}"/>`).join('');
  return `<div class="meter"><p><strong>${name === 'mastery' ? 'Mastery check' : 'Review check'}</strong>: ${total} questions. Passing is ${pass} right (${check.passPercent}%).</p><svg viewBox="0 0 ${total * 20} 20" width="${total * 20}" height="20" role="img" aria-label="${pass} of ${total} questions shaded: the number right needed to pass." xmlns="http://www.w3.org/2000/svg">${dots}</svg></div>`;
}

function glance(lesson, notes) {
  const chips = ['guided', 'independent', 'apply', 'extension'].filter((s) => lesson.worksheet[s]?.length)
    .map((s) => `<span class="chip tone-${TONES[s]}">${esc(GUIDE_NAMES[s])}: ${lesson.worksheet[s].length}</span>`);
  const time = notes ? `<p><strong>Time:</strong> ${esc(notes.estimatedTimeMinutes)}</p>` : '';
  return `<section class="section glance"><h2>This lesson at a glance</h2>${time}<p><strong>Worksheet questions:</strong></p><p class="chips">${chips.join('')}</p>${Object.entries(lesson.checks).map(([name, check]) => checkMeter(name, check)).join('')}${notes?.checkCoverage ? `<ul class="coverage">${notes.checkCoverage.map((t) => `<li>${esc(t)}</li>`).join('')}</ul>` : ''}<p class="small">The checks use different questions from the worksheet and have no hints, so they show what your child can do alone.</p></section>`;
}

/** Colored ten-frames for the parent: each frame's dots in two tones (the first number, then the second), with a legend. */
function colorFrames(k) {
  const box = 34;
  const paint = { down: 'fill="#1D4ED8" stroke="#0F172A" stroke-width="1.5"', up: 'fill="#F59E0B" stroke="#92400E" stroke-width="3"' };
  const frameWidth = 5 * box + 30;
  const frames = k.frames.map((frame, n) => {
    const left = 6 + n * frameWidth;
    const place = (i) => [left + (i % 5) * box, 6 + Math.floor(i / 5) * box];
    const boxes = range(0, 9).map((i) => `<rect x="${place(i)[0]}" y="${place(i)[1]}" width="${box}" height="${box}" fill="#FFFFFF" stroke="#0F172A" stroke-width="2"/>`);
    const tones = [...Array(frame.first).fill('down'), ...Array(frame.second).fill('up')];
    const dots = tones.map((tone, i) => `<circle cx="${place(i)[0] + box / 2}" cy="${place(i)[1] + box / 2}" r="11" ${paint[tone]}/>`);
    return [...boxes, ...dots].join('');
  });
  const legendY = 2 * box + 30;
  const legend = k.legend.map((item, i) => `<circle cx="16" cy="${legendY + i * 24}" r="8" ${paint[item.tone]}/><text x="32" y="${legendY + i * 24 + 5}" font-size="13" font-weight="700" fill="#0F172A">${esc(item.label)}</text>`);
  const height = legendY + k.legend.length * 24;
  return `<svg class="picture" viewBox="0 0 ${Math.max(k.frames.length * frameWidth + 12, 420)} ${height}" role="img" aria-label="${esc(k.description)}" xmlns="http://www.w3.org/2000/svg">${frames.join('')}${legend.join('')}</svg>`;
}

/** Colored pairs for the parent: each set of dots in pairs, one above the other, a dot with no partner in orange, with its label. */
function colorPairs(sets, description) {
  const gap = 30;
  let left = 14;
  const drawn = sets.map((set) => {
    const full = Math.floor(set.count / 2);
    const cx = (c) => left + (c - 1) * gap;
    const dots = range(1, full).flatMap((c) => [`<circle cx="${cx(c)}" cy="22" r="10" fill="#1D4ED8" stroke="#0F172A" stroke-width="1.5"/>`, `<circle cx="${cx(c)}" cy="54" r="10" fill="#1D4ED8" stroke="#0F172A" stroke-width="1.5"/>`, `<line x1="${cx(c)}" x2="${cx(c)}" y1="32" y2="44" stroke="#0F172A" stroke-width="2"/>`]);
    if (set.count % 2 === 1) dots.push(`<circle cx="${cx(full + 1)}" cy="22" r="10" fill="#F59E0B" stroke="#92400E" stroke-width="3"/>`);
    const label = set.label ? `<text x="${left - 10}" y="88" font-size="13" font-weight="700" fill="#0F172A">${esc(set.label)}</text>` : '';
    const width = Math.max((full + (set.count % 2)) * gap, set.label ? set.label.length * 6.6 : 0);
    left += width + 30;
    return dots.join('') + label;
  });
  const height = sets.some((set) => set.label) ? 96 : 70;
  return `<svg class="picture" viewBox="0 0 ${Math.max(left, 560)} ${height}" role="img" aria-label="${esc(description)}" xmlns="http://www.w3.org/2000/svg">${drawn.join('')}</svg>`;
}

function keyPicture(notes) {
  const k = notes?.keyPicture;
  if (!k) return '';
  const picture = k.kind === 'ten-frames' ? colorFrames(k)
    : k.kind === 'pairs' ? colorPairs(k.sets, k.description)
    : colorLine({ min: k.min, max: k.max, step: 1, labels: range(k.min, k.max), zones: k.zones, tens: k.tens, halfway: k.halfway, description: k.description });
  return `<section class="section picture-card"><h2>${esc(k.title)}</h2>${picture}<p>${esc(k.caption)}</p></section>`;
}

function teachNotes(notes) {
  if (!notes) return '';
  const steps = notes.howToIntroduce.map((t, i) => `<li><span class="step-number">${i + 1}</span><span>${esc(t)}</span></li>`).join('');
  const mistakes = notes.commonMisconceptions.map((m) => `<div class="mistake"><p class="mistake-head">${ICON_WARN}<strong>${esc(m.misconception)}</strong></p><p class="try">${ICON_TRY}<span><strong>Try this:</strong> ${esc(m.coachingPrompt)}</span></p></div>`).join('');
  return `<section class="section"><h2>How to teach this lesson without the game</h2><ol class="steps">${steps}</ol></section><section class="section"><h2>Mistakes to watch for</h2><div class="mistakes">${mistakes}</div></section>`;
}

/** The optional parent-reviewed mission: steps, a checklist marked by hand for two rounds, and, for reading, the one-minute count. */
function missionNotes(notes) {
  const m = notes?.mission;
  if (!m) return '';
  const blank = '<span class="space"></span>';
  const [first, second] = m.rounds ?? ['First reading', 'Second reading'];
  // Each label stays with its blank, and the pairs wrap onto new lines on a narrow screen (C46-V1).
  const pair = (label) => `<span class="pair">${esc(label)}: ${blank}</span>`;
  const rounds = `${pair(first)} ${pair(second)}`;
  const rows = m.checklist.map((c) => `<li><p><strong>${esc(c.skill)}:</strong> ${esc(c.lookFor)}</p><div class="field mission-field">${rounds}</div></li>`).join('');
  const count = m.oneMinuteCount ? `<p><strong>One-minute count:</strong> ${esc(m.oneMinuteCount)}</p><div class="field mission-field"><span class="pair">Words correct in one minute.</span> ${rounds}</div>` : '';
  const norms = m.norms ? `<p><strong>About the numbers:</strong> ${esc(m.norms)}</p>` : '';
  return `<section class="section picture-card"><h2>${esc(m.title ?? 'Read-aloud mission')}</h2><ol class="steps">${m.steps.map((x, i) => `<li><span class="step-number">${i + 1}</span><span>${esc(x)}</span></li>`).join('')}</ol><p><strong>Checklist:</strong> mark each one yes, almost or not yet.</p><ul class="checklist mission-checks">${rows}</ul>${count}<div class="field mission-field">${pair(m.practiceLabel ?? 'Words to practise')}</div>${norms}</section>`;
}

function guidePage(lesson, key, notes) {
  const items = itemsOf(lesson);
  const answer = ([section, id, number]) => {
    const item = items.get(id);
    const entry = key.entries[id];
    const labelOf = (field) => (item.type === 'multi-field' ? item.data.fields.find((f) => f.id === field).label : item.data.valueLabel);
    const answers = TYPES[item.type].answers(item, entry).map((a) => `<li>${a.field ? `${esc(labelOf(a.field))}${/[=?]$/.test(labelOf(a.field)) ? ' ' : ': '}` : ''}<span data-part="answer"${a.field ? ` data-field="${a.field}"` : ''}>${esc(a.text)}</span></li>`);
    const guide = (entry.guide ?? []).map((g) => `<li><span class="tick" aria-hidden="true"></span>${part('guide', g)}</li>`);
    const parts = [
      `<p class="qhead"><span class="chip tone-${TONES[section]}">${esc(GUIDE_NAMES[section])} ${number}</span> ${esc(item.prompt)}</p>`,
      answerPicture(item.figure),
      answers.length ? `<div class="answer-box"><p class="answer-title">${item.type === 'choose-one' ? 'The choice to pick' : item.type === 'choose-many' ? 'The choices to pick' : 'Answer'}</p><ul class="answers">${answers.join('')}</ul></div>` : '',
      'explanation' in entry ? `<p class="why"><strong>Why:</strong> ${part('explanation', entry.explanation)}</p>` : '',
      guide.length ? `<div class="rubric"><p><strong>What to look for in the explanation:</strong></p><ul class="checklist">${guide.join('')}</ul></div>` : '',
      'sample' in entry ? `<blockquote class="sample"><strong>A strong answer could say:</strong> ${part('sample', entry.sample)}</blockquote>` : ''
    ];
    return `<div class="question wide answer-card tone-${TONES[section]}" data-answer="${id}">${parts.join('')}</div>`;
  };
  const worksheet = ['guided', 'independent', 'apply', 'extension'].flatMap((s) => (lesson.worksheet[s] ?? []).map((id, i) => [s, id, i + 1]));
  const head = `<header class="masthead guide-head">${themeBanner(lesson)}<div class="head-text"><p class="eyebrow">Parent guide · keep this separate from the student sheet</p><h1>${esc(lesson.title)}</h1><p>${gradeLabel(lesson.grade)} ${SUBJECT_NAMES[lesson.subject]} · Map ${lesson.map}, lesson ${lesson.position} · Florida ${esc(lesson.standard.replace(`${lesson.subject}/`, ''))} · version ${lesson.version}</p></div></header>`;
  const mission = missionNotes(notes);
  const body = [head, glance(lesson, notes), keyPicture(notes), teachNotes(notes), ...(mission ? [mission] : []), `<section class="section"><h2>Answer key</h2>${worksheet.map(answer).join('')}</section>`];
  return page(`${lesson.title} (parent guide and answer key, version ${lesson.version})`, body.join('\n'), 'guide');
}

/** The notes file: --notes, else parent-notes.json beside the version folder, else none. */
function notesFor(folder, notesFile) {
  const file = notesFile ?? path.join(path.dirname(folder), 'parent-notes.json');
  if (!existsSync(file)) return null;
  const notes = JSON.parse(readFileSync(file, 'utf8'));
  return notes.teachingWithoutGamesGuide ?? notes;
}

/** True when any text in the value has a run of 40 or more characters with no space in it. */
function hasLongWord(value) {
  if (typeof value === 'string') return /\S{40,}/.test(value);
  if (Array.isArray(value)) return value.some(hasLongWord);
  return value !== null && typeof value === 'object' && Object.values(value).some(hasLongWord);
}

export function writePrint(folder, notesFile) {
  const lesson = JSON.parse(readFileSync(path.join(folder, 'lesson.json'), 'utf8'));
  const key = JSON.parse(readFileSync(path.join(folder, 'key.json'), 'utf8'));
  const notes = notesFor(folder, notesFile);
  mkdirSync(path.join(folder, 'print'), { recursive: true });
  const student = studentPage(lesson);
  for (const rel of lesson.print.student) writeFileSync(path.join(folder, rel), student);
  writeFileSync(path.join(folder, lesson.print.guide), guidePage(lesson, key, notes));
  // A lesson with a mission gets the mission rules too; every other lesson's stylesheet is unchanged.
  const missionCss = notes?.mission ? readFileSync(path.join(HERE, 'lesson-mission.css'), 'utf8') : '';
  const longCss = lesson.questions.some(hasLongField) ? readFileSync(path.join(HERE, 'lesson-long-fields.css'), 'utf8') : '';
  // A teaching block with a base-ten picture prints whole, so the words and their picture stay on one page (C55-3).
  const blocksUsed = Object.values(lesson.teaching).flat();
  const baseTenCss = blocksUsed.some((b) => b.figure?.kind === 'base-ten') ? readFileSync(path.join(HERE, 'lesson-base-ten.css'), 'utf8') : '';
  const writingCss = lesson.questions.some((q) => q.type === 'written') ? readFileSync(path.join(HERE, 'lesson-writing.css'), 'utf8') : '';
  // A word too long for a phone's line, such as a web address, may break inside itself (PR2352-1). Only a
  // lesson that has such a word gets the rule; every other lesson's stylesheet is unchanged.
  const longWordCss = hasLongWord([lesson.title, lesson.teaching, lesson.questions, key.entries, notes]) ? readFileSync(path.join(HERE, 'lesson-long-words.css'), 'utf8') : '';
  writeFileSync(path.join(folder, 'print', 'sheet.css'), readFileSync(path.join(HERE, 'lesson-sheet.css'), 'utf8') + missionCss + longCss + baseTenCss + writingCss + longWordCss);
  return [...lesson.print.student, lesson.print.guide, 'print/sheet.css'];
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const folder = process.argv[2];
  if (!folder) {
    console.error('Usage: node content/worksheets/_tools/lesson-print.mjs <lesson-folder> [--notes <parent-notes.json>]');
    process.exit(2);
  }
  const i = process.argv.indexOf('--notes');
  const written = writePrint(path.resolve(folder), i > 0 ? path.resolve(process.argv[i + 1]) : null);
  console.log(`Wrote ${written.join(', ')} in ${folder}`);
}
