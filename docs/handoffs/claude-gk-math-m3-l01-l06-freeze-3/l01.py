"""Kindergarten Math M3-L01, MA.K.NSO.3.1: python3 l01.py <candidate root>."""
import sys
from gkmath import Lesson, parts, line, dots

L = Lesson(3, 1, 'Gears Together, Gears Apart: Exploring Adding and Taking Away',
           {"skill": 'gk.math.nso.explore_add_subtract', "standard": 'MA.K.NSO.3.1', "prerequisites": ['MA.K.NSO.1.1', 'MA.K.NSO.1.2'], "habits": ['MA.K12.MTR.2.1']})

L.text('goal', 'g-world', "Beeper the robot builds machines at Sprocket Lab. Sometimes Beeper puts more gears on. Sometimes Beeper takes gears off. How many gears are there now?")
L.text('goal', 'g-goal', "Goal: I can put two groups together to add. I can take some away to subtract.")
L.items('goal', 'g-before', ["You can count up to 20 things.", "You can count out a number of things.", "Have 10 small things nearby, such as blocks or beans.", "A grown-up reads this lesson aloud with you."])
L.word('g-word1', 'Add', "To put groups together and find how many in all.")
L.word('g-word2', 'Subtract', "To take some away and find how many are left.")
L.word('g-word3', 'Plus', "The sign + means add. 3 + 2 is \"three plus two\".")
L.word('g-word4', 'Minus', "The sign - means subtract. 5 - 2 is \"five minus two\".")
L.word('g-word5', 'Equals', "The sign = means \"is the same as\".")

L.text('teach', 't-head', "Putting Together and Taking Away")
L.items('teach', 't-chart', [
    "Add: put together. Count them all, or count on.",
    "Subtract: take away. Count what is left.",
    "You can show it with things, fingers, a drawing, a number line or an equation.",
])
L.text('teach', 't-idea1', "1. Beeper has 3 gears. The dark dots show them. Beeper gets 2 more. The ring dots show them. Count all the dots: 1, 2, 3, 4, 5. There are 5 gears in all.", parts(3, 2))
L.text('teach', 't-idea2', "2. We write: 3 + 2 = 5. We say: three plus two equals five.")
L.text('teach', 't-idea3', "3. You can count on. Start at 3. Hop 2 times to the right: 4, 5. You land on 5.", line(0, 10))
L.text('teach', 't-idea4', "4. Now Beeper has 5 gears and takes 2 off. The ring dots show the 2 gears that come off. Count the dark dots that are left: 1, 2, 3.", parts(3, 2))
L.text('teach', 't-idea5', "5. We write: 5 - 2 = 3. We say: five minus two equals three.")
L.text('teach', 't-idea6', "6. Look again. The same picture shows 3 + 2 = 5 and 5 - 2 = 3. Adding puts the parts together. Subtracting takes a part away again.")
L.text('teach', 't-idea7', "7. Fingers work too. Hold up 4 fingers on one hand and 1 on the other. Count them all: 5. Put 1 down: 4 are left.")

L.text('worked', 'w1-intro', "Worked Example 1: Beeper has 4 gears and gets 3 more. How many gears in all?", parts(4, 3))
L.step('w1-s1', "The dark dots are the 4 gears. The ring dots are the 3 more.")
L.step('w1-s2', "Count them all: 1, 2, 3, 4, 5, 6, 7. Or count on from 4: 5, 6, 7.")
L.step('w1-s3', "4 + 3 = 7. There are 7 gears in all.")
L.text('worked', 'w2-intro', "Worked Example 2: Beeper has 6 gears and takes 2 off. How many gears are left?", parts(4, 2))
L.step('w2-s1', "There are 6 dots in all. The 2 ring dots are the gears that come off.")
L.step('w2-s2', "Count the dark dots that are left: 1, 2, 3, 4.")
L.step('w2-s3', "6 - 2 = 4. There are 4 gears left.")
L.text('worked', 'w3-intro', "Worked Example 3: Beeper has 5 bolts and gets 0 more. How many bolts in all?")
L.step('w3-s1', "0 more means nothing is added.")
L.step('w3-s2', "5 + 0 = 5. There are still 5 bolts.")

def one(n, thing):
    """'1 bolt', '2 bolts'."""
    single = {'leaves': 'leaf'}.get(thing, thing[:-1])
    return f"{n} {single if n == 1 else thing}"

def add(id, a, b, thing, where, **more):
    L.number(id, f"The dark dots show {one(a, thing)}. The ring dots show {b} more. How many {thing} in all?", a + b,
             f"Count all the dots, or count on from {a}. {a} + {b} = {a + b}.", where, figure=parts(a, b), **more)

def take(id, total, off, thing, where, **more):
    """The dots are text with no total and no figure, because the screen shows a figure's description, which would
    state how many are left."""
    L.number(id, f"Beeper has {one(total, thing)}: {dots(total - off, off)}. {'The ring shows' if off == 1 else 'The rings show'} the {off} that Beeper takes away. How many {thing} are left?", total - off,
             f"Count the dark dots that are left. {total} - {off} = {total - off}.", where, **more)

def match(id, story, options, right, why, where, **more):
    L.one(id, f"{story} Which equation shows what happens? The number after the equals sign is how many there are at the end.", options, right, why, where, **more)

add('gp1', 2, 3, 'gears', 'guided', hint="Count every dot, dark and ring.")
take('gp2', 5, 1, 'gears', 'guided', hint="Touch each dark dot as you count. Do not count the ring. Or set out 5 things and take 1 away.")
match('gp3', "Beeper has 4 bolts and gets 2 more.", ["4 + 2 = 6", "6 - 2 = 4", "4 - 2 = 2"], 1,
      "Getting more is putting together, so we add. 4 + 2 = 6.", 'guided', hint="Does Beeper end up with more bolts or fewer?")

add('ip1', 1, 4, 'bolts', 'independent')
add('ip2', 5, 3, 'gears', 'independent')
add('ip3', 6, 4, 'wheels', 'independent')
take('ip4', 4, 2, 'bolts', 'independent')
take('ip5', 7, 3, 'gears', 'independent')
take('ip6', 9, 4, 'wheels', 'independent')
match('ip7', "Beeper has 8 gears and takes 3 off.", ["8 - 5 = 3", "8 - 3 = 5", "5 + 3 = 8"], 2, "Beeper starts with 8 and takes 3 off, so we subtract 3. 8 - 3 = 5.", 'independent')
match('ip8', "Beeper puts 3 red wheels and 3 blue wheels together.", ["6 - 3 = 3", "3 + 2 = 5", "3 + 3 = 6"], 3, "Putting together is adding. 3 + 3 = 6.", 'independent')

L.written('ae1', "Get 10 small things, such as blocks. Show 4 + 3 with them and tell a grown-up how many in all. Then show 7 - 3 with the same things and tell how many are left. Now show each one a second way: with fingers, with a drawing, or with hops on a number line. Tell how your second way shows the same thing as the blocks. On a screen, a grown-up may type for you. On the printed page, you may draw, and a grown-up may write your words on the lines.",
          ["Puts a group of 4 and a group of 3 together and finds 7.", "Takes 3 away from 7 and finds 4.", "Shows 4 + 3 a second way.", "Shows 7 - 3 a second way.",
           "Links the two ways, such as: the 3 crossed-out circles are the 3 blocks taken away.", "Uses the words add or plus, and subtract, minus or take away."],
          "4 and 3 more is 7. Then I take 3 away and 4 are left. I drew 7 circles and crossed out 3. The crossed-out ones are the blocks I took. On my fingers 4 and 3 is 7 too.", 'apply')
L.written('ext1', "Make up your own gear story for 2 + 6. Then make up a take-away story for 8 - 6. Tell both to a grown-up and show them with things. What do you notice about the numbers? On a screen, a grown-up may type for you. On the printed page, a grown-up may write your words on the lines.",
          ["Tells a putting-together story for 2 + 6 and finds 8.", "Tells a take-away story for 8 - 6 and finds 2.", "May notice both use 2, 6 and 8."],
          "I had 2 gears and found 6 more. Now I have 8. Then I lost 6 and had 2 again. It is the same numbers.", 'extension')

for a, b, thing in [(1, 2, 'gears'), (2, 2, 'bolts'), (3, 1, 'wheels'), (2, 4, 'gears'), (4, 4, 'bolts'), (5, 2, 'wheels'), (3, 6, 'gears'), (6, 1, 'bolts'), (7, 3, 'wheels'), (5, 5, 'gears'), (8, 1, 'bolts'), (3, 4, 'wheels')]:
    add(f'c-add-{a}-{b}', a, b, thing, 'pool:put-together')
for total, off, thing in [(3, 1, 'gears'), (4, 3, 'bolts'), (5, 2, 'wheels'), (6, 1, 'gears'), (6, 4, 'bolts'), (7, 5, 'wheels'), (8, 2, 'gears'), (8, 6, 'bolts'), (9, 3, 'wheels'), (10, 4, 'gears'), (10, 7, 'bolts'), (9, 8, 'wheels')]:
    take(f'c-take-{total}-{off}', total, off, thing, 'pool:take-away')
# The questions come in pairs. Both stories of a pair use the same two numbers in the same order and offer the same three
# true equations in the same order; only the action differs (get more, or lose some). So no rule that ignores the
# words can get both stories of a pair right. The extra equation has a minus sign in two pairs and a plus sign in two.
def trio(a, b, layout):
    """Three true equations for the numbers a and b. layout orders P (a + b), M (a - b) and X, an extra true fact
    with a minus sign (x) or a plus sign (X). Returns the choices and the places of P and M."""
    s, d = a + b, a - b
    made = {'P': f"{a} + {b} = {s}", 'M': f"{a} - {b} = {d}", 'x': f"{s} - {b} = {a}", 'X': f"{d} + {b} = {a}"}
    return [made[c] for c in layout], layout.index('P') + 1, layout.index('M') + 1

MATCH = [(5, 2, 'PMx', "Beeper has 5 gears and gets 2 more.", "Beeper has 5 gears and gives 2 away.", "gets 2 more", "gives 2 away"),
         (7, 3, 'XPM', "Beeper has 7 bolts. 3 more bolts roll in.", "Beeper has 7 bolts. 3 bolts roll away.", "3 more roll in", "3 roll away"),
         (4, 1, 'MxP', "Beeper has 4 wheels and finds 1 more.", "Beeper has 4 wheels and loses 1.", "finds 1 more", "loses 1"),
         (6, 2, 'MPX', "Beeper has 6 wires and gets 2 more.", "Beeper has 6 wires and uses up 2.", "gets 2 more", "uses up 2")]
for n, (a, b, layout, more_story, less_story, more_words, less_words) in enumerate(MATCH):
    options, plus, minus = trio(a, b, layout)
    match(f'c-match-{2 * n + 1}', more_story, options, plus, f"Beeper starts with {a} and {more_words}, so we add. {a} + {b} = {a + b}.", 'pool:which-equation')
    match(f'c-match-{2 * n + 2}', less_story, options, minus, f"Beeper starts with {a} and {less_words}, so we subtract. {a} - {b} = {a - b}.", 'pool:which-equation')
L.check({"put-together": 3, "take-away": 3, "which-equation": 2}, {"put-together": 2, "take-away": 1, "which-equation": 1}, ['put-together', 'take-away', 'which-equation'])

def g_add(id, a, b, where='game'):
    L.number(id, f"{a} gears and {b} more. How many in all? Tap the number.", a + b, f"{a} + {b} = {a + b}.", where)
def g_take(id, a, b, where='game'):
    L.number(id, f"{a} gears. Take away {b}. How many are left? Tap the number.", a - b, f"{a} - {b} = {a - b}.", where)
g_add('k-tut', 1, 1)
g_add('k-a1', 2, 1); g_add('k-a2', 3, 2); g_take('k-a3', 3, 1); g_take('k-a4', 5, 2)
g_add('k-b1', 4, 3); g_take('k-b2', 6, 3); g_add('k-b3', 5, 4); g_take('k-b4', 8, 4)
g_add('k-boss-1', 6, 2); g_take('k-boss-2', 7, 2); g_add('k-boss-3', 4, 6); g_take('k-boss-4', 10, 5)
for id, a, b in [('k-x1', 2, 2), ('k-x2', 4, 1), ('k-x3', 3, 3), ('k-x4', 6, 1)]:
    g_add(id, a, b, 'bonus:k-bonus')
L.stage('gears-1', [('tutorial', ['k-tut']), ('main', ['k-a1', 'k-a2']), ('main', ['k-a3', 'k-a4']), ('boss', ['k-boss-1', 'k-boss-2'])])
L.stage('gears-2', [('main', ['k-b1', 'k-b2']), ('main', ['k-b3', 'k-b4']), ('bonus', ('k-bonus', 2)), ('boss', ['k-boss-3', 'k-boss-4'])])

NOTES = {
    "estimatedTimeMinutes": "15 to 20 minutes, in one or two short sittings",
    "howToIntroduce": [
        "Read every part of this lesson aloud. Your child is not expected to read it alone.",
        "This lesson is for exploring, not for speed. Let your child act out every problem with real things or fingers and count as slowly as needed.",
        "Say \"put together\" and \"in all\" for adding, and \"take away\" and \"are left\" for subtracting, before you use the signs.",
        "The signs +, - and = are new. Read them aloud as plus, minus and equals each time.",
        "Show one problem more than one way: blocks, fingers, a drawing, hops on a number line, and the equation. Ask how they are alike.",
        "In the pictures, dark dots and ring dots are two parts. In a take-away picture the ring dots are the ones taken away.",
        "In \"Apply and explain\" your child shows a problem with real things. The app keeps what is typed and does not mark it. Tick each line of the answer key as you see or hear it.",
    ],
    "commonMisconceptions": [
        {"misconception": "Counting only one of the groups when adding.", "coachingPrompt": "Push the two groups together. Now count them all."},
        {"misconception": "Counting the ones taken away, not the ones left.", "coachingPrompt": "Move those away. Which ones are still here? Count those."},
        {"misconception": "Thinking adding 0 makes the number bigger.", "coachingPrompt": "I give you zero more. Did you get any? How many do you have?"},
        {"misconception": "Reading + and - as the same sign.", "coachingPrompt": "Does the story end with more or with fewer?"},
    ],
    "checkCoverage": [
        "Each mastery check has 8 questions. Your child passes with no more than 2 wrong. Read each question aloud.",
        "Three questions show two groups of dots to put together, with 10 or fewer in all. Your child types how many in all.",
        "Three questions show a row of 10 or fewer dots with some drawn as rings to take away. Your child types how many are left.",
        "Two questions tell a short story and ask which equation matches it. The stories come in pairs with the same numbers and the same choices, one where Beeper gets more and one where Beeper loses some, so your child has to listen for what happens.",
        "Every picture question can be answered by counting dots. That is expected at this stage. Showing a problem several ways is for you to see in \"Apply and explain\".",
    ],
}

if __name__ == '__main__':
    print(L.write(sys.argv[1], NOTES, None))
