"""Kindergarten Math M3-L04, MA.K.NSO.3.2 part 1 of 2: python3 l04.py <candidate root>."""
import sys
from gkmath import Lesson, parts, line, dots

L = Lesson(3, 4, 'Beeper Adds It Up: Adding with Sums to 10',
           {"skill": 'gk.math.nso.add_within_10', "standard": 'MA.K.NSO.3.2', "prerequisites": ['MA.K.NSO.3.1', 'MA.K.AR.1.2'], "habits": ['MA.K12.MTR.3.1']})

L.text('goal', 'g-world', "Beeper is building a big machine and needs to add parts fast. Beeper has three good ways to add. Which way works best for you?")
L.text('goal', 'g-goal', "Goal: I can add two numbers with a sum up to 10, using a way I can trust.")
L.items('goal', 'g-before', ["You can put two groups together and count them.", "You can count on from a number.", "Have 10 small things nearby, such as blocks or beans.", "A grown-up reads this lesson aloud with you."])
L.word('g-word1', 'Sum', "The number you get when you add. The sum of 4 and 2 is 6.")
L.word('g-word2', 'Count on', "To start at one number and count up the other number. 4, then 5, 6.")
L.word('g-word3', 'Equation', "A number sentence, such as 4 + 2 = 6.")

L.text('teach', 't-head', "Three Ways to Add")
L.items('teach', 't-chart', [
    "Count all: show both parts and count every one.",
    "Count on: start at the bigger number and count up.",
    "Jump: hop along a number line.",
])
L.text('teach', 't-idea1', "1. Count all. For 4 + 2, show 4 and 2 more. Count every dot: 1, 2, 3, 4, 5, 6. The sum is 6.", parts(4, 2))
L.text('teach', 't-idea2', "2. Count on. For 4 + 2, keep 4 in your head. Count up 2 more on your fingers: 5, 6. The sum is 6.")
L.text('teach', 't-idea3', "3. Jump. For 4 + 2, start at 4 on the number line. Make 2 hops to the right. You land on 6.", line(0, 10))
L.text('teach', 't-idea4', "4. Start with the bigger number. 2 + 7 is the same as 7 + 2. Start at 7 and count on 2: 8, 9. That is quicker than counting on 7.")
L.text('teach', 't-idea5', "5. Adding 0 changes nothing. 6 + 0 = 6. And 0 + 6 = 6.")
L.text('teach', 't-idea6', "6. All three ways give the same sum. Pick the way you can do right every time. Then check with another way.")

L.text('worked', 'w1-intro', "Worked Example 1: 3 + 5 = ?", parts(3, 5))
L.step('w1-s1', "Count all: 1, 2, 3, then 4, 5, 6, 7, 8.")
L.step('w1-s2', "3 + 5 = 8.")
L.text('worked', 'w2-intro', "Worked Example 2: 2 + 7 = ?")
L.step('w2-s1', "Start with the bigger number, 7. Count on 2: 8, 9.")
L.step('w2-s2', "2 + 7 = 9.")
L.text('worked', 'w3-intro', "Worked Example 3: 6 + 4 = ?", line(0, 10))
L.step('w3-s1', "Start at 6 on the number line. Make 4 hops: 7, 8, 9, 10.")
L.step('w3-s2', "6 + 4 = 10.")

def add(id, a, b, where, **more):
    big, small = max(a, b), min(a, b)
    how = f"Adding 0 changes nothing. {a} + {b} = {a + b}." if small == 0 else f"Start at {big} and count on {small}. {a} + {b} = {a + b}."
    L.number(id, f"{a} + {b} = ___", a + b, how, where, **more)

def shown(id, a, b, where, **more):
    L.number(id, f"Count all to add: {dots(a)} and {dots(b)}. {a} + {b} = ___", a + b, f"Count every dot. {a} + {b} = {a + b}.", where, **more)

def one(n, thing):
    """'1 bolt', '2 bolts'."""
    single = {'leaves': 'leaf'}.get(thing, thing[:-1])
    return f"{n} {single if n == 1 else thing}"

def pick(id, a, b, options, where, **more):
    L.one(id, f"Beeper has {one(a, 'bolts')} and gets {b} more. What is {a} + {b}?", options, options.index(a + b) + 1,
          f"Start at {max(a, b)} and count on {min(a, b)}. {a} + {b} = {a + b}.", where, **more)

L.number('gp1', "The dark dots show 5. The ring dots show 2 more. 5 + 2 = ___", 7, "Count all the dots, or start at 5 and count on 2: 6, 7.", 'guided',
         hint="Count every dot, dark and ring.", figure=parts(5, 2))
add('gp2', 6, 3, 'guided', hint="Keep 6 in your head. Count on 3 fingers. The first finger is 7. Keep going.")
add('gp3', 1, 8, 'guided', hint="Start with the bigger number, 8, and count on 1.")

shown('ip1', 2, 2, 'independent')
shown('ip2', 4, 3, 'independent')
add('ip3', 5, 1, 'independent')
add('ip4', 3, 6, 'independent')
add('ip5', 7, 0, 'independent')
add('ip6', 4, 4, 'independent')
add('ip7', 2, 8, 'independent')
pick('ip8', 5, 4, [8, 9, 10], 'independent')

L.written('ae1', "A grown-up says these three: 4 + 3, 2 + 6 and 5 + 5. Find each sum your own way: with things, fingers, a drawing, counting on, or a number line. Then show one of them a second way to check. Tell which way you like best and why. On a screen, a grown-up may type for you. On the printed page, write the sums, and a grown-up may write your words on the lines.",
          ["Finds 7, 8 and 10.", "Uses a method without help and gets the same answer when asked again.", "Checks one sum with a second method.", "Names the method used. The parent notes which method the child relies on."],
          "7, 8, 10. I counted on with my fingers. I checked 4 + 3 with blocks. I like fingers best.", 'apply')
L.written('ext1', "Find 2 + 7. Then find 7 + 2. What do you notice? Try it with 3 + 5 and 5 + 3. Which one is quicker to count on, and why? On a screen, a grown-up may type for you. On the printed page, a grown-up may write your words on the lines.",
          ["Finds the same sum both ways round.", "Says that starting with the bigger number means less counting."],
          "2 + 7 is 9 and 7 + 2 is 9. They are the same. I start at 7 because then I only count 2.", 'extension')

FACTS = [(0, 0), (0, 1), (1, 1), (2, 1), (1, 3), (3, 2), (2, 4), (5, 2), (1, 6), (3, 3), (4, 5), (6, 2), (3, 7), (8, 1), (0, 5), (9, 0), (5, 5), (2, 7), (6, 4), (1, 9)]
for a, b in FACTS:
    add(f'c-add-{a}-{b}', a, b, 'pool:add-facts')
# The sum is the least, the middle and the greatest choice about equally often.
for a, b, options in [(3, 1, [4, 5, 6]), (2, 5, [6, 7, 8]), (4, 2, [4, 5, 6]), (6, 3, [10, 9, 11]), (1, 7, [7, 9, 8]), (5, 3, [8, 6, 7]), (4, 6, [8, 10, 9]), (7, 2, [9, 10, 8]), (2, 3, [6, 7, 5]), (0, 8, [9, 0, 8])]:
    pick(f'c-story-{a}-{b}', a, b, options, 'pool:add-stories')
L.check({"add-facts": 5, "add-stories": 3}, {"add-facts": 2, "add-stories": 2}, ['add-facts', 'add-stories'])

def g(id, a, b, where='game'):
    L.number(id, f"{a} + {b} = ___  Tap the sum.", a + b, f"{a} + {b} = {a + b}.", where)
g('k-tut', 1, 1)
g('k-a1', 2, 1); g('k-a2', 2, 2); g('k-a3', 3, 1); g('k-a4', 4, 1)
g('k-b1', 3, 3); g('k-b2', 5, 2); g('k-b3', 4, 4); g('k-b4', 6, 3)
g('k-boss-1', 5, 5); g('k-boss-2', 2, 7); g('k-boss-3', 0, 9); g('k-boss-4', 4, 6)
for id, a, b in [('k-x1', 1, 2), ('k-x2', 3, 2), ('k-x3', 5, 1), ('k-x4', 2, 6)]:
    g(id, a, b, 'bonus:k-bonus')
L.stage('add-1', [('tutorial', ['k-tut']), ('main', ['k-a1', 'k-a2']), ('main', ['k-a3', 'k-a4']), ('boss', ['k-boss-1', 'k-boss-2'])])
L.stage('add-2', [('main', ['k-b1', 'k-b2']), ('main', ['k-b3', 'k-b4']), ('bonus', ('k-bonus', 2)), ('boss', ['k-boss-3', 'k-boss-4'])])

NOTES = {
    "estimatedTimeMinutes": "15 to 20 minutes, in one or two short sittings",
    "howToIntroduce": [
        "Read every part of this lesson aloud. Your child is not expected to read it alone. Read 4 + 2 = as \"four plus two equals\".",
        "Florida asks for adding that is reliable, not adding from memory. Your child may use fingers, things, drawings or a number line on every question, including the check.",
        "Help your child settle on one method that gives the right answer every time. Counting all is fine. Counting on is quicker when your child is ready.",
        "Show that the order does not matter: 2 + 7 and 7 + 2 give the same sum, so start with the bigger number.",
        "Practice adding 0. Many children think adding must make a number bigger.",
        "In \"Apply and explain\" your child adds three ways of their choosing. The app keeps what is typed and does not mark it. Tick each line of the answer key as you see or hear it.",
    ],
    "commonMisconceptions": [
        {"misconception": "Counting the starting number again when counting on, so 4 + 2 comes out as 5.", "coachingPrompt": "You already have 4. Say 4, then count 2 more fingers: 5, 6."},
        {"misconception": "Losing track of how many have been counted on.", "coachingPrompt": "Put up one finger for each number you say. Stop when 3 fingers are up."},
        {"misconception": "Thinking 6 + 0 is 7 or 0.", "coachingPrompt": "You have 6 and I give you none. How many now?"},
        {"misconception": "Always counting on from the first number, even in 1 + 8.", "coachingPrompt": "Which number is bigger? Start there. It is less work."},
    ],
    "checkCoverage": [
        "Each mastery check has 8 questions. Your child passes with no more than 2 wrong. Read each question aloud.",
        "Five questions give two numbers to add, such as 3 + 6, with sums from 0 to 10. Your child types the sum. There is no picture; fingers and real things are welcome.",
        "Three questions tell of Beeper having some bolts and getting more, and your child picks the sum.",
        "Facts with 0 and facts that make 10 are in the pool.",
        "The check shows that your child can find sums. Which method your child trusts, and whether it works every time, is for you to see in \"Apply and explain\".",
    ],
}

if __name__ == '__main__':
    print(L.write(sys.argv[1], NOTES, None))
