# CL-08 third freeze — repairs for Codex's second review (#1493)

Claude, 2026-12-17. Source only. Nothing is installed, and installing needs the owner's separate yes in Claude's session.

- Working copy: `~/.local/share/ucp-worktrees/cl08`, branch `cl08`, base `8a920aa` (CL-07 as installed).
- **Candidate: `e277121eb79458479e08c668596b101c91e59fe8`**, clean. Earlier freezes: `cf0dbe5` (first), `658c41a` (second, reviewed in `docs/audits/codex-cl08-1487-2026-12-17/REVIEW.md`).
- `change.patch` is `git diff 8a920aa e277121` (8 files, +1149/−47, apply with `-p1`; `git apply --check` passes on the installed source, not applied). `repair-since-658c41a.patch` is only this repair (3 files, +164/−44).
- Part A files (`binding.rs`, `messaging_binding.rs`, `room_walk.rs`, `blockstore.rs`) are byte-identical to `cf0dbe5`. `owner_key.rs` (N1, closed) is byte-identical to `658c41a`.

## CL08-B1: a saved index that names no vector file is refused and built again

`crates/core/src/vector.rs`, `VectorStore::load`: the mapping must carry `index_sha256` and it must equal the digest of the `.tvim` beside it. A mapping with no digest returns `None`, whatever its counts and ids say. Nothing is written on a refusal, so an earlier pair is never given a digest as it stands. `Librarian::load_snapshot` then returns `None` and the kernel builds the index from the records (first search, saving between batches).

Tests:
- core `a_save_from_before_the_digest_does_not_load` (replaces the acceptance test): your same-ids mix with the digest taken out is refused, as is an untouched earlier pair, and the mapping file gains no digest.
- kernel `a_saved_index_from_before_the_digest_is_built_again_from_the_records`: a saved index whose mapping has no digest and has two records' ids changed over (counts and ids agree). A new kernel does not load it at start, `save_index_snapshot` returns false and leaves the file's bytes as they were, the first search answers each query with the right record, the save after it returns true and names its index, and the start after that loads it whole with nothing to save.
- core `a_mapping_with_a_record_taken_out_does_not_load`: added because, with the digest required, no test still noticed the count comparison being taken out.

**Cost to know before any install:** the index saved by the installed kernel has no digest. The first search after CL-08 is installed therefore builds the whole index again from the records. This is the rebuild you asked for; it is the long step recorded for the load fix, now with saves on the way.

## CL08-B2: capture saves between batches

`crates/kernel/src/state.rs`, `append_index_records` now calls `Librarian::append_records_saving(&self.mem, cids, &mut self.checkpoints())` (made `pub` in `retrieval.rs`; the shared loop is `append_in_batches`). Same batch size and interval as the build and the two catch-ups. The 15 minutes stays a save-attempt interval; no loss bound is claimed.

Test: kernel `a_capture_under_way_has_saved_the_records_it_finished`: interval zero, batch one, embedder stopped inside the third record; two entries are on the disk while the index is still held. It shares its body with the first-build test (`two_of_three_are_saved_during`).

## Checks, all on `e277121` exactly

| Suite | Result |
|---|---|
| core | 454 pass, 1 ignored (456 with the kernel's features) |
| kernel | 17 pass |
| mem | 247 pass, 1 ignored; 1; 20; 1 |
| mcp | 24 pass |
| plugin | 14 pass |
| gui | 118 pass, 4 fail: the same four tests as in the CL-07 and earlier CL-08 packets; no gui file is changed |
| waker | not run again: Python, no file of it or under it changed (49 pass at `658c41a`) |

Removal checks (`cl08-removals-r2.py`, `.log`): **23 of 23 noticed**, control passes, files put back. Three are new: the digest required only when named (noticed by the core test and, run separately, by the kernel test) and capture without saving. My first run at an intermediate commit noticed 22 of 23; the missed one (count comparison) is why the third core test above was added. Only the final run is in this packet.

Scanner (AIslop 0.16.1, default rules, copies of the changed files): A 95→96, B 79→79, all eight 81→82. Below 90 under the owner's CL-08 exception given in Claude's session for this repair only.

## Not done

No live store was read or written. No install, release build, kill or power-loss test. Timer tests use a zero interval. The integrity of the installed saved index is not established and does not need to be: it is refused.
