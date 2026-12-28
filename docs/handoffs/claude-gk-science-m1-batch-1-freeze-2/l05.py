"""Kindergarten Science M1-L05, SC.K.P.8.1: python3 l05.py <candidate root>."""
import sys
from gksci import Lesson, places, put

L = Lesson(1, 5, "Sort the Shore Finds: Size, Shape, Color, Hot or Cold, Heavy or Light, and Texture",
           {"skill": 'gk.science.p.sort_by_properties', "standard": 'SC.K.P.8.1', "prerequisites": ['SC.K.N.1.2']})

L.text('goal', 'g-world', "Marina's pail is full of shore finds: shells, rocks, sticks and sea glass. What a jumble! Marina makes piles. Big ones here, little ones there. Then she mixes them up and makes new piles: rough ones here, smooth ones there. Marina is sorting.")
L.text('goal', 'g-goal', "Goal: I can sort things by size, shape, color, hot or cold, heavy or light, and how they feel.")
L.items('goal', 'g-before', ["You can observe a thing with your senses and say what you notice.", "Have eight to ten safe things to sort, such as blocks, spoons, socks, lids, toys and rocks.", "A grown-up reads this lesson aloud with you."])
L.word('g-word1', 'Sort', "To put things into groups that are alike in some way.")
L.word('g-word2', 'Property', "Something you can observe about a thing, such as its color, its size or how it feels.")
L.word('g-word3', 'Texture', "How a thing feels when you touch it: rough, smooth, bumpy or soft.")
L.word('g-word4', 'Weight', "How heavy or light a thing is.")

L.text('teach', 't-head', "Six Ways to Sort")
L.items('teach', 't-chart', [
    "Size: big or little, long or short. Use your eyes.",
    "Shape: round, square, flat, pointy. Use your eyes and hands.",
    "Color: red, blue, green, yellow and more. Use your eyes.",
    "Hot or cold: warm, cool, icy. Use your skin, and only when a grown-up says it is safe.",
    "Heavy or light: hard to lift or easy to lift. Use your hands.",
    "Texture: rough, smooth, bumpy, soft. Use your skin.",
])
L.text('teach', 't-idea1', "1. A property is something you can observe about a thing. Size, shape, color, hot or cold, heavy or light, and texture are properties.")
L.text('teach', 't-idea2', "2. To sort, pick one property. Put things that are alike in that property in the same group.")
L.text('teach', 't-idea3', "3. Say your sorting rule out loud: \"These are all red. These are all blue.\" Then other people know how you sorted.")
L.text('teach', 't-idea4', "4. Your senses tell you the property. Eyes tell you color, size and shape. Skin tells you texture, and warm or cold. Lifting tells you heavy or light.")
L.text('teach', 't-idea5', "5. The same things can be sorted in more than one way. Sort the shells by color. Mix them up. Then sort them by size.")
L.text('teach', 't-idea6', "6. Big does not always mean heavy. A big balloon is light. A small rock can be heavy. Lift it to find out.")
L.text('teach', 't-idea7', "7. Stay safe. Never touch a thing to see if it is hot. A stove, an iron and a hot pan can burn you. A grown-up will tell you what is safe to feel.")

L.text('worked', 'w1-intro', "Worked Example 1: Marina puts the red sea glass in one pile and the green sea glass in another. How did she sort?")
L.step('w1-s1', "What is not the same about the two piles? One is red and one is green.")
L.step('w1-s2', "Red and green are colors. She sorted by color.")
L.text('worked', 'w2-intro', "Worked Example 2: Marina makes a group of cold things. Which belongs in it: an ice cube, a campfire or warm toast?")
L.step('w2-s1', "A campfire is hot. Toast is warm.")
L.step('w2-s2', "An ice cube is cold. It belongs in the group.")
L.text('worked', 'w3-intro', "Worked Example 3: A feather, a leaf and a cotton ball. How are they alike?")
L.step('w3-s1', "Think about lifting each one. Is it hard or easy?")
L.step('w3-s2', "Each one is very easy to lift. They are all light.")

BY = {'size': "By size", 'shape': "By shape", 'color': "By color", 'temp': "By hot or cold", 'weight': "By heavy or light", 'texture': "By texture"}
SAY = {'size': "size", 'shape': "shape", 'color': "color", 'temp': "hot or cold", 'weight': "heavy or light", 'texture': "texture, which is how things feel"}


def prop(id, story, words, right, others, place, where, **more):
    L.one(id, f"{story} How did Marina sort?", put(BY[right], [BY[o] for o in others], place), place,
          f"{words} tell about {SAY[right]}. She sorted {BY[right].lower()}.", where, **more)


def belongs(id, group, right, wrongs, place, why, where, **more):
    L.one(id, f"Marina makes a group of {group}. Which one belongs in the group?", put(right, wrongs, place), place, why, where, **more)


def alike(id, things, right, wrongs, place, why, where, **more):
    L.one(id, f"{things}. How are they alike?", put(f"They are all {right}", [f"They are all {w}" for w in wrongs], place), place, why, where, **more)


prop('gp1', "Marina puts the round buttons in one cup and the square buttons in another.", "Round and square", 'shape', ['color', 'temp'], 2, 'guided', hint="Round and square. What do those words tell about?")
belongs('gp2', "heavy things", "A brick", ["A feather", "A paper cup"], 3, "A brick is hard to lift, so it is heavy. A feather and a paper cup are light.", 'guided', hint="Which one is hard to lift?")
alike('gp3', "A lemon, a ripe banana and a stick of butter", "yellow", ["cold", "square"], 1, "A lemon, a ripe banana and a stick of butter are all yellow. That is their color.", 'guided', hint="Think about what color each one is.")

prop('ip1', "Marina puts the long sticks in one pile and the short sticks in another.", "Long and short", 'size', ['texture', 'color'], 1, 'independent')
prop('ip2', "Marina puts the scratchy rocks in one pail and the slick rocks in another.", "Scratchy and slick", 'texture', ['size', 'weight'], 3, 'independent')
prop('ip3', "Marina puts the icy drinks on one tray and the steaming drinks on another.", "Icy and steaming", 'temp', ['shape', 'size'], 2, 'independent')
belongs('ip4', "round things", "An orange", ["A box", "A book"], 2, "An orange is round. A box and a book have flat sides and corners.", 'independent')
belongs('ip5', "smooth things", "A glass marble", ["A pine cone", "A scrub brush"], 1, "A glass marble feels smooth. A pine cone and a scrub brush feel rough.", 'independent')
alike('ip6', "A snowball, an ice pop and a glass of ice water", "cold", ["heavy", "rough"], 3, "A snowball, an ice pop and ice water are all cold.", 'independent')
alike('ip7', "A bus, a house and an elephant", "big", ["soft", "blue"], 2, "A bus, a house and an elephant are all big. That is their size.", 'independent')
L.one('ip8', "Marina sorted her shells by color. Can she sort the same shells again in a new way?", ["Yes. She can mix them up and sort by size", "No. Things can be sorted only one time", "No. Shells have only a color"], 1,
      "The same things can be sorted in more than one way. Shells also have a size, a shape and a texture.", 'independent')

L.written('ae1', "A grown-up gives you eight to ten safe things. Sort them into groups by one property. Tell a grown-up your sorting rule. Now mix them up. Sort them again by a different property and tell the new rule. On a screen, a grown-up may type for you. On the printed page, a grown-up may write your words on the lines.",
          ["Sorts real things into groups by one property: size, shape, color, heavy or light, or texture.", "Every thing in a group is alike in that property. One or two slips, fixed when asked \"Does this one belong?\", are fine.",
           "Says the rule, such as \"These are rough. These are smooth.\"", "Sorts the same things again by a different property and says the new rule. Write down the two rules your child used.",
           "Uses the right sense: looks for color, size and shape, feels for texture, lifts for heavy or light."],
          "First I sorted by color. These are red and these are not red. Then I sorted by how they feel. These are soft. These are hard.", 'apply')
L.written('ext1', "A grown-up gives you three cups: one with cold water, one with warm water that is safe to touch, and one with water from the room. Feel the outside of each cup. Put them in order from coldest to warmest. Then a grown-up gives you two safe things to lift, one heavy and one light. Lift each one. Tell a grown-up which is heavy and which is light. On a screen, a grown-up may type for you. On the printed page, a grown-up may write your words on the lines.",
          ["Feels only the cups the grown-up gave, and puts them in order from coldest to warmest.", "Lifts the two things the grown-up gave, and says which is heavy and which is light.", "Uses the words cold, warm, heavy and light."],
          "This cup is the coldest. This one is in the middle. This one is the warmest. My book is heavy. My sock is light.", 'extension')

# Each property is the answer two times and is offered six times. The property's own name is not in the story.
PROP = [("Marina puts the big shells in one pile and the little shells in another.", "Big and little", 'size', ['shape', 'temp']),
        ("Marina puts the round stones in one pile and the pointy stones in another.", "Round and pointy", 'shape', ['weight', 'color']),
        ("Marina puts the red pails in one row and the blue pails in another.", "Red and blue", 'color', ['texture', 'size']),
        ("Marina puts the rocks warmed by the Sun in one pile and the chilly rocks from the water in another.", "Warm and chilly", 'temp', ['color', 'weight']),
        ("Marina lifts each rock. The ones that are hard to lift go on the left. The ones that are easy to lift go on the right.", "Hard to lift and easy to lift", 'weight', ['shape', 'texture']),
        ("Marina puts the rough shells in one pile and the smooth shells in another.", "Rough and smooth", 'texture', ['temp', 'size']),
        ("Marina puts the tall sand castles on one side and the short ones on the other.", "Tall and short", 'size', ['weight', 'color']),
        ("Marina puts the flat crackers on one plate and the ball-like crackers on another.", "Flat and ball-like", 'shape', ['texture', 'temp']),
        ("Marina puts the green sea glass in one cup and the brown sea glass in another.", "Green and brown", 'color', ['shape', 'weight']),
        ("Marina puts the frozen treats in one box and the treats just out of the oven in another.", "Frozen and just out of the oven", 'temp', ['size', 'texture']),
        ("Marina holds two things at a time. The one that pulls her flipper down goes in the wagon. The one that feels like almost nothing goes in the pail.", "Pulling down and feeling like almost nothing", 'weight', ['temp', 'shape']),
        ("Marina puts the bumpy starfish in one bin and the silky ribbons of seaweed in another.", "Bumpy and silky", 'texture', ['color', 'size'])]
for n, ((story, words, right, others), place) in enumerate(zip(PROP, places(len(PROP), 3, 51)), 1):
    prop(f'c-prop-{n}', story, words, right, others, place, 'pool:how-did-she-sort')

# Most things are the right answer in one question and a wrong answer in another.
BELONG = [("heavy things", "A big rock", ["A feather", "An ant"], "A big rock is hard to lift, so it is heavy."),
          ("light things", "A feather", ["A bus", "A big rock"], "A feather is very easy to lift, so it is light."),
          ("round things", "A ball", ["A book", "A box"], "A ball is round. A book and a box have flat sides and corners."),
          ("long, thin things", "A pencil", ["A ball", "A plate"], "A pencil is long and thin. A ball and a plate are round."),
          ("cold things", "An ice cube", ["Soup from the stove", "A campfire"], "An ice cube is cold. Soup from the stove and a campfire are hot."),
          ("hot things", "Soup from the stove", ["Snow", "An ice cube"], "Soup from the stove is hot. Snow and an ice cube are cold."),
          ("rough things", "Tree bark", ["A mirror", "A glass window"], "Tree bark feels rough. A mirror and a glass window feel smooth."),
          ("smooth things", "A mirror", ["Sandpaper", "Tree bark"], "A mirror feels smooth. Sandpaper and tree bark feel rough."),
          ("red things", "A strawberry", ["A banana", "Snow"], "A strawberry is red. A banana is yellow and snow is white."),
          ("yellow things", "A banana", ["A strawberry", "A blueberry"], "A banana is yellow. A strawberry is red and a blueberry is blue."),
          ("big things", "A bus", ["An ant", "A blueberry"], "A bus is big. An ant and a blueberry are little."),
          ("little things", "An ant", ["A bus", "A whale"], "An ant is little. A bus and a whale are big.")]
for n, ((group, right, wrongs, why), place) in enumerate(zip(BELONG, places(len(BELONG), 3, 52)), 1):
    belongs(f'c-belong-{n}', group, right, wrongs if n % 2 else wrongs[::-1], place, why, 'pool:which-one-belongs')

ALIKE = [("A ball, a marble and an orange", "round", ["heavy", "soft"], "A ball, a marble and an orange are all round. That is their shape."),
         ("An ice cube, a snowman and a frozen pond", "cold", ["red", "rough"], "Ice and snow are cold."),
         ("A paper cup, a tissue and a drinking straw", "light", ["hot", "rough"], "Each one is very easy to lift, so they are all light."),
         ("A ripe strawberry, a ripe tomato and a stop sign", "red", ["little", "cold"], "A ripe strawberry, a ripe tomato and a stop sign are all red. That is their color."),
         ("Tree bark, sandpaper and a pine cone", "rough", ["smooth", "round"], "Bark, sandpaper and a pine cone all feel rough. That is their texture."),
         ("A whale, a bus and a house", "big", ["little", "light"], "A whale, a bus and a house are all big. That is their size."),
         ("A campfire, soup on the stove and a pan in the oven", "hot", ["cold", "soft"], "A campfire, soup on the stove and a pan in the oven are all hot. Never touch them."),
         ("A truck, a piano and a big rock", "heavy", ["red", "smooth"], "A truck, a piano and a big rock are all very hard to lift, so they are heavy."),
         ("A mirror, a glass marble and a window", "smooth", ["rough", "hot"], "Glass feels smooth. That is its texture."),
         ("An ant, a pea and a grain of sand", "little", ["heavy", "big"], "An ant, a pea and a grain of sand are all little. That is their size.")]
for n, ((things, right, wrongs, why), place) in enumerate(zip(ALIKE, places(len(ALIKE), 3, 53)), 1):
    alike(f'c-alike-{n}', things, right, wrongs if n % 2 else wrongs[::-1], place, why, 'pool:how-are-they-alike')
L.check({"how-did-she-sort": 3, "which-one-belongs": 3, "how-are-they-alike": 2}, {"how-did-she-sort": 2, "which-one-belongs": 1, "how-are-they-alike": 1},
        ['how-did-she-sort', 'which-one-belongs', 'how-are-they-alike'])

NOTES = {
    "estimatedTimeMinutes": "20 minutes, in one or two short sittings, with about 10 minutes of hands-on sorting",
    "howToIntroduce": [
        "Read every part of this lesson aloud. Your child is not expected to read it alone.",
        "Gather eight to ten safe things that differ in more than one way: big and little, two or three colors, some rough and some smooth, some heavy and some light. Blocks, spoons, socks, lids, toy cars and clean rocks work well. Avoid anything small enough to swallow.",
        "Sort a few things yourself first and ask, \"Can you guess my rule?\" Then swap.",
        "Teach the word texture as \"how it feels\". Your child may say \"how it feels\" in place of \"texture\" when talking; the check uses the word texture and the lesson teaches it.",
        "Hot or cold: your child feels only what you hand over. For the extension, use cold tap water, room water and warm tap water that you have tested on your own wrist. Never use hot water.",
        "Heavy or light is found by lifting, not by looking. Let your child lift a big light thing (an empty box) and a small heavy thing (a full can).",
        "A child who is blind or has low vision sorts by shape, texture and heavy or light, using safe things to feel and lift.",
        "The questions on the screen cannot see your child sort. \"Apply and explain\" is where you see it. The app keeps what is typed and does not mark it. Tick each line of the answer key as you see or hear it.",
    ],
    "commonMisconceptions": [
        {"misconception": "Thinking big things are always heavy.", "coachingPrompt": "Lift the empty box. Now lift the can. Which one is heavier? Which one is bigger?"},
        {"misconception": "Switching rules partway through a sort.", "coachingPrompt": "Tell me your rule again. Does this one fit the rule?"},
        {"misconception": "Thinking things can be sorted only one way.", "coachingPrompt": "You sorted by color. Mix them up. Can you sort them by how they feel?"},
        {"misconception": "Sorting by what the things are used for, or by which ones they like.", "coachingPrompt": "That is one way to make groups. Now make groups by something your eyes or hands can tell you."},
    ],
    "checkCoverage": [
        "Each mastery check has 8 questions. Your child passes with no more than 2 wrong. Read each question and its choices aloud.",
        "Three questions tell how Marina made two groups and ask which property she sorted by. The story does not use the property's name.",
        "Three questions name a group, such as heavy things, and ask which of three things belongs in it.",
        "Two questions name three things and ask how they are alike.",
        "The question bank covers six properties: size, shape, color, hot or cold, heavy or light, and texture. Each check samples them, so one check may not ask about all six.",
        "The check shows that your child knows the properties and can tell which things share one. It cannot see a real sort. Sorting real things two ways is for you to see in \"Apply and explain\". Note there which two rules your child used.",
    ],
}

if __name__ == '__main__':
    print(L.write(sys.argv[1], NOTES, None))
