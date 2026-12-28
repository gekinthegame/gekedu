"""Kindergarten Science M2-L02, SC.K.P.12.1: python3 l02.py <candidate root>."""
import sys
from gksci import Lesson, places, put

L = Lesson(2, 2, "Fast, Slow, Straight, Round and Round: How Things Move",
           {"skill": 'gk.science.p.ways_things_move', "standard": 'SC.K.P.12.1', "prerequisites": ['SC.K.N.1.2']})

L.text('goal', 'g-world', "Beeper the robot watches the playground. A ball zooms across the grass. A snail creeps along the fence. A swing goes back and forth. A merry-go-round goes round and round. Everything is moving, but not in the same way!")
L.text('goal', 'g-goal', "Goal: I can tell how a thing moves: fast or slow, straight, in a zigzag, round and round, back and forth, or up and down.")
L.items('goal', 'g-before', ["You can observe a thing with your senses and say what you notice.", "Have a ball, and a toy car or something else that rolls.", "Have room to move.", "A grown-up reads this lesson aloud with you."])
L.word('g-word1', 'Move', "To go from one place to another.")
L.word('g-word2', 'Fast', "Going a long way in a short time. A race car is fast.")
L.word('g-word3', 'Slow', "Taking a long time to go a short way. A snail is slow.")
L.word('g-word4', 'Zigzag', "A path that turns one way, then the other way, again and again.")

L.text('teach', 't-head', "Ways Things Move")
L.items('teach', 't-chart', [
    "Fast or slow: a jet is fast. A turtle is slow.",
    "Straight: a train on a straight track.",
    "Zigzag: a rabbit that darts left, then right, then left.",
    "Round and round: a spinning top, a wheel, a merry-go-round.",
    "Back and forth: a swing, a rocking chair.",
    "Up and down: a bouncing ball, a seesaw.",
])
L.text('teach', 't-idea1', "1. Things move in different ways. Watch a moving thing and you can tell how it moves.")
L.text('teach', 't-idea2', "2. Some things move fast and some move slowly. Two cars start side by side at the same time and go straight to the same wall. The faster one gets there first. The slower one gets there last.")
L.text('teach', 't-idea3', "3. A thing can move straight, with no turns. A thing can move in a zigzag, with turns one way and then the other.")
L.text('teach', 't-idea4', "4. Some things go round and round. A top spins. A wheel turns. A merry-go-round circles.")
L.text('teach', 't-idea5', "5. Some things go back and forth: they go one way, come back, and go again. A swing does this.")
L.text('teach', 't-idea6', "6. Some things go up and down, like a ball that you bounce.")
L.text('teach', 't-idea7', "7. One thing can move in more than one way. A swing can go back and forth fast or slowly. A car can go straight, then turn.")

L.text('worked', 'w1-intro', "Worked Example 1: A swing at the park. How does it move: back and forth, round and round, or in a zigzag?")
L.step('w1-s1', "A swing goes forward, comes back, and goes forward again.")
L.step('w1-s2', "It moves back and forth.")
L.text('worked', 'w2-intro', "Worked Example 2: A red car and a blue car start side by side on the same line at the same time. They go straight to the same wall. The red car gets to the wall first. Which car was faster on the trip?")
L.step('w2-s1', "They started together from the same line and went the same way to the same wall. The faster one gets there first.")
L.step('w2-s2', "The red car was faster on the trip.")
L.text('worked', 'w3-intro', "Worked Example 3: Which one moves the same way as a spinning top: a wheel, a swing or a bouncing ball?")
L.step('w3-s1', "A top goes round and round.")
L.step('w3-s2', "A wheel goes round and round too. The wheel moves the same way.")

WAY = {'bf': "Back and forth", 'rr': "Round and round", 'st': "Straight", 'zz': "In a zigzag", 'ud': "Up and down"}


def way(id, thing, right, others, place, why, where, ask="How does it move?", **more):
    L.one(id, f"{thing} {ask}", put(WAY[right], [WAY[o] for o in others], place), place, why, where, **more)


def speed(id, prompt, right, wrongs, place, why, where, **more):
    L.one(id, prompt, put(right, wrongs, place), place, why, where, **more)


SAMEFAST = "They were just as fast"


def race(a, b, what, ask):
    art = 'An' if a[0] in 'aeiou' else 'A'
    return (f"{art} {a} car and a {b} car start side by side on the same line at the same time. They go straight to the same wall. "
            f"{what} Which car was {ask} on the trip?")


def same(id, thing, right, wrongs, place, why, where, **more):
    L.one(id, f"Which one moves the same way as {thing}?", put(right, wrongs, place), place, why, where, **more)


way('gp1', "Beeper watches a merry-go-round at the park.", 'rr', ['bf', 'zz'], 3, "A merry-go-round circles again and again. It moves round and round.", 'guided', hint="Think of riding on it. Where do you end up?")
speed('gp2', "Which one moves fast?", "A jet plane", ["A snail", "A turtle"], 1, "A jet plane goes a long way in a short time. A snail and a turtle are slow.", 'guided', hint="Which one could win a race?")
same('gp3', "a porch swing", "A rocking horse", ["A spinning top", "A bouncing ball"], 2, "A porch swing and a rocking horse both go back and forth.", 'guided', hint="A porch swing goes back and forth. Which other one does?")

way('ip1', "Beeper watches a rocking horse.", 'bf', ['rr', 'st'], 2, "A rocking horse tips forward, then back, again and again. It moves back and forth.", 'independent')
way('ip2', "Beeper watches a toy frog hop on one spot, again and again.", 'ud', ['rr', 'zz'], 1, "A hopping toy goes up into the air and down to the floor. That is moving up and down.", 'independent')
way('ip3', "Beeper watches a truck on a long road with no turns.", 'st', ['bf', 'ud'], 3, "With no turns, the truck moves straight.", 'independent')
speed('ip4', "Which one moves slowly?", "A snail", ["A race car", "A jet plane"], 2, "A snail takes a long time to go a short way. A race car and a jet plane are fast.", 'independent')
speed('ip5', race('silver', 'tan', "The silver car gets to the wall last.", 'faster'), "The tan car", ["The silver car", SAMEFAST], 3,
      "Same line, same wall, same start. The silver car was last, so the tan car was faster.", 'independent')
same('ip6', "a pinwheel", "The blades of a fan", ["A swing", "A seesaw"], 1, "A pinwheel and the blades of a fan both go round and round.", 'independent')
same('ip7', "a bouncing ball", "A seesaw", ["A merry-go-round", "A rocking chair"], 3, "A bouncing ball and the ends of a seesaw both go up and down.", 'independent')
L.one('ip8', "A puppy runs through a row of trees. It turns left around one tree, right around the next, then left, then right. How does the puppy move?", ["Straight", "In a zigzag", "Round and round"], 2,
      "Turning one way, then the other, again and again, is a zigzag.", 'independent')

L.written('ae1', "Investigate with a grown-up. Take a ball or a toy car. Make it move fast. Make it move slowly. Make it move straight. Make it go round and round. Then move your own body, or tell a partner how to move: back and forth, in a zigzag, and up and down. Each time, tell how the thing or person is moving. On a screen, a grown-up may type for you. On the printed page, a grown-up may write your words on the lines.",
          ["Makes a real thing move fast and then slowly, and says which is which.", "Makes a thing move straight and round and round, and names each way.",
           "Moves, or directs a partner or grown-up to move, back and forth, in a zigzag, and up and down, and names each way.", "Names at least five of these seven ways in all: fast, slow, straight, round and round, back and forth, zigzag, up and down. Go back to any that were missed.", "Has room to move safely."],
          "I rolled the ball fast. Then I rolled it slowly. The car went straight. I spun the ball round and round. I walked back and forth. I ran in a zigzag. I jumped up and down.", 'apply')
L.written('ext1', "Go on a motion hunt at home or outside. Find three things that are moving. Watch each one. Tell a grown-up what it is and how it moves. On a screen, a grown-up may type for you. On the printed page, a grown-up may write your words on the lines.",
          ["Finds three real things that are moving.", "Tells how each one moves, using words such as fast, slow, straight, zigzag, round and round, back and forth, or up and down."],
          "The fan blades go round and round, fast. The curtain goes back and forth, slowly. The bug walks in a zigzag.", 'extension')

# Back and forth and round and round are right three times each; straight, zigzag and up and down two times each.
WAYS = [("Beeper watches a swing at the park.", 'bf', ['rr', 'st'], "A swing goes forward, comes back, and goes forward again. It moves back and forth."),
        ("Beeper watches a spinning top.", 'rr', ['ud', 'zz'], "A top spins. It moves round and round."),
        ("Beeper watches a train on a long track with no turns.", 'st', ['rr', 'ud'], "With no turns, the train moves straight."),
        ("Beeper watches a fish swim left, then right, then left, then right.", 'zz', ['st', 'rr'], "Turning one way, then the other, again and again, is a zigzag."),
        ("Beeper bounces a ball on the floor, again and again.", 'ud', ['bf', 'st'], "A bounced ball goes down to the floor and up to the hand. It moves up and down."),
        ("Beeper watches a rocking chair.", 'bf', ['zz', 'rr'], "A rocking chair tips forward, then back, again and again. It moves back and forth."),
        ("Beeper watches the blades of a fan that is turned on.", 'rr', ['st', 'bf'], "Fan blades turn. They move round and round.", "How do the blades move?"),
        ("Beeper rolls a marble down a long ramp with no turns.", 'st', ['zz', 'bf'], "With no turns, the marble moves straight down the ramp."),
        ("Beeper watches a toy race car turn around one cone to the left, the next cone to the right, and the next cone to the left.", 'zz', ['ud', 'bf'], "Turning one way, then the other, again and again, is a zigzag."),
        ("Beeper watches one end of a seesaw. It is high, then low, then high.", 'ud', ['zz', 'rr'], "High, then low, then high: each end of a seesaw moves up and down."),
        ("Beeper watches a wiper sweep from side to side on a car window in the rain.", 'bf', ['ud', 'st'], "A wiper sweeps to one side, then back to the other, again and again. It moves back and forth."),
        ("Beeper watches a wheel on a bike.", 'rr', ['bf', 'ud'], "A wheel turns. It moves round and round.")]
for n, (row, place) in enumerate(zip(WAYS, places(len(WAYS), 3, 71)), 1):
    thing, right, others, why = row[:4]
    way(f'c-way-{n}', thing, right, others, place, why, 'pool:how-does-it-move', **({'ask': row[4]} if len(row) > 4 else {}))

# In the six races the car named in the story is the answer three times and the other car two times, and once they tie.
SPEED = [("Which one moves fast?", "A cheetah", ["A snail", "A turtle"], "A cheetah runs a long way in a short time. A snail and a turtle are slow."),
         ("Which one moves slowly?", "A snail", ["A cheetah", "A jet plane"], "A snail takes a long time to go a short way."),
         ("Which one moves fast?", "A jet plane", ["A worm", "A snail"], "A jet plane goes a long way in a short time. A worm and a snail are slow."),
         ("Which one moves slowly?", "A turtle", ["A race car", "A cheetah"], "A turtle takes a long time to go a short way."),
         ("Which one moves fast?", "A race car", ["A turtle", "A worm"], "A race car goes a long way in a short time. A turtle and a worm are slow."),
         ("Which one moves slowly?", "A worm", ["A jet plane", "A race car"], "A worm takes a long time to go a short way."),
         (race('green', 'white', "The green car gets to the wall first.", 'faster'), "The green car", ["The white car", SAMEFAST], "Same line, same wall, same start. The faster one gets there first."),
         (race('green', 'yellow', "The green car gets to the wall last.", 'faster'), "The yellow car", ["The green car", SAMEFAST], "Same line, same wall, same start. The green car was last, so the yellow car was faster."),
         (race('black', 'white', "The black car gets to the wall first.", 'slower'), "The white car", ["The black car", SAMEFAST], "Same line, same wall, same start. The black car was first, so the white car was slower."),
         (race('pink', 'brown', "The pink car gets to the wall last.", 'slower'), "The pink car", ["The brown car", SAMEFAST], "Same line, same wall, same start. The slower one gets there last."),
         (race('orange', 'purple', "They get to the wall at the same time.", 'faster'), SAMEFAST, ["The orange car", "The purple car"], "They started together from the same line and got to the same wall together, so they were just as fast."),
         (race('gray', 'gold', "The gold car gets to the wall first.", 'faster'), "The gold car", ["The gray car", SAMEFAST], "Same line, same wall, same start. The faster one gets there first.")]
for n, ((prompt, right, wrongs, why), place) in enumerate(zip(SPEED, places(len(SPEED), 3, 72)), 1):
    speed(f'c-speed-{n}', prompt, right, wrongs if n % 2 else wrongs[::-1], place, why, 'pool:fast-or-slow')

SAME = [("a swing", "A rocking chair", ["A spinning top", "A bouncing ball"], "A swing and a rocking chair both go back and forth."),
        ("a wheel", "A merry-go-round", ["A swing", "A seesaw"], "A wheel and a merry-go-round both go round and round."),
        ("a ball that you bounce", "A seesaw", ["A rocking chair", "The blades of a fan"], "A bounced ball and the ends of a seesaw both go up and down."),
        ("a rocking chair", "A swing", ["A wheel", "A bouncing ball"], "A rocking chair and a swing both go back and forth."),
        ("a wheel on a bike", "The blades of a fan", ["A seesaw", "A rocking horse"], "A wheel and the blades of a fan both go round and round."),
        ("a seesaw", "A bouncing ball", ["A spinning top", "A wheel"], "The ends of a seesaw and a bouncing ball both go up and down."),
        ("a merry-go-round", "A wheel", ["A bouncing ball", "A swing"], "A merry-go-round and a wheel both go round and round."),
        ("the wipers sweeping from side to side on a car window", "A rocking horse", ["The blades of a fan", "A merry-go-round"], "Wipers and a rocking horse both go back and forth."),
        ("the blades of a fan", "A spinning top", ["A swing", "A rocking chair"], "The blades of a fan and a top both go round and round."),
        ("a rocking horse", "A swing", ["A merry-go-round", "A seesaw"], "A rocking horse and a swing both go back and forth.")]
for n, ((thing, right, wrongs, why), place) in enumerate(zip(SAME, places(len(SAME), 3, 73)), 1):
    same(f'c-same-{n}', thing, right, wrongs if n % 2 else wrongs[::-1], place, why, 'pool:moves-the-same-way')
L.check({"how-does-it-move": 3, "fast-or-slow": 3, "moves-the-same-way": 2}, {"how-does-it-move": 2, "fast-or-slow": 1, "moves-the-same-way": 1},
        ['how-does-it-move', 'fast-or-slow', 'moves-the-same-way'])

NOTES = {
    "estimatedTimeMinutes": "20 minutes, in one or two short sittings, with about 10 minutes of moving about",
    "howToIntroduce": [
        "Read every part of this lesson aloud. Your child is not expected to read it alone.",
        "You need a ball and a toy car, or anything that rolls, and a clear bit of floor.",
        "Act out each way of moving together before the questions: walk fast, walk slowly, walk straight, walk in a zigzag, turn round and round, rock back and forth, jump up and down. Say the words as you move.",
        "The check names things such as a swing, a seesaw, a merry-go-round, a rocking chair, a spinning top, the blades of a fan and car wipers. If one is new to your child, show it or act it out first.",
        "Race two toy cars or two rolling balls side by side from the same start line to the same wall, let go at the same time. Ask, \"Which got there first? Which was faster?\"",
        "The questions on the screen cannot see your child investigate. \"Apply and explain\" is where you see it. The app keeps what is typed and does not mark it. Tick each line of the answer key as you see or hear it.",
        "A child who cannot run or jump can move a toy in each way, or point and name as you move.",
    ],
    "commonMisconceptions": [
        {"misconception": "Thinking the one that gets there last is the fast one, because it \"went longer\".", "coachingPrompt": "They started together from the same line and went to the same wall. Who got there first? That one was faster."},
        {"misconception": "Mixing up back and forth with round and round.", "coachingPrompt": "Does it come back the way it went, or does it keep going around?"},
        {"misconception": "Thinking a thing can move in only one way.", "coachingPrompt": "The swing goes back and forth. Can it go back and forth fast? Slowly?"},
        {"misconception": "Using \"fast\" for every kind of moving.", "coachingPrompt": "Yes, it is fast. What path does it take? Straight? Zigzag? Round and round?"},
    ],
    "checkCoverage": [
        "Each mastery check has 8 questions. Your child passes with no more than 2 wrong. Read each question and its choices aloud.",
        "Three questions name a moving thing and ask how it moves: back and forth, round and round, straight, in a zigzag, or up and down.",
        "Three questions are about fast and slow. Some ask which of three things is fast or slow. Some tell about two cars that start together on the same line and go straight to the same wall, and ask which was faster or slower on the trip.",
        "Two questions ask which of three things moves the same way as another thing.",
        "The check shows that your child can name ways of moving. It cannot see an investigation. Making real things move in different ways is for you to see in \"Apply and explain\".",
    ],
}

if __name__ == '__main__':
    print(L.write(sys.argv[1], NOTES, None))
