"""Grade 1 Math M2-L05, MA.1.AR.2.2: python3 l05.py <candidate root>."""
import sys
from g1math import Lesson, places, put

L = Lesson(2, 5, 'Balance Beam Check: Is the Equation True or False?',
           {"skill": 'g1.math.ar.true_false_equations', "standard": 'MA.1.AR.2.2', "prerequisites": ['MA.1.NSO.2.2'], "habits": ['MA.K12.MTR.6.1']})

L.text('goal', 'g-world', "Nova checks the balance beam on the Skybridge. If both sides hold the same amount, the beam stays level. The equal sign works the same way: both sides must be worth the same.")
L.text('goal', 'g-goal', "Goal: I can tell whether an addition or subtraction equation is true or false, and explain why.")
L.items('goal', 'g-before', ["You can add and subtract within 20.", "A grown-up reads this lesson aloud with you."])
L.word('g-word1', 'Equal sign', "The = sign. It means both sides are worth the same.")
L.word('g-word2', 'True', "An equation is true when both sides are worth the same.")
L.word('g-word3', 'False', "An equation is false when the two sides are worth different amounts.")

L.text('teach', 't-head', "Both Sides the Same")
L.items('teach', 't-chart', ["Find what each side is worth.", "Same: true. Different: false.", "The answer can be on either side of the equal sign."])
L.text('teach', 't-idea1', "1. The equal sign does not mean the answer comes next. It means the same as, like a level balance.")
L.text('teach', 't-idea2', "2. 9 = 4 + 5 is true. The left side is 9 and the right side is 4 + 5, which is 9.")
L.text('teach', 't-idea3', "3. 6 + 2 = 2 + 6 is true. Both sides are 8.")
L.text('teach', 't-idea4', "4. 12 − 5 = 6 is false. 12 − 5 is 7, and 7 is not the same as 6.")
L.text('teach', 't-idea5', "5. A number by itself on both sides is true: 11 = 11.")
L.text('teach', 't-idea6', "6. To explain, say what each side is worth: \"The left side is 7 and the right side is 6, so it is false.\"")

L.text('worked', 'w1-intro', "Worked Example 1: Is 10 = 3 + 7 true or false?")
L.step('w1-s1', "Left side: 10. Right side: 3 + 7 = 10.")
L.step('w1-s2', "10 and 10 are the same, so it is true.")
L.text('worked', 'w2-intro', "Worked Example 2: Is 5 + 4 = 8 + 2 true or false?")
L.step('w2-s1', "Left side: 5 + 4 = 9. Right side: 8 + 2 = 10.")
L.step('w2-s2', "9 and 10 are different, so it is false.")

TF = ['True', 'False']
L.one('gp1', "Is 9 = 4 + 5 true or false?", TF, 1, "4 + 5 is 9, and 9 is the same as 9: true.", 'guided', hint="What is 4 + 5?")
L.one('gp2', "Is 12 − 5 = 6 true or false?", TF, 2, "12 − 5 is 7, not 6: false.", 'guided', hint="What is 12 − 5?")
L.one('gp3', "Which equation is true?", ['6 + 2 = 2 + 6', '6 + 2 = 9', '6 = 2 + 2'], 1, "6 + 2 and 2 + 6 are both 8.", 'guided', hint="Find what each side is worth.")
L.one('ip1', "Is 11 = 11 true or false?", TF, 1, "Both sides are 11: true.", 'independent')
L.one('ip2', "Is 7 + 7 = 15 true or false?", TF, 2, "7 + 7 is 14, not 15: false.", 'independent')
L.one('ip3', "Is 13 = 10 + 3 true or false?", TF, 1, "10 + 3 is 13: true.", 'independent')
L.one('ip4', "Is 18 − 9 = 8 true or false?", TF, 2, "18 − 9 is 9, not 8: false.", 'independent')
L.one('ip5', "Is 5 + 4 = 8 + 2 true or false?", TF, 2, "5 + 4 is 9 and 8 + 2 is 10: false.", 'independent')
L.one('ip6', "Is 3 + 9 = 6 + 6 true or false?", TF, 1, "3 + 9 is 12 and 6 + 6 is 12: true.", 'independent')
L.one('ip7', "Which equation is false?", ['14 = 7 + 7', '2 + 8 = 10', '16 − 6 = 9'], 3, "16 − 6 is 10, not 9.", 'independent')
L.one('ip8', "Nova says 7 = 10 − 3 is false because the answer must come after the equal sign. Is Nova right?", ['Yes, the answer goes last', 'No, both sides are 7', 'No, 10 − 3 is 6'], 2,
      "The equal sign means both sides are the same. 10 − 3 is 7, so 7 = 10 − 3 is true.", 'independent')

L.written('ae1', "Make a balance with a coat hanger and two cups, or draw one. A grown-up writes three equations, some true and some false. For each, show both sides with objects in the cups, say whether it is true or false, and explain using what each side is worth. On a screen, a grown-up may type for you. On the printed page, write true or false for each.",
          ["Finds the value of each side of each equation.", "Says true when the sides match and false when they do not.", "Explains with the words \"the left side is ... and the right side is ...\".",
           "Shows at least one equation with objects or a drawing."],
          "8 = 5 + 3: left 8, right 8, true. 4 + 6 = 9: left 10, right 9, false. 2 + 7 = 7 + 2: both 9, true.", 'apply')
L.written('ext1', "Change one number in 15 − 7 = 9 so the equation is true. Explain your change. On a screen, a grown-up may type for you.",
          ["Gives a true version, such as 15 − 7 = 8, 16 − 7 = 9 or 15 − 6 = 9.", "Explains by saying what each side is worth."],
          "15 − 7 = 8. 15 − 7 is 8, so both sides are 8.", 'extension')

# True-or-false checks: half true, half false, with the sum or difference on either side and some with four numbers.
EQS = [('8 + 6 = 14', True), ('17 = 9 + 8', True), ('6 + 5 = 10', False), ('20 = 11 + 8', False), ('14 − 5 = 9', True), ('4 = 13 − 8', False),
       ('4 + 9 = 6 + 7', True), ('3 + 8 = 5 + 5', False), ('12 = 12', True), ('19 − 9 = 11', False), ('2 + 9 = 9 + 2', True), ('16 = 10 + 5', False)]
for eq, ok in EQS:
    lhs, rhs = eq.split(' = ')
    val = lambda s: eval(s.replace('−', '-'))
    L.one(f'c-tf-{eq.replace(" ", "").replace("+", "p").replace("−", "m").replace("=", "e")}', f"Is {eq} true or false?", TF, 1 if ok else 2,
          f"The left side is {val(lhs)} and the right side is {val(rhs)}, so it is {'true' if ok else 'false'}.", 'pool:true-or-false')
# Which is true: the true equation's place rotates. The false ones change only the last number, by amounts that make the
# true one the smallest, middle or largest last number in turn, so neither size nor position points to it.
DELTAS = [(-1, 1), (1, 2), (-2, -1)]


def which(form, n, i):
    d1, d2 = DELTAS[i % 3]
    return form.format(n), [form.format(n + d1), form.format(n + d2)]


WHICH = [('9 + 7 = {}', 16), ('15 = 4 + {}', 11), ('11 − 7 = {}', 4), ('2 + 5 = 3 + {}', 4), ('16 = 8 + {}', 8), ('12 − 4 = {}', 8),
         ('6 + 3 = {}', 9), ('14 = 20 − {}', 6), ('2 + 12 = 4 + {}', 10)]
for i, ((form, n), place) in enumerate(zip(WHICH, places(len(WHICH), 3, 25))):
    right, wrongs = which(form, n, i)
    lhs = right.split(' = ')[0]
    L.one(f'c-which-{right.replace(" ", "").replace("+", "p").replace("−", "m").replace("=", "e")}', "Which equation is true?", put(right, wrongs, place), place,
          f"In {right}, both sides are {eval(lhs.replace('−', '-'))}.", 'pool:which-is-true')
L.check({"true-or-false": 5, "which-is-true": 3}, {"true-or-false": 3, "which-is-true": 2}, ['true-or-false', 'which-is-true'])

PLAY = [('10 = 1 + 9', True), ('4 + 4 = 9', False), ('15 − 3 = 12', True), ('2 + 4 = 1 + 5', True), ('20 = 20', True), ('6 = 18 − 11', False),
        ('7 + 10 = 10 + 7', True), ('19 = 12 + 6', False)]
for n, (eq, ok) in enumerate(PLAY, 1):
    lhs, rhs = eq.split(' = ')
    L.one(f'play-m2-l05-{n:02d}', f"Is {eq} true or false?", TF, 1 if ok else 2,
          f"The left side is {eval(lhs.replace('−', '-'))} and the right side is {eval(rhs.replace('−', '-'))}, so it is {'true' if ok else 'false'}.", 'practice:true-or-false')
for n, ((form, v), place) in enumerate(zip([('10 + 7 = {}', 17), ('20 = 10 + {}', 10), ('18 − 5 = {}', 13), ('3 + 14 = 6 + {}', 11)], [2, 3, 1, 3]), 9):
    right, wrongs = which(form, v, n)
    lhs = right.split(' = ')[0]
    L.one(f'play-m2-l05-{n:02d}', "Which equation is true?", put(right, wrongs, place), place,
          f"In {right}, both sides are {eval(lhs.replace('−', '-'))}.", 'practice:which-is-true')

NOTES = {
    "estimatedTimeMinutes": "15 to 20 minutes",
    "howToIntroduce": [
        "Read every part of this lesson aloud, including each equation. Your child is not expected to read it alone.",
        "Use a balance (a coat hanger with two cups works) or draw one. Put each side's objects in a cup.",
        "Say \"the same as\" for the equal sign, so your child does not think it means \"the answer comes next\".",
        "Include equations with the answer first, such as 9 = 4 + 5, and with four numbers, such as 5 + 4 = 8 + 2.",
        "In \"Apply and explain\" you write three equations and listen to your child's reasons. The app keeps what is typed and does not mark it. Tick each line of the answer key as you see or hear it.",
    ],
    "commonMisconceptions": [
        {"misconception": "Thinking 9 = 4 + 5 is wrong because the answer is first.", "coachingPrompt": "What is each side worth? Are they the same?"},
        {"misconception": "In 5 + 4 = 8 + 2, checking only 5 + 4 = 8 and ignoring the + 2.", "coachingPrompt": "Find what the whole right side is worth."},
        {"misconception": "Calling an equation true because the numbers look familiar.", "coachingPrompt": "Work out each side. Say both values out loud."},
    ],
    "checkCoverage": [
        "Each mastery check has 8 questions; your child passes with no more than 2 wrong. Each review check has 5 questions; your child passes with no more than 1 wrong. Read each question and equation aloud.",
        "Five mastery questions ask whether an equation is true or false. About half are true. Some have the answer first and some have four numbers.",
        "Three mastery questions ask which of three equations is true. The false ones are only one off, so each side has to be worked out.",
        "Explaining why is in \"Apply and explain\" and is for you to listen to.",
    ],
}

if __name__ == '__main__':
    print(L.write(sys.argv[1], NOTES, None))
