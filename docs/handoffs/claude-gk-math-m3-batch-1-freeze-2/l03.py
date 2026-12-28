"""Kindergarten Math M3-L03, MA.K.AR.1.1: python3 l03.py <candidate root>."""
import sys
from gkmath import Lesson, frames, parts, dots, line

L = Lesson(3, 3, 'Fill the Ten Tray: Finding the Partner That Makes 10',
           {"skill": 'gk.math.ar.make_ten', "standard": 'MA.K.AR.1.1', "prerequisites": ['MA.K.AR.1.2'], "habits": ['MA.K12.MTR.5.1']})

L.text('goal', 'g-world', "Beeper's tray holds 10 bolts. Some spaces are full and some are empty. How many more bolts does Beeper need to fill the tray?")
L.text('goal', 'g-goal', "Goal: For any number from 1 to 9, I can find the number that goes with it to make 10.")
L.items('goal', 'g-before', ["You can find two parts that make a number.", "Have 10 small things, such as beans, a cup, paper and a pencil nearby.", "A grown-up reads this lesson aloud with you."])
L.word('g-word1', 'Make ten', "To find two numbers that add up to 10.")
L.word('g-word2', 'Partner', "The number that goes with another number to make 10. The partner of 7 is 3.")
L.word('g-word3', 'Ten-frame', "A box with 10 spaces, in 2 rows of 5.")

L.text('teach', 't-head', "Partners of 10")
L.items('teach', 't-chart', [
    "9 and 1. 8 and 2. 7 and 3. 6 and 4. 5 and 5.",
    "4 and 6. 3 and 7. 2 and 8. 1 and 9.",
    "The empty spaces in a ten-frame show the partner.",
])
L.text('teach', 't-idea1', "1. A ten-frame has 10 spaces. Here 7 spaces have a bolt. Count the empty spaces: 1, 2, 3. Beeper needs 3 more. 7 and 3 make 10.", frames(7))
L.text('teach', 't-idea2', "2. The ring dots show the 3 bolts that fill the tray. 7 + 3 = 10.", parts(7, 3))
L.text('teach', 't-idea3', "3. Your fingers are a ten-frame too. Hold up 6 fingers. The 4 fingers that are down are the partner. 6 and 4 make 10.")
L.text('teach', 't-idea4', "4. The top row of a ten-frame holds 5. If only the top row is full, there are 5, and 5 more are needed. 5 and 5 make 10.", frames(5))
L.text('teach', 't-idea5', "5. Partners come in pairs. 8 and 2 make 10. So 2 and 8 make 10 too.")
L.text('teach', 't-idea6', "6. You can count on to 10. Start at 8: 9, 10. You counted 2 more. The partner of 8 is 2.")

L.text('teach', 't-idea7', "7. A number line shows partners too. Start at 7. Hop to 8, to 9, to 10. That is 3 hops. 7 and 3 make 10.", line(0, 10))

L.text('worked', 'w1-intro', "Worked Example 1: The tray has 6 bolts. How many more make 10?", frames(6))
L.step('w1-s1', "Count the empty spaces: 1, 2, 3, 4.")
L.step('w1-s2', "6 and 4 make 10. Beeper needs 4 more.")
L.text('worked', 'w2-intro', "Worked Example 2: 9 and what number make 10?")
L.step('w2-s1', "Count on from 9: 10. That is 1 more.")
L.step('w2-s2', "9 and 1 make 10.")
L.text('worked', 'w3-intro', "Worked Example 3: 2 and what number make 10?", frames(2))
L.step('w3-s1', "2 spaces are full. The other spaces are empty. Count them: 8.")
L.step('w3-s2', "2 and 8 make 10. You can also think: 8 and 2 are partners.")

def tray(id, n, where, **more):
    L.number(id, f"The ten tray has {n} bolt{'' if n == 1 else 's'}. Count the empty spaces. How many more bolts fill the tray?", 10 - n,
             (f"There is 1 empty space. {n} and 1 make 10." if n == 9 else f"There are {10 - n} empty spaces. {n} and {10 - n} make 10."), where, figure=frames(n), **more)

def partner(id, n, options, where, **more):
    L.one(id, f"{n} and ___ make 10.", options, options.index(10 - n) + 1, f"Count on from {n} to 10. That is {10 - n} more. {n} + {10 - n} = 10.", where, **more)

def typed(id, n, where, **more):
    prompt = (f"Beeper has {n} bolt{'' if n == 1 else 's'}. How many more does Beeper need to have 10?" if where.startswith('pool:') else
              f"The tray holds 10 bolts. Beeper has put in {n}. How many more bolts will fill it?")
    L.number(id, prompt, 10 - n,
             f"{n} and {10 - n} make 10.", where, **more)

tray('gp1', 8, 'guided', hint="Point to each empty space and count.")
partner('gp2', 5, [4, 5, 6], 'guided', hint="Hold up 5 fingers. How many fingers are down?")
typed('gp3', 7, 'guided', hint="Count on from 7 until you say 10.")

tray('ip1', 9, 'independent')
tray('ip2', 4, 'independent')
tray('ip3', 1, 'independent')
partner('ip4', 6, [4, 6, 2], 'independent')
partner('ip5', 2, [7, 9, 8], 'independent')
partner('ip6', 3, [7, 5, 9], 'independent')
typed('ip7', 8, 'independent')
L.one('ip8', "Which two numbers make 10?", ["6 and 3", "4 and 5", "7 and 3"], 3, "7 + 3 = 10. 6 + 3 = 9 and 4 + 5 = 9.", 'independent')

L.written('ae1', "Play Make Ten with a grown-up. The grown-up holds up some fingers, from 1 to 9. You hold up the partner and say \"___ and ___ make 10.\" Do every number from 1 to 9. Next, put 7 things in a row and add more until there are 10. On paper, draw a number line from 0 to 10. Start at 7 and draw each hop to 10. Tell how the hops match the things you added. On a screen, a grown-up may type for you. On the printed page, you may draw, and a grown-up may write the partners on the lines.",
          ["Finds the partner for each number from 1 to 9.", "Says the full sentence with both numbers.", "Checks by counting when unsure.",
           "Adds 3 things to 7 to make 10.", "Draws 3 hops from 7 to 10 on a number line.", "Says the 3 hops and the 3 added things are the same 3: 7 and 3 make 10.",
           "The parent notes which partners are quick and which still need counting."],
          "9 and 1, 8 and 2, 7 and 3, 6 and 4, 5 and 5, 4 and 6, 3 and 7, 2 and 8, 1 and 9. I added 3 beans to 7. I drew 3 hops from 7 to 10. Each hop is one bean. Quick with 9, 5 and 8.", 'apply')
L.written('ext1', "Put 10 small things under a cup. A grown-up takes some out and shows them to you. How many are still hiding under the cup? Tell how you know. Play 5 times. On a screen, a grown-up may type for you. On the printed page, a grown-up may write your words on the lines.",
          ["Names the hidden number from the number shown.", "Explains with a partner of 10."],
          "You showed 6, so 4 are hiding, because 6 and 4 make 10.", 'extension')

for n in range(1, 10):
    typed(f'c-need-{n}', n, 'pool:how-many-more')
# The partner is the least, the middle and the greatest choice three times each.
PARTNER = {1: [7, 8, 9], 2: [8, 9, 10], 3: [6, 7, 8], 4: [6, 4, 5], 5: [6, 5, 7], 6: [5, 3, 4], 7: [1, 3, 2], 8: [3, 4, 2], 9: [1, 0, 2]}
for n, options in PARTNER.items():
    partner(f'c-partner-{n}', n, options, 'pool:partner')
# Which numbers repeat among the choices changes from question to question: all three share a first number, all three share
# a second number, or none repeat. A double is the answer once and a wrong choice once.
PAIRS = [(["6 and 5", "6 and 3", "6 and 4"], 3, "6 + 4 = 10."), (["8 and 3", "8 and 2", "8 and 1"], 2, "8 + 2 = 10."), (["5 and 5", "3 and 6", "4 and 5"], 1, "5 + 5 = 10."),
         (["9 and 1", "4 and 4", "8 and 1"], 1, "9 + 1 = 10."), (["2 and 7", "4 and 7", "3 and 7"], 3, "3 + 7 = 10."), (["3 and 6", "1 and 9", "2 and 7"], 2, "1 + 9 = 10.")]
for n, (options, right, why) in enumerate(PAIRS, 1):
    L.one(f'c-pair-{n}', "Which two numbers make 10?", options, right, f"{why} The other two do not make 10.", 'pool:which-pair')
L.check({"how-many-more": 3, "partner": 3, "which-pair": 2}, {"how-many-more": 2, "partner": 1, "which-pair": 1}, ['how-many-more', 'partner', 'which-pair'])

def g_ten(id, n, where='game'):
    L.number(id, f"{n} and how many more make 10? Tap the number.", 10 - n, f"{n} and {10 - n} make 10.", where)
g_ten('k-tut', 9)
g_ten('k-a1', 5); g_ten('k-a2', 8); g_ten('k-a3', 7); g_ten('k-a4', 6)
g_ten('k-b1', 4); g_ten('k-b2', 2); g_ten('k-b3', 3); g_ten('k-b4', 1)
L.one('k-boss-1', "Which two make 10?", ["6 and 4", "6 and 3", "5 and 4"], 1, "6 + 4 = 10.", 'game')
L.number('k-boss-2', f"The tray has {dots(7)}. How many more make 10? Tap the number.", 3, "7 and 3 make 10.", 'game')
L.one('k-boss-3', "Which two make 10?", ["2 and 7", "1 and 8", "2 and 8"], 3, "2 + 8 = 10.", 'game')
L.number('k-boss-4', "10 bolts. 4 are showing. How many are hiding? Tap the number.", 6, "4 and 6 make 10.", 'game')
for id, n in [('k-x1', 9), ('k-x2', 5), ('k-x3', 6), ('k-x4', 8)]:
    L.number(id, f"Beeper has {n} bolts and needs 10. How many more? Tap the number.", 10 - n, f"{n} and {10 - n} make 10.", 'bonus:k-bonus')
L.stage('tray-1', [('tutorial', ['k-tut']), ('main', ['k-a1', 'k-a2']), ('main', ['k-a3', 'k-a4']), ('boss', ['k-boss-1', 'k-boss-2'])])
L.stage('tray-2', [('main', ['k-b1', 'k-b2']), ('main', ['k-b3', 'k-b4']), ('bonus', ('k-bonus', 2)), ('boss', ['k-boss-3', 'k-boss-4'])])

NOTES = {
    "estimatedTimeMinutes": "15 to 20 minutes, in one or two short sittings",
    "howToIntroduce": [
        "Read every part of this lesson aloud. Your child is not expected to read it alone.",
        "Use a ten-frame (an egg carton cut down to 10 cups works well). Put in some things and count the empty cups.",
        "Use fingers every day: hold up some, and your child shows the rest. Ten fingers make this benchmark easy to practice anywhere.",
        "Say the sentence with both numbers: \"7 and 3 make 10.\" Later, read the equation 7 + 3 = 10 aloud.",
        "Counting empty spaces or counting on is expected at first. Knowing the partners by heart comes with practice over many weeks.",
        "In \"Apply and explain\" you play Make Ten with fingers. The app keeps what is typed and does not mark it. Tick each line of the answer key as you see or hear it.",
    ],
    "commonMisconceptions": [
        {"misconception": "Counting the full spaces again instead of the empty ones.", "coachingPrompt": "Which spaces still need a bolt? Count those."},
        {"misconception": "Being off by one when counting on, by saying the starting number as the first count.", "coachingPrompt": "You have 7. Say the next number as your first one more: 8."},
        {"misconception": "Not seeing that 3 and 7 use the same partners as 7 and 3.", "coachingPrompt": "Show me 7 and 3 with your fingers. Now flip your hands. What do you see?"},
        {"misconception": "Giving 10 as the answer.", "coachingPrompt": "10 is how many we want in all. How many more do we need?"},
    ],
    "checkCoverage": [
        "Each mastery check has 8 questions. Your child passes with no more than 2 wrong. Read each question aloud.",
        "Three questions give a number of bolts from 1 to 9 and ask how many more are needed to have 10. Your child types the number.",
        "Three questions say a number from 1 to 9 \"and ___ make 10\" and your child picks the partner.",
        "Two questions ask which of three pairs makes 10.",
        "The check questions have no picture, so that the picture cannot give the answer. Your child may use fingers or a real ten-frame. All nine partners are in the pools.",
    ],
}

if __name__ == '__main__':
    print(L.write(sys.argv[1], NOTES, None))
