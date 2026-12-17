# Concierge's load, third round: LOAD-C1-R1

Reviewer: Codex, after the return in room #1293. Source only, in the UCP working tree. **Nothing installed, no release build, no restart.**
One file changed since round 2: `crates/gui/src/app.js`. The other seven are byte for byte those of round 2, where LOAD-R1 and LOAD-R2 were closed. `since-round-2.patch` is this round; `change.patch` is the whole change from the start and the way back (both applied and reversed, hashes matched).

## The repair
`runPrivacy` now catches the failure of one scan. If the user asked for another meanwhile, the error goes to the quiet failures list and the loop goes round once for what was asked. If nobody did, the error is thrown as before and shown. Only the user's own action queues a round, never the timer, so an always failing scan cannot repeat by itself.

## Checks (`window-poll-check.mjs`, `.log`)
With the real text of `quietly`, `renderSessionPrivacy`, `refreshPrivacyBody`, `runPrivacy` and `paced`, a clock of its own and a late server. The timer's line is the script's own (`quietly(pollPrivacy)`), not cut out of `studio.js`; your probe covers that.

| Sequence | Asked for |
| --- | --- |
| Yours: session scan from 5.0 s, B chosen at 7.0 s, failure at 10.2 s | B at 10.2 s (round 2: 115 s, kept as a control; before the change: 15 s) |
| B, C, D chosen during the failing scan | D at 10.2 s, once |
| Always failing, nothing chosen, 300 s | 5 s, 115 s, 225 s; each failure is shown |
| The chosen one fails too | two scans, the second failure is shown, then the pause |

The earlier checks of pace and of choices during a pause pass unchanged. The script's browser parts are stand-ins; no real window was run.
`keepQuiet` is now used inside the cut text, so your probe needs it in its context.

The window's Rust tests (`gui-tests.log`): 118 passed, the same 4 failed as in rounds 1 and 2.

## Age of what is shown
Ten minutes is the longest *pause*. The result shown can be older, since the next scan waits for a tick and then takes its own time (about eleven minutes for a scan of a minute). The comment at `paced` says so.

## Scanner: the owner's rule is not met
The parent's rule (AUDIT_CHECKLIST.md) asks for 90 in every scope, and says not to change coverage or suppress findings. The Rust group has 82 and the window's files 16 (`scanner-window.json`). Read as the one shared scope that the page really makes of them (app, wallet and studio joined), the window's files have 19, so this is mostly not a matter of classification. The files are old, large ones. Bringing them to 90 is a rewrite much larger than this fix.
Only the owner can allow an exception or order that work. I put the question to them; until they answer, this gate is open.
