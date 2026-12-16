# Parent idle sign-out: what was run

Candidate: branch `parent-idle-signout`, commit 14972d329f292c885511d927d84c54e3f56daf66, from main 551bbda. Design: docs/PARENT_IDLE_SIGN_OUT.md.
The ordinary sign-out repair is its own commit, a4ea6d6.

| Run | On | Result |
|---|---|---|
| npm test | the candidate | npm-test.log: 653 pass, 0 fail |
| removals attempt 1 | before a54a7c4 | stopped by me after two controls, to give Chrome to another |
| removals attempt 2 | a54a7c4 | 36 of 48 noticed; 10 runs stopped by a refused passkey, 1 removal's text was out of date, 1 not noticed (the child's page): tests repaired |
| removals attempt 3 | 35f7e54 | 47 of 48 noticed, no refusal; "the first press after the limit is let through" not noticed |
| removals attempt 4 | 3872028 | that one again, with a click alone on a form's button: still not noticed |
| removals attempt 5 | the candidate's files | that one, with an ordinary button: noticed |
| browser suite | 35f7e54 | browser-suite.txt: auth and lesson failed because they list all a browser keeps and there is one thing more; families failed on an answer not yet stored (the test looked too early); lesson-reading was refused its passkey 4 times; lessons once; all others passed |
| those again | 3872028 | browser-suite-second.txt: all pass at the first attempt. lesson-reading on 551bbda, for comparison: 3 of 3 pass |

Between a54a7c4 and the candidate only tests and the removals tool changed, no product file.
The parent-idle browser test changed after its last suite run; it ran again, and passed, as the control of attempt 5.

## Accepted assertions that changed
- tests/api/auth.test.mjs: after sign-out the cookie is no longer gone; it is still there and opens nothing (401).
- tests/browser/auth.e2e.mjs: the same; and `gek_parent_until_v1` is in the list of what a browser keeps, with its two fields.
- tests/browser/lesson.e2e.mjs: that list.
- tests/browser/families.e2e.mjs: waits for the second answer before counting.

## Open with the parent
15 minutes and the warning in the last minute; whether the operator gets the same rule.
