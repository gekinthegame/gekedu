"""Grade 1 Math M3-L02, MA.1.NSO.2.5: python3 l02.py <candidate root>."""
import sys
from g1math import Lesson, line, places, put, trio

L = Lesson(3, 2, 'Reef Line Subtraction: Taking a One-Digit Number from a Two-Digit Number',
           {"skill": 'g1.math.nso.subtract_one_digit', "standard": 'MA.1.NSO.2.5', "prerequisites": ['MA.1.NSO.2.4', 'MA.1.AR.2.1'],
            "habits": ['MA.K12.MTR.5.1']})

L.text('goal', 'g-world', "The reef shop sells shells, and Marina keeps track of how many are left. She uses a reef line, a number line drawn along the sand, to count back or count on.")
L.text('goal', 'g-goal', "Goal: I can subtract a one-digit number from a two-digit number by counting back or counting on along a number line, and by breaking a ten into ones when I need to.")
L.items('goal', 'g-before', ["You can add a one-digit number to a two-digit number.", "You know that subtraction can be an unknown addend: 9 − 4 asks 4 and what make 9.",
                             "A grown-up reads this lesson aloud with you."])
L.word('g-word1', 'Count back', "Start at the bigger number and jump back one at a time.")
L.word('g-word2', 'Count on', "Start at the smaller number and count up to the bigger number. The number of jumps is the answer.")
L.word('g-word3', 'Break a ten', "Trade 1 ten for 10 ones when there are not enough ones to take away.")

L.text('teach', 't-head', "Marina's Reef Line Ways")
L.items('teach', 't-chart', ["Count back from the bigger number.", "Or count on from the number you take away.",
                             "Jump to a ten first when it helps.", "If there are not enough ones, break a ten into 10 ones."])
L.text('teach', 't-idea1', "1. Count back: for 45 − 3, start at 45 and jump back 3: 44, 43, 42. The answer is 42.", line(40, 50))
L.text('teach', 't-idea2', "2. Count on: 37 − 6 asks what number added to 6 makes 37. Count on from 6 to 10 (4), then 10 to 37 (27). 4 and 27 make 31. So 37 − 6 = 31.")
L.text('teach', 't-idea3', "3. Jump to a ten: for 52 − 7, jump back 2 to reach 50, then 5 more to reach 45. 2 and 5 make the 7 you took away.")
L.text('teach', 't-idea4', "4. Break a ten: 64 is 6 tens and 4 ones. To take away 8 ones, break 1 ten into 10 ones. Now there are 5 tens and 14 ones. 14 − 8 = 6, so 64 − 8 = 56.")
L.text('teach', 't-idea5', "5. Check by adding: if 64 − 8 = 56, then 56 + 8 should be 64.")

L.text('worked', 'w1-intro', "Worked Example 1: The shop had 52 shells. Marina sold 7. How many are left?")
L.step('w1-s1', "Start at 52. Jump back 2 to reach 50.")
L.step('w1-s2', "7 is 2 and 5. Jump back 5 more: 45. There are 45 shells left.")
L.text('worked', 'w2-intro', "Worked Example 2: 37 − 6.")
L.step('w2-s1', "There are 7 ones, enough to take away 6 ones. 7 − 6 = 1.")
L.step('w2-s2', "3 tens and 1 one is 31.")

# Number families {two-digit, one-digit, difference} are kept to one part each: teaching (45, 3) (37, 6) (52, 7) (64, 8),
# the worksheet, the checks and the game practice.
L.number('gp1', "Start at 28 on the reef line and count back 5. What is 28 − 5?", 23, "27, 26, 25, 24, 23. So 28 − 5 = 23.", 'guided',
         hint="Jump back one at a time, 5 jumps.", figure=line(20, 30))
L.number('gp2', "What is 43 − 6?", 37, "Jump back 3 to reach 40, then 3 more to reach 37.", 'guided', hint="Jump back to 40 first. How many jumps are left?")
L.one('gp3', "Which addition helps you find 35 − 9?", ['35 + 9 = 44', '9 + 26 = 35', '9 − 5 = 4'], 2,
      "35 − 9 asks what number added to 9 makes 35. 9 + 26 = 35, so 35 − 9 = 26.", 'guided', hint="What number added to 9 makes 35?")
L.number('ip1', "What is 59 − 4?", 55, "9 ones take away 4 ones leaves 5 ones. 5 tens and 5 ones is 55.", 'independent')
L.number('ip2', "What is 76 − 5?", 71, "6 ones take away 5 ones leaves 1 one. 7 tens and 1 one is 71.", 'independent')
L.number('ip3', "What is 32 − 7?", 25, "Jump back 2 to reach 30, then 5 more to reach 25.", 'independent')
L.number('ip4', "What is 81 − 3?", 78, "Jump back 1 to reach 80, then 2 more to reach 78.", 'independent')
L.number('ip5', "What is 60 − 8?", 52, "Break a ten: 5 tens and 10 ones. 10 − 8 = 2. 5 tens and 2 ones is 52.", 'independent')
L.number('ip6', "Marina had 24 starfish stickers. She gave away 6. How many stickers does she have left?", 18, "Jump back 4 to reach 20, then 2 more to reach 18.", 'independent')
L.number('ip7', "Start at 47 on the reef line and count back 4. Where do you land?", 43, "46, 45, 44, 43. You land on 43.", 'independent', figure=line(40, 50))
L.one('ip8', "What is 54 − 8?", ['56', '45', '46'], 3, "Jump back 4 to reach 50, then 4 more to reach 46.", 'independent')

L.written('ae1', "Draw a reef line from 30 to 50, or use a printed number line. A grown-up gives you two problems: one like 47 − 3 and one like 42 − 6, where you pass a ten. Show the jumps for each and tell the answer. Then check one answer by adding. On a screen, a grown-up may type for you. On the printed page, write each answer and your check.",
          ["Starts at the bigger number (or counts on from the number taken away).", "Shows the right number of jumps.",
           "Gives both answers correctly.", "Checks one answer with an addition that gives back the starting number."],
          "47 − 3: 46, 45, 44. 44. 42 − 6: back 2 to 40, then 4 more to 36. Check: 36 + 6 = 42.", 'apply')
L.written('ext1', "Marina takes a one-digit number away from 50 and gets 43. What number did she take away? Show how you know. On a screen, a grown-up may type for you.",
          ["Says 7.", "Shows the jumps from 43 up to 50, or from 50 back to 43, or an addition such as 43 + 7 = 50."],
          "7. Count on from 43: 44, 45, 46, 47, 48, 49, 50. That is 7 jumps.", 'extension')

NO_BREAK = [(39, 5), (48, 2), (67, 4), (86, 6), (95, 3), (29, 8), (57, 7), (74, 1), (18, 6), (99, 9)]
BREAK = [(41, 5), (53, 8), (62, 4), (70, 7), (84, 9), (26, 9), (93, 6), (35, 7), (71, 2), (50, 3)]
for pool, pairs in (('subtract-no-break', NO_BREAK), ('subtract-break-ten', BREAK)):
    for i, (a, b) in enumerate(pairs):
        d = a - b
        prompt = f"What number added to {b} makes {a}?" if i % 4 == 3 else f"What is {a} − {b}?"
        why = (f"{a % 10} ones take away {b} ones leaves {a % 10 - b} ones, so {a} − {b} = {d}." if a % 10 >= b else
               f"Jump back {a % 10} to reach {a - a % 10}, then {b - a % 10} more to reach {d}." if a % 10 else
               f"Break a ten: {a // 10 - 1} tens and 10 ones. 10 − {b} = {10 - b}, so {a} − {b} = {d}.")
        L.number(f'c-sub-{a}-{b}', prompt, d, why + f" Check: {d} + {b} = {a}.", f'pool:{pool}')
L.check({"subtract-no-break": 4, "subtract-break-ten": 4}, {"subtract-no-break": 2, "subtract-break-ten": 3}, ['subtract-no-break', 'subtract-break-ten'])

PRACTICE = [(47, 3), (58, 6), (65, 2), (89, 7), (36, 4), (22, 5), (44, 9), (61, 8), (73, 6), (90, 4), (55, 7), (82, 5)]
spots = places(len(PRACTICE), 3, 'm3-l02')
for n, (a, b) in enumerate(PRACTICE):
    d = a - b
    wrongs, _ = trio(d, n)
    pool = 'subtract-no-break' if a % 10 >= b else 'subtract-break-ten'
    L.one(f'play-m3-l02-{n + 1:02d}', f"What is {a} − {b}?", [str(v) for v in put(d, wrongs, spots[n])], spots[n], f"{a} − {b} = {d}.", f'practice:{pool}')

NOTES = {
    "estimatedTimeMinutes": "20 minutes",
    "howToIntroduce": [
        "Read every part of this lesson aloud. Your child is not expected to read it alone.",
        "Draw a number line on paper or tape one on the floor. Let your child hop back along it for problems like 45 − 3.",
        "For problems that pass a ten, such as 52 − 7, jump back to the ten first (52 to 50), then jump the rest.",
        "Show counting on as well: 37 − 6 asks what number added to 6 makes 37. Some children find counting on easier.",
        "With bundles of 10 straws, show breaking a ten: open one bundle when there are not enough loose straws.",
        "In \"Apply and explain\" your child shows jumps on a number line and checks an answer by adding. The app keeps what is typed and does not mark it. Tick each line of the answer key as you see it.",
    ],
    "commonMisconceptions": [
        {"misconception": "Counting the starting number as the first jump: 45 − 3 as 43.", "coachingPrompt": "Put your finger on 45. Now jump. Where do you land after one jump?"},
        {"misconception": "Taking the smaller ones digit from the larger: 52 − 7 as 55, because 7 − 2 = 5.", "coachingPrompt": "You have 2 ones and need to take away 7. Do you have enough? Break a ten."},
        {"misconception": "Forgetting the ten that was broken: 52 − 7 as 55 after breaking.", "coachingPrompt": "You opened one ten. How many tens are left now?"},
    ],
    "checkCoverage": [
        "Each mastery check has 8 questions; your child passes with no more than 2 wrong. Each review check has 5 questions; your child passes with no more than 1 wrong. Read each question aloud.",
        "Half the questions take away ones when there are enough ones, and half need a ten broken or passed. Some are asked as \"what number added to 7 makes 35?\".",
        "The worksheet, the checks and any game practice use different numbers.",
        "Showing jumps on a number line and checking by adding are in \"Apply and explain\" and are for you to watch.",
    ],
}

if __name__ == '__main__':
    print(L.write(sys.argv[1], NOTES, None))
