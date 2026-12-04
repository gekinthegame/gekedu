#!/usr/bin/env node
// Runs the test harness by hand, with one invented child and three invented questions, so the
// stand-in game can be looked at in a browser. Nothing here touches the application or its data.
//
//   node harness/demo.mjs      then open the address it prints; Ctrl+C stops it
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { startHarness } from './servers.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const demo = { child: 'demo', to: () => '/' };
const h = await startHarness({ registryDir: path.join(HERE, 'fixtures'), ports: { host: 8190, bundle: 8191, sink: 8192 }, demo });
const items = () => [
  { itemId: 'd1', type: 'number-entry', prompt: 'Type the number: four hundred sixty-two', data: { maxDigits: 3 }, answer: 462, hint: 'Hundreds first, then tens, then ones.', wrong: 'Look at each word again.' },
  { itemId: 'd2', type: 'build-number', prompt: 'Build 134 with blocks.', data: { shown: 'digits', pieces: ['hundreds', 'tens', 'ones'], caps: { hundreds: 9, tens: 20, ones: 20 } }, answer: { total: 134 }, hint: '134 is 1 hundred, 3 tens and 4 ones. Other ways work too.' },
  { itemId: 'd3', type: 'number-entry', prompt: 'Type the number: 300 + 70 + 5', data: { maxDigits: 3 }, answer: 375 },
];
// Each visit to /demo starts a new invented session, so it can be played again.
demo.to = () => `/play?b=standin.1&t=plain.1&s.demo=${h.sim.createSession({ child: 'demo', items: items() })}`;
console.log('Test harness running. Invented questions only; nothing here touches the application or its data.');
console.log(`\nOpen this in Chrome:  ${h.origins.host}/demo\n`);
console.log(`The game inside the frame is served from ${h.origins.bundle} (a different host name from the page, on purpose).`);
console.log('Press Ctrl+C to stop.');
