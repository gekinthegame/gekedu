// What the browser check of the story sheets (tests/browser/story-sheets.e2e.mjs) stands on: an
// invented TEST lesson with sheets, a small server that gives the page the site's own files, and
// live replies from the real story routes, run in this process.
//
// The pictures are the reviewed pack's own public files, site/scene-pictures/2-ela-fern-bend-guide/v1/
// (on dev since 686aa5a8), each checked here against the hash in the pack's manifest before it is
// used. Their sizes, anchor points and evidence rectangles are read from that manifest, so a marker
// is measured against the numbers the pack was passed with. Every word is invented and labelled
// TEST: the pack's approved descriptions and the lesson's own wording are not used here.
import http from 'node:http';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { readFileSync, existsSync, statSync } from 'node:fs';
import { ROOT } from './server.mjs';
import { L, STORIES, storyWorld } from '../api/format2-world.mjs';

export const PACK = { packId: '2-ela-fern-bend-guide', version: 1 };
const PACK_PATH = `scene-pictures/${PACK.packId}/v${PACK.version}`;
const MANIFEST_FILE = path.join(ROOT, 'assets', PACK_PATH, 'manifest.json');
const MANIFEST_BYTES = readFileSync(MANIFEST_FILE);
const MANIFEST = JSON.parse(MANIFEST_BYTES);
export const MANIFEST_SHA256 = createHash('sha256').update(MANIFEST_BYTES).digest('hex');
const USED = ['paths', 'trips', 'bird-perch', 'icon-map', 'icon-glossary', 'icon-graph'];
/** Each picture used: its size, anchors and evidence rectangles [x, y, w, h] (fractions of the picture), and its hash. */
export const REAL = Object.fromEntries(USED.map((key) => {
  const { type, width, height, sha256, anchors = null, evidence = [] } = MANIFEST.pictures[key];
  const file = path.join(ROOT, 'site', PACK_PATH, `${key}.${type}`);
  const found = createHash('sha256').update(readFileSync(file)).digest('hex');
  if (found !== sha256) throw new Error(`site copy of ${key}.${type} is not the pack's file: ${found}`);
  return [key, { key, type, width, height, sha256, anchors, evidence }];
}));

const picture = (key) => ({ key, type: REAL[key].type, width: REAL[key].width, height: REAL[key].height });
export const CAPTION = 'TEST CAPTION: the reveal sentence zebra.';
export const WORDS = {
  map: 'TEST WORDS FOR THE MAP PICTURE: boxes in a row.',
  graph: 'TEST WORDS FOR THE GRAPH PICTURE: three rows of boxes.',
  bird: 'TEST WORDS FOR THE COVERED PICTURE: shapes on a flat field.',
};
export const SHEETS_2 = [
  { id: 'map', heading: 'TEST Map', picture: picture('paths'), equivalent: WORDS.map, caption: 'TEST CAPTION under the map.' },
  { id: 'glossary', heading: 'TEST Glossary', lines: ['TEST LINE one.', 'TEST LINE two is a longer line that wraps on a narrow card.', 'TEST LINE three.'] },
  { id: 'graph', heading: 'TEST Graph', picture: picture('trips'), equivalent: WORDS.graph },
];
export const ICONS_2 = [
  { sheet: 'map', picture: picture('icon-map'), equivalent: 'TEST WORDS FOR THE MAP ICON.' },
  { sheet: 'glossary', picture: picture('icon-glossary'), equivalent: 'TEST WORDS FOR THE GLOSSARY ICON.' },
  { sheet: 'graph', picture: picture('icon-graph'), equivalent: 'TEST WORDS FOR THE GRAPH ICON.' },
];
/** Scene 2's spots, each with its mark: one of every kind of place, and the pack's own row of four. */
export const SPOTS_2 = [
  { id: 'map-head', label: 'TEST Map heading', capacity: 1, mark: { sheet: 'map', target: { on: 'heading' } } },
  { id: 'gloss-line', label: 'TEST Glossary line', capacity: 1, mark: { sheet: 'glossary', target: { on: 'line', index: 1 } } },
  { id: 'map-whole', label: 'TEST Map picture', capacity: 1, mark: { sheet: 'map', target: { on: 'picture' } } },
  { id: 'map-caption', label: 'TEST Map caption', capacity: 1, mark: { sheet: 'map', target: { on: 'caption' } } },
  { id: 'moss-row', label: 'TEST Moss row', capacity: 4, mark: { sheet: 'graph', target: { on: 'anchor', name: 'moss-row', ...REAL.trips.anchors['moss-row'] } } },
  { id: 'scale', label: 'TEST Scale', capacity: 1, mark: { sheet: 'graph', target: { on: 'anchor', name: 'scale', ...REAL.trips.anchors.scale } } },
];
export const PIECES_2 = [
  { id: 'note-a', label: 'TEST Note A', kind: 'note' }, { id: 'note-b', label: 'TEST Note B', kind: 'note' },
  ...[1, 2, 3, 4, 5].map((n) => ({ id: `counter-${n}`, label: `TEST Counter ${n}`, kind: 'piece' })),
];
export const SPOTS_3 = ['tail', 'head', 'arch'].map((name) => ({ id: name, label: `TEST ${name} spot`, capacity: 1, mark: { sheet: 'bird', target: { on: 'anchor', name, ...REAL['bird-perch'].anchors[name] } } }));
/** The crate scene's help: one lone note, with a place on the help card's heading and on each of its lines. */
export const NOTE_1 = [{ id: 'question', label: 'TEST Question', kind: 'note' }];
export const SPOTS_CARD = [
  { id: 'card-head', label: 'TEST Card heading', capacity: 1, mark: { sheet: 'card', target: { on: 'heading' } } },
  { id: 'card-one', label: 'TEST Card line one', capacity: 1, mark: { sheet: 'card', target: { on: 'line', index: 0 } } },
  { id: 'card-two', label: 'TEST Card line two', capacity: 1, mark: { sheet: 'card', target: { on: 'line', index: 1 } } },
];
const BIRD = { id: 'bird', picture: picture('bird-perch'), equivalent: WORDS.bird };
const props = (pieces, spots) => ({
  interactionMode: 'inventory-transfer', operations: ['move'], movableItems: structuredClone(pieces),
  spots: spots.map(({ mark, ...spot }) => spot), marks: spots.map((spot) => ({ spot: spot.id, ...structuredClone(spot.mark) })),
});

/** The TEST stories with sheets added: what each scene is for is in the browser check's header. */
function withSheets(stories) {
  const [gears, crate] = stories;
  const [, two, three, four] = gears.scenes;
  Object.assign(two.art, { stage: 'plain', sheets: structuredClone(SHEETS_2) });
  Object.assign(two.miss.art, { icons: structuredClone(ICONS_2) });
  Object.assign(two.miss, props(PIECES_2, SPOTS_2));
  Object.assign(three.art, { stage: 'plain', sheets: [{ ...structuredClone(BIRD), covered: true }] });
  Object.assign(three.miss, props([{ id: 'pointer', label: 'TEST Pointer', kind: 'piece' }], SPOTS_3));
  Object.assign(four.art, { stage: 'plain', sheets: [{ ...structuredClone(BIRD), caption: CAPTION }] });
  const one = crate.scenes[0];
  Object.assign(one.art, { sheets: [structuredClone(SHEETS_2[2])] });
  Object.assign(one.miss.art, { sheets: [{ id: 'card', heading: 'TEST Help card', lines: ['TEST HELP LINE one.', 'TEST HELP LINE two.'] }] });
  Object.assign(one.miss, props(NOTE_1, SPOTS_CARD));
  return stories;
}

const TYPES = { '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.png': 'image/png', '.woff2': 'font/woff2', '.json': 'application/json' };
const PAGE = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta http-equiv="Content-Security-Policy" content="default-src 'self'; connect-src 'self' https://api.gekedu.com http://localhost:*; media-src blob:; img-src 'self' data:; object-src 'none'; base-uri 'none'; form-action 'none'">
  <title>TEST story sheets</title>
  <link rel="stylesheet" href="style.css">
  <link rel="stylesheet" href="css/story-player.css">
</head>
<body>
  <main id="app"><p>Loading…</p></main>
  <script type="module" src="fixture.js"></script>
</body>
</html>
`;
// The page's own code: the site's player and parent preview, fed by the real routes through /bridge.
const FIXTURE = `import { createStoryPlayer } from './js/story-player.js';
import { buildParentStoriesCard } from './js/story-parent-preview.js';
window.calls = 0;
// How often the page itself asked for something to be scrolled into view.
window.broughtIntoView = 0;
const bring = Element.prototype.scrollIntoView;
Element.prototype.scrollIntoView = function (...args) { window.broughtIntoView += 1; return bring.apply(this, args); };
// And how often it moved the whole page itself (the check's own scrolling goes by checkScroll, which is not counted).
window.pageMoves = 0;
window.checkScroll = window.scrollBy.bind(window);
for (const name of ['scrollBy', 'scrollTo', 'scroll']) { const real = window[name].bind(window); window[name] = (...args) => { window.pageMoves += 1; return real(...args); }; }
// Every refusal by the page's Content-Security-Policy, with the file that caused it.
window.refused = [];
document.addEventListener('securitypolicyviolation', (e) => window.refused.push({ what: e.violatedDirective, file: new URL(e.sourceFile || location.href).pathname, line: e.lineNumber }));
const call = async (op, story, body) => {
  const res = await fetch('/bridge', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ op, story, body }) });
  const out = await res.json();
  window.calls += 1;
  if (out.status !== 200) throw new Error('bridge ' + op + ': ' + out.status + ' ' + JSON.stringify(out.json));
  return out.json;
};
const transport = {
  getScene: (lessonId, version, story) => call('scene', story),
  answer: (lessonId, version, story, body) => call('answer', story, body),
  next: (lessonId, version, story, body) => call('next', story, body),
  again: (lessonId, version, story, body) => call('again', story, body),
  resolveClip: () => null,
};
const app = document.getElementById('app');
window.openStory = async (story) => {
  window.player?.destroy();
  const first = await call('scene', story);
  window.player = createStoryPlayer(first, { transport, mount: (node) => app.replaceChildren(node), checkpoint: () => () => {}, getActor: () => 'test.child', requireChildTag: false });
  return true;
};
window.openPreview = async () => {
  window.player?.destroy();
  window.player = null;
  app.replaceChildren(buildParentStoriesCard(await call('parent'), { apiOrigin: location.origin }));
  return true;
};
window.fixtureReady = true;
`;

/**
 * The TEST lesson with its sheets, in a world of its own, and the real story routes as one child
 * and one parent reach them. Each route returns { status, json }. Call world.cleanup() when done.
 */
export async function sheetsWorld() {
  const world = await storyWorld({ changeStories: withSheets, changeLesson: (lesson) => ({ ...lesson, scenePictures: { ...PACK, manifestSha256: MANIFEST_SHA256 } }) });
  const routes = { scene: (story) => world.a.get(`${STORIES}/${story}/scene`), parent: () => world.parent.get(`/api/parent/lesson-library/${L}/1/stories`) };
  for (const op of ['answer', 'next', 'again']) routes[op] = (story, body) => world.a.post(`${STORIES}/${story}/${op}`, body);
  return { world, routes };
}

/**
 * Start the world and its server. Returns { origin, world, requests, blocked, close }.
 * `requests` lists every request the page made, in order; `blocked` holds picture file names to refuse.
 */
export async function startSheetsFixture() {
  const { world, routes } = await sheetsWorld();
  const requests = [];
  const blocked = new Set();
  const site = path.join(ROOT, 'site');
  const server = http.createServer(async (req, res) => {
    const send = (status, type, body) => { res.writeHead(status, { 'content-type': type, 'cache-control': 'no-store' }); res.end(body); };
    try {
      const pathname = decodeURIComponent(new URL(req.url, 'http://fixture').pathname);
      if (pathname === '/bridge' && req.method === 'POST') {
        let text = '';
        for await (const chunk of req) text += chunk;
        const { op, story, body } = JSON.parse(text);
        requests.push({ method: 'POST', path: `/bridge ${op}`, body: body ?? null });
        const out = await routes[op](story, body);
        return send(200, TYPES['.json'], JSON.stringify({ status: out.status, json: out.json }));
      }
      requests.push({ method: req.method, path: pathname });
      if (pathname === '/') return send(200, TYPES['.html'], PAGE);
      if (pathname === '/fixture.js') return send(200, TYPES['.js'], FIXTURE);
      if (pathname === '/config.js') return send(200, TYPES['.js'], "export const API_ORIGIN = location.origin;\nexport const GAME_ORIGIN = '';\n");
      // A picture the check has blocked is refused, as a file that failed to arrive would be.
      if (pathname.startsWith(`/${PACK_PATH}/`) && blocked.has(pathname.split('/').pop())) return send(404, 'text/plain', 'blocked by the check');
      const file = path.join(site, pathname);
      if (!file.startsWith(site + path.sep) || !existsSync(file) || !statSync(file).isFile()) return send(404, 'text/plain', 'not found');
      return send(200, TYPES[path.extname(file)] ?? 'application/octet-stream', readFileSync(file));
    } catch (err) {
      return send(500, 'text/plain', String(err?.stack ?? err));
    }
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const origin = `http://127.0.0.1:${server.address().port}`;
  const close = async () => { await new Promise((resolve) => server.close(resolve)); world.cleanup(); };
  return { origin, world, requests, blocked, close };
}
