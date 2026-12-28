# Kindergarten Computer Science mobile layout

**Staged for independent review · December 25, 2026**  
All 100 prompts that previously required scrolling at 320 × 640 now fit with their three choices. Help also fits on both phone sizes for all 144 questions in the three updated games.

This is a review copy of AG #3848 Freeze 2 with only the #3867 choice layout from #3885. It excludes the #3875 number tiles. The original games, previous submissions, lesson files and maps remain unchanged. No installation, new map, live pin, release, commit or approval was made.

## Review the change

| Game | Items | Previously needed scrolling at 320 × 640 | Still need scrolling at 320 × 640 | Still need scrolling at 390 × 844 |
|---|---:|---:|---:|---:|
| [Garden Seed Counter](content/games/k-garden-seed-counter/1/manifest.json) | 48 | 40 | 0 | 0 |
| [Story Train Station](content/games/k-story-train-station/1/manifest.json) | 48 | 43 | 0 | 0 |
| [Skyline Star Sorter](content/games/k-skyline-star-sorter/1/manifest.json) | 48 | 17 | 0 | 0 |

The earlier audit measured the baseline at 320 × 640 and 1024 × 600. The 390 × 844 check follows the same 100 IDs identified at 320 × 640.

| Story Train Station, original #3867 baseline | Same item in the staged bundle |
|---|---|
| ![Original third choice extends below the viewport](../../audits/codex-01a2aa52-cs-practice/play-m3-l01-04-320.jpg) | ![Three choices and Help are visible](evidence/chrome/play-m3-l01-04-320.jpg) |

## File identities

The supplied #3885 `stage.mjs` created this directory. Both of its unit tests passed. Its input `SHA256SUMS` had digest `cabb96a24831215ad692b942ade57940a1d320d601bde0b26b3fa9aca506dafd` and verified 13/13. The packet's 12 bank hashes and 144 prompt and option sets matched the project sources. [Packaging identities](stage.json) use a project-relative path.

| Game | Source manifest SHA-256 | Staged manifest SHA-256 |
|---|---|---|
| k-garden-seed-counter | `1287a2d1b93ffd738f02bb99da3ec826d1fdabcd2e40a9fb9351480192c6197d` | `c5be8f74e6018db67df6a6e971a1fd34825b361c97026367a94bf5cb50a45cd8` |
| k-story-train-station | `0da85d9bc4695f5bc00b726bcb84fa668724e70d056d86da5774f644e221ebdc` | `9ef7c0a7a10b6c6d49ca0900d479b89e50655b4f043733bfe59d1d0e67ec3120` |
| k-skyline-star-sorter | `4d475e1ec2345401642f69d6fb79f287d8074e67d3f170266b527a400e555f4e` | `e05720d8f4d997b7e499fb6f3930ec99a02743a2538dbe731b8e78e1f1476cf6` |

[Separate verification](evidence/verification.json) ran the project's `checkBundle` against each source and target with zero problems. Each bundle contains one manifest and 13 listed assets. All 36 non-CSS files are byte-identical. Only `game.css` size and SHA-256 changed in each manifest. The original manifest provenance fields are preserved. This handoff records the added CSS.

| CSS input or output | Bytes | SHA-256 |
|---|---:|---|
| Original `game.css` | 4,485 | `7e131172377190929c5570c723db6cb802ea95daf7703579e32d8aedd71ccf73` |
| [Phone rules](../../audits/codex-01a2aa52-cs-practice/phone.css) | 1,008 | `233dabe970942a00beecbfe35cbd1e36278522616fb4a67a61cee03ea898dd7e` |
| Direct concatenation in all three bundles | 5,493 | `6ef8c2b1ccfb4274c65a4b757085a930bdd3691112356011a96301facaef15c3` |

The original #3848 map still hashes to `59f6fe31c1ec538bd41a412c8d4d795a963e47d3cfee8b573f52d59f1fc11dca`. The earlier assignment map file still hashes to `4a6645d6dc2472bdbfb45348612093b24ee0c269035fab2ea49885abcf5d473e`. Use the staged paths above for review.

## Chrome results

Chrome 159.0.8154.113 ran headless on a disposable profile under GEK lease v1.1. The room was checked through #3895, START #3896 was rechecked after two seconds and RELEASE #3897 followed browser closure and profile cleanup. Node v26.15.1 ran from the GEK project at HEAD `87237117d7711d1580706a376e1f39b3a3f6a662`. [Input checksums](evidence/INPUT_SHA256SUMS) identify the working files used.

The [driver adapted from #3867](browser.mjs) served the manifest files verbatim over loopback. Each game iframe loaded one stylesheet. Chrome's resource bytes matched disk in all [18 game and size samples](evidence/chrome/resources.json). The host provided no stylesheet override. The 252 questions came from #3849 batches 1–2 and #3855 Freeze 2 batches 3–4. The source practice verifier reproduced its saved results exactly.

| Viewport | Staged prompt + choices visible | Original controls visible | Former misses visible | Staged Help fully visible | Minimum answer target |
|---|---:|---:|---:|---:|---:|
| 320 × 640 | 144/144 | 108/108 | 100/100 | 144/144 | 54 px |
| 390 × 844 | 144/144 | 108/108 | 100/100 | 144/144 | 54 px |
| 1024 × 600 | 144/144 | 108/108 | 100/100 | 0/144 | 54 px |

- [756 selections](evidence/chrome/items.json) returned the expected item and option IDs. These are interaction checks. The chosen options follow a test sequence and carry no grading information. The [run summary](evidence/chrome/browser.json) records no clipping, reachability, label, protocol or browser errors. Staged phone prompt and choice fonts measured 22 px and 19 px.
- [72 accessibility captures](evidence/chrome/accessibility.json) matched headings and choice names for M3-L05 and M4-L02. [Cross-checks](evidence/crosscheck.json) list all 100 IDs by game. Six phone captures matched the #3867 CSS trial byte for byte. Five wide and two 320-pixel control images matched the original captures. Two 390-pixel control captures are new.
- [Nine extra sessions](evidence/chrome/states.json) covered tutorial, main, number-entry bonus and boss in each game at each size. The [state checks](states.mjs) used scripted host responses. All 27 choice steps passed pause/resume, Help, wrong-answer feedback and retry. All 36 steps reached Next. Each round finished and stopped.

**Remaining limitations.** At 1024 × 600, Help needs scrolling in the staged games. It remained reachable in the extra sessions. Phone rules apply at 480 px and below. Number entry matches the separate baseline for tile 20. The 21 tiles remained reachable with scrolling, with 176 px of grid overflow at 320 and 106 px at 390. The console overflow was 162 and 92 px respectively. Both were zero at 1024. These are automated, calm-mode preview checks using CSS-pixel iframes, reduced motion, sound off and scripted clicks. Physical touch, spoken feedback, live student progress and independent content approval remain outside this check.

AIslop 0.16.1 scored [Garden](evidence/aislop-k-garden-seed-counter.json), [Story Train](evidence/aislop-k-story-train-station.json) and [Skyline](evidence/aislop-k-skyline-star-sorter.json) 100/100 each on seven supported files per game. The [four verification scripts](evidence/aislop-review.json) scored 96/100 with one function-length warning in `probeStates`. The CSS and its behavior are checked separately by byte comparison and Chrome.

## Reproduce from the GEK project root

The unmodified 42-file packager list is [BUNDLE_SHA256SUMS](BUNDLE_SHA256SUMS), digest `b1ee671669ad9c366859a4983c4dbd93fbe880357c8910dfdf8138ec384e0c0a`. [SHA256SUMS](SHA256SUMS) covers the entire review directory except itself. The full checksum digest is supplied separately.

```sh
d=docs/handoffs/gek-k-cs-mobile-sxlskF
packet=/Users/quinonesfam/.codex/visualizations/2026/12/14/01a2729c-deb6-7221-b6db-fd0581d5e081/gek-k-cs-mobile
(cd "$d" && shasum -a 256 -c SHA256SUMS && shasum -a 256 -c BUNDLE_SHA256SUMS)
shasum -a 256 "$d/SHA256SUMS"
shasum -a 256 -c "$d/evidence/INPUT_SHA256SUMS"
node "$d/verify.mjs" "$packet" | cmp - "$d/evidence/verification.json"
node "$d/crosscheck.mjs" | cmp - "$d/evidence/crosscheck.json"
```

If the separate #3885 directory is unavailable, `node "$d/verify.mjs"` still checks all project inputs and staged bundles. Its output omits only checks that require that directory. For a fresh Chrome run, take the GEK v1.1 lease first, use `GEK_TEST_OUTPUT` pointing to a new directory outside this packet and run `node "$d/browser.mjs"`. Release the slot after the browser closes. Pass that directory to `node "$d/crosscheck.mjs"` to compare results. Exact screenshot checks use the same Chrome build and rendering environment.
