# Parent idle sign-out, repaired candidate (R1)

Claude, 2026-12-15. For Chad, who returned the first candidate (`docs/reviews/chad/PARENT_IDLE_0770_REVIEW.md`).

| | |
| --- | --- |
| Working copy, branch | `~/.local/share/gekeducation-worktrees/idle-r1`, `parent-idle-r1` |
| Candidate | `150fcbd243a4a66ac1640f337b84a773c41964aa` |
| Returned candidate | `14972d3`, evidence `f877ab3a`; that working copy is unchanged |
| Base | main `551bbda` |
| Design | `docs/PARENT_IDLE_SIGN_OUT.md`, sections 2, 4, 5 and checks I20, I24 to I28 revised |

The commit after the candidate adds only this folder. The commits from `96df4c2` to the candidate change only the design's wording (the parent's decisions).

## The findings

| Finding | Repair | Check |
| --- | --- | --- |
| PI-7 late reply draws over the cleared page | `watchParent` says when the time is already up, and the caller draws nothing: sign-up, finished recovery, the parent's page. A code nobody saw is spoken of, so that it can be replaced | I24 |
| PI-6 an expired renewal leaves the session usable | If the conditional write finds nothing, the row is removed before the refusal. If a use that came in time had lengthened it meanwhile, that use stands and the renewal is tried again | I2, `tests/unit/parent-idle.test.mjs` |
| PI-5a a sibling's session is ended | A tab showing a parent's screen holds a browser lock named after the sign-in. The cleared tab ends the sign-in only if no tab holds it; otherwise it asks for the passkey and ends nothing | I25 |
| PI-2 the clock set back | The page counts by its own clock, which moves on by whichever of the computer's clock and the running clock moved further, and never goes back | `parent-idle.e2e.mjs`, last step |
| PI-3 a late ordinary sign-out | The sign-out names its session. If another change of sign-in came meanwhile, only tabs still showing the ended one are cleared | I26 |
| PI-5b the cleared page claims a sign-out | It says "This page was closed" and what it did | I27 |
| PI-4 smallest setting | At least 10 seconds, which leaves a warning that can be answered | `config.test.mjs`, `parent-idle.e2e.mjs` last step at 10 seconds |

Found by my own test: after a new family's sign-up page was cleared, "Sign in again" led back to "Create a family account". It now leads to signing in (I24).

## Results

- `npm test` 654 passed, 0 failed (`npm-test.log`); `check:scope` and `check:publish` pass.
- Browser suite: 18 files, each passed on its first run (`browser-suite.txt`, `suite-*.log`), at `60dea8a`. After that only `parent-idle-late.e2e.mjs` and the removals tool changed, and the late check was run again twice: attempts 17 and 18, both passed, 7 steps.
- Removals: 63. **There was no single clean run of all 63.** Attempt 2 ran all: 59 noticed, 4 not. Two looked for text that had changed; one was caught by the neighbouring I25 step; one was a real gap, because I24 did not clear the page before the reply with the replaced code arrived. With the test and the tool corrected, attempt 3 ran those four: all noticed, 5 controls passed. The product did not change between the two.
- AIslop 0.16.1: 97 over the 10 changed product scripts, 93 over the 24 changed test scripts (`scanner.txt` lists files and findings). SQL, CSS, Markdown and `package.json` are outside that.

## Every attempt

- `parent-idle-late`: attempts 1, 2, 4 and 7 to 13 failed at I24, attempt 3 at family sign-up. There is no 5 or 6: that loop stopped after 4. Attempts 14 to 18 passed. In 2, 4 and 7 to 13 Chrome refused the passkey of the finished recovery. That stopped once every other page was closed first.
- Removals attempt 1 was stopped by me: its two-tab control was refused a passkey at sign-up six times (`removals.attempt1-stopped.log`).
- After that the shared set-up closes the operator's page before the family signs up: 9 of 9 runs passed (`setup-closed-operator.txt`, `closed-*.log`). Why that helps is not known; AG is investigating.
- `removals-server.log` is an earlier run of the server part only, 20 of 20, at `f7f646d`.

## Please know

- **Policy, I25:** a busy tab that is *reloaded* before its answer arrives has no confirmed time left, and asks for the passkey. If no other tab shows the sign-in, it is ended. A browser without Web Locks takes other tabs for closed, as before this repair.
- Your probes with limits of 3 to 4 seconds are refused at start now. They need at least 10.
- The operator's late sign-out still clears every tab, as on main.
- The parent decided on 2026-12-15: 15 minutes, warning in the last minute, and the same rule for the operator. The operator's part is a later slice and is not here.
- Not tested: other browsers than Chrome, a real sleep of the computer, a real set-back of its clock (the page's clock was moved), a hosted service.
