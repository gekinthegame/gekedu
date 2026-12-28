"""Kindergarten Computer Science M4-L02, SC.K.PE.2.2: python3 l02.py <candidate root>."""
import sys
from gkcs import Lesson, places, put

L = Lesson(4, 2, "Tally Marks and Picture Graphs: Which Has More?",
           {"skill": 'gk.computer-science.pe.compare_data_representations', "standard": 'SC.K.PE.2.2', "prerequisites": ['SC.K.PE.2.1']})


def tally(n):
    return " ".join("|" * n)


def stars(n):
    return " ".join("*" * n)


L.text('goal', 'g-world', "Nora wants to know which snack the Magnifier Club likes best. She asks each friend. Every time a friend says a snack, Nora makes one mark next to it. Apples get 4 marks. Crackers get 2 marks. \"I can see it right away,\" says Nora. \"Apples have more.\"")
L.text('goal', 'g-goal', "Goal: I can read tally marks and picture graphs, and use them to tell which has more, which has fewer and how many.")
L.items('goal', 'g-before', ["Think of data: information you collect.", "A grown-up reads this lesson aloud with you. Point to each mark and count."])
L.word('g-word1', 'Tally mark', "One line you make for each thing you count: |.")
L.word('g-word2', 'Picture graph', "A chart that uses one small picture for each thing. Here the picture is a star: *.")
L.word('g-word3', 'Compare', "To look at two groups and tell which has more, which has fewer, or if they are the same.")
L.word('g-word4', 'Fewer', "Not as many.")

L.text('teach', 't-head', "Two Ways to Show Data")
L.items('teach', 't-chart', [
    f"Tally marks. Apples: {tally(4)}",
    f"Tally marks. Crackers: {tally(2)}",
    f"Picture graph. Apples: {stars(4)}",
    f"Picture graph. Crackers: {stars(2)}",
])
L.text('teach', 't-idea1', "1. A tally mark is one line for one thing you count. Three friends chose grapes, so grapes get three marks: | | |.")
L.text('teach', 't-idea2', "2. To read a tally, count the marks. | | | | is 4.")
L.text('teach', 't-idea3', "3. When people get to five, they draw the fifth mark across the other four. That makes a bundle of five. One bundle and 2 more marks is 7. Your grown-up can show you a bundle on paper.")
L.text('teach', 't-idea4', "4. A picture graph uses one small picture for each thing. In this lesson the picture is a star, and each star stands for one. * * * is 3.")
L.text('teach', 't-idea5', "5. To compare is to tell which has more, which has fewer, or if they are the same. The row with more marks or more stars has more.")
L.text('teach', 't-idea6', "6. To find how many more, match the marks one to one and count the ones left over. 4 marks and 2 marks: 2 are left over. 4 is 2 more than 2.")
L.text('teach', 't-idea7', "7. Tally marks and picture graphs can show the same data. Apples | | | | and Apples * * * * both mean 4 friends chose apples.")
L.text('teach', 't-idea8', "8. Showing data this way helps you compare at a look. A computer can make charts like these from data too.")

L.text('worked', 'w1-intro', f"Worked Example 1: Nora's tally says Apples: {tally(4)}. Crackers: {tally(2)}. Which snack did more friends choose?")
L.step('w1-s1', "Count the marks. Apples have 4. Crackers have 2.")
L.step('w1-s2', "4 is more than 2. More friends chose apples.")
L.text('worked', 'w2-intro', f"Worked Example 2: A picture graph says Cats: {stars(3)}. Dogs: {stars(1)}. Each star stands for one friend. How many more friends have cats than dogs?")
L.step('w2-s1', "Count the stars. Cats have 3. Dogs have 1.")
L.step('w2-s2', "Match one cat star to the dog star. 2 cat stars are left over. 2 more friends have cats.")
L.text('worked', 'w3-intro', f"Worked Example 3: Nora's tally for grapes is {tally(3)}. How does that look in a picture graph?")
L.step('w3-s1', "Count the marks: 3.")
L.step('w3-s2', f"Draw one star for each: Grapes: {stars(3)}.")


def ask(id, prompt, right, wrongs, place, why, where, **more):
    L.one(id, prompt, put(right, wrongs, place), place, why, where, **more)


ask('gp1', f"Count the tally marks: {tally(3)}. How many?", "3", ["2", "4"], 2,
    "There are 3 marks.", 'guided', hint="Point to each mark and count.")
ask('gp2', f"Red: {tally(1)}. Blue: {tally(4)}. Which color has more marks?", "Blue", ["Red", "They are the same"], 1,
    "Blue has 4 marks. Red has 1.", 'guided', hint="Count each row.")
ask('gp3', f"Each star stands for one bird. Robins: {stars(2)}. How many robins?", "2", ["1", "3"], 3,
    "There are 2 stars, so there are 2 robins.", 'guided', hint="One star is one bird.")

ask('ip1', "What is a tally mark?", "One line for each thing you count", ["A kind of pencil", "A star in the sky"], 1, "A tally mark is one line for one thing you count.", 'independent')
ask('ip2', f"Hats: {tally(2)}. Coats: {tally(3)}. Which has fewer?", "Hats", ["Coats", "They are the same"], 3, "Hats have 2 marks. Coats have 3. 2 is fewer.", 'independent')
ask('ip3', f"Each star stands for one friend. Bikes: {stars(4)}. Scooters: {stars(4)}. Which has more?", "They are the same", ["Bikes", "Scooters"], 2, "Both rows have 4 stars.", 'independent')
ask('ip4', "A tally has one bundle of five and 1 more mark. How many is that?", "6", ["5", "2"], 1, "A bundle is 5. One more makes 6.", 'independent')
ask('ip5', f"Sun: {tally(4)}. Rain: {tally(1)}. How many more marks does sun have than rain?", "3", ["4", "5"], 2, "Match one sun mark to the rain mark. 3 are left over.", 'independent')
ask('ip6', f"Nora's tally for pears is {tally(2)}. Which picture graph row shows the same number?", f"Pears: {stars(2)}", [f"Pears: {stars(1)}", f"Pears: {stars(4)}"], 3, "2 marks and 2 stars both mean 2.", 'independent')
ask('ip7', "What does \"compare\" mean?", "Tell which has more or fewer", ["Count only one group", "Draw a star"], 1, "To compare is to tell which has more, which has fewer, or if they are the same.", 'independent')
ask('ip8', "In this lesson, what does each star in a picture graph stand for?", "One thing", ["Five things", "Nothing at all"], 2, "Each star stands for one.", 'independent')

L.written('ae1', "Collect real data and show it two ways, with a grown-up. One: choose two or three groups to count, such as forks, spoons and cups on the table, or the favorite fruit of people in your family. Two: make a tally. One mark for each. Three: show the same data as a picture graph. One star or one small picture for each. Four: compare. Tell which has more, which has fewer, and how many more. If you do not draw, tell your grown-up where each mark goes. A grown-up may type what you found. On the printed page, draw your tally and your picture graph.",
          ["Collects real counts for two or three groups.", "Makes a tally with one mark for each thing, and the marks match the counts.", "Shows the same data as a picture graph with one picture for each thing.",
           "Compares: says which has more and which has fewer, and how many more for at least one pair.", "Directing you to make the marks counts. A bundle of five is welcome but not needed."],
          "Forks 3, spoons 4, cups 2. I made the marks. Then I made stars. Spoons have the most. Cups have the fewest. Spoons have 2 more than cups.", 'apply')
L.written('ext1', "Ask a question with your charts. Look at the tally or picture graph you made. Make up a question about it for your grown-up, such as \"Which has fewer?\" or \"How many are there in all?\" Tell them if their answer is right, and show how you know. A grown-up may type the question. On the printed page, draw the row that answers it.",
          ["Asks a question the chart can answer.", "Checks the grown-up's answer against the chart.", "Shows how to know, by counting or matching marks.", "Uses the words more, fewer or the same."],
          "I asked which has fewer, cups or forks. Dad said forks. I said no, cups have 2 marks and forks have 3.", 'extension')


def chart(rows, mark):
    return " ".join(f"{name}: {mark(n)}." for name, n in rows)


def build(pool, tag, mark, lead, sets, seed):
    """sets: (intro, unit, rows, kind, extra). kind is most, fewest, count or more."""
    for n, ((intro, unit, rows, kind, extra), place) in enumerate(zip(sets, places(len(sets), 3, seed)), 1):
        names = [r[0] for r in rows]
        counts = dict(rows)
        assert len(set(counts.values())) == 3, rows
        top = max(rows, key=lambda r: r[1])[0]
        low = min(rows, key=lambda r: r[1])[0]
        if kind == 'most':
            q, right, wrongs = f"Which has the most {unit}?", top, [x for x in names if x != top]
            why = f"{top} has {counts[top]}. That is the most."
        elif kind == 'fewest':
            q, right, wrongs = f"Which has the fewest {unit}?", low, [x for x in names if x != low]
            why = f"{low} has {counts[low]}. That is the fewest."
        elif kind == 'count':
            q, right = f"How many {unit} are next to {extra}?", str(counts[extra])
            wrongs = [str(counts[x]) for x in names if x != extra]
            why = f"Count the {unit} for {extra}: {counts[extra]}."
        else:
            a, b = extra
            diff = counts[a] - counts[b]
            assert diff > 0
            wrongs = [str(v) for v in (counts[a], counts[b], diff + 1, diff - 1) if v != diff and v > 0][:2]
            q, right = f"How many more {unit} are next to {a} than next to {b}?", str(diff)
            why = f"{a} has {counts[a]} and {b} has {counts[b]}. Match them one to one. {diff} left over."
        ask(f'{tag}-{n}', f"{intro} {lead}{chart(rows, mark)} {q}", right, wrongs if n % 2 else wrongs[::-1], place, why, f'pool:{pool}')


TALLY = [("Nora made a tally of the pets her friends have.", "marks", [("Cats", 3), ("Dogs", 4), ("Fish", 1)], 'most', None),
         ("Sam made a tally of the cars that went by.", "marks", [("Red", 2), ("Blue", 1), ("Gray", 4)], 'fewest', None),
         ("Mia made a tally of the birds at the feeder.", "marks", [("Robins", 4), ("Crows", 1), ("Doves", 2)], 'more', ("Robins", "Crows")),
         ("Ben made a tally of the weather this week.", "marks", [("Sun", 4), ("Rain", 2), ("Snow", 1)], 'count', "Rain"),
         ("Ana made a tally of the shoes by the door.", "marks", [("Boots", 1), ("Clogs", 2), ("Flats", 3)], 'most', None),
         ("Leo made a tally of the fruit in the bowl.", "marks", [("Pears", 3), ("Plums", 4), ("Limes", 2)], 'fewest', None),
         ("Tam made a tally of the toys on the rug.", "marks", [("Balls", 2), ("Dolls", 4), ("Bikes", 3)], 'most', None),
         ("Nora made a tally of the hats in the lost box.", "marks", [("Green", 4), ("White", 1), ("Black", 3)], 'more', ("Green", "Black")),
         ("Sam made a tally of his friends' favorite games.", "marks", [("Tag", 1), ("Hide", 3), ("Race", 2)], 'fewest', None),
         ("Mia made a tally of the bugs in the garden.", "marks", [("Ants", 4), ("Bees", 1), ("Flies", 2)], 'count', "Ants"),
         ("Ben made a tally of the shapes on his page.", "marks", [("Circles", 2), ("Squares", 3), ("Ovals", 4)], 'most', None),
         ("Ana made a tally of the drinks at lunch.", "marks", [("Milk", 3), ("Juice", 1), ("Water", 4)], 'fewest', None)]
build('tally-marks', 'c-tally', tally, "", TALLY, 421)

GRAPH = [("Nora made a picture graph of favorite fruits.", "stars", [("Apples", 2), ("Grapes", 4), ("Melons", 3)], 'fewest', None),
         ("Sam made a picture graph of how his friends get to school.", "stars", [("Bus", 4), ("Car", 3), ("Walk", 1)], 'most', None),
         ("Mia made a picture graph of favorite colors.", "stars", [("Pink", 1), ("Blue", 3), ("Gold", 4)], 'count', "Pink"),
         ("Ben made a picture graph of the pets on his street.", "stars", [("Dogs", 4), ("Cats", 2), ("Birds", 1)], 'more', ("Dogs", "Cats")),
         ("Ana made a picture graph of the books she read.", "stars", [("Animal books", 3), ("Space books", 2), ("Truck books", 4)], 'fewest', None),
         ("Leo made a picture graph of favorite seasons.", "stars", [("Spring", 2), ("Summer", 4), ("Winter", 1)], 'most', None),
         ("Tam made a picture graph of the snacks her friends chose.", "stars", [("Nuts", 3), ("Figs", 1), ("Corn", 2)], 'fewest', None),
         ("Nora made a picture graph of the clues she found each day.", "stars", [("Monday", 1), ("Tuesday", 4), ("Friday", 2)], 'more', ("Tuesday", "Monday")),
         ("Sam made a picture graph of the balls in the gym.", "stars", [("Soccer", 3), ("Tennis", 4), ("Beach", 1)], 'most', None),
         ("Mia made a picture graph of the trees in the park.", "stars", [("Oak", 2), ("Pine", 3), ("Palm", 4)], 'count', "Palm"),
         ("Ben made a picture graph of his stickers.", "stars", [("Moons", 4), ("Suns", 2), ("Hearts", 3)], 'fewest', None),
         ("Ana made a picture graph of the boats on the lake.", "stars", [("Sail", 1), ("Row", 2), ("Motor", 3)], 'most', None)]
build('picture-graphs', 'c-graph', stars, "Each star stands for one. ", GRAPH, 422)

# The same data shown two ways, bundles of five, and what the charts are for.
BOTH = [(f"Nora's tally for cats is {tally(3)}. Which picture graph row shows the same number?", f"Cats: {stars(3)}", [f"Cats: {stars(2)}", f"Cats: {stars(4)}"], "3 marks and 3 stars both mean 3."),
        (f"Sam's tally for buses is {tally(1)}. Which picture graph row shows the same number?", f"Buses: {stars(1)}", [f"Buses: {stars(2)}", f"Buses: {stars(3)}"], "1 mark and 1 star both mean 1."),
        (f"Mia's tally for plums is {tally(4)}. Which picture graph row shows the same number?", f"Plums: {stars(4)}", [f"Plums: {stars(2)}", f"Plums: {stars(3)}"], "4 marks and 4 stars both mean 4."),
        (f"Ben's picture graph row is Kites: {stars(2)}. Which tally shows the same number?", f"Kites: {tally(2)}", [f"Kites: {tally(1)}", f"Kites: {tally(3)}"], "2 stars and 2 marks both mean 2."),
        (f"Ana's picture graph row is Frogs: {stars(4)}. Which tally shows the same number?", f"Frogs: {tally(4)}", [f"Frogs: {tally(3)}", f"Frogs: {tally(1)}"], "4 stars and 4 marks both mean 4."),
        ("A tally has one bundle of five and 2 more marks. How many is that?", "7", ["5", "2"], "A bundle is 5. Two more makes 7."),
        ("Leo counts 5 ducks. How does he show 5 with tally marks?", "Four marks and one mark across them", ["Five stars in a ring", "One very long mark"], "The fifth mark goes across the other four to make a bundle."),
        ("Why does Nora make a tally or a picture graph of her data?", "So she can compare the groups at a look", ["So the data goes away", "So she can stop counting forever"], "Charts help you compare at a look."),
        ("Tam counted 3 red cars. She wants to make a tally. What does she draw?", "| | |", ["| |", "| | | |"], "One mark for each car: 3 marks."),
        (f"A tally says Dogs: {tally(2)}. A picture graph says Dogs: {stars(2)}. Do they show the same data?", "Yes. Both show 2 dogs", ["No. The tally shows more", "No. The stars show more"], "2 marks and 2 stars both mean 2.")]
for n, ((prompt, right, wrongs, why), place) in enumerate(zip(BOTH, places(len(BOTH), 3, 423)), 1):
    ask(f'c-both-{n}', prompt, right, wrongs if n % 2 else wrongs[::-1], place, why, 'pool:two-ways-to-show-data')
L.check({"tally-marks": 3, "picture-graphs": 3, "two-ways-to-show-data": 2}, {"tally-marks": 1, "picture-graphs": 1, "two-ways-to-show-data": 2},
        ['tally-marks', 'picture-graphs', 'two-ways-to-show-data'])

NOTES = {
    "estimatedTimeMinutes": "20 minutes, in one or two short sittings, with about 5 minutes of making a tally and a picture graph",
    "howToIntroduce": [
        "Read every part of this lesson aloud. Your child is not expected to read it alone.",
        "The standard asks children to use different data representations to make comparisons, and names tally marks and pictographs. A pictograph is called a picture graph in this lesson.",
        "The charts in the questions are written on one line, such as \"Cats: | | |. Dogs: | |.\" Read the name, then let your child point to each mark and count. Copying a chart onto paper with one row under another makes it easier to compare.",
        "Tally rows in the questions have 1 to 4 marks, so that every mark can be shown plainly. The bundle of five, where the fifth mark crosses the other four, is taught in words. Please draw one on paper for your child.",
        "In the picture graphs each star stands for one thing. Later grades use pictures that stand for more than one. If your child asks, say that a graph always tells you what each picture stands for.",
        "For \"how many more\", match marks one to one with fingers or by drawing lines, and count the ones left over.",
        "What to watch for in \"Apply and explain\": your child counts real things, shows them both ways, and compares. Two or three groups of up to 5 are plenty.",
        "If your child does not draw, they can tell you where each mark goes, or place a stick or a sticker for each thing.",
        "The app keeps what is typed in \"Apply and explain\" and does not mark it. Tick each line of the answer key as you see it.",
    ],
    "commonMisconceptions": [
        {"misconception": "Thinking a longer name means more, such as \"Crackers\" over \"Apples\".", "coachingPrompt": "Count the marks, not the letters. How many marks?"},
        {"misconception": "Answering \"how many more\" with the bigger number.", "coachingPrompt": "Match them one to one. How many are left over?"},
        {"misconception": "Making a mark for some things and not others.", "coachingPrompt": "Touch each one as you make its mark. Does every one have a mark?"},
        {"misconception": "Mixing up most and fewest.", "coachingPrompt": "Most is the biggest number. Fewest is the smallest. Which did I ask for?"},
    ],
    "checkCoverage": [
        "Each mastery check has 8 questions. Your child passes with no more than 2 wrong. Read each question and its choices aloud.",
        "Three questions show a tally for three groups and ask which has the most, which has the fewest, how many, or how many more.",
        "Three questions ask the same about a picture graph.",
        "Two questions ask about the same data shown both ways, about a bundle of five, or about what the charts are for.",
        "The check shows that your child can read and compare the two kinds of chart. Making them from real counts is what you see in \"Apply and explain\".",
    ],
}

if __name__ == '__main__':
    print(L.write(sys.argv[1], NOTES, None))
