"""Kindergarten Math M3-L07, MA.K.AR.2.1: python3 l07.py <candidate root>."""
import sys
from gkmath import Lesson, parts, dots

L = Lesson(3, 7, 'Is It True? Showing Why an Equation Is True',
           {"skill": 'gk.math.ar.true_equations', "standard": 'MA.K.AR.2.1', "prerequisites": ['MA.K.NSO.3.2', 'MA.K.NSO.2.2'], "habits": ['MA.K12.MTR.4.1']})

L.text('goal', 'g-world', "Beeper's machine prints equations all day. Some are true. Some are not! Beeper checks every one with gears before it leaves the lab.")
L.text('goal', 'g-goal', "Goal: I can use things or a drawing to show why an adding or subtracting equation is true.")
L.items('goal', 'g-before', ["You can add and subtract within 10.", "You know a teen number is ten and some ones.", "Have 20 small things nearby, such as blocks or beans.", "A grown-up reads this lesson aloud with you."])
L.word('g-word1', 'Equal sign', "The sign =. It means \"is the same as\".")
L.word('g-word2', 'True', "Right. Both sides of the equal sign are the same amount.")
L.word('g-word3', 'Not true', "Wrong. The two sides are not the same amount.")

L.text('teach', 't-head', "Both Sides the Same")
L.items('teach', 't-chart', [
    "= means \"is the same as\".",
    "An equation is true when both sides are the same amount.",
    "Show it with things or a drawing to be sure.",
])
L.text('teach', 't-idea1', "1. Is 4 + 3 = 7 true? Show 4 dark dots and 3 ring dots. Count them all: 7. Both sides are 7. It is true.", parts(4, 3))
L.text('teach', 't-idea2', "2. Is 4 + 3 = 8 true? We counted 7 dots, not 8. The two sides are not the same. It is not true.")
L.text('teach', 't-idea3', "3. The answer can come first. 7 = 4 + 3 means 7 is the same as 4 + 3. That is true too.")
L.text('teach', 't-idea4', "4. Is 7 = 9 - 2 true? Draw 9 dots. Make 2 of them rings to cross them out. Count the dark dots that are left: 7. It is true.", parts(7, 2))
L.text('teach', 't-idea5', "5. Bigger numbers work the same way. Is 10 + 4 = 14 true? One full ten-frame and 4 more is 14. It is true.", parts(10, 4))
L.text('teach', 't-idea6', "6. An equation can be just two numbers. 6 = 6 is true. 6 = 9 is not true.")
L.text('teach', 't-idea7', "7. Do not trust how an equation looks. Check it with things or a drawing. Then tell why.")

L.text('worked', 'w1-intro', "Worked Example 1: Is 5 + 2 = 7 true?", parts(5, 2))
L.step('w1-s1', "Show 5 and 2 more. Count them all: 7.")
L.step('w1-s2', "The other side says 7. Both sides are the same. It is true.")
L.text('worked', 'w2-intro', "Worked Example 2: Is 5 = 8 - 2 true?", parts(6, 2))
L.step('w2-s1', "Draw 8 dots and cross out 2. Count what is left: 6.")
L.step('w2-s2', "One side is 5. The other side is 6. They are not the same. It is not true.")
L.text('worked', 'w3-intro', "Worked Example 3: Is 13 = 10 + 3 true?", parts(10, 3))
L.step('w3-s1', "Show 10 and 3 more. That is 1 ten and 3 ones: 13.")
L.step('w3-s2', "Both sides are 13. It is true.")

TF = ["True", "Not true"]

def value(text):
    a, sign, b = text.split(' ')
    return int(a) + int(b) if sign == '+' else int(a) - int(b)

def drawing(text):
    """The dots that show one side: a + b as dark then rings; a - b as what is left dark, with b rings to cross out."""
    a, sign, b = text.split(' ')
    return dots(int(a), int(b)) if sign == '+' else dots(int(a) - int(b), int(b))

def check(id, left, right, where, **more):
    """One side is a + b or a - b and the other a number. The drawing shows the side with the sign."""
    side = left if ' ' in left else right
    number = int(right if ' ' in left else left)
    got = value(side)
    how = "Count all the dots" if '+' in side else "Count the dark dots that are left"
    rings = "the part that is added" if '+' in side else "the part that is taken away"
    L.one(id, f"Beeper checks {left} = {right} with this drawing: {drawing(side)}. The rings show {rings}. Is the equation true?", TF, 1 if got == number else 2,
          f"{how}: {got}. " + (f"Both sides are {got}, so it is true." if got == number else f"{side} is {got}, not {number}, so it is not true."), where, **more)

def which(id, options, where, **more):
    def true(text):
        left, right = text.split(' = ')
        return (value(left) if ' ' in left else int(left)) == (value(right) if ' ' in right else int(right))
    right = [o for o in options if true(o)]
    assert len(right) == 1, (id, right)
    L.one(id, "Which equation is true?", options, options.index(right[0]) + 1, f"{right[0]} is true: both sides are the same amount. The other two are not.", where, **more)

def shows(id, side, options, where, **more):
    got = value(side)
    right = [o for o in options if o in (f"{side} = {got}", f"{got} = {side}")]
    assert len(right) == 1, (id, options)
    how = "Count all the dots" if '+' in side else "Count the dark dots that are left"
    L.one(id, f"Look at the drawing: {drawing(side)}. The rings show {'the part that is added' if '+' in side else 'the part that is taken away'}. All three equations are true. Which one does the drawing show?",
          options, options.index(right[0]) + 1, f"The drawing shows {side}. {how}: {got}. So it shows {right[0]}.", where, **more)

L.one('gp1', "The dark dots and ring dots show 6 + 3. Count all the dots. Is 6 + 3 = 9 true?", TF, 1, "There are 9 dots in all. Both sides are 9, so it is true.", 'guided',
      hint="Count every dot. Is it the same as the number after the equal sign?", figure=parts(6, 3))
check('gp2', '4', '7 - 2', 'guided', hint="Count the dark dots. Is that 4?")
which('gp3', ["3 + 3 = 5", "3 + 3 = 6", "3 + 3 = 7"], 'guided', hint="Show 3 and 3 with your fingers. How many?")

check('ip1', '2 + 5', '7', 'independent')
check('ip2', '8', '4 + 3', 'independent')
check('ip3', '9 - 4', '5', 'independent')
check('ip4', '11', '10 + 2', 'independent')
which('ip5', ["6 - 1 = 4", "6 - 1 = 5", "6 - 1 = 6"], 'independent')
which('ip6', ["9 = 5 + 3", "9 = 5 + 5", "9 = 5 + 4"], 'independent')
shows('ip7', '4 + 4', ["5 + 3 = 8", "4 + 4 = 8", "4 + 3 = 7"], 'independent')
which('ip8', ["8 = 9", "8 = 8", "8 = 18"], 'independent')

L.written('ae1', "Use small things or a drawing to show a grown-up why each of these is true: 5 + 4 = 9, then 6 = 8 - 2, then 10 + 5 = 15. Then show why 3 + 4 = 8 is NOT true. Tell what the equal sign means. On a screen, a grown-up may type for you. On the printed page, you may draw, and a grown-up may write your words on the lines.",
          ["Shows 5 and 4 make 9.", "Shows 8 with 2 taken away leaves 6.", "Shows 10 and 5 make 15.", "Shows that 3 and 4 make 7, not 8.",
           "Says the equal sign means \"the same as\", or that both sides are the same amount."],
          "5 blocks and 4 blocks is 9 blocks. I had 8 and took 2 away and 6 are left. 10 blocks and 5 more blocks is 15 blocks. 3 and 4 is 7, so 8 is wrong. The equal sign means the same.", 'apply')
L.written('ext1', "Only for fun, and only if you want to: is 4 + 2 = 5 + 1 true? Use things to find out, and tell a grown-up why. Then make up your own equation like it, with adding on both sides. On a screen, a grown-up may type for you. On the printed page, a grown-up may write your words on the lines.",
          ["Finds that both sides are 6, so it is true.", "Makes another equation with the same amount on both sides. This goes past the Kindergarten goal and is only for fun."],
          "4 and 2 is 6. 5 and 1 is 6. They are the same, so it is true. 3 + 3 = 2 + 4.", 'extension')

CHECK = [('3 + 2', '5'), ('4 + 4', '9'), ('6', '2 + 4'), ('8', '3 + 6'), ('7 - 3', '4'), ('8 - 5', '2'), ('5', '9 - 4'), ('6', '10 - 3'),
         ('10 + 3', '13'), ('10 + 6', '17'), ('12', '10 + 2'), ('15', '9 + 5'), ('12 - 2', '10'), ('14 - 4', '9')]
for n, (left, right) in enumerate(CHECK, 1):
    check(f'c-check-{n}', left, right, 'pool:true-or-not')
# The true equation has the least, the middle and the greatest changing number four times each, and each place four times.
WHICH = [["2 + 2 = 4", "2 + 2 = 5", "2 + 2 = 6"], ["5 + 3 = 7", "5 + 3 = 8", "5 + 3 = 9"], ["7 = 4 + 2", "7 = 4 + 1", "7 = 4 + 3"], ["9 - 2 = 7", "9 - 2 = 6", "9 - 2 = 5"],
         ["4 = 8 - 3", "4 = 8 - 4", "4 = 8 - 5"], ["10 = 6 + 3", "10 = 6 + 5", "10 = 6 + 4"], ["10 + 1 = 11", "10 + 1 = 10", "10 + 1 = 9"], ["16 = 10 + 8", "16 = 10 + 6", "16 = 10 + 7"],
         ["5 = 6", "5 = 15", "5 = 5"], ["7 - 7 = 0", "7 - 7 = 7", "7 - 7 = 1"], ["18 - 8 = 8", "18 - 8 = 10", "18 - 8 = 18"], ["3 = 9 - 4", "3 = 9 - 5", "3 = 9 - 6"]]
for n, options in enumerate(WHICH, 1):
    which(f'c-which-{n}', options, 'pool:which-is-true')
# All three choices are true equations with the adding or subtracting on the left, so the drawing has to be read.
# Which numbers repeat among the choices changes: sometimes all share a first number, sometimes all share the result,
# sometimes one number runs through all three.
SHOWS = [('3 + 4', ["4 + 4 = 8", "3 + 4 = 7", "2 + 4 = 6"]), ('6 + 2', ["5 + 3 = 8", "4 + 4 = 8", "6 + 2 = 8"]), ('7 - 2', ["7 - 5 = 2", "7 - 3 = 4", "7 - 2 = 5"]),
         ('9 - 6', ["8 - 5 = 3", "9 - 6 = 3", "9 - 3 = 6"]), ('5 + 5', ["5 + 5 = 10", "6 + 4 = 10", "7 + 3 = 10"]), ('10 - 4', ["10 - 6 = 4", "10 - 4 = 6", "8 - 4 = 4"]),
         ('2 + 6', ["2 + 4 = 6", "2 + 5 = 7", "2 + 6 = 8"]), ('8 - 1', ["8 - 1 = 7", "8 - 7 = 1", "8 - 2 = 6"])]
for n, (side, options) in enumerate(SHOWS, 1):
    shows(f'c-shows-{n}', side, options, 'pool:what-it-shows')
L.check({"true-or-not": 3, "which-is-true": 3, "what-it-shows": 2}, {"true-or-not": 2, "which-is-true": 1, "what-it-shows": 1}, ['true-or-not', 'which-is-true', 'what-it-shows'])

def g(id, text, true, where='game'):
    L.one(id, f"{text}  True or not true?", TF, 1 if true else 2, "Both sides are the same amount." if true else "The two sides are not the same amount.", where)
g('k-tut', "1 + 1 = 2", True)
g('k-a1', "2 + 1 = 3", True); g('k-a2', "2 + 2 = 5", False); g('k-a3', "4 - 1 = 3", True); g('k-a4', "5 - 2 = 2", False)
g('k-b1', "6 = 3 + 3", True); g('k-b2', "7 = 5 + 3", False); g('k-b3', "4 = 9 - 5", True); g('k-b4', "10 + 2 = 13", False)
L.one('k-boss-1', "Which is true?", ["4 + 5 = 9", "4 + 5 = 8", "4 + 5 = 10"], 1, "4 + 5 = 9.", 'game')
L.one('k-boss-2', "Which is true?", ["6 = 10 - 3", "6 = 10 - 4", "6 = 10 - 5"], 2, "10 - 4 = 6.", 'game')
L.one('k-boss-3', "Which is true?", ["10 + 7 = 16", "10 + 7 = 18", "10 + 7 = 17"], 3, "10 + 7 = 17.", 'game')
L.number('k-boss-4', "Make it true: 3 + 5 = ___  Tap the number.", 8, "3 + 5 = 8.", 'game')
for id, text, true in [('k-x1', "3 + 1 = 4", True), ('k-x2', "5 = 5", True), ('k-x3', "6 - 2 = 3", False), ('k-x4', "8 = 4 + 5", False)]:
    g(id, text, true, 'bonus:k-bonus')
L.stage('true-1', [('tutorial', ['k-tut']), ('main', ['k-a1', 'k-a2']), ('main', ['k-a3', 'k-a4']), ('boss', ['k-boss-1', 'k-boss-2'])])
L.stage('true-2', [('main', ['k-b1', 'k-b2']), ('main', ['k-b3', 'k-b4']), ('bonus', ('k-bonus', 2)), ('boss', ['k-boss-3', 'k-boss-4'])])

NOTES = {
    "estimatedTimeMinutes": "15 to 20 minutes, in one or two short sittings",
    "howToIntroduce": [
        "Read every part of this lesson aloud. Your child is not expected to read it alone. Read = as \"is the same as\" as well as \"equals\".",
        "The big idea is the equal sign. Many children think it means \"the answer comes next\". Show that it means both sides are the same amount.",
        "Read equations with the single number first, such as 7 = 4 + 3, as often as the usual way round.",
        "Have your child prove an equation with real things or a drawing every time, and say why in words. \"Because I know it\" is not yet an explanation.",
        "Show some equations that are not true and let your child catch them. Children enjoy finding the machine's mistakes.",
        "This lesson uses numbers to 20. For a teen number, use a ten and some ones, as in the lesson on tens and ones.",
        "In the drawings, dark dots and ring dots are two parts. For adding, count them all. For subtracting, the rings are crossed out and the dark dots are what is left. If a screen reader does not speak each dot, set out the same small things instead.",
        "In \"Apply and explain\" your child proves four equations. The app keeps what is typed and does not mark it. Tick each line of the answer key as you see or hear it.",
    ],
    "commonMisconceptions": [
        {"misconception": "Thinking = means \"write the answer\", so 7 = 4 + 3 looks wrong or backward.", "coachingPrompt": "Is 7 the same amount as 4 and 3 together? Show me."},
        {"misconception": "Saying 6 = 6 is not an equation because nothing is added.", "coachingPrompt": "Is 6 the same as 6? Then it is true."},
        {"misconception": "Deciding by how the numbers look, without checking.", "coachingPrompt": "Let us build it with blocks and count."},
        {"misconception": "Calling an equation true because part of it is right, such as 4 + 3 = 8 because 4 and 3 are there.", "coachingPrompt": "What do 4 and 3 make? Is that the number on the other side?"},
    ],
    "checkCoverage": [
        "Each mastery check has 8 questions. Your child passes with no more than 2 wrong. Read each question aloud.",
        "Three questions give an equation and a drawing of dots that Beeper uses to check it. Your child counts the dots and says whether the equation is true. Half are true. No total is printed.",
        "Three questions ask which of three equations is true. Some have the single number first, and some go up to 20.",
        "Two questions show a drawing and ask which of three equations it shows. All three are true equations, so your child has to read the drawing.",
        "The check shows that your child can tell a true equation from one that is not. Explaining why with things or a drawing, which is what Florida asks for, is for you to see and hear in \"Apply and explain\".",
    ],
}

if __name__ == '__main__':
    print(L.write(sys.argv[1], NOTES, None))
