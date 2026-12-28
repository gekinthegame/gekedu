"""Kindergarten Math M2-L02, MA.K.NSO.2.1 part 2 of 2: python3 l02.py <candidate root>."""
import sys
from gkmath import Lesson, frames

L = Lesson(2, 2, 'Rocket Jumps: Counting to 100 by Tens',
           {"skill": 'gk.math.nso.count_by_tens', "standard": 'MA.K.NSO.2.1', "prerequisites": ['MA.K.NSO.1.1'], "habits": ['MA.K12.MTR.5.1']})
NAMES = {10: 'ten', 20: 'twenty', 30: 'thirty', 40: 'forty', 50: 'fifty', 60: 'sixty', 70: 'seventy', 80: 'eighty', 90: 'ninety', 100: 'one hundred'}

L.text('goal', 'g-world', "Cosmo's rocket can make a big jump. One big jump passes ten stars at once! Counting by tens is a fast way to get to 100.")
L.text('goal', 'g-goal', "Goal: I can count to 100 by tens: 10, 20, 30, 40, 50, 60, 70, 80, 90, 100.")
L.items('goal', 'g-before', ["You can count forward by ones.", "Have 50 small things nearby, such as beans or pasta.", "A grown-up reads this lesson aloud with you."])
L.word('g-word1', 'Count by tens', "To say every tenth number: 10, 20, 30, and so on.")
L.word('g-word2', 'Ten', "A group of 10 ones. A full ten-frame shows one ten.")
L.word('g-word3', 'One hundred', "The number after 99. It is ten tens. We write 100.")

L.text('teach', 't-head', "Ten More Each Time")
L.items('teach', 't-chart', [
    "By tens: 10, 20, 30, 40, 50, 60, 70, 80, 90, 100.",
    "Each number is ten more than the one before.",
    "The tens names sound like the ones: four, forty. Six, sixty.",
])
L.text('teach', 't-idea1', "1. One full ten-frame is 10.", frames(10))
L.text('teach', 't-idea2', "2. Count each full ten-frame as ten more: 10, 20, 30. Three full ten-frames are 30.", frames(10, 10, 10))
L.text('teach', 't-idea3', "3. Four full ten-frames: 10, 20, 30, 40.", frames(10, 10, 10, 10))
L.text('teach', 't-idea4', "4. Keep going the same way: 50, 60, 70, 80, 90, 100.")
L.text('teach', 't-idea5', "5. Hear the pattern in the names. Two, twenty. Three, thirty. Four, forty. Five, fifty. Six, sixty. Seven, seventy. Eight, eighty. Nine, ninety.")
L.text('teach', 't-idea6', "6. Every number you say by tens ends in 0: 10, 20, 30. A number like 31 or 45 is not one of them.")
L.text('teach', 't-idea7', "7. Counting by tens is faster than counting by ones. You say only ten numbers to reach 100.")

L.text('worked', 'w1-intro', "Worked Example 1: Each full ten-frame is one big rocket jump. Count by tens. How many stars?", frames(10, 10))
L.step('w1-s1', "Point to each full ten-frame and count by tens: 10, 20.")
L.step('w1-s2', "There are 20 stars.")
L.text('worked', 'w2-intro', "Worked Example 2: Cosmo counts by tens: 40, 50, 60. What number comes next?")
L.step('w2-s1', "Think of the ones: 4, 5, 6. Next is 7.")
L.step('w2-s2', "So after sixty comes seventy. The next number is 70.")
L.text('worked', 'w3-intro', "Worked Example 3: Cosmo counts by tens: 70, ___, 90. What number is missing?")
L.step('w3-s1', "Count by tens from 70: seventy, eighty, ninety.")
L.step('w3-s2', "The missing number is 80.")

def nxt(id, start, options, where, n=3, **more):
    said = [start + 10 * i for i in range(n)]
    right = said[-1] + 10
    lead = f"Cosmo is counting by tens. Cosmo says {said[0]}." if n == 1 else f"Cosmo counts by tens: {', '.join(map(str, said))}."
    L.one(id, f"{lead} What number comes next?", options, options.index(right) + 1,
          f"Count by tens: each number is ten more. After {said[-1]} comes {right} ({NAMES[right]}).", where, **more)

def gap(id, missing, options, where, lead=False, **more):
    said = f"{missing - 20}, {missing - 10}, ___, {missing + 10}" if lead else f"{missing - 10}, ___, {missing + 10}"
    L.one(id, f"Cosmo counts by tens: {said}. What number is missing?", options, options.index(missing) + 1,
          f"Count by tens: {NAMES[missing - 10]}, {NAMES[missing]}, {NAMES[missing + 10]}. The missing number is {missing}.", where, **more)

def tens(id, n, options, where, **more):
    L.one(id, "Each full ten-frame is 10 stars. Count by tens. How many stars?", options, options.index(10 * n) + 1,
          f"Count by tens, one number for each full ten-frame: {', '.join(str(10 * i) for i in range(1, n + 1))}. There are {10 * n}.", where, figure=frames(*[10] * n), **more)

tens('gp1', 3, [3, 30, 13], 'guided', hint="Point to each full ten-frame and say 10, 20, and so on.")
nxt('gp2', 40, [50, 60, 70], 'guided', n=2, hint="Think of 4, 5. What comes next? Now say it as a ten.")
gap('gp3', 60, [70, 60, 51], 'guided', lead=True, hint="Say the tens in order from 40.")

tens('ip1', 2, [20, 2, 12], 'independent')
tens('ip2', 4, [14, 4, 40], 'independent')
nxt('ip3', 10, [50, 41, 60], 'independent', n=4)
nxt('ip4', 50, [61, 80, 70], 'independent', n=2)
nxt('ip5', 70, [100, 90, 80], 'independent', n=2)
gap('ip6', 40, [40, 31, 60], 'independent', lead=True)
gap('ip7', 70, [90, 70, 40], 'independent', lead=True)
L.one('ip8', "Which list counts by tens?", ["10, 11, 12, 13", "10, 20, 30, 40", "10, 15, 20, 25"], 2,
      "Counting by tens goes up ten each time: 10, 20, 30, 40. Every number ends in 0.", 'independent')

L.written('ae1', "Count aloud by tens to 100 for a grown-up. Next, a grown-up gives you 30, 40 or 50 small things, such as beans, and does not tell you how many. Put them in piles of 10. Every pile must be full, with none left over. Point to each pile and count by tens to find how many things in all. On a screen, a grown-up may type for you. On the printed page, a grown-up writes your number on the lines.",
          ["Says 10, 20, 30, 40, 50, 60, 70, 80, 90, 100 in order. This is heard apart from the piles.", "Makes piles of exactly 10, with none left over.", "Says one tens number for each pile.", "Says the last number as how many there are, and it matches the 30, 40 or 50 that was given."],
          "10, 20, 30, 40. I have 4 piles. That is 40 beans.", 'apply')
L.written('ext1', "A grown-up says a tens number, such as 30. Start there and count by tens to 100. Do it three times with new starting numbers. Then try counting backward by tens from 100. On a screen, a grown-up may type for you. On the printed page, a grown-up writes the starting numbers on the lines.",
          ["Starts at the number given and counts by tens to 100.", "Tries counting backward by tens. This goes past the Kindergarten goal and is only for fun."],
          "Started at 30, 60 and 20. Counted back from 100 with help.", 'extension')

# Wrong choices are other tens, lower and higher, and a few count-by-ones answers. Among the choices that end in 0 the right
# one is the lowest 4 times, the middle 3 times and the highest 5 times; it is in each place 4 times. Three lead-ins of different
# lengths share the choices 20, 30, 40, and each has a different answer.
NEXT = [(10, 1, [20, 30, 40]), (10, 2, [20, 30, 40]), (10, 3, [20, 30, 40]), (20, 3, [60, 50, 41]), (30, 3, [60, 51, 50]), (40, 3, [80, 60, 70]),
        (50, 3, [80, 90, 100]), (60, 3, [81, 90, 80]), (70, 3, [80, 90, 100]), (30, 2, [40, 60, 50]), (60, 2, [100, 80, 90]), (80, 1, [90, 70, 80])]
for start, n, options in NEXT:
    nxt(f'c-next-{start}-{n}', start, options, 'pool:next-ten', n=n)
# Among the choices that end in 0 the right one is the lowest 3 times, the middle twice and the highest 3 times; by value it is the least twice, the middle 3 times and the greatest 3 times.
GAP = [(20, False, [20, 10, 40]), (30, True, [21, 30, 50]), (40, False, [50, 60, 40]), (50, True, [70, 50, 60]), (60, False, [40, 30, 60]), (70, False, [70, 61, 50]),
       (80, True, [50, 80, 40]), (90, False, [90, 100, 60])]
for missing, lead, options in GAP:
    gap(f'c-gap-{missing}', missing, options, 'pool:missing-ten', lead=lead)
L.check({"next-ten": 5, "missing-ten": 3}, {"next-ten": 2, "missing-ten": 2}, ['next-ten', 'missing-ten'])

def g_next(id, start, options, where='game'):
    L.one(id, f"Count by tens: {start}, {start + 10}. What comes next?", options, options.index(start + 20) + 1, f"Ten more each time. After {start + 10} comes {start + 20}.", where)
g_next('k-tut', 10, [30, 21, 12])
g_next('k-a1', 20, [41, 40, 50]); g_next('k-a2', 30, [50, 60, 51]); g_next('k-a3', 10, [21, 40, 30]); g_next('k-a4', 40, [60, 61, 70])
g_next('k-b1', 50, [71, 80, 70]); g_next('k-b2', 60, [80, 90, 81]); g_next('k-b3', 70, [91, 90, 100]); g_next('k-b4', 80, [100, 91, 99])
L.number('k-boss-1', "Count by tens: 10, ___. Tap the missing number.", 20, "Ten, twenty.", 'game')
L.one('k-boss-2', "Count by tens: 40, ___, 60. What is missing?", [41, 50, 70], 2, "Forty, fifty, sixty.", 'game')
L.one('k-boss-3', "Count by tens: 70, ___, 90. What is missing?", [80, 71, 100], 1, "Seventy, eighty, ninety.", 'game')
L.one('k-boss-4', "Count by tens: 80, 90. What comes next?", [91, 99, 100], 3, "After ninety comes one hundred.", 'game')
for id, start, options in [('k-x1', 20, [40, 30, 50]), ('k-x2', 50, [70, 61, 80]), ('k-x3', 30, [41, 60, 50]), ('k-x4', 60, [71, 80, 90])]:
    g_next(id, start, options, 'bonus:k-bonus')
L.stage('jumps-1', [('tutorial', ['k-tut']), ('main', ['k-a1', 'k-a2']), ('main', ['k-a3', 'k-a4']), ('boss', ['k-boss-1', 'k-boss-2'])])
L.stage('jumps-2', [('main', ['k-b1', 'k-b2']), ('main', ['k-b3', 'k-b4']), ('bonus', ('k-bonus', 2)), ('boss', ['k-boss-3', 'k-boss-4'])])

NOTES = {
    "estimatedTimeMinutes": "15 to 20 minutes, in one or two short sittings",
    "howToIntroduce": [
        "Read every part of this lesson aloud. Your child is not expected to read it alone.",
        "Chant the tens together often: 10, 20, 30, up to 100. Clap or jump on each one.",
        "Make piles of ten real things and count the piles by tens, so the chant means something: each number is ten more things.",
        "Point out how the names match: six and sixty, seven and seventy. Twenty, thirty and fifty are the odd ones.",
        "Your child may hear \"thirteen\" and \"thirty\" as the same word. Say them slowly and show 13 and 30 written down.",
        "In \"Apply and explain\" your child counts aloud and counts piles. The app keeps what is typed and does not mark it. Tick each line of the answer key as you see or hear it.",
    ],
    "commonMisconceptions": [
        {"misconception": "Mixing up teen and tens names, such as fourteen and forty.", "coachingPrompt": "Forty is 4 tens. Fourteen is 1 ten and 4 more. Which one are we counting?"},
        {"misconception": "Saying the next number by ones, such as 30, 31.", "coachingPrompt": "We are making big jumps of ten. Thirty, then what?"},
        {"misconception": "Stopping at 90 or saying \"tenty\" for 100.", "coachingPrompt": "After ninety comes a special name: one hundred."},
        {"misconception": "Counting each pile of ten as 1.", "coachingPrompt": "How many are in this pile? So we say ten, twenty, thirty."},
    ],
    "checkCoverage": [
        "Each mastery check has 8 questions. Your child passes with no more than 2 wrong. Read each question aloud.",
        "Five questions give one, two or three numbers counted by tens and ask what comes next, up to 100.",
        "Three questions give a count by tens with the middle number missing.",
        "Most wrong choices are other tens, some lower and some higher than the right one. A few are the count-by-ones answer, such as 31 after 30.",
        "The check cannot hear your child count. Saying all ten numbers in order to 100 is for you to hear in \"Apply and explain\".",
    ],
}

if __name__ == '__main__':
    print(L.write(sys.argv[1], NOTES, None))
