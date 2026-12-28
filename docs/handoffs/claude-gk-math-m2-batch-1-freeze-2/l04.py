"""Kindergarten Math M2-L04, MA.K.NSO.2.3: python3 l04.py <candidate root>."""
import sys
from gkmath import Lesson, line

L = Lesson(2, 4, 'The Star Path: Finding, Ordering and Comparing Numbers on a Number Line',
           {"skill": 'gk.math.nso.number_line_to_20', "standard": 'MA.K.NSO.2.3', "prerequisites": ['MA.K.NSO.1.4', 'MA.K.NSO.2.1'], "habits": ['MA.K12.MTR.4.1']})
TERMS = ["less than", "equal to", "greater than"]
CAP = [t.capitalize() for t in TERMS]

def term(a, b):
    return TERMS[0] if a < b else TERMS[1] if a == b else TERMS[2]

L.text('goal', 'g-world', "The Star Path is a line of stars, and every star has a number. Cosmo hops along it from 0 to 20. Some numbers have rubbed off! Can you help put them back?")
L.text('goal', 'g-goal', "Goal: I can find numbers from 0 to 20 on a number line. I can put numbers in order and compare them.")
L.items('goal', 'g-before', ["You can count forward and backward within 20.", "You know the words less than, equal to and greater than.", "Have 21 cards or sticky notes and a pen nearby.", "A grown-up reads this lesson aloud with you."])
L.word('g-word1', 'Number line', "A line with marks for numbers in counting order, from left to right.")
L.word('g-word2', 'Order', "To put numbers in a row from least to greatest.")
L.word('g-word3', 'Least', "The smallest number in a group.")
L.word('g-word4', 'Greatest', "The biggest number in a group.")

L.text('teach', 't-head', "Numbers on a Line")
L.items('teach', 't-chart', [
    "Numbers go in counting order from left to right.",
    "A number farther right is greater.",
    "A number farther left is less.",
])
L.text('teach', 't-idea1', "1. This is a number line. Count the marks from left to right: 0, 1, 2, 3, and on to 10. Each hop to the right is one more.", line(0, 10))
L.text('teach', 't-idea2', "2. One number is missing at point B. Count from the left: 0, 1, 2, 3, 4. Then comes 5. Point B is 5.", line(0, 10, ('B', 5), hide=[5]))
L.text('teach', 't-idea3', "3. This number line goes from 10 to 20.", line(10, 20))
L.text('teach', 't-idea4', "4. To compare two numbers, find both on the same number line. 12 is to the left of 17. So 12 is less than 17. And 17 is greater than 12.")
L.text('teach', 't-idea5', "5. If two numbers are at the same mark, they are equal. 8 is equal to 8.")
L.text('teach', 't-idea6', "6. To put numbers in order, find each one on the number line. Then read them from left to right. That is least to greatest.")

L.text('worked', 'w1-intro', "Worked Example 1: What number belongs at point C?", line(10, 20, ('C', 16), hide=[16]))
L.step('w1-s1', "Count from the left: 10, 11, 12, 13, 14, 15.")
L.step('w1-s2', "The next number is 16. Point C is 16.")
L.text('worked', 'w2-intro', "Worked Example 2: Compare 9 and 4. Find both on the number line.", line(0, 10))
L.step('w2-s1', "9 is to the right of 4.")
L.step('w2-s2', "A number farther right is greater. 9 is greater than 4.")
L.text('worked', 'w3-intro', "Worked Example 3: Put 15, 11 and 18 in order from least to greatest.", line(10, 20))
L.step('w3-s1', "Find each number on the line. From left to right you meet 11, then 15, then 18.")
L.step('w3-s2', "In order: 11, 15, 18.")

def span(*numbers):
    """The shortest of the three lines that holds every number."""
    if max(numbers) <= 10:
        return 0, 10
    if min(numbers) >= 10:
        return 10, 20
    return 0, 20

def missing(id, at, where, **more):
    """One label is left off and no point is named: a point's placing sentence, which the screen shows, would give the number."""
    low = 0 if at <= 10 else 10
    L.number(id, f"Look at the number line from {low} to {low + 10}. One number is missing. What number is missing?", at,
             f"Count from the left, starting at {low}. The mark with no number is {at}.", where, figure=line(low, low + 10, hide=[at]), **more)

def compare(id, a, b, where, **more):
    low, high = span(a, b)
    side = "at the same mark as" if a == b else "to the left of" if a < b else "to the right of"
    L.one(id, f"Touch {a} on the number line. Then touch {b}. {a} is ___ {b}.", CAP, TERMS.index(term(a, b)) + 1,
          (f"You touch the same mark two times, so {a} is equal to {b}." if a == b else f"{a} is {side} {b} on the number line, so {a} is {term(a, b)} {b}."), where, figure=line(low, high), **more)

def order(id, numbers, options, where, **more):
    right = ', '.join(map(str, sorted(numbers)))
    low, high = span(*numbers)
    L.one(id, f"Use the number line. Which list puts {', '.join(map(str, numbers[:-1]))} and {numbers[-1]} in order from least to greatest?", options, options.index(right) + 1,
          f"Read them from left to right on the number line: {right}.", where, figure=line(low, high), **more)

missing('gp1', 4, 'guided', hint="Count the marks from the left: 0, 1, 2, and so on.")
compare('gp2', 6, 9, 'guided', hint="Which number is farther to the right?")
order('gp3', [7, 2, 5], ["2, 7, 5", "2, 5, 7", "5, 2, 7"], 'guided', hint="Find each number. Read them from left to right.")

missing('ip1', 8, 'independent')
missing('ip2', 13, 'independent')
missing('ip3', 19, 'independent')
compare('ip4', 3, 1, 'independent')
compare('ip5', 14, 18, 'independent')
compare('ip6', 16, 16, 'independent')
order('ip7', [10, 4, 8], ["10, 4, 8", "4, 8, 10", "8, 10, 4"], 'independent')
order('ip8', [17, 20, 12], ["17, 12, 20", "17, 20, 12", "12, 17, 20"], 'independent')

L.written('ae1', "Make a number line with a grown-up. Write the numbers 0 to 20 on cards or sticky notes and put them in a line on the floor. Close your eyes while a grown-up takes 3 cards away. Say which numbers are missing and put them back. Then a grown-up names 2 numbers. Touch both cards on your line. Say which number is greater and which is less, and tell how the line shows it. Do this 3 times. One time the grown-up names the same number twice. On a screen, a grown-up may type for you. On the printed page, a grown-up may write your words on the lines.",
          ["Puts 0 to 20 in counting order from left to right.", "Names each missing number, counting from the left when needed.", "Touches both numbers on the card line before comparing.",
           "Says which of two numbers is greater and which is less, and it matches the card line.", "Explains by position: the number farther to the right, or farther along, is greater.",
           "For the same number named twice, touches one card twice and says the numbers are equal."],
          "13, 7 and 18 were missing. 15 is greater than 9 because it is farther along the line. 9 is less than 15. 6 and 6 are the same card, so they are equal.", 'apply')
L.written('ext1', "Pick 4 number cards from 0 to 20 without looking. Put them in order from least to greatest. Then put them back in their places on your 0 to 20 line and tell a grown-up how the line shows your order is right. Do it 2 more times. On a screen, a grown-up may type for you. On the printed page, a grown-up may write your numbers on the lines.",
          ["Orders 4 numbers from least to greatest.", "Checks the order against the 0 to 20 card line: left to right on the line is least to greatest."],
          "3, 8, 14, 19. On the line 3 comes first and 19 is last, so it is right.", 'extension')

for at in [1, 2, 3, 5, 6, 7, 9, 11, 12, 14, 15, 16, 17, 18]:
    missing(f'c-missing-{at}', at, 'pool:missing-number')
for a, b in [(2, 7), (9, 5), (4, 4), (0, 6), (10, 3), (11, 15), (19, 13), (17, 17), (12, 20), (18, 14), (8, 13), (16, 7)]:
    compare(f'c-compare-{a}-{b}', a, b, 'pool:compare-on-line')
# The wrong lists change from question to question, so the right list cannot be picked out by which choices share a first,
# middle or last number. In four questions another choice ends with the same (greatest) number as the right list.
ORDER = [([5, 1, 9], ["1, 9, 5", "1, 5, 9", "9, 1, 5"]), ([8, 3, 6], ["3, 6, 8", "6, 8, 3", "6, 3, 8"]), ([4, 10, 0], ["4, 0, 10", "0, 10, 4", "0, 4, 10"]),
         ([13, 19, 11], ["19, 11, 13", "11, 13, 19", "13, 19, 11"]), ([20, 14, 16], ["14, 16, 20", "20, 16, 14", "16, 20, 14"]), ([18, 12, 15], ["18, 12, 15", "15, 12, 18", "12, 15, 18"]),
         ([6, 15, 9], ["6, 15, 9", "6, 9, 15", "9, 6, 15"]), ([17, 2, 11], ["2, 11, 17", "2, 17, 11", "17, 11, 2"])]
for numbers, options in ORDER:
    order(f"c-order-{'-'.join(map(str, numbers))}", numbers, options, 'pool:order')
L.check({"missing-number": 3, "compare-on-line": 3, "order": 2}, {"missing-number": 2, "compare-on-line": 1, "order": 1}, ['missing-number', 'compare-on-line', 'order'])

def g_miss(id, a, where='game'):
    L.number(id, f"Star Path: {a - 1}, ___, {a + 1}. Tap the missing number.", a, f"Between {a - 1} and {a + 1} comes {a}.", where)
def g_cmp(id, a, b, where='game'):
    L.one(id, f"On the Star Path, {a} is ___ {b}.", CAP, TERMS.index(term(a, b)) + 1, f"{a} is {term(a, b)} {b}.", where)
g_miss('k-tut', 3)
g_miss('k-a1', 6); g_cmp('k-a2', 2, 8); g_miss('k-a3', 9); g_cmp('k-a4', 7, 4)
g_miss('k-b1', 12); g_cmp('k-b2', 15, 15); g_miss('k-b3', 17); g_cmp('k-b4', 11, 19)
L.one('k-boss-1', "Which list goes from least to greatest?", ["3, 6, 9", "9, 6, 3", "3, 9, 6"], 1, "From left to right on the number line: 3, 6, 9.", 'game')
g_miss('k-boss-2', 19)
L.one('k-boss-3', "Which list goes from least to greatest?", ["12, 18, 14", "18, 14, 12", "12, 14, 18"], 3, "From left to right on the number line: 12, 14, 18.", 'game')
g_cmp('k-boss-4', 20, 16)
for id, a in [('k-x1', 5), ('k-x2', 10), ('k-x3', 14), ('k-x4', 8)]:
    g_miss(id, a, 'bonus:k-bonus')
L.stage('path-1', [('tutorial', ['k-tut']), ('main', ['k-a1', 'k-a2']), ('main', ['k-a3', 'k-a4']), ('boss', ['k-boss-1', 'k-boss-2'])])
L.stage('path-2', [('main', ['k-b1', 'k-b2']), ('main', ['k-b3', 'k-b4']), ('bonus', ('k-bonus', 2)), ('boss', ['k-boss-3', 'k-boss-4'])])

NOTES = {
    "estimatedTimeMinutes": "15 to 20 minutes, in one or two short sittings",
    "howToIntroduce": [
        "Read every part of this lesson aloud. Your child is not expected to read it alone.",
        "Make a number line your child can walk on or touch: cards on the floor, chalk outside, or a ruler. Hop along it and count.",
        "Always count from left to right. To find a missing number, count along from the start of the line or from a number your child knows.",
        "To compare, find both numbers on the same line. The one farther right is greater. Use full sentences: \"12 is less than 17.\"",
        "Florida's standard asks for the words only. The symbols <, > and = for comparing are not used in Kindergarten, and this lesson does not show them.",
        "In \"Apply and explain\" your child builds and uses a number line. The app keeps what is typed and does not mark it. Tick each line of the answer key as you see or hear it.",
    ],
    "commonMisconceptions": [
        {"misconception": "Counting the marks starting from 1 when the line starts at 0 or 10.", "coachingPrompt": "What number is written at the very first mark? Start there."},
        {"misconception": "Mixing up less than and greater than.", "coachingPrompt": "Which one is farther to the right? That one is greater."},
        {"misconception": "Ordering by the last numeral, such as putting 12 before 9.", "coachingPrompt": "Find both on the number line. Which do you reach first?"},
        {"misconception": "Reading the list from greatest to least.", "coachingPrompt": "Least means smallest. Which number is farthest left?"},
    ],
    "checkCoverage": [
        "Each mastery check has 8 questions. Your child passes with no more than 2 wrong. Read each question aloud.",
        "Three questions show a number line from 0 to 10 or 10 to 20 with one number missing. Your child types the missing number.",
        "Three questions ask your child to touch two numbers on a number line and pick less than, equal to or greater than. Have your child really touch both marks. For two equal numbers the same mark is touched twice.",
        "Two questions ask which list puts three numbers in order from least to greatest. The wrong lists change from question to question, and some end with the same number as the right list.",
        "In the comparing pool of 12, less than and greater than are each right 5 times and equal to 2 times.",
        "Putting numbers on a line by hand is for you to see in \"Apply and explain\".",
    ],
}

if __name__ == '__main__':
    print(L.write(sys.argv[1], NOTES, None))
