"""Grade 1 Math M4-L03, MA.1.GR.1.1: python3 l03.py <candidate root>."""
import sys
from g1math import Lesson, places, put

FLAT = ['triangle', 'square', 'rectangle', 'hexagon', 'circle', 'semi-circle']
SOLID = ['cube', 'rectangular prism', 'sphere', 'cone', 'cylinder']

L = Lesson(4, 3, 'Castle Shape Sort: Flat and Solid Shapes by Their Parts',
           {"skill": 'g1.math.gr.sort_figures', "standard": 'MA.1.GR.1.1', "prerequisites": [], "habits": ['MA.K12.MTR.2.1']})

L.text('goal', 'g-world', "Rowan's storeroom is a jumble of building blocks: flat tiles and solid blocks of every shape and size. To sort them, Rowan looks at each shape's parts: its sides, corners, faces and edges.")
L.text('goal', 'g-goal', "Goal: I can name, compare and sort flat and solid shapes by their parts, whatever their size or which way they are turned.")
L.items('goal', 'g-before', ["You know the names of some flat and solid shapes.", "Have a few blocks, boxes, cans or balls nearby if you can.", "A grown-up reads this lesson aloud with you."])
L.word('g-word1', 'Side', "A straight or curved line that is part of the outside of a flat shape.")
L.word('g-word2', 'Vertex', "A corner, where two sides or edges meet. More than one are called vertices.")
L.word('g-word3', 'Face', "A flat surface of a solid shape.")
L.word('g-word4', 'Edge', "Where two faces of a solid shape meet.")
L.word('g-word5', 'Closed', "A flat shape is closed when its sides all join up with no gaps.")

L.text('teach', 't-head', "Rowan's Shape Parts")
L.items('teach', 't-chart', ["Triangle: 3 straight sides, 3 vertices.", "Square: 4 straight sides all the same length, 4 square corners.",
                             "Rectangle: 4 straight sides, 4 square corners; the opposite sides match.", "Hexagon: 6 straight sides, 6 vertices.",
                             "Circle: one curved side, no vertices. Semi-circle: half a circle, with one straight side and one curved side.",
                             "Cube: 6 square faces, 12 edges, 8 vertices. Rectangular prism: 6 rectangle faces, 12 edges, 8 vertices.",
                             "Sphere: round like a ball, no flat faces. Cone: 1 circle face and 1 point. Cylinder: 2 circle faces and a curved side."])
L.text('teach', 't-idea1', "1. Size and turning do not change a shape. A huge triangle and a tiny triangle are both triangles. A square turned on its corner is still a square.")
L.text('teach', 't-idea2', "2. Look for what a shape must have. A triangle must be closed and have 3 straight sides. A shape with 3 sides where one side is curved is not a triangle.")
L.text('teach', 't-idea3', "3. A square is a special rectangle: it has 4 square corners, and all its sides are the same length.")
L.text('teach', 't-idea4', "4. Solid shapes with a curved surface can roll: spheres, cones and cylinders. Solid shapes with only flat faces slide: cubes and rectangular prisms.")
L.text('teach', 't-idea5', "5. Sort flat shapes with flat shapes and solid shapes with solid shapes.")

L.text('worked', 'w1-intro', "Worked Example 1: Rowan finds a tile with 3 straight sides that all join up. One side is much longer than the others.")
L.step('w1-s1', "It is closed and has 3 straight sides and 3 vertices.")
L.step('w1-s2', "Side lengths do not matter. It is a triangle.")
L.text('worked', 'w2-intro', "Worked Example 2: Rowan finds a block shaped like a soup can.")
L.step('w2-s1', "It has 2 flat faces that are circles and a curved side. It can roll and it can stand up.")
L.step('w2-s2', "It is a cylinder.")

# Each shape fact is used in one part only. Worksheet: the triangle, the cube's faces, the sphere, closed shapes, size and
# turning. Checks: the square, rectangle, hexagon, circle and semi-circle, the cube's edges and vertices, the prism's faces,
# the cone and the cylinder. Game practice: the triangle's sides, the prism's edges and vertices, the cylinder's vertices,
# the sphere, rolling and stacking, and comparing.
L.number('gp1', "How many straight sides does a triangle have?", 3, "A triangle has 3 straight sides.", 'guided', hint="Tri means three.")
L.number('gp2', "How many faces does a cube have?", 6, "A cube has 6 square faces: top, bottom and 4 around the sides.", 'guided', hint="Count top, bottom, front, back, left and right.")
L.one('gp3', "Which solid shape is round like a ball and has no flat faces?", ['cube', 'sphere', 'cone'], 2, "A sphere is round like a ball with no flat faces.", 'guided',
      hint="Which one can roll in every direction?")
L.number('ip1', "How many vertices does a triangle have?", 3, "A triangle has 3 vertices, one where each pair of sides meets.", 'independent')
L.one('ip2', "A shape has 3 straight sides, but they do not all join up, so there is a gap. Is it a triangle?",
      ['Yes, it has 3 sides', 'No, a triangle must be closed'], 2, "A triangle must be closed, with no gaps.", 'independent')
L.one('ip3', "A square is turned so it stands on one corner. What shape is it now?", ['a square', 'a triangle', 'a hexagon'], 1,
      "Turning does not change the shape. It is still a square.", 'independent')
L.one('ip4', "Rowan has a very big triangle and a very small triangle. Are they both triangles?",
      ['No, only the big one', 'Yes, size does not change the shape', 'No, only the small one'], 2, "Size does not change the shape: both are triangles.", 'independent')
L.one('ip5', "Which word tells about a sphere?", ['It can roll', 'It has 6 flat faces', 'It has square corners'], 1, "A sphere is round, so it can roll.", 'independent')
L.one('ip6', "Which shape is closed?", ['a C shape with a gap', 'a triangle', 'a single line'], 2, "A triangle's sides all join up, so it is closed.", 'independent')
L.one('ip7', "Rowan sorts flat shapes. Which one goes in the group with 3 sides?", ['triangle', 'circle', 'square'], 1, "A triangle has 3 sides.", 'independent')
L.one('ip8', "Rowan sorts solid shapes. Which one goes with the shapes that roll?", ['cube', 'rectangular prism', 'sphere'], 3, "A sphere is round, so it rolls.", 'independent')

L.written('ae1', "Find flat and solid shapes at home: draw or cut out flat shapes, and gather things like a box, a ball, a can and a block. First sort the flat shapes into groups by how many sides they have. Then sort the solid shapes into things that roll and things that do not. For one flat and one solid shape, tell its name and count its parts out loud: sides and vertices, or faces, edges and vertices. On a screen, a grown-up may type for you. On the printed page, write your groups.",
          ["Keeps flat and solid shapes in separate sorts.", "Sorts flat shapes by number of sides correctly.",
           "Sorts solid shapes into rolls and does not roll correctly.", "Names one flat and one solid shape and counts their parts correctly."],
          "3 sides: two triangles. 4 sides: a square and a rectangle. Roll: ball, can. Don't roll: box, block. A box is a rectangular prism: 6 faces, 12 edges, 8 vertices.", 'apply')
L.written('ext1', "Rowan says every rectangle is a square. Is he right? Tell how you know. On a screen, a grown-up may type for you.",
          ["Says no.", "Explains that a rectangle can have two long sides and two short sides, but a square's sides are all the same length."],
          "No. A rectangle can have 2 long and 2 short sides. A square must have all 4 sides the same length.", 'extension')

PARTS = [("How many straight sides does a square have?", 4, "A square has 4 straight sides, all the same length."),
         ("How many sides does a hexagon have?", 6, "A hexagon has 6 straight sides."),
         ("How many vertices does a hexagon have?", 6, "A hexagon has 6 vertices."),
         ("How many vertices does a circle have?", 0, "A circle has one curved side and no vertices."),
         ("How many straight sides does a semi-circle have?", 1, "A semi-circle has 1 straight side and 1 curved side."),
         ("How many square corners does a rectangle have?", 4, "A rectangle has 4 square corners."),
         ("How many edges does a cube have?", 12, "A cube has 12 edges: 4 on top, 4 on the bottom and 4 going up the sides."),
         ("How many vertices does a cube have?", 8, "A cube has 8 vertices: 4 on top and 4 on the bottom."),
         ("How many faces does a rectangular prism have?", 6, "A rectangular prism has 6 faces."),
         ("How many flat faces does a cylinder have?", 2, "A cylinder has 2 flat faces, both circles."),
         ("How many flat faces does a cone have?", 1, "A cone has 1 flat face, a circle.")]
for i, (prompt, ans, why) in enumerate(PARTS, 1):
    L.number(f'c-parts-{i:02d}', prompt, ans, why, 'pool:count-parts')

WHICH = [("Which flat shape has 6 straight sides?", 'hexagon', ['rectangle', 'triangle']),
         ("Which flat shape has 4 straight sides that are all the same length and 4 square corners?", 'square', ['hexagon', 'circle']),
         ("Which flat shape has 4 square corners, 2 long sides and 2 short sides?", 'rectangle', ['square', 'triangle']),
         ("Which flat shape has no straight sides and no vertices?", 'circle', ['semi-circle', 'square']),
         ("Which flat shape has one straight side and one curved side?", 'semi-circle', ['circle', 'rectangle']),
         ("Which solid shape has 2 flat faces that are circles and a curved side?", 'cylinder', ['cone', 'cube']),
         ("Which solid shape has 1 flat face that is a circle and 1 point?", 'cone', ['cylinder', 'sphere']),
         ("Which solid shape has 12 edges and faces that are all the same size squares?", 'cube', ['sphere', 'cone']),
         ("Which solid shape has 6 faces that are rectangles and not all squares?", 'rectangular prism', ['cube', 'cylinder']),
         ("A shape has 6 sides, but one of them is curved. Is it a hexagon?", 'No, a hexagon has 6 straight sides', ['Yes, it has 6 sides', 'Yes, if it is big'])]
spots = places(len(WHICH), 3, 'm4-l03-which')
for i, ((prompt, right, wrongs), at) in enumerate(zip(WHICH, spots), 1):
    L.one(f'c-which-{i:02d}', prompt, put(right, wrongs, at), at, f"The answer is: {right}.", 'pool:which-shape')
L.check({"count-parts": 4, "which-shape": 4}, {"count-parts": 2, "which-shape": 3}, ['count-parts', 'which-shape'])

PLAY = [("How many sides does a triangle have?", '3', ['4', '6'], 'count-parts'), ("How many flat faces does a sphere have?", '0', ['1', '2'], 'count-parts'),
        ("How many vertices does a cylinder have?", '0', ['1', '2'], 'count-parts'), ("How many edges does a rectangular prism have?", '12', ['6', '8'], 'count-parts'),
        ("How many vertices does a rectangular prism have?", '8', ['6', '12'], 'count-parts'), ("Which has more sides, a rectangle or a triangle?", 'rectangle', ['triangle', 'They have the same'], 'count-parts'),
        ("Which solid shape can roll and can also be stacked?", 'cylinder', ['sphere', 'cube'], 'which-shape'),
        ("Which word tells about every side of a square?", 'the same length', ['curved', 'open'], 'which-shape'),
        ("Which flat shape has 3 vertices?", 'triangle', ['square', 'circle'], 'which-shape'),
        ("Which solid shape is shaped like a ball?", 'sphere', ['cube', 'cylinder'], 'which-shape'),
        ("Which solid shape slides but does not roll?", 'cube', ['sphere', 'cone'], 'which-shape'),
        ("A rectangle is turned on its side. What shape is it now?", 'a rectangle', ['a square', 'a hexagon'], 'which-shape')]
spots = places(len(PLAY), 3, 'm4-l03-play')
for n, ((prompt, right, wrongs, pool), at) in enumerate(zip(PLAY, spots), 1):
    L.one(f'play-m4-l03-{n:02d}', prompt, put(right, wrongs, at), at, f"The answer is: {right}.", f'practice:{pool}')

NOTES = {
    "estimatedTimeMinutes": "20 to 25 minutes",
    "howToIntroduce": [
        "Read every part of this lesson aloud. Your child is not expected to read it alone.",
        "Use real things: a cereal box (rectangular prism), a dice or block (cube), a ball (sphere), a can (cylinder), a party hat or ice cream cone (cone). Count faces, edges and vertices together.",
        "Draw flat shapes in different sizes and turned different ways. Ask: is it still a triangle? How do you know?",
        "Show non-examples: a triangle with a gap, or with a curved side, is not a triangle.",
        "Keep flat shapes and solid shapes in separate sorts.",
        "In \"Apply and explain\" your child sorts flat and solid shapes and counts their parts. The app keeps what is typed and does not mark it. Tick each line of the answer key as you see it.",
    ],
    "commonMisconceptions": [
        {"misconception": "Thinking a turned square is a diamond and not a square.", "coachingPrompt": "Count its sides and check its corners. Did turning it change them?"},
        {"misconception": "Naming a shape by its size or color instead of its parts.", "coachingPrompt": "How many sides? Are they straight? Is it closed?"},
        {"misconception": "Calling every four-sided shape a square.", "coachingPrompt": "Are all four sides the same length? Are the corners square?"},
    ],
    "checkCoverage": [
        "Each mastery check has 8 questions; your child passes with no more than 2 wrong. Each review check has 5 questions; your child passes with no more than 1 wrong. Read each question aloud.",
        "Half the questions count the sides, vertices, faces or edges of a named shape. Half name the shape that has the parts described, with flat and solid shapes asked about separately.",
        "The worksheet covers the triangle, the cube's faces, the sphere and closed shapes. The checks use other shapes and parts.",
        "Sorting real shapes and counting their parts is in \"Apply and explain\" and is for you to watch.",
    ],
}

if __name__ == '__main__':
    print(L.write(sys.argv[1], NOTES, None))
