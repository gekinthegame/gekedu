# Kindergarten number entry on phones

**Staged for independent review · December 25, 2026**

All three games now show the complete number grid without sideways scrolling. In 240 Chrome cases, the grid, console and page each had zero horizontal overflow. Every grid could be seen in full at one time. Long prompts and short viewports can require a vertical scroll.

| Garden, 320 × 640 | Story Train, 320 × 640 after typing 120 and scrolling down | Skyline, 390 × 844 |
|---|---|---|
| ![Five columns with all 21 tiles](evidence/chrome/k-garden-seed-counter-320-grid.png) | ![Focused field, readout and controls](evidence/chrome/k-story-train-station-320-typed.png) | ![Six columns with controls below](evidence/chrome/k-skyline-star-sorter-390-grid.png) |

## What changed

This revision preserves [#3898](../gek-k-cs-mobile-sxlskF/HANDOFF.md) and appends [the same 1,234 bytes](tiles.css) to each staged stylesheet. The #3875 wrapping approach now uses 54 px minimum tiles and 6 px gaps up to 520 px. The number screen uses tighter margins and keeps Pause on one line. The one-digit field becomes visible when tabbed to. Focus rings have room between tiles. The page scrolls naturally without a nested console scrollbar. Fonts, canvas artwork, tile range, scoring, and game logic are unchanged.

- [Bundle verification](evidence/files.json) found zero project `checkBundle` issues in all three sources and all three candidates. It confirmed byte equality for the other 36 assets and compared full manifests after replacing just the `game.css` byte count and digest. All three new stylesheets are identical.
- Source `SHA256SUMS` verified 76/76, digest `5789b10c6d6beafa0bb2729849a183f52b9a87f7f4cf6e122ab6dbb3b92767ec`. Source `BUNDLE_SHA256SUMS` verified 42/42, digest `b1ee671669ad9c366859a4983c4dbd93fbe880357c8910dfdf8138ec384e0c0a`. The source input list, AG Freeze 2 and the three control games verified 19/19, 74/74 and 63/63 respectively. The map files are included in the source checks.
- This folder contains review copies only. Earlier submissions, lesson assignments and map pins remain unchanged. There was no installation, live update, commit, approval or release.

| Manifest | #3898 SHA-256 | Candidate SHA-256 |
|---|---|---|
| [k-garden-seed-counter](content/games/k-garden-seed-counter/1/manifest.json) | `c5be8f74e6018db67df6a6e971a1fd34825b361c97026367a94bf5cb50a45cd8` | `0ea01d1257397e2b5e7a86a3787e8a4f719deac507a7dcf89e36a849eaa89050` |
| [k-story-train-station](content/games/k-story-train-station/1/manifest.json) | `9ef7c0a7a10b6c6d49ca0900d479b89e50655b4f043733bfe59d1d0e67ec3120` | `8452e8c813083e75d0a071ac73847db3272b296db8feb430bed5362091cd7f57` |
| [k-skyline-star-sorter](content/games/k-skyline-star-sorter/1/manifest.json) | `e05720d8f4d997b7e499fb6f3930ec99a02743a2538dbe731b8e78e1f1476cf6` | `27af207532b450137ff7811491bf1699d5ce376cf86302871cb8908d68394b77` |

| Stylesheet | Bytes | SHA-256 |
|---|---:|---|
| #3898 prefix | 5493 | `6ef8c2b1ccfb4274c65a4b757085a930bdd3691112356011a96301facaef15c3` |
| Number rules | 1234 | `99399f347e113501eb12221b58edac34b1005f3e73ab4413f000ec62ae6644df` |
| Each complete `game.css` | 6727 | `77783571972d49bfe5bf54ba2f849aad41c1fc34e958e4913a505b28bdc552b7` |

## Chrome results

[Numeric evidence](evidence/chrome/numbers.json) covers 60 sessions, four synthetic number prompts per session, across three games and 20 viewport sizes from 320 × 640 to 1280 × 800. It includes 379/380, 439/440, 480/481, 499/500, 519/520/521 and 568 × 320 landscape. [Cross-checks](evidence/crosscheck.json) include every width and the 100 original #3867 choice IDs.

- In 180 cases, all 21 tiles were reachable together. The other 60 one-digit cases showed exactly 0–9. The driver checked 4,380 tile positions, selection states and readouts, including row-major order, size, label fit, hit testing, focus visibility and Clear. Minimum tile dimension was 54 px. The console had zero internal vertical overflow.
- Each input route returned the expected value 60/60 times. The test tapped 0, Clear and 20, then tapped Submit. It activated 9 by keyboard and tapped Submit. It entered 120 into the field and pressed Enter. It entered 21 on a long boss prompt, requested Help, and tapped Submit. Each run checked feedback and Next. A further nine mixed sessions checked pause, retry, role changes and the return from tiles to choices. They compare tile 20 with #3898, requiring the two old overflow measurements to become zero.
- [Choice results](evidence/chrome/browser.json) cover 252 questions at 320 × 640, 390 × 844 and 1024 × 600, including 108 unchanged controls each time. All 756 selections and all 72 accessibility captures matched #3898. All prompts and options were visible on first view. Choice Help still requires vertical scrolling at 1024 × 600.
- [JPEG comparison](evidence/images.json) found 12/15 byte-identical choice screenshots. Three 320 px captures differed. In Story Train the only pixel differences were in a 56 × 8 region at the header edge, at most two levels per channel. The other two images came from unchanged control games. All five 320 px captures matched exactly from pixel row 288 down, including their answer controls. The cause of the upper-image differences was not determined.

### Vertical access

Values below are maximum CSS pixels across the three games. Grid scroll is the distance from page top needed to bring the last tile fully into view. Page scroll is the full vertical distance available, including actions and Help. The test used “Choose twenty.” and a multi-sentence prompt with a picture note. The hint column includes a displayed hint.

| Viewport | Columns | Short grid scroll | Short page scroll | Long grid scroll | Long page scroll | With hint, page scroll |
|---|---:|---:|---:|---:|---:|---:|
| 320 × 640 | 5 | 0 | 137 | 183 | 379 | 445 |
| 360 × 740 | 5 | 0 | 20 | 70 | 266 | 332 |
| 390 × 844 | 6 | 0 | 0 | 0 | 57 | 123 |
| 520 × 800 | 8 | 0 | 0 | 0 | 6 | 35 |
| 521 × 800 | 7 | 0 | 0 | 0 | 181 | 211 |
| 568 × 320 | 7 | 218 | 423 | 406 | 586 | 615 |
| 1024 × 600 | 7 | 90 | 233 | 153 | 297 | 297 |
| 1280 × 800 | 7 | 0 | 92 | 12 | 155 | 155 |

At 320 × 640 the short grid fits from the top. Scroll vertically for the lower action buttons. At 390 × 844 the short grid, field and buttons fit together. At 1024 × 600 the full-size illustration remains above the grid. The tests used actual staged files in headless Chrome 159.0.8154.113, simulated touch and keyboard input in CSS-pixel iframes, calm preview mode, reduced motion and muted audio. Physical phones, an on-screen keyboard, live grading and student records were outside this run.

## Reproduction and integrity

The [driver](browser.mjs) served unmodified manifest resources on loopback with the project message protocol. In 78 sampled game frames, Chrome's stylesheet bytes matched disk. No runtime CSS was added. Lease v1.1 covered diagnostic runs #3900–3901, #3902–3903 and #3904–3905. These exposed a wrapped Pause label and test-driver issues with post-submit layout, keyboard events and scrolling. The full run used START #3906 after reading through #3905, a two-second recheck and RELEASE #3907. Browser profiles and preliminary captures were cleaned up.

AIslop 0.16.1 scored [Garden](evidence/aislop-k-garden-seed-counter.json), [Story Train](evidence/aislop-k-story-train-station.json) and [Skyline](evidence/aislop-k-skyline-star-sorter.json) 100/100 individually on seven supported files each. The [seven review scripts](evidence/aislop-review.json) scored 94/100 with two length warnings for `install` and `probeStates`. Browser geometry tests and byte checks cover CSS.

From the GEK project root, using Node 26.15.1 and Python with Pillow, these checks read the saved packet. [BUNDLE_SHA256SUMS](BUNDLE_SHA256SUMS) covers 42 game files, digest `cfe634057a2f89f6b20045980a76ed4823533338c5c2282d8b30947c6cfe9ed6`. [SHA256SUMS](SHA256SUMS) covers all other files and the game files, excluding itself. Its digest is supplied separately.

```sh
d=docs/handoffs/gek-k-number-mobile-h0kMeq
(cd "$d" && shasum -a 256 -c BUNDLE_SHA256SUMS && shasum -a 256 -c SHA256SUMS)
shasum -a 256 "$d/SHA256SUMS"
node "$d/bundle.mjs" | cmp - "$d/evidence/files.json"
node "$d/crosscheck.mjs" | cmp - "$d/evidence/crosscheck.json"
python3 "$d/compare.py" | cmp - "$d/evidence/images.json"
```

For an independent browser run, take the GEK Chrome lease, set `GEK_TEST_OUTPUT` to a new directory outside this packet, and run `node "$d/browser.mjs"`. Release the lease on browser closure. Pass the new directory as the argument to `crosscheck.mjs` and `compare.py`. Screenshot comparisons depend on the rendering environment.
