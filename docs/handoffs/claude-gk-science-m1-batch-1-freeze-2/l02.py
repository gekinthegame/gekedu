"""Kindergarten Science M1-L02, SC.K.N.1.2: python3 l02.py <candidate root>."""
import sys
from gksci import Lesson, places, put

L = Lesson(1, 2, "What Do You Notice? Observing with the Five Senses",
           {"skill": 'gk.science.n.observe_with_senses', "standard": 'SC.K.N.1.2', "prerequisites": ['SC.K.L.14.1']})

L.text('goal', 'g-world', "Marina finds a shell on the sand. She does not just walk past. She stops. She looks at it. She feels it. She holds it to her ear. \"It is white. It is bumpy. It is cool.\" Marina is observing.")
L.text('goal', 'g-goal', "Goal: I can observe a thing with my senses and say what I notice.")
L.items('goal', 'g-before', ["You know the five senses: sight, hearing, smell, taste and touch.", "Have one thing from nature that you can reach, such as a leaf, a rock or a flower. A grown-up helps you pick it.", "A grown-up reads this lesson aloud with you."])
L.word('g-word1', 'Observe', "To use your senses to find out about something.")
L.word('g-word2', 'Observation', "Something you find out with your senses. \"The rock is gray\" is an observation.")
L.word('g-word3', 'Notice', "To see, hear, smell or feel something and pay attention to it.")
L.word('g-word4', 'Describe', "To tell what a thing is like.")

L.text('teach', 't-head', "Stop, Use Your Senses, Tell")
L.items('teach', 't-chart', [
    "Stop and pay attention to one thing.",
    "Use your senses: look, listen, feel and smell.",
    "Tell what you notice: \"It is ...\" \"It feels ...\" \"It sounds ...\"",
])
L.text('teach', 't-idea1', "1. To observe is to use your senses to find out about something. Scientists observe the world: plants, animals, rocks, water, the sky.")
L.text('teach', 't-idea2', "2. An observation tells what you found out with a sense. \"The leaf is green\" comes from sight. \"The leaf feels smooth\" comes from touch.")
L.text('teach', 't-idea3', "3. Describing words make good observations: colors, shapes, big or small, loud or soft, rough or smooth, wet or dry, warm or cold.")
L.text('teach', 't-idea4', "4. Some things we say are not observations. \"I like this leaf\" tells how you feel about it. \"The leaf is sad\" is pretend. Your senses did not find those out.")
L.text('teach', 't-idea5', "5. A guess is not an observation. \"A bird dropped this leaf\" is a guess if you did not see it happen.")
L.text('teach', 't-idea6', "6. Use more than one sense. You can look at a rock, feel it, and tap it to hear its sound. Then you know more about it.")
L.text('teach', 't-idea7', "7. Stay safe. Do not taste things you find outside. Smell gently. Touch only what a grown-up says is safe. Never look right at the Sun.")

L.text('worked', 'w1-intro', "Worked Example 1: Marina feels a rock. She says, \"The rock is rough.\" Which sense did she use to observe that?")
L.step('w1-s1', "Rough is how a thing feels on your skin.")
L.step('w1-s2', "She used touch.")
L.text('worked', 'w2-intro', "Worked Example 2: Marina looks at a flower. Which one is an observation: \"The flower is yellow\" or \"The flower is the best flower\"?")
L.step('w2-s1', "Yellow is a color. Marina found it out with her eyes.")
L.step('w2-s2', "\"The best\" tells what Marina likes. Eyes cannot see \"best\". \"The flower is yellow\" is the observation.")
L.text('worked', 'w3-intro', "Worked Example 3: Marina wants to find out what sound a dry leaf makes. What should she do?")
L.step('w3-s1', "Sounds are found out with hearing.")
L.step('w3-s2', "She should crunch the leaf and listen.")

SENSES = {'sight': 'Sight', 'hearing': 'Hearing', 'smell': 'Smell', 'taste': 'Taste', 'touch': 'Touch'}
WHY = {'sight': "is something you see, so it comes from sight", 'hearing': "is something you hear, so it comes from hearing", 'smell': "is something your nose finds out, so it comes from smell",
       'taste': "is something your tongue finds out, so it comes from taste", 'touch': "is something you feel on your skin, so it comes from touch"}


def sense(id, said, what, right, others, place, where, **more):
    L.one(id, f"Marina says, \"{said}\" Which sense did she use to observe that?", put(SENSES[right], [SENSES[o] for o in others], place), place,
          f"{what} {WHY[right]}.", where, **more)


def observation(id, thing, right, wrongs, place, why, where, **more):
    L.one(id, f"Marina observes {thing}. Which one is an observation?", put(right, wrongs, place), place, why, where, **more)


def todo(id, want, right, wrongs, place, why, where, **more):
    L.one(id, f"Marina wants to find out {want}. What should she do?", put(right, wrongs, place), place, why, where, **more)


sense('gp1', "The water is cold.", "Cold", 'touch', ['hearing', 'smell'], 1, 'guided', hint="How do you find out if water is cold?")
observation('gp2', "a crab", "The crab has two claws", ["Crabs are scary", "The crab wants to play"], 2,
            "Marina can see and count two claws. \"Scary\" is how someone feels, and \"wants to play\" is pretend.", 'guided', hint="Which one could Marina find out with her eyes?")
todo('gp3', "how a feather feels", "Stroke it gently with a finger", ["Look at its color", "Listen to it"], 3,
     "How a thing feels is found out with touch.", 'guided', hint="Which sense tells you how a thing feels?")

sense('ip1', "The gull is white and gray.", "Color", 'sight', ['touch', 'taste'], 2, 'independent')
sense('ip2', "The waves are loud today.", "Loud", 'hearing', ['sight', 'smell'], 3, 'independent')
sense('ip3', "The seaweed is stinky.", "Stinky", 'smell', ['hearing', 'touch'], 1, 'independent')
observation('ip4', "a puddle", "The puddle is muddy and brown", ["Puddles are the most fun", "The puddle is lonely"], 1,
            "Marina can see that the puddle is muddy and brown. \"Most fun\" is what someone likes, and \"lonely\" is pretend.", 'independent')
observation('ip5', "a tree", "The bark is rough", ["Trees are nicer than bushes", "The tree is thinking"], 3,
            "Marina can feel that the bark is rough. \"Nicer\" is what someone likes, and a tree thinking is pretend.", 'independent')
todo('ip6', "what color a beetle is", "Look at it closely", ["Close her eyes and listen", "Sniff the air"], 1, "Color is found out with sight.", 'independent')
todo('ip7', "what sound two rocks make", "Tap them together and listen", ["Look at their shapes", "Feel which one is rough"], 2, "Sound is found out with hearing.", 'independent')
L.one('ip8', "Marina finds a berry outside. Which one follows the safety rule of this lesson?", ["Taste it to see if it is sweet", "Leave the berry where it is and tell a grown-up", "Squeeze it in her flipper"], 2,
      "Do not taste things you find outside, and touch only what a grown-up says is safe. Some berries can make you sick. Marina leaves it and tells a grown-up.", 'independent')

L.written('ae1', "With a grown-up, pick one real thing from nature that you can reach: a leaf, a rock, a flower or a stick. Observe it with two senses or more. Look at it. Feel it if a grown-up says it is safe. Listen to it. Smell it gently. Do not taste it. Tell a grown-up four things you notice, and which sense told you each one. On a screen, a grown-up may type for you. On the printed page, a grown-up may write your words on the lines.",
          ["Observes one real thing from nature that is within reach, not a picture.", "Tells four observations that the senses could find out, such as color, shape, size, sound, smell or how it feels.",
           "Uses at least two different senses that the child has available.", "Names the sense, or the body part, for each observation.", "Does not taste the thing. If a line is a like, a guess or pretend, ask \"Which sense told you that?\""],
          "I picked a leaf. It is green with a brown spot. I saw that. It feels smooth on top. I felt that. It goes crunch when I fold it. I heard that. It smells like grass. I smelled that.", 'apply')
L.written('ext1', "Be a weather scientist. Stand at a door or window with a grown-up. Use your senses to observe the weather today. Tell three things you notice. Do not look at the Sun. On a screen, a grown-up may type for you. On the printed page, a grown-up may write your words on the lines.",
          ["Tells three observations about today's weather.", "Each one could be found out with a sense, such as \"I see gray clouds\", \"I hear wind\" or \"The air feels warm\"."],
          "I see gray clouds. I hear rain on the roof. The air feels cool on my arm.", 'extension')

# Each sense is the answer three, three, two, two and two times. No sense word is in what Marina says.
SAID = [("The shell is pink inside.", "Color", 'sight', ['touch', 'hearing']),
        ("The boat's horn is very loud.", "Loud", 'hearing', ['taste', 'sight']),
        ("The sand is warm and gritty.", "Warm and gritty", 'touch', ['smell', 'hearing']),
        ("The orange is sweet and juicy.", "Sweet", 'taste', ['sight', 'touch']),
        ("The air by the campfire is smoky in my nose.", "Smoky air in the nose", 'smell', ['taste', 'hearing']),
        ("The crab has ten legs.", "How many legs there are", 'sight', ['smell', 'taste']),
        ("The gull goes squawk, squawk.", "A squawk", 'hearing', ['touch', 'smell']),
        ("The seaweed is wet and slimy.", "Wet and slimy", 'touch', ['sight', 'taste']),
        ("The cracker is salty on my tongue.", "A salty cracker on the tongue", 'taste', ['smell', 'sight']),
        ("The fish market is stinky.", "A stinky place", 'smell', ['touch', 'sight']),
        ("The cloud is shaped like a whale.", "Shape", 'sight', ['hearing', 'smell']),
        ("The rain goes tap, tap on the roof.", "A tapping sound", 'hearing', ['taste', 'touch'])]
for n, ((said, what, right, others), place) in enumerate(zip(SAID, places(len(SAID), 3, 21)), 1):
    sense(f'c-sense-{n}', said, what, right, others, place, 'pool:which-sense-told')

# Six things, two questions each, with the same three choices: something eyes find out, something another sense finds
# out, and a like or something pretend. Which choice is right depends on the sense named in the question.
OBS = [("a starfish", "The starfish is orange", 'flippers', "touches it with", "The starfish is hard and scratchy", "Starfish are the best animals"),
       ("a wave", "The wave is tall and white on top", 'ears', "listens with", "The wave goes crash", "The wave is angry"),
       ("a flower", "The flower has six yellow petals", 'nose', "sniffs with", "The flower is sweet, like honey", "The flower is shy"),
       ("a rock", "The rock is gray with a white stripe", 'flippers', "touches it with", "The rock is cold and heavy", "This rock is nicer than that one"),
       ("a gull", "The gull has a yellow beak", 'ears', "listens with", "The gull goes squawk", "The gull is telling a joke"),
       ("some seaweed", "The seaweed is long and green", 'nose', "sniffs with", "The seaweed is stinky, like old fish", "Seaweed is gross")]
SENSE_OF = {'flippers': 'touch', 'ears': 'hearing', 'nose': 'smell'}
ROWS = []
for thing, seen, part, does, other, notobs in OBS:
    ROWS.append((f"Marina observes {thing}. She only looks at it with her eyes. Which one can she find out?", seen, [other, notobs],
                 f"Eyes find out what a thing looks like. \"{other}\" needs {SENSE_OF[part]}. \"{notobs}\" is not something the senses find out."))
    ROWS.append((f"Marina observes {thing}. Her eyes are closed. She {does} her {part}. Which one can she find out?", other, [seen, notobs],
                 f"With her eyes closed, she uses {SENSE_OF[part]}. \"{seen}\" needs eyes. \"{notobs}\" is not something the senses find out."))
for n, ((prompt, right, wrongs, why), place) in enumerate(zip(ROWS, places(len(ROWS), 3, 22)), 1):
    L.one(f'c-obs-{n}', prompt, put(right, wrongs if n % 4 < 2 else wrongs[::-1], place), place, why, 'pool:what-can-she-observe')

TODO = [("what color a fish is", "Watch it swim", ["Listen for a big splash", "Sniff the water"], "Color is found out with sight."),
        ("how a starfish feels", "Touch it gently", ["Count its arms one by one", "Listen to it"], "How a thing feels is found out with touch."),
        ("what sound a shell makes", "Tap it and listen", ["Rub it", "Look inside it"], "Sound is found out with hearing."),
        ("how a flower smells", "Sniff it gently", ["Look at each of its petals", "Shake it"], "Smell is found out with the nose."),
        ("if a rock is rough or smooth", "Rub it", ["Tap it on another rock and listen", "Look at its color"], "Rough and smooth are found out with touch."),
        ("how many spots a ladybug has", "Look and count", ["Listen to it walk", "Smell it very gently"], "How many is found out with sight."),
        ("if the wind is blowing hard or softly", "Feel it on her skin", ["Smell the air around her", "Look at her feet"], "You can feel wind on your skin and hear it."),
        ("if the sand is wet or dry", "Feel it with a flipper", ["Listen to the sand", "Smell the sand"], "Wet and dry are found out with touch."),
        ("if a bird is near when she cannot see it", "Stand still and listen", ["Rub a leaf between two flippers", "Smell a flower"], "When you cannot see a thing, hearing can tell you it is near."),
        ("what shape a leaf is", "Look at its edge", ["Crunch it and listen", "Sniff it"], "Shape is found out with sight.")]
for n, ((want, right, wrongs, why), place) in enumerate(zip(TODO, places(len(TODO), 3, 23)), 1):
    todo(f'c-todo-{n}', want, right, wrongs if n % 2 else wrongs[::-1], place, why, 'pool:how-to-observe')
L.check({"which-sense-told": 3, "what-can-she-observe": 3, "how-to-observe": 2}, {"which-sense-told": 1, "what-can-she-observe": 2, "how-to-observe": 1},
        ['which-sense-told', 'what-can-she-observe', 'how-to-observe'])

NOTES = {
    "estimatedTimeMinutes": "20 minutes, in one or two short sittings, with a few minutes observing a real thing",
    "howToIntroduce": [
        "Read every part of this lesson aloud. Your child is not expected to read it alone.",
        "Observe one small thing together before the questions: a leaf, a rock or a houseplant. Take turns saying one thing you notice.",
        "Give sentence starters: \"I see ...\", \"It feels ...\", \"It sounds ...\", \"It smells ...\".",
        "When your child says a like (\"it is pretty\"), a guess or something pretend, do not call it wrong. Ask, \"Which sense told you that?\" and then, \"What do your eyes tell you about it?\"",
        "Safety: nothing found outside is tasted. Smell gently. Check anything your child will touch for thorns, stings and sharp edges. Never look right at the Sun.",
        "\"Apply and explain\" needs a real thing from nature within your child's reach, so that more than one sense can be used. A thing seen only through a window gives sight alone. A houseplant or a piece of fruit will do on a day you cannot go out. Ask for four observations from at least two senses your child uses. The app keeps what is typed and does not mark it. Tick each line of the answer key as you see or hear it.",
        "This is the first lesson about observing. Telling an observation from a guess comes up again in later grades; here it is enough that your child can say what the senses found out.",
    ],
    "commonMisconceptions": [
        {"misconception": "Saying what they like (\"it is pretty\") in place of what they notice.", "coachingPrompt": "You like it! What do your eyes tell you about it? What color is it?"},
        {"misconception": "Telling a story or a guess about the thing.", "coachingPrompt": "Did you see that happen? Tell me something you can see right now."},
        {"misconception": "Using only sight.", "coachingPrompt": "Now close your eyes. What can your fingers tell you? What can your ears tell you?"},
        {"misconception": "Wanting to taste things found outside.", "coachingPrompt": "Scientists do not taste what they find outside. Which other senses can we use?"},
    ],
    "checkCoverage": [
        "Each mastery check has 8 questions. Your child passes with no more than 2 wrong. Read each question and its choices aloud.",
        "Three questions give something Marina says about a thing and ask which sense she used to observe it.",
        "Three questions say which sense Marina uses on a thing and ask which of three sentences she can find out that way. One of the other two needs a different sense. The remaining one is a like or something pretend, which no sense can find out.",
        "Two questions say what Marina wants to find out and ask what she should do.",
        "The check shows that your child knows observations come from the senses. Observing a real thing from nature and describing it is for you to see in \"Apply and explain\".",
    ],
}

if __name__ == '__main__':
    print(L.write(sys.argv[1], NOTES, None))
