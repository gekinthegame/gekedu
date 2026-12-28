"""Kindergarten Math M4-L03, MA.K.M.1.3: python3 l03.py <candidate root>."""
import sys
from gkmath import Lesson

L = Lesson(4, 3, 'How Many Leaves Long? Measuring Length with Small Things',
           {"skill": 'gk.math.m.nonstandard_length', "standard": 'MA.K.M.1.3', "prerequisites": ['MA.K.M.1.2', 'MA.K.NSO.1.1'], "habits": ['MA.K12.MTR.5.1']})

L.text('goal', 'g-world', "Trixie wants to tell her friend how long her bone is. Her friend is far away and cannot see it. So Trixie lays leaves along the bone and counts them. \"My bone is 6 leaves long!\"")
L.text('goal', 'g-goal', "Goal: I can measure how long a thing is by laying small things end to end, with no gaps and no overlaps, and counting them.")
L.items('goal', 'g-before', ["You can count up to 20 things.", "Have 20 small things that are all the same size, such as paper clips, blocks or pennies.", "A grown-up reads this lesson aloud with you."])
L.word('g-word1', 'Unit', "The small thing you measure with. Every unit must be the same size.")
L.word('g-word2', 'End to end', "Each one touches the next, in a straight row.")
L.word('g-word3', 'Gap', "An empty space between two units. Gaps are not allowed.")
L.word('g-word4', 'Overlap', "When one unit sits on top of part of another. Overlaps are not allowed.")

L.text('teach', 't-head', "Lay, Check, Count")
L.items('teach', 't-chart', [
    "Start at one end of the thing.",
    "Lay units end to end in a straight row: no gaps, no overlaps.",
    "Stop at the other end. Count the units. Say the number and the unit.",
])
L.text('teach', 't-idea1', "1. Pick a unit. Paper clips are good. Use paper clips that are all the same size.")
L.text('teach', 't-idea2', "2. Put the first paper clip right at one end of the thing you are measuring.")
L.text('teach', 't-idea3', "3. Put the next paper clip so it touches the first. Keep going in a straight row to the other end.")
L.text('teach', 't-idea4', "4. No gaps! If you leave spaces, you use too few paper clips. Your number is too small.")
L.text('teach', 't-idea5', "5. No overlaps! If paper clips sit on top of each other, you use too many. Your number is too big.")
L.text('teach', 't-idea6', "6. Count the paper clips. Say the number AND the unit: \"The book is 7 paper clips long.\"")
L.text('teach', 't-idea7', "7. In the questions, each ■ is one unit. The units touch. They are shown in fives only to help you count.")

L.text('worked', 'w1-intro', "Worked Example 1: Trixie lays leaves end to end along a bone, with no gaps and no overlaps. The leaves: ■■■■■\u00a0■. How long is the bone?")
L.step('w1-s1', "Count the leaves: 1, 2, 3, 4, 5, 6.")
L.step('w1-s2', "The bone is 6 leaves long.")
L.text('worked', 'w2-intro', "Worked Example 2: Rex measures the same bone. He leaves big spaces between his leaves and counts 4. Is he right?")
L.step('w2-s1', "He left gaps. Gaps are not allowed.")
L.step('w2-s2', "He is not right. He must push the leaves together so they touch, add more, and count again.")
L.text('worked', 'w3-intro', "Worked Example 3: Trixie lays shells end to end along a log, with no gaps and no overlaps. The shells: ■■■■■\u00a0■■■■■\u00a0■■. How long is the log?")
L.step('w3-s1', "Count the shells: 5, 10, and 2 more makes 12.")
L.step('w3-s2', "The log is 12 shells long.")

def row(n):
    return '\u00a0'.join('■' * len(g) for g in [range(n)[i:i + 5] for i in range(0, n, 5)])

def how_long(id, n, thing, unit, units, where, **more):
    L.number(id, f"Trixie lays {units} end to end along a {thing}, with no gaps and no overlaps. Each ■ is one {unit}: {row(n)}. How many {units} long is the {thing}? Tap the number.",
             n, f"Count the {units}: {n}. The {thing} is {n} {units if n != 1 else unit} long.", where, **more)

RULES = ["Yes, that is the right way", "No, there are gaps", "No, there are overlaps", "No, the units are not the same size"]
WHY = {1: "End to end, same size, no gaps and no overlaps is the right way.", 2: "Spaces between the units are gaps. The number comes out too small.",
       3: "Units on top of each other are overlaps. The number comes out too big.", 4: "Every unit must be the same size."}

def right_way(id, story, right, where, **more):
    L.one(id, f"{story} Did they measure the right way?", RULES, right, WHY[right], where, **more)

how_long('gp1', 4, 'tooth', 'leaf', 'leaves', 'guided', hint="Touch each ■ and count.")
how_long('gp2', 9, 'fern', 'shell', 'shells', 'guided', hint="Count the first five, then count on.")
right_way('gp3', "Rex lays pebbles along a stick. He leaves a space after every pebble.", 2, 'guided', hint="What is an empty space between units called?")

how_long('ip1', 3, 'claw', 'seed', 'seeds', 'independent')
how_long('ip2', 7, 'horn', 'leaf', 'leaves', 'independent')
how_long('ip3', 10, 'branch', 'shell', 'shells', 'independent')
how_long('ip4', 13, 'log', 'pebble', 'pebbles', 'independent')
how_long('ip5', 18, 'tail', 'leaf', 'leaves', 'independent')
right_way('ip6', "Rex lays leaves along a bone. Each leaf sits on top of part of the next leaf.", 3, 'independent')
right_way('ip7', "Trixie lays shells along a vine. The shells are the same size. Each shell touches the next, in a straight row from one end to the other.", 1, 'independent')
right_way('ip8', "Rex lays some big leaves and some tiny leaves along a log. They touch end to end.", 4, 'independent')

L.written('ae1', "Use paper clips, blocks or other small things that are all the same size. Measure a book, a spoon and your shoe. Lay the units end to end with no gaps and no overlaps. Count them. Tell a grown-up how long each thing is, like this: \"The book is 8 paper clips long.\" If the last unit sticks out a little, say the number that is closest. On a screen, a grown-up may type for you. On the printed page, a grown-up may write the numbers and your words on the lines.",
          ["Uses units that are all the same size.", "Starts at one end and lays the units in a straight row to the other end.", "Leaves no gaps and no overlaps, or fixes them when asked to check.",
           "Counts the units correctly for each of the three things.", "Says each length as a number and a unit, such as \"6 blocks long\"."],
          "The book is 8 paper clips long. The spoon is 5 paper clips long. My shoe is 6 paper clips long.", 'apply')
L.written('ext1', "Measure one thing two times: first with a big unit, like spoons, and then with a small unit, like pennies. Which number is bigger? Tell a grown-up why you think that is. On a screen, a grown-up may type for you. On the printed page, a grown-up may write your words on the lines.",
          ["Measures the same thing with two different units.", "Sees that the smaller unit gives the bigger number. This goes past the Kindergarten goal and is only for fun."],
          "The table is 4 spoons long and 15 pennies long. Pennies are little, so I need more of them.", 'extension')

LONG = [(2, 'tooth', 'seed', 'seeds'), (5, 'claw', 'leaf', 'leaves'), (6, 'horn', 'shell', 'shells'), (8, 'bone', 'pebble', 'pebbles'), (9, 'stick', 'leaf', 'leaves'),
        (11, 'fern', 'seed', 'seeds'), (12, 'vine', 'shell', 'shells'), (14, 'branch', 'leaf', 'leaves'), (15, 'log', 'pebble', 'pebbles'), (16, 'tail', 'shell', 'shells'),
        (17, 'rib bone', 'seed', 'seeds'), (19, 'tree root', 'leaf', 'leaves'), (20, 'neck bone', 'pebble', 'pebbles'), (1, 'pebble', 'leaf', 'leaves')]
for n, thing, unit, units in LONG:
    how_long(f'c-long-{n}', n, thing, unit, units, 'pool:how-long')
# Each of the four answers is right three times.
WAY = [("Trixie lays pebbles along a bone. The pebbles are the same size and touch end to end in a straight row, from one end of the bone to the other.", 1),
       ("Rex lays shells along a stick. There is an empty space between every two shells.", 2),
       ("Rex lays leaves along a log. He piles some leaves on top of other leaves.", 3),
       ("Rex lays a big rock, then a tiny pebble, then a big rock along a vine. They touch end to end.", 4),
       ("Trixie lays seeds along a claw. Each seed touches the next. No seed is on top of another. The seeds are all the same size.", 1),
       ("Rex lays three leaves along a long tail: one at each end and one in the middle, far apart.", 2),
       ("Rex lays shells along a horn. Every shell covers half of the shell before it.", 3),
       ("Rex lays long leaves and short leaves along a branch, end to end with no spaces.", 4),
       ("Trixie lays leaves along a fern, from the bottom to the top. The leaves match in size, touch each other, and do not cover each other.", 1),
       ("Rex lays pebbles along a root. He is in a hurry and leaves holes in his row.", 2),
       ("Rex lays seeds along a tooth. The seeds are squashed together so that they sit on each other.", 3),
       ("Rex lays a spoon, then a penny, then a block along a book. They touch end to end.", 4)]
for n, (story, right) in enumerate(WAY, 1):
    right_way(f'c-way-{n}', story, right, 'pool:right-way')
L.check({"how-long": 5, "right-way": 3}, {"how-long": 2, "right-way": 2}, ['how-long', 'right-way'])

def g(id, n, where='game'):
    L.number(id, f"Each ■ is one leaf. They touch end to end: {row(n)}  How many leaves long? Tap the number.", n, f"It is {n} leaves long.", where)
def w(id, text, right, where='game'):
    L.one(id, f"{text} Right way to measure?", ["Yes", "No"], right, "End to end, same size, no gaps, no overlaps." , where)
g('k-tut', 2)
g('k-a1', 3); g('k-a2', 5); w('k-a3', "Leaves with spaces between.", 2); w('k-a4', "Leaves touching end to end.", 1)
g('k-b1', 7); g('k-b2', 10); w('k-b3', "Leaves on top of each other.", 2); w('k-b4', "Same-size shells in a row, touching.", 1)
g('k-boss-1', 8); g('k-boss-2', 12); g('k-boss-3', 15); w('k-boss-4', "Big and tiny pebbles mixed.", 2)
g('k-x1', 4, 'bonus:k-bonus'); g('k-x2', 6, 'bonus:k-bonus'); g('k-x3', 9, 'bonus:k-bonus'); g('k-x4', 11, 'bonus:k-bonus')
L.stage('length-1', [('tutorial', ['k-tut']), ('main', ['k-a1', 'k-a2']), ('main', ['k-a3', 'k-a4']), ('boss', ['k-boss-1', 'k-boss-2'])])
L.stage('length-2', [('main', ['k-b1', 'k-b2']), ('main', ['k-b3', 'k-b4']), ('bonus', ('k-bonus', 2)), ('boss', ['k-boss-3', 'k-boss-4'])])

NOTES = {
    "estimatedTimeMinutes": "20 minutes, in one or two short sittings",
    "howToIntroduce": [
        "Read every part of this lesson aloud. Your child is not expected to read it alone.",
        "Gather about 20 small things that are all the same size: paper clips, blocks, pennies or dry pasta tubes. These are the units.",
        "Measure a few things together before the questions. Say the three steps: lay, check, count.",
        "Make the two mistakes on purpose and let your child catch you: leave gaps, then overlap the units. Ask what happens to the number each time.",
        "Always say the number with the unit: \"7 paper clips long\", not just \"7\".",
        "Pick things to measure that are 20 units long or shorter. If the last unit sticks out a little, the closest number is fine.",
        "No rulers, inches or centimeters yet. Those come in Grade 1.",
        "In the questions, each ■ stands for one unit and the units touch. They are shown in groups of five only to make counting easier; the small space between fives is not a gap in the measuring. If a screen reader does not speak each square, lay out the same number of real units for your child to count.",
        "In \"Apply and explain\" your child measures a book, a spoon and a shoe. The app keeps what is typed and does not mark it. Tick each line of the answer key as you see or hear it.",
    ],
    "commonMisconceptions": [
        {"misconception": "Leaving gaps between units.", "coachingPrompt": "Are they all touching? Push them together and see if you need more."},
        {"misconception": "Overlapping units to make them fit.", "coachingPrompt": "Is any one sitting on another? Lay them flat, end to end."},
        {"misconception": "Mixing units of different sizes.", "coachingPrompt": "Are these all the same size? What if I used one giant block and one tiny one?"},
        {"misconception": "Saying only the number, without the unit.", "coachingPrompt": "7 what? Tell me what you measured with."},
        {"misconception": "Starting or stopping in the wrong place, so the row is longer or shorter than the thing.", "coachingPrompt": "Does your row start at this end and stop at that end?"},
    ],
    "checkCoverage": [
        "Each mastery check has 8 questions. Your child passes with no more than 2 wrong. Read each question aloud.",
        "Five questions show a row of units that were laid the right way, as ■ marks with no total printed. Your child counts them and taps how many units long the thing is. Lengths run from 1 to 20.",
        "Three questions tell how someone laid the units and ask whether it was the right way: yes, no because of gaps, no because of overlaps, or no because the units were different sizes. Each answer is right equally often.",
        "The check shows that your child can count a row of units to give a length and can spot the three mistakes. Laying real units end to end, which is what Florida asks for, is for you to see in \"Apply and explain\".",
    ],
}

if __name__ == '__main__':
    print(L.write(sys.argv[1], NOTES, None))
