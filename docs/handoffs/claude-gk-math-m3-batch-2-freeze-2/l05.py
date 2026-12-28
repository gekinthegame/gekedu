"""Kindergarten Math M3-L05, MA.K.NSO.3.2 part 2 of 2: python3 l05.py <candidate root>."""
import sys
from gkmath import Lesson, parts, line, dots

L = Lesson(3, 5, 'Fact Family Robots: Subtracting with Related Facts',
           {"skill": 'gk.math.nso.subtract_related_facts', "standard": 'MA.K.NSO.3.2', "prerequisites": ['MA.K.NSO.3.1', 'MA.K.AR.1.2'], "habits": ['MA.K12.MTR.5.1']})

L.text('goal', 'g-world', "Three robots live in one house: 3, 5 and 8. They are a fact family. They make adding facts and subtracting facts together, and they always use the same three numbers.")
L.text('goal', 'g-goal', "Goal: I can subtract within 10. I can use an adding fact I know to help me.")
L.items('goal', 'g-before', ["You can add two numbers with a sum up to 10.", "You can take some away and count what is left.", "Have 10 small things nearby, such as blocks or beans.", "A grown-up reads this lesson aloud with you."])
L.word('g-word1', 'Fact family', "The adding and subtracting facts that use the same three numbers.")
L.word('g-word2', 'Related facts', "Facts from the same family, such as 5 + 3 = 8 and 8 - 3 = 5.")
L.word('g-word3', 'Take away', "To subtract.")

L.text('teach', 't-head', "One Family, Four Facts")
L.items('teach', 't-chart', [
    "5 and 3 make 8. 3 and 5 make 8.",
    "8 take away 5 is 3. 8 take away 3 is 5.",
    "If you know the adding fact, you know the subtracting fact.",
])
L.text('teach', 't-idea1', "1. Here are 8 gears: 5 dark and 3 rings. 5 + 3 = 8. And 3 + 5 = 8.", parts(5, 3))
L.text('teach', 't-idea2', "2. Take the 3 ring gears away. 5 are left. 8 - 3 = 5.")
L.text('teach', 't-idea3', "3. Put them back. Now take the 5 dark gears away. 3 are left. 8 - 5 = 3.")
L.text('teach', 't-idea4', "4. The numbers 3, 5 and 8 make a fact family. The biggest number, 8, is the whole. 3 and 5 are the parts.")
L.text('teach', 't-idea5', "5. Use adding to subtract. For 9 - 4, think: 4 and what make 9? 4 + 5 = 9. So 9 - 4 = 5.")
L.text('teach', 't-idea6', "6. You can also count back. For 7 - 2, start at 7 and hop back 2: 6, 5. So 7 - 2 = 5.", line(0, 10))
L.text('teach', 't-idea7', "7. Taking away 0 leaves the same number: 6 - 0 = 6. Taking away all of them leaves 0: 6 - 6 = 0.")

L.text('worked', 'w1-intro', "Worked Example 1: 6 - 2 = ?", parts(4, 2))
L.step('w1-s1', "There are 6 dots. The 2 ring dots are taken away.")
L.step('w1-s2', "4 dark dots are left. 6 - 2 = 4.")
L.text('worked', 'w2-intro', "Worked Example 2: You know 6 + 4 = 10. What is 10 - 4?")
L.step('w2-s1', "6, 4 and 10 are a fact family. 10 is the whole. 6 and 4 are the parts.")
L.step('w2-s2', "Take away the part 4. The other part, 6, is left. 10 - 4 = 6.")
L.text('worked', 'w3-intro', "Worked Example 3: 7 - 5 = ?")
L.step('w3-s1', "Think of adding: 5 and what make 7? 5 + 2 = 7.")
L.step('w3-s2', "So 7 - 5 = 2.")

def sub(id, a, b, where, **more):
    c = a - b
    how = (f"Taking away 0 leaves the same number. {a} - 0 = {a}." if b == 0 else f"Taking away all {a} leaves none. {a} - {a} = 0." if c == 0 else
           f"Think: {b} and what make {a}? {b} + {c} = {a}. So {a} - {b} = {c}.")
    L.number(id, f"{a} - {b} = ___", c, how, where, **more)

def related(id, a, b, where, first=False, **more):
    """a + b is given. The child takes away b, or a when first is set, so the answer is not always the same term of the fact."""
    away, left = (a, b) if first else (b, a)
    L.number(id, f"You know {a} + {b} = {a + b}. So {a + b} - {away} = ___", left, f"{a}, {b} and {a + b} are a fact family. Take away {away} and {left} is left.", where, **more)

def model(id, a, b, where, first=False, **more):
    """The family as dots with only the whole named: a dark, b ring. The child takes away one part and counts or reasons for the other."""
    away, left = (a, b) if first else (b, a)
    L.number(id, f"The dark dots and the ring dots together make {a + b}: {dots(a, b)}. So {a + b} - {away} = ___", left,
             f"{a} dark and {b} ring make {a + b}. Take away {away} and {left} are left. {a + b} - {away} = {left}.", where, **more)

def family(id, a, b, options, right, where, **more):
    L.one(id, f"Which fact is in the same fact family as {a} + {b} = {a + b}?", options, right,
          f"The family uses {a}, {b} and {a + b}. {options[right - 1]} uses the same three numbers and is true.", where, **more)

L.number('gp1', f"Beeper has 7 gears: {dots(4, 3)}. The rings show the 3 that Beeper takes away. 7 - 3 = ___", 4,
         "Count the dark dots that are left: 4. 7 - 3 = 4.", 'guided', hint="Count only the dark dots.")
related('gp2', 3, 2, 'guided', hint="3, 2 and 5 are the family. Take away 2. Which part is left?")
sub('gp3', 8, 6, 'guided', hint="Think of adding: 6 and what make 8?")

related('ip1', 4, 1, 'independent')
related('ip2', 2, 6, 'independent', first=True)
model('ip3', 5, 3, 'independent')
sub('ip4', 5, 2, 'independent')
sub('ip5', 9, 3, 'independent')
sub('ip6', 10, 7, 'independent')
sub('ip7', 4, 0, 'independent')
family('ip8', 2, 5, ["7 - 2 = 5", "7 - 3 = 4", "5 - 2 = 3"], 1, 'independent')

L.written('ae1', "Pick three numbers that make a fact family, such as 2, 4 and 6. The two parts must be different numbers, and not 0. Use small things to show the family. Tell a grown-up the two adding facts and the two subtracting facts. Then do it with a new family. On a screen, a grown-up may type for you. On the printed page, write the facts or have a grown-up write them on the lines.",
          ["Shows the whole and the two parts with real things. The parts are different and neither is 0.", "Says both adding facts.", "Says both subtracting facts.", "Does it again with a second family, for four different facts each time."],
          "2 + 4 = 6. 4 + 2 = 6. 6 - 2 = 4. 6 - 4 = 2. Then 3, 7 and 10.", 'apply')
L.written('ext1', "The robots 4, 4 and 8 are a fact family. How many different facts can they make? Tell a grown-up why this family is special. On a screen, a grown-up may type for you. On the printed page, a grown-up may write your words on the lines.",
          ["Finds 4 + 4 = 8 and 8 - 4 = 4.", "Says there are only two facts because the two parts are the same."],
          "4 + 4 = 8 and 8 - 4 = 4. Only two, because both parts are 4.", 'extension')

# Answers run from 0 to 9 and no answer comes up more than twice, so one fixed guess earns little.
for a, b in [(2, 1), (3, 1), (4, 1), (5, 3), (6, 2), (7, 2), (7, 6), (8, 3), (8, 5), (9, 2), (9, 5), (10, 4), (10, 2), (6, 0), (5, 5), (10, 1)]:
    sub(f'c-sub-{a}-{b}', a, b, 'pool:subtract')
# Four give the adding fact in full. Six show the family as dots and name only the whole, so the answer is not a number
# printed in the question.
for n, (a, b) in enumerate([(1, 2), (4, 3), (3, 5), (8, 2)]):
    related(f'c-related-{a}-{b}', a, b, 'pool:related-fact', first=n % 2 == 1)
for n, (a, b) in enumerate([(3, 1), (2, 4), (6, 1), (5, 4), (2, 7), (4, 6)]):
    model(f'c-model-{a}-{b}', a, b, 'pool:related-fact', first=n % 2 == 1)
# Every choice is a true fact. Two or three choices start with the same whole, and twice the family member is the other
# adding fact, so the stem has to be read.
FAMILY = [(1, 3, ["4 - 1 = 3", "4 - 2 = 2", "3 - 1 = 2"], 1), (2, 3, ["5 - 1 = 4", "5 - 3 = 2", "3 - 2 = 1"], 2), (4, 2, ["6 - 3 = 3", "4 - 2 = 2", "6 - 2 = 4"], 3),
          (3, 4, ["4 + 3 = 7", "7 - 2 = 5", "3 + 3 = 6"], 1), (5, 3, ["8 - 4 = 4", "8 - 5 = 3", "5 - 3 = 2"], 2), (6, 3, ["9 - 5 = 4", "6 - 3 = 3", "9 - 6 = 3"], 3),
          (1, 9, ["10 - 9 = 1", "10 - 8 = 2", "9 - 1 = 8"], 1), (7, 3, ["10 - 6 = 4", "3 + 7 = 10", "7 - 3 = 4"], 2)]
for a, b, options, right in FAMILY:
    family(f'c-family-{a}-{b}', a, b, options, right, 'pool:same-family')
L.check({"subtract": 5, "related-fact": 2, "same-family": 1}, {"subtract": 2, "related-fact": 1, "same-family": 1}, ['subtract', 'related-fact', 'same-family'])

def g(id, a, b, where='game'):
    L.number(id, f"{a} - {b} = ___  Tap the answer.", a - b, f"{a} - {b} = {a - b}.", where)
g('k-tut', 2, 1)
g('k-a1', 3, 1); g('k-a2', 4, 2); g('k-a3', 5, 1); g('k-a4', 5, 4)
g('k-b1', 6, 3); g('k-b2', 7, 5); g('k-b3', 8, 4); g('k-b4', 9, 6)
L.number('k-boss-1', "5 + 4 = 9. So 9 - 4 = ___  Tap the answer.", 5, "5, 4 and 9 are a fact family.", 'game')
g('k-boss-2', 10, 5)
L.number('k-boss-3', "3 + 7 = 10. So 10 - 7 = ___  Tap the answer.", 3, "3, 7 and 10 are a fact family.", 'game')
g('k-boss-4', 8, 0)
for id, a, b in [('k-x1', 4, 3), ('k-x2', 6, 1), ('k-x3', 7, 4), ('k-x4', 9, 9)]:
    g(id, a, b, 'bonus:k-bonus')
L.stage('family-1', [('tutorial', ['k-tut']), ('main', ['k-a1', 'k-a2']), ('main', ['k-a3', 'k-a4']), ('boss', ['k-boss-1', 'k-boss-2'])])
L.stage('family-2', [('main', ['k-b1', 'k-b2']), ('main', ['k-b3', 'k-b4']), ('bonus', ('k-bonus', 2)), ('boss', ['k-boss-3', 'k-boss-4'])])

NOTES = {
    "estimatedTimeMinutes": "15 to 20 minutes, in one or two short sittings",
    "howToIntroduce": [
        "Read every part of this lesson aloud. Your child is not expected to read it alone. Read 8 - 3 = as \"eight minus three equals\" or \"eight take away three is\".",
        "Build a fact family with real things: 5 red blocks and 3 blue blocks make 8. Take the blue away and the red are left. Put them back and take the red away.",
        "Say all four facts of a family together. Then hide a part and ask what is hiding.",
        "Teach the question \"what do I add to get there?\" For 9 - 4: \"4 and what make 9?\"",
        "Florida asks for subtracting that is reliable, not from memory. Fingers, things, drawings and counting back are all fine on every question, including the check.",
        "In \"Apply and explain\" your child builds two fact families. The app keeps what is typed and does not mark it. Tick each line of the answer key as you see or hear it.",
    ],
    "commonMisconceptions": [
        {"misconception": "Adding when the sign is minus.", "coachingPrompt": "Look at the sign. Are we putting together or taking away?"},
        {"misconception": "Counting back and saying the starting number as the first count, so 7 - 2 comes out as 6.", "coachingPrompt": "Start at 7. One hop back lands on 6. Two hops back lands on 5."},
        {"misconception": "Thinking any three numbers make a fact family.", "coachingPrompt": "Do the two small numbers add up to the big one? Check with blocks."},
        {"misconception": "Thinking 6 - 0 is 0.", "coachingPrompt": "You have 6 and I take none. How many do you still have?"},
    ],
    "checkCoverage": [
        "Each mastery check has 8 questions. Your child passes with no more than 2 wrong. Read each question aloud.",
        "Five questions give a subtraction within 10, such as 8 - 3. Your child types the answer.",
        "Two questions ask for a related subtracting fact. Some give the adding fact, such as \"You know 4 + 3 = 7. So 7 - 3 = ___\". Others show the two parts as dark dots and ring dots and name only the whole.",
        "One question asks which fact is in the same fact family as an adding fact. All three choices are true facts; only one uses the same three numbers.",
        "Fingers and real things are welcome. Telling all four facts of a family is for you to hear in \"Apply and explain\".",
    ],
}

if __name__ == '__main__':
    print(L.write(sys.argv[1], NOTES, None))
