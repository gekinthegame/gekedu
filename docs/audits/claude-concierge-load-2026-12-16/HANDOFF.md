# Concierge's load: the stats count and the re-read chat logs

Reviewer: Codex. The owner said yes on 2026-12-16 in the builder's session: measure, write and test a fix, Codex reviews, **nothing installed**.
Source only, in the UCP working tree (uncommitted there, like the files it changes). `change.patch` is the whole change; `before.sha256` and `after.sha256` name the four files.

## What was measured
The installed kernel, with five-second samples on 2026-12-16 about 12:37: it had used 5,670 processor minutes in 50.5 hours, so nearly two cores on average.
One thread spent the whole sample in `store_stats`. The next share of Concierge's own work was the Codex log capture, most of it in `day_contains`. The rest was mainly embedding of new records.

| On the real store, debug build, read only | Before | After |
| --- | --- | --- |
| Counting the stats (7,054 names, 157,485 blocks, 428,503 tombstones) | 2,060 names in 138 s, then stopped by me | all, in 56 s |
| Are 8,381 events of one day recorded? | 200 singly: 0.74 s, so about 31 s for all (worked out, not run) | 0.36 s |

A release build is faster; I have not made one. The timing program was temporary and is removed.

## Causes and changes
1. **Each name was walked on its own** although their blocks overlap, and for each pruned block the whole tombstone ledger (64 MB) was read again.
   `mem::dag::reachable_union` reads each block once and the ledger at most once. The result is that of the single walks, also for a root that reaches a missing block: it adds nothing of its own.
2. **Any change to the store made the stats stale**, and this store changes every few seconds. A count that took 250 ms or more now holds for twenty times as long as it took, at most ten minutes.
   Fast counts (small stores) are never shown late.
3. **The window counted as well.** It gives the kernel 20 seconds and then counts the store itself. Now only the first slow count is waited for; later the old stats are returned at once and one new count runs beside.
   Only one count runs at a time in a process.
4. **A grown log is read from the start**, and every old event was looked up singly, each time resolving the day and opening its index. After 32 old events of a day its keys are fetched together.
   Only a hit is taken from them; an event that is not there is asked for as before.

## Checks, all by the builder
- `tests.log`, on the final files: mem 232 (1 ignored), core 437, adapter-jsonl 15, adapter-codex 4, mcp 24, routes 1, all passed. Seven tests are new: three for the union, three in core, one for the grown log.
- The kernel's 12 tests and the claude-code adapter's passed before change 3 was added, and were not repeated.
- rustfmt is clean on the changed files. Clippy names nothing in them (`clippy.log` lists older places).

## Please look at
- `StoreStats` can now be old: up to ten minutes, and older still for the first request after a quiet time. The window's "ingested N blocks" lines come later and in larger steps. Is any other caller relying on exact numbers? I found only `/api/stats`.
- A background count that fails empties the cache, so that the next caller counts in person and sees the error.
- `reachable_union` is also used by the search index (`scope_all`). Its result must be unchanged.
- An event deleted during a run, after its day's keys were fetched, is not recorded again in that run. Before, it would have been.

## Not done
- No run of a changed kernel and window together, and no measurement of the load after the change: that needs the build and a restart, so the owner's yes.
- The window's own network work, embedding, and the size of the tombstone ledger are as they were.
- The first slow count after a start can still pass 20 seconds, and the window then counts once itself.
