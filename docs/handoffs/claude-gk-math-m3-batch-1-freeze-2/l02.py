"""Kindergarten Math M3-L02, MA.K.AR.1.2: python3 l02.py <candidate root>."""
import sys
from gkmath import Lesson, parts, dots

L = Lesson(3, 2, 'Two Bins of Bolts: Ways to Make a Number up to 10',
           {"skill": 'gk.math.ar.ways_to_make_a_number', "standard": 'MA.K.AR.1.2', "prerequisites": ['MA.K.NSO.3.1'], "habits": ['MA.K12.MTR.5.1']})

L.text('goal', 'g-world', "Beeper sorts bolts into two bins. There are 5 bolts. Beeper can put 4 in one bin and 1 in the other. Or 3 and 2. How many ways can Beeper do it?")
L.text('goal', 'g-goal', "Goal: I can find different ways to make a number up to 10 from two parts.")
L.items('goal', 'g-before', ["You can put two groups together and count how many in all.", "Have 10 small things and 2 cups or bowls nearby.", "A grown-up reads this lesson aloud with you."])
L.word('g-word1', 'Part', "One of the groups that go together to make a number.")
L.word('g-word2', 'Whole', "All of it. The two parts together make the whole.")
L.word('g-word3', 'Sum', "The number you get when you add.")

L.text('teach', 't-head', "One Number, Many Ways")
L.items('teach', 't-chart', [
    "A number from 1 to 10 can be split into two parts in more than one way. 0 has only one way: 0 + 0.",
    "5 is 5 + 0, 4 + 1, 3 + 2, 2 + 3, 1 + 4 and 0 + 5.",
    "The parts change. The whole stays the same.",
])
L.text('teach', 't-idea1', "1. Here are 5 bolts. 4 are dark and 1 is a ring. 4 and 1 make 5. We write 4 + 1 = 5.", parts(4, 1))
L.text('teach', 't-idea2', "2. Here are 5 bolts again. Now 3 are dark and 2 are rings. 3 and 2 make 5. We write 3 + 2 = 5.", parts(3, 2))
L.text('teach', 't-idea3', "3. It is still 5 bolts each time. Only the parts changed.")
L.text('teach', 't-idea4', "4. One bin can be empty. 5 and 0 make 5. We write 5 + 0 = 5.")
L.text('teach', 't-idea5', "5. To find every way, go in order. Move one bolt at a time from the first bin to the second: 5 and 0, 4 and 1, 3 and 2, 2 and 3, 1 and 4, 0 and 5.")
L.text('teach', 't-idea6', "6. If you know one part, you can find the other. 7 bolts in all, and 4 are in the first bin. Count on from 4 to 7: 5, 6, 7. That is 3 more. So 3 are in the second bin.")

L.text('teach', 't-idea7', "7. Two empty bins show 0. 0 and 0 make 0. That is the only way to make 0. One bolt has two ways: in the first bin, 1 + 0, or in the second bin, 0 + 1.")

L.text('worked', 'w1-intro', "Worked Example 1: Find a way to make 6.", parts(4, 2))
L.step('w1-s1', "Count the dark dots: 4. Count the ring dots: 2.")
L.step('w1-s2', "4 and 2 make 6. One way is 4 + 2 = 6.")
L.text('worked', 'w2-intro', "Worked Example 2: Beeper has 8 bolts in two bins. 5 are in the first bin. How many are in the second bin?")
L.step('w2-s1', "Start at 5 and count on to 8: 6, 7, 8. That is 3 more.")
L.step('w2-s2', "5 and 3 make 8. There are 3 bolts in the second bin.")
L.text('worked', 'w3-intro', "Worked Example 3: Which is a way to make 7: 3 + 3, 5 + 2, or 4 + 4?")
L.step('w3-s1', "3 + 3 = 6. 5 + 2 = 7. 4 + 4 = 8.")
L.step('w3-s2', "5 + 2 is a way to make 7.")

def other(id, whole, first, where, **more):
    second = whole - first
    L.number(id, f"Beeper has {whole} bolt{'' if whole == 1 else 's'} in two bins. {first} {'is' if first == 1 else 'are'} in the first bin. How many are in the second bin?", second,
             f"{first} and {second} make {whole}. {first} + {second} = {whole}.", where, **more)

def way(id, whole, options, where, **more):
    right = [o for o in options if sum(map(int, o.split(' + '))) == whole]
    assert len(right) == 1, (id, right)
    L.one(id, f"Which is a way to make {whole}?", options, options.index(right[0]) + 1,
          f"{right[0]} = {whole}. The other two do not make {whole}.", where, **more)

L.one('gp1', "The dark dots and the ring dots show a way to make 6. Which way is it?", ["3 + 3", "5 + 1", "4 + 3"], 2,
      "There are 5 dark dots and 1 ring dot. 5 + 1 = 6.", 'guided', hint="Count the dark dots. Then count the ring dots.", figure=parts(5, 1))
other('gp2', 5, 2, 'guided', hint="Start at 2 and count on until you reach 5. How many did you count?")
way('gp3', 4, ["2 + 1", "2 + 2", "3 + 2"], 'guided', hint="Add each one. Which sum is 4?")

other('ip1', 4, 1, 'independent')
other('ip2', 6, 3, 'independent')
other('ip3', 9, 5, 'independent')
other('ip4', 10, 8, 'independent')
way('ip5', 3, ["2 + 1", "2 + 2", "3 + 1"], 'independent')
way('ip6', 8, ["4 + 3", "5 + 4", "6 + 2"], 'independent')
way('ip7', 10, ["5 + 4", "7 + 3", "6 + 5"], 'independent')
L.one('ip8', "Which is NOT a way to make 7?", ["6 + 1", "4 + 3", "5 + 3"], 3, "6 + 1 = 7 and 4 + 3 = 7. But 5 + 3 = 8, so it is not a way to make 7.", 'independent')

L.written('ae1', "Get 6 small things and 2 cups or bowls. Put all 6 in the first cup. The second cup is empty: 6 and 0. Tell a grown-up the two parts. Move one thing to the other cup and tell the new parts. Keep going, one at a time, until the first cup is empty. Count your ways. Then pick one way, draw the two cups with dots in them, and tell its expression, like 4 + 2. On a screen, a grown-up may type for you. On the printed page, you may draw, and a grown-up may write your ways on the lines.",
          ["Starts with 6 and 0 and ends with 0 and 6.", "Moves one at a time and names both parts each time, for seven ways: 6 and 0, 5 and 1, 4 and 2, 3 and 3, 2 and 4, 1 and 5, 0 and 6.",
           "Says that it is still 6 each time.", "Draws the two cups for one way.", "Gives the expression that matches the drawing, such as 4 + 2."],
          "6 and 0, 5 and 1, 4 and 2, 3 and 3, 2 and 4, 1 and 5, 0 and 6. That is 7 ways. It is always 6. I drew 4 dots in one cup and 2 in the other: 4 + 2.", 'apply')
L.written('ext1', "How many ways can you split 4 into two bins? Find them all in order and count them. Then try 5. What do you notice? On a screen, a grown-up may type for you. On the printed page, a grown-up may write your ways on the lines.",
          ["Finds 5 ways for 4: 4 + 0, 3 + 1, 2 + 2, 1 + 3, 0 + 4.", "Finds 6 ways for 5.", "May notice there is one more way than the number."],
          "4 has 5 ways. 5 has 6 ways. There is one more way each time.", 'extension')

for whole, first in [(3, 1), (4, 3), (5, 1), (6, 2), (6, 5), (7, 3), (7, 6), (8, 4), (8, 1), (9, 7), (9, 3), (10, 6), (10, 1), (5, 5), (1, 1), (2, 0), (0, 0)]:
    other(f'c-other-{whole}-{first}', whole, first, 'pool:other-part')
WAYS = [(2, ["1 + 1", "2 + 1", "2 + 2"]), (3, ["3 + 1", "3 + 0", "2 + 2"]), (4, ["3 + 2", "2 + 3", "3 + 1"]), (5, ["4 + 1", "4 + 2", "3 + 3"]), (5, ["2 + 2", "3 + 3", "2 + 3"]),
        (6, ["4 + 3", "4 + 2", "5 + 2"]), (7, ["6 + 1", "6 + 2", "5 + 3"]), (7, ["4 + 4", "3 + 3", "3 + 4"]), (8, ["5 + 2", "5 + 3", "6 + 3"]), (9, ["5 + 4", "5 + 5", "4 + 4"]),
        (9, ["7 + 3", "6 + 2", "6 + 3"]), (10, ["5 + 4", "5 + 5", "6 + 5"]), (10, ["8 + 1", "7 + 2", "9 + 1"]), (6, ["3 + 3", "3 + 2", "4 + 3"]),
        (0, ["1 + 0", "0 + 0", "1 + 1"]), (1, ["1 + 1", "0 + 1", "0 + 0"])]
for n, (whole, options) in enumerate(WAYS, 1):
    way(f'c-way-{n}', whole, options, 'pool:which-way')
L.check({"other-part": 4, "which-way": 4}, {"other-part": 2, "which-way": 2}, ['other-part', 'which-way'])

def g_other(id, whole, first, where='game'):
    L.number(id, f"{whole} bolts in all. {first} in bin one. How many in bin two? Tap the number.", whole - first, f"{first} and {whole - first} make {whole}.", where)
g_other('k-tut', 3, 2)
g_other('k-a1', 4, 2); g_other('k-a2', 5, 4); g_other('k-a3', 5, 2); g_other('k-a4', 6, 4)
g_other('k-b1', 7, 5); g_other('k-b2', 8, 3); g_other('k-b3', 9, 6); g_other('k-b4', 10, 5)
L.one('k-boss-1', "Which makes 6?", ["3 + 3", "3 + 2", "4 + 3"], 1, "3 + 3 = 6.", 'game')
g_other('k-boss-2', 7, 0)
L.one('k-boss-3', "Which makes 9?", ["5 + 3", "6 + 4", "7 + 2"], 3, "7 + 2 = 9.", 'game')
g_other('k-boss-4', 10, 3)
for id, whole, first in [('k-x1', 4, 1), ('k-x2', 6, 3), ('k-x3', 8, 6), ('k-x4', 5, 3)]:
    g_other(id, whole, first, 'bonus:k-bonus')
L.stage('bins-1', [('tutorial', ['k-tut']), ('main', ['k-a1', 'k-a2']), ('main', ['k-a3', 'k-a4']), ('boss', ['k-boss-1', 'k-boss-2'])])
L.stage('bins-2', [('main', ['k-b1', 'k-b2']), ('main', ['k-b3', 'k-b4']), ('bonus', ('k-bonus', 2)), ('boss', ['k-boss-3', 'k-boss-4'])])

NOTES = {
    "estimatedTimeMinutes": "15 to 20 minutes, in one or two short sittings",
    "howToIntroduce": [
        "Read every part of this lesson aloud. Your child is not expected to read it alone.",
        "Use real things and two cups. Pick a number such as 5, split it between the cups, and say both parts: \"4 and 1 make 5.\"",
        "Move one thing across at a time, so your child sees every way in order and sees that the whole never changes.",
        "Include the empty cup: 5 and 0. Many children leave it out.",
        "4 + 1 and 1 + 4 use the same parts in the other order. Let your child notice it; they do not need a name for it.",
        "When one part is hidden, let your child count on with fingers from the part they know up to the whole.",
        "In \"Apply and explain\" your child finds the ways to make 6 with real things. The app keeps what is typed and does not mark it. Tick each line of the answer key as you see or hear it.",
    ],
    "commonMisconceptions": [
        {"misconception": "Believing a number has only one pair of parts.", "coachingPrompt": "Move one to the other cup. Is it still 6? What are the parts now?"},
        {"misconception": "Leaving out the way with 0.", "coachingPrompt": "What if this cup is empty? How many are in the other one?"},
        {"misconception": "Giving the whole when asked for the missing part.", "coachingPrompt": "There are 7 in all. 4 are here. How many are hiding?"},
        {"misconception": "Thinking the whole changes when the parts change.", "coachingPrompt": "Did we add any or take any away? Count them all again."},
    ],
    "checkCoverage": [
        "Each mastery check has 8 questions. Your child passes with no more than 2 wrong. Read each question aloud.",
        "Four questions give a whole from 3 to 10 and one part, and ask for the other part. Your child types the number. There is no picture, so fingers or real things are fine.",
        "Four questions ask which of three expressions, such as 4 + 2, is a way to make a number from 2 to 10.",
        "Finding several ways for one number, which is the heart of this benchmark, is for you to see in \"Apply and explain\".",
    ],
}

if __name__ == '__main__':
    print(L.write(sys.argv[1], NOTES, None))
