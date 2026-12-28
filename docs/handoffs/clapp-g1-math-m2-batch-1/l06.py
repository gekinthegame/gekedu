"""Grade 1 Math M2-L06, MA.1.AR.2.3: python3 l06.py <candidate root>."""
import sys
from g1math import Lesson

L = Lesson(2, 6, 'Find the Missing Number: Unknowns in Any Place',
           {"skill": 'g1.math.ar.unknown_any_position', "standard": 'MA.1.AR.2.3', "prerequisites": ['MA.1.AR.2.1'], "habits": ['MA.K12.MTR.1.1']})

L.text('goal', 'g-world', "A storm smudged some numbers on Nova's mission board. Each equation is missing one number, and it could be anywhere. Nova uses what she knows about adding and subtracting to find each one.")
L.text('goal', 'g-goal', "Goal: I can find the missing number in an addition or subtraction equation, wherever the missing number is.")
L.items('goal', 'g-before', ["You can add and subtract within 20.", "You can restate subtraction as a missing addend.", "A grown-up reads this lesson aloud with you."])
L.word('g-word1', 'Unknown', "A number we do not know yet. We show it with a box □ or a question mark ?.")

L.text('teach', 't-head', "Finding the Smudged Number")
L.items('teach', 't-chart', ["Read the equation and find the box.", "Think of the three numbers in the family.", "Check by putting your number in the box."])
L.text('teach', 't-idea1', "1. The box can be anywhere: at the start, in the middle, at the end, or on the left of the equal sign.")
L.text('teach', 't-idea2', "2. 9 + □ = 12: 9 and what make 12? Count on from 9: 10, 11, 12. That is 3.")
L.text('teach', 't-idea3', "3. 17 = □ + 5: something and 5 make 17. 12 and 5 make 17, so the box is 12.")
L.text('teach', 't-idea4', "4. ? − 4 = 8: what number, take away 4, leaves 8? 4 and 8 make 12, so it is 12.")
L.text('teach', 't-idea5', "5. 15 − □ = 9: 15 take away what leaves 9? 9 and 6 make 15, so the box is 6.")
L.text('teach', 't-idea6', "6. Always check: put your number in the box and see if both sides are the same.")

L.text('worked', 'w1-intro', "Worked Example 1: □ + 6 = 13.")
L.step('w1-s1', "Something and 6 make 13. 6 and 7 make 13.")
L.step('w1-s2', "The box is 7. Check: 7 + 6 = 13.")
L.text('worked', 'w2-intro', "Worked Example 2: 10 = 18 − □.")
L.step('w2-s1', "18 take away what leaves 10? 10 and 8 make 18.")
L.step('w2-s2', "The box is 8. Check: 18 − 8 = 10.")

L.number('gp1', "What number goes in the box? 9 + □ = 12", 3, "9 and 3 make 12.", 'guided', hint="Count on from 9 to 12.")
L.number('gp2', "What number goes in the box? 17 = □ + 5", 12, "12 and 5 make 17.", 'guided', hint="Something and 5 make 17.")
L.number('gp3', "What number is the question mark? ? − 4 = 8", 12, "12 take away 4 leaves 8.", 'guided', hint="4 and 8 make what?")
L.number('ip1', "What number goes in the box? 15 − □ = 9", 6, "15 take away 6 leaves 9.", 'independent')
L.number('ip2', "What number goes in the box? □ + 6 = 13", 7, "7 and 6 make 13.", 'independent')
L.number('ip3', "What number goes in the box? 10 = 18 − □", 8, "18 take away 8 leaves 10.", 'independent')
L.number('ip4', "What number goes in the box? 4 + □ = 11", 7, "4 and 7 make 11.", 'independent')
L.number('ip5', "What number goes in the box? 20 = 10 + □", 10, "10 and 10 make 20.", 'independent')
L.number('ip6', "What number goes in the box? □ − 9 = 9", 18, "18 take away 9 leaves 9.", 'independent')
L.number('ip7', "What number goes in the box? 14 = □ + 8", 6, "6 and 8 make 14.", 'independent')
L.one('ip8', "Nova says the box in 16 − □ = 7 is 23. Is she right?", ['Yes, 16 and 7 make 23', 'No, the box is 9', 'No, the box is 7'], 2,
      "16 take away 9 leaves 7, so the box is 9. Check: 16 − 9 = 7.", 'independent')

L.written('ae1', "Make a smudged-number game with a grown-up. The grown-up writes 4 equations with a box in a different place each time: at the start, in the middle, at the end, and on the left of the equal sign. Find each missing number and show how you checked it, using objects, a number line or a fact you know. On a screen, a grown-up may type for you. On the printed page, write each missing number.",
          ["Finds each missing number correctly.", "Solves boxes in at least three different places.", "Checks each by putting the number in the box and comparing both sides."],
          "□ + 5 = 14: 9, check 9 + 5 = 14. 11 − □ = 3: 8, check 11 − 8 = 3. 7 + 9 = □: 16. 13 = □ + 4: 9, check 9 + 4 = 13.", 'apply')
L.written('ext1', "Write your own equation with a box on the left of the equal sign. Give it to a grown-up to solve, and tell the answer. On a screen, a grown-up may type for you.",
          ["Writes a correct equation within 20 with the box on the left side of the equal sign.", "States the right missing number."],
          "□ = 6 + 7. The box is 13.", 'extension')

# Check pools. The box takes every place, and no family is shared with the worksheet or the game practice.
ADD = [('8 + □ = 15', 7), ('□ + 4 = 9', 5), ('13 = 5 + □', 8), ('19 = □ + 9', 10), ('□ = 11 + 6', 17), ('6 + □ = 9', 3), ('□ + 7 = 18', 11),
       ('16 = 4 + □', 12), ('3 + □ = 14', 11), ('15 = □ + 7', 8)]
SUB = [('□ − 5 = 7', 12), ('14 − □ = 9', 5), ('11 = □ − 6', 17), ('8 = 17 − □', 9), ('□ − 8 = 11', 19), ('12 − □ = 5', 7), ('6 = □ − 5', 11),
       ('20 − □ = 15', 5), ('□ − 3 = 16', 19), ('9 = 13 − □', 4)]
for eq, ans in ADD:
    L.number(f'c-add-{eq.replace(" ", "").replace("□", "b").replace("+", "p").replace("=", "e")}', f"What number goes in the box? {eq}", ans,
             f"Put {ans} in the box: {eq.replace('□', str(ans))}. Both sides are the same.", 'pool:missing-in-addition')
for eq, ans in SUB:
    L.number(f'c-sub-{eq.replace(" ", "").replace("□", "b").replace("−", "m").replace("=", "e")}', f"What number goes in the box? {eq}", ans,
             f"Put {ans} in the box: {eq.replace('□', str(ans))}. Both sides are the same.", 'pool:missing-in-subtraction')
L.check({"missing-in-addition": 4, "missing-in-subtraction": 4}, {"missing-in-addition": 3, "missing-in-subtraction": 2}, ['missing-in-addition', 'missing-in-subtraction'])

PLAY = [('5 + □ = 6', 1, 'missing-in-addition'), ('□ + 10 = 12', 2, 'missing-in-addition'), ('11 = □ + 1', 10, 'missing-in-addition'),
        ('20 = 13 + □', 7, 'missing-in-addition'), ('□ = 14 + 5', 19, 'missing-in-addition'), ('2 + □ = 4', 2, 'missing-in-addition'),
        ('□ − 10 = 5', 15, 'missing-in-subtraction'), ('10 − □ = 2', 8, 'missing-in-subtraction'), ('3 = □ − 3', 6, 'missing-in-subtraction'),
        ('7 = 19 − □', 12, 'missing-in-subtraction'), ('□ − 1 = 14', 15, 'missing-in-subtraction'), ('18 − □ = 4', 14, 'missing-in-subtraction')]
for n, (eq, ans, pool) in enumerate(PLAY, 1):
    L.number(f'play-m2-l06-{n:02d}', f"What number goes in the box? {eq}", ans, f"Put {ans} in the box: {eq.replace('□', str(ans))}. Both sides are the same.", f'practice:{pool}')

NOTES = {
    "estimatedTimeMinutes": "15 to 20 minutes",
    "howToIntroduce": [
        "Read every part of this lesson aloud, including each equation. Say \"box\" for □ and \"what number\" for ?. Your child is not expected to read it alone.",
        "Cover a number with a sticky note or a cup to make a box. Lift it to check.",
        "Put the box in every place, including the left of the equal sign, such as 17 = □ + 5. The benchmark asks for unknowns in any position.",
        "Ask your child to check each answer by putting it in the box and seeing if both sides match.",
        "In \"Apply and explain\" you write four equations with boxes in different places. The app keeps what is typed and does not mark it. Tick each line of the answer key as you see it.",
    ],
    "commonMisconceptions": [
        {"misconception": "Adding the two numbers shown no matter where the box is, such as 9 + □ = 12 as 21.", "coachingPrompt": "Put 21 in the box. Is 9 + 21 the same as 12?"},
        {"misconception": "For □ − 4 = 8, giving 4.", "coachingPrompt": "Start with your number and take 4 away. Is 8 left?"},
        {"misconception": "Getting stuck when the box is on the left of the equal sign.", "coachingPrompt": "Read it the other way: what plus 5 is the same as 17?"},
    ],
    "checkCoverage": [
        "Each mastery check has 8 questions; your child passes with no more than 2 wrong. Each review check has 5 questions; your child passes with no more than 1 wrong. Read each question and equation aloud.",
        "Half the questions have a box in an addition equation and half in a subtraction equation. The box is at the start, in the middle, at the end, or on the left of the equal sign.",
        "The worksheet, the checks and any game practice use different number families.",
    ],
}

if __name__ == '__main__':
    print(L.write(sys.argv[1], NOTES, None))
