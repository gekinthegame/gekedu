"""Kindergarten Math M1-L01, MA.K.NSO.1.1 part 1 of 2: python3 l01.py <candidate root>."""
import sys
from gkmath import Lesson, count_frames, dots

L = Lesson(1, 1, 'Pip Counts at the Springs: Counting and Writing Numbers to 10',
           {"skill": 'gk.math.nso.count_write_to_10', "standard": 'MA.K.NSO.1.1', "prerequisites": [], "habits": ['MA.K12.MTR.2.1']})

L.text('goal', 'g-world', "Pip the river otter lives at the springs. Today Pip's friends come to play. Pip wants to know how many friends are here. Let us help Pip count!")
L.text('goal', 'g-goal', "Goal: I can count up to 10 things and write the number.")
L.items('goal', 'g-before', ["You can say the numbers 1, 2, 3, 4, 5 in order.", "A grown-up reads this lesson aloud with you."])
L.word('g-word1', 'Count', "To say one number for each thing, in order, to find how many.")
L.word('g-word2', 'How many', "The number of things in a group.")
L.word('g-word3', 'Ten-frame', "A box with 10 spaces. Each space holds one dot.")

L.text('teach', 't-head', "How Pip Counts")
L.items('teach', 't-chart', [
    "Touch one thing. Say one number.",
    "Touch each thing only one time.",
    "The last number you say tells how many.",
])
L.text('teach', 't-idea1', "1. Pip touches each frog and says one number: 1, 2, 3. One touch, one number.")
L.text('teach', 't-idea2', "2. Pip stops at 3. The last number is 3. So there are 3 frogs.", count_frames(3))
L.text('teach', 't-idea3', "3. Each dot in a ten-frame stands for one thing. Count the dots: 1, 2, 3, 4, 5, 6. There are 6.", count_frames(6))
L.text('teach', 't-idea4', "4. A full top row is 5. A full ten-frame is 10.", count_frames(10))
L.text('teach', 't-idea5', "5. No dots at all is zero. We write 0.", count_frames(0))
L.text('teach', 't-idea6', "6. Things can be in a line, in rows, in a ring or all spread out. Count the same way. Move or mark each thing so you count it one time.")
L.text('teach', 't-idea7', "7. We write the number with a numeral: 0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10.")

L.text('worked', 'w1-intro', "Worked Example 1: How many ducks? Each dot is one duck.", count_frames(4))
L.step('w1-s1', "Touch each dot and count: 1, 2, 3, 4.")
L.step('w1-s2', "The last number is 4. There are 4 ducks. Write 4.")
L.text('worked', 'w2-intro', "Worked Example 2: How many turtles? Each dot is one turtle.", count_frames(7))
L.step('w2-s1', "The top row is full. That is 5.")
L.step('w2-s2', "Keep counting on the bottom row: 6, 7.")
L.step('w2-s3', "The last number is 7. There are 7 turtles. Write 7.")
L.text('worked', 'w3-intro', "Worked Example 3: Pip counts 9 acorns that are spread out on the grass.")
L.step('w3-s1', "Pip moves each acorn into a line as he counts it: 1, 2, 3, 4, 5, 6, 7, 8, 9.")
L.step('w3-s2', "Every acorn was counted one time. The last number is 9. There are 9 acorns.")

L.number('gp1', "Each dot is one frog. Count the frogs. Write the number.", 5,
         "Count each dot one time: 1, 2, 3, 4, 5. The last number is 5.", 'guided',
         hint="Touch each dot and say one number. The top row is full.", figure=count_frames(5))
L.number('gp2', "Each dot is one fish. Count the fish. Write the number.", 8,
         "The top row is 5. Then 6, 7, 8. The last number is 8.", 'guided',
         hint="Start with the top row. Then count on.", figure=count_frames(8))
L.one('gp3', "Pip counts his friends: 1, 2, 3, 4, 5, 6. How many friends are there?", [5, 6, 7], 2,
      "The last number Pip says is 6, so there are 6 friends.", 'guided',
      hint="Listen for the last number.")

IND = [('ip1', 'duck', 'ducks', 3), ('ip2', 'turtle', 'turtles', 6), ('ip3', 'bird', 'birds', 9), ('ip4', 'snail', 'snails', 2),
       ('ip5', 'bee', 'bees', 10), ('ip6', 'crab', 'crabs', 7)]
for id, one, many, n in IND:
    L.number(id, f"Each dot is one {one}. Count the {many}. Write the number.", n,
             f"Count each dot one time. The last number is {n}, so there are {n} {many}.", 'independent', figure=count_frames(n))
L.number('ip7', "The pond has no frogs today. How many frogs are in the pond? Write the number.", 0,
         "No frogs is zero. We write 0.", 'independent', figure=count_frames(0))
L.one('ip8', "Pip counts shells: 1, 2, 3, 4. How many shells are there?", [1, 3, 4], 3,
      "The last number Pip says is 4, so there are 4 shells.", 'independent')

L.written('ae1', "Get a handful of small things, such as buttons or blocks. Use 10 or fewer. Spread them out and count them. Write the number. Tell a grown-up how you made sure you counted each one only one time. On a screen, a grown-up may type for you. On the printed page, write the number on the lines.",
          ["Touches or moves each thing once while saying one number for it.", "Says the numbers in order with none skipped.",
           "Says the last number again as the answer to how many.", "Writes the numeral for that number."],
          "I moved each button to the side when I counted it. 1, 2, 3, 4, 5, 6, 7. I have 7 buttons. 7", 'apply')
L.written('ext1', "Count 8 small things into a line. Now push them into a ring. How many are there now? Tell a grown-up how you know without counting again. On a screen, a grown-up may type for you. On the printed page, write the number on the lines.",
          ["Says there are still 8.", "Explains that nothing was added and nothing was taken away, so the number is the same."],
          "There are still 8. I only moved them. I did not add any or take any away.", 'extension')

# Check pools: no hints, never on the worksheet.
for n in range(0, 11):
    L.number(f'c-frame-{n}', "Count the dots. Write the number.", n,
             ("There are no dots. No dots is 0." if n == 0 else f"Count each dot one time. The last number is {n}."), 'pool:count-dots', figure=count_frames(n))
LAST = [(3, 'frogs', [2, 3, 4]), (5, 'ducks', [5, 4, 6]), (7, 'fish', [6, 8, 7]), (8, 'bees', [8, 7, 9]), (10, 'snails', [9, 10, 1]),
        (2, 'turtles', [1, 3, 2]), (9, 'birds', [10, 9, 8]), (6, 'crabs', [6, 5, 7])]
for n, things, options in LAST:
    said = ', '.join(str(i) for i in range(1, n + 1))
    L.one(f'c-last-{n}', f"Pip counts the {things}: {said}. How many {things} are there?", options, options.index(n) + 1,
          f"The last number Pip says is {n}, so there are {n} {things}.", 'pool:last-number')
L.check({"count-dots": 5, "last-number": 3}, {"count-dots": 2, "last-number": 2}, ['count-dots', 'last-number'])

# Game questions: one tap, no figure, at most 300 characters. Used only when a k-* bundle is pinned.
def tap(id, n, options, where='game'):
    L.one(id, f"Count the dots: {dots(n)}  How many?", options, options.index(n) + 1, f"Count each dot one time. The last number is {n}.", where)
tap('k-tut', 3, [2, 3, 4])
for id, n, options in [('k-a1', 4, [4, 5, 3]), ('k-a2', 6, [5, 7, 6]), ('k-a3', 2, [2, 1, 3]), ('k-a4', 5, [6, 5, 4]),
                       ('k-b1', 7, [8, 6, 7]), ('k-b2', 9, [9, 10, 8]), ('k-b3', 8, [7, 8, 9]), ('k-b4', 10, [10, 9, 8])]:
    tap(id, n, options)
L.one('k-boss-1', "Pip counts: 1, 2, 3, 4, 5, 6, 7. How many did Pip count?", [6, 7, 8], 2, "The last number Pip says is 7.", 'game')
L.number('k-boss-2', f"Count the dots: {dots(6)}  Tap the number.", 6, "Count each dot one time. The last number is 6.", 'game')
L.one('k-boss-3', "There are no frogs on the log. How many frogs?", [1, 0, 10], 2, "No frogs is zero: 0.", 'game')
L.number('k-boss-4', f"Count the dots: {dots(9)}  Tap the number.", 9, "Count each dot one time. The last number is 9.", 'game')
for id, n, options in [('k-x1', 1, [1, 2, 0]), ('k-x2', 3, [4, 2, 3]), ('k-x3', 8, [8, 6, 9]), ('k-x4', 5, [3, 5, 7])]:
    tap(id, n, options, 'bonus:k-bonus')
L.stage('count-1', [('tutorial', ['k-tut']), ('main', ['k-a1', 'k-a2']), ('main', ['k-a3', 'k-a4']), ('boss', ['k-boss-1', 'k-boss-2'])])
L.stage('count-2', [('main', ['k-b1', 'k-b2']), ('main', ['k-b3', 'k-b4']), ('bonus', ('k-bonus', 2)), ('boss', ['k-boss-3', 'k-boss-4'])])

NOTES = {
    "estimatedTimeMinutes": "15 to 20 minutes, in one or two short sittings",
    "howToIntroduce": [
        "Read every part of this lesson aloud. Your child is not expected to read it alone.",
        "Start with real things: put 4 spoons on the table and count them together, touching each one.",
        "After counting, ask \"How many?\" Your child should say the last number again without counting over.",
        "Show the ten-frame: each dot stands for one thing, the top row holds 5 and the whole frame holds 10.",
        "Let your child write each numeral. A reversed numeral, such as a backward 3, is common at this age. Show the right way and move on.",
        "In \"Apply and explain\" your child counts real things. The app keeps what is typed and does not mark it. Tick each line of the answer key as you see or hear it.",
    ],
    "commonMisconceptions": [
        {"misconception": "Counting one thing twice or skipping one.", "coachingPrompt": "Can you move each one to the side as you count it?"},
        {"misconception": "Saying the numbers faster than the finger moves.", "coachingPrompt": "One touch, one number. Let us go slowly together."},
        {"misconception": "Counting again from 1 when asked \"How many?\"", "coachingPrompt": "What was the last number you said? That tells how many."},
        {"misconception": "Thinking a spread-out group has more than the same group pushed together.", "coachingPrompt": "Did we add any? Did we take any away? Let us count and see."},
    ],
    "checkCoverage": [
        "Each mastery check has 8 questions. Your child passes with no more than 2 wrong. Read each question aloud.",
        "Five questions show dots in a ten-frame, from 0 to 10 dots. Your child counts them and types the number.",
        "Three questions tell how Pip counted, such as 1, 2, 3, 4, 5. Your child picks how many there are. This checks that the last number said tells how many.",
        "The check shows dots in ten-frames only. Counting things in a line, a ring or spread out is practiced with real things in \"Apply and explain\" and is for you to watch.",
        "Writing the numeral by hand is on the printed page. On a screen your child types it.",
    ],
}

if __name__ == '__main__':
    print(L.write(sys.argv[1], NOTES, None))
