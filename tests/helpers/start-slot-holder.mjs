// Test equipment for tests/unit/start-slots.test.mjs: a process of its own that takes a start slot,
// says so, keeps it for a while and frees it.
//   node start-slot-holder.mjs <first port> <slots> <milliseconds to keep it> [journal file]
// With a journal file it adds "+" when it has the slot and "-" just before it frees it, one per line.
import { appendFileSync } from 'node:fs';
import { takeStartSlot, sleep } from './server.mjs';

const [port, slots, keep] = process.argv.slice(2, 5).map(Number);
const journal = process.argv[5];
const free = await takeStartSlot({ port, slots, waitMs: 30000 });
if (journal) appendFileSync(journal, '+\n');
process.stdout.write('HELD\n');
await sleep(keep);
if (journal) appendFileSync(journal, '-\n');
await free();
