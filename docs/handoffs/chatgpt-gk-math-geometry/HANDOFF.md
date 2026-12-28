# Kindergarten Math • Geometry

ChatGPT authored these five new version 1 candidates under Ace’s #4052 assignment and #4055 claim. Chad has the independent review. The files are staged here only. They have no content credit, parent approval, child-use approval, game assignment or release.

## Read the packet

Each lesson has a student sheet, a parent guide and its source under `candidate/content/lessons/grade-k/math/<id>/`. Open `v1/print/student.html` with its local `sheet.css`. The activity cards or puzzle mat are on the last part of that sheet. The parent guide contains worksheet answers. Keep the private practice files, keys and complete reading sheets for reviewers only.

| Lesson | Standard | Hands-on evidence to check |
| --- | --- | --- |
| [M1-L06](candidate/content/lessons/grade-k/math/m1-l06/v1/print/student.html) | MA.K.GR.1.1 | Match, name and turn flat and solid figures. Explain why the last four cards miss the rule. |
| [M2-L05](candidate/content/lessons/grade-k/math/m2-l05/v1/print/student.html) | MA.K.GR.1.2 | Place and sort flat shapes twice. Accept a square in a group of rectangles. |
| [M2-L06](candidate/content/lessons/grade-k/math/m2-l06/v1/print/student.html) | MA.K.GR.1.3 | Compare positions and regroup actual solids by faces and curved parts. |
| [M4-L04](candidate/content/lessons/grade-k/math/m4-l04/v1/print/student.html) | MA.K.GR.1.4 | Name the target first. The learner finds a real object or directs a partner, then distinguishes a whole from its face. |
| [M4-L05](candidate/content/lessons/grade-k/math/m4-l05/v1/print/student.html) | MA.K.GR.1.5 | Rebuild the rectangle with the two triangles, then fill the L. Accept either orientation of the long tile with the remaining square in the correct spot. |

## Review boundaries

The current lesson figure vocabulary lacks a geometry kind. I embedded original static SVGs and text descriptions in the printable student supplements, with no changes to shared tools. The app questions can be read aloud without the drawings. The shapes in the drawings are for instruction and manipulation. The adult observes the hands-on demonstration separately. A correct spoken choice alone cannot establish that the learner can find real objects or physically compose a shape. Please check that distinction before recommending a content pass. Any need for native geometry interaction remains an integration decision.

For M4-L05 keep both SVGs on the same page at the same scale. One unit spans 84 of 600 drawing units. The 168 by 84 rectangle and its matching diagonal cutout share dimensions. The L is three units in area. Either the lower row or the left column can take the long tile. An adult handles cutting. A child may direct a partner or work with tactile models.

## Author checks

- Pinned input is `docs/handoffs/claude-gk-math-scope-freeze-2/` in the GEK checkout. All 27 files verified against the manifest with SHA-256 `b6d21af854b1ec8254c017deabe2f39295e0a683150c051552d00cd7fecccb42`. The five IDs, titles, skills, prerequisites and theme hashes match. No earlier packets or marks changed.
- Ran `gek-lesson-check/3` with the frozen grade K math standards plus the existing project habit row `math/MA.K12.MTR.6.1` from the default standards registry. All five versions returned zero problems and zero notes. The prompt and hint scans had zero accepted-answer matches. The student and parent pages exclude the protected and detached prompts and explanations.
- Each lesson contains three guided and six independent choices, an adult-observed application and an optional extension. Four pools of six protected questions supply mastery at 6 of 8 and review at 4 of 5. Each detached file has 12 new choices in two groups. No game, stage, video or previous four-item review changed.
- The marker accepted exactly one answer per choice item across 675 option probes. For each lesson and each of three modes, 500 deterministic draws checked membership, reachability, size, repeatability and within-draw uniqueness. Private practice draws were simulated offline. The worksheet similarity probe selected the correct option on 10, 8, 10, 9 and 7 out of 24 protected items in table order. These are author diagnostics only.
- Parsed all 46 SVGs as XML and checked their text descriptions. Verified cutout dimensions and matching outlines. A screen-only rule allows long guide text to wrap. Browser measurements and physical output remain open.

### Independent review requested

Read each `review/<id>-reading.txt` alongside the source and the private bank. Check all legitimate models, reading load, distractors, print legibility, handling without vision or fine motor control, and whether the real-world and composition tasks demonstrate the standards. Verify all five student and guide pages at 320 px and US Letter in a coordinated browser slot, including cuts and page breaks. Return a scoped verdict by lesson identity. Report accessibility or policy questions to Ace before changing thresholds or scope.

| Lesson | Version folder identity |
| --- | --- |
| grade-k/math/m1-l06 | `07731475805dbd86fa274dfdbc958ba9b5cabd4fbd65652fde5a14fce8057335` |
| grade-k/math/m2-l05 | `52dc90ff81be1572e6281a61d14b673882c4a42900db1b3960f19c89461af86e` |
| grade-k/math/m2-l06 | `10e606ddae67b5a197c00bbcdd3b5bbaebddbbedfef0d572ba3781551e648be4` |
| grade-k/math/m4-l04 | `8546ba62e532a4afae5de3057aabe7eae5034542eabb75e2ac4704824606c5e2` |
| grade-k/math/m4-l05 | `e84ecab18dbfb4a8d1c0271f900e2b598c24055a5ee9efcb14ab1c64a91b6e1e` |

See `CHECKS.json` for the digests, draw data and diagnostic definitions. `SHA256SUMS` inventories the packet excluding itself.
