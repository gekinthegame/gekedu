"""Grade 1 Math M3-L06, MA.1.DP.1.1: python3 l06.py <candidate root>."""
import random
import sys
from g1math import Lesson, places, put


def seen(counts, seed):
    """A list of things in a fixed mixed order, with each kind as many times as counts gives."""
    items = [kind for kind, k in counts.items() for _ in range(k)]
    random.Random(seed).shuffle(items)
    return ', '.join(items)


def groups(n):
    """'2 groups of five and 3 single marks' for a tally of n."""
    g, s = divmod(n, 5)
    words = []
    if g:
        words.append(f"{g} group{'' if g == 1 else 's'} of five")
    if s:
        words.append(f"{s} single mark{'' if s == 1 else 's'}")
    return ' and '.join(words)


L = Lesson(3, 6, 'Reef Count: Collecting Data in Tally Marks and Pictographs',
           {"skill": 'g1.math.dp.collect_tally_pictograph', "standard": 'MA.1.DP.1.1', "prerequisites": ['MA.1.NSO.1.1'], "habits": ['MA.K12.MTR.6.1']})

L.text('goal', 'g-world', "Every week the Coral Reef Voyagers count the sea animals they see, so they know how the reef is doing. Marina writes down each animal, sorts them into groups, and shows the counts with tally marks or a pictograph.")
L.text('goal', 'g-goal', "Goal: I can sort things into groups and show how many are in each group with tally marks or a pictograph.")
L.items('goal', 'g-before', ["You can count to 20 and by 5s.", "A grown-up reads this lesson aloud with you."])
L.word('g-word1', 'Data', "Information we collect, such as which animals we saw.")
L.word('g-word2', 'Category', "A group that things are sorted into, such as crabs or fish.")
L.word('g-word3', 'Tally mark', "A short line for each thing counted. The fifth mark crosses the other four to make a group of five.")
L.word('g-word4', 'Pictograph', "A chart that uses one picture for each thing counted.")

L.text('teach', 't-head', "Marina's Counting Steps")
L.items('teach', 't-chart', ["Decide the categories, one row for each.", "Look at each thing once and mark it in its row.",
                             "Tally: one line for each thing. Every fifth line crosses the four before it.", "Pictograph: one picture for each thing, lined up in rows."])
L.text('teach', 't-idea1', "1. Marina sees: crab, fish, crab, crab, fish. She makes two rows, crab and fish. Crab gets 3 marks and fish gets 2 marks.")
L.text('teach', 't-idea2', "2. Tally marks come in groups of five so they are easy to count. 2 groups of five and 1 single mark: 5, 10, 11. That is 11.")
L.text('teach', 't-idea3', "3. To show 8 with tally marks, draw 1 group of five and 3 single marks.")
L.text('teach', 't-idea4', "4. In a pictograph, each picture stands for 1 thing. Line the pictures up in each row, with the same space between them, so the rows are easy to compare.")
L.text('teach', 't-idea5', "5. Shapes can be sorted too. Sort by how many sides they have: triangles in the 3-sides row, squares and rectangles in the 4-sides row, circles in the no-sides row.")
L.text('teach', 't-idea6', "6. Cross off or point to each thing as you mark it, so you do not count anything twice or miss it.")

L.text('worked', 'w1-intro', "Worked Example 1: Marina sees: turtle, eel, turtle, eel, eel, turtle, eel.")
L.step('w1-s1', "Make two rows: turtle and eel. Go through the list one at a time.")
L.step('w1-s2', "Turtle gets 3 tally marks. Eel gets 4 tally marks. 7 animals in all, and 7 marks in all.")
L.text('worked', 'w2-intro', "Worked Example 2: Marina counts 14 shells. How does she show it with tally marks?")
L.step('w2-s1', "Count by fives: 5, 10. That is 2 groups of five. 14 is 4 more than 10.")
L.step('w2-s2', "She draws 2 groups of five and 4 single marks.")

# Each data set is used in one part only: teaching, the worksheet, the checks and the game practice.
L.number('gp1', f"Marina sees: {seen({'crab': 4, 'starfish': 3}, 'gp1')}. How many tally marks go in the crab row?", 4,
         "Point to each crab as you mark it: 4 crabs, 4 tally marks.", 'guided', hint="Count only the crabs.")
L.number('gp2', f"A tally row has {groups(12)}. How many does it show?", 12, "Count by fives, then on: 5, 10, 11, 12.", 'guided', hint="Count each group of five as 5.")
L.one('gp3', "Marina wants to show how many of each fish she saw. Which could she make?", ['a tally chart', 'a clock', 'a ruler'], 1,
      "A tally chart shows how many are in each group.", 'guided', hint="Which one is for counting?")
L.number('ip1', f"Marina sees: {seen({'seal': 5, 'dolphin': 2, 'whale': 1}, 'ip1')}. How many tally marks go in the seal row?", 5,
         "There are 5 seals, so 5 tally marks: one group of five.", 'independent')
L.number('ip2', f"A tally row has {groups(9)}. How many does it show?", 9, "5, then 6, 7, 8, 9.", 'independent')
L.number('ip3', "Marina counts 17 snails. She shows them with tally marks in groups of five. How many full groups of five does she draw?", 3,
         "5, 10, 15 is 3 groups of five. 17 is 2 more.", 'independent')
L.number('ip4', "Marina counts 17 snails with tally marks in groups of five. How many single marks are left over after the full groups?", 2,
         "3 groups of five make 15. 17 is 2 more than 15, so 2 single marks.", 'independent')
L.number('ip5', f"Marina makes a pictograph. Each picture stands for 1 shell. She found these shells: {seen({'pink': 3, 'white': 6}, 'ip5')}. How many pictures go in the white row?", 6,
         "There are 6 white shells, so 6 pictures.", 'independent')
L.number('ip6', f"Marina sorts shapes by how many sides they have: {seen({'triangle': 2, 'square': 3, 'rectangle': 2, 'circle': 1}, 'ip6')}. How many shapes go in the 4-sides row?", 5,
         "Squares and rectangles have 4 sides: 3 squares and 2 rectangles, 5 shapes.", 'independent')
L.one('ip7', "In a pictograph, what does each picture stand for?", ['1 thing counted', '5 things counted', 'the name of the row'], 1,
      "In our pictographs, each picture stands for 1 thing.", 'independent')
L.one('ip8', "How do you show 6 with tally marks?", [groups(6), groups(11), "6 groups of five"], 1, "6 is 5 and 1 more: 1 group of five and 1 single mark.", 'independent')

L.written('ae1', "Collect real data. Ask family members a question with 2 or 3 answers, such as \"Which do you like best: apples, bananas or grapes?\" or sort a handful of toys or blocks into 2 or 3 groups. Make a tally chart with one row for each group. Then show the same data as a pictograph with one picture for each answer. On a screen, a grown-up may type for you. On the printed page, draw your tally chart and pictograph.",
          ["Names 2 or 3 categories, one row each.", "Makes one tally mark for each answer, with every fifth mark crossing a group.",
           "Makes a pictograph with one picture for each answer, lined up in rows.", "The tally chart and pictograph show the same counts."],
          "Apples: 1 group of five and 1 single mark (6). Bananas: 3 marks. Grapes: 2 marks. My pictograph has 6 apple pictures, 3 banana pictures and 2 grape pictures.", 'apply')
L.written('ext1', "Marina's tally row for fish has 4 groups of five. Leo says that is 4 fish. Is he right? Show how you know. On a screen, a grown-up may type for you.",
          ["Says no, it is 20 fish.", "Counts each group as 5: 5, 10, 15, 20."],
          "No. Each group of five is 5 fish: 5, 10, 15, 20. That is 20 fish.", 'extension')

# Tally checks: count one category in a list, read a tally row, or tell how a count is drawn.
TALLY = [(f"Marina sees: {seen({'clownfish': 6, 'tang': 3}, 'c1')}. How many tally marks go in the clownfish row?", 6, "There are 6 clownfish: 1 group of five and 1 single mark."),
         (f"Marina sees: {seen({'octopus': 2, 'squid': 5, 'jellyfish': 4}, 'c2')}. How many tally marks go in the jellyfish row?", 4, "There are 4 jellyfish, so 4 tally marks."),
         (f"Marina sees: {seen({'sea star': 7, 'sea urchin': 2}, 'c3')}. How many tally marks go in the sea star row?", 7, "There are 7 sea stars: 1 group of five and 2 single marks."),
         (f"A tally row has {groups(13)}. How many does it show?", 13, "5, 10, then 11, 12, 13."),
         (f"A tally row has {groups(16)}. How many does it show?", 16, "5, 10, 15, then 16."),
         (f"A tally row has {groups(8)}. How many does it show?", 8, "5, then 6, 7, 8."),
         (f"A tally row has {groups(19)}. How many does it show?", 19, "5, 10, 15, then 16, 17, 18, 19."),
         ("Marina counts 14 crabs with tally marks in groups of five. How many full groups of five does she draw?", 2, "5, 10 is 2 groups of five. 14 is 4 more."),
         ("Marina counts 18 fish with tally marks in groups of five. How many single marks are left over after the full groups?", 3, "3 groups of five make 15. 18 is 3 more, so 3 single marks."),
         ("Marina counts 11 eels with tally marks in groups of five. How many full groups of five does she draw?", 2, "5, 10 is 2 groups of five. 11 is 1 more.")]
for i, (prompt, ans, why) in enumerate(TALLY, 1):
    L.number(f'c-tally-{i:02d}', prompt, ans, why, 'pool:tally')

PICTO = [(f"Marina makes a pictograph with one picture for each animal she sees: {seen({'turtle': 3, 'seal': 5}, 'p1')}. How many pictures go in the turtle row?", 3, "There are 3 turtles, so 3 pictures."),
         (f"Marina makes a pictograph with one picture for each animal she sees: {seen({'crab': 2, 'lobster': 4, 'shrimp': 6}, 'p2')}. How many pictures go in the shrimp row?", 6, "There are 6 shrimp, so 6 pictures."),
         (f"Marina makes a pictograph with one picture for each shell she finds: {seen({'spiral': 5, 'flat': 2}, 'p3')}. How many pictures go in the spiral row?", 5, "There are 5 spiral shells, so 5 pictures."),
         (f"Marina makes a pictograph with one picture for each fish she sees: {seen({'red': 4, 'yellow': 7}, 'p4')}. How many pictures go in the yellow row?", 7, "There are 7 yellow fish, so 7 pictures."),
         (f"Marina sorts shapes by how many sides they have: {seen({'triangle': 4, 'square': 1, 'circle': 3}, 'p5')}. How many shapes go in the 3-sides row?", 4, "Triangles have 3 sides: 4 triangles."),
         (f"Marina sorts shapes by how many sides they have: {seen({'triangle': 3, 'square': 2, 'rectangle': 4}, 'p6')}. How many shapes go in the 4-sides row?", 6, "Squares and rectangles have 4 sides: 2 squares and 4 rectangles, 6 shapes."),
         (f"Marina sorts shapes by how many sides they have: {seen({'triangle': 2, 'square': 4, 'circle': 2, 'rectangle': 1}, 'p7')}. How many shapes go in the no-sides row?", 2, "Circles have no straight sides: 2 circles."),
         (f"Marina sorts shapes: {seen({'triangle': 5, 'circle': 3, 'square': 2}, 'p8')}. In her pictograph, how many pictures go in the triangle row?", 5, "There are 5 triangles, so 5 pictures."),
         (f"Marina makes a pictograph with one picture for each bird she sees: {seen({'gull': 8, 'pelican': 3}, 'p9')}. How many pictures go in the gull row?", 8, "There are 8 gulls, so 8 pictures.")]
for i, (prompt, ans, why) in enumerate(PICTO, 1):
    L.number(f'c-picto-{i:02d}', prompt, ans, why, 'pool:pictograph')
L.check({"tally": 4, "pictograph": 4}, {"tally": 3, "pictograph": 2}, ['tally', 'pictograph'])

PLAY = [(f"A tally row has {groups(7)}. How many does it show?", ['7', '12', '2'], '7', 'tally'),
        (f"A tally row has {groups(15)}. How many does it show?", ['3', '15', '5'], '15', 'tally'),
        (f"A tally row has {groups(10)}. How many does it show?", ['20', '2', '10'], '10', 'tally'),
        ("How do you show 12 with tally marks?", [groups(7), groups(12), groups(17)], groups(12), 'tally'),
        ("How do you show 4 with tally marks?", [groups(4), groups(9), '4 groups of five'], groups(4), 'tally'),
        ("How do you show 20 with tally marks?", ['2 groups of five', groups(15), groups(20)], groups(20), 'tally'),
        (f"Marina sees: {seen({'whale': 2, 'shark': 3}, 'q1')}. How many tally marks go in the shark row?", ['2', '3', '5'], '3', 'tally'),
        (f"Marina sees: {seen({'otter': 4, 'seal': 1}, 'q2')}. How many pictures go in the otter row of her pictograph?", ['4', '1', '5'], '4', 'pictograph'),
        (f"Marina sorts shapes by sides: {seen({'circle': 2, 'triangle': 1, 'square': 3}, 'q3')}. How many go in the 4-sides row?", ['1', '2', '3'], '3', 'pictograph'),
        (f"Marina sorts shapes by sides: {seen({'circle': 4, 'triangle': 3}, 'q4')}. How many go in the 3-sides row?", ['3', '7', '4'], '3', 'pictograph'),
        ("Which shape goes in the 3-sides row?", ['circle', 'triangle', 'square'], 'triangle', 'pictograph'),
        ("Which shapes go in the 4-sides row?", ['triangles and circles', 'circles only', 'squares and rectangles'], 'squares and rectangles', 'pictograph')]
for n, (prompt, labels, right, pool) in enumerate(PLAY, 1):
    L.one(f'play-m3-l06-{n:02d}', prompt, labels, labels.index(right) + 1, f"The answer is {right}.", f'practice:{pool}')

NOTES = {
    "estimatedTimeMinutes": "20 to 25 minutes",
    "howToIntroduce": [
        "Read every part of this lesson aloud. Your child is not expected to read it alone.",
        "When a question lists things, read the list slowly. Your child can make a tally mark on paper for each thing in the row being asked about.",
        "Show tally marks on paper: four lines, then the fifth line across them. Count the groups by 5s.",
        "Make a small pictograph together with stickers or drawings, one picture for each thing, lined up in rows.",
        "In \"Apply and explain\" your child collects real data from family or toys and shows it two ways. The app keeps what is typed and does not mark it. Tick each line of the answer key as you see it.",
    ],
    "commonMisconceptions": [
        {"misconception": "Drawing the fifth tally mark as a fifth straight line, so groups are hard to count.", "coachingPrompt": "After four lines, cross them with the fifth to close the group."},
        {"misconception": "Counting a group of five as 1.", "coachingPrompt": "How many lines are in that group? Count it as 5."},
        {"misconception": "Missing or double-counting items in a list.", "coachingPrompt": "Point to each one as you mark it, then cross it off."},
    ],
    "checkCoverage": [
        "Each mastery check has 8 questions; your child passes with no more than 2 wrong. Each review check has 5 questions; your child passes with no more than 1 wrong. Read each question and each list aloud.",
        "Half the questions are about tally marks: counting one group in a list, reading groups of five, and how a count is drawn. Half are about pictographs and sorting shapes by sides.",
        "The worksheet, the checks and any game practice use different lists and counts.",
        "Collecting real data and making both a tally chart and a pictograph are in \"Apply and explain\" and are for you to watch.",
    ],
}

if __name__ == '__main__':
    print(L.write(sys.argv[1], NOTES, None))
