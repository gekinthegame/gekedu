"""Kindergarten Computer Science M1-L06, SC.K.TI.1.1: python3 l06.py <candidate root>."""
import sys
from gkcs import Lesson, places, put

L = Lesson(1, 6, "Technology All Around: Tools We Use Every Day",
           {"skill": 'gk.computer-science.ti.technology_in_daily_life', "standard": 'SC.K.TI.1.1', "prerequisites": ['SC.K.CO.1.1']})

L.text('goal', 'g-world', "Beeper the robot leaves Sprocket Lab for a walk through town. A traffic light turns green. A shop door slides open by itself. A boy calls his grandma on a phone. \"I thought technology was only in my lab,\" says Beeper. \"It is everywhere!\"")
L.text('goal', 'g-goal', "Goal: I can find technology around me, and tell how it helps people every day.")
L.items('goal', 'g-before', ["You know that a computer is a machine with parts.", "Ask a grown-up before you touch a computer, a tablet or a phone.", "A grown-up reads this lesson aloud with you."])
L.word('g-word1', 'Technology', "Tools and machines that people make to help them do things.")
L.word('g-word2', 'Tool', "Something that helps you do a job.")
L.word('g-word3', 'Machine', "A tool with parts that move or work together.")
L.word('g-word4', 'Daily life', "The things people do every day.")

L.text('teach', 't-head', "Technology Helps Us Every Day")
L.items('teach', 't-chart', [
    "A phone helps us talk to people far away.",
    "A refrigerator keeps food cold.",
    "A washing machine cleans clothes.",
    "A lamp helps us see in the dark.",
    "A clock tells the time.",
    "A bus takes many people across town.",
    "A traffic light tells cars when to stop and go.",
    "A pencil helps us write and draw.",
])
L.text('teach', 't-idea1', "1. Technology is the tools and machines that people make to help them do things.")
L.text('teach', 't-idea2', "2. People make technology. A tree, a rock and a river are not technology. Nobody made them. A chair, a pencil and a phone are technology. People made them.")
L.text('teach', 't-idea3', "3. Technology does not have to plug in. A pencil, a spoon and a pair of scissors are technology too. They are simple tools that people made.")
L.text('teach', 't-idea4', "4. Computers, tablets and phones are technology. So are refrigerators, washing machines, lamps and clocks.")
L.text('teach', 't-idea5', "5. Each piece of technology helps with a job. A refrigerator keeps food cold, so it stays good to eat. A lamp helps us see when it is dark.")
L.text('teach', 't-idea6', "6. Technology is at home, at school, at the shop and on the street. At the shop, a scanner reads the price with a beep. On the street, a traffic light tells cars when to stop and go.")
L.text('teach', 't-idea7', "7. Technology helps people stay close. A phone or a video call lets you talk with a grandma who lives far away.")
L.text('teach', 't-idea8', "8. Technology helps, but people choose how to use it. We still read books, play outside and talk face to face.")

L.text('worked', 'w1-intro', "Worked Example 1: Ana's milk must stay cold. Which technology helps: a refrigerator or a lamp?")
L.step('w1-s1', "A lamp gives light. It does not make things cold.")
L.step('w1-s2', "A refrigerator keeps food and drinks cold. The refrigerator helps.")
L.text('worked', 'w2-intro', "Worked Example 2: Beeper sees a pair of scissors, a cloud and a rock. Which one is technology?")
L.step('w2-s1', "Nobody made the cloud or the rock.")
L.step('w2-s2', "People made the scissors to cut things. The scissors are technology.")
L.text('worked', 'w3-intro', "Worked Example 3: What does a traffic light help people do?")
L.step('w3-s1', "It shows red, yellow and green lights to the cars.")
L.step('w3-s2', "It tells cars when to stop and when to go, so people stay safe.")

TOOLS = ['umbrella', 'fridge', 'washer', 'lamp', 'clock', 'bus', 'light', 'oven', 'scanner', 'camera', 'vacuum', 'fan']
NAME = {'phone': "A phone", 'umbrella': "An umbrella", 'fridge': "A refrigerator", 'washer': "A washing machine", 'lamp': "A lamp", 'clock': "A clock", 'bus': "A bus", 'light': "A traffic light", 'oven': "An oven",
        'scanner': "A price scanner", 'camera': "A camera", 'vacuum': "A vacuum cleaner", 'fan': "A fan"}
NEED = {'umbrella': "Rain is falling, and Ana wants to stay dry on her walk.", 'fridge': "Beeper has a carton of milk that must stay cold.", 'washer': "Ana's shirt is covered in mud and must get clean.",
        'lamp': "It is dark in the room, and Ana wants to look at a book.", 'clock': "Beeper wants to know if it is time for lunch.", 'bus': "Forty children must get across town to the zoo.",
        'light': "Cars come from two ways to the same corner. They need to know whose turn it is to go.", 'oven': "Ana's dad has raw bread dough that must get hot to bake.",
        'scanner': "A shop worker must find the price of a box of cereal fast.", 'camera': "Beeper wants to keep a picture of a rainbow to look at later.",
        'vacuum': "Crumbs and dust are all over the rug and must be picked up.", 'fan': "The room is hot, and Ana wants moving air to cool her."}
JOB = {'umbrella': "Stay dry in the rain", 'fridge': "Keep food cold", 'washer': "Get clothes clean", 'lamp': "See when it is dark", 'clock': "Know what time it is", 'bus': "Take many people across town",
       'light': "Tell cars when to stop and go", 'oven': "Bake and cook food", 'scanner': "Read the price at the shop", 'camera': "Keep a picture of something"}
WHY = {'phone': "A phone lets you talk to people far away.", 'umbrella': "An umbrella keeps the rain off you.", 'fridge': "A refrigerator keeps food and drinks cold.", 'washer': "A washing machine cleans clothes.", 'lamp': "A lamp gives light, so we can see in the dark.",
       'clock': "A clock tells the time.", 'bus': "A bus takes many people across town.", 'light': "A traffic light tells cars when to stop and go.", 'oven': "An oven gets hot to bake and cook food.",
       'scanner': "A price scanner reads the price with a beep.", 'camera': "A camera takes a picture you can keep.", 'vacuum': "A vacuum cleaner picks up crumbs and dust.", 'fan': "A fan moves air to cool you."}


def helps(id, prompt, right, others, place, where, **more):
    L.one(id, prompt, put(NAME[right], [NAME[o] for o in others], place), place, WHY[right], where, **more)


def tell(id, prompt, right, wrongs, place, why, where, **more):
    L.one(id, prompt, put(right, wrongs, place), place, why, where, **more)


helps('gp1', "Ana's hands are cold, and she wants to call her dad at work. Which technology helps her call?", 'phone', ['lamp', 'oven'], 3, 'guided', hint="Which one lets you talk to someone far away?")
tell('gp2', "At a picnic lunch, which one is technology?", "A spoon", ["A puddle", "A leaf"], 1, "People made the spoon to help them eat. Nobody made the puddle or the leaf.", 'guided', hint="Which one did people make?")
tell('gp3', "Beeper looks at the clock on the wall. What is a clock for?", "Know the time", ["Cook the soup", "Wash the socks"], 2, "A clock tells the time.", 'guided', hint="Look at the chart. Find the clock.")

helps('ip1', "The soup is cold, and Beeper wants it baked hot. Which technology helps?", 'oven', ['clock', 'camera'], 2, 'independent')
helps('ip2', "Ana's socks are dirty. Which technology gets them clean?", 'washer', ['fridge', 'bus'], 1, 'independent')
helps('ip3', "The sun has set, and Beeper wants to read. Which technology helps?", 'lamp', ['fan', 'scanner'], 3, 'independent')
tell('ip4', "At the park by the river, which one is technology?", "A pencil", ["A cloud", "A river"], 3, "People made the pencil to write and draw. Nobody made the cloud or the river.", 'independent')
tell('ip5', "In the back yard, which one is not technology?", "A tree", ["A tablet", "A bicycle"], 2, "Nobody made the tree. People made the tablet and the bicycle.", 'independent')
tell('ip6', "What job does a refrigerator do for a family?", "Keep food good to eat", ["Get across town", "See in the dark"], 1, "A refrigerator keeps food cold, so it stays good to eat.", 'independent')
tell('ip7', "What is technology?", "Tools and machines that people make", ["Things that grow in the ground", "Animals that live in the sea"], 3, "Technology is the tools and machines that people make to help them do things.", 'independent')
tell('ip8', "Does all technology need to plug in?", "No. A pencil is technology too", ["Yes. Only things with a plug count", "Yes. Only things with a screen count"], 1,
     "Technology does not have to plug in. Simple tools that people made are technology too.", 'independent')

L.written('ae1', "Go on a technology hunt with a grown-up. Walk through two rooms of your home. Point. Do not touch. Find five things that are technology. At least one must be a simple tool with no plug and no battery. For each one, tell a grown-up what it helps people do. On a screen, a grown-up may type for you. On the printed page, you may draw what you found and a grown-up may write your words.",
          ["Finds five things that people made to help with a job.", "At least one has no plug and no battery, such as a spoon, a pencil, a broom or scissors.", "Tells what each one helps people do.",
           "Points and names only. Nothing is touched on the hunt."],
          "I found the refrigerator. It keeps food cold. I found a lamp. It helps us see. I found a clock, a phone and a spoon. The spoon has no plug. It helps me eat soup.", 'apply')
L.written('ext1', "Ask an older person in your family, or another grown-up you trust: \"What technology did you use when you were little? What did you not have?\" Listen to the answer. Then tell a grown-up one thing that is the same today and one thing that is different. On a screen, a grown-up may type for you. On the printed page, you may draw and a grown-up may write your words.",
          ["Asks an older relative or another trusted grown-up the question, and listens.", "Tells one piece of technology that the person used and that we still use.", "Tells one thing that is different today."],
          "My grandpa had a radio and a bicycle. We still have those. He had no tablet. He wrote letters on paper, and we make video calls.", 'extension')

# A need is told; the child picks the technology. Each of the twelve is right once and wrong twice.
for n, (tool, place) in enumerate(zip(TOOLS, places(12, 3, 161)), 1):
    others = [TOOLS[(n - 1 + 5) % 12], TOOLS[(n - 1 + 8) % 12]]
    helps(f'c-help-{n}', f"{NEED[tool]} Which technology helps?", tool, others if n % 2 else others[::-1], place, 'pool:which-technology-helps')

# One thing people made and two things nobody made, or the other way round. Six of the twelve right answers are
# simple tools with no plug.
MADE = [("On a camping trip, which one is technology?", "A flashlight", ["A rock", "A cloud"], "People made the flashlight. Nobody made the rock or the cloud."),
        ("By the duck pond, which one is technology?", "Scissors", ["A white feather", "A pond"], "People made the scissors to cut things. Nobody made the feather or the pond."),
        ("At the beach, which one is technology?", "A tablet", ["A palm tree", "A wave"], "People made the tablet. Nobody made the palm tree or the wave."),
        ("In the yard after the rain, which one is technology?", "A hammer", ["A flat stone", "A rainbow"], "People made the hammer. Nobody made the stone or the rainbow."),
        ("In the park, which one is technology?", "A wheelchair", ["A hill", "A flower"], "People made the wheelchair to help someone move around. Nobody made the hill or the flower."),
        ("On a picnic by the sea, which one is technology?", "A cup", ["A sea shell", "A crab"], "People made the cup. Nobody made the sea shell or the crab."),
        ("At a cabin in the woods, which one is technology?", "A microwave", ["A river", "A big pine cone"], "People made the microwave. Nobody made the river or the pine cone."),
        ("On a rainy walk, which one is technology?", "A zipper", ["A spider web", "A raindrop"], "People made the zipper. A spider made the web, and nobody made the raindrop."),
        ("At a house near the hills, which one is not technology?", "A mountain", ["A ladder", "A radio"], "Nobody made the mountain. People made the ladder and the radio."),
        ("Around Ana's house, which one is not technology?", "A nest", ["A toothbrush", "A doorbell"], "A bird made the nest. People made the toothbrush and the doorbell."),
        ("Out the window at night, which one is not technology?", "The moon", ["A car", "A box of crayons"], "Nobody made the moon. People made the car and the crayons."),
        ("On the lunch table in Sprocket Lab, which one is not technology?", "A banana", ["A fork", "A robot"], "A banana grows on a plant. People made the fork and the robot.")]
for n, ((prompt, right, wrongs, why), place) in enumerate(zip(MADE, places(len(MADE), 3, 162)), 1):
    tell(f'c-made-{n}', prompt, right, wrongs if n % 2 else wrongs[::-1], place, why, 'pool:technology-or-not')

# The technology is named; the child tells how it helps. Each of the ten jobs is right once and wrong twice.
JOBS = ['umbrella', 'fridge', 'washer', 'lamp', 'clock', 'bus', 'light', 'oven', 'scanner', 'camera']
ASK = {'umbrella': "What does an umbrella help people do?", 'fridge': "What does a refrigerator help people do?", 'washer': "What does a washing machine help people do?", 'lamp': "What does a lamp help people do?",
       'clock': "What does a clock help people do?", 'bus': "What does a bus help people do?", 'light': "What does a traffic light do?", 'oven': "What does an oven help people do?",
       'scanner': "At the shop, a worker slides a box past a red light. Beep! What does that scanner do?", 'camera': "What does a camera help people do?"}
for n, (tool, place) in enumerate(zip(JOBS, places(10, 3, 163)), 1):
    others = [JOBS[(n - 1 + 3) % 10], JOBS[(n - 1 + 6) % 10]]
    tell(f'c-job-{n}', ASK[tool], JOB[tool], [JOB[o] for o in (others if n % 2 else others[::-1])], place, WHY[tool], 'pool:how-it-helps')
L.check({"which-technology-helps": 3, "technology-or-not": 3, "how-it-helps": 2}, {"which-technology-helps": 2, "technology-or-not": 1, "how-it-helps": 1},
        ['which-technology-helps', 'technology-or-not', 'how-it-helps'])

NOTES = {
    "estimatedTimeMinutes": "20 minutes, in one or two short sittings, with about 10 minutes walking through your home",
    "howToIntroduce": [
        "Read every part of this lesson aloud. Your child is not expected to read it alone.",
        "No device is needed for this lesson. If one is used, keep the habit: your child asks first, and you say yes out loud.",
        "Start with the meaning: technology is the tools and machines people make to help them do things. Hold up a spoon and a leaf. \"Which one did people make? What is it for?\"",
        "Many children think technology means screens. Steps 2 and 3 widen it: a pencil, a zipper, scissors and a wheelchair are technology. Use the test, \"Did people make it to help with a job?\"",
        "Walk through your home and name what each thing helps your family do: the refrigerator, a lamp, a clock, the washing machine, a phone. If you do not have one of these, say what your family uses for that job.",
        "On your next trip out, point to technology in the street and the shop: a traffic light, a bus, a door that opens by itself, the scanner that beeps at the till.",
        "Safety on the hunt: your child points and names, and touches nothing. That is the rule on the student page too.",
        "Step 8 is a light touch on balance: technology helps, and people still read, play outside and talk face to face. A later lesson returns to this.",
        "The questions on the screen cannot see your child explore. \"Apply and explain\" is where you see it. The app keeps what is typed and does not mark it. Tick each line of the answer key as you see or hear it.",
    ],
    "commonMisconceptions": [
        {"misconception": "Thinking technology means only screens, computers and phones.", "coachingPrompt": "Did people make this pencil to help with a job? Then is it technology?"},
        {"misconception": "Thinking anything useful is technology, such as a tree for shade or a river for water.", "coachingPrompt": "It helps us, yes. Did people make it?"},
        {"misconception": "Thinking technology must use electricity.", "coachingPrompt": "Does a pair of scissors plug in? Who made it, and why?"},
        {"misconception": "Naming a piece of technology without knowing what it is for.", "coachingPrompt": "What would be hard for our family if we did not have it?"},
    ],
    "checkCoverage": [
        "Each mastery check has 8 questions. Your child passes with no more than 2 wrong. Read each question and its choices aloud.",
        "Three questions tell what someone needs and ask which technology helps.",
        "Three questions ask which of three things is technology, or which is not. Half of the right answers are simple tools with no plug.",
        "Two questions name a piece of technology and ask what it helps people do.",
        "The check shows that your child knows what technology is and what some of it is for. It cannot see your child explore the technology in your own home. That is for you to see in \"Apply and explain\".",
    ],
}

if __name__ == '__main__':
    print(L.write(sys.argv[1], NOTES, None))
