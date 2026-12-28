"""Kindergarten Science M1-L03, SC.K.N.1.5: python3 l03.py <candidate root>."""
import sys
from gksci import Lesson, places, put

L = Lesson(1, 3, "Look Closely: Learning by Careful Observation",
           {"skill": 'gk.science.n.learn_by_observing', "standard": 'SC.K.N.1.5', "prerequisites": ['SC.K.N.1.2']})

L.text('goal', 'g-world', "Marina swims past a rock. One quick look: it is just a rock. Then she stops and looks slowly. A tiny snail is on it! Green fuzz grows on one side! Marina learned new things because she looked with care.")
L.text('goal', 'g-goal', "Goal: I can observe with care and tell what I learned from looking closely.")
L.items('goal', 'g-before', ["You can observe a thing with your senses and say what you notice.", "Have a coin, a leaf or a small toy nearby.", "A grown-up reads this lesson aloud with you."])
L.word('g-word1', 'Careful', "Slow and paying attention, so you do not miss things.")
L.word('g-word2', 'Observe', "To use your senses to find out about something.")
L.word('g-word3', 'Learn', "To come to know something new.")
L.word('g-word4', 'Detail', "A small part of a thing that you can miss in a quick look.")

L.text('teach', 't-head', "Slow Down, Look Again, Learn")
L.items('teach', 't-chart', [
    "Take your time. Do not rush.",
    "Look at every side: top, bottom, front and back.",
    "Use more than one sense when it is safe.",
    "Look again. Tell what is new.",
])
L.text('teach', 't-idea1', "1. You can learn about the world by observing it with care. You do not always need someone to tell you.")
L.text('teach', 't-idea2', "2. A quick look shows only a little. A slow, careful look shows details: tiny lines, small spots, how many parts there are.")
L.text('teach', 't-idea3', "3. Turn the thing over if you can. The bottom may not look like the top.")
L.text('teach', 't-idea4', "4. Use more than one sense when it is safe. Your fingers may find a bump that your eyes missed.")
L.text('teach', 't-idea5', "5. Look more than one time. Watch for a while. An ant hill looks still at first. Watch, and you will see where the ants go.")
L.text('teach', 't-idea6', "6. If you have a question, like \"How many legs does a ladybug have?\", do not just guess. Look closely and count.")
L.text('teach', 't-idea7', "7. What you find out by observing with care is something you learned. You can tell it to other people.")

L.text('worked', 'w1-intro', "Worked Example 1: Marina wonders how many arms a starfish has. What is the best way to find out?")
L.step('w1-s1', "She could guess, but a guess may be wrong.")
L.step('w1-s2', "The best way is to look at a starfish closely and count its arms.")
L.text('worked', 'w2-intro', "Worked Example 2: Kai looks at a shell for one second and runs off. Lulu looks at the same shell slowly, turns it over and feels it. Who learns more about the shell?")
L.step('w2-s1', "Kai saw only one side, very fast.")
L.step('w2-s2', "Lulu saw every side and felt it. Lulu learns more, because she observed with care.")
L.text('worked', 'w3-intro', "Worked Example 3: Marina watches a crab for a long time. She sees it walk sideways. What did Marina learn by observing?")
L.step('w3-s1', "Think about what she saw the crab do.")
L.step('w3-s2', "She learned that the crab walks sideways.")


def find(id, wonder, right, wrongs, place, why, where, **more):
    L.one(id, f"Marina wonders {wonder}. What is the best way for her to find out?", put(right, wrongs, place), place, why, where, **more)


def who(id, story, right, wrongs, place, why, where, **more):
    L.one(id, f"{story} Who observed with care?", put(right, wrongs, place), place, why, where, **more)


def learned(id, story, right, wrongs, place, why, where, **more):
    L.one(id, f"{story} What did Marina learn by observing?", put(right, wrongs, place), place, why, where, **more)


find('gp1', "how many legs a crab has", "Look at a crab closely and count", ["Guess a number", "Count her own flippers"], 2,
     "Looking closely and counting tells her the real number. A guess may be wrong.", 'guided', hint="Which one uses her eyes on the crab?")
who('gp2', "Kai looked at a leaf on both sides and felt its edge. Lulu took one quick look. Ben did not look at the leaf.", "Kai", ["Lulu", "Ben"], 1,
    "Kai looked at both sides and used touch too. That is observing with care.", 'guided', hint="Who took time and looked at more than one side?")
learned('gp3', "Marina looked closely at a feather. She saw that it is made of many thin strands.", "A feather is made of many thin strands", ["A feather is heavy", "Feathers grow on trees"], 3,
        "She saw the thin strands when she looked closely. She did not observe the other two.", 'guided', hint="What did she see?")

find('ip1', "if a rock is the same color on the bottom", "Turn the rock over and look", ["Look only at the top", "Ask her toy boat"], 1, "Turning it over lets her see the bottom.", 'independent')
find('ip2', "which of two shells is rougher", "Feel both shells, one after the other", ["Pick the bigger shell", "Look at them from far away"], 2, "Rough is found out with touch, so she should feel both.", 'independent')
find('ip3', "where the ants are going", "Watch the ants for a while", ["Look away and guess", "Count the clouds"], 3, "Watching for a while shows where the ants go.", 'independent')
who('ip4', "Lulu glanced at a bug and said, \"It is just a bug.\" Ben watched the bug walk and counted six legs. Kai was looking at the sky.", "Ben", ["Lulu", "Kai"], 2,
    "Ben watched and counted. That is observing with care.", 'independent')
who('ip5', "Kai ran past a flower. Ben sniffed the flower, counted its petals and looked under its leaves. Lulu picked the flower without looking at it.", "Ben", ["Kai", "Lulu"], 3,
    "Ben used his nose and his eyes and took his time.", 'independent')
learned('ip6', "Marina watched a snail for a long time. She saw it pull its head into its shell when a shadow came.", "The snail hides in its shell", ["The snail can jump", "The snail eats fish"], 1,
        "She saw the snail pull into its shell. She did not see it jump or eat fish.", 'independent')
learned('ip7', "Marina looked at a coin on both sides. One side has a face. The other side has a building.", "The two sides of the coin are different", ["Coins are made of paper", "The coin is very old"], 2,
        "She saw a face on one side and a building on the other, so the sides are different.", 'independent')
L.one('ip8', "What helps you learn more when you observe?", ["Looking slowly, more than one time", "Looking as fast as you can", "Closing your eyes the whole time"], 1,
      "A slow look, more than once, shows details that a fast look misses.", 'independent')

L.written('ae1', "A grown-up gives you a coin, a leaf or a small toy. First take one quick look, or one quick feel, as long as one clap. Tell one thing you found out. Now observe with care. Take your time. Look at every side. Feel it. Look again. Tell a grown-up three NEW things you learned that you missed the first time. Tell how taking more time helped. On a screen, a grown-up may type for you. On the printed page, a grown-up may write your words on the lines.",
          ["Takes a quick look, or a quick feel, and tells one thing.", "Then slows down: looks at more than one side, and uses touch or another safe sense.",
           "Tells three new things that can really be seen or felt on the object, such as a small mark, a number of parts or how an edge feels.",
           "The three things were not said after the quick look.", "Says how taking more time helped, such as \"I found more\" or \"I saw the back\"."],
          "Quick look: it is a brown coin. Careful look: there is a man's face on it. The back has a building. The edge is smooth and there are tiny numbers. I learned more when I looked slowly.", 'apply')
L.written('ext1', "Ask a question you can answer by looking, such as \"How many windows are in this room?\" or \"What is under the sofa cushion?\" First guess. Then observe with care to find out. Was your guess right? Tell a grown-up. On a screen, a grown-up may type for you. On the printed page, a grown-up may write your words on the lines.",
          ["Asks a question that looking can answer.", "Makes a guess, then observes to check.", "Says whether the guess was right, and that observing told the real answer."],
          "How many windows? I guessed two. I looked and counted three. My guess was not right. Looking told me.", 'extension')

# Two sets of three ways to observe. Every choice in a set is the best way for two of its questions, so the choices
# alone do not give the answer.
SET_A = ["Look closely and count", "Feel it gently", "Be very quiet and listen"]
SET_B = ["Turn it over and look", "Watch for a long time", "Come back later and look again"]
FIND = [("how many spots a ladybug has", SET_A, 0, "Counting the spots she sees tells her how many."),
        ("how a pine cone feels", SET_A, 1, "How a thing feels is found out by touch."),
        ("what sound the wind makes in the grass", SET_A, 2, "Sound is found out by being quiet and listening."),
        ("how many petals a daisy has", SET_A, 0, "Counting the petals she sees tells her how many."),
        ("if a starfish is rough or smooth", SET_A, 1, "Rough and smooth are found out by touch."),
        ("if a bird is singing in the tree", SET_A, 2, "A song is found out by being quiet and listening."),
        ("what is on the bottom of a flat rock", SET_B, 0, "She has to turn the rock over to see its bottom."),
        ("where the ants on the path are going", SET_B, 1, "Watching the ants for a long time shows where they go."),
        ("if the puddle will still be there after lunch. She must go in to eat now", SET_B, 2, "She has to come back after lunch and look again to see if it has changed."),
        ("if the back of a leaf looks like the front", SET_B, 0, "She has to turn the leaf over to see its back."),
        ("what a crab does all morning", SET_B, 1, "Watching the crab for a long time shows what it does."),
        ("if a flower that is open now will close at night. She must go home until then", SET_B, 2, "She has to come back at night and look again to see if it has changed.")]
for n, ((wonder, choices, k, why), place) in enumerate(zip(FIND, places(len(FIND), 3, 31)), 1):
    wrongs = [c for c in choices if c != choices[k]]
    find(f'c-find-{n}', wonder, choices[k], wrongs if n % 2 else wrongs[::-1], place, why, 'pool:best-way-to-find-out')

# Kai, Lulu and Ben are each the careful one three times. The careful child is told first, second and third three times
# each, and has the shortest, the middle and the longest sentence three times each.
WHO = [("Kai", ["Kai turned a shell over and felt it.", "Lulu took one quick look at the shell as she ran to the water with her pail.", "Ben told a long story about a shell he once had, and never looked at this one."]),
       ("Lulu", ["Ben glanced at an ant and went back to his sandwich and his juice box.", "Lulu watched the ant until she saw where it went.", "Kai looked at his shoes."]),
       ("Ben", ["Lulu ran past a tree.", "Kai looked at the tree for one second.", "Ben felt the bark, looked up at the leaves and looked down at the roots."]),
       ("Lulu", ["Lulu turned a rock over and looked again.", "Kai kicked the rock down the path, ran after it and kicked it again without a look.", "Ben walked on."]),
       ("Ben", ["Kai guessed how many petals a flower had and told everyone his guess very loudly.", "Ben counted each petal.", "Lulu picked the flower, put it in her hair and did not look at it."]),
       ("Kai", ["Lulu peeked at a bird.", "Ben talked and missed the bird.", "Kai sat still, watched the bird hop and listened to its song."]),
       ("Ben", ["Ben looked at a puddle in the morning, and he looked again after lunch.", "Lulu looked one time.", "Kai jumped over it."]),
       ("Kai", ["Ben held a leaf, waved it like a flag and said it was \"just green\".", "Kai found tiny lines on it.", "Lulu dropped her leaf in the pond and ran off to play on the swings."]),
       ("Lulu", ["Kai shook a box and guessed.", "Ben carried the box all around the yard and never once peeked in.", "Lulu opened the box and felt what was there."])]
for n, ((name, told), place) in enumerate(zip(WHO, places(len(WHO), 3, 32)), 1):
    others = [x for x in ['Kai', 'Lulu', 'Ben'] if x != name]
    who(f'c-who-{n}', ' '.join(told), name, others if n % 2 else others[::-1], place, f"{name} took time and looked closely. That is observing with care.", 'pool:who-observed-with-care')

# Five pairs. The two stories of a pair are about the same kind of thing and have the same three choices, and the story
# does not use the words of the right choice.
LEARN = [("Marina looked closely at a leaf. She saw thin stripes, like little roads, all across it.", 0, ["The leaf has tiny lines", "The leaf has a hole", "The leaf is fuzzy"]),
         ("Marina held a leaf up to the sky. Light came through one round gap in it.", 1, ["The leaf has tiny lines", "The leaf has a hole", "The leaf is fuzzy"]),
         ("Marina watched a crab for a long time. It went left and it went right across the sand, but never forward.", 0, ["The crab walks sideways", "The crab hides in the sand", "The crab can swim"]),
         ("Marina watched a crab for a long time. It dug down and down until only its eyes showed.", 1, ["The crab walks sideways", "The crab hides in the sand", "The crab can swim"]),
         ("Marina picked up a rock and turned it over. The under side left a damp mark on her flipper.", 0, ["The bottom of the rock is wet", "The rock has a crack", "The rock is very light"]),
         ("Marina looked at every side of a rock. A thin split ran from one end to the other.", 1, ["The bottom of the rock is wet", "The rock has a crack", "The rock is very light"]),
         ("Marina felt a shell with care. Inside, her flipper slid around with no bumps at all.", 0, ["The shell is smooth inside", "The shell has ridges outside", "The shell is broken"]),
         ("Marina felt a shell with care. On the outside, her flipper went up and down over row after row of little hills.", 1, ["The shell is smooth inside", "The shell has ridges outside", "The shell is broken"]),
         ("Marina watched a gull every morning. Each day it landed on the very same post.", 0, ["The gull comes back to one spot", "The gull eats little fish", "The gull sleeps on the sand"]),
         ("Marina watched a gull every morning. Each day it caught a small fish in its beak and swallowed it whole.", 1, ["The gull comes back to one spot", "The gull eats little fish", "The gull sleeps on the sand"])]
for n, ((story, k, choices), place) in enumerate(zip(LEARN, places(len(LEARN), 3, 33)), 1):
    wrongs = [c for c in choices if c != choices[k]]
    learned(f'c-learn-{n}', story, choices[k], wrongs if n % 4 < 2 else wrongs[::-1], place, f"She observed it herself: {choices[k][0].lower() + choices[k][1:]}. She did not observe the other two this time.", 'pool:what-was-learned')
L.check({"best-way-to-find-out": 3, "who-observed-with-care": 2, "what-was-learned": 3}, {"best-way-to-find-out": 2, "who-observed-with-care": 1, "what-was-learned": 1},
        ['best-way-to-find-out', 'who-observed-with-care', 'what-was-learned'])

NOTES = {
    "estimatedTimeMinutes": "15 to 20 minutes, in one or two short sittings",
    "howToIntroduce": [
        "Read every part of this lesson aloud. Your child is not expected to read it alone.",
        "Play \"quick look, careful look\" with something on the table. Cover it after one second and ask what your child saw. Then give a full minute and ask what is new.",
        "Model it yourself: \"I thought this spoon was plain. Now I see a tiny word on the back.\"",
        "A magnifying glass is a treat but is not needed. Turning a thing over and feeling it do most of the work.",
        "When your child asks a question that looking can answer, say, \"How could we find out?\" before you answer it.",
        "In \"Apply and explain\" your child takes a quick look at a coin, a leaf or a small toy, then a careful look, and tells three new things. The app keeps what is typed and does not mark it. Tick each line of the answer key as you see or hear it.",
        "Coins are not for children who still put things in their mouths. Use a leaf or a toy.",
        "A child who is blind or has low vision does this by touch: one quick feel, as long as one clap, then a slow and careful feel of every side and edge.",
    ],
    "commonMisconceptions": [
        {"misconception": "Thinking one look is enough.", "coachingPrompt": "Look one more time. Is there anything on the back? On the edge?"},
        {"misconception": "Guessing when a look would answer the question.", "coachingPrompt": "That is a good guess. How could we check with our eyes?"},
        {"misconception": "Thinking we only learn when someone tells us.", "coachingPrompt": "Nobody told you the coin had a building on it. How did you find that out?"},
        {"misconception": "Saying things that were not observed.", "coachingPrompt": "Did you see that just now? Show me where."},
    ],
    "checkCoverage": [
        "Each mastery check has 8 questions. Your child passes with no more than 2 wrong. Read each question and its choices aloud.",
        "Three questions say what Marina wonders and ask the best way to find out. All three choices are ways of observing, so your child has to think about which one fits the question.",
        "Two questions tell what three children did and ask who observed with care. Each child is the careful one equally often.",
        "Three questions tell what Marina observed and ask what she learned. The other two choices could be true of the same thing, but they are not what she observed this time.",
        "The check shows that your child knows careful observing is a way to learn. Doing it with a real object is for you to see in \"Apply and explain\".",
    ],
}

if __name__ == '__main__':
    print(L.write(sys.argv[1], NOTES, None))
