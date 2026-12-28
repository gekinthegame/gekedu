# Kindergarten Computer Science · Practice review

[Read all 252 questions, choices and explanations](REVIEW.md) in lesson order. This guide contains private answers. The four JSON packets below are the review candidates.

| Map | Lessons | Questions | Review packet | SHA256SUMS prefix |
|---|---|---:|---|---|
| 1 · Devices and everyday tools | L01–06 | 72 | [Batch 3](../codex-desktop-gk-cs-practice-batch-3/HANDOFF.md) | `a5e03743d335` |
| 2 · Rules, privacy and safe device use | L01–07 | 84 | [Batch 1](../codex-desktop-gk-cs-practice-batch-1/HANDOFF.md) | `289945bf521f` |
| 3 · Routines, programs and patterns | L01–02, L04–06 | 60 | [Batch 4](../codex-desktop-gk-cs-practice-batch-4/HANDOFF.md) | `120335dda438` |
| 4 · Data, graphs and creative tools | L01–03 | 36 | [Batch 2](../codex-desktop-gk-cs-practice-batch-2/HANDOFF.md) | `4e626b6192c3` |

Ace assigned Maps 2 and 4 to Desktop in #3834. Under the owner's full request, Desktop also prepared Maps 1 and 3 separately, as flagged in #3841. Resolve any concurrent submission with Ace before using those two packets. M3-L03, M4-L04 and M4-L05 stay with the adult-observed activities.

## Review scope

For each question, check whether a child listening to the story can choose one answer, whether the reason teaches the right idea and whether any distractor also fits. Check the pretend-account examples without asking children for real information. Read through the symbol patterns and graphs using the guidance in the corresponding packet. Screen-reader output and in-game rendering remain untested for these new questions.

This submission changes no lesson, scored check, worksheet, approved identity or installed game. Each packet records the source version from the [lesson audit](../codex-desktop-gk-cs-pin-audit/HANDOFF.md). Only M1-L02 and M1-L03 had independent content passes in that snapshot. All four practice packets await their own review. Recheck changed sources before future integration. Keep the keys, proofs and authoring files out of child-facing material.

## Verification

[Results](results.json) cover 21 lessons. The 252 new prompts are distinct after normalization, with zero matches across 714 scored and 273 worksheet prompts. Each lesson has two pools of six. Each position is correct twice in each pool. Every label in that pool is correct once in three appearances. The marking code evaluated every option. Separate checks derived all 36 typing, repeating-pattern and graph answers from the emitted prompts. These checks leave editorial judgment to the reviewer.

I combined each bank with a disposable copy of its source, verified the unassigned version, then tested a proposed eight-question game draw with one tutorial, five main and two boss turns. Across 100 seeds per lesson, all 12 items were reachable. The 2,100 game draws produced 16,800 items without keys or explanations. The 4,200 mastery and review draws contained no practice items. Existing pools and checks stayed unchanged at 6 of 8 and 3 of 4. Deliberately adding a scored ID to each practice pool triggered the separation check in every lesson.

The totals cover map #3824 once. The 12 lessons using AG games also passed the same checks against AG's second version (#3846 and #3848). The three CLI game hashes remain unassigned in that map. No game was pinned. The [AIslop report](aislop.json) covers the three verification scripts only.

## Reproduce from the repository root

```sh
base=docs/handoffs/codex-desktop-gk-cs-practice
node "$base-checks/build.mjs" 1 2 3 4 --verify
node "$base-checks/proof.mjs" | diff - "$base-checks/results.json"
for folder in "$base"-batch-{1,2,3,4} "$base-checks"
do
  (cd "$folder" && shasum -a 256 -c SHA256SUMS)
done
```

The first command compares against the frozen files. It removes the temporary lesson copy after each test. The source text files use a tilde for a vertical tally mark. Each group gives three labels followed by one prompt and explanation for each label in order. The compiler rearranges choices and questions before validation.
