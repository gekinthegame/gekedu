"""Kindergarten Science M1-L04, SC.K.N.1.4: python3 l04.py <candidate root>."""
import sys
from gksci import Lesson, places, put

L = Lesson(1, 4, "Draw What You See: A Picture with the Main Parts",
           {"skill": 'gk.science.n.draw_major_features', "standard": 'SC.K.N.1.4', "prerequisites": ['SC.K.N.1.2']})

L.text('goal', 'g-world', "Marina sees a crab on the sand. She wants to show her friends, but the crab will walk away. So Marina looks closely and draws it: a round shell, two big claws, eight legs and two eyes. Now her friends can see what the crab looked like.")
L.text('goal', 'g-goal', "Goal: I can observe a thing and draw a picture that shows its main parts.")
L.items('goal', 'g-before', ["You can observe a thing with your senses and say what you notice.", "Have blank paper and a pencil or crayons.", "Have one real thing to draw that has three parts or more you can see or feel, such as a shoe, a toy car, a cup with a handle or a leaf with its stem.", "A grown-up reads this lesson aloud with you."])
L.word('g-word1', 'Observe', "To use your senses to find out about something.")
L.word('g-word2', 'Main parts', "The big, important parts of a thing. A bird's main parts are its wings, beak, legs and tail.")
L.word('g-word3', 'Science picture', "A drawing that shows what a thing really looks like.")
L.word('g-word4', 'Label', "A word next to a picture that tells the name of a part.")

L.text('teach', 't-head', "Look, Draw, Look Again")
L.items('teach', 't-chart', [
    "Look closely at the real thing.",
    "Draw its big shape first.",
    "Add the main parts you see.",
    "Look again. Did you leave out a main part? Did you add something that is not there?",
])
L.text('teach', 't-idea1', "1. Scientists draw pictures of what they observe. A picture helps you remember, and it shows other people what you saw.")
L.text('teach', 't-idea2', "2. A science picture shows what is really there. It is not a pretend picture. If the bird has no hat, do not draw a hat.")
L.text('teach', 't-idea3', "3. Every thing has main parts. A fish has fins, a tail, eyes and a mouth. A tree has a trunk, branches and leaves. A flower has petals, a stem and leaves.")
L.text('teach', 't-idea4', "4. Look before you draw, and keep looking while you draw. If you forget what a part looks like, look again.")
L.text('teach', 't-idea5', "5. Use the colors you see. If the leaf is green, color it green, even if you like purple best.")
L.text('teach', 't-idea6', "6. Your picture does not have to be fancy. It is a good science picture if someone can tell what the thing is and can find its main parts.")
L.text('teach', 't-idea7', "7. You can point to a part and say its name. A grown-up can write the name next to it. That word is a label.")

L.text('worked', 'w1-intro', "Worked Example 1: Marina looks at a fish and draws it. Which is a main part of a fish: fins, wheels or petals?")
L.step('w1-s1', "Wheels are on a bike. Petals are on a flower.")
L.step('w1-s2', "A fish has fins. Her picture should show the fins.")
L.text('worked', 'w2-intro', "Worked Example 2: Kai's picture of a tree is one green dot. Lulu's picture of the tree shows a trunk, branches and leaves. Whose picture shows the main parts?")
L.step('w2-s1', "A dot does not show any part of a tree.")
L.step('w2-s2', "Lulu's picture shows the main parts.")
L.text('worked', 'w3-intro', "Worked Example 3: Marina is drawing a flower. She cannot remember what shape its leaves are. What should she do?")
L.step('w3-s1', "A science picture shows what is really there, so she should not make it up.")
L.step('w3-s2', "She should look at the flower again, then draw the leaves.")


def main(id, thing, right, wrongs, place, where, **more):
    a = 'an' if thing[0] in 'aeiou' else 'a'
    L.one(id, f"Marina looks at {a} {thing} and draws it. Which one is a main part of {a} {thing}?", put(right, wrongs, place), place,
          f"{right} {'are' if right.endswith('s') and not right.startswith('A ') else 'is'} a main part of {a} {thing}, so the picture should show {'them' if right.endswith('s') and not right.startswith('A ') else 'it'}. The other two are parts of other things.", where, **more)


def best(id, thing, told, name, place, why, where, **more):
    others = [x for x in ['Kai', 'Lulu', 'Ben'] if x != name]
    a = 'an' if thing[0] in 'aeiou' else 'a'
    L.one(id, f"Three friends look at a real {thing} and draw it. {' '.join(told)} Whose picture shows what {a} {thing} really looks like?", put(name, others, place), place, why, where, **more)


def how(id, prompt, right, wrongs, place, why, where, **more):
    L.one(id, prompt, put(right, wrongs, place), place, why, where, **more)


main('gp1', 'butterfly', "Wings", ["Wheels", "Petals"], 1, 'guided', hint="Which one does a real butterfly have?")
best('gp2', 'cat', ["Kai's cat has ears, whiskers, four legs and a tail.", "Lulu's cat is a brown scribble.", "Ben's cat has wings and a horn."], 'Kai', 2,
     "Kai's picture has the main parts of a cat and nothing that is not there. A scribble shows no parts. A real cat has no wings or horn.", 'guided', hint="Whose picture has the real parts, and no pretend parts?")
how('gp3', "Marina wants to draw a shell. What should she do first?", "Look closely at the shell", ["Close her eyes", "Pick her best crayon"], 3,
    "You have to look closely before you can draw what you see.", 'guided', hint="A science picture shows what you see.")

main('ip1', 'tree', "A trunk", ["A tail", "Fins"], 2, 'independent')
main('ip2', 'wagon', "Wheels", ["Petals", "A beak"], 3, 'independent')
best('ip3', 'fish', ["Kai's fish has legs and shoes.", "Lulu's fish is a blue line.", "Ben's fish has fins, a tail, an eye and a mouth."], 'Ben', 3,
     "Ben's picture has the main parts of a fish. A real fish has no legs or shoes, and a line shows no parts.", 'independent')
best('ip4', 'bike', ["Kai's bike is a red dot.", "Lulu's bike has two wheels, a seat and handlebars.", "Ben's bike has a sail and a chimney."], 'Lulu', 1,
     "Lulu's picture has the main parts of a bike. A dot shows no parts, and a real bike has no sail or chimney.", 'independent')
how('ip5', "Marina forgets what the crab's legs look like. What should she do?", "Look at the crab again", ["Leave the legs out", "Draw wheels in their place"], 2,
    "Looking again shows her what the legs really look like.", 'independent')
how('ip6', "Marina draws a gull. She adds a funny hat. The gull had no hat. Is this a good science picture?", "No. It should show only what she saw", ["Yes. Hats make pictures better", "Yes. All gulls have hats"], 1,
    "A science picture shows what is really there. The gull had no hat.", 'independent')
how('ip7', "Why do scientists draw what they observe?", "To remember it and show other people", ["To make it look nicer than it is", "To use up paper"], 3,
    "A picture helps you remember what you saw, and it shows other people.", 'independent')
how('ip8', "Marina wants her friends to know which part of her drawing is the claw. What can she do?", "Add a label that says \"claw\"", ["Color over it", "Tear the page"], 2,
    "A label is a word next to a picture that tells the name of a part.", 'independent')

L.written('ae1', "A grown-up gives you one real thing with three parts or more, such as a shoe, a toy car, a cup with a handle or a leaf with its stem. Look at it closely. On blank paper, draw what you see. Draw its big shape first. Then add its main parts. Look again and fix your picture. Show a grown-up. Point to each main part and say its name. On a screen, a grown-up may type the parts you name. On the printed page, a grown-up may write them on the lines.",
          ["Looks at the real thing before drawing, and looks back at it while drawing.", "The picture can be told apart from a scribble: it has the big shape of the thing.",
           "The picture shows at least three main parts that the real thing has.", "Nothing pretend is added, such as a face on a shoe.",
           "Points to each main part in the picture and names it. Neat drawing is not needed."],
          "I drew my shoe. This is the bottom. These are the laces. This is the hole for my foot. This is the strap.", 'apply')
L.written('ext1', "Start a science notebook. Each day this week, observe one thing outside or at a window, such as a tree, a bird, a cloud or a bug. Draw it on a new page with its main parts. Ask a grown-up to write the day and the name of the thing. Tell a grown-up about today's page. On a screen, a grown-up may type for you. On the printed page, a grown-up may write your words on the lines.",
          ["Draws one real thing that was observed today.", "The picture shows its main parts.", "The page has the day and the name of the thing, written by the grown-up or the child."],
          "Today I drew the tree by the fence. It has a trunk, branches and green leaves. Mom wrote Monday and tree.", 'extension')

# Each right answer is offered as a wrong answer in another question, so no part name is always right.
MAIN = [('crab', "Claws", ["Wings", "Petals"]),
        ('bird', "Wings", ["Fins", "Roots"]),
        ('fish', "Fins", ["Branches", "Long ears"]),
        ('tree', "Branches", ["Claws", "Wheels"]),
        ('flower', "Petals", ["Feathers", "A shell"]),
        ('cat', "Whiskers", ["Petals", "Fins"]),
        ('bike', "Wheels", ["Roots", "Feathers"]),
        ('snail', "A shell", ["Wheels", "Wings"]),
        ('rabbit', "Long ears", ["A beak", "Branches"]),
        ('duck', "A beak", ["Whiskers", "Petals"])]
for n, ((thing, right, wrongs), place) in enumerate(zip(MAIN, places(len(MAIN), 3, 41)), 1):
    main(f'c-main-{n}', thing, right, wrongs if n % 2 else wrongs[::-1], place, 'pool:main-parts')

# Each child's picture is told as a list of four things with the same punctuation. Two shapes alternate so that how
# often a part is repeated in another child's list tells nothing:
#  - one feature disputed: all three lists share three parts and differ only in the fourth (the real part, a part the
#    thing does not have, or "no" part). Every list has three repeated parts and one part told only once.
#  - one pretend part shared: both wrong lists have the same pretend part in different places, each in place of a
#    different real part. Every list then has all four parts repeated in another list.
# The disputed place, the child told first, second or third, and the lengths of the parts all rotate.
BEST = [('crab', 'Kai', ["Lulu's crab has a round shell, two feathery wings, eight legs and two eyes.", "Kai's crab has a round shell, two claws, eight legs and two eyes.", "Ben's crab has a round shell, no claws, eight legs and two eyes."],
         "A real crab has a shell, claws, legs and eyes. It has no wings, and a crab with no claws is missing a main part."),
        ('tree', 'Lulu', ["Lulu's tree has a thick trunk, brown bark, long branches and green leaves.", "Kai's tree has a thick trunk, brown bark, long branches and four wheels.", "Ben's tree has a thick trunk, four wheels, long branches and green leaves."],
         "A real tree has a trunk, bark, branches and leaves. It has no wheels. Kai's tree is missing its leaves and Ben's is missing its bark."),
        ('bird', 'Ben', ["Kai's bird has two wings, a beak, a curly horn and a tail.", "Lulu's bird has two wings, a beak, no legs and a tail.", "Ben's bird has two wings, a beak, two thin legs and a tail."],
         "A real bird has wings, a beak, legs and a tail. A bird has no horn, and a bird with no legs is missing a main part."),
        ('flower', 'Lulu', ["Kai's flower has red petals, a smiling face, a green stem and two leaves.", "Ben's flower has red petals, a yellow middle, a green stem and a smiling face.", "Lulu's flower has red petals, a yellow middle, a green stem and two leaves."],
         "A real flower has petals, a middle, a stem and leaves. It has no face. Kai's flower is missing its middle and Ben's is missing its leaves."),
        ('fish', 'Ben', ["Lulu's fish has four legs, a tail, an eye and a mouth.", "Ben's fish has fins, a tail, an eye and a mouth.", "Kai's fish has no fins, a tail, an eye and a mouth."],
         "A real fish has fins, a tail, eyes and a mouth. It has no legs, and a fish with no fins is missing a main part."),
        ('snail', 'Kai', ["Kai's snail has a curly shell, a soft body, a flat foot and two feelers.", "Lulu's snail has a curly shell, a soft body, two wings and two feelers.", "Ben's snail has two wings, a soft body, a flat foot and two feelers."],
         "A real snail has a shell, a soft body, a foot and feelers. It has no wings. Lulu's snail is missing its foot and Ben's is missing its shell."),
        ('wagon', 'Ben', ["Ben's wagon has a deep box, red sides, a long handle and four round wheels.", "Kai's wagon has a deep box, red sides, a long handle and two fins.", "Lulu's wagon has a deep box, red sides, a long handle and no wheels."],
         "A real wagon has a box with sides, a handle and wheels. It has no fins, and a wagon with no wheels is missing a main part."),
        ('butterfly', 'Kai', ["Ben's butterfly has four wings, long roots, six legs and two feelers.", "Lulu's butterfly has four wings, a thin body, long roots and two feelers.", "Kai's butterfly has four wings, a thin body, six legs and two feelers."],
         "A real butterfly has wings, a body, legs and feelers. It has no roots. Ben's butterfly is missing its body and Lulu's is missing its legs."),
        ('rabbit', 'Lulu', ["Ben's rabbit has no ears, four legs, a pink nose and a short tail.", "Lulu's rabbit has long ears, four legs, a pink nose and a short tail.", "Kai's rabbit has a beak, four legs, a pink nose and a short tail."],
         "A real rabbit has long ears, legs, a nose and a short tail. It has no beak, and a rabbit with no ears is missing a main part.")]
for n, ((thing, name, told, why), place) in enumerate(zip(BEST, places(len(BEST), 3, 42)), 1):
    best(f'c-best-{n}', thing, told, name, place, f"{name}'s picture shows the main parts. {why}", 'pool:whose-picture-is-true')

# Three sets of three choices. Each choice in a set is right for one question of the set, so the choices alone do not
# give the answer.
SET_A = ["Look at it closely", "Add a label", "Hold the picture next to the real thing"]
SET_B = ["Look at the real thing again", "Draw its big shape", "Use the color she sees"]
SET_C = ["Add the part to her picture", "Take the part out of her picture", "Leave her picture as it is"]
HOW = [("Marina wants to draw a starfish. She has not looked at it yet. What should she do first?", SET_A, 0, "You look closely first, so you can draw what you see."),
       ("Marina wants her friends to know which part of her drawing is the fin. What should she do?", SET_A, 1, "A label tells the name of a part."),
       ("Marina has finished her drawing of a shell. How can she check it?", SET_A, 2, "Looking at the real thing and the picture side by side shows what is missing."),
       ("Marina is drawing a gull. She forgets what its feet look like. What should she do?", SET_B, 0, "Looking again shows her what the feet really look like."),
       ("Marina has looked closely at a crab. She picks up her pencil. What should she do first?", SET_B, 1, "Draw the big shape first, then add the main parts."),
       ("Marina is coloring her picture of a leaf. The leaf is green, but she likes purple best. What should she do?", SET_B, 2, "A science picture uses the colors you see."),
       ("Marina's picture of a tree has a trunk and branches. She looks at the tree again and sees leaves. What should she do?", SET_C, 0, "Leaves are a main part of the tree she sees, so they belong in the picture."),
       ("Marina's picture of a fish has a crown on its head. She looks at the fish again. It has no crown. What should she do?", SET_C, 1, "A science picture shows only what is really there."),
       ("Marina's picture of a snail has a shell, a body and two feelers. She looks at the snail again. Those are all the main parts, and nothing extra is in her picture. What should she do?", SET_C, 2, "The picture shows the main parts she sees and nothing extra, so it is done.")]
for n, ((prompt, choices, k, why), place) in enumerate(zip(HOW, places(len(HOW), 3, 43)), 1):
    wrongs = [c for c in choices if c != choices[k]]
    how(f'c-how-{n}', prompt, choices[k], wrongs if n % 2 else wrongs[::-1], place, why, 'pool:how-to-draw-what-you-see')
L.check({"main-parts": 3, "whose-picture-is-true": 3, "how-to-draw-what-you-see": 2}, {"main-parts": 1, "whose-picture-is-true": 1, "how-to-draw-what-you-see": 2},
        ['main-parts', 'whose-picture-is-true', 'how-to-draw-what-you-see'])

NOTES = {
    "estimatedTimeMinutes": "20 to 25 minutes, in one or two short sittings, with about 10 minutes of drawing",
    "howToIntroduce": [
        "Read every part of this lesson aloud. Your child is not expected to read it alone.",
        "You need blank paper, a pencil or crayons, and one real thing with at least three clear parts your child can see or feel: a shoe, a toy car, a cup with a handle or a leaf with its stem.",
        "Before drawing, ask your child to point to the parts of the real thing and name them. Give the name for any part your child does not know.",
        "Coach with \"Look again\". Do not draw for your child and do not fix the picture. A wobbly picture with the real parts is a good science picture.",
        "If your child adds a face, a rainbow or a hat, say that it is a fine pretend picture, and ask for one more that shows only what is there.",
        "The questions on the screen cannot see the drawing. \"Apply and explain\" is where you see it. The app keeps what is typed and does not mark it. Tick each line of the answer key as you see it, and keep the drawing.",
        "A child who cannot hold a pencil can build the picture from cut paper shapes or tell you where to draw each part. Draw just what your child tells you. Do not choose the parts or correct them. A child who is blind or has low vision finds the parts by touch.",
        "The science notebook in the extension starts a habit used in later lessons: a short picture record with the day written on it.",
    ],
    "commonMisconceptions": [
        {"misconception": "Drawing from memory or imagination and not looking at the thing.", "coachingPrompt": "Look at the real one. What do you see at the top? Now draw that."},
        {"misconception": "Adding pretend parts such as faces and hats.", "coachingPrompt": "Does the real shoe have a face? This picture shows only what is there."},
        {"misconception": "Leaving out a main part.", "coachingPrompt": "Point to the laces on the real shoe. Now find them in your picture."},
        {"misconception": "Thinking the picture is no good because it is not neat.", "coachingPrompt": "I can find the wheels, the seat and the handlebars. That is what a science picture needs."},
    ],
    "checkCoverage": [
        "Each mastery check has 8 questions. Your child passes with no more than 2 wrong. Read each question and its choices aloud.",
        "Three questions name a thing Marina draws and ask which of three parts is one of its main parts. The other two are parts of other things.",
        "Three questions tell what three children drew and ask whose picture shows what the thing really looks like. Each picture is told as a list of four things. A wrong picture has a part the real thing does not have, or is missing a main part. Your child has to listen to every part.",
        "Two questions ask what to do when you draw what you see. All three choices are good things to do at some time, so your child has to think about which one fits.",
        "The check shows that your child knows what belongs in a science picture. It cannot see a drawing. Observing a real thing and drawing its main parts is for you to see in \"Apply and explain\".",
    ],
}

if __name__ == '__main__':
    print(L.write(sys.argv[1], NOTES, None))
