"""Grade 1 Math M2-L02, MA.1.NSO.2.2: python3 l02.py <candidate root>."""
import sys
from g1math import Lesson

L = Lesson(2, 2, 'Skybridge Sums: Adding and Subtracting Within 20',
           {"skill": 'g1.math.nso.add_subtract_within_20', "standard": 'MA.1.NSO.2.2', "prerequisites": ['MA.1.NSO.2.1'], "habits": ['MA.K12.MTR.2.1']})

L.text('goal', 'g-world', "The Skybridge Helpers are loading rescue packs. Some packs have more than 10 things in them. Nova shows how to add and subtract bigger numbers, up to 20, in ways you can count on every time.")
L.text('goal', 'g-goal', "Goal: I can add two numbers with sums up to 20, and subtract using the matching addition facts, with a method I can do correctly every time.")
L.items('goal', 'g-before', ["You know facts with sums to 10.", "A grown-up reads this lesson aloud with you."])
L.word('g-word1', 'Make a ten', "Break a number apart to fill a ten first: 8 + 5 is 8 + 2 + 3, which is 10 + 3.")
L.word('g-word2', 'Doubles plus one', "Use a double you know: 6 + 7 is 6 + 6 + 1.")
L.word('g-word3', 'Related fact', "An addition fact that helps with a subtraction: 7 + 6 = 13 helps with 13 − 6.")

L.text('teach', 't-head', "Nova's Ways to Add and Subtract")
L.items('teach', 't-chart', ["Pick a way you can do right every time.", "Make a ten, use a double, or count on from the bigger number.",
                             "For subtraction, think of the addition fact."])
L.text('teach', 't-idea1', "1. Make a ten: for 9 + 7, move 1 from the 7 to the 9. Now it is 10 + 6, which is 16.")
L.text('teach', 't-idea2', "2. Doubles plus one: 5 + 6 is 5 + 5 + 1. 5 + 5 is 10, and 1 more is 11.")
L.text('teach', 't-idea3', "3. Count on: for 12 + 3, start at 12 and count on 3: 13, 14, 15.")
L.text('teach', 't-idea4', "4. For subtraction, think addition. 14 − 9: 9 and what make 14? 9 + 5 = 14, so 14 − 9 = 5.")
L.text('teach', 't-idea5', "5. Adding can mean adding to a group or putting two groups together. Subtracting can mean taking some away or comparing two groups to see how many more.")
L.text('teach', 't-idea6', "6. A ten-frame helps. Fill one frame with 10, then count the rest.")

L.text('worked', 'w1-intro', "Worked Example 1: 8 + 4.")
L.step('w1-s1', "8 needs 2 more to make 10. Take 2 from the 4. 2 is left.")
L.step('w1-s2', "10 + 2 = 12. So 8 + 4 = 12.")
L.text('worked', 'w2-intro', "Worked Example 2: 13 − 6.")
L.step('w2-s1', "Think: 6 and what make 13? Count on from 6 to 10 is 4, and 10 to 13 is 3 more.")
L.step('w2-s2', "4 and 3 is 7. So 13 − 6 = 7.")
L.text('worked', 'w3-intro', "Worked Example 3: Nova has 10 bandages and gets 7 more. How many now?")
L.step('w3-s1', "Adding to: 10 + 7.")
L.step('w3-s2', "10 and 7 is 17 bandages.")

# Families (a <= b, sums 11 to 20) are kept to one part: worksheet, checks or game practice.
WORKSHEET = [(5, 6), (4, 8), (6, 7), (5, 9), (8, 8), (3, 12), (7, 9), (2, 11)]
CHECKS = [(2, 9), (3, 8), (4, 7), (3, 9), (5, 7), (6, 6), (4, 9), (5, 8), (6, 8), (7, 7), (6, 9), (7, 8), (8, 9), (9, 9)]
PRACTICE = [(2, 10), (4, 11), (3, 13), (5, 10), (9, 10), (7, 11)]
assert not set(WORKSHEET) & set(CHECKS) and not set(PRACTICE) & set(CHECKS) and not set(PRACTICE) & set(WORKSHEET)

L.number('gp1', "Nova adds 6 + 7. What is the sum?", 13, "6 + 6 is 12, and 1 more is 13.", 'guided', hint="Use the double 6 + 6.")
L.number('gp2', "Nova subtracts 12 − 4. What is the difference?", 8, "4 and 8 make 12, so 12 − 4 = 8.", 'guided', hint="4 and what make 12?")
L.one('gp3', "Which way helps you find 9 + 5?", ['Make a ten: 10 + 4', 'Make a ten: 10 + 5', 'Count back from 9'], 1,
      "Move 1 from the 5 to the 9: 10 + 4 = 14.", 'guided', hint="9 needs 1 more to make 10.")
L.number('ip1', "What is 5 + 6?", 11, "5 + 5 is 10, and 1 more is 11.", 'independent')
L.number('ip2', "What is 8 + 8?", 16, "8 + 8 is a double: 16.", 'independent')
L.number('ip3', "What is 14 − 5?", 9, "5 and 9 make 14, so 14 − 5 = 9.", 'independent')
L.number('ip4', "What is 12 + 3?", 15, "Start at 12 and count on 3: 13, 14, 15.", 'independent')
L.number('ip5', "What is 16 − 7?", 9, "7 and 9 make 16, so 16 − 7 = 9.", 'independent')
L.number('ip6', "Nova has 15 badges and gives away 3. How many are left?", 12, "15 − 3 = 12. Think 3 and 12 make 15.", 'independent')
L.number('ip7', "Ana has 13 stickers. Ben has 6 stickers. How many more stickers does Ana have?", 7, "Compare: 6 and 7 make 13, so Ana has 7 more.", 'independent')
L.one('ip8', "Which addition fact helps you find 12 − 8?", ['8 + 4 = 12', '12 + 8 = 20', '8 − 4 = 4'], 1, "8 and 4 make 12, so 12 − 8 = 4.", 'independent')

L.written('ae1', "Use 20 small objects and two ten-frames (drawn or printed). A grown-up gives you one addition with a sum between 11 and 20 and one matching subtraction. Show each with the objects, filling a ten first. Tell the answer and the way you used: make a ten, a double, or counting on. On a screen, a grown-up may type for you. On the printed page, write both facts.",
          ["Shows the addition by filling one ten-frame first, then counting the rest.", "Gives the right sum.",
           "Solves the subtraction and names the addition fact that helped.", "Names the way used, such as make a ten or a double."],
          "7 + 6: I filled the frame with 7 and 3 of the 6, then 3 more. 13. 13 − 6 = 7 because 6 + 7 = 13. I made a ten.", 'apply')
L.written('ext1', "Find two different ways to add 9 + 7. Show each one. On a screen, a grown-up may type for you.",
          ["Shows making a ten (10 + 6) correctly.", "Shows a second correct way, such as counting on 7 from 9 or a double plus some more."],
          "Make a ten: 9 + 1 + 6 = 10 + 6 = 16. Count on from 9: 10, 11, 12, 13, 14, 15, 16.", 'extension')

for i, (a, b) in enumerate(CHECKS):
    x, y = (a, b) if i % 2 else (b, a)
    L.number(f'c-add-{x}-{y}', f"What is {x} + {y}?", a + b, f"{x} and {y} make {a + b}.", 'pool:add-within-20')
    take = b if i % 3 else a
    L.number(f'c-sub-{a + b}-{take}', f"What is {a + b} − {take}?", a + b - take, f"{take} and {a + b - take} make {a + b}, so {a + b} − {take} = {a + b - take}.", 'pool:subtract-within-20')
L.check({"add-within-20": 4, "subtract-within-20": 4}, {"add-within-20": 3, "subtract-within-20": 2}, ['add-within-20', 'subtract-within-20'])

PLAY = []
for a, b in PRACTICE:
    PLAY.append((f"What is {b} + {a}?", a + b, f"{b} and {a} make {a + b}.", 'add-within-20'))
    PLAY.append((f"What is {a + b} − {b}?", a, f"{b} and {a} make {a + b}, so {a + b} − {b} = {a}.", 'subtract-within-20'))
for n, (prompt, ans, why, pool) in enumerate(PLAY, 1):
    L.number(f'play-m2-l02-{n:02d}', prompt, ans, why, f'practice:{pool}')

NOTES = {
    "estimatedTimeMinutes": "20 minutes",
    "howToIntroduce": [
        "Read every part of this lesson aloud. Your child is not expected to read it alone.",
        "Use two ten-frames and 20 objects. Show 8 + 5 by filling the first frame (8 and 2) and putting 3 in the second.",
        "Let your child choose a way, make a ten, a double or counting on, and ask them to use it the same way each time. The benchmark asks for a method they can use reliably.",
        "For subtraction, ask: what number goes with this one to make the whole?",
        "In \"Apply and explain\" you give one addition and one subtraction and watch your child use objects. The app keeps what is typed and does not mark it. Tick each line of the answer key as you see it.",
    ],
    "commonMisconceptions": [
        {"misconception": "Counting all from 1, which leads to off-by-one mistakes.", "coachingPrompt": "Keep the bigger number in your head. Count on the smaller one."},
        {"misconception": "When making a ten, forgetting the leftover: 9 + 5 as 10.", "coachingPrompt": "You moved 1 from the 5. How many are still in the 5?"},
        {"misconception": "Subtracting the smaller from the larger in the wrong place, such as 15 − 8 as 8 − 5.", "coachingPrompt": "Start with the whole, 15. Take 8 away."},
    ],
    "checkCoverage": [
        "Each mastery check has 8 questions; your child passes with no more than 2 wrong. Each review check has 5 questions; your child passes with no more than 1 wrong. Read each question aloud.",
        "Half the questions add two numbers with sums from 11 to 18, and half subtract using a related fact.",
        "The worksheet, the checks and any game practice use different fact families.",
        "Using objects and naming a way is in \"Apply and explain\" and is for you to watch.",
    ],
}

if __name__ == '__main__':
    print(L.write(sys.argv[1], NOTES, None))
