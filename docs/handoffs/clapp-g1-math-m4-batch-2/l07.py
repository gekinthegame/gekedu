"""Grade 1 Math M4-L07, MA.1.FR.1.1: python3 l07.py <candidate root>."""
import sys
from g1math import Lesson, places, put

L = Lesson(4, 7, 'Fair Shares at the Feast: Halves and Fourths',
           {"skill": 'g1.math.fr.halves_fourths', "standard": 'MA.1.FR.1.1', "prerequisites": ['MA.1.GR.1.1'], "habits": ['MA.K12.MTR.3.1']})

L.text('goal', 'g-world', "It is feast day at Lanternkeep. Rowan cuts round pies and rectangle cakes so everyone gets a fair share: pieces that are all the same size.")
L.text('goal', 'g-goal', "Goal: I can cut circles and rectangles into 2 or 4 equal parts and name the parts halves or fourths.")
L.items('goal', 'g-before', ["You know circles and rectangles.", "Have paper circles and rectangles to fold, or play dough to cut, if you can.", "A grown-up reads this lesson aloud with you."])
L.word('g-word1', 'Equal parts', "Parts that are all the same size.")
L.word('g-word2', 'Halves', "2 equal parts of a whole. Each part is one half.")
L.word('g-word3', 'Fourths', "4 equal parts of a whole. Each part is one fourth, also called a quarter.")
L.word('g-word4', 'Whole', "All of the shape, before it is cut.")

L.text('teach', 't-head', "Rowan's Fair Share Rules")
L.items('teach', 't-chart', ["Fair shares are equal parts: all the same size.", "2 equal parts are halves. 2 halves make the whole.",
                             "4 equal parts are fourths, or quarters. 4 fourths make the whole.", "If the parts are not the same size, they are not halves or fourths."])
L.text('teach', 't-idea1', "1. Fold a paper circle in half so the edges match. The fold makes 2 equal parts: halves. Fold it in half again: 4 equal parts, fourths.")
L.text('teach', 't-idea2', "2. A rectangle can be cut into halves in different ways: straight across, straight down, or from corner to corner. Each way gives 2 equal parts.")
L.text('teach', 't-idea3', "3. A rectangle can be cut into fourths as 4 strips, as 4 small rectangles in a grid, or as 4 triangles from corner to corner both ways.")
L.text('teach', 't-idea4', "4. The more equal parts you cut a whole into, the smaller each part is. One half of a pie is bigger than one fourth of the same pie.")

L.text('worked', 'w1-intro', "Worked Example 1: Rowan cuts a round pie with one cut straight through the middle.")
L.step('w1-s1', "The 2 pieces are the same size, so they are equal parts.")
L.step('w1-s2', "Each piece is one half of the pie. 2 halves make the whole pie.")
L.text('worked', 'w2-intro', "Worked Example 2: Rowan cuts a cake into 4 pieces, but one piece is much bigger than the others.")
L.step('w2-s1', "The parts are not all the same size.")
L.step('w2-s2', "So the pieces are not fourths. Fair shares must be equal.")

# Each fact is used in one part only. Worksheet: halves (how many, what they are called, one half, 2 halves make a whole,
# unequal halves, different ways to halve). Checks: fourths (how many, the name, one fourth, a quarter, 4 fourths make a
# whole, unequal fourths, different ways to cut fourths). Game practice: comparing a half and a fourth, and other shares.
L.number('gp1', "Rowan cuts a sandwich into halves. How many equal parts does he make?", 2, "Halves are 2 equal parts.", 'guided', hint="Half means two equal parts.")
L.one('gp2', "Rowan cuts a pie into 2 equal parts. What is each part called?", ['one half', 'one fourth', 'the whole'], 1, "Each of 2 equal parts is one half.", 'guided',
      hint="How many equal parts are there?")
L.one('gp3', "Rowan cuts a cake into 2 parts. One part is much bigger. Are the parts halves?", ['Yes', 'No, halves must be the same size'], 2,
      "Halves are equal parts, so these are not halves.", 'guided', hint="Are the parts the same size?")
L.number('ip1', "How many halves make one whole pie?", 2, "2 halves make the whole.", 'independent')
L.one('ip2', "Mia cuts a rectangle straight across the middle. Leo cuts the same size rectangle from corner to corner. Did both make halves?",
      ['Only Mia', 'Only Leo', 'Both of them'], 3, "Both cuts make 2 equal parts, so both made halves.", 'independent')
L.one('ip3', "A paper circle is folded so the edges match, then opened. How many equal parts does the fold make?", ['2', '4', '1'], 1, "One fold through the middle makes 2 halves.", 'independent')
L.one('ip4', "Rowan ate one half of a round loaf. How much of the loaf is left?", ['one half', 'the whole loaf', 'none'], 1, "2 halves make the whole; one half is left.", 'independent')
L.one('ip5', "Which cut shares a rectangle cake fairly between 2 people?", ['a cut straight through the middle', 'a cut near one end', 'no cut'], 1,
      "A cut through the middle makes 2 equal parts.", 'independent')
L.number('ip6', "Rowan cuts 3 sandwiches into halves. How many halves does he have?", 6, "Each sandwich makes 2 halves: 2 + 2 + 2 = 6.", 'independent')
L.one('ip7', "What do you call 2 equal parts of a whole?", ['halves', 'wholes', 'fourths'], 1, "2 equal parts are halves.", 'independent')
L.one('ip8', "Rowan shares a round pizza equally with one friend. What share does each get?", ['one fourth', 'one half', 'the whole pizza'], 2,
      "2 people, 2 equal parts: one half each.", 'independent')

L.written('ae1', "Cut out or draw two circles and two rectangles, or use play dough. Fold or cut one circle and one rectangle into halves, and the other circle and rectangle into fourths. Show that the parts are equal, for example by laying them on top of each other. Name each part. Then show a way to cut a rectangle into 4 parts that are NOT fourths, and tell why. On a screen, a grown-up may type for you. On the printed page, draw your cuts.",
          ["Makes 2 equal parts of a circle and of a rectangle and calls each one half.", "Makes 4 equal parts of a circle and of a rectangle and calls each one fourth or a quarter.",
           "Shows the parts are equal, such as by matching them.", "Shows 4 unequal parts and explains they are not fourths because they are not the same size."],
          "Circle folded once: two halves. Folded twice: four fourths. Rectangle cut down the middle: halves; cut into 4 strips: fourths. Unequal: one big piece and three thin ones, not fourths.", 'apply')
L.written('ext1', "Would you rather have one half or one fourth of the same pie? Tell why. On a screen, a grown-up may type for you.",
          ["Says one half, if they want more pie.", "Explains a half is bigger because the pie is cut into fewer equal parts."],
          "One half. The pie is cut into only 2 parts, so each part is bigger than a fourth.", 'extension')

PARTS = [("Rowan cuts a round pie into fourths. How many equal parts does he make?", 4, "Fourths are 4 equal parts."),
         ("How many fourths make one whole cake?", 4, "4 fourths make the whole."),
         ("Rowan cuts a pie into fourths and gives away 1 fourth. How many fourths are left?", 3, "4 − 1 = 3 fourths."),
         ("Rowan cuts a flag cloth into fourths and uses 3 of them. How many fourths are left?", 1, "4 − 3 = 1 fourth."),
         ("Rowan cuts 2 cakes into fourths. How many fourths does he have?", 8, "4 + 4 = 8 fourths."),
         ("How many quarters make one whole pizza?", 4, "A quarter is a fourth; 4 quarters make the whole."),
         ("Rowan cuts 3 pies into fourths. How many fourths does he have?", 12, "4 + 4 + 4 = 12 fourths."),
         ("Rowan folds a paper rectangle in half, then in half again the same way, and opens it. How many equal strips are there?", 4, "Two folds make 4 equal strips: fourths."),
         ("Rowan cuts a square cake from corner to corner both ways. How many equal triangle pieces does he get?", 4, "Two corner-to-corner cuts make 4 equal triangles: fourths.")]
for i, (prompt, ans, why) in enumerate(PARTS, 1):
    L.number(f'c-parts-{i:02d}', prompt, ans, why, 'pool:count-parts')

NAMES = [("Rowan cuts a pie into 4 equal parts. What is each part called?", 'one fourth', ['one half', 'the whole']),
         ("What do you call 4 equal parts of a whole?", 'fourths', ['halves', 'wholes']),
         ("What is another name for one fourth?", 'a quarter', ['a half', 'a whole']),
         ("A cake is cut into 4 pieces, but one piece is much bigger than the others. Is each piece a fourth?", 'No, the pieces are not the same size', ['Yes, there are 4 pieces', 'Yes, if the cake is round']),
         ("Mia cuts a rectangle into 4 equal strips. Leo cuts the same size rectangle into 4 equal small rectangles in a grid. Did both make fourths?", 'Both of them', ['Only Mia', 'Only Leo']),
         ("Four friends share a round pizza equally. What share does each friend get?", 'one fourth', ['one half', 'the whole pizza']),
         ("A square sheet of paper is folded in half, then in half the other way, and opened. What is each of the equal parts?", 'one fourth', ['one half', 'the whole']),
         ("A round rug has 2 lines through the middle that cross, making 4 parts the same size. What is each part?", 'one fourth', ['one half', 'the whole']),
         ("Which cut makes fourths of a rectangle cake?", 'two cuts making 4 pieces the same size', ['one cut down the middle', 'four cuts near one end'])]
spots = places(len(NAMES), 3, 'm4-l07-names')
for i, ((prompt, right, wrongs), at) in enumerate(zip(NAMES, spots), 1):
    L.one(f'c-name-{i:02d}', prompt, put(right, wrongs, at), at, f"The answer is: {right}.", 'pool:name-parts')
L.check({"count-parts": 4, "name-parts": 4}, {"count-parts": 2, "name-parts": 3}, ['count-parts', 'name-parts'])

PLAY = [("Which is bigger: one half or one fourth of the same pie?", 'one half', ['one fourth', 'They are the same'], 'name-parts'),
        ("Which is smaller: one half or one fourth of the same cake?", 'one fourth', ['one half', 'They are the same'], 'name-parts'),
        ("Rowan cuts a loaf into 2 pieces the same size. What is each piece?", 'one half', ['one fourth', 'the whole'], 'name-parts'),
        ("Rowan cuts a pie into 2 pieces, one big and one small. Are they halves?", 'No', ['Yes', 'Only the big one'], 'name-parts'),
        ("Two friends share a cake equally. What share does each get?", 'one half', ['one fourth', 'the whole cake'], 'name-parts'),
        ("A whole cut into equal parts: which name means 2 parts?", 'halves', ['fourths', 'wholes'], 'name-parts'),
        ("How many halves make one whole sandwich?", '2', ['4', '1'], 'count-parts'),
        ("Rowan cuts 2 pies into halves. How many halves?", '4', ['2', '6'], 'count-parts'),
        ("Rowan cuts a pizza into halves and eats 1 half. How many halves are left?", '1', ['2', '0'], 'count-parts'),
        ("Rowan cuts 4 sandwiches into halves. How many halves?", '8', ['4', '6'], 'count-parts'),
        ("A circle is folded in half once. How many equal parts?", '2', ['1', '4'], 'count-parts'),
        ("Rowan cuts 5 cookies into halves. How many halves?", '10', ['5', '7'], 'count-parts')]
spots = places(len(PLAY), 3, 'm4-l07-play')
for n, ((prompt, right, wrongs, pool), at) in enumerate(zip(PLAY, spots), 1):
    L.one(f'play-m4-l07-{n:02d}', prompt, put(right, wrongs, at), at, f"The answer is: {right}.", f'practice:{pool}')

NOTES = {
    "estimatedTimeMinutes": "20 minutes",
    "howToIntroduce": [
        "Read every part of this lesson aloud. Your child is not expected to read it alone.",
        "Fold paper circles and rectangles: once for halves, twice for fourths. Lay the parts on top of each other to show they match.",
        "Cut a sandwich or a piece of toast in different ways and ask: are the parts equal? Fair shares must be the same size.",
        "Use the words half, halves, fourth, fourths and quarter. Your child does not need to write fractions with numbers yet.",
        "In \"Apply and explain\" your child folds or cuts shapes into halves and fourths. The app keeps what is typed and does not mark it. Tick each line of the answer key as you see it.",
    ],
    "commonMisconceptions": [
        {"misconception": "Calling any 2 pieces halves, even when they are different sizes.", "coachingPrompt": "Lay the pieces on top of each other. Are they the same size?"},
        {"misconception": "Thinking a fourth is bigger than a half because 4 is bigger than 2.", "coachingPrompt": "Cut two same pies: one into 2 parts, one into 4. Which piece would you rather have?"},
        {"misconception": "Thinking only one way of cutting makes halves or fourths.", "coachingPrompt": "Cut a rectangle another way. Are the parts still equal?"},
    ],
    "checkCoverage": [
        "Each mastery check has 8 questions; your child passes with no more than 2 wrong. Each review check has 5 questions; your child passes with no more than 1 wrong. Read each question aloud.",
        "The checks are about fourths: how many parts, how many fourths make a whole, what each part is called, that fourths must be equal, and different ways to cut fourths.",
        "The worksheet is about halves. Game practice compares halves and fourths.",
        "Folding and cutting real shapes into halves and fourths is in \"Apply and explain\" and is for you to watch.",
    ],
}

if __name__ == '__main__':
    print(L.write(sys.argv[1], NOTES, None))
