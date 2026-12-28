"""Kindergarten Science M1-L01, SC.K.L.14.1: python3 l01.py <candidate root>."""
import sys
from gksci import Lesson, places, put

L = Lesson(1, 1, "Marina's Five Senses: Eyes, Ears, Nose, Tongue and Skin",
           {"skill": 'gk.science.l.five_senses', "standard": 'SC.K.L.14.1', "prerequisites": []})

L.text('goal', 'g-world', "Marina the sea turtle swims up to the shore. She sees a red crab. She hears the waves. She smells the seaweed. Marina uses her senses to find out about the world. You have senses too!")
L.text('goal', 'g-goal', "Goal: I can name the five senses and the body part that goes with each one.")
L.items('goal', 'g-before', ["Have a piece of fruit that a grown-up gives you, such as an apple slice or an orange.", "Have a small towel or a soft toy.", "A grown-up reads this lesson aloud with you."])
L.word('g-word1', 'Senses', "The five ways your body finds out about the world: sight, hearing, smell, taste and touch.")
L.word('g-word2', 'Sight', "Seeing. You see with your eyes.")
L.word('g-word3', 'Hearing', "Listening to sounds. You hear with your ears.")
L.word('g-word4', 'Touch', "Feeling things. You feel with your skin.")

L.text('teach', 't-head', "Five Senses, Five Body Parts")
L.items('teach', 't-chart', [
    "Sight: you see with your eyes.",
    "Hearing: you hear with your ears.",
    "Smell: you smell with your nose.",
    "Taste: you taste with your tongue.",
    "Touch: you feel with your skin.",
])
L.text('teach', 't-idea1', "1. Your eyes are for sight. With your eyes you find out colors, shapes, and how near or far a thing is.")
L.text('teach', 't-idea2', "2. Your ears are for hearing. With your ears you find out if a sound is loud or soft, and what is making it.")
L.text('teach', 't-idea3', "3. Your nose is for smell. With your nose you find out if something smells sweet, smoky or stinky.")
L.text('teach', 't-idea4', "4. Your tongue is for taste. With your tongue you find out if food is sweet, sour or salty.")
L.text('teach', 't-idea5', "5. Your skin is for touch. Skin covers your whole body. With your skin you find out if a thing is hot or cold, wet or dry, rough or smooth. Your hands and fingers are very good at feeling.")
L.text('teach', 't-idea6', "6. You often use more than one sense at a time. When you eat an apple, you see it, smell it, feel it, taste it, and hear the crunch.")
L.text('teach', 't-idea7', "7. Stay safe. Taste only food that a grown-up gives you. To smell a thing, do not put your nose on it. Hold it away from your face and wave the air toward your nose with your hand. That is called wafting. A grown-up will show you how. Never look right at the Sun. Very loud sounds can hurt your ears.")

L.text('worked', 'w1-intro', "Worked Example 1: Marina listens to a gull calling. Which sense is she using?")
L.step('w1-s1', "Listening is finding out about sounds.")
L.step('w1-s2', "She is using hearing. She hears with her ears.")
L.text('worked', 'w2-intro', "Worked Example 2: Which body part do you use to taste?")
L.step('w2-s1', "Think of eating. Where is the food when you find out it is sweet?")
L.step('w2-s2', "It is on your tongue. You taste with your tongue.")
L.text('worked', 'w3-intro', "Worked Example 3: Marina wants to find out if a rock is rough or smooth. Which body part should she use?")
L.step('w3-s1', "Rough and smooth are things you feel.")
L.step('w3-s2', "She should use her skin. She can rub the rock with a flipper. You would use your fingers.")

NAME = {'sight': 'Sight', 'hearing': 'Hearing', 'smell': 'Smell', 'taste': 'Taste', 'touch': 'Touch'}
PART = {'sight': 'Eyes', 'hearing': 'Ears', 'smell': 'Nose', 'taste': 'Tongue', 'touch': 'Skin'}
DO = {'sight': 'see', 'hearing': 'hear', 'smell': 'smell', 'taste': 'taste', 'touch': 'feel'}


def which(id, story, sense, others, place, where, **more):
    L.one(id, f"{story} Which sense is Marina using?", put(NAME[sense], [NAME[o] for o in others], place), place,
          f"Marina is using {sense}. You {DO[sense]} with your {PART[sense].lower()}.", where, **more)


def part(id, prompt, sense, others, place, where, **more):
    L.one(id, prompt, put(PART[sense], [PART[o] for o in others], place), place,
          f"You {DO[sense]} with your {PART[sense].lower()}. That sense is {sense}.", where, **more)


def tells(id, sense, right, wrongs, place, where, **more):
    if sense == 'taste':
        # The tongue also feels shape and texture, so the taste questions ask about tasting, not about the tongue.
        L.one(id, "Which one can you find out by tasting?", put(right, wrongs, place), place,
              f"You taste with your tongue, so tasting can tell you: {right[0].lower() + right[1:]}.", where, **more)
        return
    L.one(id, f"What can you find out with your {PART[sense].lower()}?", put(right, wrongs, place), place,
          f"You {DO[sense]} with your {PART[sense].lower()}, so your {PART[sense].lower()} can tell you: {right[0].lower() + right[1:]}.", where, **more)


which('gp1', "Marina sniffs a flower.", 'smell', ['sight', 'taste'], 2, 'guided', hint="Sniffing is done with the nose. What is the nose for?")
part('gp2', "Which body part do you use to see a rainbow?", 'sight', ['hearing', 'taste'], 1, 'guided', hint="Close them and everything goes dark.")
tells('gp3', 'hearing', "The drum is loud", ["The drum is red", "The drum is smooth"], 3, 'guided', hint="Your ears are for hearing. Which one is about a sound?")

which('ip1', "Marina looks at a starfish with five arms.", 'sight', ['touch', 'smell'], 3, 'independent')
which('ip2', "Marina chews a sweet berry.", 'taste', ['hearing', 'sight'], 1, 'independent')
which('ip3', "Marina rubs a rope. It is rough.", 'touch', ['taste', 'hearing'], 2, 'independent')
part('ip4', "Which body part do you use to hear a bell?", 'hearing', ['smell', 'touch'], 3, 'independent')
part('ip5', "Which body part do you use to feel if water is warm or cold?", 'touch', ['sight', 'smell'], 2, 'independent')
tells('ip6', 'smell', "The soap smells like lemons", ["The soap is green", "The soap is slippery"], 1, 'independent')
tells('ip7', 'sight', "The kite is far away", ["The kite string is rough", "The wind is loud"], 2, 'independent')
L.number('ip8', "How many senses does this lesson name?", 5, "This lesson names five senses: sight, hearing, smell, taste and touch.", 'independent')

L.written('ae1', "First, name the five senses. Point to the body part that goes with each one. Then a grown-up gives you a piece of fruit. Use your senses, one at a time. You may look at it, tap it and listen, smell it, feel it, and then taste it. For each sense you use, tell a grown-up one thing you found out. On a screen, a grown-up may type for you. On the printed page, a grown-up may write your words on the lines.",
          ["Names all five senses: sight, hearing, smell, taste and touch. Seeing, listening and feeling are fine words too.",
           "Matches each sense with its body part: eyes, ears, nose, tongue, and skin, hands or fingers.",
           "Says one true thing found out with each sense the child used on the fruit, such as a color, a sound, a smell, a taste or how it feels. A child who does not use one of the senses still names it and says what it is for, and uses the others.",
           "Tastes only the food the grown-up gave."],
          "I see with my eyes. It is red. I hear with my ears. It goes tap, tap. I smell with my nose. It smells sweet. I feel with my fingers. It is smooth and cold. I taste with my tongue. It is sweet.", 'apply')
L.written('ext1', "Close your eyes. A grown-up puts a safe mystery thing in your hands, such as a spoon, a sock or a toy. Which senses can you use to find out what it is? Tell a grown-up what each one told you. Then open your eyes and check. Which sense did you leave out at first? On a screen, a grown-up may type for you. On the printed page, a grown-up may write your words on the lines.",
          ["Uses touch, and may use hearing or smell, with eyes closed.", "Says what each sense told, such as hard, cold or jingly.", "Names the sense that was not used at first: sight."],
          "I felt it. It was hard and cold and had a round end. I tapped it and it went ting. It was a spoon. I did not use my eyes.", 'extension')

# Each sense is the answer three, three, two, two and two times. Each sense name is offered seven or eight times.
WHICH = [("Marina looks at a red crab.", 'sight', ['hearing', 'touch']),
         ("Marina listens to the waves crash.", 'hearing', ['smell', 'taste']),
         ("Marina sniffs a clump of seaweed.", 'smell', ['touch', 'sight']),
         ("Marina licks a sweet ice pop.", 'taste', ['smell', 'hearing']),
         ("Marina pats the wet sand. It is cold and bumpy.", 'touch', ['sight', 'taste']),
         ("Marina's eyes are closed. A gull calls, and she knows it is near.", 'hearing', ['sight', 'touch']),
         ("Marina watches a boat go by, far away.", 'sight', ['taste', 'smell']),
         ("Marina holds a shell. It is smooth.", 'touch', ['hearing', 'smell']),
         ("Marina bites a lemon slice. It is sour.", 'taste', ['touch', 'sight']),
         ("Marina knows lunch is cooking before she sees it. The air in her nose tells her.", 'smell', ['hearing', 'taste']),
         ("It is dark. Marina finds her towel with her flippers. It is soft.", 'touch', ['smell', 'sight']),
         ("Marina spots a tiny fish in the tide pool.", 'sight', ['hearing', 'taste'])]
for n, ((story, sense, others), place) in enumerate(zip(WHICH, places(len(WHICH), 3, 11)), 1):
    which(f'c-which-{n}', story, sense, others, place, 'pool:which-sense')

PARTS = [("Which body part do you use to see?", 'sight', ['taste', 'touch']),
         ("Which body part do you use to hear?", 'hearing', ['sight', 'taste']),
         ("Which body part do you use to smell?", 'smell', ['hearing', 'touch']),
         ("You lick an ice pop and find out that it is sweet. Which body part tells you?", 'taste', ['sight', 'smell']),
         ("You rub a towel with your fingertips and find out that it is soft. Which body part tells you?", 'touch', ['smell', 'hearing']),
         ("Sight is one of the five senses. Which body part goes with sight?", 'sight', ['hearing', 'taste']),
         ("Hearing is one of the five senses. Which body part goes with hearing?", 'hearing', ['touch', 'smell']),
         ("Smell is one of the five senses. Which body part goes with smell?", 'smell', ['taste', 'sight']),
         ("Taste is one of the five senses. Which body part goes with taste?", 'taste', ['touch', 'hearing']),
         ("Touch is one of the five senses. Which body part goes with touch?", 'touch', ['sight', 'smell'])]
for n, ((prompt, sense, others), place) in enumerate(zip(PARTS, places(len(PARTS), 3, 12)), 1):
    part(f'c-part-{n}', prompt, sense, others, place, 'pool:body-part')

# The three choices of a question are about the same thing, so the thing named does not tell the answer.
TELLS = [('sight', "The shell is pink", ["The shell is smooth", "The shell smells like the sea"]),
         ('hearing', "The bell is ringing", ["The bell is shiny", "The bell is cold"]),
         ('smell', "The fish smells stinky", ["The fish is silver", "The fish is slippery"]),
         ('taste', "The lemon is sour", ["The lemon is big", "The lemon is bumpy"]),
         ('touch', "The towel is soft", ["The towel is blue", "The towel smells clean"]),
         ('sight', "The crab is red", ["The crab's shell is hard", "The crab makes a clicking sound"]),
         ('hearing', "The dog is barking", ["The dog is brown", "The dog's fur is soft"]),
         ('smell', "The bread smells yummy", ["The bread is warm", "The bread is brown"]),
         ('taste', "The chips are salty", ["The chips go crunch", "The chips are flat"]),
         ('touch', "The ice feels cold", ["The ice is clear", "The ice cracks with a pop"])]
for n, ((sense, right, wrongs), place) in enumerate(zip(TELLS, places(len(TELLS), 3, 13)), 1):
    tells(f'c-tells-{n}', sense, right, wrongs, place, 'pool:what-it-tells')
L.check({"which-sense": 3, "body-part": 3, "what-it-tells": 2}, {"which-sense": 2, "body-part": 1, "what-it-tells": 1}, ['which-sense', 'body-part', 'what-it-tells'])

NOTES = {
    "estimatedTimeMinutes": "15 to 20 minutes, in one or two short sittings",
    "howToIntroduce": [
        "Read every part of this lesson aloud. Your child is not expected to read it alone.",
        "Start with the body. Point to eyes, ears, nose, tongue and skin and ask what each one is for.",
        "Use the everyday words first: see, hear, smell, taste, feel. Then add the names of the senses: sight, hearing, smell, taste and touch.",
        "Touch is the tricky one. The body part is skin, which covers the whole body. Hands and fingers are the part we use most. Accept \"hands\" or \"fingers\" when your child talks, and add \"that is your skin feeling\".",
        "Safety: your child tastes only food you hand over. Never look right at the Sun. Show your child how to smell by wafting: hold the thing a hand's width from your face and wave the air toward your nose with your other hand, then let your child copy you. Use wafting for the fruit in \"Apply and explain\"; your child will use it again in the next lesson.",
        "For \"Apply and explain\" you need one piece of fruit you are happy for your child to eat. An apple slice or an orange segment works well. The app keeps what is typed and does not mark it. Tick each line of the answer key as you see or hear it.",
        "A child who cannot use one of the senses can still name all five and say what each is for. Change the fruit task to the senses your child uses.",
    ],
    "commonMisconceptions": [
        {"misconception": "Saying we feel only with our hands.", "coachingPrompt": "Can your arm feel the towel? Can your foot feel the floor? Skin is all over you."},
        {"misconception": "Mixing up smell and taste.", "coachingPrompt": "Is the food in your mouth yet? If not, your nose is telling you."},
        {"misconception": "Naming the body part when asked for the sense, such as \"ears\" for \"hearing\".", "coachingPrompt": "Ears is the body part. What do ears do?"},
        {"misconception": "Thinking each thing is found out with only one sense.", "coachingPrompt": "You saw the apple. What else can you find out about it without looking?"},
    ],
    "checkCoverage": [
        "Each mastery check has 8 questions. Your child passes with no more than 2 wrong. Read each question and its choices aloud.",
        "Three questions tell what Marina is doing and ask which sense she is using.",
        "Three questions ask which body part goes with a sense.",
        "Two questions name a body part and ask which of three things it can find out. All three choices are about the same object.",
        "The question bank covers all five senses, and each check samples them, so one check may not ask about every sense. Whether your child can name all five and match each with its body part, and what your child finds out with real senses on a real thing, is for you to see in \"Apply and explain\".",
    ],
}

if __name__ == '__main__':
    print(L.write(sys.argv[1], NOTES, None))
