"""Kindergarten Math M4-L02, MA.K.M.1.2: python3 l02.py <candidate root>."""
import sys
from gkmath import Lesson

L = Lesson(4, 2, 'Longer, Heavier, Holds More: Comparing Two Objects',
           {"skill": 'gk.math.m.compare_directly', "standard": 'MA.K.M.1.2', "prerequisites": ['MA.K.M.1.1'], "habits": ['MA.K12.MTR.4.1']})

L.text('goal', 'g-world', "Trixie finds two bones. Which one is longer? She does not guess. She puts them side by side and looks.")
L.text('goal', 'g-goal', "Goal: I can put two things together to compare them, and say which is longer, heavier or holds more.")
L.items('goal', 'g-before', ["You know length, weight and volume are things we can measure.", "Have two pencils, two toys, two cups and some water or dry rice nearby.", "A grown-up reads this lesson aloud with you."])
L.word('g-word1', 'Compare', "To look at two things and tell how they are different or the same.")
L.word('g-word2', 'Line up', "To put one end of each thing at the same starting place.")
L.word('g-word3', 'Longer, shorter', "Words to compare length. For things that stand up we say taller and shorter.")
L.word('g-word4', 'Heavier, lighter', "Words to compare weight.")
L.word('g-word5', 'Holds more, holds less', "Words to compare volume.")

L.text('teach', 't-head', "Put Them Together and Look")
L.items('teach', 't-chart', [
    "Length: line up one end. The one that sticks out past the other is longer.",
    "Weight: hold one in each hand. The one that pushes down more is heavier.",
    "Volume: fill one and pour it into the other, which starts empty. See if it fits.",
])
L.text('teach', 't-idea1', "1. To compare length, put the two things side by side. Line up one end of each. Now look at the other end.")
L.text('teach', 't-idea2', "2. The one that sticks out past the other is longer. The other one is shorter. If the ends match, they are the same length.")
L.text('teach', 't-idea3', "3. You must line up one end! If one thing starts ahead, it can look longer when it is not.")
L.text('teach', 't-idea4', "4. For things that stand up, stand them on the same floor. The one that goes up higher is taller.")
L.text('teach', 't-idea5', "5. To compare weight, hold one thing in each hand. The one that pushes your hand down more is heavier. The other is lighter. A big thing is not always the heavy one.")
L.text('teach', 't-idea6', "6. To compare volume, fill one cup to the top. Make sure the other cup is empty. Pour the first cup into it. If there is still room, the second cup holds more. If it spills over, the second cup holds less. If it is filled just to the top and nothing is left over, the two cups hold the same.")
L.text('teach', 't-idea7', "7. Say it in a whole sentence: \"The bone is longer than the stick.\" \"The stick is shorter than the bone.\" Both are true.")

L.text('worked', 'w1-intro', "Worked Example 1: Trixie lines up a bone and a stick at one end. At the other end, the bone sticks out past the stick. Which is longer?")
L.step('w1-s1', "One end is lined up. Look at the other end.")
L.step('w1-s2', "The bone sticks out past the stick. The bone is longer. The stick is shorter.")
L.text('worked', 'w2-intro', "Worked Example 2: Trixie holds a rock in one hand and a leaf in the other. The hand with the rock is pushed down more. Which is heavier?")
L.step('w2-s1', "The heavier thing pushes down more.")
L.step('w2-s2', "The rock is heavier than the leaf. The leaf is lighter than the rock.")
L.text('worked', 'w3-intro', "Worked Example 3: Trixie fills a shell with water. She pours it into an empty pail. The pail is not full yet. Which holds more?")
L.step('w3-s1', "All the water from the shell went in, and there is still room in the pail.")
L.step('w3-s2', "The pail holds more than the shell. The shell holds less than the pail.")

def pick(id, story, ask, a, b, same, right, why, where, **more):
    """Choices are always the first thing named, the second thing named, and the same."""
    L.one(id, f"{story} {ask}", [f"The {a}", f"The {b}", same], right, why, where, **more)

def an(thing):
    return ('an ' if thing[0] in 'aeiou' else 'a ') + thing

SAME_L, SAME_W, SAME_V = "They are the same length", "They weigh the same", "They hold the same"

def length(id, a, b, how, right, where, ask=None, **more):
    """how: 'a' means a sticks out, 'b' means b sticks out, 'same' the ends match. ask: longer or shorter."""
    ask = ask or 'longer'
    end = {'a': f"At the other end, the {a} sticks out past the {b}.", 'b': f"At the other end, the {b} sticks out past the {a}.", 'same': "At the other end, they stop at the same place."}[how]
    longer = {'a': a, 'b': b}.get(how)
    why = "The ends match at both ends, so they are the same length." if how == 'same' else f"The {longer} sticks out past the other, so the {longer} is longer and the other one is shorter."
    assert right == (3 if how == 'same' else (1 if (how == 'a') == (ask == 'longer') else 2)), id
    pick(id, f"Trixie lines up {an(a)} and {an(b)} at one end. {end}", f"Which is {ask}?", a, b, SAME_L, right, why, where, **more)

def weight(id, a, b, how, right, where, ask=None, **more):
    ask = ask or 'heavier'
    end = {'a': f"The hand with the {a} is pushed down more.", 'b': f"The hand with the {b} is pushed down more.", 'same': "Both hands feel pushed down the same."}[how]
    heavy = {'a': a, 'b': b}.get(how)
    why = "Both push down the same, so they weigh the same." if how == 'same' else f"The {heavy} pushes down more, so the {heavy} is heavier and the other one is lighter."
    assert right == (3 if how == 'same' else (1 if (how == 'a') == (ask == 'heavier') else 2)), id
    pick(id, f"Trixie holds {an(a)} in one hand and {an(b)} in the other. {end}", f"Which is {ask}?", a, b, SAME_W, right, why, where, **more)

def volume(id, a, b, how, right, where, ask=None, **more):
    """Trixie fills a and pours it into b. how: 'room' b is not full (b holds more), 'spill' it spills (a holds more), 'same' just full."""
    ask = ask or 'holds more'
    end = {'room': f"The {b} is not full yet.", 'spill': f"The {b} fills up and water spills over.", 'same': f"The {b} is filled just to the top, and no water is left over."}[how]
    more_ = {'room': b, 'spill': a}.get(how)
    why = "The water just fits, so they hold the same." if how == 'same' else f"The {more_} holds more, and the other one holds less."
    want = 3 if how == 'same' else (1 if (more_ == a) == (ask == 'holds more') else 2)
    assert right == want, id
    pick(id, f"Trixie fills {an(a)} with water and pours it all into an empty {b}. {end}", f"Which {ask}?", a, b, SAME_V, right, why, where, **more)

length('gp1', 'fern', 'twig', 'a', 1, 'guided', hint="Which one goes on past the other?")
weight('gp2', 'feather', 'shell', 'b', 2, 'guided', hint="The heavier thing pushes down more.")
volume('gp3', 'cup', 'bowl', 'room', 2, 'guided', hint="All the water went in and there is still room. Which one is bigger inside?")

length('ip1', 'tooth', 'claw', 'b', 2, 'independent')
length('ip2', 'vine', 'branch', 'a', 2, 'independent', ask='shorter')
length('ip3', 'leaf', 'stick', 'same', 3, 'independent')
weight('ip4', 'bone', 'pebble', 'a', 1, 'independent')
weight('ip5', 'nut', 'seed', 'a', 2, 'independent', ask='lighter')
volume('ip6', 'jug', 'mug', 'spill', 1, 'independent')
volume('ip7', 'shell', 'pot', 'room', 1, 'independent', ask='holds less')
L.one('ip8', "Trixie wants to know which of two sticks is longer. What should she do first?", ["Line up one end of each stick", "Put the sticks far apart", "Look at only one stick"], 1,
      "Line up one end of each. Then the other ends show which is longer.", 'independent')

L.written('ae1', "Find two pencils, two toys and two cups. Line up the pencils and tell which is longer. Hold a toy in each hand and tell which is heavier. Fill one cup with water or dry rice, pour it into the other cup, which starts empty, and tell which holds more. Say each one in a whole sentence. On a screen, a grown-up may type for you. On the printed page, a grown-up may write your words on the lines.",
          ["Lines up one end of the two pencils before comparing.", "Says which pencil is longer or shorter, or that they are the same length.",
           "Holds one toy in each hand and says which is heavier or lighter, or that they weigh the same.", "Starts with the second cup empty, pours from one cup into the other, and says which holds more or less, or that they hold the same.",
           "Uses a comparing sentence, such as \"The red pencil is longer than the blue pencil.\""],
          "The yellow pencil is longer than the green one. My truck is heavier than my duck. The big cup holds more than the little cup.", 'apply')
L.written('ext1', "Find something at home that is taller than you and something that is shorter than you. Then find something that is lighter than your shoe. Tell a grown-up how you know. On a screen, a grown-up may type for you. On the printed page, a grown-up may write your words on the lines.",
          ["Stands next to each thing, on the same floor, to compare height.", "Names one thing that is taller and one that is shorter.", "Holds the shoe and the other thing to compare weight."],
          "The door is taller than me. The chair is shorter than me. A sock is lighter than my shoe.", 'extension')

# Each pool: the first thing, the second thing and "the same" are right about equally often.
LENGTH = [('claw', 'twig', 'a', 1, None), ('leaf', 'feather', 'b', 2, None), ('rope', 'vine', 'same', 3, None), ('horn', 'tooth', 'a', 2, 'shorter'),
          ('twig', 'claw', 'b', 1, 'shorter'), ('log', 'branch', 'b', 2, None), ('tail bone', 'rib bone', 'a', 1, None), ('reed', 'fern', 'same', 3, None),
          ('shell', 'pebble', 'a', 2, 'shorter'), ('root', 'stem', 'b', 1, 'shorter'), ('spoon', 'fork', 'same', 3, 'longer'), ('pencil', 'crayon', 'a', 1, None)]
for n, (a, b, how, right, ask) in enumerate(LENGTH, 1):
    length(f'c-length-{n}', a, b, how, right, 'pool:compare-length', ask=ask)
WEIGHT = [('rock', 'twig', 'a', 1, None), ('feather', 'bone', 'b', 2, None), ('egg', 'nut', 'same', 3, None), ('shell', 'log', 'b', 1, 'lighter'),
          ('melon', 'berry', 'a', 2, 'lighter'), ('big pillow', 'small rock', 'b', 2, None), ('seed', 'twig', 'same', 3, None), ('tooth', 'pebble', 'a', 1, None),
          ('big balloon', 'small brick', 'b', 1, 'lighter')]
for n, (a, b, how, right, ask) in enumerate(WEIGHT, 1):
    weight(f'c-weight-{n}', a, b, how, right, 'pool:compare-weight', ask=ask)
VOLUME = [('cup', 'pail', 'room', 2, None), ('jug', 'cup', 'spill', 1, None), ('mug', 'jar', 'same', 3, None), ('bowl', 'tub', 'room', 1, 'holds less'),
          ('pot', 'shell', 'spill', 2, 'holds less'), ('spoon', 'cup', 'room', 2, None), ('tall thin glass', 'short wide bowl', 'same', 3, None), ('pail', 'bowl', 'spill', 1, None),
          ('bottle', 'mug', 'spill', 2, 'holds less')]
for n, (a, b, how, right, ask) in enumerate(VOLUME, 1):
    volume(f'c-volume-{n}', a, b, how, right, 'pool:compare-volume', ask=ask)
HOW = [("Trixie wants to know which of two bones is longer. What should she do?", ["Line up one end of each bone", "Hold one bone in each hand", "Pour water on the bones"], 1, "To compare length, line up one end of each."),
       ("Trixie wants to know which of two rocks is heavier. What should she do?", ["Line up one end of each rock", "Hold one rock in each hand", "Stand the rocks up"], 2, "To compare weight, hold one in each hand and feel which pushes down more."),
       ("Trixie wants to know which of two pails holds more. What should she do?", ["Line up the pails", "Hold one pail in each hand", "Fill one and pour it into the other"], 3, "To compare volume, fill one and pour it into the other."),
       ("Two sticks are side by side, but one starts ahead of the other. Can Trixie tell which is longer yet?", ["Yes, the one in front is longer", "Yes, they are the same", "No, she must line up one end first"], 3, "One end of each must be lined up first."),
       ("Trixie wants to know who is taller, a baby dinosaur or a bush. What should she do?", ["Stand them side by side on the same ground", "Put the baby dinosaur on a hill", "Hold one in each hand"], 1, "To compare how tall, stand them on the same ground."),
       ("Which words compare weight?", ["Taller and shorter", "Heavier and lighter", "Holds more and holds less"], 2, "Heavier and lighter compare weight."),
       ("Which words compare length?", ["Heavier and lighter", "Holds more and holds less", "Longer and shorter"], 3, "Longer and shorter compare length."),
       ("Which words compare volume?", ["Holds more and holds less", "Taller and shorter", "Heavier and lighter"], 1, "Holds more and holds less compare volume."),
       ("The bone is longer than the stick. What else is true?", ["The stick is longer than the bone", "The stick is shorter than the bone", "They are the same length"], 2, "If the bone is longer, the stick is shorter.")]
for n, (prompt, options, right, why) in enumerate(HOW, 1):
    L.one(f'c-how-{n}', prompt, options, right, why, 'pool:how-to-compare')
L.check({"compare-length": 3, "compare-weight": 2, "compare-volume": 2, "how-to-compare": 1}, {"compare-length": 1, "compare-weight": 1, "compare-volume": 1, "how-to-compare": 1},
        ['compare-length', 'compare-weight', 'compare-volume', 'how-to-compare'])

def g(id, prompt, options, right, why, where='game'):
    L.one(id, prompt, options, right, why, where)
g('k-tut', "The bone sticks out past the stick. Which is longer?", ["The bone", "The stick"], 1, "The bone sticks out, so it is longer.")
g('k-a1', "The rock pushes down more than the leaf. Which is heavier?", ["The leaf", "The rock"], 2, "The rock is heavier.")
g('k-a2', "The twig sticks out past the claw. Which is shorter?", ["The twig", "The claw"], 2, "The claw is shorter.")
g('k-a3', "The cup's water fits in the pail with room left. Which holds more?", ["The pail", "The cup"], 1, "The pail holds more.")
g('k-a4', "The ends of the rope and the vine match. Which is longer?", ["The rope", "The vine", "They are the same length"], 3, "They are the same length.")
g('k-b1', "The feather pushes down less than the shell. Which is lighter?", ["The feather", "The shell"], 1, "The feather is lighter.")
g('k-b2', "The jug's water spills out of the mug. Which holds more?", ["The mug", "The jug"], 2, "The jug holds more.")
g('k-b3', "Both hands feel the same. Which is heavier?", ["The egg", "The nut", "They weigh the same"], 3, "They weigh the same.")
g('k-b4', "To compare length, what do you do first?", ["Line up one end", "Pour water", "Hold one in each hand"], 1, "Line up one end of each.")
g('k-boss-1', "The fern is taller than the bush. Which is shorter?", ["The fern", "The bush"], 2, "The bush is shorter.")
g('k-boss-2', "Which words compare weight?", ["Longer, shorter", "Heavier, lighter", "Holds more, holds less"], 2, "Heavier and lighter.")
g('k-boss-3', "The pot's water spills out of the shell. Which holds less?", ["The pot", "The shell"], 2, "The shell holds less.")
g('k-boss-4', "The big pillow pushes down less than the small rock. Which is heavier?", ["The big pillow", "The small rock"], 2, "The small rock is heavier.")
for id, prompt, options, right, why in [('k-x1', "The log sticks out past the branch. Which is longer?", ["The log", "The branch"], 1, "The log is longer."),
                                         ('k-x2', "The melon pushes down more than the berry. Which is lighter?", ["The melon", "The berry"], 2, "The berry is lighter."),
                                         ('k-x3', "The spoon's water fits in the cup with room left. Which holds less?", ["The spoon", "The cup"], 1, "The spoon holds less."),
                                         ('k-x4', "Which words compare length?", ["Heavier, lighter", "Longer, shorter", "Holds more, holds less"], 2, "Longer and shorter.")]:
    g(id, prompt, options, right, why, 'bonus:k-bonus')
L.stage('compare-1', [('tutorial', ['k-tut']), ('main', ['k-a1', 'k-a2']), ('main', ['k-a3', 'k-a4']), ('boss', ['k-boss-1', 'k-boss-2'])])
L.stage('compare-2', [('main', ['k-b1', 'k-b2']), ('main', ['k-b3', 'k-b4']), ('bonus', ('k-bonus', 2)), ('boss', ['k-boss-3', 'k-boss-4'])])

NOTES = {
    "estimatedTimeMinutes": "20 minutes, in one or two short sittings",
    "howToIntroduce": [
        "Read every part of this lesson aloud. Your child is not expected to read it alone.",
        "This lesson is best done with real things. Before the questions, compare two pencils, two toys and two cups together.",
        "For length, the key habit is lining up one end of each thing. Show what goes wrong when one starts ahead.",
        "For weight, have your child hold one thing in each hand. Include a big light thing and a small heavy thing, such as a pillow and a can of food.",
        "For volume, fill one cup and pour it into the other, over a tray or outdoors. Dry rice or beans work as well as water. A tall thin cup can hold the same as a short wide one.",
        "Ask for whole sentences both ways round: \"The spoon is longer than the fork\" and \"The fork is shorter than the spoon.\"",
        "No rulers, scales or numbers are needed. This is comparing two things directly.",
        "The questions tell in words what Trixie saw, because the app cannot show the objects. If the wording is hard, act the story out with two things from the table.",
        "In \"Apply and explain\" your child compares pencils, toys and cups. The app keeps what is typed and does not mark it. Tick each line of the answer key as you see or hear it.",
    ],
    "commonMisconceptions": [
        {"misconception": "Comparing lengths without lining up an end.", "coachingPrompt": "Do they start at the same place? Let us fix that first."},
        {"misconception": "Thinking the bigger thing is always heavier.", "coachingPrompt": "Hold them both. Which hand feels pushed down more?"},
        {"misconception": "Thinking the taller cup always holds more.", "coachingPrompt": "Let us pour and see."},
        {"misconception": "Saying \"bigger\" for everything.", "coachingPrompt": "Bigger how? Longer, heavier, or holds more?"},
    ],
    "checkCoverage": [
        "Each mastery check has 8 questions. Your child passes with no more than 2 wrong. Read each question aloud, as often as your child asks.",
        "Three questions tell what happened when two things were lined up, and ask which is longer or shorter. Two do the same for weight, with one thing in each hand. Two do the same for volume, pouring from one into the other.",
        "In each group the first thing, the second thing and \"the same\" are right about equally often. Some questions ask for the shorter, lighter or holds-less one.",
        "One question asks how to compare, or which words go with length, weight or volume.",
        "The check shows that your child can reason from a described comparison and use the comparing words. Lining things up, holding and pouring with real objects is for you to see in \"Apply and explain\".",
    ],
}

if __name__ == '__main__':
    print(L.write(sys.argv[1], NOTES, None))
