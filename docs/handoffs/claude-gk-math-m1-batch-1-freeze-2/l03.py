"""Kindergarten Math M1-L03, MA.K.NSO.1.2: python3 l03.py <candidate root>."""
import sys
from gkmath import Lesson, count_frames, dots

L = Lesson(1, 3, 'Acorns for Everyone: Counting Out a Number of Objects',
           {"skill": 'gk.math.nso.count_out_to_20', "standard": 'MA.K.NSO.1.2', "prerequisites": ['MA.K.NSO.1.1'], "habits": ['MA.K12.MTR.1.1']})

L.text('goal', 'g-world', "Pip is having a picnic at the springs. Each friend asks for some acorns. Pip must count out just the right number from the big basket.")
L.text('goal', 'g-goal', "Goal: When I hear or see a number up to 20, I can count out that many things.")
L.items('goal', 'g-before', ["You can count up to 20 things.", "You know the numerals 0 to 20.", "A grown-up reads this lesson aloud with you."])
L.word('g-word1', 'Count out', "To take things one at a time from a bigger group until you have the number you need.")
L.word('g-word2', 'Stop number', "The number you were asked for. When you say it, you stop.")

L.text('teach', 't-head', "How Pip Counts Out")
L.items('teach', 't-chart', [
    "Hear or read the number. Keep it in your head.",
    "Move one thing at a time and say one number.",
    "Stop when you say the stop number.",
])
L.text('teach', 't-idea1', "1. Duck asks for 4 acorns. The stop number is 4. Pip moves one acorn and says 1. He moves the next and says 2. Then 3. Then 4. Stop!")
L.text('teach', 't-idea2', "2. Pip put out 4 acorns. The basket still has more in it. Counting out means you stop at the stop number, even when there are more to take.", count_frames(4))
L.text('teach', 't-idea3', "3. Put the things you count out in their own place, away from the basket. Then you know which ones you have counted.")
L.text('teach', 't-idea4', "4. The number can be said aloud, such as \"seven\". It can be written, such as 7. Count out the same way.")
L.text('teach', 't-idea5', "5. For a number past 10, fill a ten-frame first. Then keep going. For 13, fill 10 and count on: 11, 12, 13. Stop!", count_frames(13))
L.text('teach', 't-idea6', "6. If the number is 0, you put out nothing.")
L.text('teach', 't-idea7', "7. Check your work. Count the things you put out. Is it the stop number?")

L.text('worked', 'w1-intro', "Worked Example 1: Turtle asks for 6 acorns.")
L.step('w1-s1', "The stop number is 6.")
L.step('w1-s2', "Move one acorn at a time: 1, 2, 3, 4, 5, 6. Stop!", count_frames(6))
L.step('w1-s3', "Check: count the acorns you put out. 6. That is right.")
L.text('worked', 'w2-intro', "Worked Example 2: Pip reads the number 12 on Frog's card.")
L.step('w2-s1', "The stop number is 12.")
L.step('w2-s2', "Fill one ten-frame: 10. Count on: 11, 12. Stop!", count_frames(12))
L.text('worked', 'w3-intro', "Worked Example 3: Bee asked for 8 acorns. Pip put out this many. Is it right?", count_frames(9))
L.step('w3-s1', "Count the acorns: 9.")
L.step('w3-s2', "9 is not the stop number. Pip went past 8. He puts 1 back. Now there are 8.")

L.one('gp1', "Duck asks for 5 acorns. Which row has 5?", [dots(4), dots(5), dots(6)], 2,
      "Count each row. The row with 5 dots has 5.", 'guided', hint="Count the dots in each row. Stop at the row with 5.")
L.one('gp2', f"Frog asked for 7 acorns. Pip put out these: {dots(7)}. Did Pip put out 7?", ["Yes", "No"], 1,
      "Count the dots: 7. That is the stop number.", 'guided', hint="Count the dots. Is the last number 7?")
L.number('gp3', f"Snail asked for 10 acorns. Pip has put out these so far: {dots(8)}. How many acorns are out now?", 8,
         "Count the dots: 8. Pip has not reached 10 yet.", 'guided', hint="Count the dots.")

L.one('ip1', "Bee asks for 3 acorns. Which row has 3?", [dots(3), dots(5), dots(4)], 1, "The row with 3 dots has 3.", 'independent')
L.one('ip2', "Crab asks for 8 acorns. Which row has 8?", [dots(7), dots(6), dots(8)], 3, "The row with 8 dots has 8.", 'independent')
L.one('ip3', f"Bird asked for 11 acorns. Pip put out these: {dots(12)}. Did Pip put out 11?", ["Yes", "No"], 2,
      "Count the dots: 10, then 11, 12. There are 12, not 11.", 'independent')
L.one('ip4', f"Turtle asked for 15 acorns. Pip put out these: {dots(15)}. Did Pip put out 15?", ["Yes", "No"], 1,
      "Count the dots: 10, then 11, 12, 13, 14, 15. There are 15.", 'independent')
L.one('ip5', "Fish asks for 0 acorns. What does Pip put out?", ["1 acorn", "Nothing", "10 acorns"], 2, "Zero means none. Pip puts out nothing.", 'independent')
L.one('ip6', "Pip is counting out 6 acorns. He has said 1, 2, 3, 4, 5, 6. What does he do now?", ["Stop", "Take one more", "Start again at 1"], 1,
      "6 is the stop number. When you say it, you stop.", 'independent')
L.one('ip7', "Duck asks for 9 acorns. Which row has 9?", [dots(10), dots(9), dots(8)], 2, "The row with 9 dots has 9.", 'independent')
L.number('ip8', f"Frog asked for 20 acorns. Pip has put out these so far: {dots(18)}. How many acorns are out?", 18,
         "Count the dots: 10, then 11 to 18. There are 18. Pip needs to keep going to 20.", 'independent')

L.written('ae1', "Start with a pile of 25 or more small things. A grown-up says a number from 1 to 10. Count out that many from the pile. Put them all back. Next the grown-up writes down a number from 11 to 20. Count out that many and put them back. Last, the grown-up asks for 0. Tell how you knew when to stop each time. On a screen, a grown-up may type for you. On the printed page, a grown-up may write your words on the lines.",
          ["Takes one thing at a time and says one number for it.", "Stops at the number asked for and leaves the rest in the pile.",
           "Counts out the right number when the number is said aloud.", "Counts out the right number when the number is written.",
           "Puts out nothing when asked for 0.", "Says that the number asked for told when to stop."],
          "You said 7. I took one at a time and stopped when I said 7. You wrote 14. I counted to 14 and stopped. For 0 I took none.", 'apply')
L.written('ext1', "Count out 10 small things. A grown-up asks for 12. Do you start again at 1, or can you keep going? Show what you do and tell why. On a screen, a grown-up may type for you. On the printed page, a grown-up may write your words on the lines.",
          ["Keeps the 10 and adds two more, counting 11, 12.", "Explains that the 10 are already counted."],
          "I keep my 10. I count on: 11, 12. Now I have 12.", 'extension')

# The target is the shortest, the middle and the longest row four times each, and sits in each option place four times.
ROWS = [(2, [2, 3, 4]), (4, [5, 4, 6]), (5, [6, 7, 5]), (6, [4, 5, 6]), (7, [6, 7, 8]), (8, [8, 6, 7]), (9, [10, 9, 8]), (10, [10, 8, 9]),
        (12, [11, 12, 13]), (14, [14, 12, 13]), (11, [13, 12, 11]), (13, [12, 14, 13])]
FRIENDS = ['Duck', 'Frog', 'Turtle', 'Bee', 'Snail', 'Crab', 'Bird', 'Fish', 'Duck', 'Frog', 'Turtle', 'Bee']
assert sorted(sorted(o).index(n) for n, o in ROWS) == [0] * 4 + [1] * 4 + [2] * 4 and sorted(o.index(n) for n, o in ROWS) == [0] * 4 + [1] * 4 + [2] * 4
for (n, options), friend in zip(ROWS, FRIENDS):
    L.one(f'c-row-{n}', f"{friend} asks for {n} acorns. Which row has {n}?", [dots(o) for o in options], options.index(n) + 1,
          f"Count each row. The row with {n} dots has {n}.", 'pool:pick-the-row')
RIGHT = [(3, 3), (6, 7), (9, 9), (10, 9), (13, 13), (16, 15), (17, 17), (19, 20), (11, 12), (20, 20), (5, 4), (8, 8)]
for asked, shown in RIGHT:
    same = asked == shown
    L.one(f'c-right-{asked}', f"Pip was asked for {asked} acorns. He put out these: {dots(shown)}. Did Pip put out {asked}?", ["Yes", "No"], 1 if same else 2,
          (f"Count the dots: {shown}. That is the number asked for." if same else f"Count the dots: {shown}. That is not {asked}."),
          'pool:is-it-right')
L.check({"pick-the-row": 4, "is-it-right": 4}, {"pick-the-row": 2, "is-it-right": 2}, ['pick-the-row', 'is-it-right'])

def row(id, n, options, where='game'):
    L.one(id, f"Pip needs {n} acorns. Which row has {n}?", [dots(o) for o in options], options.index(n) + 1, f"The row with {n} dots has {n}.", where)
row('k-tut', 2, [1, 2, 3])
for id, n, options in [('k-a1', 3, [3, 4, 5]), ('k-a2', 5, [4, 3, 5]), ('k-a3', 4, [4, 3, 5]), ('k-a4', 6, [8, 6, 7]),
                       ('k-b1', 7, [8, 9, 7]), ('k-b2', 9, [9, 10, 8]), ('k-b3', 8, [6, 8, 7]), ('k-b4', 10, [10, 11, 12])]:
    row(id, n, options)
L.one('k-boss-1', "Pip counts out 5 acorns. He says 1, 2, 3, 4, 5. What now?", ["Stop", "Take more"], 1, "5 is the stop number, so Pip stops.", 'game')
L.one('k-boss-2', "Pip needs 11 acorns. Which row has 11?", [dots(10), dots(11), dots(9)], 2, "The row with 11 dots has 11.", 'game')
L.one('k-boss-3', "Pip needs 0 acorns. What does he put out?", ["Nothing", "1 acorn"], 1, "Zero means none.", 'game')
L.one('k-boss-4', "Pip needs 13 acorns. Which row has 13?", [dots(13), dots(14), dots(15)], 1, "The row with 13 dots has 13.", 'game')
for id, n, options in [('k-x1', 1, [1, 2, 3]), ('k-x2', 6, [5, 7, 6]), ('k-x3', 8, [8, 6, 9]), ('k-x4', 12, [11, 12, 13])]:
    row(id, n, options, 'bonus:k-bonus')
L.stage('count-out-1', [('tutorial', ['k-tut']), ('main', ['k-a1', 'k-a2']), ('main', ['k-a3', 'k-a4']), ('boss', ['k-boss-1', 'k-boss-2'])])
L.stage('count-out-2', [('main', ['k-b1', 'k-b2']), ('main', ['k-b3', 'k-b4']), ('bonus', ('k-bonus', 2)), ('boss', ['k-boss-3', 'k-boss-4'])])

NOTES = {
    "estimatedTimeMinutes": "15 to 20 minutes, in one or two short sittings",
    "howToIntroduce": [
        "Read every part of this lesson aloud. Your child is not expected to read it alone.",
        "This skill needs real things. Put a pile of 25 or more small things on the table, such as dry beans, and a plate to count onto. With 25 or more, some are always left over, even when you ask for 20. Put them all back in the pile before each new number.",
        "Say a number and have your child move that many onto the plate, one at a time. Then write a number and do the same.",
        "Counting out is harder than counting a group, because your child must remember the stop number while counting. If your child sails past it, say the number again before starting.",
        "Have your child check by counting what is on the plate.",
        "Ask for 0 once as well. Your child should put out nothing.",
        "Some questions show dots for your child to count, with no number printed beside them. If a screen reader does not speak each dot, or the dots are hard to see, set out the same number of small things instead.",
        "\"Apply and explain\" is the heart of this lesson and no screen can mark it. Watch your child count out, and tick each line of the answer key as you see it.",
    ],
    "commonMisconceptions": [
        {"misconception": "Counting past the number asked for, often taking the whole pile.", "coachingPrompt": "What number are you stopping at? Say it before you start."},
        {"misconception": "Taking a handful instead of one at a time.", "coachingPrompt": "One thing, one number. Slide each one over by itself."},
        {"misconception": "Mixing the counted things back in with the pile.", "coachingPrompt": "Where is the place for the ones you have counted?"},
        {"misconception": "Not knowing what to do for 0.", "coachingPrompt": "Zero means none. How many do you put on the plate?"},
    ],
    "checkCoverage": [
        "Each mastery check has 8 questions. Your child passes with no more than 2 wrong. Read each question aloud.",
        "Four questions name a number from 2 to 14 and show three rows of dots. Your child picks the row with that many. The right row is the shortest, the middle or the longest equally often.",
        "Four questions show a row of up to 20 dots and ask whether Pip put out the number he was asked for. Your child counts and answers Yes or No. Half are Yes.",
        "A screen can only check that your child knows what the right number of things looks like. It cannot see your child count out real things. Only you can see that, in \"Apply and explain\".",
    ],
}

if __name__ == '__main__':
    print(L.write(sys.argv[1], NOTES, None))
