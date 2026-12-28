"""Grade 1 Math M4-L02, MA.1.M.1.1: python3 l02.py <candidate root>."""
import sys
from g1math import Lesson, line, places, put

L = Lesson(4, 2, "Builder's Ruler: Estimating and Measuring in Inches and Centimeters",
           {"skill": 'g1.math.m.estimate_measure_length', "standard": 'MA.1.M.1.1', "prerequisites": ['MA.1.M.1.2'], "habits": ['MA.K12.MTR.6.1']})

L.text('goal', 'g-world', "Rowan cuts boards, ropes and cloth for the castle. A good builder makes a smart guess first, then measures with a ruler to be sure.")
L.text('goal', 'g-goal', "Goal: I can estimate how many inches long something is, and measure it to the nearest inch or centimeter with a ruler that starts at 0.")
L.items('goal', 'g-before', ["You can compare lengths.", "Have a ruler with inches and centimeters if you can.", "A grown-up reads this lesson aloud with you."])
L.word('g-word1', 'Inch', "A unit of length. A bottle cap is about 1 inch across.")
L.word('g-word2', 'Centimeter', "A smaller unit of length. Your little fingernail is about 1 centimeter wide.")
L.word('g-word3', 'Estimate', "A smart guess about how long something is, before you measure.")
L.word('g-word4', 'Ruler', "A tool with marks spaced the same distance apart, starting at 0.")

L.text('teach', 't-head', "Rowan's Ruler Rules")
L.items('teach', 't-chart', ["Line up one end of the object with the 0 mark.", "Look at the mark where the other end is. That number is the length.",
                             "If the end is between two marks, choose the mark it is closer to.", "Say the unit: inches or centimeters."])
L.text('teach', 't-idea1', "1. The marks on a ruler are spaced the same distance apart, with no gaps. Each space from one mark to the next is 1 unit.")
L.text('teach', 't-idea2', "2. Start at 0, not at 1. If a nail starts at 0 and ends at the 3 mark, it covers 3 spaces, so it is 3 inches long.", line(0, 6))
L.text('teach', 't-idea3', "3. If something does not start at 0, count the spaces. A strap from the 2 mark to the 7 mark covers 5 spaces: 5 inches.")
L.text('teach', 't-idea4', "4. Nearest inch: if the end is a little past the 4 mark and far from the 5 mark, say about 4 inches.")
L.text('teach', 't-idea5', "5. Estimate first. Think of something you know: a bottle cap is about 1 inch, so a spoon that is about 6 bottle caps long is about 6 inches.")
L.text('teach', 't-idea6', "6. A centimeter is smaller than an inch, so the same object has more centimeters than inches.")

L.text('worked', 'w1-intro', "Worked Example 1: A brush lies along a ruler. One end is at the 0 mark and the other end is at the 7 mark.")
L.step('w1-s1', "The brush covers the spaces from 0 to 7.")
L.step('w1-s2', "It is 7 inches long.")
L.text('worked', 'w2-intro', "Worked Example 2: A ribbon goes from the 3 mark to the 9 mark on a centimeter ruler.")
L.step('w2-s1', "Count the spaces: 3 to 4, 4 to 5, and so on to 9. That is 6 spaces.")
L.step('w2-s2', "The ribbon is 6 centimeters long.")

# Each object and each pair of marks is used in one part only: teaching, the worksheet, the checks and the game practice.
L.number('gp1', "A chalk stick lies along a ruler. One end is at 0. The other end is at point P. How many inches long is the chalk?", 4,
         "It covers the spaces from 0 to 4, so it is 4 inches long.", 'guided', hint="Start at 0 and count the spaces to point P.", figure=line(0, 8, point=('P', 4)))
L.number('gp2', "A twig goes from the 2 mark to the 8 mark on an inch ruler. How many inches long is it?", 6, "From 2 to 8 is 6 spaces: 6 inches.", 'guided',
         hint="Count the spaces, not the marks.")
L.one('gp3', "About how many inches long is a new crayon?", ['about 1 inch', 'about 4 inches', 'about 40 inches'], 2,
      "A new crayon is about 4 bottle caps long: about 4 inches.", 'guided', hint="Think of bottle caps lined up along it.")
L.number('ip1', "A feather goes from the 5 mark to the 12 mark on a centimeter ruler. How many centimeters long is it?", 7, "From 5 to 12 is 7 spaces: 7 centimeters.", 'independent')
L.number('ip2', "A leaf lies along a ruler. One end is at 0. The other end is at point R. How many centimeters long is the leaf?", 9,
         "It covers the spaces from 0 to 9: 9 centimeters.", 'independent', figure=line(0, 12, point=('R', 9)))
L.number('ip3', "Ben puts one end of a pencil at the 1 mark, not the 0 mark. The other end is at the 8 mark. How many inches long is the pencil?", 7,
         "From 1 to 8 is 7 spaces: 7 inches. Starting at 1 means you cannot just read the end mark.", 'independent')
L.one('ip4', "One end of a bead is at the 0 mark on an inch ruler. The other end is a little past the 3 mark and far from the 4 mark. About how long is the bead, to the nearest inch?",
      ['about 3 inches', 'about 4 inches', 'about 2 inches'], 1, "It starts at 0 and ends closer to 3 than to 4, so it is about 3 inches long.", 'independent')
L.one('ip5', "About how many inches long is a toothbrush?", ['about 70 inches', 'about 1 inch', 'about 7 inches'], 3,
      "A toothbrush is about 7 bottle caps long: about 7 inches.", 'independent')
L.one('ip6', "A spoon is measured in inches and in centimeters. Which number is bigger?", ['the number of inches', 'the number of centimeters', 'They are the same'], 2,
      "A centimeter is smaller than an inch, so it takes more centimeters.", 'independent')
L.number('ip7', "A string goes from the 4 mark to the 10 mark on an inch ruler. How many inches long is it?", 6, "From 4 to 10 is 6 spaces: 6 inches.", 'independent')
L.one('ip8', "Where should one end of an object be when you measure with a ruler?", ['at the 0 mark', 'at the 1 mark', 'anywhere on the ruler'], 1,
      "Start at 0, so the end mark tells the length.", 'independent')

L.written('ae1', "Choose three small things at home, such as a spoon, a crayon and a shoe. For each one, first estimate its length in inches and say your estimate. Then measure it with a ruler, lining up one end with 0, to the nearest inch. Measure one of them in centimeters too. Tell how close each estimate was. On a screen, a grown-up may type for you. On the printed page, write each estimate and each measurement.",
          ["Gives a reasonable estimate in inches before measuring each thing.", "Lines up one end with the 0 mark.",
           "Reads each length to the nearest inch, with the unit.", "Measures one thing in centimeters and gets a bigger number than in inches."],
          "Spoon: guess 5, measured 6 inches, 15 centimeters. Crayon: guess 3, measured 4 inches. Shoe: guess 8, measured 7 inches.", 'apply')
L.written('ext1', "Rowan says a board is 9 long. Why does he need to say inches or centimeters too? On a screen, a grown-up may type for you.",
          ["Says 9 inches and 9 centimeters are different lengths.", "Explains that an inch is longer than a centimeter, so the unit tells how long it really is."],
          "9 inches is much longer than 9 centimeters, because an inch is bigger. Without the unit we don't know how long it is.", 'extension')

# Measuring: mostly from one mark to another, so the length is not a number in the question; two start at 0 and two at
# the 1 mark. The answer is a number of spaces.
MEASURE = [("A rope goes from the 3 mark to the 11 mark on an inch ruler. How many inches long is it?", 8),
           ("A strap goes from the 5 mark to the 9 mark on an inch ruler. How many inches long is it?", 4),
           ("A nail goes from the 2 mark to the 5 mark on an inch ruler. How many inches long is it?", 3),
           ("A ribbon goes from the 4 mark to the 13 mark on a centimeter ruler. How many centimeters long is it?", 9),
           ("A key goes from the 6 mark to the 13 mark on a centimeter ruler. How many centimeters long is it?", 7),
           ("Sam puts one end of a stick at the 1 mark. The other end is at the 9 mark. How many inches long is the stick?", 8),
           ("Ana puts one end of a pen at the 1 mark. The other end is at the 7 mark. How many centimeters long is the pen?", 6),
           ("A comb lies along an inch ruler. One end is at the 0 mark and the other end is at the 6 mark. How many inches long is the comb?", 6),
           ("A bead lies along a centimeter ruler. One end is at the 0 mark and the other end is at the 2 mark. How many centimeters long is the bead?", 2),
           ("A bolt's end is a little past the 5 mark on an inch ruler, and far from the 6 mark. The other end is at 0. About how many inches long is it?", 5)]
for i, (prompt, ans) in enumerate(MEASURE, 1):
    L.number(f'c-measure-{i:02d}', prompt, ans, f"Count the spaces: {ans}.", 'pool:measure')

# Reasonable estimates in inches: the right estimate is the smallest, middle and largest choice three times each.
EST = [("a house key", 2, [20, 12]), ("a new pencil", 7, [1, 70]), ("a classroom door, from top to bottom", 80, [8, 20]),
       ("a sheet of printer paper, the long side", 11, [1, 110]), ("a child's shoe", 7, [1, 3]), ("an eraser", 2, [12, 22]),
       ("a soup spoon", 6, [1, 60]), ("a grown-up's bed, from end to end", 80, [8, 18]), ("a paper clip", 1, [10, 21])]
spots = places(len(EST), 3, 'm4-l02-est')
for i, ((thing, right, wrongs), at) in enumerate(zip(EST, spots), 1):
    labels = [f"about {v} inch{'' if v == 1 else 'es'}" for v in put(right, wrongs, at)]
    L.one(f'c-est-{i:02d}', f"About how many inches long is {thing}?", labels, at, f"{thing.capitalize()} is about {right} inch{'' if right == 1 else 'es'} long.", 'pool:estimate')
L.check({"measure": 4, "estimate": 4}, {"measure": 3, "estimate": 2}, ['measure', 'estimate'])

PLAY = [("A flag goes from the 2 mark to the 9 mark on an inch ruler. How many inches long is it?", 7, [6, 9], 'measure'),
        ("A wire goes from the 5 mark to the 8 mark on an inch ruler. How many inches long is it?", 3, [8, 4], 'measure'),
        ("A belt goes from the 3 mark to the 13 mark on a centimeter ruler. How many centimeters long is it?", 10, [13, 9], 'measure'),
        ("Kai puts one end of a straw at the 1 mark. The other end is at the 6 mark. How many inches long is the straw?", 5, [6, 7], 'measure'),
        ("A shell goes from the 6 mark to the 11 mark on a centimeter ruler. How many centimeters long is it?", 5, [11, 6], 'measure'),
        ("A cork's end is a little past the 2 mark on an inch ruler, and far from the 3 mark. The other end is at 0. About how many inches long is it?", 2, [3, 1], 'measure'),
        ("About how many inches long is a fork?", 7, [70, 1], 'estimate'),
        ("About how many inches long is a dinner plate, across?", 10, [1, 100], 'estimate'),
        ("About how many inches long is a crayon box?", 4, [40, 14], 'estimate'),
        ("About how many inches long is a sticky note?", 3, [30, 13], 'estimate'),
        ("About how many inches long is a slice of bread?", 4, [40, 1], 'estimate'),
        ("About how many inches tall is a kitchen table?", 30, [3, 300], 'estimate')]
spots = places(len(PLAY), 3, 'm4-l02-play')
for n, ((prompt, right, wrongs, pool), at) in enumerate(zip(PLAY, spots), 1):
    unit = 'centimeters' if 'centimeter' in prompt else 'inches'
    labels = [str(v) if pool == 'measure' else f"about {v} inch{'' if v == 1 else 'es'}" for v in put(right, wrongs, at)]
    L.one(f'play-m4-l02-{n:02d}', prompt, labels, at, f"The answer is {right} {unit}.", f'practice:{pool}')

NOTES = {
    "estimatedTimeMinutes": "20 to 25 minutes",
    "howToIntroduce": [
        "Read every part of this lesson aloud. Your child is not expected to read it alone.",
        "Use a real ruler. Point out the 0 mark (on some rulers it is the very edge) and that the spaces between marks are all the same.",
        "Practise lining up one end at 0 before reading the other end.",
        "Before measuring, ask for an estimate. A bottle cap is about 1 inch across; a little fingernail is about 1 centimeter wide.",
        "If the end falls between marks, ask which mark it is closer to.",
        "In \"Apply and explain\" your child estimates and measures real things. The app keeps what is typed and does not mark it. Tick each line of the answer key as you see it.",
    ],
    "commonMisconceptions": [
        {"misconception": "Starting at the 1 mark instead of 0, or reading the end mark when the object does not start at 0.", "coachingPrompt": "Where does the object start? Count the spaces it covers."},
        {"misconception": "Counting the marks instead of the spaces between them.", "coachingPrompt": "From 2 to 3 is one space. Count the jumps, not the lines."},
        {"misconception": "Giving an estimate that cannot be true, such as a pencil 70 inches long.", "coachingPrompt": "Picture bottle caps lined up along it. How many would fit?"},
    ],
    "checkCoverage": [
        "Each mastery check has 8 questions; your child passes with no more than 2 wrong. Each review check has 5 questions; your child passes with no more than 1 wrong. Read each question aloud.",
        "Half the questions find a length on an inch or centimeter ruler, some starting at 0 and most starting at another mark. Half choose a reasonable estimate in inches for a familiar object.",
        "The worksheet, the checks and any game practice use different objects and marks.",
        "Estimating and measuring real things with a ruler is in \"Apply and explain\" and is for you to watch.",
    ],
}

if __name__ == '__main__':
    print(L.write(sys.argv[1], NOTES, None))
