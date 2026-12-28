"""Kindergarten Math M1-L04, MA.K.NSO.1.3: python3 l04.py <candidate root>."""
import sys
from gkmath import Lesson

L = Lesson(1, 4, 'Ducks in a Row: First, Second, Third, Fourth and Fifth',
           {"skill": 'gk.math.nso.positions_first_to_fifth', "standard": 'MA.K.NSO.1.3', "prerequisites": ['MA.K.NSO.1.1'], "habits": ['MA.K12.MTR.4.1']})
PLACES = ['first', 'second', 'third', 'fourth', 'fifth']

L.text('goal', 'g-world', "Five friends line up at the springs to go down the water slide. Who goes first? Who is next? Pip uses special words to tell each friend's place in line.")
L.text('goal', 'g-goal', "Goal: I can tell the place of something in a line with the words first, second, third, fourth and fifth.")
L.items('goal', 'g-before', ["You can count to 5.", "A grown-up reads this lesson aloud with you."])
L.word('g-word1', 'First', "The one at the front of the line. Nothing is before it.")
L.word('g-word2', 'Place', "Where something is in a line: first, second, third, fourth or fifth.")
L.word('g-word3', 'Order', "The way things are lined up, one after another.")

L.text('teach', 't-head', "Places in a Line")
L.items('teach', 't-chart', [
    "Find the front of the line. That one is first.",
    "Then say the places in order: first, second, third, fourth, fifth.",
    "The place words match counting: 1 first, 2 second, 3 third, 4 fourth, 5 fifth.",
])
L.text('teach', 't-idea1', "1. The friends line up for the slide. The slide is at the front. From the front, the line is: Duck, Frog, Turtle, Bee, Fish.")
L.text('teach', 't-idea2', "2. Duck is at the front. Duck is first. Frog is second. Turtle is third. Bee is fourth. Fish is fifth.")
L.text('teach', 't-idea3', "3. To find a place, start at the front and count. Turtle is number 3 in line, so Turtle is third.")
L.text('teach', 't-idea4', "4. Always ask: where is the front? In this lesson the friend named first in the list is at the front.")
L.text('teach', 't-idea5', "5. Now the friends change places. The new line is: Fish, Duck, Frog, Turtle, Bee. Fish is first now. Duck is second.")
L.text('teach', 't-idea6', "6. There are still 5 friends. Moving them changed the order. It did not change how many.")

L.text('worked', 'w1-intro', "Worked Example 1: From the front, the line is: Bee, Snail, Crab, Bird, Duck. Who is third?")
L.step('w1-s1', "Start at the front and count: Bee is 1, Snail is 2, Crab is 3.")
L.step('w1-s2', "Crab is third.")
L.text('worked', 'w2-intro', "Worked Example 2: From the front, the line is: Frog, Fish, Turtle, Duck, Bee. What place is Duck in?")
L.step('w2-s1', "Count from the front until you reach Duck: Frog 1, Fish 2, Turtle 3, Duck 4.")
L.step('w2-s2', "Duck is number 4, so Duck is fourth.")
L.text('worked', 'w3-intro', "Worked Example 3: The line was Frog, Fish, Turtle, Duck, Bee. Bee runs to the front. Now the line is Bee, Frog, Fish, Turtle, Duck.")
L.step('w3-s1', "Bee was fifth. Now Bee is first. Frog was first. Now Frog is second.")
L.step('w3-s2', "Count the friends: 5. The order changed, and the number stayed the same.")

def who(id, line, n, where, **more):
    said = ', '.join(line)
    options = [line[(n - 1 + k) % 5] for k in (0, 2, 4)]
    options.sort()
    L.one(id, f"From the front, the line is: {said}. Who is {PLACES[n - 1]}?", options, options.index(line[n - 1]) + 1,
          f"Count from the front. {line[n - 1]} is number {n}, so {line[n - 1]} is {PLACES[n - 1]}.", where, **more)

def place(id, line, n, where, **more):
    """All five places are offered every time, in order, so the choices say nothing about the answer."""
    said = ', '.join(line)
    L.one(id, f"From the front, the line is: {said}. What place is {line[n - 1]} in?", [p.capitalize() for p in PLACES], n,
          f"Count from the front. {line[n - 1]} is number {n}, so {line[n - 1]} is {PLACES[n - 1]}.", where, **more)

TRIOS = [(1, 2), (1, 3), (2, 4), (3, 4), (1, 4), (2, 3)]
def place3(id, line, n, where):
    """For a game, which may hold fewer choices: three places, the two others changing from question to question."""
    i = place3.count = getattr(place3, 'count', 0) + 1
    options = sorted({PLACES[n - 1]} | {PLACES[(n - 1 + k) % 5] for k in TRIOS[i % 6]}, key=PLACES.index)
    L.one(id, f"From the front, the line is: {', '.join(line)}. What place is {line[n - 1]} in?", [o.capitalize() for o in options], options.index(PLACES[n - 1]) + 1,
          f"Count from the front. {line[n - 1]} is number {n}, so {line[n - 1]} is {PLACES[n - 1]}.", where)

who('gp1', ['Duck', 'Frog', 'Turtle', 'Bee', 'Fish'], 1, 'guided', hint="Who is at the front?")
who('gp2', ['Snail', 'Bird', 'Crab', 'Duck', 'Frog'], 3, 'guided', hint="Count from the front: 1, 2, 3.")
place('gp3', ['Bee', 'Turtle', 'Fish', 'Snail', 'Bird'], 4, 'guided', hint="Count from the front until you reach Snail.")

who('ip1', ['Crab', 'Duck', 'Bee', 'Frog', 'Snail'], 2, 'independent')
who('ip2', ['Fish', 'Bird', 'Turtle', 'Crab', 'Duck'], 5, 'independent')
who('ip3', ['Turtle', 'Snail', 'Frog', 'Bee', 'Bird'], 4, 'independent')
place('ip4', ['Duck', 'Crab', 'Fish', 'Turtle', 'Snail'], 1, 'independent')
place('ip5', ['Bird', 'Frog', 'Bee', 'Fish', 'Crab'], 3, 'independent')
place('ip6', ['Snail', 'Fish', 'Duck', 'Bird', 'Turtle'], 5, 'independent')
L.one('ip7', "The line was Duck, Frog, Bee. Bee runs to the front. The new line is Bee, Duck, Frog. What place is Duck in now?", ["First", "Second", "Third"], 2,
      "Count from the front of the new line: Bee 1, Duck 2. Duck is second now.", 'independent')
L.number('ip8', "Five friends stand in a line. They change places with each other. How many friends are in the line now? Write the number.", 5,
         "Changing places changes the order. No friend came or left, so there are still 5.", 'independent')

L.written('ae1', "Line up 5 toys so they all face a door. The toy next to the door is first. Point to each toy and say its place: first, second, third, fourth, fifth. Then move the toys into a new order and say the places again. Tell a grown-up what changed and what stayed the same. On a screen, a grown-up may type for you. On the printed page, a grown-up may write your words on the lines.",
          ["Starts at the front and names the places in order, first to fifth.", "Names the right place when a grown-up points to one toy.",
           "After moving the toys, gives each toy its new place.", "Says that there are still 5 toys and only the order changed."],
          "Bear is first. Car is second. Doll is third. Ball is fourth. Block is fifth. I moved them. Now Ball is first. There are still 5 toys.", 'apply')
L.written('ext1', "Make a line of exactly five, counting you. Use family or toys to make five. Everyone faces a wall. Find your place. Now everyone turns around to face the other way. The front of the line is at the other end. What is your place now? Who is in the middle, and what place is the middle one in before and after the turn? Tell a grown-up. On a screen, a grown-up may type for you. On the printed page, a grown-up may write your words on the lines.",
          ["Finds the new front of the line.", "Counts from the new front to give the new place.", "Notices that the middle place stays third in a line of five."],
          "I was second. We turned around. Now I am fourth, because the front is at the other end.", 'extension')

WHO = [(['Frog', 'Duck', 'Snail', 'Fish', 'Bee'], 1), (['Bird', 'Crab', 'Turtle', 'Duck', 'Frog'], 2), (['Fish', 'Bee', 'Duck', 'Snail', 'Crab'], 3),
       (['Turtle', 'Frog', 'Bird', 'Bee', 'Fish'], 4), (['Snail', 'Turtle', 'Crab', 'Frog', 'Bird'], 5), (['Bee', 'Fish', 'Frog', 'Crab', 'Duck'], 2),
       (['Duck', 'Bird', 'Bee', 'Turtle', 'Snail'], 4), (['Crab', 'Snail', 'Bird', 'Fish', 'Turtle'], 3), (['Frog', 'Bee', 'Turtle', 'Bird', 'Crab'], 5),
       (['Fish', 'Turtle', 'Snail', 'Duck', 'Bird'], 1)]
for i, (line, n) in enumerate(WHO, 1):
    who(f'c-who-{i}', line, n, 'pool:who-is-there')
PLACE = [(['Bee', 'Crab', 'Frog', 'Turtle', 'Duck'], 1), (['Snail', 'Duck', 'Fish', 'Bird', 'Bee'], 2), (['Turtle', 'Fish', 'Bee', 'Crab', 'Snail'], 3),
         (['Duck', 'Snail', 'Bird', 'Frog', 'Fish'], 4), (['Crab', 'Bee', 'Duck', 'Fish', 'Frog'], 5), (['Bird', 'Turtle', 'Snail', 'Bee', 'Crab'], 3),
         (['Frog', 'Crab', 'Fish', 'Snail', 'Turtle'], 5), (['Fish', 'Frog', 'Crab', 'Duck', 'Bird'], 2), (['Bee', 'Bird', 'Duck', 'Crab', 'Turtle'], 4),
         (['Snail', 'Frog', 'Turtle', 'Fish', 'Duck'], 1)]
for i, (line, n) in enumerate(PLACE, 1):
    place(f'c-place-{i}', line, n, 'pool:what-place')
L.check({"who-is-there": 4, "what-place": 4}, {"who-is-there": 2, "what-place": 2}, ['who-is-there', 'what-place'])

who('k-tut', ['Duck', 'Frog', 'Bee', 'Fish', 'Crab'], 1, 'game')
GAME = [('k-a1', ['Frog', 'Bee', 'Duck', 'Crab', 'Fish'], 2, who), ('k-a2', ['Bee', 'Fish', 'Crab', 'Duck', 'Frog'], 3, who),
        ('k-a3', ['Crab', 'Duck', 'Fish', 'Frog', 'Bee'], 1, place3), ('k-a4', ['Fish', 'Crab', 'Frog', 'Bee', 'Duck'], 2, place3),
        ('k-b1', ['Duck', 'Crab', 'Bee', 'Frog', 'Fish'], 4, who), ('k-b2', ['Frog', 'Fish', 'Duck', 'Bee', 'Crab'], 5, who),
        ('k-b3', ['Bee', 'Duck', 'Crab', 'Fish', 'Frog'], 3, place3), ('k-b4', ['Crab', 'Frog', 'Bee', 'Duck', 'Fish'], 4, place3),
        ('k-boss-1', ['Fish', 'Bee', 'Frog', 'Crab', 'Duck'], 3, who), ('k-boss-2', ['Duck', 'Fish', 'Crab', 'Bee', 'Frog'], 5, place3),
        ('k-boss-3', ['Frog', 'Duck', 'Fish', 'Crab', 'Bee'], 4, who), ('k-boss-4', ['Bee', 'Crab', 'Duck', 'Frog', 'Fish'], 2, place3)]
for id, line, n, make in GAME:
    make(id, line, n, 'game')
for id, line, n, make in [('k-x1', ['Crab', 'Bee', 'Fish', 'Duck', 'Frog'], 5, who), ('k-x2', ['Fish', 'Frog', 'Bee', 'Duck', 'Crab'], 1, place3),
                          ('k-x3', ['Duck', 'Bee', 'Frog', 'Fish', 'Crab'], 2, who), ('k-x4', ['Frog', 'Crab', 'Duck', 'Fish', 'Bee'], 5, place3)]:
    make(id, line, n, 'bonus:k-bonus')
L.stage('line-1', [('tutorial', ['k-tut']), ('main', ['k-a1', 'k-a2']), ('main', ['k-a3', 'k-a4']), ('boss', ['k-boss-1', 'k-boss-2'])])
L.stage('line-2', [('main', ['k-b1', 'k-b2']), ('main', ['k-b3', 'k-b4']), ('bonus', ('k-bonus', 2)), ('boss', ['k-boss-3', 'k-boss-4'])])

NOTES = {
    "estimatedTimeMinutes": "15 to 20 minutes, in one or two short sittings",
    "howToIntroduce": [
        "Read every part of this lesson aloud. Your child is not expected to read it alone, and each question names a line of five animals for you to read slowly.",
        "Act it out first. Line up 5 toys facing a door and say each place together: first, second, third, fourth, fifth.",
        "Always agree where the front is before naming a place. In the questions, the animal named first in the list is at the front.",
        "Link the place words to counting: number 3 in line is third.",
        "Move the toys and name the places again. Ask how many toys there are. The order changes and the number does not.",
        "In \"Apply and explain\" your child lines up real toys. The app keeps what is typed and does not mark it. Tick each line of the answer key as you see or hear it.",
    ],
    "commonMisconceptions": [
        {"misconception": "Saying \"three\" instead of \"third\".", "coachingPrompt": "Three tells how many. Which word tells the place?"},
        {"misconception": "Counting from the back of the line.", "coachingPrompt": "Where is the front? Start there."},
        {"misconception": "Thinking a toy keeps its place name after the line is mixed up.", "coachingPrompt": "Look at the new line. Count from the front again."},
        {"misconception": "Thinking there are more or fewer toys after they change places.", "coachingPrompt": "Did any toy come or go? Count them."},
    ],
    "checkCoverage": [
        "Each mastery check has 8 questions. Your child passes with no more than 2 wrong. Read each question aloud, slowly, and read the line of animals again if asked.",
        "Four questions name a line of five animals and ask who is in a place, such as \"Who is third?\"",
        "Four questions name a line of five animals and ask what place one animal is in. All five places are offered every time.",
        "All five places, first to fifth, come up in each kind of question across the pool.",
        "The check is heard, not seen: your child must hold five names in mind. Let your child put out five toys or fingers to stand for the animals. That is good practice, not a shortcut.",
    ],
}

if __name__ == '__main__':
    print(L.write(sys.argv[1], NOTES, None))
