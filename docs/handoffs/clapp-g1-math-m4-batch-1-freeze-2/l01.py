"""Grade 1 Math M4-L01, MA.1.M.1.2: python3 l01.py <candidate root>."""
import sys
from g1math import Lesson, places, put

SAME = 'They are the same length'

L = Lesson(4, 1, 'Banner Lengths: Comparing and Ordering Up to Three Objects',
           {"skill": 'g1.math.m.compare_order_length', "standard": 'MA.1.M.1.2', "prerequisites": [], "habits": ['MA.K12.MTR.4.1']})

L.text('goal', 'g-world', "The castle of Lanternkeep is getting ready for a feast. Rowan the builder hangs banners, ropes and ribbons, and needs to know which ones are longer and which are shorter.")
L.text('goal', 'g-goal', "Goal: I can compare and order the lengths of up to three objects, by putting them side by side, by measuring them, or by comparing each one to a third object.")
L.items('goal', 'g-before', ["You know the words longer, shorter and the same length.", "Have a few strings, pencils or ribbons nearby.", "A grown-up reads this lesson aloud with you."])
L.word('g-word1', 'Length', "How long something is from one end to the other.")
L.word('g-word2', 'Longest and shortest', "When there are three things, the longest is longer than both others and the shortest is shorter than both others.")
L.word('g-word3', 'Compare', "Decide which is longer, which is shorter, or if they are the same length.")

L.text('teach', 't-head', "Rowan's Length Rules")
L.items('teach', 't-chart', ["Line up the ends on the same starting line.", "The one that sticks out farther is longer.",
                             "If you cannot put them side by side, measure both with the same unit, or compare each one to a third thing.",
                             "To order three, find the longest, then the shortest; the last one is in the middle."])
L.text('teach', 't-idea1', "1. Side by side: put a ribbon and a rope next to each other with their left ends lined up. If the rope goes past the end of the ribbon, the rope is longer.")
L.text('teach', 't-idea2', "2. Measure with the same unit: a bench is 9 cubes long and a shelf is 6 cubes long. 9 is more than 6, so the bench is longer.")
L.text('teach', 't-idea3', "3. Use a third object: the door and the table cannot be moved next to each other. A string is longer than the table but shorter than the door. So the door is longer than the table.")
L.text('teach', 't-idea4', "4. Units must match. 5 paper clips and 5 hands are not the same length, because a hand is longer than a paper clip.")
L.text('teach', 't-idea5', "5. To order from shortest to longest, start with the shortest, then the middle one, then the longest.")

L.text('worked', 'w1-intro', "Worked Example 1: A red banner is longer than a blue banner. The blue banner is longer than a green banner.")
L.step('w1-s1', "Red is longer than blue, and blue is longer than green. So red is longer than green too.")
L.step('w1-s2', "From shortest to longest: green, blue, red.")
L.text('worked', 'w2-intro', "Worked Example 2: Rowan's sword is 11 cubes long. His shield is 7 cubes long. Which is longer, and by how much?")
L.step('w2-s1', "11 is more than 7, so the sword is longer.")
L.step('w2-s2', "11 − 7 = 4. The sword is 4 cubes longer.")

# Every statement, object set and measure is used in one part only: teaching, the worksheet, the checks and the game practice.
L.one('gp1', "A gold rope and a silver rope are lined up at one end. The gold rope goes farther at the other end. Which rope is longer?",
      ['the gold rope', 'the silver rope', SAME], 1, "The one that goes farther is longer.", 'guided', hint="Which one sticks out past the other?")
L.one('gp2', "A flag pole is 14 cubes long. A ladder is 10 cubes long. Which is longer?", ['the ladder', 'the flag pole', SAME], 2,
      "14 cubes is more than 10 cubes, so the flag pole is longer.", 'guided', hint="Which number of cubes is bigger?")
L.number('gp3', "A drum stick is 8 cubes long. A flute is 12 cubes long. How many cubes longer is the flute?", 4, "12 − 8 = 4 cubes longer.", 'guided',
         hint="Count on from 8 to 12.")
L.one('ip1', "A scarf is longer than a belt. The belt is longer than a glove. Which is the shortest?", ['the scarf', 'the belt', 'the glove'], 3,
      "The glove is shorter than the belt, and the belt is shorter than the scarf.", 'independent')
L.one('ip2', "A rug and a mat are lined up at one end. Their other ends line up too. Which is longer?", ['the rug', 'the mat', SAME], 3,
      "Both ends line up, so they are the same length.", 'independent')
L.one('ip3', "Mia's string is 6 paper clips long. Leo's string is 6 cubes long. A cube is longer than a paper clip. Whose string is longer?",
      ["Mia's string", "Leo's string", SAME], 2, "6 cubes is longer than 6 paper clips, because a cube is longer than a paper clip.", 'independent')
L.number('ip4', "A cape is 15 cubes long. A tunic is 9 cubes long. How many cubes shorter is the tunic?", 6, "15 − 9 = 6 cubes shorter.", 'independent')
L.one('ip5', "A torch is shorter than a spear. The spear is shorter than a banner. Which list goes from shortest to longest?",
      ['torch, spear, banner', 'banner, spear, torch', 'spear, torch, banner'], 1, "The torch is shortest and the banner is longest.", 'independent')
L.one('ip6', "Rowan cannot move the bed or the window. A string is longer than the window but shorter than the bed. Which is longer, the bed or the window?",
      ['the window', 'the bed', SAME], 2, "The bed is longer than the string, and the string is longer than the window.", 'independent')
L.one('ip7', "To compare a pencil and a crayon side by side, what should you do first?",
      ['Line up one end of each', 'Hold them far apart', 'Stand them on top of each other'], 1, "Line up the ends at the same starting line.", 'independent')
L.number('ip8', "A table is 13 hands long. A chair is 4 hands long. How many hands longer is the table?", 9, "13 − 4 = 9 hands longer.", 'independent')

L.written('ae1', "Find three things at home, such as a spoon, a shoe and a book. Compare them side by side with their ends lined up, and put them in order from shortest to longest. Then pick two things you cannot move next to each other, such as a door and a bed, and use a piece of string to compare them. Tell which is longer and how you know. On a screen, a grown-up may type for you. On the printed page, write your order and your string comparison.",
          ["Lines up the ends when comparing side by side.", "Orders the three things correctly from shortest to longest.",
           "Uses the string as a third object to compare two things that cannot be moved.", "Explains the comparison, such as the string was longer than one and shorter than the other."],
          "Spoon, shoe, book. The string reached across the door but not across the bed, so the bed is longer than the door.", 'apply')
L.written('ext1', "A red ribbon is longer than a blue ribbon. A green ribbon is shorter than the blue ribbon. Can the green ribbon be longer than the red ribbon? Tell how you know. On a screen, a grown-up may type for you.",
          ["Says no.", "Explains that green is shorter than blue and blue is shorter than red, so green is shorter than red."],
          "No. Green is shorter than blue, and blue is shorter than red, so green must be shorter than red.", 'extension')

# Which is longer or shorter: lined up, measured, or with a third object. Right places are balanced over the three choices.
TWO = [("A bow and an arrow are lined up at one end. The arrow goes farther at the other end. Which is shorter?", 'the bow', ['the arrow', SAME]),
       ("A bench is 9 cubes long and a shelf is 9 cubes long. Which is longer?", SAME, ['the bench', 'the shelf']),
       ("A crown chain is 7 cubes long. A belt chain is 12 cubes long. Which is longer?", 'the belt chain', ['the crown chain', SAME]),
       ("A blanket and a sheet are lined up at one end. Their other ends line up too. Which is longer?", SAME, ['the blanket', 'the sheet']),
       ("Rowan cannot move the oven or the cart. A rope is shorter than the oven but longer than the cart. Which is longer?", 'the oven', ['the cart', SAME]),
       ("Tia's ribbon is 5 hands long. Sam's ribbon is 5 paper clips long. A hand is longer than a paper clip. Whose ribbon is longer?", "Tia's ribbon", ["Sam's ribbon", SAME]),
       ("A ladder and a pole are lined up at one end. The ladder goes farther at the other end. Which is longer?", 'the ladder', ['the pole', SAME]),
       ("Rowan cannot move the boat or the bridge. A string is longer than the boat but shorter than the bridge. Which is shorter?", 'the boat', ['the bridge', SAME]),
       ("A lance is 16 cubes long. A staff is 11 cubes long. Which is shorter?", 'the staff', ['the lance', SAME])]
spots = places(len(TWO), 3, 'm4-l01-two')
for i, ((prompt, right, wrongs), at) in enumerate(zip(TWO, spots), 1):
    L.one(f'c-two-{i:02d}', prompt, put(right, wrongs, at), at, (f"{SAME}." if right == SAME else f"It is {right}."), 'pool:compare-two')

# Three objects: longest, shortest or the order, from two comparisons. Right places are balanced; the right object is the
# first, second and third one named in turn, so no reading-order rule picks it.
THREE = [("A whip is longer than a cord. The cord is longer than a lace. Which is the longest?", 'the whip', ['the cord', 'the lace']),
         ("A sock is shorter than a boot. The boot is shorter than a cloak. Which is the shortest?", 'the sock', ['the boot', 'the cloak']),
         ("A pole is longer than an oar. A broom is longer than the pole. Which is the longest?", 'the broom', ['the pole', 'the oar']),
         ("A key is shorter than a spoon. A pin is shorter than the key. Which is the shortest?", 'the pin', ['the key', 'the spoon']),
         ("A rope is longer than a chain. A thread is shorter than the chain. Which is the longest?", 'the rope', ['the chain', 'the thread']),
         ("A rope is longer than a chain. A thread is shorter than the chain. Which is in the middle?", 'the chain', ['the rope', 'the thread']),
         ("A cup is shorter than a jug. A bowl is shorter than the cup. Which list goes from shortest to longest?", 'bowl, cup, jug', ['cup, bowl, jug', 'jug, cup, bowl']),
         ("A stool is 6 cubes long, a desk is 14 cubes long and a bed is 20 cubes long. Which list goes from longest to shortest?", 'bed, desk, stool', ['stool, desk, bed', 'desk, bed, stool']),
         ("A brush is 3 cubes long, a comb is 5 cubes long and a mirror is 4 cubes long. Which is the shortest?", 'the brush', ['the comb', 'the mirror'])]
spots = places(len(THREE), 3, 'm4-l01-three')
for i, ((prompt, right, wrongs), at) in enumerate(zip(THREE, spots), 1):
    L.one(f'c-three-{i:02d}', prompt, put(right, wrongs, at), at, f"The answer is {right}.", 'pool:order-three')
# How much longer or shorter, from two measures in the same unit (typed answers dilute the three-choice position rules).
HOW = [("A wall is 25 hands long. A gate is 18 hands long. How many hands shorter is the gate?", 7),
       ("A rope is 17 cubes long. A cord is 9 cubes long. How many cubes longer is the rope?", 8),
       ("A hall is 20 steps long. A porch is 15 steps long. How many steps longer is the hall?", 5)]
for i, (prompt, ans) in enumerate(HOW, 1):
    L.number(f'c-how-{i:02d}', prompt, ans, f"Subtract the shorter length from the longer one: {ans}.", 'pool:compare-two')
L.check({"compare-two": 4, "order-three": 4}, {"compare-two": 3, "order-three": 2}, ['compare-two', 'order-three'])

PLAY = [("A wand and a stick are lined up at one end. The stick goes farther at the other end. Which is longer?", 'the stick', ['the wand', SAME], 'compare-two'),
        ("A rake is 10 cubes long. A hoe is 8 cubes long. Which is longer?", 'the rake', ['the hoe', SAME], 'compare-two'),
        ("A mug and a vase are lined up at one end. Their other ends line up too. Which is shorter?", SAME, ['the mug', 'the vase'], 'compare-two'),
        ("A fork is 4 paper clips long. A knife is 4 hands long. Which is longer?", 'the knife', ['the fork', SAME], 'compare-two'),
        ("Rowan cannot move the well or the shed. A string is longer than the well but shorter than the shed. Which is longer?", 'the shed', ['the well', SAME], 'compare-two'),
        ("A hat is 7 cubes long. A wig is 7 cubes long. Which is longer?", SAME, ['the hat', 'the wig'], 'compare-two'),
        ("A plank is longer than a board. The board is longer than a block. Which is the shortest?", 'the block', ['the plank', 'the board'], 'order-three'),
        ("A bell is shorter than a horn. The horn is shorter than a harp. Which is the longest?", 'the harp', ['the bell', 'the horn'], 'order-three'),
        ("A coat is longer than a vest. A shirt is longer than the vest but shorter than the coat. Which is in the middle?", 'the shirt', ['the coat', 'the vest'], 'order-three'),
        ("A pea pod is 2 cubes long, a carrot is 6 cubes long and a leek is 9 cubes long. Which list goes from shortest to longest?", 'pea pod, carrot, leek', ['leek, carrot, pea pod', 'carrot, pea pod, leek'], 'order-three'),
        ("A wagon is shorter than a coach. A sled is shorter than the wagon. Which is the shortest?", 'the sled', ['the wagon', 'the coach'], 'order-three'),
        ("A tower is longer than a hall. The hall is longer than a gate. Which list goes from longest to shortest?", 'tower, hall, gate', ['gate, hall, tower', 'hall, tower, gate'], 'order-three')]
spots = places(len(PLAY), 3, 'm4-l01-play')
for n, ((prompt, right, wrongs, pool), at) in enumerate(zip(PLAY, spots), 1):
    L.one(f'play-m4-l01-{n:02d}', prompt, put(right, wrongs, at), at, f"The answer is {right}.", f'practice:{pool}')

NOTES = {
    "estimatedTimeMinutes": "20 minutes",
    "howToIntroduce": [
        "Read every part of this lesson aloud. Your child is not expected to read it alone.",
        "Use real things: ribbons, pencils, spoons. Line up one end of each on the edge of a table before comparing.",
        "For things that cannot be moved, such as a door and a bed, use a piece of string as the go-between.",
        "Show that units must match: 5 paper clips is shorter than 5 hands.",
        "In \"Apply and explain\" your child compares and orders three things and uses a string to compare two things that cannot be moved. The app keeps what is typed and does not mark it. Tick each line of the answer key as you see it.",
    ],
    "commonMisconceptions": [
        {"misconception": "Comparing without lining up the ends, so the one that starts farther along looks longer.", "coachingPrompt": "Put both ends on the same starting line first."},
        {"misconception": "Thinking the same number always means the same length, even with different units.", "coachingPrompt": "Is a paper clip as long as a hand? Then is 5 paper clips as long as 5 hands?"},
        {"misconception": "Losing track with three things, such as calling the middle one the longest.", "coachingPrompt": "Which one is longer than both of the others?"},
    ],
    "checkCoverage": [
        "Each mastery check has 8 questions; your child passes with no more than 2 wrong. Each review check has 5 questions; your child passes with no more than 1 wrong. Read each question aloud.",
        "There are three kinds of question. Some ask your child to choose which of two things is longer or shorter, when they are lined up, measured with the same unit, or compared through a third thing. Some ask your child to type how many units longer or shorter one thing is. The others find the longest, the shortest, the middle one or the order of three things. How many of each kind come up changes from check to check.",
        "The worksheet, the checks and any game practice use different things and different measures.",
        "Comparing real things and using a string are in \"Apply and explain\" and are for you to watch.",
    ],
}

if __name__ == '__main__':
    print(L.write(sys.argv[1], NOTES, None))
