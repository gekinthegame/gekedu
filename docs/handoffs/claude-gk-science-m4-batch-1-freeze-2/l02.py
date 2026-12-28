"""Kindergarten Science M4-L02, SC.K.L.14.2: python3 l02.py <candidate root>."""
import sys
from gksci import Lesson, places, put

L = Lesson(4, 2, "Real or Pretend? Animals and Plants in Stories",
           {"skill": 'gk.science.l.real_or_pretend', "standard": 'SC.K.L.14.2', "prerequisites": ['SC.K.L.14.3']})

L.text('goal', 'g-world', "Pip opens a storybook. In the story, a bear sews a blue coat, cooks soup and talks to a singing flower. Pip giggles. Then Pip thinks about the bear at the zoo. That bear did not sew or cook. It ate fish, and it growled. Books, shows and games can make animals and plants do things they do not do in real life.")
L.text('goal', 'g-goal', "Goal: I can tell which things animals and plants really do, and which things are pretend in a book or a show.")
L.items('goal', 'g-before', ["You can tell how plants and animals look and what they do.", "Have a storybook or a cartoon with animals or plants in it.", "A grown-up reads this lesson aloud with you."])
L.word('g-word1', 'Real', "The way things are. You could observe it.")
L.word('g-word2', 'Pretend', "Made up. It does not happen in real life.")
L.word('g-word3', 'Story', "Something told in a book, a show, a game or a song. A story can have pretend parts.")
L.word('g-word4', 'Real life', "The world you can observe with your senses.")

L.text('teach', 't-head', "Real Life or Made Up?")
L.items('teach', 't-chart', [
    "Real animals: eat, drink, sleep, move, grow, and make their own sounds.",
    "Pretend animals in stories: talk with words, sew their own clothes, cook, read, drive.",
    "Real plants: grow, need water and light. Some plants make flowers and seeds.",
    "Pretend plants in stories: talk, sing, walk, have faces.",
])
L.text('teach', 't-idea1', "1. Books, shows and games tell stories. Some parts of a story can be real, and some parts can be pretend.")
L.text('teach', 't-idea2', "2. Real animals do not talk with words, sew their own clothes, cook or drive. In a story, an animal can do all of those. That part is pretend.")
L.text('teach', 't-idea3', "3. Real animals do many things. They eat, drink, sleep, grow and move. A real bear growls and catches fish. A real bird builds a nest.")
L.text('teach', 't-idea4', "4. Real plants do not talk, sing or walk, and they have no faces. In a story, a plant can. That part is pretend.")
L.text('teach', 't-idea5', "5. Real plants grow and need water and light. Some plants make flowers and seeds.")
L.text('teach', 't-idea6', "6. A story can mix real and pretend. A story rabbit can eat a carrot, which real rabbits do, and sew its own jacket, which real rabbits do not.")
L.text('teach', 't-idea7', "7. To check, ask: \"Could I observe a real one doing this by itself?\" Pretend stories are fun! A scientist just knows which part is which.")

L.text('worked', 'w1-intro', "Worked Example 1: In a book, a bear growls, sleeps in a den and bakes a cake. Which one is pretend?")
L.step('w1-s1', "Real bears growl. Real bears sleep in dens.")
L.step('w1-s2', "Real bears do not bake. Baking a cake is pretend.")
L.text('worked', 'w2-intro', "Worked Example 2: In a show, a daisy sings a song, knits a hat and grows toward the light. Which one could happen in real life?")
L.step('w2-s1', "Real daisies do not sing. Real daisies do not knit.")
L.step('w2-s2', "Real plants grow toward light. That one could happen in real life.")
L.text('worked', 'w3-intro', "Worked Example 3: Ben says, \"A frog in my book hops into a pond.\" Mia says, \"A frog in my book reads the news.\" Whose book shows something a real frog does?")
L.step('w3-s1', "Real frogs hop into ponds. Real frogs do not read.")
L.step('w3-s2', "Ben's book shows something a real frog does.")


def pretend(id, where_, who, a, b, c, right, place, why, where, **more):
    opts = [a, b, c]
    wrongs = [o for o in opts if o != opts[right]]
    L.one(id, f"In a {where_}, {who} does three things. Which one is pretend?", put(opts[right], wrongs, place), place, why, where, **more)


def real(id, where_, who, a, b, c, right, place, why, where, **more):
    opts = [a, b, c]
    wrongs = [o for o in opts if o != opts[right]]
    L.one(id, f"In a {where_}, {who} does three things. Which one could happen in real life?", put(opts[right], wrongs, place), place, why, where, **more)


def whose(id, story, right, wrongs, place, why, where, **more):
    L.one(id, story, put(right, wrongs, place), place, why, where, **more)


pretend('gp1', "book", "a bear", "Growls", "Sleeps in a den", "Bakes a cake", 2, 3, "Real bears growl and sleep in dens. They do not bake.", 'guided', hint="Which one have you seen only in stories?")
real('gp2', "show", "a daisy", "Sings a song", "Knits a hat", "Grows toward the light", 2, 1, "Real plants grow toward light. They do not sing or knit.", 'guided', hint="Which one could you observe in a garden?")
whose('gp3', "Ben says, \"A frog in my book hops into a pond.\" Mia says, \"A frog in my book reads the news.\" Whose book shows something a real frog does?", "Ben's book", ["Mia's book", "Both books"], 2,
      "Real frogs hop into ponds. They do not read.", 'guided', hint="Can a real frog hop? Can a real frog read?")

pretend('ip1', "game", "a fox", "Runs through the woods", "Drives a race car", "Digs a hole", 1, 2, "Real foxes run and dig. They do not drive.", 'independent')
pretend('ip2', "book", "a sunflower", "Tells a joke", "Grows tall", "Makes seeds", 0, 1, "Real sunflowers grow tall and make seeds. They do not tell jokes.", 'independent')
real('ip3', "show", "a goat", "Plays a drum", "Reads a map", "Chews on grass", 2, 3, "Real goats chew grass. They do not drum or read.", 'independent')
real('ip4', "book", "an apple tree", "Drops its apples", "Waves hello with a branch hand", "Walks to town", 0, 2, "Real apple trees drop their apples. They do not wave hello or walk.", 'independent')
whose('ip5', "Ava says, \"A duck in my show sews its own rain coat.\" Leo says, \"A duck in my show swims on a lake.\" Whose show has a duck doing something pretend?", "Ava's show", ["Leo's show", "Both shows"], 1,
      "Real ducks swim on lakes. They do not sew.", 'independent')
whose('ip6', "Kai says, \"A cow in my book eats grass.\" Zoe says, \"A cow in my book gives milk.\" Whose book shows something a real cow does?", "Both books", ["Kai's book", "Zoe's book"], 3,
      "Real cows eat grass, and real cows give milk.", 'independent')
L.one('ip7', "A storybook pig talks, ties its own bow tie and builds a brick house. Is the pig in the story like a real pig?", ["Yes. Real pigs do all of that", "No. Those things are pretend", "Yes. Real pigs tie bow ties"], 2,
      "Real pigs do not talk, tie bow ties or build with bricks.", 'independent')
L.one('ip8', "How can you check if something in a story is real or pretend?", ["Ask if a real one could do it by itself", "Ask if the story is funny", "Ask if the book is big"], 1,
      "If you could observe a real one doing it by itself, it is real.", 'independent')

L.written('ae1', "With a grown-up, look at a storybook, a cartoon or a game that the grown-up picked. It has an animal or a plant that does pretend things. Find two pretend things the animal or plant does or has. Find one thing that real ones do or have too, if there is one. Then tell two things you know a real one does. Draw two pictures: the story one and a real one. On a screen, a grown-up may type for you. On the printed page, a grown-up may write your words on the lines.",
          ["Uses a real book, show or game that the grown-up picked ahead, or the fox scene in the parent notes, and names the animal or plant.",
           "Names two things in it that are pretend, such as an animal talking or cooking, or a plant with a face, like a sunflower with eyes and a smile.",
           "Names one thing in it that real ones do or have, or says truly that there is none.", "Tells two true things a real one does.",
           "Draws the story one and a real one so that they look different, or tells a grown-up what to draw, or tells aloud how the two are different."],
          "My book has a rabbit. It sews a blue jacket and talks to its mother. Those are pretend. It eats carrots. Real rabbits eat plants too. Real rabbits hop and dig holes.", 'apply')
L.written('ext1', "Make up your own pretend animal or plant. Give it two pretend things, such as wheels or a singing voice. Give it one thing real ones have. Draw it. Tell a grown-up which parts are pretend and which part is real. On a screen, a grown-up may type for you. On the printed page, a grown-up may write your words on the lines.",
          ["Draws a made-up animal or plant.", "Names two parts or actions that are pretend.", "Names one part or action that real ones have."],
          "My pretend cat has wheels and sings songs. Those are pretend. It has whiskers. Real cats have whiskers.", 'extension')

# Two things from a story. Both are real four times, both are pretend four times, and one of each four times. The
# three choices are the same in every question.
MIX = ["Both are real", "Both are pretend", "One is real, and one is pretend"]
P = [("In a book, a bear eats fish and climbs a tree.", 0, "Real bears eat fish, and real bears climb trees."),
     ("In a show, a rabbit flies a plane and sews its own top hat.", 1, "Real rabbits do not fly planes, and they do not sew."),
     ("In a game, a fish swims in a pond and rides a bike.", 2, "Real fish swim. Riding a bike is pretend."),
     ("In a book, a hen lays an egg and pecks at seeds.", 0, "Real hens lay eggs, and real hens peck at seeds."),
     ("In a book, a rose winks one eye and tells a joke.", 1, "Real roses have no eyes, and they do not talk."),
     ("In a show, an owl teaches a class and hoots at night.", 2, "Real owls hoot at night. Teaching a class is pretend."),
     ("In a game, a tree drops its leaves and grows tall.", 0, "Real trees drop leaves, and real trees grow tall."),
     ("In a show, a dog reads a book and drives a truck.", 1, "Real dogs do not read, and they do not drive."),
     ("In a book, a mouse nibbles a seed and sews a dress.", 2, "Real mice nibble seeds. Sewing a dress is pretend."),
     ("In a show, a frog catches a fly and hops on a log.", 0, "Real frogs catch flies, and real frogs hop."),
     ("In a game, a cactus dances on two feet and sings.", 1, "Real cactus plants have no feet, and they do not sing."),
     ("In a book, a vine asks for a drink and climbs up a wall.", 2, "Real vines climb walls. Asking for a drink is pretend.")]
for n, ((story, k, why), place) in enumerate(zip(P, places(len(P), 3, 171)), 1):
    wrongs = [o for o in MIX if o != MIX[k]]
    L.one(f'c-mix-{n}', f"{story} Are those two things real or pretend?", put(MIX[k], wrongs if n % 2 else wrongs[::-1], place), place, why, 'pool:real-pretend-or-one-of-each')

# Four sets of three questions. The three questions of a set have the same three choices. Each choice is something one
# of the three living things really does, so the choices alone do not give the answer.
SETS = [(["Spins a web", "Gives milk", "Grows from an acorn"], [("book", "a spider", "Real spiders spin webs."), ("show", "a cow", "Real cows give milk."), ("game", "an oak tree", "Real oak trees grow from acorns.")]),
        (["Clucks to her chicks", "Makes honey", "Grows apples"], [("show", "a hen", "Real hens cluck to their chicks."), ("book", "a bee", "Real bees make honey."), ("book", "an apple tree", "Real apple trees grow apples.")]),
        (["Swims with its fins", "Builds a nest of twigs", "Digs a burrow"], [("game", "a trout", "Real trout swim with their fins."), ("book", "a robin", "Real robins build nests of twigs."), ("show", "a rabbit", "Real rabbits dig burrows.")]),
        (["Hangs upside down to sleep", "Hides nuts for winter", "Makes seeds in its big flower"], [("book", "a bat", "Real bats hang upside down to sleep."), ("show", "a squirrel", "Real squirrels hide nuts for winter."), ("game", "a sunflower", "Real sunflowers make seeds in their big flowers.")])]
R = [(w, who, why, choices, k) for choices, rows in SETS for k, (w, who, why) in enumerate(rows)]
for n, ((w, who, why, choices, k), place) in enumerate(zip(R, places(len(R), 3, 172)), 1):
    wrongs = [o for o in choices if o != choices[k]]
    L.one(f'c-real-{n}', f"In a {w}, {who} does three things. Which one does a real one do?", put(choices[k], wrongs if n % 2 else wrongs[::-1], place), place,
          why, 'pool:what-real-ones-do')

# The answer is the first child four times, the second child four times, and both four times. "Something a real one
# does" is asked six times and "something pretend" six times.
W = [("Ana says, \"A bird in my book builds a nest.\" Sam says, \"A bird in my book drives a bus.\" Whose book shows something a real bird does?", 0, "Ana", "Sam", "book", "Real birds build nests. They do not drive."),
     ("Ana says, \"A bird in my book builds a nest.\" Sam says, \"A bird in my book drives a bus.\" Whose book has a bird doing something pretend?", 1, "Ana", "Sam", "book", "Real birds build nests. Driving a bus is pretend."),
     ("Eli says, \"A squirrel in my show reads a letter.\" Ivy says, \"A squirrel in my show hides a nut.\" Whose show shows something a real squirrel does?", 1, "Eli", "Ivy", "show", "Real squirrels hide nuts. They do not read."),
     ("Eli says, \"A squirrel in my show reads a letter.\" Ivy says, \"A squirrel in my show hides a nut.\" Whose show has a squirrel doing something pretend?", 0, "Eli", "Ivy", "show", "Real squirrels hide nuts. Reading a letter is pretend."),
     ("Max says, \"A flower in my book opens in the morning.\" Lily says, \"A flower in my book needs water.\" Whose book shows something a real flower does?", 2, "Max", "Lily", "book", "Real flowers open in the morning, and real flowers need water."),
     ("Max says, \"A flower in my book hums a tune.\" Lily says, \"A flower in my book runs a race.\" Whose book has a flower doing something pretend?", 2, "Max", "Lily", "book", "Real flowers do not hum, and they do not run."),
     ("Noah says, \"A cat in my game chases a mouse.\" Emma says, \"A cat in my game flies with a cape.\" Whose game shows something a real cat does?", 0, "Noah", "Emma", "game", "Real cats chase mice. They do not fly."),
     ("Noah says, \"A cat in my game purrs.\" Emma says, \"A cat in my game flies with a cape.\" Whose game has a cat doing something pretend?", 1, "Noah", "Emma", "game", "Real cats purr. Flying with a cape is pretend."),
     ("Omar says, \"A tree in my show talks to a boy.\" Ruby says, \"A tree in my show loses its leaves.\" Whose show shows something a real tree does?", 1, "Omar", "Ruby", "show", "Real trees lose their leaves. They do not talk."),
     ("Omar says, \"A tree in my show talks to a boy.\" Ruby says, \"A tree in my show grows apples.\" Whose show has a tree doing something pretend?", 0, "Omar", "Ruby", "show", "Real trees grow apples. Talking is pretend."),
     ("Finn says, \"A fish in my book swims in the sea.\" Nora says, \"A fish in my book has fins.\" Whose book shows something true of a real fish?", 2, "Finn", "Nora", "book", "Real fish swim in the sea, and real fish have fins."),
     ("Finn says, \"A fish in my book goes to school with a backpack.\" Nora says, \"A fish in my book plays a trumpet.\" Whose book has a fish doing something pretend?", 2, "Finn", "Nora", "book", "Real fish do not carry backpacks, and they do not play trumpets.")]
for n, ((story, k, a, b, thing, why), place) in enumerate(zip(W, places(len(W), 3, 173)), 1):
    opts = [f"{a}'s {thing}", f"{b}'s {thing}", f"Both {thing}s"]
    wrongs = [o for o in opts if o != opts[k]]
    whose(f'c-whose-{n}', story, opts[k], wrongs if n % 2 else wrongs[::-1], place, why, 'pool:whose-story')
L.check({"real-pretend-or-one-of-each": 3, "what-real-ones-do": 3, "whose-story": 2}, {"real-pretend-or-one-of-each": 1, "what-real-ones-do": 2, "whose-story": 1},
        ['real-pretend-or-one-of-each', 'what-real-ones-do', 'whose-story'])

NOTES = {
    "estimatedTimeMinutes": "20 minutes, in one or two short sittings, with about 10 minutes with a book or a show",
    "howToIntroduce": [
        "Read every part of this lesson aloud. Your child is not expected to read it alone.",
        "You need a storybook, a cartoon or a game with an animal or a plant in it, and paper and crayons. Pick it before you start, and check that the animal or plant clearly does two pretend things or more, such as talking and cooking. If you have none, read this scene aloud and use it: \"A fox bakes a pie and reads a letter. Then the fox digs a den and goes to sleep.\"",
        "Use one question again and again: \"Could we observe a real one doing that by itself?\" A person can put a hat on a rabbit, so wearing a hat is not the best test. A rabbit that sews its own hat is pretend.",
        "Pretend is not wrong or bad. Stories are fun. The skill is to know which parts a real animal or plant could do.",
        "Most stories mix the two. A story rabbit that eats carrots and sews its own jacket has one real thing and one pretend thing. Help your child find both.",
        "If you can, set the story beside the real thing: a photo book, a pet, a bird at the window or a plant in a pot.",
        "\"Apply and explain\" needs a real book, show or game. The app keeps what is typed and does not mark it. Tick each line of the answer key as you see or hear it, and keep the drawings.",
        "A child who is blind or has low vision can use an audio story or a read-aloud and tell what the animal does in it, then tell what a real one does. In place of the two drawings, your child may tell you the two ways the story one and a real one are different, or tell you what to draw.",
    ],
    "commonMisconceptions": [
        {"misconception": "Thinking animals really talk with words because they do in shows.", "coachingPrompt": "What sound does our dog make? Has it ever said a word?"},
        {"misconception": "Thinking everything in a story is pretend, even the real parts.", "coachingPrompt": "The story bear eats fish. Do real bears eat fish?"},
        {"misconception": "Thinking plants have feelings or faces like cartoon plants.", "coachingPrompt": "Look at this real plant. Can you find a face? What does it really do?"},
        {"misconception": "Thinking an animal is pretend because they have never seen one.", "coachingPrompt": "You have not seen a whale, but people have. Let's find a photo."},
    ],
    "checkCoverage": [
        "Each mastery check has 8 questions. Your child passes with no more than 2 wrong. Read each question and its choices aloud.",
        "Three questions tell two things an animal or a plant does in a book, a show or a game, and ask if both are real, both are pretend, or one is real and one is pretend.",
        "Three questions name an animal or a plant in a story and ask which of three things real ones do. The other two are things that other living things do, so your child has to think about that animal or plant.",
        "Two questions tell what two children saw in a story and ask whose story shows something real, or something pretend. Sometimes the answer is both.",
        "The check shows that your child can tell real from pretend in short story lines. Looking at a real book or show is for you to see in \"Apply and explain\".",
    ],
}

if __name__ == '__main__':
    print(L.write(sys.argv[1], NOTES, None))
