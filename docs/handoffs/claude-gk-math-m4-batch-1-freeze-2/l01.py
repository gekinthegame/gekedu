"""Kindergarten Math M4-L01, MA.K.M.1.1: python3 l01.py <candidate root>."""
import sys
from gkmath import Lesson

L = Lesson(4, 1, "What Can We Measure? Length, Volume and Weight",
           {"skill": 'gk.math.m.measurable_attributes', "standard": 'MA.K.M.1.1', "prerequisites": [], "habits": ['MA.K12.MTR.4.1']})

L.text('goal', 'g-world', "Trixie the triceratops digs up a big bone. She wonders about it. How long is it? How heavy is it? Trixie can measure a thing in more than one way.")
L.text('goal', 'g-goal', "Goal: I can tell what we can measure about one thing: how long it is, how heavy it is, or how much it holds.")
L.items('goal', 'g-before', ["Have a cup, a spoon and a toy nearby.", "A grown-up reads this lesson aloud with you."])
L.word('g-word1', 'Measure', "To find out how much there is of something, like how long or how heavy.")
L.word('g-word2', 'Length', "How long, how tall or how high a thing is.")
L.word('g-word3', 'Weight', "How heavy a thing is.")
L.word('g-word4', 'Volume', "How much a thing holds, or how much space it takes up.")

L.text('teach', 't-head', "Three Things to Measure")
L.items('teach', 't-chart', [
    "Length: how long, how tall or how high.",
    "Weight: how heavy or how light.",
    "Volume: how much it holds.",
])
L.text('teach', 't-idea1', "1. Look at a spoon. Run your finger from one end to the other end. That is its length. Length tells how long.")
L.text('teach', 't-idea2', "2. Length can go up, too. How tall is a tree? How high is a shelf? Those are length.")
L.text('teach', 't-idea3', "3. Hold a toy in your hand. Feel it push down. That is its weight. Weight tells how heavy.")
L.text('teach', 't-idea4', "4. Look inside a cup. It can hold water. How much it holds is its volume.")
L.text('teach', 't-idea5', "5. One thing can be measured in more than one way. A bucket has a length: how tall it is. It has a weight: how heavy it is. It has a volume: how much it holds.")
L.text('teach', 't-idea6', "6. Today we look for three things to measure: length, weight and volume. An object's color and its name are none of these.")
L.text('teach', 't-idea7', "7. Today you do not need to measure. You only say WHAT can be measured.")

L.text('worked', 'w1-intro', "Worked Example 1: Trixie asks, \"How long is this bone?\" What is she asking about?")
L.step('w1-s1', "\"How long\" is about going from one end to the other end.")
L.step('w1-s2', "She is asking about its length.")
L.text('worked', 'w2-intro', "Worked Example 2: Trixie picks up a rock. \"Oof, this is heavy!\" What is she telling about?")
L.step('w2-s1', "Heavy is how hard it pushes down on her.")
L.step('w2-s2', "She is telling about its weight.")
L.text('worked', 'w3-intro', "Worked Example 3: What can we measure about a watering can?")
L.step('w3-s1', "How tall it is: its length. How heavy it is: its weight.")
L.step('w3-s2', "How much water it holds: its volume. We can measure all three.")

KINDS = ["Length", "Weight", "Volume"]
WHY = {1: "is about length", 2: "is about weight", 3: "is about volume: how much it holds"}

def kind(id, text, right, where, **more):
    L.one(id, f"{text} What is this about?", KINDS, right, f"That {WHY[right]}.", where, **more)

ABOUT = {'long': 'length', 'tall': 'length', 'heavy': 'weight', 'much': 'volume'}

def can(id, thing, options, right, where, **more):
    L.one(id, f"Which of these tells about the length, weight or volume of {thing}?", options, right, f"\"{options[right - 1]}\" is about its {ABOUT[options[right - 1].split()[1]]}. The other two do not tell how long, how heavy or how much it holds.", where, **more)

kind('gp1', "Trixie asks, \"How tall is this fern?\"", 1, 'guided', hint="Tall goes from the bottom to the top.")
kind('gp2', "Trixie asks, \"How much water does this shell hold?\"", 3, 'guided', hint="How much it holds has its own word.")
can('gp3', "a log", ["What color it is", "How heavy it is", "Who found it"], 2, 'guided', hint="Which one tells how long, how heavy or how much?")

kind('ip1', "Trixie says, \"This egg is so light!\"", 2, 'independent')
kind('ip2', "Trixie asks, \"How long is my tail?\"", 1, 'independent')
kind('ip3', "Trixie says, \"This nest holds a lot of eggs.\"", 3, 'independent')
kind('ip4', "Trixie asks, \"How high is that cliff?\"", 1, 'independent')
kind('ip5', "Trixie asks, \"How heavy is this tooth?\"", 2, 'independent')
can('ip6', "a bucket", ["How much it holds", "What it is called", "What color it is"], 1, 'independent')
can('ip7', "a stick", ["Who it belongs to", "What color it is", "How long it is"], 3, 'independent')
kind('ip8', "Trixie says, \"This cup is full to the top.\"", 3, 'independent')

L.written('ae1', "Pick up a cup. Tell a grown-up three things you could measure about it. Then pick a toy and tell two things you could measure about it. You do not need to measure. On a screen, a grown-up may type for you. On the printed page, a grown-up may write your words on the lines.",
          ["Says the cup's length (how tall or how wide), in the child's own words.", "Says the cup's weight (how heavy).", "Says the cup's volume (how much it holds).",
           "Names two things that can be measured about the toy, such as how long and how heavy."],
          "How tall the cup is. How heavy it is. How much water goes in it. My truck: how long it is and how heavy it is.", 'apply')
L.written('ext1', "Go on a hunt at home. Find one thing that is very long, one thing that is very heavy, and one thing that holds a lot. Tell a grown-up which is which. On a screen, a grown-up may type for you. On the printed page, a grown-up may write your words on the lines.",
          ["Finds a long thing and says it is long.", "Finds a heavy thing and says it is heavy.", "Finds a thing that holds a lot and says so."],
          "The broom is long. The big book is heavy. The bathtub holds a lot.", 'extension')

KIND = [("Trixie asks, \"How long is this leaf?\"", 1), ("Trixie says, \"This rock is too heavy to lift.\"", 2), ("Trixie asks, \"How much sand fits in this pail?\"", 3),
        ("Trixie says, \"That tree is very tall.\"", 1), ("Trixie asks, \"Which weighs more, the bone or the rock?\"", 2), ("Trixie says, \"This bowl is empty.\"", 3),
        ("Trixie asks, \"How far is it from my nose to my tail?\"", 1), ("Trixie says, \"This feather is light.\"", 2), ("Trixie asks, \"How much water does the pond hold?\"", 3),
        ("Trixie says, \"My horn is short.\"", 1), ("Trixie asks, \"How heavy is the baby dinosaur?\"", 2), ("Trixie says, \"The jar holds more than the cup.\"", 3),
        ("Trixie asks, \"How high can the vine climb?\"", 1), ("Trixie says, \"The big egg weighs more than the small egg.\"", 2), ("Trixie says, \"The pail is half full.\"", 3)]
for n, (text, right) in enumerate(KIND, 1):
    kind(f'c-kind-{n}', text, right, 'pool:what-kind')
# Wrong choices begin with How as often as not, so "pick the one that says How" does not work.
CAN = [("a bone", ["How long it is", "How pretty it is", "Who dug it up"], 1), ("a rock", ["What it is called", "How heavy it is", "How shiny it is"], 2),
       ("a pail", ["Who it belongs to", "What color it is", "How much it holds"], 3), ("a tree", ["How tall it is", "What it is called", "Who planted it"], 1),
       ("an egg", ["How pretty it is", "How heavy it is", "Whose egg it is"], 2), ("a cup", ["What color it is", "How shiny it is", "How much it holds"], 3),
       ("a rope", ["What it is made of", "How long it is", "What color it is"], 2), ("a watermelon", ["How heavy it is", "How yummy it is", "What color it is"], 1),
       ("a bathtub", ["How shiny it is", "What color it is", "How much water it holds"], 3)]
for n, (thing, options, right) in enumerate(CAN, 1):
    can(f'c-can-{n}', thing, options, right, 'pool:can-measure')
L.check({"what-kind": 5, "can-measure": 3}, {"what-kind": 2, "can-measure": 2}, ['what-kind', 'can-measure'])

def g(id, text, right, where='game'):
    L.one(id, text, KINDS, right, f"That {WHY[right]}.", where)
g('k-tut', "How long is it?", 1)
g('k-a1', "How heavy is it?", 2); g('k-a2', "How much does it hold?", 3); g('k-a3', "How tall is it?", 1); g('k-a4', "It is very light.", 2)
g('k-b1', "The cup is full.", 3); g('k-b2', "The rope is short.", 1); g('k-b3', "The rock weighs a lot.", 2); g('k-b4', "The pail is empty.", 3)
g('k-boss-1', "How high is the hill?", 1); g('k-boss-2', "Which egg is heavier?", 2); g('k-boss-3', "Which jar holds more?", 3); g('k-boss-4', "Which tail is longer?", 1)
for id, text, right in [('k-x1', "The bone is long.", 1), ('k-x2', "The bowl holds a lot.", 3), ('k-x3', "The leaf is light.", 2), ('k-x4', "The tree is tall.", 1)]:
    g(id, text, right, 'bonus:k-bonus')
L.stage('measure-1', [('tutorial', ['k-tut']), ('main', ['k-a1', 'k-a2']), ('main', ['k-a3', 'k-a4']), ('boss', ['k-boss-1', 'k-boss-2'])])
L.stage('measure-2', [('main', ['k-b1', 'k-b2']), ('main', ['k-b3', 'k-b4']), ('bonus', ('k-bonus', 2)), ('boss', ['k-boss-3', 'k-boss-4'])])

NOTES = {
    "estimatedTimeMinutes": "15 to 20 minutes, in one or two short sittings",
    "howToIntroduce": [
        "Read every part of this lesson aloud. Your child is not expected to read it alone.",
        "Use real things. Let your child run a finger along a spoon for length, hold a toy for weight, and look inside a cup for volume.",
        "No measuring is needed in this lesson. Your child only says what could be measured. Rulers and scales come in later grades.",
        "Use the everyday words first: how long, how tall, how heavy, how much it holds. Then add the words length, weight and volume. Volume is the hardest of the three words; \"how much it holds\" is fine.",
        "Tall, high, long, short and far are all about length. Help your child hear that they belong together.",
        "Show that one thing has more than one measure. A bucket is tall, it is heavy or light, and it holds water.",
        "In \"Apply and explain\" your child tells what could be measured about a cup and a toy. The app keeps what is typed and does not mark it. Tick each line of the answer key as you hear it.",
    ],
    "commonMisconceptions": [
        {"misconception": "Thinking big always means heavy.", "coachingPrompt": "Hold this big pillow and this small rock. Which is heavier?"},
        {"misconception": "Thinking tall is not length because it goes up.", "coachingPrompt": "Lay the bottle down. Is it long now? It is the same bottle."},
        {"misconception": "Saying a thing can be measured in only one way.", "coachingPrompt": "You told me how long it is. What else could we find out about it?"},
        {"misconception": "Mixing up how much a cup holds with how heavy it is.", "coachingPrompt": "Is that about what goes inside, or about how hard it pushes on your hand?"},
    ],
    "checkCoverage": [
        "Each mastery check has 8 questions. Your child passes with no more than 2 wrong. Read each question aloud.",
        "Five questions give something Trixie says or asks, and your child chooses length, weight or volume. Each is the answer equally often.",
        "Three questions ask which of three things tells about an object's length, weight or volume. The other two choices are things like its color, its owner or how pretty it is.",
        "The check shows that your child can match everyday measuring words to length, weight and volume. Naming what can be measured about a real object in their hands is for you to hear in \"Apply and explain\".",
    ],
}

if __name__ == '__main__':
    print(L.write(sys.argv[1], NOTES, None))
