"""Grade 1 Math M3-L01, MA.1.NSO.2.4: python3 l01.py <candidate root>."""
import sys
from g1math import Lesson, places, put, trio


def blocks(tens, ones):
    """A base-ten picture of tens rods and ones cubes."""
    words = []
    if tens:
        words.append(f'{tens} ten{"" if tens == 1 else "s"}')
    if ones:
        words.append(f'{ones} one{"" if ones == 1 else "s"}')
    return {"kind": "base-ten", "hundreds": 0, "tens": tens, "ones": ones, "description": 'Base-ten blocks: ' + ' and '.join(words) + '.'}


L = Lesson(3, 1, 'Shell Collector Sums: Adding a One-Digit Number to a Two-Digit Number',
           {"skill": 'g1.math.nso.add_two_digit_one_digit', "standard": 'MA.1.NSO.2.4', "prerequisites": ['MA.1.NSO.1.3', 'MA.1.NSO.2.2'],
            "habits": ['MA.K12.MTR.2.1']})

L.text('goal', 'g-world', "Marina and the Coral Reef Voyagers collect shells for the reef shop. They keep shells in bags of 10 and loose shells on the side. When new shells come in, Marina adds them with tens and ones.")
L.text('goal', 'g-goal', "Goal: I can add a one-digit number to a two-digit number, with sums up to 100, by putting ones with ones and making a new ten when I need to.")
L.items('goal', 'g-before', ["You know tens and ones in a two-digit number.", "You can add within 20.", "A grown-up reads this lesson aloud with you."])
L.word('g-word1', 'Tens', "Groups of ten. In 46 there are 4 tens.")
L.word('g-word2', 'Ones', "The single ones left over. In 46 there are 6 ones.")
L.word('g-word3', 'Make a new ten', "When the ones add up to 10 or more, trade 10 ones for 1 ten.")

L.text('teach', 't-head', "Marina's Shell Rules")
L.items('teach', 't-chart', ["Add ones to ones.", "The tens stay the same unless the ones make a new ten.",
                             "10 ones make 1 new ten.", "Check with blocks, a drawing or a number line."])
L.text('teach', 't-idea1', "1. 34 + 5: 34 is 3 tens and 4 ones. Add 5 ones to the 4 ones: 9 ones. Still 3 tens. The sum is 39.", blocks(3, 9))
L.text('teach', 't-idea2', "2. 47 + 6: 47 is 4 tens and 7 ones. 7 ones and 6 ones are 13 ones. 13 ones is 1 ten and 3 ones. Now there are 5 tens and 3 ones: 53.", blocks(4, 13))
L.text('teach', 't-idea3', "3. Another way for 47 + 6: 47 needs 3 more to reach 50. Take 3 from the 6. 3 is left. 50 + 3 = 53.")
L.text('teach', 't-idea4', "4. On a number line, start at the bigger number and count on the smaller number, one jump at a time.")
L.text('teach', 't-idea5', "5. The order does not change the sum: 8 + 26 is the same as 26 + 8. Start with the two-digit number.")

L.text('worked', 'w1-intro', "Worked Example 1: Marina has 26 shells and finds 8 more. How many shells now?")
L.step('w1-s1', "6 ones and 8 ones are 14 ones. That is 1 new ten and 4 ones.")
L.step('w1-s2', "2 tens and 1 new ten are 3 tens. 3 tens and 4 ones is 34. Marina has 34 shells.")
L.text('worked', 'w2-intro', "Worked Example 2: 61 + 7.")
L.step('w2-s1', "1 one and 7 ones are 8 ones. No new ten.")
L.step('w2-s2', "6 tens and 8 ones is 68.")

# Number families {two-digit, one-digit, sum} are kept to one part each: teaching (34, 5) (47, 6) (26, 8) (61, 7),
# the worksheet, the checks and the game practice.
L.number('gp1', "The blocks show 23. Marina adds 4 more ones. What is 23 + 4?", 27, "3 ones and 4 ones are 7 ones. 2 tens and 7 ones is 27.", 'guided',
         hint="Add the ones. The tens stay the same.", figure=blocks(2, 3))
L.number('gp2', "What is 38 + 5?", 43, "38 needs 2 more to make 40. 3 is left. 40 + 3 = 43.", 'guided', hint="How many more does 38 need to make 40?")
L.one('gp3', "Which way helps you find 45 + 7 by making a new ten?", ['45 + 5 + 2', '45 + 7 + 10', '40 + 7 + 7'], 1,
      "45 needs 5 more to make 50. Break 7 into 5 and 2: 50 + 2 = 52.", 'guided', hint="45 needs 5 more to make 50.")
L.number('ip1', "What is 52 + 6?", 58, "2 ones and 6 ones are 8 ones. 5 tens and 8 ones is 58.", 'independent')
L.number('ip2', "What is 71 + 8?", 79, "1 one and 8 ones are 9 ones. 7 tens and 9 ones is 79.", 'independent')
L.number('ip3', "What is 29 + 4?", 33, "9 ones and 4 ones are 13 ones: a new ten and 3 ones. 3 tens and 3 ones is 33.", 'independent')
L.number('ip4', "What is 66 + 9?", 75, "6 ones and 9 ones are 15 ones: a new ten and 5 ones. 7 tens and 5 ones is 75.", 'independent')
L.number('ip5', "What is 83 + 7?", 90, "3 ones and 7 ones are 10 ones: a new ten. 9 tens and 0 ones is 90.", 'independent')
L.number('ip6', "Marina has 44 shells. She finds 9 more. How many shells does she have now?", 53, "4 ones and 9 ones are 13 ones. 5 tens and 3 ones is 53 shells.", 'independent')
L.number('ip7', "The blocks show a number. Marina adds 3 more ones. What number is it now?", 59, "The blocks show 56. 6 ones and 3 ones are 9 ones. 5 tens and 9 ones is 59.",
         'independent', figure=blocks(5, 6))
L.one('ip8', "What is 76 + 5?", ['71', '81', '82'], 2, "6 ones and 5 ones are 11 ones: a new ten and 1 one. 8 tens and 1 one is 81.", 'independent')

L.written('ae1', "Use base-ten blocks, or draw tens as long sticks and ones as dots. A grown-up gives you two problems: one like 32 + 5, where the ones stay under 10, and one like 48 + 7, where the ones make a new ten. Show each with blocks or a drawing and tell the sum. For the second one, show how 10 ones become 1 ten. On a screen, a grown-up may type for you. On the printed page, write each sum.",
          ["Shows the two-digit number as tens and ones.", "Adds the ones to the ones and keeps the tens.",
           "For the second problem, trades 10 ones for 1 ten and says the new number of tens.", "Gives both sums correctly."],
          "32 + 5: 3 tens and 7 ones, 37. 48 + 7: 8 ones and 7 ones are 15 ones. I traded 10 ones for a ten. 5 tens and 5 ones, 55.", 'apply')
L.written('ext1', "Marina adds a one-digit number to 57 and gets 60. What number did she add? Show how you know. On a screen, a grown-up may type for you.",
          ["Says 3.", "Shows that 57 needs 3 more to make 60, by counting on, a drawing or blocks."],
          "3. Count on from 57: 58, 59, 60. That is 3 more.", 'extension')

NO_TEN = [(31, 6), (42, 5), (13, 4), (60, 8), (72, 3), (54, 4), (85, 2), (91, 7), (20, 9), (63, 5)]
NEW_TEN = [(27, 5), (39, 3), (48, 4), (56, 7), (65, 8), (17, 9), (84, 6), (78, 9), (94, 6), (35, 8)]
for i, (a, b) in enumerate(NO_TEN):
    x, y = (b, a) if i % 4 == 3 else (a, b)
    L.number(f'c-add-{a}-{b}', f"What is {x} + {y}?", a + b, f"{a % 10} ones and {b} ones are {a % 10 + b} ones. {a // 10} tens and {a % 10 + b} ones is {a + b}.", 'pool:add-no-new-ten')
for i, (a, b) in enumerate(NEW_TEN):
    x, y = (b, a) if i % 4 == 3 else (a, b)
    s = a + b
    L.number(f'c-add-{a}-{b}', f"What is {x} + {y}?", s,
             f"{a % 10} ones and {b} ones are {a % 10 + b} ones: a new ten and {s % 10} ones. {s // 10} tens and {s % 10} ones is {s}.",
             'pool:add-new-ten', digits=3 if s > 99 else 2)
L.check({"add-no-new-ten": 4, "add-new-ten": 4}, {"add-no-new-ten": 2, "add-new-ten": 3}, ['add-no-new-ten', 'add-new-ten'])

PRACTICE = [(41, 7), (53, 3), (22, 6), (80, 4), (16, 7), (33, 9), (57, 8), (68, 5), (49, 2), (75, 6), (87, 4), (93, 7)]
spots = places(len(PRACTICE), 3, 'm3-l01')
for n, (a, b) in enumerate(PRACTICE):
    s = a + b
    wrongs, _ = trio(s, n)
    pool = 'add-new-ten' if a % 10 + b >= 10 else 'add-no-new-ten'
    L.one(f'play-m3-l01-{n + 1:02d}', f"What is {a} + {b}?", [str(v) for v in put(s, wrongs, spots[n])], spots[n], f"{a} + {b} = {s}.", f'practice:{pool}')

NOTES = {
    "estimatedTimeMinutes": "20 minutes",
    "howToIntroduce": [
        "Read every part of this lesson aloud. Your child is not expected to read it alone.",
        "Use base-ten blocks, or bundles of 10 straws with a rubber band and loose straws. Show 34 as 3 bundles and 4 loose straws.",
        "Add the new ones to the loose ones first. When there are 10 or more loose ones, bundle 10 into a new ten.",
        "Ask your child to say what happened to the tens: did they stay the same, or did a new ten join them?",
        "In \"Apply and explain\" you give two problems and watch your child use blocks or a drawing. The app keeps what is typed and does not mark it. Tick each line of the answer key as you see it.",
    ],
    "commonMisconceptions": [
        {"misconception": "Adding the one-digit number to the tens: 34 + 5 as 84.", "coachingPrompt": "Is 5 a number of tens or a number of ones? Put ones with ones."},
        {"misconception": "Writing 13 ones without making a new ten: 47 + 6 as 413.", "coachingPrompt": "You have 13 loose ones. Can you bundle 10 of them?"},
        {"misconception": "Forgetting the new ten: 47 + 6 as 43.", "coachingPrompt": "You made a new ten. Where did it go? Add it to the tens."},
    ],
    "checkCoverage": [
        "Each mastery check has 8 questions; your child passes with no more than 2 wrong. Each review check has 5 questions; your child passes with no more than 1 wrong. Read each question aloud.",
        "Half the questions add a one-digit number where the ones stay under 10, and half need a new ten. Sums go up to 100.",
        "The worksheet, the checks and any game practice use different numbers.",
        "Showing the new ten with blocks or a drawing is in \"Apply and explain\" and is for you to watch.",
    ],
}

if __name__ == '__main__':
    print(L.write(sys.argv[1], NOTES, None))
