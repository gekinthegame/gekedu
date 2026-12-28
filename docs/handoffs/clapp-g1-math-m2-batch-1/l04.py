"""Grade 1 Math M2-L04, MA.1.AR.2.1: python3 l04.py <candidate root>."""
import sys
from g1math import Lesson, places, put

L = Lesson(2, 4, 'Hidden Helper Numbers: Subtraction as a Missing Addend',
           {"skill": 'g1.math.ar.missing_addend', "standard": 'MA.1.AR.2.1', "prerequisites": ['MA.1.NSO.2.1'], "habits": ['MA.K12.MTR.2.1']})

L.text('goal', 'g-world', "A helper is hiding behind a cloud on the Skybridge. Nova knows how many helpers there are in all and how many can be seen. To find the hidden ones, Nova turns a take-away problem into an adding problem.")
L.text('goal', 'g-goal', "Goal: I can turn a subtraction problem into an addition problem with a missing number, and use it to find the answer.")
L.items('goal', 'g-before', ["You know facts with sums to 10 and can add within 20.", "A grown-up reads this lesson aloud with you."])
L.word('g-word1', 'Missing addend', "The number you add that is not shown yet: 7 + ? = 12.")
L.word('g-word2', 'Restate', "Say the same problem a new way.")

L.text('teach', 't-head', "Turning Take-Away into Adding")
L.items('teach', 't-chart', ["Subtraction: whole − part = other part.", "Addition: part + other part = whole.", "Same three numbers, same family."])
L.text('teach', 't-idea1', "1. 12 − 7 = ? asks: start with 12 and take away 7. How many are left?")
L.text('teach', 't-idea2', "2. The same problem can be asked another way: 7 and what make 12? We write 7 + ? = 12.")
L.text('teach', 't-idea3', "3. To solve 7 + ? = 12, count on from 7 to 12: 8, 9, 10, 11, 12. That is 5. So 12 − 7 = 5.")
L.text('teach', 't-idea4', "4. The number being taken away goes first in the addition. The whole goes after the equal sign.")
L.text('teach', 't-idea5', "5. You can count on with fingers, a number line or a ten-frame: from the part, count up to the whole.")

L.text('worked', 'w1-intro', "Worked Example 1: Restate 11 − 4 = ? as an addition.")
L.step('w1-s1', "The part taken away is 4. The whole is 11.")
L.step('w1-s2', "4 + ? = 11. Count on from 4 to 11: that is 7. So 11 − 4 = 7.")
L.text('worked', 'w2-intro', "Worked Example 2: Solve 14 − 8.")
L.step('w2-s1', "Think 8 + ? = 14. From 8 to 10 is 2, and 10 to 14 is 4.")
L.step('w2-s2', "2 and 4 is 6. So 14 − 8 = 6.")

# Families (part, part, whole) kept apart across worksheet, checks and practice; wholes within 20.
L.one('gp1', "Which addition helps you solve 13 − 5 = ?", ['5 + ? = 13', '13 + 5 = ?', '5 − ? = 13'], 1,
      "The part taken away goes first and the whole after the equal sign: 5 + ? = 13.", 'guided', hint="Start with the number taken away.")
L.number('gp2', "Think 6 + ? = 10. What is 10 − 6?", 4, "6 and 4 make 10, so 10 − 6 = 4.", 'guided', hint="Count on from 6 to 10.")
L.number('gp3', "Solve 15 − 8 by thinking 8 + ? = 15. What is the missing number?", 7, "From 8 to 10 is 2, 10 to 15 is 5. 2 and 5 is 7.", 'guided', hint="Count on from 8 to 15.")
L.one('ip1', "Which addition helps you solve 17 − 9 = ?", ['17 + 9 = ?', '9 − ? = 17', '9 + ? = 17'], 3, "9 + ? = 17 uses the same numbers.", 'independent')
L.one('ip2', "Which addition helps you solve 8 − 3 = ?", ['3 + ? = 8', '8 + 3 = ?', '3 + 8 = ?'], 1, "3 + ? = 8: 3 and 5 make 8.", 'independent')
L.number('ip3', "Think 4 + ? = 12. What is 12 − 4?", 8, "4 and 8 make 12, so 12 − 4 = 8.", 'independent')
L.number('ip4', "Think 7 + ? = 13. What is 13 − 7?", 6, "7 and 6 make 13, so 13 − 7 = 6.", 'independent')
L.number('ip5', "Solve 18 − 9. Think 9 + ? = 18.", 9, "9 and 9 make 18, so 18 − 9 = 9.", 'independent')
L.number('ip6', "Solve 11 − 3. Think 3 + ? = 11.", 8, "3 and 8 make 11, so 11 − 3 = 8.", 'independent')
L.number('ip7', "Solve 14 − 6. Think 6 + ? = 14.", 8, "From 6 to 10 is 4, 10 to 14 is 4. 4 and 4 is 8.", 'independent')
L.one('ip8', "Nova writes 10 − 2 = ? as 2 + ? = 10. Is that right?", ['No, it should be 10 + 2', 'Yes, 2 and the answer make 10', 'No, it should be 2 − 10'], 2,
      "2 + ? = 10 uses the same numbers. 2 and 8 make 10, so 10 − 2 = 8.", 'independent')

L.written('ae1', "Use 20 small objects and a cup. A grown-up puts some objects under the cup and tells you how many there are in all. You can see the rest. Write a subtraction for the hidden objects, then restate it as an addition with a missing number, and solve it. Lift the cup to check. Do it twice. On a screen, a grown-up may type for you. On the printed page, write both pairs of equations.",
          ["Writes a subtraction with the whole first: whole − seen = ?.", "Restates it as seen + ? = whole.", "Finds the missing number by counting on or a known fact.",
           "Checks by lifting the cup and counting."],
          "15 in all, 9 seen: 15 − 9 = ?, 9 + ? = 15, the missing number is 6. Under the cup were 6.", 'apply')
L.written('ext1', "Write a subtraction and the addition that helps solve it for the numbers 5, 12 and 7. Then write one more subtraction in the same family. On a screen, a grown-up may type for you.",
          ["Writes 12 − 5 = 7 or 12 − 7 = 5.", "Writes the matching addition with a missing number (5 + ? = 12 or 7 + ? = 12).", "Writes the other subtraction in the family."],
          "12 − 5 = ?, 5 + ? = 12, the answer is 7. Also 12 − 7 = 5.", 'extension')

# Check pools.
SOLVE = [(19, 9), (19, 7), (16, 7), (11, 5), (14, 9), (17, 6), (13, 9), (15, 6), (12, 3), (20, 6)]
for whole, part in SOLVE:
    L.number(f'c-solve-{whole}-{part}', f"Solve {whole} − {part}. Think {part} + ? = {whole}.", whole - part,
             f"{part} and {whole - part} make {whole}, so {whole} − {part} = {whole - part}.", 'pool:solve-missing-addend')
# Which addition helps: the right one's place rotates; wrong ones add the whole and the part, or put the part before a
# minus sign, so only the restated addition keeps the part, the missing number and the whole in place.
WHICH = [(16, 8), (17, 5), (19, 10), (19, 6), (11, 9), (18, 7), (13, 4), (20, 9), (14, 5)]
for (whole, part), place in zip(WHICH, places(len(WHICH), 3, 24)):
    right = f'{part} + ? = {whole}'
    wrongs = [f'{whole} + {part} = ?', f'{part} − ? = {whole}'] if whole % 2 else [f'{part} − ? = {whole}', f'{whole} + {part} = ?']
    L.one(f'c-which-{whole}-{part}', f"Which addition helps you solve {whole} − {part} = ?", put(right, wrongs, place), place,
          f"The part taken away goes first and the whole after the equal sign: {right}. {part} and {whole - part} make {whole}.", 'pool:restate')
L.check({"solve-missing-addend": 5, "restate": 3}, {"solve-missing-addend": 3, "restate": 2}, ['solve-missing-addend', 'restate'])

PLAY = [(10, 3), (9, 5), (13, 6), (17, 10), (20, 12), (14, 7)]
n = 0
for whole, part in PLAY:
    n += 1
    L.number(f'play-m2-l04-{n:02d}', f"Think {part} + ? = {whole}. What is {whole} − {part}?", whole - part,
             f"{part} and {whole - part} make {whole}, so {whole} − {part} = {whole - part}.", 'practice:solve-missing-addend')
for (whole, part), place in zip([(19, 4), (16, 10), (13, 3), (16, 11), (18, 10), (20, 13)], [3, 1, 2, 2, 3, 1]):
    n += 1
    right = f'{part} + ? = {whole}'
    L.one(f'play-m2-l04-{n:02d}', f"Which addition helps you solve {whole} − {part} = ?", put(right, [f'{whole} + {part} = ?', f'{part} − ? = {whole}'], place), place,
          f"{right}: {part} and {whole - part} make {whole}.", 'practice:restate')

NOTES = {
    "estimatedTimeMinutes": "15 to 20 minutes",
    "howToIntroduce": [
        "Read every part of this lesson aloud. Your child is not expected to read it alone.",
        "Play the hidden-cup game: tell how many in all, show some, and ask how many are hidden. Write the subtraction and the addition side by side.",
        "Use the words part and whole: the part taken away plus the missing part makes the whole.",
        "Counting on from the part to the whole on fingers or a number line is a good method.",
        "In \"Apply and explain\" your child writes and checks two hidden-cup problems. The app keeps what is typed and does not mark it. Tick each line of the answer key as you see it.",
    ],
    "commonMisconceptions": [
        {"misconception": "Writing the whole first in the addition, such as 12 + 7 = ? for 12 − 7.", "coachingPrompt": "Which number is the part you took away? Start with that and count up to the whole."},
        {"misconception": "Counting the starting number when counting on.", "coachingPrompt": "Start just after 7: 8 is one, 9 is two..."},
        {"misconception": "Thinking subtraction and addition are unrelated.", "coachingPrompt": "Use the same objects. Take away 7, then put them back. What do you see?"},
    ],
    "checkCoverage": [
        "Each mastery check has 8 questions; your child passes with no more than 2 wrong. Each review check has 5 questions; your child passes with no more than 1 wrong. Read each question aloud.",
        "Five mastery questions give a subtraction and the matching addition with a missing number, and ask for the answer.",
        "Three mastery questions ask which addition helps solve a subtraction.",
        "The worksheet, the checks and any game practice use different number families.",
    ],
}

if __name__ == '__main__':
    print(L.write(sys.argv[1], NOTES, None))
