"""Kindergarten Science M4-L01, SC.K.L.14.3: python3 l01.py <candidate root>."""
import sys
from gksci import Lesson, places, put

L = Lesson(4, 1, "Alike and Different: How Plants and Animals Look and What They Do",
           {"skill": 'gk.science.l.plants_animals_alike_different', "standard": 'SC.K.L.14.3', "prerequisites": ['SC.K.N.1.2', 'SC.K.P.8.1']})

L.text('goal', 'g-world', "Pip explores the garden. A robin hops on the grass. A duck paddles in the pond. A cat naps under a rose bush. Pip looks closely. The robin and the duck both have feathers. The cat has fur. The rose bush has leaves and stays in one spot. So many living things, and so many ways to be alike and different!")
L.text('goal', 'g-goal', "Goal: I can observe plants and animals and tell how they are alike and how they are different, in how they look and in what they do.")
L.items('goal', 'g-before', ["You can observe a thing with your senses and say what you notice.", "You can sort things by how they look and feel.", "Be ready to look at a real plant and a real animal with a grown-up.", "A grown-up reads this lesson aloud with you."])
L.word('g-word1', 'Plant', "A living thing such as a tree, a flower or grass. Most plants have leaves and stay in one place.")
L.word('g-word2', 'Animal', "A living thing such as a bird, a fish, a bug or a cat. Most animals move about.")
L.word('g-word3', 'Alike', "The same in some way.")
L.word('g-word4', 'Different', "Not the same in some way.")

L.text('teach', 't-head', "Look and Watch")
L.items('teach', 't-chart', [
    "How it looks: its covering (fur, feathers, scales, a shell, bark), its parts (legs, wings, fins, leaves), its size, its color.",
    "What it does: how it moves (walks, hops, flies, swims, crawls, or stays in one place), what it eats or drinks, the sounds it makes.",
    "Alike: something that is true of both.",
    "Different: something that is true of one but not the other.",
])
L.text('teach', 't-idea1', "1. Plants and animals are living things. They all grow, and they all need water.")
L.text('teach', 't-idea2', "2. Look at how a living thing looks. A robin has feathers and two legs. A cat has fur and four legs. A rose bush has leaves and a stem.")
L.text('teach', 't-idea3', "3. Watch what a living thing does. A robin flies. A fish swims. A rabbit hops. A tree stays in one place.")
L.text('teach', 't-idea4', "4. To tell how two living things are alike, find something that is true of both. A duck and a robin both have feathers.")
L.text('teach', 't-idea5', "5. To tell how they are different, find something that is true of one but not the other. A duck has feathers. A cat has fur.")
L.text('teach', 't-idea6', "6. Plants and animals are different in what they do. Most plants stay in one place. Most animals move about to find food.")
L.text('teach', 't-idea7', "7. Stay safe. Look first. Touch a plant or an animal only when a grown-up says it is safe. Never taste a plant you find. Wash your hands when you are done.")

L.text('worked', 'w1-intro', "Worked Example 1: A parrot and a penguin. How are they alike: both have feathers, both have fur, or both have fins?")
L.step('w1-s1', "A parrot is a bird. A penguin is a bird too.")
L.step('w1-s2', "Birds have feathers. Both have feathers.")
L.text('worked', 'w2-intro', "Worked Example 2: Pip looks at two living things. One has leaves, and one has fur. Which two is Pip looking at: a tulip and a fern, a tulip and a fox, or a fox and a bear?")
L.step('w2-s1', "A tulip and a fern both have leaves. A fox and a bear both have fur.")
L.step('w2-s2', "A tulip has leaves and a fox has fur. Pip is looking at a tulip and a fox.")
L.text('worked', 'w3-intro', "Worked Example 3: Pip watches two living things. Both stay in one place all day. Which two is Pip watching: a pine tree and a daisy, a pine tree and a goat, or a goat and a horse?")
L.step('w3-s1', "A goat and a horse walk about.")
L.step('w3-s2', "A pine tree and a daisy are plants. They stay in one place. Pip is watching a pine tree and a daisy.")


def alike(id, pair, right, wrongs, place, why, where, **more):
    L.one(id, f"{pair}. How do they look alike?", put(right, wrongs, place), place, why, where, **more)


def looks(id, clue, right, wrongs, place, why, where, **more):
    L.one(id, f"Pip looks at two living things. {clue} Which two is Pip looking at?", put(right, wrongs, place), place, why, where, **more)


def does(id, clue, right, wrongs, place, why, where, **more):
    L.one(id, f"Pip watches two living things. {clue} Which two is Pip watching?", put(right, wrongs, place), place, why, where, **more)


COVER = ["Both have feathers", "Both have fur", "Both have fins"]  # fins are a part; the set is kept for its three clear answers
PARTS = ["Both have leaves", "Both have wings", "Both have four legs"]

alike('gp1', "A parrot and a penguin", COVER[0], [COVER[1], COVER[2]], 2, "A parrot and a penguin are birds. Birds have feathers.", 'guided', hint="Both are birds. What covers a bird?")
looks('gp2', "One has leaves, and one has fur.", "A tulip and a fox", ["A tulip and a fern", "A fox and a bear"], 1, "A tulip has leaves and a fox has fur.", 'guided', hint="Find the pair with one plant and one furry animal.")
does('gp3', "Both stay in one place all day.", "A pine tree and a daisy", ["A pine tree and a goat", "A goat and a horse"], 3, "Plants stay in one place. A pine tree and a daisy are plants.", 'guided', hint="Which two cannot walk about?")

alike('ip1', "A mouse and a squirrel", COVER[1], [COVER[0], COVER[2]], 1, "A mouse and a squirrel both have fur.", 'independent')
alike('ip2', "A tulip and a palm tree", PARTS[0], [PARTS[1], PARTS[2]], 3, "A tulip and a palm tree are plants. Both have leaves.", 'independent')
alike('ip3', "A goat and a zebra", PARTS[2], [PARTS[0], PARTS[1]], 2, "A goat and a zebra both walk on four legs.", 'independent')
looks('ip4', "Both have fur.", "A fox and a bear", ["A tulip and a fox", "A tulip and a fern"], 2, "A fox and a bear both have fur.", 'independent')
looks('ip5', "One has a long, scaly body with no legs. One has a body covered with feathers.", "A snake and a swan", ["A snake and a lizard", "A swan and a goose"], 3, "A snake has a long, scaly body with no legs. A swan has a body covered with feathers.", 'independent')
does('ip6', "One stays in one place, and one walks about.", "A pine tree and a goat", ["A pine tree and a daisy", "A goat and a horse"], 1, "A pine tree stays in one place. A goat walks about.", 'independent')
does('ip7', "Both live and swim in the ocean.", "A whale and a tuna", ["A whale and a crow", "A crow and a dove"], 2, "A whale and a tuna both live and swim in the ocean. A crow and a dove fly.", 'independent')
L.one('ip8', "A bean plant and a puppy. What is one thing both of them do?", ["Both bark", "Both grow", "Both run"], 2,
      "Plants and animals are living things. They all grow.", 'independent')

L.written('ae1', "With a grown-up, observe one real plant and one real animal. It can be a house plant or a tree, and a pet, a bird at the window or a bug outside. Look first. Touch only if a grown-up says it is safe. Tell one thing you can see or feel that is true of both. Tell one thing you can see or feel that is true of only one. Then tell what each one is doing. Show them side by side in a drawing. On a screen, a grown-up may type for you. On the printed page, a grown-up may write your words on the lines.",
          ["Observes one real plant and one real animal, not pictures, if at all possible.",
           "Tells one thing that was observed and is true of both, such as a color, a size, how they feel, or a part that looks alike. \"Both need water\" alone does not count, because it was not observed. Ask: \"What can you see or feel that is true of both?\"",
           "Tells one thing that was observed and is true of only one, such as leaves and fur, or roots and legs.",
           "Compares what each one does, such as: the animal walks, eats or makes a sound, and the plant stays in one place.",
           "Shows both side by side: draws them, tells a grown-up what to draw, or uses clay, stickers or things to feel. Words, signs, pointing and a device all count for the telling.",
           "Touches only what the grown-up said was safe."],
          "I looked at our fern and our cat. They both have thin, soft parts: the fern has soft leaves and the cat has soft whiskers. The fern is green. The cat is gray and has four legs. The cat walks and says meow. The fern stays in its pot.", 'apply')
L.written('ext1', "Now look at two real animals, or two real plants. Tell one way they look alike and one way they look different. Tell one way they do the same thing or do different things. Draw them. On a screen, a grown-up may type for you. On the printed page, a grown-up may write your words on the lines.",
          ["Observes two real animals or two real plants.", "Tells one true way they look alike and one true way they look different.", "Tells one true thing about what they do, alike or different.", "Draws both."],
          "I looked at a pigeon and a duck. Both have feathers and two legs. The duck has flat feet. The pigeon has thin toes. The duck swims. The pigeon does not.", 'extension')

# Two sets of three choices. Each choice is the answer for two pairs of living things.
ALIKE = [("A duck and a robin", COVER, 0, "A duck and a robin are birds. Both have feathers."),
         ("A cat and a rabbit", COVER, 1, "A cat and a rabbit both have fur."),
         ("A shark and a goldfish", COVER, 2, "A shark and a goldfish are fish. Both have fins."),
         ("An owl and a hen", COVER, 0, "An owl and a hen are birds. Both have feathers."),
         ("A dog and a bear", COVER, 1, "A dog and a bear both have fur."),
         ("A trout and a catfish", COVER, 2, "A trout and a catfish are fish. Both have fins."),
         ("An oak tree and a rose bush", PARTS, 0, "An oak tree and a rose bush are plants. Both have leaves."),
         ("A bat and a butterfly", PARTS, 1, "A bat and a butterfly both have wings."),
         ("A horse and a cow", PARTS, 2, "A horse and a cow both walk on four legs."),
         ("A fern and a maple tree", PARTS, 0, "A fern and a maple tree are plants. Both have leaves."),
         ("An eagle and a dragonfly", PARTS, 1, "An eagle and a dragonfly both have wings."),
         ("A lizard and a sheep", PARTS, 2, "A lizard and a sheep both walk on four legs.")]
for n, ((pair, choices, k, why), place) in enumerate(zip(ALIKE, places(len(ALIKE), 3, 161)), 1):
    wrongs = [c for c in choices if c != choices[k]]
    alike(f'c-alike-{n}', pair, choices[k], wrongs if n % 2 else wrongs[::-1], place, why, 'pool:how-they-look-alike')

# Four sets of three questions. The three questions of a set have the same three pairs as choices, and each pair is the
# answer once. The names in the choices do not show the answer. In one set of each pool the pair whose two names are
# both in other choices is the mixed pair; in one set it is a "both" pair; and in two sets no name is used twice.
LOOKS = [(["A duck and a robin", "A duck and a cat", "A cat and a dog"],
          ["Both have feathers.", "One has feathers, and one has fur.", "Both have fur."],
          ["A duck and a robin both have feathers.", "A duck has feathers and a cat has fur.", "A cat and a dog both have fur."]),
         (["A goldfish and a shark", "A goldfish and a horse", "A shark and a crab"],
          ["Both have fins.", "One has fins, and one has four legs.", "One has fins, and one has claws."],
          ["A goldfish and a shark both have fins.", "A goldfish has fins and a horse has four legs.", "A shark has fins and a crab has claws."]),
         (["A rose bush and a fern", "An oak tree and a bee", "A moth and a butterfly"],
          ["Both have leaves.", "One has leaves, and one has wings.", "Both have wings."],
          ["A rose bush and a fern both have leaves.", "An oak tree has leaves and a bee has wings.", "A moth and a butterfly both have wings."]),
         (["A snail and a turtle", "A clam and a frog", "A mouse and a fox"],
          ["Both have a shell.", "One has a shell, and one has no shell.", "Not one of the two has a shell."],
          ["A snail and a turtle both have a shell.", "A clam has a shell and a frog does not.", "A mouse and a fox have no shells."])]
ROWS = [(clues[k], pairs[k], [p for p in pairs if p != pairs[k]], whys[k]) for pairs, clues, whys in LOOKS for k in range(3)]
for n, ((clue, right, wrongs, why), place) in enumerate(zip(ROWS, places(len(ROWS), 3, 162)), 1):
    looks(f'c-looks-{n}', clue, right, wrongs if n % 2 else wrongs[::-1], place, why, 'pool:which-two-look-like-that')

DOES = [(["A trout and a shark", "A trout and a hawk", "A shark and a rabbit"],
         ["Both swim using fins.", "One swims, and one flies.", "One swims, and one hops."],
         ["A trout and a shark both swim using their fins.", "A trout swims and a hawk flies.", "A shark swims and a rabbit hops."]),
        (["An oak tree and a daisy", "An oak tree and a squirrel", "A squirrel and a deer"],
         ["Both stay in one place.", "One stays in one place, and one runs about.", "Both run about."],
         ["An oak tree and a daisy are plants. Plants stay in one place.", "An oak tree stays in one place. A squirrel runs about.", "A squirrel and a deer both run about."]),
        (["A rabbit and a frog", "A kangaroo and a snake", "A worm and a slug"],
         ["Both hop.", "One hops, and one moves with no legs.", "Both move with no legs."],
         ["A rabbit and a frog both hop.", "A kangaroo hops. A snake has no legs.", "A worm and a slug both move with no legs."]),
        (["A hen and a duck", "A robin and a dog", "A cat and a cow"],
         ["Both lay eggs.", "One lays eggs, and one does not.", "Not one of the two lays eggs."],
         ["A hen and a duck both lay eggs.", "A robin lays eggs. A dog does not.", "A cat and a cow do not lay eggs."])]
ROWS = [(clues[k], pairs[k], [p for p in pairs if p != pairs[k]], whys[k]) for pairs, clues, whys in DOES for k in range(3)]
for n, ((clue, right, wrongs, why), place) in enumerate(zip(ROWS, places(len(ROWS), 3, 163)), 1):
    does(f'c-does-{n}', clue, right, wrongs if n % 2 else wrongs[::-1], place, why, 'pool:which-two-do-that')
L.check({"how-they-look-alike": 2, "which-two-look-like-that": 3, "which-two-do-that": 3}, {"how-they-look-alike": 1, "which-two-look-like-that": 2, "which-two-do-that": 1},
        ['how-they-look-alike', 'which-two-look-like-that', 'which-two-do-that'])

NOTES = {
    "estimatedTimeMinutes": "20 minutes, in one or two short sittings, with about 10 minutes of looking at a real plant and animal",
    "howToIntroduce": [
        "Read every part of this lesson aloud. Your child is not expected to read it alone.",
        "You need one real plant and one real animal to look at: a house plant, a tree or a weed, and a pet, a bird at the window or a bug outside. Paper and crayons too.",
        "Use two questions again and again: \"What is true of both?\" for alike, and \"What is true of one but not the other?\" for different.",
        "Help your child look at two things: how the living thing looks (covering, parts, size, color) and what it does (how it moves, what it eats, the sounds it makes).",
        "Safety: look first. Your child touches a plant or an animal only when you say it is safe. No tasting plants. Do not touch wild animals, nests or bugs that may sting. Wash hands after.",
        "If your child has an allergy to animals or plants, watch through a window or from a distance.",
        "\"Apply and explain\" needs a real plant and a real animal. The app keeps what is typed and does not mark it. Tick each line of the answer key as you see or hear it, and keep the drawing.",
        "A child who is blind or has low vision can compare a safe plant and a calm pet by touch and sound: leaf and fur, still and moving, quiet and purring. In place of a drawing, your child can tell you what to draw, or show the two with clay, stickers or things to feel.",
        "If your child says only \"both need water\" or \"both are alive\", that is true, but it was not observed today. Ask: \"What can you see or feel that is true of both?\" Both may be green, both small, both soft, or both have a part that is thin.",
    ],
    "commonMisconceptions": [
        {"misconception": "Thinking plants are not alive because they do not move about.", "coachingPrompt": "Does this plant grow? Does it need water? Living things grow and need water."},
        {"misconception": "Thinking only furry, four-legged things are animals.", "coachingPrompt": "A bee, a fish and a bird are animals too. What does each one do that a plant does not?"},
        {"misconception": "Telling only how two things are different, never alike.", "coachingPrompt": "Now find one thing that is true of both of them."},
        {"misconception": "Telling what they like about the animal in place of what they observe.", "coachingPrompt": "What do your eyes tell you about it? What is it doing right now?"},
    ],
    "checkCoverage": [
        "Each mastery check has 8 questions. Your child passes with no more than 2 wrong. Read each question and its choices aloud.",
        "Two questions name two living things and ask how they look alike: a covering such as feathers or fur, or a part such as fins, leaves, wings or four legs.",
        "Three questions tell how two living things look, such as \"one has feathers, and one has fur\", and ask which two they are. The names in the choices do not show the answer: sometimes a name is in two choices and sometimes in one.",
        "Three questions tell what two living things do, such as \"one swims, and one flies\", and ask which two they are.",
        "The check shows that your child can tell how named plants and animals are alike and different. Observing real ones is for you to see in \"Apply and explain\".",
    ],
}

if __name__ == '__main__':
    print(L.write(sys.argv[1], NOTES, None))
