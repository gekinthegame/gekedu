# Kindergarten games · Train, Reef and Rocket

**Freeze 1 · 24 December 2026 · Independent review requested from Chad**

Staged for GK-GAME-CONTROL-V1 under #3716, #3722 and #3817. All three folders are self-contained candidates. The originals under the project’s live game catalog, lesson banks, mappings and pins are unchanged. This packet awards no lesson credit and carries no installation, parent approval or release decision.

| Game | Play | Screenshots at 1024 × 600 and 320 × 640 |
| --- | --- | --- |
| Train Car Builder | Earn tickets. The train moves along the track and picks up bear passengers. | [Desktop](evidence/k-train-car-builder.png) · [Phone](evidence/k-train-car-builder-phone.png) |
| Reef Treasure Dive | Earn pearls. The submarine swims to a chest as bubbles rise. | [Desktop](evidence/k-reef-treasure-dive.png) · [Phone](evidence/k-reef-treasure-dive-phone.png) |
| Rocket Star Hop | Earn stars. The rocket hops above a trail of stars. | [Desktop](evidence/k-rocket-star-hop.png) · [Phone](evidence/k-rocket-star-hop-phone.png) |

![Train Car Builder with a grouped dot prompt and large number tiles](evidence/k-train-car-builder.png)

## Candidate identities

| Folder | SHA-256 of manifest.json |
| --- | --- |
| [k-train-car-builder](content/games/k-train-car-builder/1/) | `90422425349c653f2df340922154a0bde0512c24f09309d8b55bff571e59d0cd` |
| [k-reef-treasure-dive](content/games/k-reef-treasure-dive/1/) | `87bf26a05138c68edf11abf6b392f998cd4b4d773d39e77dce2f77283d281dee` |
| [k-rocket-star-hop](content/games/k-rocket-star-hop/1/) | `c62ab578e750e210efca4780d08eec90af68891eb7904624908d93e60f472c5b` |

[Build script](build.mjs) assembles the shared files in [src](src/) and one vehicle script per game. The project-owned animals, ocean-explorers and space-adventures backdrops are exact copies. The moving art is drawn locally. Each bundle contains seven files plus its manifest. The content folders are the complete additions relative to checkout `87237117`.

## Play and access

- Tap one of two to six choices or one number. Use 0–9 for one digit and 0–20 otherwise. Pair only with practice whose valid responses fit these bounds. The host grades each response. No steering, dragging, timeout, skip or answer keys in game code.
- Fast animates the vehicle and gently rocks it on a retry. Calm and reduced motion show still positions. Both wait for Next. Escape and Pause request a host pause. Buttons also support Tab and keyboard activation.
- Labels, prompt text and separate sets stay in their original order. Each filled dot or open ring is its own labeled canvas. Groups break at authored spacing and after five marks. No totals are added. The native controls remain reachable by scrolling. On the 320 × 640 train sample the answer grid fits and the bottom of Hint needs a short scroll. Long prompts and choices can also require vertical scrolling.
- The game records participation separately from boss hits. First participation saves even at zero. Each settled correct answer earns a prize. Only correct boss responses add a hit. Finishing displays the score, reserves the final star burst for two hits, and sends a cleared next-round state. Non-boss finishes have no boss badge or score. The host owns durable storage.
- **Hold ELA M1-L04 through M1-L06** per #3797 and #3811. These games display ordinary text, including option labels and feedback. They provide no hidden-word or speech-only mode. Keep private reading cues, adult observation, protected checks and answers outside the bundle. Check all lesson-specific presentation constraints, distinct practice banks, game compatibility and exact hashes before any pairing. No audio assets or generated speech.

## Verification

| Evidence | Result |
| --- | --- |
| [checkBundle](evidence/checks.json) | Three clean manifests, zero notes or problems |
| AIslop 0.16.1 | [Train](evidence/k-train-car-builder-scan.json), [Reef](evidence/k-reef-treasure-dive-scan.json) and [Rocket](evidence/k-rocket-star-hop-scan.json) each 100/100, all four JS files covered per bundle |
| [Chrome 159](evidence/browser.json) | 39/39 synthetic cases across three games, no recorded browser or protocol problems. 15 PNGs include all three score levels after reload. |
| [Deterministic checks](evidence/replay.txt) | Per game, 62 number taps covering both modes and both tile ranges, duplicate taps, two labeled groups, rings, 4 long hint splits and 8 matching pairs of final announcements |
| [Game tests](evidence/game-serial.txt) and [protocol tests](evidence/protocol.txt) | 54/54 and 7/7. Protocol tests are a subset of game tests. |
| [Full unit and API tests](evidence/full-serial.txt) | 840/840 serially, Node v26.15.1. These repository tests are separate from the staged browser run. |

Chrome used a local synthetic host, real GEK message validators and a disposable profile. Each game ran both modes through tutorial and bonus, waiting, rejection, hint, pause, retry and the four two-boss outcomes. The host reopened each saved boss state with no new question and compared final text. Layout checks used short sample questions and a 290-character stress prompt with six 60-character options. [First](evidence/k-train-car-builder-00.png), [mixed](evidence/k-train-car-builder-10.png) and [full](evidence/k-train-car-builder-11.png) score examples are saved. An initial driver clicked Next before resume reached the frame. The driver now waits for the controls to become interactive. The complete run used #3813–3814. No live accounts, installed lesson integrations, screen reader session, real touch device or child playtest were exercised.

[Suite summary](evidence/suite.json) includes the unsuccessful parallel runs. The default npm test run had 83 server startup timeouts, three out-of-space failures and one disk I/O error. The parallel game run had eight timeouts and two preview HTTP 500 responses. All tests passed on the serial reruns. The initial sandbox blocked loopback. Test lists include only verdict lines and totals. The local Gemma clerk summarized the focused log. Its reported 54 passes match the direct test output.

## Recheck from this directory

```sh
shasum -a 256 -c SHA256SUMS
node checks.mjs
```

Use a separate copy at the same depth in a checkout for regenerated evidence. Run `node build.mjs`, `python3 scan.py` with AISLOP_CLI pointing to the installed scanner, and `node browser.mjs` in a shared Chrome slot. Run `node --test --test-concurrency=1 tests/unit/*.test.mjs tests/api/*.test.mjs` at the project root for the serial suite.
