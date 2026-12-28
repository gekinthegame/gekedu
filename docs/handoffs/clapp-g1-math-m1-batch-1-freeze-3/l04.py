"""Grade 1 Math M1-L04, MA.1.NSO.1.3: python3 l04.py <candidate root>."""
import sys
from g1math import Lesson, places, put, trio

L = Lesson(1, 4, 'Bundles of Ten: Building Numbers with Tens and Ones',
           {"skill": 'g1.math.nso.tens_and_ones', "standard": 'MA.1.NSO.1.3', "prerequisites": ['MA.1.NSO.1.2'], "habits": ['MA.K12.MTR.2.1']})


def tens(n):
    return f"{n} ten" + ('' if n == 1 else 's')


def ones(n):
    return f"{n} one" + ('' if n == 1 else 's')


L.text('goal', 'g-world', "Bramble collects sticks for the Giggle Grove bonfire. Bramble ties every 10 sticks into a bundle. A number of sticks can be shown with bundles and loose sticks in more than one way. Let us build numbers with Bramble!")
L.text('goal', 'g-goal', "Goal: I can show a two-digit number as tens and ones in more than one way, with objects, drawings and equations.")
L.items('goal', 'g-before', ["You can read and write numbers to 100.", "A grown-up reads this lesson aloud with you."])
L.word('g-word1', 'Ten', "A group of 10 ones, like a bundle of 10 sticks.")
L.word('g-word2', 'Ones', "Single things that are not in a group of ten.")
L.word('g-word3', 'Compose', "Put parts together to make a number.")
L.word('g-word4', 'Decompose', "Break a number apart into parts.")

L.text('teach', 't-head', "Bundles and Loose Sticks")
L.items('teach', 't-chart', ["10 ones make 1 ten.", "1 ten can be untied into 10 ones.", "The number stays the same when you trade."])
L.text('teach', 't-idea1', "1. 37 sticks can be 3 bundles of ten and 7 loose sticks: 3 tens + 7 ones.")
L.text('teach', 't-idea2', "2. Untie one bundle. Now there are 2 bundles and 17 loose sticks: 2 tens + 17 ones. That is still 37.")
L.text('teach', 't-idea3', "3. Untie all the bundles: 37 ones. Still 37.")
L.text('teach', 't-idea4', "4. In a drawing, a long line can stand for a ten and a dot for a one. 24 is two lines and four dots.")
L.text('teach', 't-idea5', "5. An equation shows it too: 37 = 30 + 7 and 37 = 20 + 17.")
L.text('teach', 't-idea6', "6. If you have 10 or more loose ones, you can tie 10 of them into a new ten. 4 tens + 12 ones is 5 tens + 2 ones, which is 52.")

L.text('worked', 'w1-intro', "Worked Example 1: Show 45 two ways.")
L.step('w1-s1', "4 bundles and 5 loose sticks: 4 tens + 5 ones. 45 = 40 + 5.")
L.step('w1-s2', "Untie one bundle: 3 tens + 15 ones. 45 = 30 + 15.")
L.text('worked', 'w2-intro', "Worked Example 2: What number is 5 tens + 14 ones?")
L.step('w2-s1', "14 ones is 1 ten and 4 ones. Tie up that ten.")
L.step('w2-s2', "Now there are 6 tens and 4 ones. The number is 64.")
L.text('worked', 'w3-intro', "Worked Example 3: 28 = 1 ten + ? ones.")
L.step('w3-s1', "28 is 2 tens and 8 ones. Untie one ten into 10 ones.")
L.step('w3-s2', "1 ten + 18 ones. The missing number is 18.")

L.number('gp1', "Bramble has 6 bundles of ten and 2 loose sticks. How many sticks is that?", 62, "6 tens is 60, and 2 more is 62.", 'guided', hint="Count the bundles by tens, then add the loose sticks.")
L.number('gp2', "34 = 2 tens + ? ones. What number goes in the box?", 14, "34 is 3 tens and 4 ones. Untie one ten: 2 tens and 14 ones.", 'guided', hint="Untie one bundle into 10 ones.")
L.one('gp3', "Which is another way to show 51?", ['4 tens + 11 ones', '5 tens + 11 ones', '1 ten + 5 ones'], 1, "Untie one ten from 5 tens + 1 one to get 4 tens + 11 ones. That is still 51.", 'guided', hint="Untie one ten. How many ones now?")

L.number('ip1', "How many sticks are 8 tens and 3 ones?", 83, "8 tens is 80, and 3 more is 83.", 'independent')
L.number('ip2', "How many sticks are 3 tens and 16 ones?", 46, "16 ones is 1 ten and 6 ones. That makes 4 tens and 6 ones: 46.", 'independent')
L.number('ip3', "57 = 4 tens + ? ones. What number goes in the box?", 17, "57 is 5 tens and 7 ones. Untie one ten: 4 tens and 17 ones.", 'independent')
L.number('ip4', "How many tens are in 90?", 9, "90 is 9 tens and 0 ones.", 'independent')
L.number('ip5', "How many sticks are 26 ones?", 26, "26 loose sticks is 26.", 'independent')
L.number('ip6', "72 = 60 + ?. What number goes in the box?", 12, "72 is 7 tens and 2 ones. Untie one ten: 60 + 12.", 'independent')
L.one('ip7', "Which shows 38?", ['8 tens + 3 ones', '2 tens + 18 ones', '3 tens + 18 ones'], 2, "2 tens + 18 ones is 20 + 18, which is 38.", 'independent')
L.one('ip8', "A drawing has 4 long lines and 9 dots. Each line is a ten and each dot is a one. What number is it?", [94, 13, 49], 3, "4 tens and 9 ones is 49.", 'independent')

L.written('ae1', "Get 40 to 60 small things, such as straws, sticks or pasta, and some rubber bands or cups. Count out a number a grown-up gives you. Make bundles of ten and show the number. Then untie one ten and show it a second way. Draw both ways, using a line for each ten and a dot for each one. Write an equation for each, such as 45 = 40 + 5 and 45 = 30 + 15. On a screen, a grown-up may type for you. On the printed page, write your two equations.",
          ["Counts out the given number and makes bundles of exactly ten.", "Shows the number as tens and ones the usual way.",
           "Unties one ten and shows the same number a second way, with 10 or more ones.", "Draws each way with lines for tens and dots for ones.",
           "Writes an equation for each way that is true."],
          "I showed 53. Way 1: 5 bundles and 3 sticks, 53 = 50 + 3. Way 2: 4 bundles and 13 sticks, 53 = 40 + 13.", 'apply')
L.written('ext1', "Find three different ways to show 30 with tens and ones. Write an equation for each. On a screen, a grown-up may type for you.",
          ["Gives three true ways, such as 3 tens + 0 ones, 2 tens + 10 ones, 1 ten + 20 ones or 30 ones.", "Writes a true equation for each."],
          "30 = 30 + 0. 30 = 20 + 10. 30 = 10 + 20.", 'extension')

# Check pools: no hints, never a worksheet number.
BUILD = [(5, 4), (7, 1), (2, 9), (9, 5), (4, 0), (3, 7), (6, 15), (1, 13), (7, 12), (2, 11)]
for t, o in BUILD:
    n = 10 * t + o
    why = f"{tens(t)} is {10 * t}, and {o} more is {n}." if o < 10 else f"{ones(o)} is 1 ten and {o - 10} ones. That makes {tens(t + 1)} and {ones(o - 10)}: {n}."
    L.number(f'c-build-{t}-{o}', f"How many sticks are {tens(t)} and {ones(o)}?", n, why, 'pool:tens-and-ones')
MISS = [(43, 3), (65, 5), (29, 1), (81, 7), (56, 4), (92, 8), (64, 5), (35, 2)]
for n, t in MISS:
    o = n - 10 * t
    L.number(f'c-miss-{n}', f"{n} = {tens(t)} + ? ones. What number goes in the box?", o,
             f"{n} is {tens(n // 10)} and {ones(n % 10)}. With {tens(t)}, the rest is {o} ones.", 'pool:missing-ones')
# Another way to show: the right choice's place rotates; one wrong choice keeps the number of ones with one ten more or
# one ten fewer (in turn), the other swaps tens and ones, so neither the tens nor the ones alone point to the answer.
WAYS = [(42, 3, 12), (67, 5, 17), (85, 7, 15), (32, 2, 12), (25, 1, 15), (76, 6, 16), (58, 4, 18), (91, 8, 11), (63, 5, 13)]
for i, ((n, t, o), place) in enumerate(zip(WAYS, places(len(WAYS), 3, 41))):
    right = f'{tens(t)} + {ones(o)}'
    near = t + 1 if i % 2 == 0 else t - 1
    wrongs = [f'{tens(near)} + {ones(o)}', f'{tens(n % 10)} + {ones(n // 10)}'] if i % 3 else [f'{tens(n % 10)} + {ones(n // 10)}', f'{tens(near)} + {ones(o)}']
    L.one(f'c-way-{n}', f"Which is another way to show {n}?", put(right, wrongs, place), place,
          f"Untie one ten from {n}: {tens(t)} + {ones(o)} is {10 * t} + {o}, which is {n}.", 'pool:another-way')
L.check({"tens-and-ones": 3, "missing-ones": 3, "another-way": 2}, {"tens-and-ones": 2, "missing-ones": 1, "another-way": 2},
        ['tens-and-ones', 'missing-ones', 'another-way'])

# Game practice (Freeze 2, Ace #3912): 12 choose-one items with numbers used nowhere else in the lesson.
P_BUILD = [(5, 8), (8, 6), (1, 7), (4, 14), (6, 11), (3, 0)]
P_MISS = [(47, 3), (68, 5), (75, 5)]
P_WAYS = [(44, 3, 14), (73, 6, 13), (26, 1, 16)]
spots = places(12, 3, 'm1-l04-play')
n = 0
for t, o in P_BUILD:
    v = 10 * t + o
    wrongs = [v - 10 if o >= 10 else v + 10, int(str(v)[::-1]) if v % 10 else v + 1]
    L.one(f'play-m1-l04-{n + 1:02d}', f"How many sticks are {tens(t)} and {ones(o)}?", [str(x) for x in put(v, wrongs, spots[n])], spots[n],
          f"{tens(t)} and {ones(o)} make {v}.", 'practice:tens-and-ones')
    n += 1
for v, t in P_MISS:
    o = v - 10 * t
    L.one(f'play-m1-l04-{n + 1:02d}', f"{v} = {tens(t)} + ? ones. What number goes in the box?", [str(x) for x in put(o, [v % 10, o + 10], spots[n])], spots[n],
          f"{tens(t)} is {10 * t}, and {v} − {10 * t} = {o}.", 'practice:missing-ones')
    n += 1
for i, (v, t, o) in enumerate(P_WAYS):
    right = f'{tens(t)} + {ones(o)}'
    # Freeze 3 (Chad #3964): the swapped-digit choice must not equal the number; for 44 it would be 4 tens + 4 ones = 44,
    # so that choice becomes one ten fewer (a distinct wrong total).
    swapped = 10 * (v % 10) + v // 10
    wrongs = [f'{tens(t + 1)} + {ones(o)}', f'{tens(v % 10)} + {ones(v // 10)}' if swapped != v else f'{tens(t - 1)} + {ones(o)}']
    assert len({10 * (t + 1) + o, swapped if swapped != v else 10 * (t - 1) + o, v}) == 3, v
    L.one(f'play-m1-l04-{n + 1:02d}', f"Which is another way to show {v}?", put(right, wrongs, spots[n]), spots[n], f"{right} is {v}.", 'practice:another-way')
    n += 1

NOTES = {
    "estimatedTimeMinutes": "20 to 25 minutes",
    "howToIntroduce": [
        "Read every part of this lesson aloud. Your child is not expected to read it alone.",
        "Have real things to bundle: straws with rubber bands, craft sticks, or pasta in cups of ten. Hands-on bundling is the heart of this lesson.",
        "Show a number, then untie one ten and count again to see the number did not change.",
        "Draw a long line for each ten and a dot for each one, and write an equation beside the drawing.",
        "When there are 10 or more loose ones, tie a new ten together before naming the number.",
        "In \"Apply and explain\" your child builds a number two ways, draws both and writes two equations. The app keeps what is typed and does not mark it. Tick each line of the answer key as you see it.",
    ],
    "commonMisconceptions": [
        {"misconception": "Reading 3 tens + 16 ones as 316 or 36.", "coachingPrompt": "16 ones is more than 10. Can you tie a ten? How many tens now?"},
        {"misconception": "Thinking a number has only one correct way to show tens and ones.", "coachingPrompt": "Untie one bundle. Did the number of sticks change?"},
        {"misconception": "Counting a bundle as 1 stick.", "coachingPrompt": "How many sticks are in one bundle? Count them."},
        {"misconception": "Swapping tens and ones, such as 8 tens + 3 ones for 38.", "coachingPrompt": "Which digit tells the bundles? Which tells the loose sticks?"},
    ],
    "checkCoverage": [
        "Each mastery check has 8 questions; your child passes with no more than 2 wrong. Each review check has 5 questions; your child passes with no more than 1 wrong. Read each question aloud.",
        "Three questions give tens and ones, sometimes with 10 or more ones, and ask how many in all.",
        "Three questions give a number and some tens and ask how many ones are missing, such as 43 = 3 tens + ? ones.",
        "Two questions ask which of three choices is another way to show a number.",
        "Building with real objects and drawing tens and ones is in \"Apply and explain\" and is for you to watch.",
    ],
}

if __name__ == '__main__':
    print(L.write(sys.argv[1], NOTES, None))
