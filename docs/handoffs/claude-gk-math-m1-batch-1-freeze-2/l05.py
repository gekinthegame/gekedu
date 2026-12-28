"""Kindergarten Math M1-L05, MA.K.NSO.1.4: python3 l05.py <candidate root>."""
import sys
from gkmath import Lesson, frames, dots

L = Lesson(1, 5, 'Which Pond Has More? Less Than, Equal To and Greater Than',
           {"skill": 'gk.math.nso.compare_groups_to_20', "standard": 'MA.K.NSO.1.4', "prerequisites": ['MA.K.NSO.1.1'], "habits": ['MA.K12.MTR.6.1']})
TERMS = ["less than", "equal to", "greater than"]

def term(a, b):
    return TERMS[0] if a < b else TERMS[1] if a == b else TERMS[2]

def ponds(a, b):
    """Two groups side by side. Up to 10 each: one ten-frame each. Past 10: two ten-frames each."""
    if a <= 10 and b <= 10:
        return frames(a, b), "The first ten-frame shows Pond A. The second ten-frame shows Pond B."
    return frames(min(a, 10), max(a - 10, 0), min(b, 10), max(b - 10, 0)), "The first two ten-frames show Pond A. The last two ten-frames show Pond B."

def why(a, b):
    if a == b:
        return f"Pond A has {a} and Pond B has {b}. The numbers are the same, so {a} is equal to {b}."
    return f"Pond A has {a} and Pond B has {b}. {a} comes {'before' if a < b else 'after'} {b} when you count, so {a} is {term(a, b)} {b}."

L.text('goal', 'g-world', "There are two ponds at the springs. Frogs live in both. Pip wants to know: does Pond A have more frogs, fewer frogs, or the same number as Pond B?")
L.text('goal', 'g-goal', "Goal: I can compare two groups of up to 20 things and say less than, equal to or greater than.")
L.items('goal', 'g-before', ["You can count up to 20 things.", "A grown-up reads this lesson aloud with you."])
L.word('g-word1', 'Compare', "To look at two groups and tell which has more, which has fewer, or if they are the same.")
L.word('g-word2', 'Greater than', "More than. 7 is greater than 4.")
L.word('g-word3', 'Less than', "Fewer than. 4 is less than 7.")
L.word('g-word4', 'Equal to', "The same number as. 5 is equal to 5.")

L.text('teach', 't-head', "Two Ways to Compare")
L.items('teach', 't-chart', [
    "Match: pair one from each group. The group with some left over has more.",
    "Count: count each group. The number you say later when you count is greater.",
    "Same number in both groups: they are equal.",
])
L.text('teach', 't-idea1', "1. Match the frogs. Each frog in Pond A takes a partner from Pond B. Pond A has 5 and Pond B has 3. Two frogs in Pond A have no partner. Pond A has more.", frames(5, 3))
L.text('teach', 't-idea2', "2. We say: 5 is greater than 3. We can also say: 3 is less than 5. Both are true.")
L.text('teach', 't-idea3', "3. Count to compare. Pond A has 6. Pond B has 9. When you count, you say 6 before 9. So 6 is less than 9.", frames(6, 9))
L.text('teach', 't-idea4', "4. Sometimes every frog has a partner and none are left over. Then the groups are equal. 4 is equal to 4.", frames(4, 4))
L.text('teach', 't-idea5', "5. Big groups work the same way. 14 is greater than 11, because you say 14 after 11 when you count.")
L.text('teach', 't-idea6', "6. A group with nothing in it has 0. 0 is less than every other number here.")
L.text('teach', 't-idea7', "7. A group that takes up more room does not always have more. Count or match to be sure.")

L.text('worked', 'w1-intro', "Worked Example 1: Pond A has 7 frogs. Pond B has 4 frogs. Compare 7 and 4.", frames(7, 4))
L.step('w1-s1', "Match them. 4 frogs in Pond A get a partner. 3 frogs in Pond A are left over.")
L.step('w1-s2', "Pond A has more. 7 is greater than 4.")
L.text('worked', 'w2-intro', "Worked Example 2: Pond A has 8 frogs. Pond B has 10 frogs. Compare 8 and 10.", frames(8, 10))
L.step('w2-s1', "Count each pond: 8 and 10.")
L.step('w2-s2', "When you count, 8 comes before 10. So 8 is less than 10.")
L.text('worked', 'w3-intro', "Worked Example 3: Pond A has 13 frogs. Pond B has 13 frogs. Compare 13 and 13.")
L.step('w3-s1', "Both ponds have the same number.")
L.step('w3-s2', "13 is equal to 13.")

def frame_q(id, a, b, where, **more):
    figure, which = ponds(a, b)
    L.one(id, f"Each dot is one frog. {which} Count each pond. The number in Pond A is ___ the number in Pond B.", [t.capitalize() for t in TERMS],
          TERMS.index(term(a, b)) + 1, why(a, b), where, figure=figure, **more)

def number_q(id, a, b, things, where, **more):
    L.one(id, f"Pond A has {a} {things}. Pond B has {b} {things}. {a} is ___ {b}.", [t.capitalize() for t in TERMS],
          TERMS.index(term(a, b)) + 1, why(a, b), where, **more)

frame_q('gp1', 6, 2, 'guided', hint="Match the dots. Which pond has dots left over?")
frame_q('gp2', 5, 5, 'guided', hint="Count both ponds. Are the numbers the same?")
number_q('gp3', 9, 12, 'ducks', 'guided', hint="Which number do you say first when you count?")

frame_q('ip1', 3, 8, 'independent')
frame_q('ip2', 10, 7, 'independent')
frame_q('ip3', 9, 9, 'independent')
frame_q('ip4', 12, 15, 'independent')
number_q('ip5', 17, 14, 'fish', 'independent')
number_q('ip6', 20, 20, 'snails', 'independent')
number_q('ip7', 0, 6, 'turtles', 'independent')
L.one('ip8', "Pond A has 11 frogs. Pond B has 16 frogs. Which pond has more frogs?", ["Pond A", "Pond B", "They have the same"], 2,
      "16 comes after 11 when you count, so 16 is greater than 11. Pond B has more.", 'independent')

L.written('ae1', "Make two groups of small things, with 20 or fewer in each group. Line the two groups up side by side to match them. Then count each group. Tell a grown-up about your groups with the words less than, equal to or greater than. On a screen, a grown-up may type for you. On the printed page, a grown-up may write your words on the lines.",
          ["Matches the two groups one to one, or counts each group.", "Says which group has more, or that they are the same.",
           "Uses the words less than, equal to or greater than in a sentence with both numbers.", "Says the comparison the other way round when asked, such as \"4 is less than 6\" after \"6 is greater than 4\"."],
          "This group has 6 and this one has 4. Two are left over here. 6 is greater than 4. And 4 is less than 6.", 'apply')
L.written('ext1', "Put out 8 small things. Make a second group that is less than 8. Make a third group that is greater than 8. Make a fourth group that is equal to 8. Tell a grown-up how many are in each group. On a screen, a grown-up may type for you. On the printed page, a grown-up may write your words on the lines.",
          ["Makes a group of fewer than 8.", "Makes a group of more than 8.", "Makes a group of exactly 8.", "Names each group's number."],
          "5 is less than 8. 11 is greater than 8. This one has 8, so it is equal to 8.", 'extension')

FRAME = [(2, 5), (7, 3), (6, 6), (4, 9), (10, 8), (1, 1), (13, 11), (12, 18), (15, 15), (19, 16), (0, 4), (8, 8)]
for a, b in FRAME:
    frame_q(f'c-frame-{a}-{b}', a, b, 'pool:compare-dots')
# Each term is right four times.
NUM = [(0, 7, 'ducks'), (9, 5, 'fish'), (4, 4, 'bees'), (11, 14, 'snails'), (18, 12, 'crabs'), (16, 16, 'birds'), (6, 10, 'turtles'),
       (20, 13, 'frogs'), (10, 10, 'ducks'), (7, 7, 'fish'), (14, 17, 'bees'), (19, 15, 'snails')]
assert [sum(term(a, b) == t for a, b, _ in NUM) for t in TERMS] == [4, 4, 4]
assert [sum(term(a, b) == t for a, b in FRAME) for t in TERMS] == [4, 4, 4]
for a, b, things in NUM:
    number_q(f'c-num-{a}-{b}', a, b, things, 'pool:compare-numbers')
L.check({"compare-dots": 4, "compare-numbers": 4}, {"compare-dots": 2, "compare-numbers": 2}, ['compare-dots', 'compare-numbers'])

def game_q(id, a, b, where='game'):
    L.one(id, f"Pond A: {dots(a)}   Pond B: {dots(b)}   Pond A is ___ Pond B.", [t.capitalize() for t in TERMS], TERMS.index(term(a, b)) + 1,
          f"{a} is {term(a, b)} {b}.", where)
game_q('k-tut', 4, 2)
for id, a, b in [('k-a1', 2, 5), ('k-a2', 3, 3), ('k-a3', 6, 4), ('k-a4', 1, 7), ('k-b1', 8, 8), ('k-b2', 9, 6), ('k-b3', 5, 10), ('k-b4', 7, 3)]:
    game_q(id, a, b)
L.one('k-boss-1', "Pond A has 12 frogs. Pond B has 9 frogs. 12 is ___ 9.", [t.capitalize() for t in TERMS], 3, "12 is greater than 9.", 'game')
L.one('k-boss-2', "Pond A has 14 frogs. Pond B has 14 frogs. 14 is ___ 14.", [t.capitalize() for t in TERMS], 2, "14 is equal to 14.", 'game')
L.one('k-boss-3', "Pond A has 11 frogs. Pond B has 17 frogs. 11 is ___ 17.", [t.capitalize() for t in TERMS], 1, "11 is less than 17.", 'game')
L.one('k-boss-4', "Pond A has 20 frogs. Pond B has 15 frogs. Which pond has more?", ["Pond A", "Pond B"], 1, "20 is greater than 15, so Pond A has more.", 'game')
for id, a, b in [('k-x1', 0, 3), ('k-x2', 6, 6), ('k-x3', 10, 4), ('k-x4', 2, 9)]:
    game_q(id, a, b, 'bonus:k-bonus')
L.stage('ponds-1', [('tutorial', ['k-tut']), ('main', ['k-a1', 'k-a2']), ('main', ['k-a3', 'k-a4']), ('boss', ['k-boss-1', 'k-boss-2'])])
L.stage('ponds-2', [('main', ['k-b1', 'k-b2']), ('main', ['k-b3', 'k-b4']), ('bonus', ('k-bonus', 2)), ('boss', ['k-boss-3', 'k-boss-4'])])

NOTES = {
    "estimatedTimeMinutes": "15 to 20 minutes, in one or two short sittings",
    "howToIntroduce": [
        "Read every part of this lesson aloud. Your child is not expected to read it alone.",
        "Start with real things in two groups, such as 5 spoons and 3 forks. Pair them up and see which group has some left over.",
        "Use the three terms in full sentences with both numbers: \"5 is greater than 3.\" Then say it the other way: \"3 is less than 5.\"",
        "Florida's standard asks for the words only. The symbols <, > and = for comparing are not used in Kindergarten, and this lesson does not show them.",
        "Spread one small group out wide and bunch a larger group together, then ask which has more. Count to check. Size on the table is not the number.",
        "A good next question after comparing 5 and 3: \"How many more does the small group need to be equal?\" or \"How many would you take from the big group to make them equal?\" Let your child try it with the real things.",
        "In \"Apply and explain\" your child compares real groups. The app keeps what is typed and does not mark it. Tick each line of the answer key as you see or hear it.",
    ],
    "commonMisconceptions": [
        {"misconception": "Saying the group that takes up more room has more.", "coachingPrompt": "Let us match them one to one. Which group has some left over?"},
        {"misconception": "Mixing up less than and greater than.", "coachingPrompt": "Which number do you say first when you count? That one is less."},
        {"misconception": "Saying \"more\" and \"less\" but not the full term.", "coachingPrompt": "Can you say it with both numbers? \"7 is greater than 4.\""},
        {"misconception": "Not seeing that two groups with the same number are equal when they look different.", "coachingPrompt": "Count each group. Are the numbers the same?"},
    ],
    "checkCoverage": [
        "Each mastery check has 8 questions. Your child passes with no more than 2 wrong. Read each question aloud.",
        "Four questions show two groups of dots in ten-frames, up to 20 in a group. Your child counts or matches and picks less than, equal to or greater than.",
        "Four questions give two numbers up to 20 with no picture, and your child picks the term.",
        "All three terms are right answers in each pool: 4 questions for each term in each pool of 12.",
        "Every question asks about Pond A first. Saying a comparison both ways round is for you to hear in \"Apply and explain\".",
    ],
}

if __name__ == '__main__':
    print(L.write(sys.argv[1], NOTES, None))
