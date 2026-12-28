"""Grade 1 Math M4-L04, MA.1.GR.1.2: python3 l04.py <candidate root>."""
import sys
from g1math import Lesson, places, put

SHAPES = ['triangle', 'rectangle', 'square', 'hexagon']

L = Lesson(4, 4, 'Blueprint Sketches: Drawing Shapes from Clues',
           {"skill": 'g1.math.gr.sketch_figures', "standard": 'MA.1.GR.1.2', "prerequisites": ['MA.1.GR.1.1'], "habits": ['MA.K12.MTR.1.1']})

L.text('goal', 'g-world', "Before Rowan builds a new tower window or floor tile, he sketches a blueprint. His helpers send him clues, like \"4 square corners and all sides the same length\", and Rowan draws the shape that fits.")
L.text('goal', 'g-goal', "Goal: I can sketch a triangle, rectangle, square or hexagon when I am given clues about its sides and corners.")
L.items('goal', 'g-before', ["You know the parts of flat shapes: sides and vertices.", "Have paper and a pencil, and a ruler if you like.", "A grown-up reads this lesson aloud with you."])
L.word('g-word1', 'Sketch', "A quick drawing that shows the important parts. It does not have to be perfect.")
L.word('g-word2', 'Clue', "A fact about a shape, such as how many sides it has.")
L.word('g-word3', 'Square corner', "A corner like the corner of a sheet of paper.")

L.text('teach', 't-head', "Rowan's Sketching Steps")
L.items('teach', 't-chart', ["Read all the clues first.", "Decide how many straight sides and vertices to draw.",
                             "Make sure the sides join up, so the shape is closed.", "Check each clue against your sketch."])
L.text('teach', 't-idea1', "1. Count clues: 3 sides means 3 vertices too. 6 sides means 6 vertices. Every side meets the next one at a vertex.")
L.text('teach', 't-idea2', "2. Corner clues: square corners look like the corner of a page. A rectangle and a square both have 4 square corners.")
L.text('teach', 't-idea3', "3. Length clues: a square has all 4 sides the same length. A rectangle can have 2 long sides and 2 short sides.")
L.text('teach', 't-idea4', "4. A sketch can be big or small and turned any way. What matters is that it has the right number of straight sides and corners.")
L.text('teach', 't-idea5', "5. Dot paper helps: put a dot for each vertex, then join the dots with straight lines.")

L.text('worked', 'w1-intro', "Worked Example 1: Clue: 3 straight sides. One side is long and two are short.")
L.step('w1-s1', "3 sides means a triangle. Put 3 dots and join them with straight lines.")
L.step('w1-s2', "Make one side long and two short. The sketch is a triangle with 3 vertices.")
L.text('worked', 'w2-intro', "Worked Example 2: Clue: 4 straight sides, 4 square corners, 2 long sides and 2 short sides.")
L.step('w2-s1', "4 square corners means a rectangle or a square. 2 long and 2 short means it is not a square.")
L.step('w2-s2', "Sketch a rectangle, like a door.")

# Each set of clues is used in one part only. Worksheet: triangle and rectangle clues. Checks: square and hexagon clues only. Game practice: other clue sets.
L.number('gp1', "Rowan sketches a shape with 3 straight sides. How many vertices does his sketch have?", 3, "Each side meets the next at a vertex: 3 sides, 3 vertices.", 'guided',
         hint="Count where the sides meet.")
L.one('gp2', "Clue: 3 straight sides that join up. What should Rowan sketch?", SHAPES, 1, "3 straight sides make a triangle.", 'guided', hint="Which shape has 3 sides?")
L.one('gp3', "Clue: 4 square corners and 2 long sides and 2 short sides. What should Rowan sketch?", SHAPES, 2, "4 square corners with 2 long and 2 short sides is a rectangle.", 'guided',
      hint="Are all the sides the same length?")
L.number('ip1', "How many square corners should a sketch of a rectangle have?", 4, "A rectangle has 4 square corners.", 'independent')
L.number('ip2', "How many straight sides should a sketch of a triangle have?", 3, "A triangle has 3 straight sides.", 'independent')
L.one('ip3', "Mia sketched 3 straight sides, but they do not join at one corner. What must she fix to make a triangle?",
      ['Join the sides so there is no gap', 'Add a fourth side', 'Make one side curved'], 1, "A triangle must be closed.", 'independent')
L.one('ip4', "Clue: a shape like a door, with 4 square corners. Its top and bottom are short and its sides are long. What is it?", SHAPES, 2,
      "4 square corners, 2 long and 2 short sides: a rectangle.", 'independent')
L.one('ip5', "Leo sketched a tall, thin triangle. Ana sketched a short, wide triangle. Who sketched a triangle?", ['Only Leo', 'Only Ana', 'Both of them'], 3,
      "Both have 3 straight sides that join up. Size and shape of the sides do not matter.", 'independent')
L.number('ip6', "Rowan sketches a rectangle. How many straight sides does he draw?", 4, "A rectangle has 4 straight sides.", 'independent')
L.one('ip7', "Which sketch fits the clue \"3 vertices\"?", ['a shape with 3 straight sides', 'a shape with 4 straight sides', 'a circle'], 1,
      "3 vertices means 3 sides: a triangle.", 'independent')
L.one('ip8', "Rowan's rectangle sketch has one corner that is not a square corner. Is it still a rectangle?", ['Yes', 'No, all 4 corners must be square corners'], 2,
      "A rectangle needs 4 square corners.", 'independent')

L.written('ae1', "A grown-up reads you four sets of clues, one at a time: (1) 3 straight sides; (2) 4 square corners and all 4 sides the same length; (3) 4 square corners with 2 long and 2 short sides; (4) 6 straight sides and 6 vertices. Sketch a shape for each on paper, using a ruler or dot paper if you like. Name each shape and point to the parts that match the clues. On a screen, a grown-up may type for you. On the printed page, draw your four sketches.",
          ["Sketches a closed shape with 3 straight sides and names it a triangle.", "Sketches a square with 4 equal sides and square corners.",
           "Sketches a rectangle with 2 long and 2 short sides and square corners.", "Sketches a closed shape with 6 straight sides and names it a hexagon."],
          "1: triangle. 2: square, all sides the same. 3: rectangle, like a door. 4: hexagon, 6 sides and 6 corners.", 'apply')
L.written('ext1', "Rowan sketches a shape with 4 square corners. Which two shapes could it be? What clue would tell you which one? On a screen, a grown-up may type for you.",
          ["Names a square and a rectangle.", "Says the side lengths tell: all the same for a square, 2 long and 2 short for a rectangle."],
          "A square or a rectangle. If all the sides are the same length, it is a square.", 'extension')

DRAW = [("Rowan sketches a hexagon. How many straight sides does he draw?", 6, "A hexagon has 6 straight sides."),
        ("Rowan sketches a hexagon. How many vertices does his sketch have?", 6, "A hexagon has 6 vertices."),
        ("Rowan sketches a square. How many sides are the same length?", 4, "All 4 sides of a square are the same length."),
        ("Rowan sketches a square. How many square corners does it have?", 4, "A square has 4 square corners."),
        ("Clue: a shape with six vertices. How many straight sides should the sketch have?", 6, "6 vertices means 6 sides."),
        ("Rowan draws a square and then one more square next to it, sharing a side. How many square corners does each square have?", 4, "Each square has 4 square corners."),
        ("A sketch should have four straight sides that are all the same length. How many vertices does it need?", 4, "4 sides meet at 4 vertices."),
        ("Rowan started a hexagon and has drawn 4 sides. How many more sides does he need to draw?", 2, "A hexagon has 6 sides. 6 − 4 = 2 more."),
        ("Rowan started a square and has drawn 3 sides. How many more sides does he need to draw?", 1, "A square has 4 sides. 4 − 3 = 1 more.")]
for i, (prompt, ans, why) in enumerate(DRAW, 1):
    L.number(f'c-draw-{i:02d}', prompt, ans, why, 'pool:draw-count')

CLUES = [("Clue: 6 straight sides that join up. What should Rowan sketch?", 'hexagon'),
         ("Clue: 4 square corners and all 4 sides the same length. What should Rowan sketch?", 'square'),
         ("Clue: 6 vertices and 6 straight sides. What should Rowan sketch?", 'hexagon'),
         ("Clue: a shape with 4 equal sides, like a window pane with square corners. What should Rowan sketch?", 'square'),
         ("Clue: like the shape of a honeycomb cell, with 6 straight sides. What should Rowan sketch?", 'hexagon'),
         ("Clue: a rectangle whose sides are all the same length. What should Rowan sketch?", 'square'),
         ("Clue: 4 square corners, and every side is as long as the others. What should Rowan sketch?", 'square'),
         ("Clue: more sides than a rectangle, all straight, with 6 vertices. What should Rowan sketch?", 'hexagon'),
         ("Clue: 2 more sides than a rectangle, all straight. What should Rowan sketch?", 'hexagon')]
spots = places(len(CLUES), 4, 'm4-l04-clues')
for i, ((prompt, right), at) in enumerate(zip(CLUES, spots), 1):
    # A square is also a rectangle, so 'rectangle' is never a wrong choice for a square (Chad #3970). 'circle' takes its place,
    # and it also stands in for one wrong choice in the hexagon clues, so seeing it does not give the answer away.
    others = ['triangle', 'circle', 'hexagon'] if right == 'square' else [['triangle', 'circle', 'square'], ['rectangle', 'circle', 'triangle']][i % 2]
    L.one(f'c-clue-{i:02d}', prompt, put(right, others, at), at, f"The clues fit a {right}.", 'pool:name-from-clues')
L.check({"draw-count": 4, "name-from-clues": 4}, {"draw-count": 2, "name-from-clues": 3}, ['draw-count', 'name-from-clues'])

PLAY = [("Rowan sketches a triangle. How many vertices does it have?", '3', ['4', '6'], 'draw-count'),
        ("Rowan started a triangle and has drawn 2 sides. How many more sides does he need?", '1', ['2', '3'], 'draw-count'),
        ("Rowan started a rectangle and has drawn 2 sides. How many more sides does he need?", '2', ['1', '4'], 'draw-count'),
        ("A sketch needs 3 vertices. How many straight sides should it have?", '3', ['4', '6'], 'draw-count'),
        ("Rowan sketches a rectangle. How many vertices does it have?", '4', ['3', '6'], 'draw-count'),
        ("How many corners of a square sketch should be square corners?", '4', ['2', '3'], 'draw-count'),
        ("Clue: a shape like a slice of pizza, with 3 straight sides. What should Rowan sketch?", 'triangle', ['square', 'hexagon'], 'name-from-clues'),
        ("Clue: 4 square corners, 2 long sides and 2 short sides, like a book cover. What should Rowan sketch?", 'rectangle', ['triangle', 'hexagon'], 'name-from-clues'),
        ("Clue: the fewest sides a shape with straight sides can have. What should Rowan sketch?", 'triangle', ['rectangle', 'hexagon'], 'name-from-clues'),
        ("Clue: like a nut for a bolt, with 6 straight sides. What should Rowan sketch?", 'hexagon', ['square', 'triangle'], 'name-from-clues'),
        ("Clue: like a sticky note, 4 equal sides and 4 square corners. What should Rowan sketch?", 'square', ['triangle', 'hexagon'], 'name-from-clues'),
        ("Clue: 4 straight sides and square corners, but not all the sides are the same length. What should Rowan sketch?", 'rectangle', ['square', 'triangle'], 'name-from-clues')]
spots = places(len(PLAY), 3, 'm4-l04-play')
for n, ((prompt, right, wrongs, pool), at) in enumerate(zip(PLAY, spots), 1):
    L.one(f'play-m4-l04-{n:02d}', prompt, put(right, wrongs, at), at, f"The answer is: {right}.", f'practice:{pool}')

NOTES = {
    "estimatedTimeMinutes": "20 minutes",
    "howToIntroduce": [
        "Read every part of this lesson aloud. Your child is not expected to read it alone.",
        "Give your child paper, a pencil and a ruler, or dot paper. Read one clue at a time and let them sketch.",
        "A sketch does not need to be neat. Check the clues: the right number of straight sides, the sides joined up, square corners where the clue says.",
        "Talk about the difference between a square and a rectangle: both have 4 square corners, but a square's sides are all the same length.",
        "In \"Apply and explain\" you read four sets of clues and your child sketches each shape. The app keeps what is typed and does not mark it. Tick each line of the answer key as you see it.",
    ],
    "commonMisconceptions": [
        {"misconception": "Leaving a gap where the last side should meet the first.", "coachingPrompt": "Trace around your shape with a finger. Does it get back to where it started?"},
        {"misconception": "Drawing a square when the clue says 2 long sides and 2 short sides.", "coachingPrompt": "Are all your sides the same length? Should they be?"},
        {"misconception": "Losing count of sides when sketching a hexagon.", "coachingPrompt": "Put 6 dots first, then join them in order."},
    ],
    "checkCoverage": [
        "Each mastery check has 8 questions; your child passes with no more than 2 wrong. Each review check has 5 questions; your child passes with no more than 1 wrong. Read each question aloud.",
        "Half the questions ask how many sides, vertices or corners a sketch needs. Half name the shape that fits a set of clues.",
        "The worksheet uses triangle and rectangle clues; the checks use square and hexagon clues.",
        "Sketching the shapes is in \"Apply and explain\" and is for you to watch.",
    ],
}

if __name__ == '__main__':
    print(L.write(sys.argv[1], NOTES, None))
