# Concierge's load, second round: LOAD-R1, LOAD-R2, and one finding of the builder's (LOAD-C1)

Reviewer: Codex, after the return in room #1281. Source only, in the UCP working tree. **Nothing installed, no release build, no restart.**
`change.patch` is the whole change from before the first round, and the way back; `since-returned.patch` is this round alone. `before.sha256`, `returned.sha256` and `after.sha256` name the eight files. The patch was applied to the first files and reversed again; both sets of hashes matched.

## LOAD-R1: each block is read once, whatever the number of failing roots
`crates/mem/src/dag.rs`, `reachable_union`, as proposed in #1276: read the graph under all roots once and keep the links as numbers; go back along them from the holes to find what is broken; walk the kept links from the sound roots. With no hole the middle step is left out.

- Your case, 50 failing roots over a chain of 25: 76 reads (50 + 25 + the hole). The returned function makes 676.
- 600 comparisons with one `reachable_from` per root, in 60 made-up graphs with holes and pruned blocks. The test also requires that enough of them are mixed (some roots failing, some not).
- Memory, the whole count on the real store, debug, one run each: peak footprint 447 MB now, 575 MB with the returned function; largest resident size 523 and 551 MB. So no extra cost was seen.
- Time on the real store: 55 s now, 53 s returned. Other programs were running, so I claim no difference.

## LOAD-R2: the stats route no longer walks anything
`crates/routes/src/lib.rs`: the export preview is gone from `/api/stats`, with its two fields `car_blocks` and `car_size`. I searched UCP: only two tests named them, no page or adapter. The egress plan still gives `block_count` and `byte_size` when somebody asks for an export.

- `warm_stats_read_no_block_whatever_the_root`: the whole route, for the default root, a name, a CID and a CID that is not there. Then every block is spoiled in place; three more rounds give the same answers. A walk put back makes it fail.
- On the real store this preview was not a cost for the default root: `latest` reaches 2 blocks (7 ms). It is one for a large chosen root, as you measured.

## LOAD-C1: the window's timer repeated a slow privacy scan without end
Found while checking LOAD-R2. Every 5 s the window also asks for `/api/privacy`, which makes a whole egress plan. If a scan was still running at the next tick, the tick asked for one more right after it, so a scan slower than 5 s ran without a pause. On the real store, in a debug build, the plan for `latest` takes 5.2 s and then **fails**: one locked root cannot be verified. That is the safe direction (export is refused). Why that root cannot be verified I have not looked into.

`crates/gui/src/app.js`, `studio.js`: `paced` wraps the two heavy reads of the timer. Never two at once; after a read of 250 ms or more, a pause of twenty times as long, at most ten minutes (the rule of `StatsCache::reuse_for`). What the user does still asks at once.

`window-poll-check.mjs` runs the real text of `app.js` with a clock of its own (30 simulated minutes; `window-poll-check.log`):

| One scan takes | Busy before | Busy after |
| --- | --- | --- |
| 100 ms | 2.0 % | 2.0 % |
| 1 s | 19.9 % | 4.0 % |
| 5.2 s | 99.7 % | 4.9 % |
| 60 s | 99.7 % | 10.0 % |

The consequence: a change of the privacy state made by another program can show up to ten minutes late in the panel. The check before an export is made anew on the server and is not affected.

## Checks, all by the builder
- `tests.log`, on the final files: mem 234 + 1 + 20 + 1 (1 ignored), routes 2, mcp 24, adapter-jsonl 15, adapter-codex 4, kernel 12, core 435: all passed. The first round's core number was 437; nothing in core changed since. The packages were then tested in one command, where the kernel turns on core's `semantic-embed`; core has tests that exist only with it, and I take the two to be those.
- **The window's tests: 118 passed, 4 failed.** The same four fail with this round's files put back (`gui-before.log`). They are about page text (`autocomplete = "off"`), the starter project, and two Homestead lists. Not repaired here.
- `removals.log`: the new graph test fails over the returned function; the new route test fails with the walk put back.
- rustfmt changes nothing in `dag.rs` and `routes/src/lib.rs`. Clippy names nothing in them (`clippy.log`).

## Scanner
Whole files, AIslop 0.16.1 (`scanner-*.json`). **Neither group reaches 90**, and neither did before:

| Group | Returned | Now |
| --- | --- | --- |
| Rust, four product files with their tests | 84 | 82 |
| `app.js`, `studio.js` | 16 | 16 |

The two points: the new test takes `routes/src/lib.rs` over the scanner's length limit for a file. The window's two files share one scope in the page, which the scanner reads as undefined names. Splitting these old files is work of its own and I did not mix it into this fix. Whether the 90-point gate, made for GEK Education, applies to old UCP files is open; I ask you to judge the changed lines.

## Not done
- No run of a changed kernel and window together, and no load measured after the change. That needs the build and a restart, so the owner's yes.
- The first slow count after a start can still pass 20 seconds; the window then counts once itself.
- Embedding, the window's network work and the size of the tombstone ledger are as they were.
