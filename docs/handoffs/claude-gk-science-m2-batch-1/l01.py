"""Kindergarten Science M2-L01, SC.K.P.9.1: python3 l01.py <candidate root>."""
import sys
from gksci import Lesson, places, put

L = Lesson(2, 1, "Cut, Tear, Crumple, Smash, Roll: Changing the Shape of Paper and Clay",
           {"skill": 'gk.science.p.change_shape_of_materials', "standard": 'SC.K.P.9.1', "prerequisites": ['SC.K.P.8.1']})

L.text('goal', 'g-world', "Beeper the robot is in the workshop with a sheet of paper and a ball of clay. Snip! The paper is in two pieces. Squish! The clay ball is flat. The paper is still paper. The clay is still clay. But they do not have the same shape as before.")
L.text('goal', 'g-goal', "Goal: I can tell how cutting, tearing, crumpling, smashing and rolling change the shape of paper and clay.")
L.items('goal', 'g-before', ["You can sort things by shape, size and how they feel.", "Have three sheets of scrap paper, child-safe scissors, and a lump of clay or play dough.", "A grown-up reads this lesson aloud with you."])
L.word('g-word1', 'Material', "What a thing is made of. Paper and clay are materials.")
L.word('g-word2', 'Shape', "The form of a thing: flat, round, long, a ball.")
L.word('g-word3', 'Crumple', "To squeeze something into a wrinkly ball.")
L.word('g-word4', 'Smash', "To press or pound something flat.")

L.text('teach', 't-head', "Five Ways to Change a Shape")
L.items('teach', 't-chart', [
    "Cut: use scissors or a clay knife. You get pieces with straight, clean edges.",
    "Tear: pull it apart with your hands. Paper gets fuzzy, bumpy edges.",
    "Crumple: squeeze it in your hand. Paper turns into a wrinkly ball.",
    "Smash: press or pound it down. Clay goes flat.",
    "Roll: push it back and forth, or around and around. Clay turns into a snake or a ball. Paper turns into a tube.",
])
L.text('teach', 't-idea1', "1. Paper and clay are materials. You can change the shape of a material.")
L.text('teach', 't-idea2', "2. When you cut or tear, one piece turns into more pieces. Cut edges are clean. Torn edges are fuzzy.")
L.text('teach', 't-idea3', "3. When you crumple paper, a flat sheet turns into a wrinkly ball.")
L.text('teach', 't-idea4', "4. When you smash clay, a ball turns flat. When you roll clay, it turns into a long snake or a round ball.")
L.text('teach', 't-idea5', "5. The shape changes, but the material is the same. Crumpled paper is still paper. Smashed clay is still clay.")
L.text('teach', 't-idea6', "6. The color does not change either. Red clay is red when it is a ball, and red when it is flat.")
L.text('teach', 't-idea7', "7. Stay safe. Use scissors only with a grown-up, and cut away from your fingers. Clay is not food.")

L.text('worked', 'w1-intro', "Worked Example 1: Beeper squeezes a sheet of paper in one hand. It turns into a wrinkly ball. What did Beeper do to the paper?")
L.step('w1-s1', "Squeezing paper into a wrinkly ball has a name.")
L.step('w1-s2', "Beeper crumpled it.")
L.text('worked', 'w2-intro', "Worked Example 2: Beeper smashes a ball of blue clay flat. What changed?")
L.step('w2-s1', "It was clay before, and it is clay now. It was blue before, and it is blue now.")
L.step('w2-s2', "It was a ball, and now it is flat. Its shape changed.")
L.text('worked', 'w3-intro', "Worked Example 3: Beeper has a lump of clay and wants a long snake. What should Beeper do?")
L.step('w3-s1', "Smashing makes clay flat. Cutting makes two lumps.")
L.step('w3-s2', "Pushing clay back and forth under a hand makes it long. Beeper should roll it.")

DID = {'cut': "Cut it", 'tear': "Tore it", 'crumple': "Crumpled it", 'smash': "Smashed it", 'roll': "Rolled it"}
DO = {'cut': "Cut it", 'tear': "Tear it", 'crumple': "Crumple it", 'smash': "Smash it", 'roll': "Roll it"}


def did(id, story, thing, right, others, place, why, where, **more):
    L.one(id, f"{story} What did Beeper do to the {thing}?", put(DID[right], [DID[o] for o in others], place), place, why, where, **more)


def changed(id, prompt, right, wrongs, place, why, where, **more):
    L.one(id, prompt, put(right, wrongs, place), place, why, where, **more)


def make(id, story, right, others, place, why, where, **more):
    L.one(id, f"{story} What should Beeper do?", put(DO[right], [DO[o] for o in others], place), place, why, where, **more)


did('gp1', "Beeper uses scissors on a sheet of paper. Now there are two pieces with clean edges.", 'paper', 'cut', ['roll', 'crumple'], 2,
    "Using scissors to make pieces with clean edges is cutting.", 'guided', hint="What do scissors do?")
changed('gp2', "Beeper crumples a paper bag into a wad. What changed?", "Its shape", ["What it is made of", "Nothing"], 1,
        "It is still paper. It was a flat bag, and now it is a wad. Its shape changed.", 'guided', hint="Was it paper before? Is it paper now? What is not the same?")
make('gp3', "Beeper has a ball of clay and wants it flat like a pancake.", 'smash', ['cut', 'tear'], 3,
     "Pressing or pounding clay down makes it flat. That is smashing.", 'guided', hint="Which one presses the clay down?")

did('ip1', "Beeper pulls a sheet of paper apart with two hands. No scissors! The edges are fuzzy.", 'paper', 'tear', ['smash', 'roll'], 1,
    "Pulling paper apart with your hands is tearing. Torn edges are fuzzy.", 'independent')
did('ip2', "Beeper pushes a lump of clay back and forth on the table with two hands. It turns into a long rope.", 'clay', 'roll', ['cut', 'tear'], 3,
    "Pushing clay back and forth to make it long is rolling.", 'independent')
did('ip3', "Beeper pounds a ball of clay with a fist. Now it is flat.", 'clay', 'smash', ['crumple', 'cut'], 2,
    "Pounding clay flat is smashing.", 'independent')
changed('ip4', "Beeper rolls a lump of clay into a snake. What stayed the same?", "What it is made of", ["Its shape", "Nothing"], 2,
        "It is still clay. Only its shape changed.", 'independent')
changed('ip5', "Beeper tears a sheet of paper into four pieces. What are the pieces made of?", "Paper", ["Clay", "Nothing"], 3,
        "Tearing changes the shape. The pieces are still paper.", 'independent')
make('ip6', "Beeper has a sheet of newspaper and wants a wrinkly ball.", 'crumple', ['cut', 'tear'], 1,
     "Squeezing paper in your hand makes a wrinkly ball. That is crumpling.", 'independent')
make('ip7', "Beeper has a sheet of paper and wants two pieces with clean, straight edges.", 'cut', ['crumple', 'roll'], 2,
     "Scissors make clean, straight edges. That is cutting.", 'independent')
L.one('ip8', "Beeper smashes a ball of red clay flat. What color is the flat clay?", ["Blue", "White", "Red"], 3,
      "Smashing changes the shape. The color stays red.", 'independent')

L.written('ae1', "Work with a grown-up. Take three sheets of scrap paper. Cut one. Tear one. Crumple one. Then take a lump of clay or play dough. Smash it. Then roll it. Each time, tell a grown-up what you did, and how the shape changed. At the end, tell what stayed the same. On a screen, a grown-up may type for you. On the printed page, a grown-up may write your words on the lines.",
          ["Does all five with real paper and clay: cuts, tears and crumples paper, and smashes and rolls clay.", "Names each action as it is done.",
           "Says how the shape changed each time, such as \"now it is two pieces\", \"it is a ball\", \"it is flat\" or \"it is long\".",
           "Says that the paper is still paper and the clay is still clay.", "Uses scissors safely with the grown-up."],
          "I cut the paper. Now it is two pieces. I tore this one. The edge is fuzzy. I crumpled this one into a ball. I smashed the clay flat. I rolled it into a snake. It is still paper and it is still clay.", 'apply')
L.written('ext1', "Roll your clay into a ball. Smash it flat. Can you make it a ball again? Try. Now crumple a sheet of paper. Can you make it flat and smooth again? Try. Tell a grown-up what you found out. On a screen, a grown-up may type for you. On the printed page, a grown-up may write your words on the lines.",
          ["Tries both with real clay and paper.", "Tells what was observed: the clay can be made into a ball again; the paper can be opened flat but the wrinkles stay.", "Says that it is still clay and still paper."],
          "I made the clay a ball again. I opened the paper, but it still has wrinkles. It is still paper.", 'extension')

# Each action is the answer two times and is offered six times. The action's own name is not in the story.
DID_POOL = [("Beeper snips a sheet of paper with scissors. Now there are two pieces with clean edges.", 'paper', 'cut', ['tear', 'crumple'], "Using scissors to make pieces with clean edges is cutting."),
            ("Beeper pulls a strip off a sheet of paper with two fingers. The edge is fuzzy.", 'paper', 'tear', ['roll', 'smash'], "Pulling paper apart with your fingers is tearing. Torn edges are fuzzy."),
            ("Beeper scrunches a sheet of wrapping paper in two hands. It turns into a wrinkly lump.", 'paper', 'crumple', ['cut', 'roll'], "Scrunching paper into a wrinkly lump is crumpling."),
            ("Beeper pounds a ball of clay with a fist. Now it is flat like a pancake.", 'clay', 'smash', ['tear', 'cut'], "Pounding clay flat is smashing."),
            ("Beeper pushes a lump of clay back and forth under a flat hand. It turns into a long snake.", 'clay', 'roll', ['crumple', 'smash'], "Pushing clay back and forth to make it long is rolling."),
            ("Beeper presses a clay knife down through a lump of clay. Now there are two lumps with flat, clean sides.", 'clay', 'cut', ['smash', 'roll'], "Pressing a knife through clay to make pieces with clean sides is cutting."),
            ("Beeper holds a sheet of paper with two hands and pulls. Rip! No scissors. Now there are two pieces with bumpy edges.", 'paper', 'tear', ['crumple', 'cut'], "Pulling paper apart with your hands is tearing."),
            ("Beeper scrunches a paper bag into a tight wad full of wrinkles.", 'paper bag', 'crumple', ['cut', 'tear'], "Scrunching paper into a wrinkly wad is crumpling."),
            ("Beeper puts a clay ball on the table and presses down hard with a flat hand. Now the clay is thin and flat.", 'clay', 'smash', ['roll', 'tear'], "Pressing clay down until it is flat is smashing."),
            ("Beeper moves a lump of clay around and around between two hands. It turns into a smooth ball.", 'clay', 'roll', ['cut', 'crumple'], "Moving clay around and around between your hands to make a ball is rolling.")]
for n, ((story, thing, right, others, why), place) in enumerate(zip(DID_POOL, places(len(DID_POOL), 3, 61)), 1):
    did(f'c-did-{n}', story, thing, right, others, place, why, 'pool:what-did-beeper-do')

# "Its shape" and "What it is made of" are each right four times and wrong four times. The last four ask about the
# material by name; "Paper" and "Clay" are each right twice and wrong twice.
CHANGED = [("Beeper crumples a sheet of paper into a ball. What changed?", "Its shape", ["What it is made of", "Nothing"], "It is still paper. It was flat, and now it is a ball."),
           ("Beeper crumples a sheet of paper into a ball. What stayed the same?", "What it is made of", ["Its shape", "Nothing"], "The shape changed. It is still made of paper."),
           ("Beeper smashes a ball of clay flat. What changed?", "Its shape", ["What it is made of", "Nothing"], "It is still clay. It was a ball, and now it is flat."),
           ("Beeper smashes a ball of clay flat. What stayed the same?", "What it is made of", ["Its shape", "Nothing"], "The shape changed. It is still made of clay."),
           ("Beeper cuts a sheet of paper into two pieces. What changed?", "Its shape", ["What it is made of", "Nothing"], "It is still paper. It was one big sheet, and now it is two small pieces."),
           ("Beeper tears a sheet of paper into strips. What stayed the same?", "What it is made of", ["Its shape", "Nothing"], "The shape changed. The strips are still made of paper."),
           ("Beeper rolls a lump of clay into a long snake. What changed?", "Its shape", ["What it is made of", "Nothing"], "It is still clay. It was a lump, and now it is long and thin."),
           ("Beeper rolls a sheet of paper into a tube. What stayed the same?", "What it is made of", ["Its shape", "Nothing"], "The shape changed. The tube is still made of paper."),
           ("Beeper has a sheet of paper and a ball of clay. Beeper tears one of them into bits with fuzzy edges. What are the bits made of?", "Paper", ["Clay", "Something new"], "Paper tears with fuzzy edges. The bits are still paper."),
           ("Beeper has a sheet of paper and a ball of clay. Beeper smashes one of them into a thick pancake. What is the pancake made of?", "Clay", ["Paper", "Something new"], "A ball of clay can be smashed into a thick pancake. It is still clay."),
           ("Beeper has a sheet of paper and a ball of clay. Beeper crumples one of them into a light, wrinkly ball. What is the wrinkly ball made of?", "Paper", ["Clay", "Something new"], "Paper crumples into a light, wrinkly ball. It is still paper."),
           ("Beeper has a sheet of paper and a ball of clay. Beeper rolls one of them into a soft, heavy snake. What is the snake made of?", "Clay", ["Paper", "Something new"], "Clay rolls into a soft snake. It is still clay.")]
for n, ((prompt, right, wrongs, why), place) in enumerate(zip(CHANGED, places(len(CHANGED), 3, 62)), 1):
    changed(f'c-changed-{n}', prompt, right, wrongs if n % 2 else wrongs[::-1], place, why, 'pool:what-changed-what-stayed')

MAKE = [("Beeper has a ball of clay and wants a flat pancake.", 'smash', ['cut', 'tear'], "Pressing clay down makes it flat. That is smashing."),
        ("Beeper has a lump of clay and wants a long, thin snake.", 'roll', ['smash', 'crumple'], "Pushing clay back and forth makes it long. That is rolling."),
        ("Beeper has a sheet of paper and wants a wrinkly ball.", 'crumple', ['roll', 'cut'], "Squeezing paper makes a wrinkly ball. That is crumpling."),
        ("Beeper has a sheet of paper and scissors. Beeper wants two pieces with clean, straight edges.", 'cut', ['crumple', 'smash'], "Scissors make clean, straight edges. That is cutting."),
        ("Beeper has a sheet of paper and no scissors. Beeper wants two pieces. Fuzzy edges are fine.", 'tear', ['roll', 'smash'], "With no scissors, pull the paper apart with your hands. That is tearing."),
        ("Beeper has a sheet of paper and wants a tube to look through.", 'roll', ['tear', 'cut'], "Winding paper around and around makes a tube. That is rolling."),
        ("Beeper has a snake of clay and a clay knife. Beeper wants two short snakes with flat, clean ends.", 'cut', ['roll', 'crumple'], "A knife makes flat, clean ends. That is cutting."),
        ("Beeper has a clay ball and wants a thin, flat base for a clay house.", 'smash', ['tear', 'crumple'], "Pressing a clay ball down makes it thin and flat. That is smashing."),
        ("Beeper has old newspaper and wants soft, wrinkly balls to pack around a toy in a box.", 'crumple', ['cut', 'tear'], "Squeezing newspaper makes soft, wrinkly balls. That is crumpling."),
        ("Beeper has a sheet of paper and wants little bits with fuzzy edges for a picture. Beeper will use only fingers.", 'tear', ['cut', 'crumple'], "Pulling paper apart with your fingers makes bits with fuzzy edges. That is tearing.")]
for n, ((story, right, others, why), place) in enumerate(zip(MAKE, places(len(MAKE), 3, 63)), 1):
    make(f'c-make-{n}', story, right, others, place, why, 'pool:how-to-make-the-shape')
L.check({"what-did-beeper-do": 3, "what-changed-what-stayed": 3, "how-to-make-the-shape": 2}, {"what-did-beeper-do": 1, "what-changed-what-stayed": 2, "how-to-make-the-shape": 1},
        ['what-did-beeper-do', 'what-changed-what-stayed', 'how-to-make-the-shape'])

NOTES = {
    "estimatedTimeMinutes": "20 to 25 minutes, in one or two short sittings, with about 10 minutes of hands-on work",
    "howToIntroduce": [
        "Read every part of this lesson aloud. Your child is not expected to read it alone.",
        "You need three or more sheets of scrap paper, child-safe scissors, and a lump of clay or play dough about the size of an egg. A plastic knife is handy for cutting clay.",
        "Do each action together and say its name as you do it: cut, tear, crumple, smash, roll. The check tells what Beeper did without using the name, so your child needs to know what each one looks like.",
        "After each change ask two questions: \"What changed?\" (the shape) and \"Is it still paper?\" or \"Is it still clay?\" (yes).",
        "Let your child feel the edges: cut edges are clean, torn edges are fuzzy.",
        "Safety: stay with your child while the scissors are out. Clay and play dough are not for eating. Wash hands after.",
        "The questions on the screen cannot see your child's hands. \"Apply and explain\" is where you see it. The app keeps what is typed and does not mark it. Tick each line of the answer key as you see or hear it.",
        "A child who cannot grip scissors can tear, crumple, smash and roll, and can tell you where to cut.",
    ],
    "commonMisconceptions": [
        {"misconception": "Thinking the material turns into something else when its shape changes, such as \"it is a ball now, not paper\".", "coachingPrompt": "Open the ball up a little. What is it made of?"},
        {"misconception": "Thinking there is more clay when it is rolled long, or less when it is smashed flat.", "coachingPrompt": "Did we add any clay? Did we take any away? Roll it into a ball again and see."},
        {"misconception": "Mixing up cut and tear.", "coachingPrompt": "Did you use scissors or just your hands? Feel the edge. Is it clean or fuzzy?"},
        {"misconception": "Mixing up smash and roll.", "coachingPrompt": "Did you press it down, or push it back and forth?"},
    ],
    "checkCoverage": [
        "Each mastery check has 8 questions. Your child passes with no more than 2 wrong. Read each question and its choices aloud.",
        "Three questions tell what Beeper did with paper or clay, without the action's name, and ask which action it was.",
        "Three questions ask what changed, what stayed the same, or what the new shape is made of.",
        "Two questions say what shape Beeper wants and ask which action to use.",
        "The question bank covers five actions: cutting, tearing, crumpling, smashing and rolling. Each check samples them, so one check may not ask about all five.",
        "The check shows that your child knows the five actions and that the material stays the same. It cannot see real paper and clay. Changing them by hand is for you to see in \"Apply and explain\".",
    ],
}

if __name__ == '__main__':
    print(L.write(sys.argv[1], NOTES, None))
