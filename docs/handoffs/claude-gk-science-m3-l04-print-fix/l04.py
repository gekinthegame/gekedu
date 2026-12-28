"""Kindergarten Science M3-L04, SC.K.E.5.5: python3 l04.py <candidate root>."""
import sys
from gksci import Lesson, places, put

L = Lesson(3, 4, "Big and Small: How Things Look from Earth",
           {"skill": 'gk.science.e.big_and_small', "standard": 'SC.K.E.5.5', "prerequisites": ['SC.K.N.1.2']})

L.text('goal', 'g-world', "Cosmo the space explorer stands in the yard and looks around. The house looks big. The tree looks big. Cosmo looks up. A bird high in the sky looks like a tiny speck. At night the Moon looks like a big circle, and the stars look like tiny dots. Big and small, everywhere Cosmo looks!")
L.text('goal', 'g-goal', "Goal: I can observe things from where I stand on Earth and tell which look big and which look small.")
L.items('goal', 'g-before', ["You can observe a thing with your senses and say what you notice.", "Have paper and crayons.", "Be ready to look out of a window or go outside with a grown-up.", "A grown-up reads this lesson aloud with you."])
L.word('g-word1', 'Earth', "The world we live on. The ground under your feet is part of Earth.")
L.word('g-word2', 'Big', "Taking up a lot of room in what you see.")
L.word('g-word3', 'Small', "Taking up only a little room in what you see.")
L.word('g-word4', 'Speck', "A very tiny dot.")

L.text('teach', 't-head', "How Big Does It Look?")
L.items('teach', 't-chart', [
    "Look from where you stand.",
    "Some things look big: the house next to you, a tree you lean on.",
    "Some things look small: a bird high up, a star at night.",
    "Compare two things: which one looks bigger?",
])
L.text('teach', 't-idea1', "1. When you look around from where you stand on Earth, some things look big and some things look small.")
L.text('teach', 't-idea2', "2. Things right next to you can look very big. A house, a tree and a bus look big when you stand beside them.")
L.text('teach', 't-idea3', "3. Some things you see look small. A bird high in the sky looks like a speck. A plane high up looks like a toy.")
L.text('teach', 't-idea4', "4. Look at the night sky. The Moon looks like a big circle. The stars look like tiny dots. The Moon looks much bigger than a star.")
L.text('teach', 't-idea5', "5. You can compare. Stay safe first: never look at the Sun, and never hold your thumb up to it. Pick a tree. Hold your thumb out at the end of your arm. Does your thumb cover the tree? If it does, the tree looks small from here.")
L.text('teach', 't-idea6', "6. Some things are too small to see from where you stand, like one ant on a hill across the valley.")
L.text('teach', 't-idea7', "7. Stay safe. Never look at the Sun, and never hold your thumb up to it. Look at the Moon, clouds, birds and trees.")

L.text('worked', 'w1-intro', "Worked Example 1: It is night. Cosmo looks at the Moon and at one star. Which looks bigger in the sky?")
L.step('w1-s1', "The Moon looks like a big circle. A star looks like a tiny dot.")
L.step('w1-s2', "The Moon looks bigger.")
L.text('worked', 'w2-intro', "Worked Example 2: Cosmo looks up at a bird flying very high. How does the bird look from the ground?")
L.step('w2-s1', "High in the sky, a bird takes up only a tiny bit of what Cosmo sees.")
L.step('w2-s2', "It looks small, like a speck.")
L.text('worked', 'w3-intro', "Worked Example 3: Cosmo makes a group of things that look big from the yard. Which belongs in it: the house Cosmo stands beside, a star, or a plane high in the sky?")
L.step('w3-s1', "A star looks like a dot. A plane high up looks like a toy.")
L.step('w3-s2', "The house beside Cosmo looks big. It belongs in the group.")

LOOK = {'big': "It looks big", 'small': "It looks small", 'none': "It is too small to see"}


def cmp(id, prompt, right, wrongs, place, why, where, **more):
    L.one(id, prompt, put(right, wrongs, place), place, why, where, **more)


def look(id, story, right, place, why, where, thing=None, **more):
    others = [k for k in ['big', 'small', 'none'] if k != right]
    L.one(id, f"{story} How does {'the ' + thing if thing else 'it'} look to Cosmo?", put(LOOK[right], [LOOK[o] for o in others], place), place, why, where, **more)


def belongs(id, group, right, wrongs, place, why, where, **more):
    L.one(id, f"Cosmo stands in the yard and makes a group of things that look {group} from there. Which one belongs in the group?", put(right, wrongs, place), place, why, where, **more)


cmp('gp1', "It is night. Cosmo looks at the Moon and at one star. Which looks smaller in the sky?", "The star", ["The Moon", "They look the same"], 2,
    "A star looks like a tiny dot. The Moon looks like a big circle.", 'guided', hint="Which one looks like a dot?")
look('gp2', "Cosmo stands right beside a fire truck.", 'big', 1, "A fire truck right beside you takes up a lot of what you see. It looks big.", 'guided', hint="Think of standing next to a fire truck. Can you see over it?")
belongs('gp3', "small", "A bird high in the sky", ["The fence Cosmo leans on", "The tree beside Cosmo"], 3, "A bird high in the sky looks like a speck.", 'guided', hint="Which one looks like a speck?")

cmp('ip1', "Cosmo stands beside a tall tree and sees a plane high in the sky. Which looks bigger to Cosmo?", "The tree", ["The plane", "They look the same"], 1,
    "The tree beside Cosmo looks big. The plane high up looks like a toy.", 'independent')
cmp('ip2', "Cosmo sits on the porch steps and sees a kite very high up. Which looks smaller to Cosmo?", "The kite", ["The porch", "They look the same"], 3,
    "A kite very high up looks small. The porch Cosmo sits on looks big.", 'independent')
look('ip3', "Cosmo looks up at a helicopter flying very high.", 'small', 2, "A helicopter very high up takes up only a tiny bit of what you see. It looks small.", 'independent')
look('ip4', "Cosmo looks across a wide lake for one ladybug on the far shore.", 'none', 3, "One ladybug across a wide lake is too small to see.", 'independent')
look('ip5', "Cosmo stands at the foot of a tall slide.", 'big', 2, "A tall slide right beside you looks big.", 'independent')
belongs('ip6', "big", "The wall Cosmo stands beside", ["A star", "A balloon high in the sky"], 1, "A wall right beside you looks big.", 'independent')
belongs('ip7', "small", "A star", ["The tree beside Cosmo", "The gate Cosmo holds"], 2, "A star looks like a tiny dot.", 'independent')
L.one('ip8', "Cosmo holds a thumb out at the end of one arm. The thumb covers the whole Moon. What does that show?", ["The Moon looks big from here", "The Moon looks small from here", "The Moon is gone"], 2,
      "If your thumb can cover a thing, it looks small from where you stand.", 'independent')

L.written('ae1', "Go outside or to a window with a grown-up. Never look at the Sun. Look around from where you stand. Find three things that look big and three things that look small. Try to find one of them in the sky, such as a cloud, a bird, a plane or the Moon. Hold your thumb out at the end of your arm. Which things can your thumb cover? Draw the six things the size they look. Tell a grown-up about them. On a screen, a grown-up may type for you. On the printed page, a grown-up may write your words on the lines.",
          ["Looks at real things from one spot, outside or at a window.", "Names three things that look big and three that look small from that spot.",
           "One of the things is in the sky, if the sky can be seen.", "Uses the thumb test on things other than the Sun, and says which things the thumb covers.",
           "Draws the things the size they look, with big ones big and small ones small."],
          "The house looks big. The tree looks big. Our car looks big. A bird looks small. The car way down the road looks small. The plane looks small. My thumb covers the plane and the bird. It does not cover the house.", 'apply')
L.written('ext1', "On a clear night, look at the sky with a grown-up. Find the Moon if it is out, and find the stars. Which looks bigger? Are all the stars the same? Draw the night sky the way it looks. Tell a grown-up what you saw. On a screen, a grown-up may type for you. On the printed page, a grown-up may write your words on the lines.",
          ["Looks at the real night sky.", "Says truly what was seen, such as the Moon looking bigger than the stars, or some stars looking brighter than others.", "Draws the sky the way it looked. If the Moon was not out, the drawing shows stars only."],
          "The Moon looks big and round. The stars look like tiny dots. Some dots are brighter. My thumb can cover the Moon.", 'extension')

# The thing right beside Cosmo is the answer six times and the thing high or far off six times; "bigger" and "smaller"
# are asked six times each. The Moon is compared only with a star.
CMP = [("It is evening. Cosmo sees the full Moon low over the sea and the first star of the night above it. Which looks bigger in the sky?", "The Moon", ["The star", "They look the same"], "The Moon looks like a big circle. A star looks like a tiny dot."),
       ("Before sunrise, in a dark sky, Cosmo sees a bright star over the barn and a half Moon beside it. Which looks smaller in the sky?", "The star", ["The Moon", "They look the same"], "The star looks like a dot. The lit part of the Moon looks like half a circle, and it still looks bigger than the star."),
       ("Cosmo stands beside a house and sees a plane high in the sky. Which looks bigger to Cosmo?", "The house", ["The plane", "They look the same"], "The house beside Cosmo looks big. The plane high up looks like a toy."),
       ("Cosmo stands beside a barn and sees a bird high in the sky. Which looks smaller to Cosmo?", "The bird", ["The barn", "They look the same"], "A bird high in the sky looks like a speck. The barn beside Cosmo looks big."),
       ("Cosmo sees a balloon very high up, and leans on a tree. Which looks bigger to Cosmo?", "The tree", ["The balloon", "They look the same"], "The tree Cosmo leans on looks big. A balloon very high up looks small."),
       ("Cosmo sees a kite very high up, and sits on a big rock. Which looks smaller to Cosmo?", "The kite", ["The rock", "They look the same"], "A kite very high up looks small. The big rock Cosmo sits on looks big."),
       ("Cosmo stands at the door of a bus and sees a jet plane high in the sky. Which looks smaller to Cosmo?", "The jet plane", ["The bus", "They look the same"], "A jet plane high in the sky looks small. The bus beside Cosmo looks big."),
       ("Cosmo sees a hawk circling very high, and stands beside a truck. Which looks bigger to Cosmo?", "The truck", ["The hawk", "They look the same"], "The truck beside Cosmo looks big. A hawk very high up looks like a speck."),
       ("Cosmo stands beside a tall fence and sees a boat far out at sea. Which looks smaller to Cosmo?", "The boat", ["The fence", "They look the same"], "A boat far out at sea looks small. The fence beside Cosmo looks big."),
       ("Cosmo sees a ship far out at sea, and stands beside a beach hut. Which looks bigger to Cosmo?", "The beach hut", ["The ship", "They look the same"], "The hut beside Cosmo looks big. A ship far out at sea looks small."),
       ("Cosmo holds two balls of the same size, one in each hand, side by side. Which looks bigger to Cosmo?", "They look the same", ["The ball in the left hand", "The ball in the right hand"], "Two balls of the same size, side by side, look the same."),
       ("Cosmo sets two cups of the same size side by side on the table. Which looks smaller to Cosmo?", "They look the same", ["The cup on the left", "The cup on the right"], "Two cups of the same size, side by side, look the same.")]
for n, ((prompt, right, wrongs, why), place) in enumerate(zip(CMP, places(len(CMP), 3, 141)), 1):
    cmp(f'c-cmp-{n}', prompt, right, wrongs if n % 2 else wrongs[::-1], place, why, 'pool:which-looks-bigger')

# Big, small and too small to see are each the answer four times. "Cosmo stands", "Cosmo looks at" and "Cosmo looks for
# one" each go with more than one answer, so the wording of the story does not give the answer.
LOOKS = [("Cosmo stands right beside a school bus.", 'bus', 'big', "A bus right beside you takes up a lot of what you see."),
         ("Cosmo stands on a beach and watches a sailboat far out at sea.", 'sailboat', 'small', "A boat far out at sea takes up only a tiny bit of what you see."),
         ("Cosmo stands on a hill. One ant walks on another hill, far across the valley.", 'ant', 'none', "One ant across a wide valley is too small to see."),
         ("Cosmo looks up at a tall tree from the foot of its trunk.", 'tree', 'big', "A tall tree right beside you takes up a lot of what you see."),
         ("Cosmo looks up at a gull gliding very high.", 'gull', 'small', "A gull very high up takes up only a tiny bit of what you see."),
         ("Cosmo looks up at the Moon, where one grain of sand lies.", 'grain of sand', 'none', "One grain of sand on the Moon is too small to see from Earth."),
         ("Cosmo looks for one elephant at the zoo and finds it right at the fence, one step away.", 'elephant', 'big', "An elephant one step away takes up a lot of what you see."),
         ("Cosmo looks for one star at night and finds it.", 'star', 'small', "A star looks like a tiny dot."),
         ("Cosmo looks for one flea on a dog far across a field.", 'flea', 'none', "One flea far across a field is too small to see."),
         ("Cosmo looks at a house from its front step.", 'house', 'big', "A house right beside you takes up a lot of what you see."),
         ("Cosmo lies on the grass as a jet flies very high overhead.", 'jet', 'small', "A jet very high up looks like a toy."),
         ("Cosmo looks at a far mountain, where one pebble lies on top.", 'pebble', 'none', "One pebble on a far mountain is too small to see.")]
for n, ((story, thing, right, why), place) in enumerate(zip(LOOKS, places(len(LOOKS), 3, 142)), 1):
    look(f'c-look-{n}', story, right, place, f"{why} {LOOK[right]}.", 'pool:how-does-it-look', thing=thing)

# Four sets of three questions. The three questions of a set have the same three choices, and each choice is the answer
# once: one thing looks big, one looks small, and one is too small to see. Every choice starts with "A" or "One", and
# which of the three is longest or shortest changes from set to set.
SETS = [(["A house one step away", "A plane high in the sky", "A bee on a far hill"], ["A house one step away looks big.", "A plane high in the sky looks small.", "A bee on a far hill is too small to see."]),
        (["A tree close enough to touch", "One star", "A grain of sand on the Moon"], ["A tree close enough to touch looks big.", "A star looks like a tiny dot.", "A grain of sand on the Moon is too small to see."]),
        (["A shed an arm's length away from Cosmo", "A kite very high up", "A ladybug across a valley"], ["A shed an arm's length away looks big.", "A kite very high up looks small.", "A ladybug across a valley is too small to see."]),
        (["A car next to Cosmo", "A balloon very high up", "A pebble on the top of a far mountain"], ["A car next to Cosmo looks big.", "A balloon very high up looks small.", "A pebble on a far mountain is too small to see."])]
GROUPS = ["look big from there", "look small from there", "are too small to see from there"]
ROWS = [(GROUPS[g], choices[g], [c for c in choices if c != choices[g]], whys[g]) for choices, whys in SETS for g in range(3)]
for n, ((group, right, wrongs, why), place) in enumerate(zip(ROWS, places(len(ROWS), 3, 143)), 1):
    L.one(f'c-belong-{n}', f"Cosmo stands in the yard and makes a group of things that {group}. Which one belongs in the group?", put(right, wrongs if n % 2 else wrongs[::-1], place), place, why, 'pool:looks-big-looks-small')
L.check({"which-looks-bigger": 3, "how-does-it-look": 2, "looks-big-looks-small": 3}, {"which-looks-bigger": 2, "how-does-it-look": 1, "looks-big-looks-small": 1},
        ['which-looks-bigger', 'how-does-it-look', 'looks-big-looks-small'])

NOTES = {
    "estimatedTimeMinutes": "20 minutes, in one or two short sittings, with about 10 minutes of looking and drawing",
    "howToIntroduce": [
        "Read every part of this lesson aloud. Your child is not expected to read it alone.",
        "You need paper and crayons, and a window or a spot outside with a view of the sky.",
        "This lesson is about how big things look from where we stand. It is not about how big they really are, and it does not explain why. The next lesson, on near and far, takes up the why. If your child says \"the plane is really big\", say, \"Yes! And how big does it look from here?\"",
        "Safety first: never look at the Sun, and never use the thumb test on the Sun. Say this before the first try.",
        "Teach the thumb test: one arm straight out, thumb up, one eye closed. If the thumb covers the thing, the thing looks small from here. Start with a tree across the road. Later try a cloud that is well away from the Sun, and the Moon. The Moon looks much bigger than a star, and still a thumb covers it: next to the thumb it looks small. Both are true.",
        "The night sky part is in the extension, so it can wait for a clear evening.",
        "\"Apply and explain\" needs a real look around from one spot. The app keeps what is typed and does not mark it. Tick each line of the answer key as you see or hear it, and keep the drawing.",
        "A child who is blind or has low vision can work with a partner who stands at the same spot and tells how big each thing looks from there. Show it with tokens: a big button for a thing that looks big, a small bead for a thing that looks small. Touching the real wall or pebble tells how big it really is, which is a different thing from how big it looks.",
    ],
    "commonMisconceptions": [
        {"misconception": "Answering with how big a thing really is, not how big it looks.", "coachingPrompt": "It is a big plane. From here, can your thumb cover it? How big does it look?"},
        {"misconception": "Thinking stars really are tiny dots.", "coachingPrompt": "They look like tiny dots from here. We will find out more in the next lesson."},
        {"misconception": "Thinking the Moon and a star look the same size.", "coachingPrompt": "Look at both tonight. Which one looks like a round disk, and which one looks like a dot?"},
        {"misconception": "Drawing everything the same size.", "coachingPrompt": "Which took up more of what you saw, the house or the bird? Show that in your picture."},
    ],
    "checkCoverage": [
        "Each mastery check has 8 questions. Your child passes with no more than 2 wrong. Read each question and its choices aloud.",
        "Three questions name two things Cosmo sees and ask which looks bigger, or which looks smaller. In two of the twelve, the things look the same.",
        "Two questions tell where Cosmo is looking and ask how a thing looks: big, small, or too small to see.",
        "Three questions ask which of three things belongs in a group: things that look big from the yard, things that look small from there, or things that are too small to see from there.",
        "The check shows that your child can tell which things look big and small from Earth. Looking at real things is for you to see in \"Apply and explain\".",
    ],
}

if __name__ == '__main__':
    print(L.write(sys.argv[1], NOTES, None))
