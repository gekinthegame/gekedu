"""Grade 1 Math M3-L07, MA.1.DP.1.2: python3 l07.py <candidate root>."""
import re
import sys
from g1math import Lesson, places, put, trio

NB = '\u00a0'


def pictures(n):
    """A pictograph row: one picture for each thing, held together on one line."""
    return (NB + ' ').join(['●'] * n)


def groups(n):
    g, s = divmod(n, 5)
    words = []
    if g:
        words.append(f"{g} group{'' if g == 1 else 's'} of five")
    if s:
        words.append(f"{s} single mark{'' if s == 1 else 's'}")
    return ' and '.join(words)


def shown(kind, data, what):
    """The chart in words: a pictograph as rows of pictures, a tally chart as groups of five and single marks."""
    if kind == 'pictograph':
        rows = '; '.join(f'{name}: {pictures(n)}' for name, n in data.items())
        return f"A pictograph of {what}, one picture for each. {rows}."
    rows = '; '.join(f'{name}: {groups(n)}' for name, n in data.items())
    return f"A tally chart of {what}. {rows}."


def safe(prompt, answer):
    """The answer must not be a number said in the question (Chad's probe: first, last, largest, smallest)."""
    assert answer not in [int(x) for x in re.findall(r'\d+', prompt)], (prompt, answer)
    return prompt


L = Lesson(3, 7, 'Who Saw the Most? Reading Tally Marks and Pictographs',
           {"skill": 'g1.math.dp.interpret_tally_pictograph', "standard": 'MA.1.DP.1.2', "prerequisites": ['MA.1.DP.1.1', 'MA.1.NSO.2.2'],
            "habits": ['MA.K12.MTR.4.1']})

L.text('goal', 'g-world', "The Coral Reef Voyagers have made tally charts and pictographs of the reef. Now Marina asks questions about them: how many animals were seen in all, and how many more of one kind than another?")
L.text('goal', 'g-goal', "Goal: I can read a tally chart or a pictograph, add to find the total, and subtract to compare two rows.")
L.items('goal', 'g-before', ["You can read tally marks and pictographs.", "You can add and subtract within 20.", "A grown-up reads this lesson aloud with you."])
L.word('g-word1', 'Total', "How many in all. Add the rows to find it.")
L.word('g-word2', 'Compare', "Find how many more or how many fewer one row has than another. Subtract to find it.")

L.text('teach', 't-head', "Marina's Chart Questions")
L.items('teach', 't-chart', ["First count each row.", "In all or total: add the rows.", "How many more or how many fewer: subtract the smaller row from the bigger row.",
                             "Most is the biggest row. Fewest is the smallest row."])
L.text('teach', 't-idea1', "1. A tally chart: crabs, 1 group of five and 2 single marks, so 7. Fish, 4 single marks, so 4. Count each row before you answer.")
L.text('teach', 't-idea2', "2. Total: 7 crabs and 4 fish. 7 + 4 = 11 animals in all.")
L.text('teach', 't-idea3', "3. Compare: how many more crabs than fish? 7 − 4 = 3. There are 3 more crabs. That also means 3 fewer fish.")
L.text('teach', 't-idea4', "4. In a pictograph with lined-up rows, the longest row has the most. You can see the extra pictures at the end of the longer row: those are how many more.")

L.text('worked', 'w1-intro', "Worked Example 1: A pictograph of shells. Pink: 6 pictures. White: 3 pictures. Striped: 5 pictures. How many shells in all?")
L.step('w1-s1', "Count each row: 6, 3 and 5.")
L.step('w1-s2', "Add: 6 + 3 = 9, and 9 + 5 = 14. There are 14 shells.")
L.text('worked', 'w2-intro', "Worked Example 2: In the same pictograph, how many fewer white shells than pink shells?")
L.step('w2-s1', "Pink has 6. White has 3.")
L.step('w2-s2', "6 − 3 = 3. There are 3 fewer white shells.")

# Each chart is used in one part only: teaching, the worksheet, the checks and the game practice.
p = shown('pictograph', {'Dolphins': 5, 'Whales': 3}, 'sea animals')
L.number('gp1', safe(f"{p} How many sea animals are there in all?", 8), 8, "5 dolphins and 3 whales: 5 + 3 = 8.", 'guided', hint="Count each row, then add.")
p = shown('tally', {'Sharks': 9, 'Rays': 4}, 'fish')
L.number('gp2', safe(f"{p} How many more sharks than rays are there?", 5), 5, "Sharks: 9. Rays: 4. 9 − 4 = 5 more sharks.", 'guided', hint="Count each row, then subtract.")
p = shown('pictograph', {'Snails': 4, 'Clams': 7, 'Crabs': 2}, 'animals on the rocks')
L.one('gp3', f"{p} Which row has the most?", ['Snails', 'Clams', 'Crabs'], 2, "Clams has the longest row: 7.", 'guided', hint="Which row is longest?")
p = shown('tally', {'Gulls': 6, 'Pelicans': 9}, 'birds')
L.number('ip1', safe(f"{p} How many birds are there in all?", 15), 15, "Gulls: 6. Pelicans: 9. 6 + 9 = 15.", 'independent')
p = shown('pictograph', {'Starfish': 9, 'Urchins': 2}, 'animals in a tide pool')
L.number('ip2', safe(f"{p} How many fewer urchins than starfish are there?", 7), 7, "Starfish: 9. Urchins: 2. 9 − 2 = 7 fewer urchins.", 'independent')
p = shown('tally', {'Eels': 3, 'Octopuses': 5, 'Squid': 4}, 'sea animals')
L.number('ip3', safe(f"{p} How many sea animals are there in all?", 12), 12, "3 + 5 + 4 = 12.", 'independent')
p = shown('pictograph', {'Red': 6, 'Blue': 3, 'Green': 2}, 'boats')
L.number('ip4', safe(f"{p} How many red and green boats are there together?", 8), 8, "Red: 6. Green: 2. 6 + 2 = 8.", 'independent')
p = shown('tally', {'Turtles': 11, 'Seals': 7}, 'animals on the beach')
L.number('ip5', safe(f"{p} How many more turtles than seals are there?", 4), 4, "Turtles: 11. Seals: 7. 11 − 7 = 4 more turtles.", 'independent')
p = shown('pictograph', {'Pearls': 4, 'Coins': 9}, 'treasures')
L.number('ip6', safe(f"{p} How many treasures are there in all?", 13), 13, "4 + 9 = 13.", 'independent')
p = shown('tally', {'Lobsters': 2, 'Shrimp': 6, 'Crabs': 5}, 'animals in the net')
L.one('ip7', f"{p} Which row has the fewest?", ['Shrimp', 'Crabs', 'Lobsters'], 3, "Lobsters: 2, the smallest count.", 'independent')
p = shown('pictograph', {'Kelp': 7, 'Coral': 4}, 'plants and corals')
L.number('ip8', safe(f"{p} How many fewer corals than kelp plants are there?", 3), 3, "Kelp: 7. Coral: 4. 7 − 4 = 3 fewer corals.", 'independent')

L.written('ae1', "Use the tally chart or pictograph you made from real data, or make a new one with a grown-up. Then answer three questions about it out loud: How many in all? Which group has the most? How many more does that group have than the group with the fewest? Show the addition and the subtraction you used. On a screen, a grown-up may type for you. On the printed page, write each answer and its number sentence.",
          ["Counts each row of the chart correctly.", "Finds the total with an addition sentence.",
           "Names the group with the most.", "Finds how many more with a subtraction sentence."],
          "Apples 6, bananas 3, grapes 2. In all: 6 + 3 + 2 = 11. Apples has the most. 6 − 2 = 4 more apples than grapes.", 'apply')
L.written('ext1', "A tally chart shows 9 crabs. A pictograph of the same beach shows 5 more fish than crabs. How many fish are there, and how many crabs and fish in all? On a screen, a grown-up may type for you.",
          ["Says 14 fish.", "Says 23 crabs and fish in all, shown with 9 + 14."],
          "Fish: 9 + 5 = 14. In all: 9 + 14 = 23.", 'extension')

TOTAL = [('pictograph', {'Crabs': 4, 'Fish': 6, 'Turtles': 3}, 'sea animals', None),
         ('tally', {'Seals': 8, 'Otters': 6}, 'animals on the rocks', None),
         ('pictograph', {'Pink': 5, 'White': 2, 'Striped': 7}, 'shells', None),
         ('tally', {'Clownfish': 12, 'Tangs': 5}, 'fish', None),
         ('pictograph', {'Gulls': 7, 'Terns': 8}, 'birds', None),
         ('tally', {'Jellyfish': 3, 'Squid': 9, 'Eels': 6}, 'sea animals', ('Jellyfish', 'Eels')),
         ('pictograph', {'Snails': 6, 'Clams': 5, 'Mussels': 4}, 'shellfish', ('Snails', 'Mussels')),
         ('tally', {'Dolphins': 10, 'Whales': 4, 'Sharks': 3}, 'sea animals', None),
         ('pictograph', {'Sand': 9, 'Rock': 3}, 'beach finds', None),
         ('tally', {'Red': 7, 'Yellow': 2, 'Orange': 8}, 'starfish', ('Yellow', 'Orange'))]
for i, (kind, data, what, pair) in enumerate(TOTAL, 1):
    p = shown(kind, data, what)
    if pair:
        a, b = pair
        ans = data[a] + data[b]
        q, why = f"How many {a.lower()} and {b.lower()} are there together?", f"{a}: {data[a]}. {b}: {data[b]}. {data[a]} + {data[b]} = {ans}."
    else:
        ans = sum(data.values())
        q = f"How many {what} are there in all?"
        why = ' + '.join(str(n) for n in data.values()) + f" = {ans}."
    L.number(f'c-total-{i:02d}', safe(f"{p} {q}", ans), ans, why, 'pool:chart-total')

COMPARE = [('pictograph', {'Crabs': 9, 'Lobsters': 4}, 'animals in the trap', ('Crabs', 'Lobsters', 'more')),
           ('tally', {'Turtles': 13, 'Seals': 6}, 'animals on the sand', ('Turtles', 'Seals', 'more')),
           ('pictograph', {'Blue': 3, 'Green': 8, 'Yellow': 5}, 'fish', ('Blue', 'Green', 'fewer')),
           ('tally', {'Pelicans': 7, 'Gulls': 15}, 'birds', ('Pelicans', 'Gulls', 'fewer')),
           ('pictograph', {'Snails': 6, 'Starfish': 2, 'Urchins': 7}, 'tide pool animals', ('Urchins', 'Starfish', 'more')),
           ('tally', {'Sharks': 4, 'Rays': 12}, 'fish', ('Rays', 'Sharks', 'more')),
           ('pictograph', {'Pearls': 2, 'Coins': 8}, 'treasures', ('Pearls', 'Coins', 'fewer')),
           ('tally', {'Otters': 9, 'Dolphins': 17}, 'sea animals', ('Otters', 'Dolphins', 'fewer')),
           ('pictograph', {'Shells': 7, 'Stones': 3, 'Sticks': 6}, 'beach finds', ('Shells', 'Stones', 'more')),
           ('tally', {'Squid': 8, 'Octopuses': 14}, 'sea animals', ('Squid', 'Octopuses', 'fewer'))]
for i, (kind, data, what, (a, b, word)) in enumerate(COMPARE, 1):
    p = shown(kind, data, what)
    ans = abs(data[a] - data[b])
    q = f"How many {word} {a.lower()} than {b.lower()} are there?"
    big, small = (a, b) if data[a] > data[b] else (b, a)
    why = f"{big}: {data[big]}. {small}: {data[small]}. {data[big]} − {data[small]} = {ans}."
    L.number(f'c-compare-{i:02d}', safe(f"{p} {q}", ans), ans, why, 'pool:chart-compare')
L.check({"chart-total": 4, "chart-compare": 4}, {"chart-total": 2, "chart-compare": 3}, ['chart-total', 'chart-compare'])

PLAY = [('pictograph', {'Seals': 5, 'Otters': 4}, 'animals', 'total'), ('tally', {'Crabs': 6, 'Fish': 7}, 'animals', 'total'),
        ('pictograph', {'Gulls': 3, 'Terns': 6, 'Ducks': 2}, 'birds', 'total'), ('tally', {'Pink': 10, 'White': 5}, 'shells', 'total'),
        ('pictograph', {'Red': 9, 'Blue': 7}, 'boats', 'total'), ('tally', {'Eels': 4, 'Rays': 3, 'Sharks': 6}, 'fish', 'total'),
        ('pictograph', {'Clams': 9, 'Snails': 3}, 'shellfish', 'compare'), ('tally', {'Whales': 5, 'Dolphins': 12}, 'sea animals', 'compare'),
        ('pictograph', {'Kelp': 8, 'Coral': 5}, 'plants', 'compare'), ('tally', {'Turtles': 16, 'Seals': 9}, 'animals', 'compare'),
        ('pictograph', {'Coins': 4, 'Pearls': 6}, 'treasures', 'compare'), ('tally', {'Squid': 11, 'Octopuses': 7}, 'animals', 'compare')]
spots = places(len(PLAY), 3, 'm3-l07')
for n, (kind, data, what, sort) in enumerate(PLAY):
    p = shown(kind, data, what)
    names = list(data)
    if sort == 'total':
        ans, q, pool = sum(data.values()), f"How many {what} are there in all?", 'chart-total'
    else:
        big, small = sorted(names[:2], key=lambda k: -data[k])
        ans, q, pool = data[big] - data[small], f"How many more {big.lower()} than {small.lower()} are there?", 'chart-compare'
    wrongs, _ = trio(ans, n, near=(1, 2))
    L.one(f'play-m3-l07-{n + 1:02d}', f"{p} {q}", [str(v) for v in put(ans, wrongs, spots[n])], spots[n], f"The answer is {ans}.", f'practice:{pool}')

NOTES = {
    "estimatedTimeMinutes": "20 to 25 minutes",
    "howToIntroduce": [
        "Read every part of this lesson aloud, including each chart row. Your child is not expected to read it alone.",
        "When a question shows a tally chart in words, it may help to draw the tally marks on paper as you read each row.",
        "Ask your child to count every row first and say the numbers, then decide: does the question ask for all of them (add) or for how many more or fewer (subtract)?",
        "With a pictograph, line the rows up and point to the extra pictures at the end of the longer row: that is how many more.",
        "In \"Apply and explain\" your child answers questions about a chart made from real data. The app keeps what is typed and does not mark it. Tick each line of the answer key as you see it.",
    ],
    "commonMisconceptions": [
        {"misconception": "Adding when the question asks how many more.", "coachingPrompt": "Do we want all of them together, or the difference between two rows?"},
        {"misconception": "Counting a group of five tally marks as 1.", "coachingPrompt": "How many marks are in a group of five? Count it as 5."},
        {"misconception": "Adding every row when the question asks about only two rows.", "coachingPrompt": "Which rows does the question name? Use only those."},
    ],
    "checkCoverage": [
        "Each mastery check has 8 questions; your child passes with no more than 2 wrong. Each review check has 5 questions; your child passes with no more than 1 wrong. Read each question and chart aloud.",
        "Half the questions find a total from a tally chart or pictograph, and half compare two rows with how many more or how many fewer. Numbers stay within 20.",
        "The worksheet, the checks and any game practice use different charts.",
        "Asking and answering questions about a chart of real data is in \"Apply and explain\" and is for you to watch.",
    ],
}

if __name__ == '__main__':
    print(L.write(sys.argv[1], NOTES, None))
