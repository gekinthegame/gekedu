"""Grade 1 Math M2-L03, MA.1.AR.1.1: python3 l03.py <candidate root>."""
import sys
from g1math import Lesson, places, put

L = Lesson(2, 3, 'Make a Ten Mission: Adding Three Numbers',
           {"skill": 'g1.math.ar.add_three_numbers', "standard": 'MA.1.AR.1.1', "prerequisites": ['MA.1.NSO.2.2'], "habits": ['MA.K12.MTR.5.1']})

L.text('goal', 'g-world', "Nova gathers supplies from three different spots on the Skybridge. To find the total fast, Nova looks for two numbers that make 10 and adds those first.")
L.text('goal', 'g-goal', "Goal: I can add three numbers by choosing which two to add first, especially two that make a ten.")
L.items('goal', 'g-before', ["You can add two numbers with sums to 20.", "You know the pairs that make 10.", "A grown-up reads this lesson aloud with you."])
L.word('g-word1', 'Addend', "A number being added. In 4 + 5 + 6, the addends are 4, 5 and 6.")
L.word('g-word2', 'Any order', "You can add numbers in any order and the sum stays the same.")

L.text('teach', 't-head', "Nova's Three-Number Trick")
L.items('teach', 't-chart', ["Look for two numbers that make 10.", "Add those first.", "Then add the last number to 10."])
L.text('teach', 't-idea1', "1. You can add in any order. 8 + 7 + 2 is the same as 8 + 2 + 7.")
L.text('teach', 't-idea2', "2. You can choose which two to add first. In 8 + 7 + 2, add 8 + 2 first to make 10. Then 10 + 7 = 17.")
L.text('teach', 't-idea3', "3. If no two numbers make 10, look for a double or add the two smallest first. 3 + 4 + 4: 4 + 4 = 8, then 8 + 3 = 11.")
L.text('teach', 't-idea4', "4. Adding 10 and a number is easy: 10 + 6 is 16.")
L.text('teach', 't-idea5', "5. The sums in this lesson stay at 20 or less.")

L.text('worked', 'w1-intro', "Worked Example 1: 4 + 5 + 6.")
L.step('w1-s1', "4 and 6 make 10. Add those first.")
L.step('w1-s2', "10 + 5 = 15.")
L.text('worked', 'w2-intro', "Worked Example 2: 9 + 3 + 1.")
L.step('w2-s1', "9 and 1 make 10.")
L.step('w2-s2', "10 + 3 = 13.")
L.text('worked', 'w3-intro', "Worked Example 3: 2 + 5 + 5.")
L.step('w3-s1', "5 + 5 is a double and makes 10.")
L.step('w3-s2', "10 + 2 = 12.")

L.number('gp1', "Nova adds 7 + 6 + 3. What is the sum?", 16, "7 and 3 make 10. 10 + 6 = 16.", 'guided', hint="Which two numbers make 10?")
L.number('gp2', "What is 1 + 8 + 9?", 18, "1 and 9 make 10. 10 + 8 = 18.", 'guided', hint="Find the pair that makes 10.")
L.one('gp3', "Which two numbers would you add first to make a ten in 2 + 6 + 8?", ['2 and 8', '2 and 6', '6 and 8'], 1,
      "2 and 8 make 10. Then 10 + 6 = 16.", 'guided', hint="Which pair makes 10?")
L.number('ip1', "What is 6 + 5 + 4?", 15, "6 and 4 make 10. 10 + 5 = 15.", 'independent')
L.number('ip2', "What is 3 + 9 + 7?", 19, "3 and 7 make 10. 10 + 9 = 19.", 'independent')
L.number('ip3', "What is 5 + 2 + 5?", 12, "5 and 5 make 10. 10 + 2 = 12.", 'independent')
L.number('ip4', "What is 8 + 4 + 2?", 14, "8 and 2 make 10. 10 + 4 = 14.", 'independent')
L.number('ip5', "What is 2 + 3 + 3?", 8, "3 + 3 = 6, then 6 + 2 = 8.", 'independent')
L.number('ip6', "Nova finds 1 cape, 6 masks and 9 boots. How many things in all?", 16, "1 and 9 make 10. 10 + 6 = 16.", 'independent')
L.one('ip7', "Which has the same sum as 7 + 5 + 3?", ['7 + 3 + 5', '7 + 5 + 4', '5 + 3 + 3'], 1, "The same three numbers in a different order have the same sum.", 'independent')
L.one('ip8', "Which two numbers make a ten in 4 + 7 + 3?", ['4 and 3', '7 and 4', '7 and 3'], 3, "7 and 3 make 10. Then 10 + 4 = 14.", 'independent')

L.written('ae1', "Roll or pick three number cards from 1 to 9 (a grown-up can help). Write the three numbers as an addition. Look for two that make 10, or a double, and add those first. Show your steps with objects or a drawing, then tell the sum. Do it twice. On a screen, a grown-up may type for you. On the printed page, write both additions and sums.",
          ["Writes each set of three numbers as an addition.", "Chooses a helpful pair to add first (a ten, a double, or the two smallest) and says why.",
           "Finds each sum correctly (sums within 20; a grown-up can swap a card if the sum is over 20).", "Shows the steps with objects or a drawing."],
          "6 + 3 + 4: 6 and 4 make 10, then 10 + 3 = 13. 5 + 5 + 7: 5 + 5 = 10, then 17.", 'apply')
L.written('ext1', "Nova says 9 + 6 + 1 and 9 + 1 + 6 have different sums. Is Nova right? Tell how you know. On a screen, a grown-up may type for you.",
          ["Says no; both are 16.", "Explains that adding the same numbers in any order gives the same sum."],
          "No. Both are 16. The numbers are the same, just in a different order.", 'extension')

# Check pools: no worksheet triple, and each triple uses a different ten pair or double.
SUMS = [(3, 8, 7), (6, 9, 4), (2, 8, 8), (5, 6, 5), (4, 3, 6), (8, 5, 2), (1, 4, 9), (7, 2, 3), (9, 5, 1), (6, 1, 4), (3, 3, 7), (2, 9, 2)]
for a, b, c in SUMS:
    tot = a + b + c
    pair = next(((x, y) for x, y in ((a, b), (a, c), (b, c)) if x + y == 10), None)
    why = f"{pair[0]} and {pair[1]} make 10. 10 + {tot - 10} = {tot}." if pair else f"Add two first, then the third: {tot}."
    L.number(f'c-sum-{a}-{b}-{c}', f"What is {a} + {b} + {c}?", tot, why, 'pool:three-addends')
def lab(p):
    return f'{p[0]} and {p[1]}'


# Which pair makes a ten: the right pair is the first and second, first and third, or second and third numbers in turn,
# and its place among the choices rotates.
PAIRS = [(3, 2, 7), (8, 2, 9), (4, 9, 6), (6, 4, 8), (2, 3, 8), (7, 1, 3), (9, 2, 1), (1, 7, 9)]
for (a, b, c), place in zip(PAIRS, places(len(PAIRS), 3, 23)):
    allp = [(a, b), (a, c), (b, c)]
    right = next(p for p in allp if sum(p) == 10)
    wrongs = [p for p in allp if p != right]
    L.one(f'c-ten-{a}-{b}-{c}', f"Which two numbers make a ten in {a} + {b} + {c}?", put(lab(right), [lab(w) for w in wrongs], place), place,
          f"{right[0]} and {right[1]} make 10. Then 10 + {a + b + c - 10} = {a + b + c}.", 'pool:make-a-ten')
L.check({"three-addends": 5, "make-a-ten": 3}, {"three-addends": 3, "make-a-ten": 2}, ['three-addends', 'make-a-ten'])

PLAY_SUMS = [(1, 9, 9), (4, 6, 6), (5, 8, 5), (1, 2, 2), (3, 4, 3), (2, 7, 2), (6, 8, 6), (3, 9, 3)]
PLAY_TENS = [(2, 4, 6), (1, 3, 9), (8, 1, 2), (7, 4, 6)]
n = 0
for a, b, c in PLAY_SUMS:
    n += 1
    tot = a + b + c
    pair = next(((x, y) for x, y in ((a, b), (a, c), (b, c)) if x + y == 10), None)
    why = f"{pair[0]} and {pair[1]} make 10. 10 + {tot - 10} = {tot}." if pair else f"{a} + {c} = {a + c}, then {a + c} + {b} = {tot}."
    L.number(f'play-m2-l03-{n:02d}', f"What is {a} + {b} + {c}?", tot, why, 'practice:three-addends')
for (a, b, c), place in zip(PLAY_TENS, [2, 3, 1, 3]):
    n += 1
    allp = [(a, b), (a, c), (b, c)]
    right = next(p for p in allp if sum(p) == 10)
    L.one(f'play-m2-l03-{n:02d}', f"Which two numbers make a ten in {a} + {b} + {c}?", put(lab(right), [lab(w) for w in allp if w != right], place), place,
          f"{right[0]} and {right[1]} make 10. Then 10 + {a + b + c - 10} = {a + b + c}.", 'practice:make-a-ten')

NOTES = {
    "estimatedTimeMinutes": "15 to 20 minutes",
    "howToIntroduce": [
        "Read every part of this lesson aloud. Your child is not expected to read it alone.",
        "Use three groups of objects. Move two groups that make 10 together first, then add the third.",
        "Your child does not need the names of the properties or parentheses (the benchmark says so). Say \"you can add in any order\" and \"you can choose which two to add first\".",
        "Sums in this lesson stay within 20.",
        "In \"Apply and explain\" your child picks three number cards and shows the steps. The app keeps what is typed and does not mark it. Tick each line of the answer key as you see it.",
    ],
    "commonMisconceptions": [
        {"misconception": "Always adding left to right even when a ten is available.", "coachingPrompt": "Look at all three numbers. Do any two make 10?"},
        {"misconception": "Adding only two of the three numbers.", "coachingPrompt": "Touch each number as you use it. Did you use all three?"},
        {"misconception": "Thinking a different order gives a different sum.", "coachingPrompt": "Move the groups around. Did the total change?"},
    ],
    "checkCoverage": [
        "Each mastery check has 8 questions; your child passes with no more than 2 wrong. Each review check has 5 questions; your child passes with no more than 1 wrong. Read each question aloud.",
        "Five mastery questions ask for the sum of three numbers within 20.",
        "Three mastery questions ask which two of three numbers make a ten.",
        "The worksheet, the checks and any game practice use different sets of three numbers.",
    ],
}

if __name__ == '__main__':
    print(L.write(sys.argv[1], NOTES, None))
