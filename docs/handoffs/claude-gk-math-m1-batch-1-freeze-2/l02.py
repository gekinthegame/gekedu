"""Kindergarten Math M1-L02, MA.K.NSO.1.1 part 2 of 2: python3 l02.py <candidate root>."""
import sys
from gkmath import Lesson, count_frames, dots

L = Lesson(1, 2, 'Lily Pad Count: Counting to 20 and Counting a Moved Group',
           {"skill": 'gk.math.nso.count_write_to_20', "standard": 'MA.K.NSO.1.1', "prerequisites": [], "habits": ['MA.K12.MTR.2.1']})

L.text('goal', 'g-world', "So many frogs are on the lily pads today! There are more than 10. Pip needs bigger numbers to count them all.")
L.text('goal', 'g-goal', "Goal: I can count up to 20 things and write the number. I know the number stays the same when the things are moved.")
L.items('goal', 'g-before', ["You can count up to 10 things and write the number.", "A grown-up reads this lesson aloud with you."])
L.word('g-word1', 'Full ten-frame', "A ten-frame with a dot in every space. It holds 10.")
L.word('g-word2', 'Count on', "To keep counting from a number you already know, such as 10, 11, 12.")
L.word('g-word3', 'Rearrange', "To move things into a new place or shape.")

L.text('teach', 't-head', "Counting Past 10")
L.items('teach', 't-chart', [
    "After 10 come 11, 12, 13, 14, 15, 16, 17, 18, 19, 20.",
    "A full ten-frame is 10. Count on from 10.",
    "Moving things does not change how many there are.",
])
L.text('teach', 't-idea1', "1. The first ten-frame is full. That is 10. Count on with the next dots: 11, 12, 13. There are 13.", count_frames(13))
L.text('teach', 't-idea2', "2. Two full ten-frames are 20.", count_frames(20))
L.text('teach', 't-idea3', "3. We write these numbers with two digits: 11, 12, 13, 14, 15, 16, 17, 18, 19, 20.")
L.text('teach', 't-idea4', "4. Pip counts 12 shells in a line. Then he pushes them into a ring. He did not add any. He did not take any away. There are still 12.")
L.text('teach', 't-idea5', "5. So after you count a group, you can move it and still know how many. You do not need to count again.")
L.text('teach', 't-idea6', "6. To count more than 10 things, put them in a line, in rows or in a ring first. Then each one is easy to count one time.")

L.text('worked', 'w1-intro', "Worked Example 1: How many frogs? Each dot is one frog.", count_frames(15))
L.step('w1-s1', "The first ten-frame is full. That is 10.")
L.step('w1-s2', "Count on: 11, 12, 13, 14, 15.")
L.step('w1-s3', "The last number is 15. There are 15 frogs. Write 15.")
L.text('worked', 'w2-intro', "Worked Example 2: How many bees? Each dot is one bee.", count_frames(18))
L.step('w2-s1', "The first ten-frame is full: 10. Count on: 11, 12, 13, 14, 15, 16, 17, 18.")
L.step('w2-s2', "The last number is 18. There are 18 bees. Write 18.")
L.text('worked', 'w3-intro', "Worked Example 3: Pip counts 16 acorns in two rows. Then he pushes them into a ring. How many acorns are in the ring?")
L.step('w3-s1', "No acorn was added. No acorn was taken away.")
L.step('w3-s2', "The acorns only moved. There are still 16 acorns.")

L.number('gp1', f"Each dot is one frog. Count the frogs: {dots(12)}. Write the number.", 12,
         "The first two groups make 10. Count on: 11, 12. The last number is 12.", 'guided',
         hint="Each full group has 5. Two full groups are 10. Count on from 10.")
L.number('gp2', f"Each dot is one fish. Count the fish: {dots(17)}. Write the number.", 17,
         "The first two groups make 10. Count on: 11, 12, 13, 14, 15, 16, 17.", 'guided',
         hint="Two full groups are 10. Count on.")
L.one('gp3', "Pip counts 14 ducks in a line. The ducks swim into a ring. How many ducks are there now?", [13, 14, 15], 2,
      "The ducks only moved. None came and none left, so there are still 14.", 'guided',
      hint="Did any ducks come or go?")

for id, one, many, n in [('ip1', 'turtle', 'turtles', 11), ('ip2', 'bird', 'birds', 14), ('ip3', 'snail', 'snails', 19),
                         ('ip4', 'bee', 'bees', 16), ('ip5', 'crab', 'crabs', 20), ('ip6', 'duck', 'ducks', 13)]:
    L.number(id, f"Each dot is one {one}. Count the {many}: {dots(n)}. Write the number.", n,
             f"Two full groups of 5 make 10. Count on to {n}. There are {n} {many}.", 'independent')
L.one('ip7', "Pip counts 18 shells in two rows. He puts them all in one long line. How many shells are there now?", [18, 17, 20], 1,
      "The shells only moved. There are still 18.", 'independent')
L.one('ip8', "Pip counts 11 leaves in a ring. He puts them in a line. How many leaves are there now?", [10, 12, 11], 3,
      "The leaves only moved. There are still 11.", 'independent')

L.written('ae1', "Get more than 10 small things, such as beans or blocks. Use 20 or fewer. Put them in a line or in rows. Count them and write the number. Now move the same things into a ring. Do not count again. Tell a grown-up how many there are now and how you know. On a screen, a grown-up may type for you. On the printed page, write the number, and a grown-up writes what you said on the lines.",
          ["Starts with the things in a line or in rows, and counts each thing once, saying the numbers past 10 in order.", "Writes the number counted with two digits in the right order.",
           "After the things are moved into a ring, says the same number without counting again.", "Explains that none were added and none were taken away. The grown-up writes the child's words."],
          "I counted 15 beans in rows. I made a ring. There are still 15 because I only moved them. 15", 'apply')
L.written('ext1', "Count 12 small things. Put them in a line. Now make 2 rows with them. Now make a ring. Each time, tell a grown-up how many there are. What stays the same? On a screen, a grown-up may type for you. On the printed page, write the number on the lines.",
          ["Says 12 each time.", "Says that the number stays the same and only the shape changes."],
          "12, 12, 12. The number stays the same. Only the shape is new.", 'extension')

for n in range(11, 21):
    L.number(f'c-dots-{n}', f"Count the dots: {dots(n)}. Write the number.", n,
             f"Two full groups of 5 make 10. Count on to {n}.", 'pool:count-dots')
# The right number is the least, the middle and the greatest choice about equally often.
MOVED = [(12, 'frogs', 'in a line', 'hop into a ring', [12, 13, 14]), (15, 'ducks', 'in two rows', 'swim into one long line', [14, 15, 16]),
         (17, 'shells', 'in two rows', 'are pushed into a ring', [15, 16, 17]), (20, 'acorns', 'in a ring', 'are put in two rows', [19, 20, 18]),
         (13, 'bees', 'in a line', 'fly into two rows', [13, 14, 15]), (19, 'leaves', 'in a ring', 'are put in a line', [20, 19, 18]),
         (16, 'fish', 'in two rows', 'swim into a ring', [14, 15, 16]), (11, 'snails', 'in a ring', 'move into a line', [12, 13, 11])]
for n, things, before, after, options in MOVED:
    L.one(f'c-moved-{n}', f"Pip counts {n} {things} {before}. Then the {things} {after}. How many {things} are there now?", options, options.index(n) + 1,
          f"The {things} only moved. None were added and none were taken away, so there are still {n}.", 'pool:moved-group')
L.check({"count-dots": 5, "moved-group": 3}, {"count-dots": 2, "moved-group": 2}, ['count-dots', 'moved-group'])

def tap(id, n, options, where='game'):
    L.one(id, f"Count the dots: {dots(n)}  How many?", options, options.index(n) + 1, f"Count 10, then count on. The last number is {n}.", where)
tap('k-tut', 11, [10, 11, 12])
for id, n, options in [('k-a1', 12, [12, 13, 11]), ('k-a2', 14, [13, 15, 14]), ('k-a3', 13, [13, 12, 14]), ('k-a4', 15, [16, 15, 14]),
                       ('k-b1', 17, [18, 16, 17]), ('k-b2', 19, [19, 20, 18]), ('k-b3', 18, [17, 18, 19]), ('k-b4', 20, [20, 19, 10])]:
    tap(id, n, options)
L.one('k-boss-1', "Pip counts 13 shells in a line. He pushes them into a ring. How many shells now?", [12, 13, 14], 2, "The shells only moved. There are still 13.", 'game')
L.number('k-boss-2', f"Count the dots: {dots(16)}  Tap the number.", 16, "Count 10, then count on: 11, 12, 13, 14, 15, 16.", 'game')
L.one('k-boss-3', "Pip counts 19 bees in two rows. The bees fly into a ring. How many bees now?", [20, 18, 19], 3, "The bees only moved. There are still 19.", 'game')
L.number('k-boss-4', f"Count the dots: {dots(14)}  Tap the number.", 14, "Count 10, then count on: 11, 12, 13, 14.", 'game')
for id, n, options in [('k-x1', 11, [11, 12, 10]), ('k-x2', 16, [17, 15, 16]), ('k-x3', 18, [18, 16, 19]), ('k-x4', 15, [13, 15, 17])]:
    tap(id, n, options, 'bonus:k-bonus')
L.stage('count-1', [('tutorial', ['k-tut']), ('main', ['k-a1', 'k-a2']), ('main', ['k-a3', 'k-a4']), ('boss', ['k-boss-1', 'k-boss-2'])])
L.stage('count-2', [('main', ['k-b1', 'k-b2']), ('main', ['k-b3', 'k-b4']), ('bonus', ('k-bonus', 2)), ('boss', ['k-boss-3', 'k-boss-4'])])

NOTES = {
    "estimatedTimeMinutes": "15 to 20 minutes, in one or two short sittings",
    "howToIntroduce": [
        "Read every part of this lesson aloud. Your child is not expected to read it alone.",
        "Count real things past 10 together, such as 14 beans. Say the teen numbers slowly: they are the hardest number names.",
        "Show a full ten-frame as 10 and count on from it. Your child need not count the first ten dots one by one each time.",
        "Count a group in a line, then push it into a ring or into rows and ask \"How many now?\" Praise an answer given without counting again.",
        "Two-digit numbers are new. Your child may write 31 for 13. Say the number together and point to each digit.",
        "The questions show dots in groups of five for your child to count. No number is printed beside them. If a screen reader does not speak each dot, or the dots are hard to see, set out the same number of small things in rows for your child to count instead.",
        "In \"Apply and explain\" your child counts and moves real things. The app keeps what is typed and does not mark it. Tick each line of the answer key as you see or hear it.",
    ],
    "commonMisconceptions": [
        {"misconception": "Skipping or mixing up teen numbers, such as 13, 15, 16.", "coachingPrompt": "Let us say them together and touch one thing for each number."},
        {"misconception": "Counting the moved group again from 1.", "coachingPrompt": "Did we add any? Did we take any away? So how many are there?"},
        {"misconception": "Thinking a long line has more than the same things in a small ring.", "coachingPrompt": "Let us count the line. Now I push it together. Count again and see."},
        {"misconception": "Writing the digits in the wrong order, such as 71 for 17.", "coachingPrompt": "Seventeen starts with a 1 for the ten. Which digit comes first?"},
    ],
    "checkCoverage": [
        "Each mastery check has 8 questions. Your child passes with no more than 2 wrong. Read each question aloud.",
        "Five questions show 11 to 20 dots in groups of five. Your child counts them and types the number. The number is not shown anywhere.",
        "Three questions tell about a group that was counted and then moved. Your child picks how many there are now.",
        "In those three questions the right number is always the number in the story, because that is the idea being checked. Ask your child to say why, so you know it is not a guess.",
        "The check shows dots in rows only. Counting real things in a line, in rows and in a ring, and saying why the number stays the same after a move, are for you to see and hear in \"Apply and explain\".",
    ],
}

if __name__ == '__main__':
    print(L.write(sys.argv[1], NOTES, None))
