"""Kindergarten Math M2-L03, MA.K.NSO.2.2: python3 l03.py <candidate root>."""
import sys
from gkmath import Lesson, count_frames, dots

L = Lesson(2, 3, 'Ten in the Rocket Rack: Numbers 10 to 20 as One Ten and Some Ones',
           {"skill": 'gk.math.nso.ten_and_ones', "standard": 'MA.K.NSO.2.2', "prerequisites": ['MA.K.NSO.1.1', 'MA.K.NSO.2.1'], "habits": ['MA.K12.MTR.2.1']})

def ones(n):
    return f"{n} one" if n == 1 else f"{n} ones"

L.text('goal', 'g-world', "Cosmo packs moon rocks in a rack. One rack holds 10 rocks. When the rack is full, the extra rocks sit beside it.")
L.text('goal', 'g-goal', "Goal: I can show a number from 10 to 20 as one ten and some ones.")
L.items('goal', 'g-before', ["You can count up to 20 things.", "Have 20 small things, such as beans, and a cup nearby.", "A grown-up reads this lesson aloud with you."])
L.word('g-word1', 'Ten', "A group of 10 ones. A full ten-frame is one ten.")
L.word('g-word2', 'Ones', "Single things that are not in a full group of ten.")
L.word('g-word3', 'Equation', "A number sentence, such as 10 + 3 = 13. We read it \"ten plus three equals thirteen\".")

L.text('teach', 't-head', "One Ten and Some Ones")
L.items('teach', 't-chart', [
    "A full ten-frame is 1 ten.",
    "The dots in the next frame are the ones.",
    "13 is 1 ten and 3 ones. 10 + 3 = 13.",
])
L.text('teach', 't-idea1', "1. Here are 13 rocks. The first ten-frame is full. That is 1 ten. There are 3 more. They are 3 ones.", count_frames(13))
L.text('teach', 't-idea2', "2. So 13 is 1 ten and 3 ones. You can also say: ten ones and three ones.")
L.text('teach', 't-idea3', "3. We can write it as an equation: 10 + 3 = 13.")
L.text('teach', 't-idea4', "4. Look at how 13 is written. The 1 is for the 1 ten. The 3 is for the 3 ones.")
L.text('teach', 't-idea5', "5. Here are 10 rocks. The ten-frame is full and there are no extra ones. 10 is 1 ten and 0 ones.", count_frames(10))
L.text('teach', 't-idea6', "6. Here are 20 rocks. There is 1 ten and 10 more ones. The 10 ones fill another frame, so 20 is also 2 tens.", count_frames(20))
L.text('teach', 't-idea7', "7. The names help. Sixteen is six and ten. Nineteen is nine and ten. Eleven and twelve are special names for ten and one, ten and two.")

L.text('worked', 'w1-intro', "Worked Example 1: Cosmo has 15 rocks. How many tens and ones?", count_frames(15))
L.step('w1-s1', "The first ten-frame is full. That is 1 ten.")
L.step('w1-s2', "Count the extra dots: 1, 2, 3, 4, 5. That is 5 ones.")
L.step('w1-s3', "15 is 1 ten and 5 ones. 10 + 5 = 15.")
L.text('worked', 'w2-intro', "Worked Example 2: Cosmo has 1 ten and 8 ones. What number is that?", count_frames(18))
L.step('w2-s1', "Start at ten. Count on 8 more: 11, 12, 13, 14, 15, 16, 17, 18.")
L.step('w2-s2', "1 ten and 8 ones is 18.")
L.text('worked', 'w3-intro', "Worked Example 3: Which equation shows 12?")
L.step('w3-s1', "12 is 1 ten and 2 ones.")
L.step('w3-s2', "The equation is 10 + 2 = 12.")

def extra(id, n, where, **more):
    """Guided: a ten-frame figure. Elsewhere the dots are text with no total, because the screen shows a figure's description."""
    if where == 'guided':
        return L.number(id, f"Each dot is one moon rock. Cosmo has {n} rocks. The rack of ten is full. How many extra rocks sit beside the rack?", n - 10,
                        f"{n} is 1 ten and {ones(n - 10)}. 10 + {n - 10} = {n}.", where, figure=count_frames(n), **more)
    start = "Cosmo has" if where.startswith('pool:') else "Each dot is one moon rock. Cosmo has"
    L.number(id, f"{start} {n} rocks. Ten in the rack: {dots(10)}. Extra: {dots(n - 10)}. {n} is 1 ten and how many ones?", n - 10,
             f"Count the extra dots. {n} is 1 ten and {ones(n - 10)}. 10 + {n - 10} = {n}.", where, **more)

def which(id, n, options, where, **more):
    L.one(id, f"Cosmo has 1 ten and {ones(n - 10)}. What number is that?", options, options.index(n) + 1,
          f"Start at 10 and count on {n - 10}. 1 ten and {ones(n - 10)} is {n}.", where, **more)

def equation(id, n, options, where, **more):
    right = f"10 + {n - 10}"
    L.one(id, f"Which shows {n} as one ten and some ones?", options, options.index(right) + 1,
          f"{n} is 1 ten and {ones(n - 10)}, so {right} = {n}.", where, **more)

extra('gp1', 14, 'guided', hint="Count only the dots in the second ten-frame.")
which('gp2', 17, [7, 17, 71], 'guided', hint="Start at 10 and count on 7 more.")
equation('gp3', 16, ["10 + 6", "1 + 6", "10 + 16"], 'guided', hint="16 is 1 ten and how many ones?")

extra('ip1', 12, 'independent')
extra('ip2', 19, 'independent')
extra('ip3', 10, 'independent')
which('ip4', 13, [31, 4, 13], 'independent')
which('ip5', 11, [11, 2, 12], 'independent')
equation('ip6', 18, ["1 + 8", "10 + 8", "10 + 18"], 'independent')
equation('ip7', 15, ["10 + 5", "10 + 15", "5 + 5"], 'independent')
L.number('ip8', f"Ten: {dots(10)}. And 4 more: {dots(4)}. 10 + 4 = ___. Write the number.", 14, "1 ten and 4 ones is 14.", 'independent')

L.written('ae1', "Count out 16 small things, such as beans. Put 10 of them in a group or a cup. That is your ten. How many ones are left over? Tell a grown-up: \"16 is 1 ten and ___ ones.\" Then do it again with 2 other numbers from 11 to 19. On a screen, a grown-up may type for you. On the printed page, a grown-up may write your words on the lines.",
          ["Makes one group of exactly 10.", "Counts the leftover ones correctly.", "Says the number as 1 ten and some ones.", "Does this for 16 and for 2 other numbers from 11 to 19."],
          "16 is 1 ten and 6 ones. 13 is 1 ten and 3 ones. 19 is 1 ten and 9 ones.", 'apply')
L.written('ext1', "Draw a full ten-frame and some extra dots to show 17. Then write the equation for your drawing. Start it with 10 +. On a screen, tell a grown-up what you would draw, and a grown-up may type for you.",
          ["Draws ten dots in a frame and 7 more.", "Writes 10 + 7 = 17."],
          "A full ten-frame and 7 dots. 10 + 7 = 17", 'extension')

for n in range(10, 20):
    extra(f'c-extra-{n}', n, 'pool:extra-ones')
# The right number is the least, the middle and the greatest choice three times each.
WHICH = {11: [11, 12, 21], 12: [2, 12, 21], 13: [3, 12, 13], 14: [41, 14, 15], 15: [15, 5, 51], 16: [6, 16, 15], 17: [71, 18, 17], 18: [8, 81, 18], 19: [19, 9, 18]}
for n, options in WHICH.items():
    which(f'c-which-{n}', n, options, 'pool:ten-and-ones')
EQ = {11: ["10 + 1", "1 + 1", "10 + 11"], 12: ["1 + 2", "10 + 2", "10 + 12"], 13: ["10 + 13", "1 + 3", "10 + 3"], 14: ["10 + 4", "10 + 14", "4 + 4"],
      15: ["1 + 5", "10 + 5", "10 + 15"], 16: ["10 + 16", "6 + 6", "10 + 6"], 17: ["10 + 7", "1 + 7", "10 + 17"], 18: ["10 + 18", "10 + 8", "1 + 8"], 19: ["1 + 9", "10 + 19", "10 + 9"]}
for n, options in EQ.items():
    equation(f'c-eq-{n}', n, options, 'pool:equation')
L.check({"extra-ones": 3, "ten-and-ones": 3, "equation": 2}, {"extra-ones": 2, "ten-and-ones": 1, "equation": 1}, ['extra-ones', 'ten-and-ones', 'equation'])

def g_which(id, n, where='game'):
    L.number(id, f"1 ten and {ones(n - 10)}. Tap the number.", n, f"10 and {n - 10} more is {n}.", where)
def g_extra(id, n, where='game'):
    L.number(id, f"{n} is 1 ten and how many ones? Tap the number.", n - 10, f"{n} is 1 ten and {ones(n - 10)}.", where)
g_extra('k-tut', 12)
g_extra('k-a1', 13); g_which('k-a2', 11); g_extra('k-a3', 15); g_which('k-a4', 14)
g_which('k-b1', 16); g_extra('k-b2', 18); g_which('k-b3', 19); g_extra('k-b4', 17)
L.number('k-boss-1', "10 + 2 = ___. Tap the number.", 12, "1 ten and 2 ones is 12.", 'game')
L.one('k-boss-2', "Which shows 17?", ["10 + 7", "1 + 7", "10 + 17"], 1, "17 is 1 ten and 7 ones.", 'game')
L.number('k-boss-3', "10 + 9 = ___. Tap the number.", 19, "1 ten and 9 ones is 19.", 'game')
L.number('k-boss-4', "10 is 1 ten and how many ones? Tap the number.", 0, "10 is 1 ten and 0 ones.", 'game')
for id, n in [('k-x1', 13), ('k-x2', 15), ('k-x3', 18), ('k-x4', 12)]:
    g_which(id, n, 'bonus:k-bonus')
L.stage('rack-1', [('tutorial', ['k-tut']), ('main', ['k-a1', 'k-a2']), ('main', ['k-a3', 'k-a4']), ('boss', ['k-boss-1', 'k-boss-2'])])
L.stage('rack-2', [('main', ['k-b1', 'k-b2']), ('main', ['k-b3', 'k-b4']), ('bonus', ('k-bonus', 2)), ('boss', ['k-boss-3', 'k-boss-4'])])

NOTES = {
    "estimatedTimeMinutes": "15 to 20 minutes, in one or two short sittings",
    "howToIntroduce": [
        "Read every part of this lesson aloud. Your child is not expected to read it alone.",
        "Use real things. Count out 14 beans, put 10 in a cup, and call the cup \"one ten\". The 4 left over are the ones.",
        "Say it three ways: \"1 ten and 4 ones\", \"ten ones and four ones\", and \"ten plus four equals fourteen\".",
        "The plus sign and equals sign are new here. Read them aloud as \"plus\" and \"equals\". Your child is not asked to add yet, only to see that 10 and some more make a teen number.",
        "Show how 14 is written: the 1 stands for the ten and the 4 for the ones.",
        "In \"Apply and explain\" your child groups real things. The app keeps what is typed and does not mark it. Tick each line of the answer key as you see or hear it.",
    ],
    "commonMisconceptions": [
        {"misconception": "Seeing 14 as a 1 and a 4, not as ten and four.", "coachingPrompt": "Count the full ten-frame. How many is that? So what does this 1 mean?"},
        {"misconception": "Writing or choosing 41 for 14.", "coachingPrompt": "The ten comes first when we write it. Which numeral shows the ten?"},
        {"misconception": "Counting all the dots from 1 every time.", "coachingPrompt": "You know this frame is 10. Start at 10 and count on."},
        {"misconception": "Thinking 10 has no ten because nothing is left over.", "coachingPrompt": "Is the ten-frame full? That is 1 ten and 0 ones."},
    ],
    "checkCoverage": [
        "Each mastery check has 8 questions. Your child passes with no more than 2 wrong. Read each question aloud.",
        "Three questions show a number from 10 to 19 as a row of ten dots and some extra dots, and ask how many ones there are beside the ten.",
        "Three questions say \"1 ten and some ones\" for a number from 11 to 19 and ask which number that is.",
        "Two questions ask which expression, such as 10 + 6, shows a number from 11 to 19.",
        "20 is taught in the lesson and is not in the check. Making a ten with real things or a drawing is for you to see in \"Apply and explain\".",
    ],
}

if __name__ == '__main__':
    print(L.write(sys.argv[1], NOTES, None))
