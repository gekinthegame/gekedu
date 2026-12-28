"""Grade 1 Math M2-L01, MA.1.NSO.2.1: python3 l01.py <candidate root>."""
import sys
from g1math import Lesson

L = Lesson(2, 1, 'Quick Facts Patrol: Adding and Subtracting Within 10',
           {"skill": 'g1.math.nso.facts_to_10', "standard": 'MA.1.NSO.2.1', "prerequisites": [], "habits": ['MA.K12.MTR.3.1']})

L.text('goal', 'g-world', "Nova and the Skybridge Helpers answer calls fast. To get to a rescue quickly, a helper has to know small number facts right away. Today you will practice the facts that make numbers up to 10.")
L.text('goal', 'g-goal', "Goal: I can add numbers with sums up to 10 and do the matching subtraction facts quickly and correctly.")
L.items('goal', 'g-before', ["You can add and subtract within 10 with objects or fingers.", "A grown-up reads this lesson aloud with you."])
L.word('g-word1', 'Fact', "A small adding or subtracting sentence you know, such as 3 + 4 = 7.")
L.word('g-word2', 'Fact family', "Facts that use the same three numbers: 3 + 4 = 7, 4 + 3 = 7, 7 − 3 = 4, 7 − 4 = 3.")
L.word('g-word3', 'Sum', "The answer when you add.")
L.word('g-word4', 'Difference', "The answer when you subtract.")

L.text('teach', 't-head', "Nova's Fact Tricks")
L.items('teach', 't-chart', ["Adding 0 keeps the number the same.", "Adding 1 is the next number.", "You can add in any order: 2 + 6 = 6 + 2.",
                             "Each addition fact has subtraction facts in its family."])
L.text('teach', 't-idea1', "1. Pairs that make 10: 1 and 9, 2 and 8, 3 and 7, 4 and 6, 5 and 5. Ten fingers show every pair.")
L.text('teach', 't-idea2', "2. A double adds a number to itself, like 2 + 2 = 4. Doubles are easy to remember, and each one is an even number.")
L.text('teach', 't-idea3', "3. Turn it around: if you know 2 + 6, you know 6 + 2. Start with the bigger number and count on the smaller one.")
L.text('teach', 't-idea4', "4. Subtraction uses the family. To find 9 − 4, think: 4 and what make 9? 4 + 5 = 9, so 9 − 4 = 5.")
L.text('teach', 't-idea5', "5. Taking away 0 leaves the number the same. Taking a number from itself leaves 0.")
L.text('teach', 't-idea6', "6. Quick does not mean rushed. Say the fact, check it with fingers or a picture if you need to, and soon you will just know it.")

L.text('worked', 'w1-intro', "Worked Example 1: 7 + 3.")
L.step('w1-s1', "7 and 3 is a pair that makes 10.")
L.step('w1-s2', "7 + 3 = 10.")
L.text('worked', 'w2-intro', "Worked Example 2: 9 − 4.")
L.step('w2-s1', "Think of the family: 4 and what make 9? 4 + 5 = 9.")
L.step('w2-s2', "So 9 − 4 = 5.")
L.text('worked', 'w3-intro', "Worked Example 3: Write the fact family for 2, 6 and 8.")
L.step('w3-s1', "2 + 6 = 8 and 6 + 2 = 8.")
L.step('w3-s2', "8 − 2 = 6 and 8 − 6 = 2.")

# Fact families with sums to 10 (a <= b, a >= 1): 25 in all. Each family is used in one part only, so the worksheet,
# the checks and the game practice never share a fact or its turned-around or subtraction partner.
WORKSHEET = [(2, 2), (1, 5), (3, 4), (2, 6), (4, 5), (3, 7)]
PRACTICE = [(1, 2), (2, 3), (1, 6), (3, 5), (1, 9)]
CHECKS = [(1, 1), (1, 3), (1, 4), (2, 4), (3, 3), (2, 5), (1, 7), (4, 4), (1, 8), (2, 7), (3, 6), (2, 8), (4, 6), (5, 5)]
assert len(set(WORKSHEET + PRACTICE + CHECKS)) == 25

L.number('gp1', "Nova adds 2 + 2. What is the sum?", 4, "2 + 2 is a double: 4.", 'guided', hint="It is a double.")
L.number('gp2', "Nova subtracts 6 − 1. What is the difference?", 5, "Think 1 and what make 6? 1 + 5 = 6, so 6 − 1 = 5.", 'guided', hint="Count back one from 6.")
L.one('gp3', "Which fact is in the same family as 3 + 4 = 7?", ['7 − 4 = 3', '7 + 4 = 11', '4 + 7 = 12'], 1,
      "The family uses 3, 4 and 7. 7 − 4 = 3 uses the same numbers.", 'guided', hint="Look for the numbers 3, 4 and 7.")
L.number('ip1', "What is 5 + 1?", 6, "Adding 1 is the next number: 6.", 'independent')
L.number('ip2', "What is 4 + 3?", 7, "Start at 4 and count on 3: 5, 6, 7.", 'independent')
L.number('ip3', "What is 8 − 6?", 2, "6 and 2 make 8, so 8 − 6 = 2.", 'independent')
L.number('ip4', "What is 5 + 4?", 9, "5 and 4 make 9.", 'independent')
L.number('ip5', "What is 10 − 7?", 3, "7 and 3 make 10, so 10 − 7 = 3.", 'independent')
L.number('ip6', "What is 9 − 5?", 4, "5 and 4 make 9, so 9 − 5 = 4.", 'independent')
L.number('ip7', "What is 3 + 7?", 10, "3 and 7 is a pair that makes 10.", 'independent')
L.one('ip8', "Which fact is in the same family as 6 + 2 = 8?", ['8 + 6 = 14', '8 − 2 = 6', '6 + 2 = 9'], 2, "The family uses 2, 6 and 8: 8 − 2 = 6.", 'independent')

L.written('ae1', "Play Quick Facts with a grown-up. The grown-up says 6 facts with sums up to 10 or their subtraction partners. Say each answer, then show how you could check it with fingers or a drawing. Tell which facts you just knew and which you had to work out. On a screen, a grown-up may type for you. On the printed page, write two facts you just knew.",
          ["Says the right answer to each of the 6 facts.", "Shows a way to check at least one answer (fingers, objects or a drawing).",
           "Names facts known right away and facts still being worked out."],
          "4 + 5 = 9, 10 − 3 = 7, 2 + 6 = 8, 7 − 4 = 3, 2 + 2 = 4, 6 − 5 = 1. I just knew 2 + 2 and 6 − 5. I counted on for 2 + 6.", 'apply')
L.written('ext1', "Nova says 4 + 3 and 3 + 4 have different answers because the numbers are in a different order. Is Nova right? Show with objects or a drawing. On a screen, a grown-up may type for you.",
          ["Says Nova is not right: both are 7.", "Shows with objects or a drawing that turning the groups around keeps the total the same."],
          "No. 4 + 3 = 7 and 3 + 4 = 7. I put 4 blocks and 3 blocks together, then turned them around. Still 7.", 'extension')

for i, (a, b) in enumerate(CHECKS):
    x, y = (a, b) if i % 2 else (b, a)
    L.number(f'c-add-{x}-{y}', f"What is {x} + {y}?", a + b, f"{x} and {y} make {a + b}.", 'pool:add-to-10')
    take = b if i % 3 else a
    L.number(f'c-sub-{a + b}-{take}', f"What is {a + b} − {take}?", a + b - take, f"{take} and {a + b - take} make {a + b}, so {a + b} − {take} = {a + b - take}.", 'pool:subtract-to-10')
L.check({"add-to-10": 4, "subtract-to-10": 4}, {"add-to-10": 3, "subtract-to-10": 2}, ['add-to-10', 'subtract-to-10'])

# Game practice: only the PRACTICE families (6 addition and 6 subtraction facts).
PLAY = [("What is 2 + 1?", 3, "2 and 1 make 3.", 'add-to-10'), ("What is 1 + 2?", 3, "1 and 2 make 3.", 'add-to-10'),
        ("What is 3 + 2?", 5, "3 and 2 make 5.", 'add-to-10'), ("What is 6 + 1?", 7, "One more than 6 is 7.", 'add-to-10'),
        ("What is 5 + 3?", 8, "5 and 3 make 8.", 'add-to-10'), ("What is 1 + 9?", 10, "1 and 9 make 10.", 'add-to-10'),
        ("What is 3 − 1?", 2, "1 and 2 make 3, so 3 − 1 = 2.", 'subtract-to-10'), ("What is 5 − 2?", 3, "2 and 3 make 5, so 5 − 2 = 3.", 'subtract-to-10'),
        ("What is 7 − 6?", 1, "6 and 1 make 7, so 7 − 6 = 1.", 'subtract-to-10'), ("What is 8 − 5?", 3, "5 and 3 make 8, so 8 − 5 = 3.", 'subtract-to-10'),
        ("What is 10 − 1?", 9, "1 and 9 make 10, so 10 − 1 = 9.", 'subtract-to-10'), ("What is 5 − 3?", 2, "3 and 2 make 5, so 5 − 3 = 2.", 'subtract-to-10')]
for n, (prompt, ans, why, pool) in enumerate(PLAY, 1):
    L.number(f'play-m2-l01-{n:02d}', prompt, ans, why, f'practice:{pool}')

NOTES = {
    "estimatedTimeMinutes": "15 minutes, plus a few minutes of fact practice on other days",
    "howToIntroduce": [
        "Read every part of this lesson aloud. Your child is not expected to read it alone.",
        "Show pairs that make 10 on ten fingers, and doubles with matching objects.",
        "Practice fact families: build 3 + 4 = 7 with objects, then take 3 away to see 7 − 3 = 4.",
        "The benchmark asks for automaticity, meaning facts recalled without counting. Nothing here is timed. Short, frequent practice builds speed; one sitting is first evidence, not the end.",
        "In \"Apply and explain\" you say 6 facts and listen. The app keeps what is typed and does not mark it. Tick each line of the answer key as you hear it.",
    ],
    "commonMisconceptions": [
        {"misconception": "Counting all from 1 for every fact.", "coachingPrompt": "Start with the bigger number in your head and count on the smaller one."},
        {"misconception": "Subtracting in the wrong order, such as 3 − 8 for 8 − 3.", "coachingPrompt": "Start with the whole, 8. How many are left after 3 go away?"},
        {"misconception": "Thinking 4 + 6 and 6 + 4 are different answers.", "coachingPrompt": "Turn the objects around. Did the total change?"},
    ],
    "checkCoverage": [
        "Each mastery check has 8 questions; your child passes with no more than 2 wrong. Each review check has 5 questions; your child passes with no more than 1 wrong. Read each question aloud.",
        "Half the questions are addition facts with sums up to 10, and half are their subtraction partners.",
        "The worksheet, the checks and any game practice use different fact families, so a fact seen on the worksheet does not appear in a check.",
        "Checks are not timed. Fact recall without counting is something to watch for over the next weeks.",
    ],
}

if __name__ == '__main__':
    print(L.write(sys.argv[1], NOTES, None))
