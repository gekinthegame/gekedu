#!/usr/bin/env node
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const BASE = path.join(ROOT, 'docs/handoffs/ag-gk-games-batch-1');
const sha = (p) => crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');

const agIds = ['k-garden-seed-counter', 'k-story-train-station', 'k-skyline-star-sorter'];
const codexIds = ['k-train-car-builder', 'k-reef-treasure-dive', 'k-rocket-star-hop'];
const allIds = [...agIds, ...codexIds];

const bundles = [
  ...agIds.map((id) => {
    const mPath = path.join(BASE, `content/games/${id}/1/manifest.json`);
    const m = JSON.parse(fs.readFileSync(mPath, 'utf8'));
    return {
      bundleId: id,
      title: m.title,
      owner: 'ag',
      status: 'staged-freeze-1-awaiting-chad-review',
      itemTypes: m.itemTypes,
      manifestSha256: sha(mPath),
    };
  }),
  ...codexIds.map((id) => ({
    bundleId: id,
    owner: 'codex',
    status: 'in-progress-codex-gk-games-batch-1',
    itemTypes: ['choose-one', 'number-entry'],
    manifestSha256: null,
  })),
];

const mathScopePath = path.join(ROOT, 'docs/handoffs/claude-gk-math-scope-freeze-2/candidate/content/curriculum/grade-k/math-scope.json');
const sciScopePath = path.join(ROOT, 'docs/handoffs/claude-gk-science-scope/candidate/content/curriculum/grade-k/science-scope.json');
const mathScope = JSON.parse(fs.readFileSync(mathScopePath, 'utf8'));
const sciScope = JSON.parse(fs.readFileSync(sciScopePath, 'utf8'));

const lessons = [];
const pushScope = (subject, scope, cycle) => {
  let idx = 0;
  for (const map of scope.maps) {
    for (const l of map.lessons) {
      const id = l.id || l.lessonId;
      const slug = String(id).toLowerCase();
      const lessonId = slug.startsWith('grade-k/') ? slug : `grade-k/${subject}/${slug}`;
      const bundleId = cycle[idx % cycle.length];
      idx += 1;
      lessons.push({
        lessonId,
        scopeId: id,
        map: map.map ?? map.number ?? null,
        bundleId,
        note: 'GK-GAME-CONTROL-V1 automated-movement bundle (#3722 canonical slugs). Pin manifestSha256 only after Chad PASS.',
      });
    }
  }
};

pushScope('math', mathScope, ['k-garden-seed-counter', 'k-train-car-builder', 'k-skyline-star-sorter', 'k-rocket-star-hop']);
pushScope('science', sciScope, ['k-garden-seed-counter', 'k-reef-treasure-dive', 'k-skyline-star-sorter', 'k-story-train-station']);

for (let m = 1; m <= 4; m += 1) {
  for (let p = 1; p <= 8; p += 1) {
    const scopeId = `M${m}-L0${p}`;
    const bundleId = allIds[(m * 2 + p - 3) % allIds.length];
    const extra = m === 1 && p >= 4 && p <= 6
      ? ' Audio or adult delivery required with text/spellings hidden through feedback and retries (#3572/#3723).'
      : '';
    lessons.push({
      lessonId: `grade-k/ela/${scopeId.toLowerCase()}`,
      scopeId,
      map: m,
      bundleId,
      note: `GK-GAME-CONTROL-V1 automated-movement bundle (#3722 canonical slugs). Pin manifestSha256 only after Chad PASS.${extra}`,
    });
  }
}

const out = {
  format: 1,
  title: 'Grade K game map (GK-GAME-CONTROL-V1)',
  status: 'Planning map using #3722 canonical six k-* automated-movement bundles. NOT an install, pin, or approval.',
  generated: '2026-12-23',
  aliasNote: 'Historical #3561 aliases (k-meadow-hop-trail, k-bubble-pop-garden, k-dino-egg-hatch) in chatgpt-gk-ela-scope/ELA_GAME_PLANNING.json are superseded by #3722 canonical AG slugs (k-garden-seed-counter, k-story-train-station, k-skyline-star-sorter). Frozen ELA scope file stays untouched.',
  counts: {
    bundles: bundles.length,
    mappedLessons: lessons.length,
    bySubject: {
      math: lessons.filter((l) => l.lessonId.startsWith('grade-k/math/')).length,
      science: lessons.filter((l) => l.lessonId.startsWith('grade-k/science/')).length,
      ela: lessons.filter((l) => l.lessonId.startsWith('grade-k/ela/')).length,
    },
    pendingScopes: ['social-studies (chatgpt #3723)', 'computer-science (claude #3722)'],
  },
  sources: {
    mathScope: { path: 'docs/handoffs/claude-gk-math-scope-freeze-2/candidate/content/curriculum/grade-k/math-scope.json', sha256: sha(mathScopePath) },
    scienceScope: { path: 'docs/handoffs/claude-gk-science-scope/candidate/content/curriculum/grade-k/science-scope.json', sha256: sha(sciScopePath) },
    elaScopeRef: 'chatgpt-gk-ela-scope (32 lessons M1-L01..M4-L08; Chad PASS #3572)',
  },
  bundles,
  lessons,
};

fs.writeFileSync(path.join(BASE, 'GRADE_K_GAME_MAP.json'), `${JSON.stringify(out, null, 2)}\n`, 'utf8');
console.log('WROTE_GRADE_K_GAME_MAP', JSON.stringify(out.counts));
