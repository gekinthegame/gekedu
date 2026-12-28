"""Grade 1 Math M1-L05, MA.1.NSO.1.4: python3 l05.py <candidate root>."""
import sys
from g1math import Lesson, line, places, put, trio

L = Lesson(1, 5, 'Grove Number Line: Plotting, Ordering and Comparing to 100',
           {"skill": 'g1.math.nso.order_compare_to_100', "standard": 'MA.1.NSO.1.4', "prerequisites": ['MA.1.NSO.1.3'], "habits": ['MA.K12.MTR.3.1']})

L.text('goal', 'g-world', "The monsters of Giggle Grove are having a berry contest. Bramble lines up the baskets on a number line and needs to know which basket has more, which has less, and how to put them in order.")
L.text('goal', 'g-goal', "Goal: I can plot, order and compare numbers up to 100 using words and the symbols <, > and =.")
L.items('goal', 'g-before', ["You can show a number as tens and ones.", "A grown-up reads this lesson aloud with you."])
L.word('g-word1', 'Greater than', "More than. The symbol is >. 52 > 25 means 52 is greater than 25.")
L.word('g-word2', 'Less than', "Fewer than. The symbol is <. 25 < 52 means 25 is less than 52.")
L.word('g-word3', 'Equal to', "The same amount. The symbol is =.")
L.word('g-word4', 'Between', "In the middle of two numbers. 47 is between 40 and 50.")

L.text('teach', 't-head', "How Bramble Compares")
L.items('teach', 't-chart', ["Compare the tens first.", "If the tens are the same, compare the ones.",
                             "The open side of < or > faces the greater number."])
L.text('teach', 't-idea1', "1. On a number line, numbers get greater as you move right. A number to the right is greater.", line(40, 50, ('P', 47)))
L.text('teach', 't-idea2', "2. To plot a number, find the tens it is between, then count the ones. 47 is 7 marks right of 40.")
L.text('teach', 't-idea3', "3. To compare 63 and 58, look at the tens: 6 tens is more than 5 tens, so 63 is greater. 63 > 58.")
L.text('teach', 't-idea4', "4. To compare 34 and 38, the tens are the same, so look at the ones: 4 ones is less than 8 ones. 34 < 38.")
L.text('teach', 't-idea5', "5. Read the symbols from left to right. 34 < 38 is read thirty-four is less than thirty-eight.")
L.text('teach', 't-idea6', "6. To order numbers from least to greatest, find the least first, then the next, then the greatest: 35, 58, 72.")

L.text('worked', 'w1-intro', "Worked Example 1: Compare 71 and 17.")
L.step('w1-s1', "71 has 7 tens. 17 has 1 ten.")
L.step('w1-s2', "7 tens is more, so 71 is greater than 17. 71 > 17.")
L.text('worked', 'w2-intro', "Worked Example 2: Put 46, 64 and 40 in order from least to greatest.")
L.step('w2-s1', "64 has the most tens, so it is greatest.")
L.step('w2-s2', "46 and 40 both have 4 tens. 0 ones is less than 6 ones, so 40 is least.")
L.step('w2-s3', "In order: 40, 46, 64.")
L.text('worked', 'w3-intro', "Worked Example 3: Which number is plotted at point B?", line(80, 90, ('B', 83), hide=(81, 82, 83, 84, 85, 86, 87, 88, 89)))
L.step('w3-s1', "Point B is 3 marks right of 80.")
L.step('w3-s2', "80 and 3 more is 83.")

L.one('gp1', "Which symbol makes this true? 54 ? 45", ['>', '<', '='], 1, "5 tens is more than 4 tens, so 54 > 45.", 'guided', hint="Compare the tens first.")
L.number('gp2', "What number is between 29 and 31?", 30, "Counting on: 29, 30, 31. 30 is between them.", 'guided', hint="Count on from 29.")
L.one('gp3', "Which list is in order from least to greatest?", ['18, 81, 50', '18, 50, 81', '81, 50, 18'], 2, "18 is least, then 50, then 81.", 'guided', hint="Find the least number first.")

L.one('ip1', "Which symbol makes this true? 36 ? 39", ['>', '=', '<'], 3, "Same tens. 6 ones is less than 9 ones, so 36 < 39.", 'independent')
L.one('ip2', "Which symbol makes this true? 70 ? 70", ['=', '<', '>'], 1, "They are the same number, so 70 = 70.", 'independent')
L.one('ip3', "Which number is greater than 62?", [59, 26, 65], 3, "65 has 6 tens like 62 but more ones, so 65 > 62.", 'independent')
L.number('ip4', "What number is between 77 and 79?", 78, "77, 78, 79. 78 is between them.", 'independent')
L.number('ip5', "Point C on a number line from 20 to 30 is 6 marks right of 20. What number is at point C?", 26, "20 and 6 more is 26.", 'independent', figure=line(20, 30, ('C', 26), hide=(21, 22, 23, 24, 25, 26, 27, 28, 29)))
L.one('ip6', "Which list is in order from least to greatest?", ['92, 29, 61', '29, 92, 61', '29, 61, 92'], 3, "29 is least, then 61, then 92.", 'independent')
L.one('ip7', "Bramble says 48 is less than 84. Is Bramble right?", ['Yes, 4 tens is less than 8 tens', 'No, they have the same digits', 'No, 8 ones is more than 4 ones'], 1,
      "Compare the tens: 4 tens is less than 8 tens, so 48 < 84.", 'independent')
L.one('ip8', "Which number is less than 15?", [51, 12, 19], 2, "12 has 1 ten like 15 but fewer ones, so 12 < 15.", 'independent')

L.written('ae1', "Draw a number line from 0 to 100 marked by tens: 0, 10, 20 and on to 100. A grown-up says three numbers. Plot a dot for each one in about the right place. Then write the three numbers in order from least to greatest, and write one comparison with <, > or = and read it out loud. On a screen, a grown-up may type for you. On the printed page, use the lines.",
          ["Marks the tens 0 to 100 in order with even spacing.", "Plots each number between the right tens and closer to the nearer ten.",
           "Writes the three numbers from least to greatest.", "Writes a true comparison with the open side of the symbol toward the greater number.", "Reads the comparison aloud with the words less than, greater than or equal to."],
          "Numbers 63, 27, 45. Dots: 27 between 20 and 30, near 30. Order: 27, 45, 63. 63 > 45, sixty-three is greater than forty-five.", 'apply')
L.written('ext1', "Write all the numbers that are greater than 86 and less than 92. Tell how you know you found them all. On a screen, a grown-up may type for you.",
          ["Lists 87, 88, 89, 90, 91.", "Explains by counting on from 86 and stopping before 92."],
          "87, 88, 89, 90, 91. I counted on from 86 and stopped before 92.", 'extension')

# Check pools: no hints, never a worksheet pair.
# Which symbol: each symbol is right three times, at each place once; some pairs differ in tens, some only in ones, some
# use the same digits.
PAIRS = [(47, 74), (93, 39), (55, 55), (62, 68), (81, 18), (40, 40), (25, 52), (99, 90), (13, 13)]
SYMS = ['<', '>', '=']
for i, (a, b) in enumerate(PAIRS):
    right = '<' if a < b else '>' if a > b else '='
    place = [1, 2, 3, 2, 3, 1, 3, 1, 2][i]
    wrongs = [s for s in SYMS if s != right]
    if i % 2:
        wrongs.reverse()
    why = (f"They are the same number, so {a} = {b}." if a == b else
           f"{'Same tens. ' if a // 10 == b // 10 else ''}{a} is {'less' if a < b else 'greater'} than {b}, so {a} {right} {b}.")
    L.one(f'c-sym-{a}-{b}', f"Which symbol makes this true? {a} ? {b}", put(right, wrongs, place), place, why, 'pool:which-symbol')
BETWEEN = [(43, 45), (58, 60), (89, 91), (14, 16), (66, 68), (98, 100), (35, 37), (19, 21)]
for a, b in BETWEEN:
    L.number(f'c-btw-{a}', f"What number is between {a} and {b}?", a + 1, f"Counting on: {a}, {a + 1}, {b}.", 'pool:between')
# Order: the right list's place rotates, and three patterns of wrong lists take turns, so that no single position
# (first, middle or last number) marks the list in order: some wrong lists start with the least number or end with the
# greatest, so only a list right at both ends and in the middle is in order.
ORDERS = [(24, 42, 70), (15, 51, 55), (36, 63, 80), (9, 90, 99), (47, 74, 77), (28, 82, 85), (11, 31, 13), (56, 65, 60), (33, 38, 83)]
for i, ((a, b, c), place) in enumerate(zip(ORDERS, places(len(ORDERS), 3, 51))):
    least, mid, most = sorted((a, b, c))
    right = f'{least}, {mid}, {most}'
    l, m, h = least, mid, most
    wrongs = [[(l, h, m), (m, l, h)], [(m, l, h), (h, m, l)], [(l, h, m), (m, h, l)]][i % 3]
    wrongs = [', '.join(map(str, w)) for w in wrongs]
    if place % 2:
        wrongs.reverse()
    L.one(f'c-order-{least}-{most}', "Which list is in order from least to greatest?", put(right, wrongs, place), place,
          f"{least} is least, then {mid}, then {most}.", 'pool:order')
L.check({"which-symbol": 3, "between": 3, "order": 2}, {"which-symbol": 2, "between": 2, "order": 1}, ['which-symbol', 'between', 'order'])

# Game practice (Freeze 2, Ace #3912): 12 choose-one items with pairs and lists used nowhere else in the lesson.
P_SYM = [(28, 82), (64, 61), (77, 77), (91, 19)]
P_BTW = [(52, 54), (69, 71), (39, 41), (85, 87)]
P_ORD = [(17, 71, 40), (26, 62, 59), (48, 84, 80), (12, 21, 30)]
spots = places(12, 3, 'm1-l05-play')
n = 0
for a, b in P_SYM:
    right = '<' if a < b else '>' if a > b else '='
    L.one(f'play-m1-l05-{n + 1:02d}', f"Which symbol makes this true? {a} ? {b}", put(right, [s for s in SYMS if s != right], spots[n]), spots[n],
          f"{a} {right} {b}.", 'practice:which-symbol')
    n += 1
for a, b in P_BTW:
    L.one(f'play-m1-l05-{n + 1:02d}', f"What number is between {a} and {b}?", [str(x) for x in put(a + 1, [a - 1, b + 1], spots[n])], spots[n],
          f"{a}, {a + 1}, {b}.", 'practice:between')
    n += 1
for a, b, c in P_ORD:
    l, m, h = sorted((a, b, c))
    L.one(f'play-m1-l05-{n + 1:02d}', "Which list is in order from least to greatest?",
          put(f'{l}, {m}, {h}', [f'{l}, {h}, {m}', f'{h}, {m}, {l}'], spots[n]), spots[n], f"{l} is least, then {m}, then {h}.", 'practice:order')
    n += 1

NOTES = {
    "estimatedTimeMinutes": "20 to 25 minutes",
    "howToIntroduce": [
        "Read every part of this lesson aloud. Your child is not expected to read it alone, including the symbols.",
        "Draw a number line or use a 120 chart. Show that numbers grow as you move right.",
        "Compare tens first with ten-sticks, then ones. Say the comparison in words before writing the symbol.",
        "Read every comparison from left to right: 34 < 38 is thirty-four is less than thirty-eight.",
        "In \"Apply and explain\" your child draws a number line, plots three numbers you say, orders them and writes a comparison. The app keeps what is typed and does not mark it. Tick each line of the answer key as you see it.",
    ],
    "commonMisconceptions": [
        {"misconception": "Comparing the ones first, such as saying 29 > 41 because 9 > 1.", "coachingPrompt": "Which digit tells the tens? Compare the tens first."},
        {"misconception": "Turning the symbol the wrong way.", "coachingPrompt": "Which number is greater? The open side faces it."},
        {"misconception": "Reading 34 < 38 from right to left.", "coachingPrompt": "Start with the first number: thirty-four is ... than thirty-eight."},
        {"misconception": "Plotting by counting tens marks as ones.", "coachingPrompt": "Find the two tens it is between first. Then count the ones."},
    ],
    "checkCoverage": [
        "Each mastery check has 8 questions; your child passes with no more than 2 wrong. Each review check has 5 questions; your child passes with no more than 1 wrong. Read each question and symbol aloud.",
        "Three questions ask which symbol, <, > or =, makes a comparison true. Each symbol is right equally often.",
        "Three questions ask for the number between two numbers, such as between 43 and 45.",
        "Two questions ask which list of three numbers is in order from least to greatest.",
        "Plotting numbers on a number line you draw together is in \"Apply and explain\" and is for you to watch.",
    ],
}

if __name__ == '__main__':
    print(L.write(sys.argv[1], NOTES, None))
