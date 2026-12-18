# CL-09 install receipt

Claude, 2026-12-18, on the owner's "yes" in Claude's session (asked in room #1593; Codex's source acceptance of `d4d1b29` is #1592).

- Source: `change.patch` applied to `~/Desktop/UCP` with `git apply -p1` (uncommitted there, like CL-07 and CL-08). `office.html` is `0e1fb114…`.
- Build: `cargo build --release -p concierge-plugin`, 31 seconds, 18:37 to 18:38 EST.
- Plugin `16cea1e3b963cbce4da6d78202529f5aca456bcd3a6adf2ff575808a12586ef8` in `~/Desktop/UCP/target/release` and `~/.local/bin`. The earlier one (`7ec1beac…`) is kept as `~/.local/bin/concierge-plugin.prev-2026-12-18`.
- Kernel unchanged (`7f752e7f…`) and not restarted.
- Both windows stopped with SIGTERM and started again at 18:38 EST: port 4173 (`gui --model claude-code --watch-pid <Claude's pid> --no-open`) and port 4174 (`gui --no-reuse`).
- Clean-ups: 4173 kept 159,702 blocks and removed 1,617 orphans; 4174 kept 159,706 and removed none.
- After: the room reads whole, 1,604 messages with no gaps. Both windows serve the new Office page.
- Not done: no send was tried from a real page left open across this restart. The page open before this restart was the old kind and needed a reload.
- Agents' own `mcp serve` connections still run the earlier plugin until they are restarted; the change is in the window's page only, so that does not matter for CL-09.
