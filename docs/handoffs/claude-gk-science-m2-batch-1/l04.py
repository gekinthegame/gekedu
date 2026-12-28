"""Kindergarten Science M2-L04, SC.K.E.5.1: python3 l04.py <candidate root>."""
import sys
from gksci import Lesson, places, put

L = Lesson(2, 4, "Down It Goes: Things Fall Unless Something Holds Them Up",
           {"skill": 'gk.science.e.gravity_pulls_down', "standard": 'SC.K.E.5.1', "prerequisites": ['SC.K.P.13.1']})

L.text('goal', 'g-world', "Beeper the robot holds a bolt in the air and lets go. Clink! It hits the floor. Beeper tries a sponge. Plop! Down it goes. Beeper puts the sponge on a shelf. Now it stays up. Why do things fall? And why do they stop?")
L.text('goal', 'g-goal', "Goal: I can tell that things are pulled down toward the ground, and that they fall unless something holds them up.")
L.items('goal', 'g-before', ["You know that a pull can make a thing move.", "Have three soft things that will not break, such as a rolled sock, a sponge and a sheet of paper.", "Have a table or a chair to put things on.", "A grown-up reads this lesson aloud with you."])
L.word('g-word1', 'Gravity', "The pull that brings things down toward the ground.")
L.word('g-word2', 'Fall', "To drop down toward the ground.")
L.word('g-word3', 'Ground', "The land under your feet.")
L.word('g-word4', 'Hold up', "To keep a thing from falling. A table holds up a cup.")

L.text('teach', 't-head', "Gravity Pulls Down")
L.items('teach', 't-chart', [
    "Let go of a thing in the air, and it falls down.",
    "Gravity pulls it toward the ground.",
    "A thing does not fall when something holds it up: a hand, a table, a shelf, a hook or a string.",
    "Take away what holds it up, and down it goes.",
])
L.text('teach', 't-idea1', "1. When you let go of a thing in the air, it falls. It does not go up. It does not stay in the air. It goes down.")
L.text('teach', 't-idea2', "2. The pull that brings things down toward the ground is called gravity. You cannot see gravity, but you can see what it does.")
L.text('teach', 't-idea3', "3. Gravity pulls on everything: big things and little things, heavy things and light things. A rock falls. A feather falls too.")
L.text('teach', 't-idea4', "4. A thing stays up when something holds it up. A table holds up a cup. A hook holds up a coat. A branch holds up an apple. Your hand holds up a ball.")
L.text('teach', 't-idea5', "5. Take away the thing that holds it up, and it falls. Open your hand and the ball falls. If the apple's stem snaps, the apple falls.")
L.text('teach', 't-idea6', "6. Throw a ball up. It goes up for a moment, then gravity pulls it down again. What goes up comes down.")
L.text('teach', 't-idea7', "7. Stay safe. Drop only soft things that will not break. Do not drop things on feet, and do not climb up high to drop things.")

L.text('worked', 'w1-intro', "Worked Example 1: Beeper holds a sponge up high and lets go. What will the sponge do?")
L.step('w1-s1', "Nothing holds the sponge up now.")
L.step('w1-s2', "Gravity pulls it toward the ground. It will fall down.")
L.text('worked', 'w2-intro', "Worked Example 2: A coat hangs on a hook by the door, above a mat. What holds the coat up?")
L.step('w2-s1', "The coat is not touching the mat. The door is beside it.")
L.step('w2-s2', "The coat hangs on the hook. The hook holds it up.")
L.text('worked', 'w3-intro', "Worked Example 3: Which one will fall: a cup on a table, a cup on the floor, or a cup that Beeper lets go of in the air?")
L.step('w3-s1', "The table holds up the first cup. The floor holds up the second cup.")
L.step('w3-s2', "Nothing holds up the third cup. That one will fall.")

DO = {'fall': "It will fall", 'stay': "It will stay", 'up': "It will go up"}


def will(id, story, thing, right, place, why, where, **more):
    others = [k for k in ['fall', 'stay', 'up'] if k != right]
    L.one(id, f"{story} What will the {thing} do?", put(DO[right], [DO[o] for o in others], place), place, why, where, **more)


def holds(id, story, thing, right, wrongs, place, why, where, **more):
    L.one(id, f"{story} What holds the {thing} up?", put(right, wrongs, place), place, why, where, **more)


def which(id, prompt, right, wrongs, place, why, where, **more):
    L.one(id, prompt, put(right, wrongs, place), place, why, where, **more)


will('gp1', "Beeper holds a sock ball in the air and lets go.", 'sock ball', 'fall', 2, "Nothing holds it up, so gravity pulls it down.", 'guided', hint="Is anything holding it up now?")
holds('gp2', "A vase sits on a shelf, above a rug, next to a clock.", 'vase', "The shelf", ["The rug", "The clock"], 1, "The vase sits on the shelf. The shelf holds it up.", 'guided', hint="What is the vase sitting on?")
which('gp3', "Which one will fall?", "A ball that Beeper lets go of in the air", ["A ball on the floor", "A ball on a table"], 3,
      "Nothing holds up the ball in the air. The floor and the table hold up the other two.", 'guided', hint="Which ball has nothing under it and nothing holding it?")

will('ip1', "Beeper sets a plate flat on a counter and lets go.", 'plate', 'stay', 1, "The counter holds the plate up, so it stays where it is.", 'independent')
will('ip2', "An apple hangs from a branch. The stem snaps.", 'apple', 'fall', 3, "The stem held it up. Now nothing holds it up, so gravity pulls it down.", 'independent')
will('ip3', "A bag hangs on a strong peg. Nobody touches it.", 'bag', 'stay', 2, "The peg holds the bag up, so it stays where it is.", 'independent')
holds('ip4', "A lamp hangs from the ceiling by a chain, above a table.", 'lamp', "The chain", ["The table", "The floor"], 2, "The lamp hangs by the chain. The chain holds it up.", 'independent')
holds('ip5', "Beeper holds a ball high over a box, next to a wall.", 'ball', "Beeper's hand", ["The box", "The wall"], 3, "The ball is in Beeper's hand. The hand holds it up.", 'independent')
which('ip6', "Which one will fall?", "A nut that comes off its branch", ["A nut on the ground", "A nut still on its branch"], 1,
      "Nothing holds up the nut that comes off. The ground and the branch hold up the other two.", 'independent')
which('ip7', "Which one will stay up?", "A hat on a hook", ["A hat tossed in the air", "A hat that slips off a hook"], 2,
      "The hook holds the hat up. Nothing holds up the other two, so they fall.", 'independent')
L.one('ip8', "Beeper throws a ball straight up. What happens next?", ["It keeps going up for good", "It stops and stays in the air", "It comes down again"], 3,
      "Gravity pulls the ball down again. What goes up comes down.", 'independent')

L.written('ae1', "Investigate with a grown-up. Take three soft things, such as a rolled sock, a sponge and a sheet of paper. Hold the first one up. Say what you think it will do. Let go and watch. Do the same with the other two. Next, put one thing on a table. Does it fall? Slide it slowly off the edge. What happens? Tell a grown-up what you found out. On a screen, a grown-up may type for you. On the printed page, a grown-up may write your words on the lines.",
          ["Says what will happen before letting go, then lets go and watches.", "Drops three real things, and says that every one went down.",
           "Puts a thing on the table and says it did not fall, because the table holds it up.", "Slides it off the edge and says it fell when the table no longer held it up.",
           "May use the word gravity, or say that things are pulled down. Drops only soft things."],
          "I let go of the sock and it fell down. The sponge fell down. The paper fell down, but slowly. On the table the sponge did not fall. The table held it up. I slid it off and it fell. Things fall down when nothing holds them up.", 'apply')
L.written('ext1', "Build a tower of five blocks or boxes. What holds up the top block? Gently pull out the bottom block. What happens? Then toss a soft ball up and watch it. Tell a grown-up what you saw. On a screen, a grown-up may type for you. On the printed page, a grown-up may write your words on the lines.",
          ["Says that the blocks under it hold the top block up.", "Says that the blocks fell when the bottom one was taken away.", "Says that the ball went up and then came down again."],
          "The other blocks hold up the top block. I pulled out the bottom one and they all fell down. The ball went up, and then it came down.", 'extension')

# The thing falls in six stories and stays in six. Nothing goes up.
WILL = [("Beeper holds an apple over the floor and lets go.", 'apple', 'fall', "Nothing holds it up, so gravity pulls it down."),
        ("Beeper sets a cup in the middle of a table and lets go.", 'cup', 'stay', "The table holds the cup up, so it stays where it is."),
        ("A picture hangs on a nail. The nail comes out of the wall.", 'picture', 'fall', "The nail held it up. Now nothing holds it up, so it falls."),
        ("A coat hangs on a strong hook. Nobody touches it.", 'coat', 'stay', "The hook holds the coat up, so it stays where it is."),
        ("A ball rolls across a table and goes past the edge.", 'ball', 'fall', "Past the edge, the table no longer holds the ball up, so it falls."),
        ("A book lies flat on the floor. Nobody touches it.", 'book', 'stay', "The floor holds the book up. It cannot fall any lower, so it stays where it is."),
        ("A toy hangs from a string. Beeper cuts the string.", 'toy', 'fall', "The string held it up. Now nothing holds it up, so it falls."),
        ("A toy hangs from a strong string. Nobody touches it.", 'toy', 'stay', "The string holds the toy up, so it stays where it is."),
        ("A block sits on Beeper's flat hand. Beeper tips the hand over.", 'block', 'fall', "The hand no longer holds the block up, so it falls."),
        ("A block sits on Beeper's flat hand. Beeper keeps the hand flat and still.", 'block', 'stay', "The hand holds the block up, so it stays where it is."),
        ("A bird's nest sits on a branch. The branch snaps off.", 'nest', 'fall', "The branch held it up. Now nothing holds it up, so it falls."),
        ("A bird's nest sits on a thick branch. The air is still.", 'nest', 'stay', "The branch holds the nest up, so it stays where it is.")]
for n, ((story, thing, right, why), place) in enumerate(zip(WILL, places(len(WILL), 3, 91)), 1):
    will(f'c-will-{n}', story, thing, right, place, why, 'pool:what-will-it-do')

# Four sets of three stories. The three stories of a set have the same three choices, and every choice is a thing that
# can hold something up, so the answer comes only from the story. All three choices are named in every story.
HOLDS = [("cup", ["The shelf", "The hook", "The string"],
          ["A cup sits on a shelf, under an empty hook, next to a ball of string.",
           "A cup hangs on a hook by its handle, over an empty shelf, next to a ball of string.",
           "A cup hangs from a string tied to its handle, over an empty shelf, next to an empty hook."],
          ["The cup sits on the shelf.", "The cup hangs on the hook.", "The cup hangs from the string."]),
         ("lamp", ["The table", "The chain", "Beeper's hand"],
          ["A lamp stands on a table. A chain hangs loose beside it. Beeper's hand is not touching it.",
           "A lamp hangs by a chain, high over a table. Beeper's hand is not touching it.",
           "Beeper lifts a lamp off a table and holds it in the air with one hand. A chain hangs loose beside it."],
          ["The lamp stands on the table.", "The lamp hangs by the chain.", "The lamp is in Beeper's hand."]),
         ("bird", ["The fence", "The wire", "The roof"],
          ["A bird sits on a fence, under a wire, beside a roof.",
           "A bird sits on a wire, high over a fence, beside a roof.",
           "A bird sits on a roof, under a wire, beside a fence."],
          ["The bird sits on the fence.", "The bird sits on the wire.", "The bird sits on the roof."]),
         ("cat", ["The chair", "The bed", "The rug"],
          ["A cat sits on a chair, between a rug and a bed.",
           "A cat naps on a bed, between a chair and a rug.",
           "A cat lies flat on a rug, between a chair and a bed."],
          ["The cat sits on the chair.", "The cat naps on the bed.", "The cat lies on the rug."])]
ROWS = [(stories[k], thing, choices[k], [c for c in choices if c != choices[k]], whys[k]) for thing, choices, stories, whys in HOLDS for k in range(3)]
for n, ((story, thing, right, wrongs, why), place) in enumerate(zip(ROWS, places(len(ROWS), 3, 92)), 1):
    holds(f'c-holds-{n}', story, thing, right, wrongs if n % 2 else wrongs[::-1], place, f"{why} {right} holds it up.", 'pool:what-holds-it-up')

# Five pairs. In each pair the thing is held up in one story and not held up in the other. The three choices are the same
# in every question, so the choices alone do not give the answer.
WHY = {'held': "Something holds it up", 'free': "Nothing holds it up", 'gone': "Gravity has gone away"}
WHICH = [("A cup sits on a table. It does not fall. Why?", 'held', "The table holds the cup up."),
         ("Beeper lets go of a cup in the air. It falls. Why?", 'free', "Nothing holds the cup up, so gravity pulls it down."),
         ("A coat hangs on a hook. It does not fall. Why?", 'held', "The hook holds the coat up."),
         ("A coat slips off its hook. It falls. Why?", 'free', "Off the hook, nothing holds the coat up, so gravity pulls it down."),
         ("An apple hangs on a branch by its stem. It does not fall. Why?", 'held', "The stem holds the apple up."),
         ("An apple's stem snaps. The apple falls. Why?", 'free', "With the stem snapped, nothing holds the apple up."),
         ("A block rests on Beeper's flat hand. It does not fall. Why?", 'held', "The hand holds the block up."),
         ("Beeper tips the hand, and the block slides off. It falls. Why?", 'free', "Off the hand, nothing holds the block up."),
         ("A toy hangs from a string. It does not fall. Why?", 'held', "The string holds the toy up."),
         ("Beeper cuts the string that a toy hangs from. The toy falls. Why?", 'free', "With the string cut, nothing holds the toy up.")]
for n, ((prompt, right, why), place) in enumerate(zip(WHICH, places(len(WHICH), 3, 93)), 1):
    others = [k for k in ['held', 'free', 'gone'] if k != right]
    which(f'c-which-{n}', prompt, WHY[right], [WHY[o] for o in (others if n % 4 < 2 else others[::-1])], place, why, 'pool:why-it-falls-or-stays')
L.check({"what-will-it-do": 3, "what-holds-it-up": 2, "why-it-falls-or-stays": 3}, {"what-will-it-do": 2, "what-holds-it-up": 1, "why-it-falls-or-stays": 1},
        ['what-will-it-do', 'what-holds-it-up', 'why-it-falls-or-stays'])

NOTES = {
    "estimatedTimeMinutes": "20 minutes, in one or two short sittings, with about 10 minutes of hands-on work",
    "howToIntroduce": [
        "Read every part of this lesson aloud. Your child is not expected to read it alone.",
        "You need three soft things that will not break (a rolled sock, a sponge, a sheet of paper) and a table or chair.",
        "Ask for a guess before each drop: \"What will it do when you let go?\" Then drop it and talk about what you saw.",
        "Use the word gravity for the pull that brings things down. Your child does not have to explain gravity, only to see that things go down unless something holds them up.",
        "Point out what holds things up around the room: the table under the cup, the hook under the coat, the floor under your feet.",
        "A sheet of paper drifts down slowly because of the air. It still falls. If your child asks about balloons or birds, say that something is holding them up too: the air, and the bird's flapping wings. When the bird stops flapping, it comes down.",
        "Safety: drop only soft things, from standing height, and never onto feet, people or pets. No climbing to drop things.",
        "The questions on the screen cannot see your child investigate. \"Apply and explain\" is where you see it. The app keeps what is typed and does not mark it. Tick each line of the answer key as you see or hear it.",
    ],
    "commonMisconceptions": [
        {"misconception": "Thinking only heavy things fall.", "coachingPrompt": "Hold up the paper. Will it fall? Let go and watch."},
        {"misconception": "Thinking gravity stops pulling when a thing is on a table.", "coachingPrompt": "Slide it to the edge. What happens the moment the table is not under it?"},
        {"misconception": "Thinking things fall because someone pushes them down.", "coachingPrompt": "Do not push. Just open your hand. What happened?"},
        {"misconception": "Thinking a thing thrown up might stay up.", "coachingPrompt": "Toss the sock up. Watch it the whole time. Where does it end up?"},
    ],
    "checkCoverage": [
        "Each mastery check has 8 questions. Your child passes with no more than 2 wrong. Read each question and its choices aloud.",
        "Three questions tell a short story and ask what a thing will do: fall, stay, or go up. Half of the stories end with a fall and half with the thing held up.",
        "Two questions ask what holds a thing up. All three choices are named in the story, and each one could hold a thing up, so your child has to listen to the story.",
        "Three questions tell about a thing that falls or does not fall and ask why: something holds it up, nothing holds it up, or gravity has gone away. They come in pairs with the same choices.",
        "The check shows that your child knows things fall unless something holds them up. It cannot see an investigation. Dropping real things and watching is for you to see in \"Apply and explain\".",
    ],
}

if __name__ == '__main__':
    print(L.write(sys.argv[1], NOTES, None))
