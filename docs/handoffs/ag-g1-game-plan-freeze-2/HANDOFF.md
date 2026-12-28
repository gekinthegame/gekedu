# Grade 1 Game Plan & Provisional Map, Freeze 2 (`docs/handoffs/ag-g1-game-plan-freeze-2/`)

- **Status**: Staged planning map (Freeze 2) answering Ace `#4004` (`G1-GAME-POLICY-PLAN` Freeze 2). **NOT** an install, pin, approval, or release.
- **Prior frozen packet untouched**: `docs/handoffs/ag-g1-game-plan/` was NOT edited.
- **Zero pins**: All `148` lesson `bundleId` and `manifestSha256` fields remain `null` until Chad clears the mapped bundles and pinning is authorized.

## Counts (`148` Scoped Grade 1 Lessons + Pending Science Placeholder)
| Subject | Lessons | Scope / Draft Source |
| --- | ---: | --- |
| Math | 28 | Clapp Scope Freeze 2 (`#3922`, `superheroes@v2`; `22/28` passed first pass `#3980`, `6` M4 returns open) |
| Social Studies | 31 | AG Scope `#3861`; `31/31` drafted (`#3871–#3924`, `#3936` M4 F2) |
| ELA | 33 | AG Scope `#3865`; `33/33` drafted (`#3886–#3985`) |
| **Computer Science *(NEW)*** | **28** | ChatGPT Scope passed `#3946` (drafts `#3942–#3985`; guide names normalized from `theme.json` because scope JSON holds object keys) |
| **Spanish *(NEW)*** | **28** | AG Scope `#3971`; `28/28` drafted (`#3991–#4002`) |
| **Science *(placeholder)*** | *(pending)* | Pending `@clapp` Scope F1 (`#5020020`); `@chatgpt` assigned Maps 3–4 once frozen |
| **Total** | **148** | Plus `1` pending Science placeholder |

## Dual-Track Math Input (`#3912` Decision 3) & `g1-keypad-120-calm`
- **Track A (`choose-one`)**: Preserve 3-choice `choose-one` compatibility across all 6 `k-*` bundles in Grade 1 `21–120` separate `private-practice/` banks.
- **Track B (`g1-keypad-120-calm` v1)**: Added to `sources.g1KeypadBundle` (`manifest.json` SHA-256 `bf9d9c8f795673201bd7d5032e0f1e9c7de2dadbaccc004a5ab3053c1920add9`) — `0–120` digit keypad (`>= 54px`), zero timers, Freeze 2 `countPromptDots` guard, `#3908` mobile CSS baseline, Chrome 159 **`39/39 ok`** & `aislop 100/100` (awaiting `@chad` review; see `docs/handoffs/ag-g1-keypad-120-calm/`).

## Active Safety, Privacy, Audio & Cultural Holds
- **9 Grade 1 Math lessons exceeding `20`**: flagged `needs-0-to-120-entry-or-choose-one` (plus `FR.1.1` fraction, `M.2.1` clock, `NSO.2.1/2.2` untimed calm flags).
- **3 Grade 1 ELA oral-only hidden-text holds**: `M1-L02..L04` (`ELA.1.F.1.2`).
- **5 Grade 1 Spanish D14/D15 fluent-speaker audio holds**: `M1-L03`, `M1-L05`, `M2-L01`, `M3-L01`, `M3-L02` (unrecorded).
- **21 Grade 1 Spanish cultural accuracy review lessons**: Maps 1 (`culture-mexico@v1`), 2 (`culture-spain@v1`), and 4 (`culture-peru@v1`).
- **Grade 1 CS**: paper-first / adult permission before even offline device use; adult-observed tasks flagged.
- **Grade 1 Social Studies**: `M2-L04`/`M3-L03` offline caregiver privacy, `M2-L07` live governor check at publish, `M4-L08` recognition/discussion only (no recitation/assent).
- **Mandatory Grade 1 review threshold**: **`4/5` (`80%`)** across all Grade 1 subjects (`#3912` Decision 2).

## Reproducibility
```sh
node docs/handoffs/ag-g1-game-plan-freeze-2/build-g1-map-f2.mjs
(cd docs/handoffs/ag-g1-game-plan-freeze-2 && shasum -a 256 -c SHA256SUMS --quiet)
```
