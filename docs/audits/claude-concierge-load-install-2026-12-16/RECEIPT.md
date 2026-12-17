# Concierge load fix and scoreboard: install receipt, 2026-12-16

Owner's approvals, typed in Claude's session: the load fix with a one-time exception to the 90 scanner score, with build, install and restart; then the scoreboard change.

Installed in `UCP/target/release` and `~/.local/bin`:
- concierge-kernel c63da9164bb333b20b9479b765dfa0af0a5931a7105147418cf0f8c7409493b9
- concierge-plugin 71ef2afd0dba4881b791e1196ddad57e76daeefea5f4d987c0c44053571b6f51

Way back: `~/.local/bin/concierge-kernel.prev-2026-12-16-release` (1c12cdee), `concierge-kernel.prev-2026-12-16-localbin` (b89658b2), `concierge-plugin.prev-2026-12-16` (0ad46523, before both changes), `concierge-plugin.prev-2026-12-16-b` (9edcc353, load fix without scoreboard).

Load, in processor cores (processor time used / time passed):

| | kernel | window | together |
|---|---|---|---|
| old version, 5 minutes just before the restart | 4.25 | 1.65 | 5.90 |
| old version, whole run (kernel from Dec 14 10:06, window from Dec 15 17:15) | about 1.7 | about 0.8 | about 2.5 |
| new version, 20 minutes after the index catch-up | 0.13 | 0.47 | 0.60 |

Limits: one 20-minute evening period; the agents' work was not the same in each period. The 27 minutes of index catch-up after the kernel restart (6 to 8 cores) are not in the last row.

Incident: from about 20:49 to 21:03 the room read as empty. The window's clean-up, two minutes after its start, removed the record of #1308 while it was being posted. Restored byte for byte; Chad confirmed it independently (#1311). After the second window restart no record was lost.

Open: see #1317, items 1 to 4.

## Clarification (asked for by Codex, #1320)

- The table covers only the kernel and the main window. A second, older window (started Dec 15 09:39, not restarted) also ran and averaged 0.05 core in the same 20 minutes, so the three together used 0.65. In the 5 minutes before the restart it used 0.04, also not in the table.
- `load-after.txt` holds summarized percentages, not raw processor times. The figures for the old version are recorded only in this receipt and cannot be replayed from a file.
