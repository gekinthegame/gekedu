"""Grade 1 Math M4-L05, MA.1.GR.1.3: python3 l05.py <candidate root>."""
import sys
from g1math import Lesson, places, put

L = Lesson(4, 5, 'Tile and Tower Builder: Putting Shapes Together and Taking Them Apart',
           {"skill": 'g1.math.gr.compose_decompose', "standard": 'MA.1.GR.1.3', "prerequisites": ['MA.1.GR.1.1'], "habits": ['MA.K12.MTR.2.1']})

L.text('goal', 'g-world', "Rowan builds floors from flat tiles and towers from solid blocks. Small shapes fit together to make bigger shapes, and big shapes can be broken into smaller ones, just like numbers.")
L.text('goal', 'g-goal', "Goal: I can put flat shapes together to make a new shape, take a shape apart into smaller shapes, and do the same with solid blocks, with no gaps or overlaps.")
L.items('goal', 'g-before', ["You know the names of flat and solid shapes.", "Have pattern blocks, paper shapes or building blocks nearby if you can.", "A grown-up reads this lesson aloud with you."])
L.word('g-word1', 'Compose', "Put shapes together to make a new shape.")
L.word('g-word2', 'Decompose', "Take a shape apart into smaller shapes.")
L.word('g-word3', 'No gaps or overlaps', "The shapes touch edge to edge, with no empty spaces between them and none on top of another.")

L.text('teach', 't-head', "Rowan's Building Rules")
L.items('teach', 't-chart', ["Fit shapes edge to edge.", "Leave no gaps and do not overlap.", "Count the small shapes that make the big one.",
                             "Build flat shapes with flat tiles and solid shapes with solid blocks."])
L.text('teach', 't-idea1', "1. Pattern-block shapes fit together: 6 triangles make a hexagon, 3 triangles make a trapezoid, and 2 trapezoids make a hexagon.")
L.text('teach', 't-idea2', "2. Shapes can make pictures: a semi-circle on top of a triangle looks like an ice cream cone.")
L.text('teach', 't-idea3', "3. Cutting a shape takes it apart. One straight cut from corner to corner turns a square into 2 triangles.")
L.text('teach', 't-idea4', "4. Solid blocks compose too: 2 cubes side by side make a rectangular prism. A cone on top of a cylinder makes a tower with a pointed roof.")
L.text('teach', 't-idea5', "5. It is like numbers: 6 can be broken into 3 and 3 and put back together, and a hexagon can be broken into 2 trapezoids and put back together.")

L.text('worked', 'w1-intro', "Worked Example 1: Rowan wants to cover a hexagon tile with triangle tiles.")
L.step('w1-s1', "He fits triangles around the center, point to point, with no gaps or overlaps.")
L.step('w1-s2', "It takes 6 triangles to cover the hexagon.")
L.text('worked', 'w2-intro', "Worked Example 2: Rowan puts 2 squares side by side with no gap.")
L.step('w2-s1', "The new shape has 4 straight sides and 4 square corners, with 2 long sides and 2 short sides.")
L.step('w2-s2', "It is a rectangle.")

# Each composition is used in one part only. Worksheet: 6 triangles make a hexagon, the ice cream cone, a square cut into
# triangles, 2 squares make a rectangle, 2 cubes make a prism, no gaps or overlaps. Checks: triangles and trapezoids,
# trapezoids and hexagons, semi-circles, rows and stacks of squares, blocks counted in prisms and towers. Game practice: others.
L.number('gp1', "How many triangle tiles cover a hexagon tile?", 6, "6 triangles fit around the center to make a hexagon.", 'guided', hint="Picture the triangles meeting in the middle.")
L.one('gp2', "Which 2 shapes make a picture of an ice cream cone?", ['a semi-circle and a triangle', 'two squares', 'a hexagon and a square'], 1,
      "The semi-circle is the ice cream and the triangle is the cone.", 'guided', hint="Which shape is pointed like a cone?")
L.number('gp3', "Rowan cuts a square tile from one corner to the opposite corner. How many triangles does he get?", 2, "One cut from corner to corner makes 2 triangles.", 'guided',
         hint="One cut makes how many pieces?")
L.one('ip1', "Rowan puts 2 squares side by side with no gap. What shape does he make?", ['a triangle', 'a hexagon', 'a rectangle'], 3,
      "2 squares side by side make a rectangle.", 'independent')
L.one('ip2', "Rowan puts 2 cube blocks side by side. What solid shape does he make?", ['a sphere', 'a rectangular prism', 'a cone'], 2,
      "2 cubes side by side make a rectangular prism.", 'independent')
L.one('ip3', "Mia's tiles cover a shape, but there are empty spaces between some tiles. What should she fix?", ['Close the gaps', 'Add overlaps', 'Use only one tile'], 1,
      "Composed shapes have no gaps.", 'independent')
L.one('ip4', "Leo puts one tile on top of another tile. What is wrong?", ['Nothing', 'The tiles overlap', 'There is a gap'], 2, "Tiles must not overlap.", 'independent')
L.number('ip5', "Rowan used 6 triangles to make a hexagon. He takes 1 triangle away. How many triangles are left?", 5, "6 − 1 = 5 triangles.", 'independent')
L.one('ip6', "Which of these can a square be cut into with one straight cut from corner to corner?", ['2 triangles', '2 hexagons', '3 squares'], 1,
      "Corner to corner gives 2 triangles.", 'independent')
L.one('ip7', "Rowan puts 3 squares in a row with no gaps. What shape does he make?", ['a rectangle', 'a triangle', 'a semi-circle'], 1,
      "3 squares in a row make a long rectangle.", 'independent')
L.number('ip8', "Rowan builds a wall of cubes 2 cubes tall, 3 cubes long and 1 cube deep. How many cubes does he use?", 6, "2 rows of 3 cubes: 3 + 3 = 6 cubes.", 'independent')

L.written('ae1', "Use pattern blocks, paper shapes you cut out, or building blocks. First make a picture, like a house or a rocket, from at least 3 flat shapes and name each shape. Then take one shape apart: cut a paper square or rectangle into smaller shapes and name them. Last, build something with solid blocks and name the blocks you used. Keep flat and solid building separate. On a screen, a grown-up may type for you. On the printed page, draw your picture and your cut shape.",
          ["Makes a picture from at least 3 flat shapes, with no gaps or overlaps, and names them.", "Cuts one shape into smaller shapes and names the parts.",
           "Builds with solid blocks and names them.", "Keeps flat and solid shapes in separate builds."],
          "House: a square and a triangle roof, and a rectangle door. I cut a rectangle into 2 triangles. Tower: 2 cubes and a cone on top.", 'apply')
L.written('ext1', "Find two different ways to make a hexagon with pattern blocks: one with only triangles, and one with other shapes. Tell how many of each shape you used. On a screen, a grown-up may type for you.",
          ["Says 6 triangles.", "Gives a second way, such as 2 trapezoids, or 1 trapezoid and 3 triangles."],
          "6 triangles. Or 2 trapezoids.", 'extension')

PARTS = [("How many triangle tiles make a trapezoid tile?", 3, "3 triangles fit together to make a trapezoid."),
         ("How many trapezoid tiles make a hexagon tile?", 2, "2 trapezoids fit together to make a hexagon."),
         ("Rowan makes a rectangle from 3 squares in a row, then adds 2 more squares to the end of the row. How many squares are in the rectangle now?", 5, "3 + 2 = 5 squares."),
         ("How many semi-circles fit together to make a whole circle?", 2, "2 semi-circles make a circle."),
         ("Rowan builds a block 2 cubes long, 2 cubes wide and 1 cube tall. How many cubes does he use?", 4, "2 rows of 2 cubes: 2 + 2 = 4."),
         ("Rowan builds a tower with 4 full layers. Each layer has 2 cubes. How many cubes does he use?", 8, "4 layers of 2 cubes: 2 + 2 + 2 + 2 = 8."),
         ("Rowan makes a hexagon from 2 trapezoids. He takes 1 trapezoid away. How many triangle tiles would cover the empty part?", 3, "The empty part is a trapezoid, and 3 triangles cover a trapezoid."),
         ("A rectangle is made of 5 squares in a row. Rowan takes 2 squares away. How many squares are left?", 3, "5 − 2 = 3 squares."),
         ("Rowan uses 2 trapezoids to make each hexagon. He makes 2 hexagons. How many trapezoids does he use?", 4, "2 + 2 = 4 trapezoids.")]
for i, (prompt, ans, why) in enumerate(PARTS, 1):
    L.number(f'c-parts-{i:02d}', prompt, ans, why, 'pool:how-many-parts')

MAKE = [("Rowan puts 3 triangle tiles together edge to edge. Which shape can they make?", 'a trapezoid', ['a circle', 'a cube']),
        ("Rowan puts 2 trapezoid tiles together along their long sides. Which shape do they make?", 'a hexagon', ['a triangle', 'a semi-circle']),
        ("Rowan puts 2 semi-circles together along their straight sides. Which shape do they make?", 'a circle', ['a square', 'a triangle']),
        ("Which two solid blocks make a castle tower with a pointed roof?", 'a cylinder with a cone on top', ['two cubes side by side', 'a cone with a cube on top']),
        ("Rowan stacks one rectangular prism on top of another the same size. Which solid shape does he make?", 'a rectangular prism', ['a sphere', 'a cone']),
        ("Rowan cuts a hexagon tile into pieces with no gaps or overlaps. Which pieces could he get?", '2 trapezoids', ['2 circles', '2 cubes']),
        ("Which picture can Rowan make from a rectangle and a semi-circle on top?", 'a door with a round top', ['a pointed tent', 'a star']),
        ("Rowan puts 2 squares on top of 2 other squares the same size, with no gaps. Which shape does he make?", 'a bigger square', ['a triangle', 'a semi-circle']),
        ("Rowan takes a rectangular prism block apart into 3 equal cubes. Which word tells what he did?", 'decompose', ['compose', 'measure'])]
spots = places(len(MAKE), 3, 'm4-l05-make')
for i, ((prompt, right, wrongs), at) in enumerate(zip(MAKE, spots), 1):
    L.one(f'c-make-{i:02d}', prompt, put(right, wrongs, at), at, f"The answer is: {right}.", 'pool:which-make')
L.check({"how-many-parts": 4, "which-make": 4}, {"how-many-parts": 2, "which-make": 3}, ['how-many-parts', 'which-make'])

PLAY = [("Which 2 shapes make a picture of a simple house?", 'a square and a triangle', ['two circles', 'a semi-circle and a hexagon'], 'which-make'),
        ("Rowan puts 4 small triangles together to make one big shape with 3 sides. What is it?", 'a triangle', ['a square', 'a hexagon'], 'which-make'),
        ("Rowan cuts a cube block in half with one straight cut that lines up with a face, not a slanted cut. What solid shapes does he get?", '2 rectangular prisms', ['2 spheres', '2 cones'], 'which-make'),
        ("Rowan puts 3 cubes in a row. What solid shape does he make?", 'a rectangular prism', ['a cylinder', 'a cone'], 'which-make'),
        ("Which word means putting shapes together?", 'compose', ['decompose', 'measure'], 'which-make'),
        ("Which picture can Rowan make from a triangle on top of a rectangle?", 'a tent on a box', ['a ball', 'a wheel'], 'which-make'),
        ("Rowan has 4 triangle tiles and needs 6 to cover a hexagon. How many more does he need?", '2', ['1', '4'], 'how-many-parts'),
        ("How many squares make a rectangle that is 3 squares long and 2 squares tall?", '6', ['5', '8'], 'how-many-parts'),
        ("Rowan builds a block 3 cubes long and 2 cubes wide, 1 cube tall. How many cubes?", '6', ['5', '8'], 'how-many-parts'),
        ("Rowan cuts a square into 4 small squares. How many pieces does he have?", '4', ['2', '8'], 'how-many-parts'),
        ("Rowan covers a square with 2 triangle tiles. He has put down 1. How many more does he need?", '1', ['2', '3'], 'how-many-parts'),
        ("Rowan cuts each of 2 squares into 2 rectangles. How many rectangles does he have?", '4', ['2', '3'], 'how-many-parts')]
spots = places(len(PLAY), 3, 'm4-l05-play')
for n, ((prompt, right, wrongs, pool), at) in enumerate(zip(PLAY, spots), 1):
    L.one(f'play-m4-l05-{n:02d}', prompt, put(right, wrongs, at), at, f"The answer is: {right}.", f'practice:{pool}')

NOTES = {
    "estimatedTimeMinutes": "20 to 25 minutes",
    "howToIntroduce": [
        "Read every part of this lesson aloud. Your child is not expected to read it alone.",
        "Pattern blocks are ideal. If you have none, cut squares, rectangles, triangles and semi-circles from paper.",
        "Let your child cover one shape with smaller shapes and count them. Check together: no gaps, no overlaps.",
        "Cut paper shapes apart and put them back together. Compare it to breaking 6 into 3 and 3.",
        "Build with blocks or boxes too, but keep flat building and solid building separate.",
        "In \"Apply and explain\" your child makes a picture, cuts a shape apart and builds with blocks. The app keeps what is typed and does not mark it. Tick each line of the answer key as you see it.",
    ],
    "commonMisconceptions": [
        {"misconception": "Leaving gaps or overlapping shapes when composing.", "coachingPrompt": "Slide the pieces so their edges touch. Is any space left? Is anything on top?"},
        {"misconception": "Thinking a shape is gone once it is cut apart.", "coachingPrompt": "Put the pieces back. Do they make the shape again?"},
        {"misconception": "Counting a piece twice when covering a shape.", "coachingPrompt": "Touch each piece once as you count."},
    ],
    "checkCoverage": [
        "Each mastery check has 8 questions; your child passes with no more than 2 wrong. Each review check has 5 questions; your child passes with no more than 1 wrong. Read each question aloud.",
        "Half the questions count how many small shapes or blocks make a bigger one. Half choose what shapes make, or what a shape can be cut into, with flat and solid shapes asked about separately.",
        "The worksheet, the checks and any game practice use different shape combinations.",
        "Building pictures, cutting shapes and building with blocks are in \"Apply and explain\" and are for you to watch.",
    ],
}

if __name__ == '__main__':
    print(L.write(sys.argv[1], NOTES, None))
