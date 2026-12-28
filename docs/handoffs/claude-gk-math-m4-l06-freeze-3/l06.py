"""Kindergarten Math M4-L06, MA.K.DP.1.1: python3 l06.py <candidate root>."""
import sys
from gkmath import Lesson, dots

L = Lesson(4, 6, "Sort the Dig Tray: Sorting, Counting and Comparing Groups",
           {"skill": 'gk.math.dp.sort_count_compare', "standard": 'MA.K.DP.1.1', "prerequisites": ['MA.K.NSO.1.4', 'MA.K.GR.1.2'], "habits": ['MA.K12.MTR.7.1']})

L.text('goal', 'g-world', "Trixie's dig tray is full of treasures, all mixed up. Bones, shells and eggs! She sorts them into groups. Then she counts each group to see which has the most.")
L.text('goal', 'g-goal', "Goal: I can sort things into groups, count each group, and tell which group has more, fewer or the same.")
L.items('goal', 'g-before', ["You can count two groups and say which has more, which has fewer, or that they are equal.", "You can tell circles, triangles, rectangles and squares apart and sort them.", "A grown-up gets mixed paper shapes ready for you, in different sizes and colors.", "Have a handful of mixed small things nearby, such as buttons, blocks or socks.", "A grown-up reads this lesson aloud with you."])
L.word('g-word1', 'Sort', "To put things that are alike together.")
L.word('g-word2', 'Group', "Things that belong together because they are alike in some way.")
L.word('g-word3', 'Most', "The group with the biggest number.")
L.word('g-word4', 'Fewest', "The group with the smallest number.")

L.text('teach', 't-head', "Sort, Count, Compare, Tell")
L.items('teach', 't-chart', [
    "Sort: put things that are alike together.",
    "Count: count each group.",
    "Compare: which group has more? Which has fewer?",
    "Tell: say it, write the number, or draw it.",
])
L.text('teach', 't-idea1', "1. First choose how to sort. You can sort by kind: bones here, shells there. You can sort by color or by size. You can sort shapes by shape: a big triangle and a small triangle are both triangles, so they go together.")
L.text('teach', 't-idea2', "2. Every thing goes in one group. Bones with bones. Shells with shells.")
L.text('teach', 't-idea3', f"3. Count each group. Trixie has bones: {dots(3)}. She has shells: {dots(5)}. That is 3 bones and 5 shells.")
L.text('teach', 't-idea4', "4. Compare the numbers. 5 is more than 3. There are more shells than bones. There are fewer bones than shells.")
L.text('teach', 't-idea5', "5. With three groups, find the most and the fewest. The most is the biggest number. The fewest is the smallest number.")
L.text('teach', 't-idea6', "6. Two groups can be the same. 4 eggs and 4 leaves: the groups are equal.")
L.text('teach', 't-idea7', "7. Tell what you found. You can say it, write the numbers, or draw a dot for each thing.")

L.text('worked', 'w1-intro', f"Worked Example 1: Trixie sorts her treasures. Bones: {dots(4)}. Shells: {dots(2)}. How many bones?")
L.step('w1-s1', "Find the bones group. Count its dots: 1, 2, 3, 4.")
L.step('w1-s2', "There are 4 bones.")
L.text('worked', 'w2-intro', f"Worked Example 2: Bones: {dots(4)}. Shells: {dots(2)}. Eggs: {dots(6)}. Which group has the most?")
L.step('w2-s1', "Count each group: 4 bones, 2 shells, 6 eggs.")
L.step('w2-s2', "6 is the biggest number. The eggs group has the most.")
L.text('worked', 'w3-intro', "Worked Example 3: Trixie sorts by color. She has a red group and a green group. She finds a green leaf. Where does it go?")
L.step('w3-s1', "She is sorting by color. The leaf is green.")
L.step('w3-s2', "It goes in the green group.")

def one(n, thing):
    """'1 bolt', '2 bolts'."""
    single = {'leaves': 'leaf'}.get(thing, thing[:-1])
    return f"{n} {single if n == 1 else thing}"

def show(groups):
    return ' '.join(f"{name}: {dots(n)}." for name, n in groups)

def count(id, groups, which, where, **more):
    name, n = groups[which]
    L.number(id, f"Trixie sorted her treasures. {show(groups)} How many {name.lower()}?", n, f"Count the dots in the {name.lower()} group: {n}.", where, **more)

def extreme(id, groups, word, where, **more):
    sizes = [n for _, n in groups]
    want = max(sizes) if word == 'most' else min(sizes)
    assert sizes.count(want) == 1, id
    right = sizes.index(want) + 1
    told = ', '.join(one(n, name.lower()) for name, n in groups)
    L.one(id, f"Trixie sorted her treasures. {show(groups)} Which group has the {word}?", [name for name, _ in groups], right,
          f"Count each group: {told}. {want} is the {'biggest' if word == 'most' else 'smallest'} number, so {groups[right - 1][0].lower()} has the {word}.", where, **more)

def place(id, rule, groups, thing, right, where, **more):
    L.one(id, f"Trixie sorts by {rule}. She has these groups: {', '.join(groups[:-1])} and {groups[-1]}. She finds {thing}. Which group does it go in?", [g[0].upper() + g[1:] for g in groups], right,
          f"She sorts by {rule}, so it goes in the group for {groups[right - 1]}.", where, **more)

count('gp1', [('Bones', 5), ('Shells', 3)], 0, 'guided', hint="Find the word Bones. Count the dots after it.")
extreme('gp2', [('Leaves', 2), ('Eggs', 7), ('Rocks', 4)], 'most', 'guided', hint="Count each group. Which number is the biggest?")
place('gp3', 'color', ['red things', 'blue things', 'yellow things'], 'a blue feather', 2, 'guided', hint="What color is the feather?")

count('ip1', [('Eggs', 6), ('Leaves', 4)], 1, 'independent')
count('ip2', [('Rocks', 3), ('Bones', 8), ('Shells', 5)], 1, 'independent')
count('ip3', [('Teeth', 9), ('Claws', 0), ('Horns', 2)], 1, 'independent')
extreme('ip4', [('Bones', 6), ('Shells', 3), ('Eggs', 5)], 'most', 'independent')
extreme('ip5', [('Leaves', 4), ('Rocks', 7), ('Teeth', 2)], 'fewest', 'independent')
extreme('ip6', [('Claws', 1), ('Horns', 5), ('Eggs', 8)], 'fewest', 'independent')
place('ip7', 'size', ['big things', 'small things'], 'a tiny pebble', 2, 'independent')
L.one('ip8', f"Trixie sorted her treasures. Eggs: {dots(4)}. Leaves: {dots(4)}. What is true?", ["There are more eggs", "There are more leaves", "The groups are equal"], 3,
      "4 eggs and 4 leaves. The numbers are the same, so the groups are equal.", 'independent')

L.written('ae1', "A grown-up gives you paper shapes in different sizes and colors. Sort them by shape. Tell a grown-up your sorting rule. Count each group. Touch each shape one time as you count. Tell which group has the most and which has the fewest. Then write the number for each group, or draw a dot for each shape. On a screen, a grown-up may type for you. On the printed page, you may draw and write on the lines.",
          ["Sorts by shape: every circle, triangle and rectangle is with its own kind, whatever its size or color.", "Says the rule, such as \"the same shapes go together\" or \"three sides here\".",
           "Counts each group while the grown-up watches, touching or moving each shape once: 2 circles, 3 triangles, 4 rectangles.", "Says the rectangles group has the most and the circles group has the fewest.",
           "Reports by saying it, and by writing the three numerals or drawing a dot for each shape."],
          "I put the same shapes together. 2 circles, 3 triangles, 4 rectangles. Rectangles have the most. Circles have the fewest.", 'apply')
L.written('ext1', "Sort the same paper shapes again in a NEW way: by color or by size. Count the new groups. Did the numbers change? Then sort a handful of other small things, no more than 20, any way you choose. Tell a grown-up your rule and what you found. On a screen, a grown-up may type for you. On the printed page, a grown-up may write your words on the lines.",
          ["Sorts the shapes by a different rule and counts the new groups.", "Tells what changed.", "Sorts other real things by a rule the child chooses and can say."],
          "Now I sorted by big and little. 4 big and 5 little. Before it was shapes. Then I sorted buttons by color.", 'extension')

COUNT = [([('Bones', 2), ('Shells', 6)], 0), ([('Eggs', 7), ('Leaves', 3)], 0), ([('Rocks', 4), ('Teeth', 9)], 1), ([('Claws', 5), ('Horns', 1)], 1),
         ([('Bones', 3), ('Eggs', 8), ('Rocks', 5)], 1), ([('Shells', 6), ('Leaves', 2), ('Teeth', 10)], 2), ([('Horns', 7), ('Claws', 4), ('Bones', 1)], 0),
         ([('Eggs', 0), ('Rocks', 6), ('Shells', 3)], 0), ([('Leaves', 9), ('Teeth', 5), ('Horns', 2)], 1), ([('Claws', 3), ('Eggs', 4), ('Bones', 7)], 2),
         ([('Rocks', 8), ('Shells', 10), ('Leaves', 2)], 1), ([('Teeth', 2), ('Bones', 9), ('Claws', 6)], 2)]
for n, (groups, which) in enumerate(COUNT, 1):
    count(f'c-count-{n}', groups, which, 'pool:count-a-group')
# The answer is in each place four times; most and fewest six times each; the answer is never told by the order of the groups.
EXTREME = [([('Bones', 7), ('Shells', 3), ('Eggs', 5)], 'most'), ([('Leaves', 2), ('Rocks', 8), ('Teeth', 6)], 'most'), ([('Claws', 4), ('Horns', 1), ('Eggs', 9)], 'most'),
           ([('Shells', 2), ('Bones', 6), ('Rocks', 4)], 'fewest'), ([('Eggs', 5), ('Leaves', 1), ('Claws', 3)], 'fewest'), ([('Teeth', 8), ('Horns', 6), ('Shells', 3)], 'fewest'),
           ([('Rocks', 10), ('Eggs', 6), ('Bones', 4)], 'most'), ([('Horns', 5), ('Claws', 7), ('Leaves', 6)], 'most'), ([('Shells', 1), ('Teeth', 3), ('Rocks', 4)], 'most'),
           ([('Bones', 0), ('Leaves', 5), ('Eggs', 2)], 'fewest'), ([('Claws', 8), ('Rocks', 5), ('Horns', 7)], 'fewest'), ([('Teeth', 7), ('Shells', 9), ('Bones', 4)], 'fewest')]
for n, (groups, word) in enumerate(EXTREME, 1):
    extreme(f'c-extreme-{n}', groups, word, 'pool:most-or-fewest')
PLACE = [('color', ['red things', 'green things', 'brown things'], 'a red berry', 1), ('color', ['white things', 'black things', 'green things'], 'a black rock', 2),
         ('color', ['yellow things', 'blue things', 'brown things'], 'a brown bone', 3), ('size', ['big things', 'small things'], 'a huge log', 1),
         ('size', ['big things', 'small things'], 'a tiny seed', 2), ('kind', ['bones', 'shells', 'eggs'], 'a snail shell', 2),
         ('kind', ['leaves', 'rocks', 'teeth'], 'a sharp tooth', 3), ('kind', ['eggs', 'leaves', 'bones'], 'a spotted egg', 1),
         ('color', ['red things', 'green things', 'brown things'], 'a green egg', 2), ('kind', ['rocks', 'eggs', 'leaves'], 'a red leaf', 3)]
for n, (rule, groups, thing, right) in enumerate(PLACE, 1):
    place(f'c-place-{n}', rule, groups, thing, right, 'pool:where-it-goes')
L.check({"count-a-group": 3, "most-or-fewest": 3, "where-it-goes": 2}, {"count-a-group": 1, "most-or-fewest": 2, "where-it-goes": 1}, ['count-a-group', 'most-or-fewest', 'where-it-goes'])

def gc(id, a, b, which, where='game'):
    name, n = [a, b][which]
    L.number(id, f"{a[0]}: {dots(a[1])}  {b[0]}: {dots(b[1])}  How many {name.lower()}?", n, (f"There is {one(n, name.lower())}." if n == 1 else f"There are {n} {name.lower()}."), where)
def gm(id, a, b, word, where='game'):
    right = 1 if (a[1] > b[1]) == (word == 'more') else 2
    L.one(id, f"{a[0]}: {dots(a[1])}  {b[0]}: {dots(b[1])}  Which group has {word}?", [a[0], b[0]], right, f"{[a, b][right - 1][0]} has {word}.", where)
gc('k-tut', ('Bones', 2), ('Eggs', 1), 0)
gc('k-a1', ('Bones', 3), ('Eggs', 2), 1); gc('k-a2', ('Shells', 4), ('Rocks', 1), 0); gm('k-a3', ('Bones', 2), ('Eggs', 4), 'more'); gm('k-a4', ('Leaves', 5), ('Rocks', 3), 'fewer')
gc('k-b1', ('Teeth', 6), ('Horns', 3), 0); gc('k-b2', ('Claws', 2), ('Shells', 7), 1); gm('k-b3', ('Eggs', 6), ('Bones', 5), 'more'); gm('k-b4', ('Rocks', 3), ('Leaves', 7), 'fewer')
gm('k-boss-1', ('Shells', 8), ('Teeth', 6), 'fewer'); gm('k-boss-2', ('Horns', 4), ('Claws', 9), 'more'); gc('k-boss-3', ('Bones', 5), ('Eggs', 9), 1); gc('k-boss-4', ('Rocks', 10), ('Leaves', 8), 0)
gc('k-x1', ('Eggs', 5), ('Bones', 2), 0, 'bonus:k-bonus'); gm('k-x2', ('Shells', 3), ('Rocks', 6), 'more', 'bonus:k-bonus')
gm('k-x3', ('Teeth', 7), ('Horns', 4), 'fewer', 'bonus:k-bonus'); gc('k-x4', ('Claws', 1), ('Leaves', 6), 1, 'bonus:k-bonus')
L.stage('sort-1', [('tutorial', ['k-tut']), ('main', ['k-a1', 'k-a2']), ('main', ['k-a3', 'k-a4']), ('boss', ['k-boss-1', 'k-boss-2'])])
L.stage('sort-2', [('main', ['k-b1', 'k-b2']), ('main', ['k-b3', 'k-b4']), ('bonus', ('k-bonus', 2)), ('boss', ['k-boss-3', 'k-boss-4'])])

NOTES = {
    "estimatedTimeMinutes": "20 minutes, in one or two short sittings",
    "howToIntroduce": [
        "Read every part of this lesson aloud. Your child is not expected to read it alone.",
        "Start with real things. Tip out a handful of mixed buttons, blocks or socks and ask, \"How could we sort these?\" Let your child choose the rule.",
        "Before \"Apply and explain\", cut 9 paper shapes: 2 circles, 3 triangles and 4 rectangles. Do not tell your child how many there are of each; the lesson pages do not say either. Watch your child count each shape once. Make them different sizes and colors, so that color and size do not match the shape groups. Florida asks that sorting include shapes sorted by what makes each shape what it is.",
        "After sorting, count each group together, then ask which has more, which has fewer, and whether any are equal.",
        "Your child reports by saying it and by writing the numbers or drawing a dot for each thing. Making a graph is not expected.",
        "Keep each group to 10 or fewer and the whole pile to 20 or fewer.",
        "This lesson's questions do not use shape pictures. The shape sorting is the hands-on task.",
        "In the questions each group is a word followed by dots, one dot for each thing. No totals are printed. If a screen reader does not speak each dot, set out the same number of small things for each group.",
        "In \"Apply and explain\" your child sorts the paper shapes by shape, counts, compares and reports. The app keeps what is typed and does not mark it. Tick each line of the answer key as you see or hear it.",
    ],
    "commonMisconceptions": [
        {"misconception": "Changing the sorting rule part-way, such as starting with color and ending with size.", "coachingPrompt": "How are the things in this group alike? Does this one fit?"},
        {"misconception": "Thinking the group that takes up more room has more.", "coachingPrompt": "Let us count each group and compare the numbers."},
        {"misconception": "Mixing up most and fewest.", "coachingPrompt": "Most is the biggest number. Which number is biggest?"},
        {"misconception": "Leaving out a group that has 0.", "coachingPrompt": "How many claws did Trixie find? None. What number means none?"},
    ],
    "checkCoverage": [
        "Each mastery check has 8 questions. Your child passes with no more than 2 wrong. Read each question aloud.",
        "Three questions show two or three sorted groups as dots and ask how many are in one named group. Your child enters the number.",
        "Three questions show three groups and ask which has the most or the fewest. Most and fewest are asked equally often, and the answer is in each place equally often.",
        "Two questions give a sorting rule and ask which group a new thing goes in.",
        "The check shows that your child can read sorted groups, count and compare them. Sorting real shapes and things and reporting the result is for you to see in \"Apply and explain\".",
    ],
}

if __name__ == '__main__':
    print(L.write(sys.argv[1], NOTES, None))
