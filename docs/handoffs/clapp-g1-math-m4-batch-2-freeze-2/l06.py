"""Grade 1 Math M4-L06, MA.1.GR.1.4: python3 l06.py <candidate root>."""
import sys
from g1math import Lesson, places, put

FLAT = ['triangle', 'square', 'rectangle', 'hexagon', 'semi-circle']
SOLID = ['sphere', 'cube', 'rectangular prism', 'cone', 'cylinder']

L = Lesson(4, 6, 'Shapes Around Lanternkeep: Finding Shapes in Real Things',
           {"skill": 'g1.math.gr.shapes_in_objects', "standard": 'MA.1.GR.1.4', "prerequisites": ['MA.1.GR.1.1'], "habits": ['MA.K12.MTR.7.1']})

L.text('goal', 'g-world', "Rowan walks through the town of Lanternkeep on market day. Everywhere he looks he sees shapes: round fruit, boxes of goods, pointed roofs and tall towers.")
L.text('goal', 'g-goal', "Goal: I can find flat and solid shapes in real things, and name the shape that models each part.")
L.items('goal', 'g-before', ["You can name flat and solid shapes by their parts.", "Walk around your home or look out a window as you work.", "A grown-up reads this lesson aloud with you."])
L.word('g-word1', 'Model', "A shape that has the same form as a real thing. A ball is modeled by a sphere.")
L.word('g-word2', 'Part', "A piece of a bigger object, such as the roof of a house or the top of a box.")

L.text('teach', 't-head', "Rowan's Shape Spotting")
L.items('teach', 't-chart', ["Is the part flat, like a picture or a face, or solid, like something you can hold?",
                             "Flat: count the sides and corners.", "Solid: look for faces, edges, points and curved surfaces.", "Name the shape that fits best."])
L.text('teach', 't-idea1', "1. Whole objects are often solid shapes: a can is a cylinder, a ball is a sphere, a block is a cube, a box is a rectangular prism and a party hat is a cone.")
L.text('teach', 't-idea2', "2. Parts of objects are often flat shapes: the face of a box is a rectangle, the face of a block is a square, a slice of pizza is a triangle.")
L.text('teach', 't-idea3', "3. One object can have many shapes. A house picture can have a triangle roof, a rectangle door and square windows.")
L.text('teach', 't-idea4', "4. Real things are not perfect shapes. We say the shape that models them best.")

L.text('worked', 'w1-intro', "Worked Example 1: Rowan looks at a castle tower.")
L.step('w1-s1', "The tall round part has a flat circle top and bottom and a curved side: a cylinder.")
L.step('w1-s2', "The pointed roof has a circle bottom and a point: a cone.")
L.text('worked', 'w2-intro', "Worked Example 2: Rowan looks at a book lying on a table.")
L.step('w2-s1', "The whole book is a solid with 6 flat faces: a rectangular prism.")
L.step('w2-s2', "The cover is one flat face: a rectangle.")

# Each object is used in one part only: teaching, the worksheet, the checks and the game practice.
L.one('gp1', "A soup can is shaped like which solid shape?", ['sphere', 'cylinder', 'cube'], 2, "A can has two flat circle faces and a curved side: a cylinder.", 'guided',
      hint="It can roll and also stand up.")
L.one('gp2', "Rowan sees a slice of pizza from above. Which flat shape models it?", ['triangle', 'square', 'hexagon'], 1, "A pizza slice has 3 sides: about a triangle.", 'guided',
      hint="Count its corners.")
L.one('gp3', "One game die is shaped like which solid shape?", ['cone', 'sphere', 'cube'], 3, "A game die has 6 square faces: a cube.", 'guided', hint="Are all its faces squares?")
L.one('ip1', "An orange is shaped like which solid shape?", ['sphere', 'cylinder', 'cone'], 1, "An orange is round all over: a sphere.", 'independent')
L.one('ip2', "A door is shaped like which flat shape?", ['triangle', 'rectangle', 'semi-circle'], 2, "A door has 4 square corners, 2 long and 2 short sides: a rectangle.", 'independent')
L.one('ip3', "A party hat is shaped like which solid shape?", ['cube', 'cylinder', 'cone'], 3, "A party hat has a circle bottom and a point: a cone.", 'independent')
L.one('ip4', "A cereal box is shaped like which solid shape?", ['rectangular prism', 'sphere', 'cone'], 1, "A cereal box has 6 rectangle faces: a rectangular prism.", 'independent')
L.one('ip5', "Rowan looks at the roof of a house picture. Which flat shape models it?", ['square', 'triangle', 'hexagon'], 2, "The roof comes to a point with 3 sides: a triangle.", 'independent')
L.one('ip6', "A cell in a honeycomb has 6 straight sides. Which flat shape models it?", ['rectangle', 'triangle', 'hexagon'], 3, "6 straight sides: a hexagon.", 'independent')
L.one('ip7', "A window pane has 4 sides the same length and square corners. Which flat shape models it?", ['square', 'triangle', 'semi-circle'], 1, "4 equal sides and square corners: a square.", 'independent')
L.one('ip8', "A slice of watermelon has one straight side and one curved side. Which flat shape models it?", ['triangle', 'semi-circle', 'square'], 2,
      "One straight side and one curved side: a semi-circle.", 'independent')

L.written('ae1', "Go on a shape hunt at home or outside. Find 3 objects modeled by solid shapes (such as a can, a ball, a box) and 3 parts of objects modeled by flat shapes (such as a door, a tile, a window). For each one, say the object or part and the shape that models it, and give one clue, like \"it has a point\" or \"it has 4 square corners\". On a screen, a grown-up may type for you. On the printed page, list or draw what you found.",
          ["Finds 3 objects and names a solid shape for each correctly.", "Finds 3 parts and names a flat shape for each correctly.",
           "Gives a true clue for each, about faces, sides, corners, points or curves."],
          "Can: cylinder, it rolls and stands up. Ball: sphere, round all over. Tissue box: rectangular prism, 6 faces. Door: rectangle, 4 square corners. Floor tile: square. Pennant flag: triangle, 3 sides.", 'apply')
L.written('ext1', "Pick one object in your home, such as a lamp, a toy or a chair. Name at least two different shapes that model its parts. On a screen, a grown-up may type for you.",
          ["Names an object.", "Names at least two shapes that truly model parts of it."],
          "A lamp: the base is a cylinder and the shade is like a cone with the top cut off. Its switch is a small rectangle.", 'extension')

SOLIDS = [("A basketball", 'sphere'), ("A paper towel roll", 'cylinder'), ("A traffic cone", 'cone'), ("A child's alphabet block", 'cube'),
          ("A chest of drawers", 'rectangular prism'), ("A globe", 'sphere'), ("An ice cream cone", 'cone'), ("A brick", 'rectangular prism'),
          ("A drum", 'cylinder'), ("A sugar cube", 'cube')]
spots = places(len(SOLIDS), 4, 'm4-l06-solids')
for i, ((thing, right), at) in enumerate(zip(SOLIDS, spots), 1):
    order = SOLID[i % 5:] + SOLID[:i % 5]
    # A cube is also a rectangular prism, so that is never a wrong choice for a cube (Chad #3970).
    others = [s for s in order if s != right and not (right == 'cube' and s == 'rectangular prism')][:3]
    L.one(f'c-solid-{i:02d}', f"{thing} is shaped like which solid shape?", put(right, others, at), at, f"{thing} is modeled by a {right}.", 'pool:which-solid')

FLATS = [("A sticky note is as wide as it is tall, with square corners", 'square'), ("A tent seen from the front has sloping sides that meet in a point at the top", 'triangle'),
         ("The cover of a book is longer than it is wide, with square corners", 'rectangle'), ("A nut for a bolt, seen from above, has six corners", 'hexagon'),
         ("A half-moon cookie is a circle cut in half", 'semi-circle'), ("A floor tile is as wide as it is long, with square corners", 'square'),
         ("A flag on a boat has sloping sides that meet in a point", 'triangle'), ("A dollar bill is longer than it is tall, with square corners", 'rectangle'),
         ("A rainbow-shaped rug is half of a round rug", 'semi-circle')]
spots = places(len(FLATS), 4, 'm4-l06-flats')
for i, ((thing, right), at) in enumerate(zip(FLATS, spots), 1):
    order = FLAT[i % 5:] + FLAT[:i % 5]
    # A square is also a rectangle, so that is never a wrong choice for a square (Chad #3970).
    others = [s for s in order if s != right and not (right == 'square' and s == 'rectangle')][:3]
    L.one(f'c-flat-{i:02d}', f"{thing}. Which flat shape models it?", put(right, others, at), at, f"It is modeled by a {right}.", 'pool:which-flat')
L.check({"which-solid": 4, "which-flat": 4}, {"which-solid": 3, "which-flat": 2}, ['which-solid', 'which-flat'])

PLAY = [("A tennis ball is shaped like which solid shape?", 'sphere', ['cube', 'cone'], 'which-solid'),
        ("A can of paint is shaped like which solid shape?", 'cylinder', ['cone', 'sphere'], 'which-solid'),
        ("A funnel is shaped most like which solid shape?", 'cone', ['cube', 'rectangular prism'], 'which-solid'),
        ("A tissue box is shaped like which solid shape?", 'rectangular prism', ['sphere', 'cylinder'], 'which-solid'),
        ("An ice cube is shaped like which solid shape?", 'cube', ['cylinder', 'cone'], 'which-solid'),
        ("A candle shaped like a tube is shaped like which solid shape?", 'cylinder', ['cube', 'sphere'], 'which-solid'),
        ("A slice of toast cut from corner to corner makes two pieces. Which flat shape models each piece?", 'triangle', ['hexagon', 'semi-circle'], 'which-flat'),
        ("A picture frame has 4 square corners, 2 long sides and 2 short sides. Which flat shape models it?", 'rectangle', ['triangle', 'hexagon'], 'which-flat'),
        ("A chess board has 4 equal sides and square corners. Which flat shape models it?", 'square', ['triangle', 'semi-circle'], 'which-flat'),
        ("A slice of an orange cut across the middle and then in half has one straight side and one curved side. Which flat shape models it?", 'semi-circle', ['square', 'rectangle'], 'which-flat'),
        ("A pencil end seen from the end has 6 sides. Which flat shape models it?", 'hexagon', ['triangle', 'square'], 'which-flat'),
        ("A yield sign has 3 straight sides. Which flat shape models it?", 'triangle', ['rectangle', 'hexagon'], 'which-flat')]
spots = places(len(PLAY), 3, 'm4-l06-play')
for n, ((prompt, right, wrongs, pool), at) in enumerate(zip(PLAY, spots), 1):
    L.one(f'play-m4-l06-{n:02d}', prompt, put(right, wrongs, at), at, f"The answer is: {right}.", f'practice:{pool}')

NOTES = {
    "estimatedTimeMinutes": "20 minutes",
    "howToIntroduce": [
        "Read every part of this lesson aloud. Your child is not expected to read it alone.",
        "Go on a shape hunt together: cans, balls, boxes, blocks, cones, doors, tiles and windows.",
        "Ask whether you are looking at a whole object (often a solid shape) or one part or face of it (often a flat shape).",
        "Real things are not perfect shapes. Ask which shape models the object best.",
        "In \"Apply and explain\" your child finds and names shapes in real objects. The app keeps what is typed and does not mark it. Tick each line of the answer key as you see it.",
    ],
    "commonMisconceptions": [
        {"misconception": "Naming a solid object with a flat shape name, such as calling a box a rectangle.", "coachingPrompt": "Can you hold it and turn it around? Then it is a solid shape. What is its face?"},
        {"misconception": "Calling every round thing a circle, including balls and cans.", "coachingPrompt": "Is it flat or solid? A ball is round all over: a sphere."},
        {"misconception": "Confusing a cone and a cylinder.", "coachingPrompt": "Does it come to a point, or does it have two flat ends?"},
    ],
    "checkCoverage": [
        "Each mastery check has 8 questions; your child passes with no more than 2 wrong. Each review check has 5 questions; your child passes with no more than 1 wrong. Read each question aloud.",
        "Half the questions name the solid shape that models a real object. Half name the flat shape that models a real part or face, with clues read aloud.",
        "The worksheet, the checks and any game practice use different objects.",
        "The shape hunt is in \"Apply and explain\" and is for you to watch.",
    ],
}

if __name__ == '__main__':
    print(L.write(sys.argv[1], NOTES, None))
