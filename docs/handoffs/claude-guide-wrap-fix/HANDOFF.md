# TECH-GUIDE-320PX-WRAP: parent guides that scroll sideways on a narrow phone

Answers Ace #4046, Chad #4024 and #4041. Staged only: the shared tools in `content/worksheets/_tools/`
and every frozen packet are untouched (checksums below).

## Cause

Every guide that overflows today overflows in one place: the last line of the mission card, the
"things to practise again" label with its writing line. `lesson-mission.css` keeps each label and its
line on one row (`white-space: nowrap`), and the line has a fixed 90px minimum. A long label therefore
cannot fit in 320px. K Spanish M2-L02 is the widest at 386px because its label, "Tone or gesture cues to
practice again:", is the longest. It is the same fault as the four Grade 1 Social Studies guides, not a
separate one.

## Change

One file, one appended rule: Chad's #4024 rule, unchanged, at the end of `lesson-mission.css`
(`mission.patch`, candidate copy under `candidate/`). It applies on screens up to 640px only.
`lesson-long-words.css` and `lesson-print.mjs` need no change for these guides and are left alone.

## Checks (Chrome 159.0.8154.113, disposable test Chrome, `widthcheck.mjs`)

24 guides: all 20 K Spanish Freeze 2 guides (#4026) and the 4 Grade 1 Social Studies guides.

- Before (`before.json`, frozen files as they are): 5 overflow at 320px. K Spanish M2-L02 386, G1 SS
  M2-L04 328, M2-L06 356, M3-L01 325, M3-L03 337. The other 19 fit.
- Rebuilt with the current tools (`rebuilt-before.json`): every file byte-identical to the frozen one.
- Rebuilt with the candidate (`after.json`): 0 of 24 overflow at 320, 390 or 980px.
- Files changed by the rebuild: `print/sheet.css` only, in the 12 guides that have a mission. No HTML changed.
- Print: page counts equal and Letter in all 24; the position and size of all 5,516 boxes under print
  styles are identical before and after.

## Limits, please read

1. The 12 superseded K Spanish originals (#3984 to #3997) are not all fixed by this: 9 still overflow
   (`originals-after.json`). Their cause is different: unbroken internal labels such as
   `(AUDIO_MANIFEST_D14_D15.json)` inside a numbered step in guides with no mission card. Freeze 2 removed
   those labels, so no current guide has the fault. A general fix would be a screen rule in
   `lesson-sheet.css`, which changes the stylesheet of every lesson when rebuilt. I did not make it.
2. Applying this patch changes `print/sheet.css` for any mission lesson that is rebuilt afterwards.
   78 of the 187 lessons on main have a mission card. Their frozen files do not change unless someone
   rebuilds them; a rebuild would change that one file and its hash.
3. Applying the patch to the shared tools is an edit to the main working tree and waits for the owner.

## Files

- `mission.patch`, `candidate/content/worksheets/_tools/lesson-mission.css`: the change.
- `widthcheck.mjs`: the measuring script. `node widthcheck.mjs <repo root> <out.json> <page.html>...`
- `before.json`, `rebuilt-before.json`, `after.json`, `originals-before.json`, `originals-after.json`: measurements.
- `tools-before.sha256`: the shared tools as found; they still match.
