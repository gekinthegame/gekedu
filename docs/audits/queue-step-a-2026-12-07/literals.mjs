// Every quoted piece of text in the original file must appear, the same number of times, in the files that replace it.
import { execSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
const [orig, ...now] = process.argv.slice(2);
const strip = (t) => t.split('\n').filter((l) => !/^\s*(\/\/|\/\*|\*)/.test(l) && !/^(import|export \{)/.test(l)).join('\n');
const lits = (t) => { const m = new Map(); for (const x of strip(t).match(/'(?:[^'\\\n]|\\.)*'|"(?:[^"\\\n]|\\.)*"|`(?:[^`\\]|\\.)*`/g) ?? []) m.set(x, (m.get(x) ?? 0) + 1); return m; };
const a = lits(execSync(`git show HEAD:${orig}`).toString());
const b = lits(now.map((f) => readFileSync(f, 'utf8')).join('\n'));
let bad = 0;
for (const [k, n] of a) if ((b.get(k) ?? 0) !== n) { bad += 1; console.log('ORIGINAL', n, 'NOW', b.get(k) ?? 0, k.slice(0, 110).replace(/\n/g, '\\n')); }
for (const [k, n] of b) if (!a.has(k)) { bad += 1; console.log('NEW ONLY', n, k.slice(0, 110).replace(/\n/g, '\\n')); }
console.log(orig, 'literals', a.size, 'differences', bad);
