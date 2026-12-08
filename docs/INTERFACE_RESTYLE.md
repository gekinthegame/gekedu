# A better-looking interface: deliverables and checks

**2026-12-08.** Asked for directly by the parent: "The user interface for parents, child and
operator are very plain, boring and amateurish. Using the Concierge web design guidelines improve
the look of the interface." Written before any styling was changed.

## What changes, and what does not

- **Changes:** `site/style.css` only (rewritten). The name bar at the top of every page is drawn
  by the stylesheet. (The first attempt added one line to `site/index.html`; see Results.)
- **Does not change:** any JavaScript, the server, the database, any wording on any screen, any
  id or class the pages use, what any button does, the lesson, the queue. The site still loads
  nothing from outside itself (no web fonts, no images from other sites), as its security rule
  requires.

## Design decisions (Concierge guide: Impeccable, product register)

- **Who and where:** a child of seven to nine at the family laptop in daylight with a grown-up
  nearby; a parent checking records in the evening. Both point to a light theme.
- **Two worlds, one family of colours.** A child's screens are bold: a marigold page, one white
  work panel, large chunky buttons. Grown-up screens (parent, operator, sign-in) are calm: a
  near-white page, a navy name bar, white sections, colour only for actions and states.
  The page tells them apart by what is already on it; no script is involved.
- **Colours** in OKLCH: navy ink and name bar, a cobalt action colour, marigold as the child
  colour and the accent, green for "right/saved", brown-orange for warnings. Neutrals lean very
  slightly toward the navy. The old cream page colour goes.
- **Type:** the device's own fonts (rounded where the device has one, for headings on a child's
  screens), a real scale between heading, sub-heading, text and small print.
- **States, not just colour:** a tick before confirmations; warnings in a tinted box; the chosen
  answer has a heavier border as well as a tint.
- **Motion:** a short press on buttons and a short fade for feedback; none when the device asks
  for reduced motion. Nothing is hidden until an animation runs.
- Guide rules followed: no side-stripe borders, no gradient text, no glass effects, no nested
  cards, no dashes added to wording, line length capped.

## Acceptance checks

| Check | Passes when |
| --- | --- |
| R1 | Only `site/style.css` differs from commit `22bc464` under `site/`, `api/` and `tests/` |
| R2 | `npm test`, `test:queue`, `test:browser`, `test:harness`, `test:clean`, `check:scope`, `check:publish` all pass with no test changed |
| R3 | Every text colour on its background measures 4.5:1 or more (3:1 for large headings and control borders), computed from the colours Chrome actually draws |
| R4 | Every button and input is at least 44 px tall; on a child's screens at least 48 px |
| R5 | At 360 px wide no screen scrolls sideways; at 200% zoom nothing overlaps |
| R6 | Keyboard focus is clearly visible on white and on marigold |
| R7 | Before and after pictures of every main screen (throwaway test data) are kept in `docs/audits/interface-restyle-2026-12-08/` |
| R8 | The Concierge design checklist is applied to the result and its findings recorded |

## Limits

- The parent's own eye is the real acceptance; I can check contrast and sizes, not taste.
- Only Chrome on this computer is checked. Rounded headings appear on Apple devices; other
  devices show their ordinary font.
- Without changing scripts I cannot add new elements (a progress bar, pictures of characters,
  a menu). Those would be a later, separate step, and character art is AG's.
- Codex has not audited this.

## Results, 2026-12-08

| Check | Result |
| --- | --- |
| R1 | Pass: `site/style.css` is the only application file changed |
| R2 | Pass on the final file: `npm test` 258/258; `test:queue` seven files; `test:browser` eight suites, 82 steps; `test:harness` 67/67; `test:clean`, `check:scope`, `check:publish`. No test changed |
| R3 | Pass on 19 screens at 1100 px and at 360 px: no text below 4.5:1 (3:1 for large bold text), measured in Chrome from the drawn colours. Disabled buttons are excluded, as the standard allows |
| R4 | Pass on the same screens: no button or text box under 44 px (48 px on a child's screens) |
| R5 | Pass at 360 px: no sideways scrolling (wide tables now scroll inside their section). **200% zoom was not tested as such**; a 360 px page is what a 720 px window shows at 200% |
| R6 | Seen on white (the number box: navy ring with a marigold halo). **Not separately pictured on the marigold page**, where only the halo's navy ring shows |
| R7 | Kept: `before/`, `after/`, `after-360/`, with the script that made and measured them |
| R8 | The guide's rules and bans were applied by hand while writing. **Concierge's automatic design audit was not run**: it reads a site staged in the Concierge Studio, which this application is not |

**One failure on the way, kept.** The first version added a line to `site/index.html`. The
queue check "an old page beside new pages" then failed, because that check serves the page file
from the site only while it is byte-identical to the old one. The line was removed, the file
restored, and the name bar moved into the stylesheet. Log:
`first-queue-run-failed-index-html.log`. This is a property of the test equipment, not a fault
in the queue.

## Limits found

- The name bar is drawn by the stylesheet, so some screen readers will not read it. The page
  title still says "GEK Education". A real header needs the page file to change, and with it
  that test's fixture; a separate small step.
- The 19 screens are the main ones. Error screens, the lesson preview and the "set aside" and
  "cannot be continued" screens use the same styles but were not pictured.
- No JavaScript changed, so the scanner's score for the application is as it was.
