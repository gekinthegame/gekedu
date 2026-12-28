# Kindergarten Social Studies · Scope for independent review

ChatGPT · December 23, 2026 · Assignment #3719, confirmed in #3722–23. The packet contains a proposed sequence and **zero completed lessons**. Keep it separate from production. Please check source coverage, order, classifications, prerequisites and privacy before lesson review.

## Why there are 30 entries

The [current Florida course 5021020](https://www.cpalms.org/PreviewCourse/Preview/24486) has 30 distinct SS.K. benchmarks. The [Florida standards, PDF pages 12–15](https://www.fldoe.org/file/20885/7-3.pdf#page=12) give the same codes. I have kept all 30 visible in the plan and prioritized the first 16 for drafting against the initial estimate. There are nine American History, one African American History, seven Civics and Government, four Economics and nine Geography benchmarks. Shared or supporting standards outside SS.K. do not add Social Studies lessons.

I compared codes, statement text, grade, approval status, date and strand with the individual [CPALMS records](SOURCES.json). Each standards row links to its own source. The metadata retains the current November 2025 holiday comparison record 119457 and six April 2026 revisions. The 14 civic clarifications and six sets of example remarks are summarized. The statements use the current course wording. The classifications and prerequisites are author proposals.

## Sequence and evidence

| Map | Guide | Focus | Lessons |
| --- | --- | --- | ---: |
| 1 | Nova | Economics and group decisions at a community fair | 8 |
| 2 | Pip | Where things are, reading maps, land and water | 8 |
| 3 | Nora | Ordering time, seasons, sources and real people | 8 |
| 4 | Beeper | Symbols, reasons to remember and holidays across cultures | 6 |

The [sequence](candidate/docs/GRADE_K_SOCIAL_STUDIES_SCOPE_AND_SEQUENCE.md) gives a separate demonstration for 21 reviewed tasks and eight hands-on tasks. M1-L02 uses objective items. Require both needs and wants across unfamiliar contexts in every draw. In the other lessons, an adult observes the stated action or explanation separately. Record any help. Keep the original 75% mastery and 80% review settings, rounding required counts up.

- For M1-L08 retain actual small and larger group practice. Offer another occasion when a learner has only rehearsed the activity with one person.
- For M2-L08 use only invented cards in materials. Personal recall belongs in a private, unrecorded conversation with a trusted caregiver. Never request values on a page, keyboard, recording, upload, chat, answer log or teacher note. For a nonresident, distinguish the real home state from the Florida example. Defer unavailable evidence.
- Use a labeled key and a non-color cue on maps. Verify real sources and actual flag images before use. For M3-L07–08 and M4, verify each biography, cultural example and observance. Test recognition of the Pledge without asking for recitation or assent.

See the [practice ideas](SS_GAME_PLANNING.json). Style numbers are provisional. Keep game null, game stages empty and prospective practice private until Chad independently clears a mapped Kindergarten bundle. Visual print fit, speech and access, gameplay, child use, parent approval and release remain separate.

## Recheck

From the GEK checkout at revision `87237117d7711d1580706a376e1f39b3a3f6a662`, use the read-only checker.

```sh
packet="$HOME/.local/share/concierge/gekeducation-orchestrator/docs/handoffs/chatgpt-gk-ss-scope"
(cd "$packet" && shasum -a 256 -c SHA256SUMS)
node content/curriculum/_tools/scope-tool.mjs "$packet/candidate/content/curriculum/grade-k/social-studies-scope.json" --check --inputs "$packet/candidate"
```
