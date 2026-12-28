"""Grade 1 Math M1-L06, MA.1.NSO.2.3: python3 l06.py <candidate root>."""
import sys
from g1math import Lesson, places, put, trio

L = Lesson(1, 6, "One More, Ten More: Bramble's Number Moves",
           {"skill": 'g1.math.nso.one_ten_more_less', "standard": 'MA.1.NSO.2.3', "prerequisites": ['MA.1.NSO.1.3'], "habits": ['MA.K12.MTR.5.1']})

L.text('goal', 'g-world', "Bramble plays a hopping game on the 120 chart. A small hop moves one space. A big jump moves a whole row. Each move makes a number one more, one less, ten more or ten less.")
L.text('goal', 'g-goal', "Goal: I can find the number that is one more, one less, ten more and ten less than a two-digit number.")
L.items('goal', 'g-before', ["You can show a number as tens and ones.", "A grown-up reads this lesson aloud with you."])
L.word('g-word1', 'One more', "The next number when you count on. One more than 40 is 41.")
L.word('g-word2', 'One less', "The number just before. One less than 40 is 39.")
L.word('g-word3', 'Ten more', "One more ten. Ten more than 23 is 33.")
L.word('g-word4', 'Ten less', "One ten fewer. Ten less than 23 is 13.")

L.text('teach', 't-head', "Bramble's Moves")
L.items('teach', 't-chart', ["One more or one less: the ones change.", "Ten more or ten less: the tens change, and the ones stay the same.",
                             "On the 120 chart, one space right is one more and one row down is ten more."])
L.text('teach', 't-idea1', "1. One more than 46 is 47. The ones go from 6 to 7.")
L.text('teach', 't-idea2', "2. One less than 46 is 45. The ones go from 6 to 5.")
L.text('teach', 't-idea3', "3. Ten more than 46 is 56. The tens go from 4 to 5. The ones stay 6.")
L.text('teach', 't-idea4', "4. Ten less than 46 is 36. The tens go from 4 to 3. The ones stay 6.")
L.text('teach', 't-idea5', "5. Watch a number ending in 9 or 0. One more than 39 is 40. One less than 40 is 39.")
L.text('teach', 't-idea6', "6. With ten-sticks, ten more is adding one stick of ten. Ten less is taking one stick of ten away. You do not need to count by ones.")

L.text('worked', 'w1-intro', "Worked Example 1: Find ten more than 58.")
L.step('w1-s1', "58 is 5 tens and 8 ones.")
L.step('w1-s2', "One more ten makes 6 tens and 8 ones: 68.")
L.text('worked', 'w2-intro', "Worked Example 2: Find one less than 70.")
L.step('w2-s1', "Counting back from 70, the number just before is 69.")
L.step('w2-s2', "One less than 70 is 69.")
L.text('worked', 'w3-intro', "Worked Example 3: Bramble is on 34 and moves to 24. Which move was it?")
L.step('w3-s1', "The ones stayed 4. The tens went from 3 to 2.")
L.step('w3-s2', "That is ten less.")

L.number('gp1', "What number is ten more than 27?", 37, "27 is 2 tens and 7 ones. One more ten: 3 tens and 7 ones is 37.", 'guided', hint="Change the tens. Keep the ones.")
L.number('gp2', "What number is one less than 50?", 49, "Counting back from 50, the number just before is 49.", 'guided', hint="Count back one.")
L.one('gp3', "Bramble is on 62 and moves to 72. Which move was it?", ['Ten more', 'One more', 'Ten less'], 1, "The tens went from 6 to 7 and the ones stayed 2: ten more.", 'guided', hint="Which digit changed?")

L.number('ip1', "What number is one more than 84?", 85, "One more than 84 is 85.", 'independent')
L.number('ip2', "What number is ten less than 91?", 81, "91 is 9 tens and 1 one. One ten fewer: 81.", 'independent')
L.number('ip3', "What number is ten more than 40?", 50, "4 tens and one more ten is 5 tens: 50.", 'independent')
L.number('ip4', "What number is one more than 69?", 70, "One more than 69 is 70. The tens go up.", 'independent')
L.number('ip5', "What number is ten less than 35?", 25, "35 is 3 tens and 5 ones. One ten fewer: 25.", 'independent')
L.number('ip6', "What number is one less than 13?", 12, "One less than 13 is 12.", 'independent')
L.one('ip7', "Bramble is on 57 and moves to 56. Which move was it?", ['Ten less', 'One more', 'One less'], 3, "The ones went from 7 to 6 and the tens stayed 5: one less.", 'independent')
L.one('ip8', "Which number is ten more than 89?", [90, 99, 79], 2, "8 tens and 9 ones with one more ten is 9 tens and 9 ones: 99.", 'independent')

L.written('ae1', "Use a 120 chart and a small toy as Bramble. A grown-up picks a starting number between 21 and 89. Move the toy one more, one less, ten more and ten less, and say each number. Then tell what stays the same when you move ten more. On a screen, a grown-up may type for you. On the printed page, write your four numbers.",
          ["Finds one more and one less by moving one space right and left.", "Finds ten more and ten less by moving one row down and up.",
           "Says each number correctly.", "Explains that the ones digit stays the same for ten more and ten less."],
          "Start 46. One more 47, one less 45, ten more 56, ten less 36. The 6 ones stay the same when I move ten more.", 'apply')
L.written('ext1', "Start at 15. Move ten more three times. What number do you land on? Tell how you know without counting by ones. On a screen, a grown-up may type for you.",
          ["Says 45.", "Explains that the tens go up by one each time while the 5 ones stay: 25, 35, 45."],
          "45. The tens went 2, 3, 4 and the 5 stayed: 25, 35, 45.", 'extension')

# Check pools: no hints, never a worksheet start number with the same move.
TEN = [('more', 16), ('more', 43), ('more', 78), ('more', 60), ('more', 57), ('less', 52), ('less', 29), ('less', 74), ('less', 30), ('less', 18)]
for way, n in TEN:
    ans = n + 10 if way == 'more' else n - 10
    L.number(f'c-ten-{way}-{n}', f"What number is ten {way} than {n}?", ans,
             f"{n} is {n // 10} tens and {n % 10} ones. Ten {way} changes the tens and keeps the ones: {ans}.", 'pool:ten-more-less', digits=3 if ans > 99 else 2)
ONE = [('more', 39), ('more', 55), ('more', 90), ('more', 21), ('less', 60), ('less', 47), ('less', 81), ('less', 42), ('less', 33), ('more', 99)]
for way, n in ONE:
    ans = n + 1 if way == 'more' else n - 1
    L.number(f'c-one-{way}-{n}', f"What number is one {way} than {n}?", ans,
             f"{'Counting on' if way == 'more' else 'Counting back'} from {n}, the next number is {ans}.", 'pool:one-more-less', digits=3 if ans > 99 else 2)
# Which move: each of the four moves is right twice or three times; the right move's place rotates.
MOVES = [(23, 24), (65, 55), (48, 58), (71, 70), (37, 47), (82, 81), (14, 15), (96, 86), (50, 60)]
NAMES = {1: 'One more', -1: 'One less', 10: 'Ten more', -10: 'Ten less'}
for (a, b), place in zip(MOVES, places(len(MOVES), 3, 61)):
    right = NAMES[b - a]
    others = [NAMES[d] for d in (1, -1, 10, -10) if NAMES[d] != right]
    wrongs = [others[(a // 10) % 3], others[(a // 10 + 1) % 3]]
    L.one(f'c-move-{a}-{b}', f"Bramble is on {a} and moves to {b}. Which move was it?", put(right, wrongs, place), place,
          f"From {a} to {b}, the {'ones' if abs(b - a) == 1 else 'tens'} changed: {right.lower()}.", 'pool:which-move')
L.check({"ten-more-less": 3, "one-more-less": 3, "which-move": 2}, {"ten-more-less": 2, "one-more-less": 2, "which-move": 1},
        ['ten-more-less', 'one-more-less', 'which-move'])

# Game practice (Freeze 2, Ace #3912): 12 choose-one items. No practice item pairs two numbers that a check pairs.
P_TEN = [('more', 24), ('more', 65), ('more', 81), ('less', 46), ('less', 97), ('less', 75)]
P_ONE = [('more', 18), ('more', 76), ('less', 64), ('less', 20)]
P_MOVE = [(34, 44), (59, 58)]
spots = places(12, 3, 'm1-l06-play')
n = 0
for way, v in P_TEN:
    ans = v + 10 if way == 'more' else v - 10
    L.one(f'play-m1-l06-{n + 1:02d}', f"What number is ten {way} than {v}?", [str(x) for x in put(ans, [ans + 1, ans - 1] if n % 2 else [ans - 1, ans + 1], spots[n])], spots[n],
          f"Ten {way} than {v} is {ans}.", 'practice:ten-more-less')
    n += 1
for way, v in P_ONE:
    ans = v + 1 if way == 'more' else v - 1
    L.one(f'play-m1-l06-{n + 1:02d}', f"What number is one {way} than {v}?", [str(x) for x in put(ans, [ans + 10, ans - 10] if n % 2 else [ans - 10, ans + 10], spots[n])], spots[n],
          f"One {way} than {v} is {ans}.", 'practice:one-more-less')
    n += 1
for a, b in P_MOVE:
    right = NAMES[b - a]
    others = [NAMES[d] for d in (1, -1, 10, -10) if NAMES[d] != right][:2]
    L.one(f'play-m1-l06-{n + 1:02d}', f"Bramble is on {a} and moves to {b}. Which move was it?", put(right, others, spots[n]), spots[n],
          f"From {a} to {b}: {right.lower()}.", 'practice:which-move')
    n += 1

NOTES = {
    "estimatedTimeMinutes": "15 to 20 minutes",
    "howToIntroduce": [
        "Read every part of this lesson aloud. Your child is not expected to read it alone.",
        "Use a 120 chart and a small toy. One space right or left is one more or one less. One row down or up is ten more or ten less.",
        "Show ten more with ten-sticks: add one stick and notice the ones did not change.",
        "Practice numbers ending in 9 and 0, where one more or one less changes the tens.",
        "In \"Apply and explain\" you pick a number and your child moves a toy on the chart. The app keeps what is typed and does not mark it. Tick each line of the answer key as you see or hear it.",
    ],
    "commonMisconceptions": [
        {"misconception": "Changing the ones for ten more, such as 27 and ten more is 28.", "coachingPrompt": "Ten more means one more ten. Which digit tells the tens?"},
        {"misconception": "Counting on by ones ten times and losing track.", "coachingPrompt": "Can you jump down one row instead? What stays the same?"},
        {"misconception": "Saying one less than 50 is 40.", "coachingPrompt": "One less is just one space back. What comes right before 50?"},
    ],
    "checkCoverage": [
        "Each mastery check has 8 questions; your child passes with no more than 2 wrong. Each review check has 5 questions; your child passes with no more than 1 wrong. Read each question aloud.",
        "Three questions ask for ten more or ten less than a number.",
        "Three questions ask for one more or one less, including numbers that end in 9 or 0.",
        "Two questions show a move from one number to another and ask which move it was.",
        "Moving on a 120 chart is in \"Apply and explain\" and is for you to watch.",
    ],
}

if __name__ == '__main__':
    print(L.write(sys.argv[1], NOTES, None))
