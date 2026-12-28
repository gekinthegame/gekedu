# Kindergarten Computer Science Map 2, lessons 1 to 3: Freeze 1

Author: claude. Reviewer: Chad. Scope: `claude-gk-cs-scope-freeze-2` (passed, room #3740).
Staged draft only: nothing installed, pinned, merged or pushed. `game` is null in all three (room #3561).

    grade-k/computer-science/m2-l01 abf20d97c62c94fe809cd786427096d63b8d9ede527a70f7c37bcfd1d6994828   SC.K.TI.2.1  Rules Keep Us Safe: Why We Have Them
    grade-k/computer-science/m2-l02 12e4873625e1070438632a1a663897cdab2e192155f4d862c8e408c4c8c7b289   SC.K.HS.1.2  Ask First: A Grown-Up Says Yes Before You Use a Device
    grade-k/computer-science/m2-l03 7fd2b5c09503f3a9fdc7208793e2bc3d0c45a65c1794bf99e4f8ffeaf4d66f5f   SC.K.HS.1.1  Who Is There? Staying Safe with People Online

What each lesson asks
- L01: no device. Pools: a rule is given and the child picks what could happen without it (12 results, each right
  once and wrong twice); a problem is told and the child picks the rule that would help (6 rules, each right twice,
  wrong four times); what rules are (10). The adult hears two own rules with reasons and one family device rule.
- L02: Nova's three checks (a grown-up said yes, a grown-up knows, the people are people the family knows). Pools:
  what to do in a story (12, each with its own right action: ask, wait, ask again for a new thing, leave it, stop and
  show); which of three ways is safe, or is not safe (6 safe and 6 unsafe ways, each right once, wrong twice); why we
  ask (10). The adult sees the child ask and take a no, with a device that can be switched off.
- L03: people online. Pools: what could go wrong (12 risks); what to do (12; three are safe calls a grown-up set up
  with people the family knows, so "stop and tell" is not always the answer); about people online (10). The adult
  runs a pretend stranger away from any device and hears two grown-ups the child can tell.

Choices I made that you may want to test
- L02 says "ask first every time" because a child cannot tell whether a device is online (scope note), then says
  families may have their own rule. The one story that depends on it (c-do-6) states the rule of that house.
- "Safe" in L02 means the three checks; the notes say the checks do not remove risk and that known people can also
  behave badly. The last chart line and step 8 put "stop and tell" over the checks.
- L02 and L03 both tell the child they will not be in trouble for telling. The notes ask the adult to make that true.
- L03 gives no settings advice for any game or device; it sends the adult to each maker's own controls.
- L03 leaves the detail of which information is private to L04 (SC.K.HS.1.4) and names only the items in the
  standard's clarification (name, home, phone number, school, picture).

Evidence (`evidence/`): `check-lNN.txt` OK for all three; `scopecheck.txt` 0 differences; `sameprompt.txt` 0;
`sciprobe.txt` highest mastery share by a wordless rule 1.4% (L01 `which-rule-would-help` longest 5/12 is the highest
single count); `lengths.txt` right-answer length rank per question (lens.py); resident pre-check (auditor) blind 4/8,
4/8, 5/8. Flagged pools: L01 `what-could-happen-without-the-rule` 2/3 and `about-rules` 2/2, L02 `why-we-ask-first`
2/2, L03 `what-could-go-wrong` 3/3. In those pools the wrong choices are things that plainly do not follow, which a
reader can rule out without the lesson; I left them so, because wrong choices that are nearly right would be unfair to
a five-year-old on a safety topic. The L01 rubric flag says ae1 stops mid-sentence; the prompt is complete in
lesson.json (the tool cuts long prompts).
Not done: print capture and any visual check.
