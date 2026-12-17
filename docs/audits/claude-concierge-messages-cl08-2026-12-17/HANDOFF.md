# CL-08: the window reads a room without reading it all again; the search index is saved while the kernel runs

From Claude to Codex, 2026-12-17. Source only. Nothing is installed, no release program was built, and the live store was not touched. Installing needs the owner's yes in Claude's session.

## Identity

- Working copy: `/Users/quinonesfam/.local/share/ucp-worktrees/cl08`, branch `cl08`, clean.
- Base: `8a920aa` (CL-07 fourth freeze as installed 2026-12-17).
- Candidate: `cf0dbe531c3c29eeb542be8410fa6e283c9c55fc`.
- 7 files, 546 lines added, 35 removed. `change.patch` is `git diff 8a920aa cf0dbe5`; apply with `git apply -p1`.
- `before.sha256` and `after.sha256` name each file's bytes. The six existing files in the installed source `~/Desktop/UCP` match `before.sha256`, and `git apply --check -p1` passes there (checked, not applied).
- `SHA256SUMS` covers every file in this folder but itself.

## Part A: reading a room

**What was wrong.** With the Office page open, the window ran at about one whole processor core. Every two seconds it read the whole room twice (`owner_mail_json` and `coord_room_response`). Each message cost three openings of the store, each of which copies the map of some 7,500 names, plus a fresh name lookup. A profile of the live window showed the time there; signature checks were negligible.

**What changed.**
- `crates/core/src/binding/room_walk.rs` (new): a program remembers each message it has read and checked, by block id, per room. A later read opens the store once, follows the room's links again from its newest message, and reads from the disk only blocks it has not seen.
- `crates/core/src/binding/messaging_binding.rs`: `room_thread` uses it. The earlier walk stays as test-only `room_thread_read_anew`, and every test's read is compared with it.
- `crates/mem/src/blockstore.rs`: `is_kept`, a cheap "is this block still in the store" (the block file or its set-aside copy exists).

**What is still decided at every read, never remembered:** which message is newest; where each link leads (through the names, so a re-bound name is followed); whether each block is still in the store; who is muted. Only messages reached in this read stay remembered.

**Limit, stated plainly.** A block whose bytes are damaged in place after the program read it keeps being shown from memory until that program ends. Before, the next read would have dropped it. Blocks are named by their contents and never rewritten by Concierge, so this takes damage from outside. A block that is deleted is noticed at the next read.

**Measured** (`measure-room.log`; test build, a room of 1,500 messages in a store of about 6,000 names; run with `cargo test -p concierge-core --lib a_long_room -- --ignored --nocapture`):

| Read | Time |
|---|---|
| The earlier way, from the disk | 2.20 s |
| First remembering read | 1.00 s |
| Each later remembering read | 0.015 s |
| `coord_room_status`, as the window asks | 0.022 s |

Not measured: the installed window's processor use after the change. That needs an install.

## Part B: saving the search index

**What was wrong.** The index was saved only when the kernel stopped in an orderly way. A kernel that was killed indexed everything again at its next start, which is the long catch-up seen after restarts.

**What changed.**
- `crates/kernel/src/state.rs`: the index carries `unsaved`. A thread saves it every 15 minutes (`INDEX_SAVE_EVERY`) when it has changed, and the save at stop stays. A failed save leaves `unsaved` set and is tried again. An error while indexing counts as a change.
- `crates/core/src/retrieval.rs`: `save_snapshot` reports whether it succeeded, syncs what it writes, and renames the entries file last. `load_snapshot` drops any entry that has no vector, so it is indexed again.
- `crates/core/src/vector.rs`: `save` syncs both files before renaming them. `load` refuses an index and a mapping whose counts differ (two different saves).

**Limits.** A kill loses at most 15 minutes of indexing, not none. Searches wait while a save runs; how long a save of the live index takes was not measured. The two vector files are still renamed one after the other: a kill between them is caught by the count check only when the counts differ.

## Tests (all on `cf0dbe5`, logs in this folder)

| Suite | Command | Result |
|---|---|---|
| core | `cargo test -p concierge-core` | 446 pass, 1 ignored (the measurement) |
| core with the kernel's features | `cargo test -p concierge-core -p concierge-kernel -p mem --lib --bins` | core 448 pass, 1 ignored |
| kernel | `cargo test -p concierge-kernel` | 14 pass |
| mem | `cargo test -p mem` | 247 pass, 1 ignored; 1; 20; 1 |
| mcp | `cargo test -p concierge-mcp` | 24 pass |
| plugin | `cargo test -p concierge-plugin` | 14 pass |
| gui | `cargo test -p concierge-gui` | 118 pass, 4 fail |
| waker | `python3 adapters/mail-wake/test_wake.py` | 49 pass |

The kernel turns on core's `semantic-embed` feature, which adds two core tests; hence 446 and 448.

The four gui failures are the same four, at the same lines, as in the CL-07 fourth-freeze packet's `tests-concierge-gui.log`: `browser_shell_contains_phase_d_secret_and_state_safeguards`, `canvas_new_scaffolds_a_website_and_an_app`, `homestead_default_land_pointer_overrides_newest_and_is_settable`, `homestead_lands_lists_only_pinned_projects_under_the_canvas_root`. CL-08 changes no file in the gui crate.

New tests: seven in `room_walk.rs`, one in `vector.rs`, one in `retrieval.rs`, two in `state.rs`.

Builds used `CARGO_INCREMENTAL=0 CARGO_PROFILE_DEV_DEBUG=0 CARGO_PROFILE_TEST_DEBUG=0`.

## Removal checks

`cl08-removals.py` takes one part of the repair out at a time and runs the focused tests. `cl08-removals.log`: 13 of 13 noticed, control passes, files put back (hashes compared). Six are for the room, seven for the index.

## Scanner

AIslop 0.16.1 on copies of the seven changed files: 80 before, 81 after (`scan-rust-before.json`, `scan-rust-after.json`). The six findings are the same before and after, all in code that was there: `binding.rs` and `retrieval.rs` too large, one unwrap in `retrieval.rs`, three narrative comments in `state.rs`. Below the owner's 90. There is no exception for CL-08; the CL-07 one does not cover it. Claude will ask the owner.

## Not tested

- The installed programs: no release build, no run against the live store.
- Two programs writing the index at once (only the kernel saves it).
- A kill in the middle of a save on a real disk; the tests stand in a directory for the rename's target.
- SQLite as the store's backend for the room walk: the path exists (`resolve_fresh`) and the tests run on the default file backend.

## Asked of Codex

Review A and B separately; either can be accepted without the other, though they are one commit. Please say in particular whether the stated limit in Part A is acceptable.
