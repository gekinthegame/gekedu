"""Kindergarten Computer Science M3-L01, SC.K.PE.3.3: python3 l01.py <candidate root>."""
import sys
from gkcs import Lesson, places, put

L = Lesson(3, 1, "Every Day, the Same Way: Routines and Missing Steps",
           {"skill": 'gk.computer-science.pe.daily_patterns_and_routines', "standard": 'SC.K.PE.3.3', "prerequisites": []})

L.text('goal', 'g-world', "Every launch on the Starhop goes the same way. Suit on. Buckle in. Count down. Lift off. Today Cosmo puts on the suit, buckles in and reaches for the lift-off button. \"Wait!\" says the crew. \"We did not count down. We are not ready!\" Cosmo missed a step.")
L.text('goal', 'g-goal', "Goal: I can tell the steps of a routine, and find a step that is missing.")
L.items('goal', 'g-before', ["Think of what you do every morning.", "A grown-up reads this lesson aloud with you."])
L.word('g-word1', 'Routine', "Steps you do the same way each time.")
L.word('g-word2', 'Step', "One thing you do as part of a job.")
L.word('g-word3', 'Pattern', "Something that happens again and again in the same way.")
L.word('g-word4', 'Missing', "Not there. Left out.")

L.text('teach', 't-head', "Cosmo's Launch Routine")
L.items('teach', 't-chart', [
    "Step 1. Suit on.",
    "Step 2. Buckle in.",
    "Step 3. Count down.",
    "Step 4. Lift off.",
])
L.text('teach', 't-idea1', "1. A routine is a set of steps you do the same way each time. Brushing your teeth is a routine. So is getting ready for bed.")
L.text('teach', 't-idea2', "2. Cosmo's launch routine has four steps: suit on, buckle in, count down, lift off. The crew does these steps the same way for every launch.")
L.text('teach', 't-idea3', "3. Days have patterns too. A pattern is something that happens again and again in the same way. Morning, afternoon, night. Then morning again.")
L.text('teach', 't-idea4', "4. Routines help. You know what comes next, and the job turns out the way you want.")
L.text('teach', 't-idea5', "5. Each step in a routine does a job. Toothpaste cleans your teeth. Soap washes off the germs. The countdown gets the crew ready.")
L.text('teach', 't-idea6', "6. When a step is missing, the routine may not work. If you brush with no toothpaste, your teeth do not get as clean.")
L.text('teach', 't-idea7', "7. To find a missing step, say the steps one at a time. Ask at each one, \"Did I do this?\" The step you did not do is the missing step.")
L.text('teach', 't-idea8', "8. When you find the missing step, do it. Then the routine can work.")

L.text('worked', 'w1-intro', "Worked Example 1: Cosmo did these launch steps: suit on, buckle in, lift off. Which step is missing?")
L.step('w1-s1', "Say the routine one step at a time: suit on, buckle in, count down, lift off.")
L.step('w1-s2', "Cosmo did not count down. \"Count down\" is the missing step.")
L.text('worked', 'w2-intro', "Worked Example 2: Sam washes his hands. He wets them, rubs them, rinses them and dries them. His hands still have mud on them. Which step did Sam miss?")
L.step('w2-s1', "The hand-washing steps are: wet, soap, rub, rinse, dry. Sam did wet, rub, rinse and dry.")
L.step('w2-s2', "Sam did not use soap. Soap is the missing step. Soap helps get the mud off.")
L.text('worked', 'w3-intro', "Worked Example 3: Mia packs her bag for school. She skips the step \"put in the lunch box.\" What will happen at school?")
L.step('w3-s1', "Each step does a job. The lunch box step means Mia has food at school.")
L.step('w3-s2', "Mia will have no lunch at school.")


def ask(id, prompt, right, wrongs, place, why, where, **more):
    L.one(id, prompt, put(right, wrongs, place), place, why, where, **more)


ask('gp1', "What is a routine?", "Steps you do the same way each time", ["A new game every day", "A loud noise"], 2,
    "A routine is a set of steps you do the same way each time.", 'guided', hint="Look at the word list.")
ask('gp2', "Cosmo's launch routine is: suit on, buckle in, count down, lift off. What comes right after \"suit on\"?", "Buckle in", ["Lift off", "Count down"], 1,
    "The routine goes: suit on, buckle in, count down, lift off.", 'guided', hint="Look at the chart.")
ask('gp3', "Ben brushes his teeth. He wets the brush, brushes and rinses. He tastes only water. Which step did Ben miss?", "Put toothpaste on the brush", ["Wet the brush", "Rinse"], 3,
    "Ben did not put toothpaste on the brush.", 'guided', hint="Say the steps. Which one did Ben not do?")

ask('ip1', "What is the last step of Cosmo's launch routine?", "Lift off", ["Suit on", "Buckle in"], 3, "The routine goes: suit on, buckle in, count down, lift off.", 'independent')
ask('ip2', "Which one is a routine?", "Getting ready for bed each night", ["Finding a lost coin one day", "A surprise visit from Grandma"], 1, "Getting ready for bed is done the same way each time. That is a routine.", 'independent')
ask('ip3', "Tam skips the step \"zip the backpack.\" What could happen?", "Her things could fall out", ["Her bag could get bigger", "Her bag could fly"], 2, "The zip keeps things inside the bag.", 'independent')
ask('ip4', "Ana pours cereal and gets a spoon. She wanted cereal with milk. Her cereal is dry. Which step is missing?", "Pour the milk", ["Get a spoon", "Pour the cereal"], 1, "Ana did not pour the milk.", 'independent')
ask('ip5', "A day has a pattern: morning, afternoon, night. What comes after night?", "Morning again", ["Afternoon", "Nothing"], 3, "The pattern of a day happens again and again. After night comes morning.", 'independent')
ask('ip6', "How can you find a missing step?", "Say the steps one at a time", ["Start a new routine", "Close your eyes"], 2, "Say the steps one at a time and ask, \"Did I do this?\"", 'independent')
ask('ip7', "Leo feeds the cat. He gets the bowl and puts the bowl on the floor. The cat looks at the bowl and meows. Which step did Leo miss?", "Put food in the bowl", ["Get the bowl", "Put the bowl down"], 1, "Leo did not put food in the bowl.", 'independent')
ask('ip8', "Why do routines help?", "You know what comes next", ["They make the day shorter", "They are always a surprise"], 2, "With a routine, you know what comes next.", 'independent')

L.written('ae1', "Talk and act with a grown-up. One: pick a routine you do every day, such as getting dressed, washing your hands or getting ready for bed. Tell its steps in order. Two: your grown-up acts out the routine but leaves out one step. Watch. Say which step is missing and what goes wrong without it. Three: do it again with a different routine. On a screen, a grown-up may type for you. On the printed page, you may draw the steps and a grown-up may write your words.",
          ["Tells at least three steps of a real routine in an order that works. Words, signs, pointing or pictures count.", "Names the step you left out when you act the routine.",
           "Says what goes wrong without that step.", "Finds the missing step in a second routine."],
          "To wash my hands I wet them, put on soap, rub, rinse and dry. You forgot the soap. Your hands will still have germs. When you got dressed you forgot your socks. Your feet will rub in your shoes.", 'apply')
L.written('ext1', "Be a routine spotter for one day. With a grown-up, watch for three things that happen the same way every day at home, such as the order at breakfast, what happens when you leave the house, or what happens at bedtime. Tell or draw the steps of one of them. On a screen, a grown-up may type what you spot. On the printed page, draw the steps in a row.",
          ["Spots three real things that happen the same way each day.", "Tells or draws the steps of one of them in order.", "The steps are the child's own, not copied from this lesson.", "Says what would go wrong if one step was left out."],
          "We always put shoes on, get the keys and lock the door. Dinner is always wash hands, sit down, eat, carry my plate. Bedtime is bath, pajamas, teeth, story. If we forgot the keys we could not get back in.", 'extension')

# The steps a child did are told, and what went wrong. The child picks the step that was missed. One wrong choice is
# a step the child did do, and so is the other.
MISS = [("Sam washes his hands. He wets them, rubs them, rinses them and dries them. His hands still smell of paint. Which step did Sam miss?", "Use soap", ["Dry his hands", "Wet his hands with water"], "Sam did not use soap."),
        ("Mia packs her bag for school. She puts in her book and zips the bag. At lunch she has nothing to eat. Which step did Mia miss?", "Put in the lunch box", ["Zip up the bag", "Put in her book"], "Mia did not put in her lunch box."),
        ("Ben plants a seed. He digs a hole, drops in the seed and covers it with soil. Days go by. The soil is dry and nothing grows. Which step did Ben miss?", "Water the seed", ["Dig a hole", "Cover the seed with soil"], "Ben did not water the seed."),
        ("Tam gets ready for bed. She puts on pajamas, brushes her teeth and hears a story. She lies down, but the room is bright and she cannot sleep. Which step did Tam miss?", "Turn off the light", ["Hear a story", "Put on her pajamas first"], "Tam did not turn off the light."),
        ("Cosmo gets ready to launch. Cosmo puts on the suit, counts down and lifts off. Cosmo slides out of the seat. Which step did Cosmo miss?", "Buckle in", ["Count down", "Put on the space suit"], "Cosmo did not buckle in."),
        ("Ana takes a bath. She fills the tub, gets in and washes with soap. She gets out and puts on her pajamas. Her pajamas are soaking wet. Which step did Ana miss?", "Dry off with a towel", ["Fill the tub", "Wash with soap"], "Ana did not dry off with a towel."),
        ("Leo sets the table. He puts out a plate and a fork. Dad brings the milk, and there is nothing to pour it into. Which step did Leo miss?", "Put out a cup", ["Put out a fork", "Put out a plate first"], "Leo did not put out a cup."),
        ("Sam paints a picture. He gets paper and a brush. He moves the brush on the paper. The paper stays white. Which step did Sam miss?", "Dip the brush in the paint", ["Get paper", "Get a brush"], "Sam did not dip the brush in the paint."),
        ("Mia gets ready to play in the snow. She puts on her coat, her hat and her boots. Outside, her hands are freezing. Which step did Mia miss?", "Put on mittens", ["Put on her wool hat", "Put on her warm coat"], "Mia did not put on mittens."),
        ("Ben makes his bed. He pulls up the sheet and pulls up the blanket. There is nothing for his head at bedtime. Which step did Ben miss?", "Put the pillow on the bed", ["Pull up the sheet", "Pull up the blanket"], "Ben did not put the pillow on the bed."),
        ("Tam gets ready to ride her bike. She puts on her shoes and gets on the bike. Her dad says, \"Stop! Your head is not safe.\" Which step did Tam miss?", "Put on her helmet", ["Get on the bike seat", "Put on her shoes"], "Tam did not put on her helmet."),
        ("Ana waters the plants. She gets the watering can and tips it over a plant. Nothing comes out. Which step did Ana miss?", "Fill the can with water", ["Get the can", "Tip the can over the plant"], "Ana did not fill the can with water.")]
for n, ((prompt, right, wrongs, why), place) in enumerate(zip(MISS, places(len(MISS), 3, 311)), 1):
    ask(f'c-miss-{n}', prompt, right, wrongs, place, why, 'pool:which-step-is-missing')

# A step is skipped; the child picks what goes wrong.
SKIP = [("Mia skips the step \"tie your shoes.\" What could happen?", "She could trip on the laces", ["Her shoes could shrink", "Her socks could turn red"], "Tied laces stay out from under your feet."),
        ("Ben skips the step \"close the fridge door.\" What could happen?", "The food could get warm", ["The food could get colder", "The kitchen could get dark"], "The door keeps the cold in."),
        ("Tam skips the step \"put the cap back on the glue.\" What could happen?", "The glue could dry out", ["The glue could turn into paint", "The cap could grow"], "The cap keeps the air out, so the glue stays wet."),
        ("Ana skips the step \"put on a coat\" on a very cold day. What could happen?", "She could get cold", ["She could get too hot outside", "She could get taller"], "A coat keeps you warm."),
        ("Leo skips the step \"turn off the tap.\" What could happen?", "The water keeps on running", ["The water turns to ice", "The sink gets smaller"], "The tap stops the water."),
        ("Sam skips the step \"feed the fish.\" What could happen?", "The fish could go hungry", ["The fish could fly away", "The fish tank could fill up with food"], "Fish need food each day."),
        ("Mia skips the step \"clip the leash on the dog\" before a walk. What could happen?", "The dog could run off", ["The dog could fall asleep", "The dog could learn to read"], "The leash keeps the dog close."),
        ("Ben skips the step \"wash the apple.\" What could be the problem?", "The apple could still have dirt on it", ["The apple could be too clean", "The apple could turn into a pear"], "Washing takes the dirt off."),
        ("Tam skips the step \"put your homework in your bag.\" What could happen?", "She will have no homework at school", ["She will have two bags", "Her bag will be too heavy to lift"], "The homework has to be in the bag to get to school."),
        ("Ana skips the step \"plug in the tablet\" at night. What could happen in the morning?", "The tablet could have no power", ["The tablet could be too full of power", "The tablet could be wet"], "A tablet gets its power when it is plugged in."),
        ("Leo skips the step \"put the lid on the box of blocks.\" He carries the box upstairs. What could happen?", "The blocks could spill out", ["The blocks could stick together", "The box could get lighter on its own"], "The lid keeps the blocks in."),
        ("Cosmo skips the step \"count down.\" What could happen at lift off?", "The crew would not be ready", ["The ship would turn into a boat", "The crew would be hungry"], "The countdown gets the crew ready.")]
for n, ((prompt, right, wrongs, why), place) in enumerate(zip(SKIP, places(len(SKIP), 3, 312)), 1):
    ask(f'c-skip-{n}', prompt, right, wrongs, place, why, 'pool:what-goes-wrong')

# Routines and patterns of the day.
IDEAS = [("Cosmo's launch routine is: suit on, buckle in, count down, lift off. What comes right after \"buckle in\"?", "Count down", ["Suit on", "Lift off"], "The routine goes: suit on, buckle in, count down, lift off."),
         ("Cosmo's launch routine is: suit on, buckle in, count down, lift off. What is the first step?", "Suit on", ["Count down", "Lift off"], "The routine goes: suit on, buckle in, count down, lift off."),
         ("Sam's hand-washing routine is: wet, soap, rub, rinse, dry. What comes right after \"soap\"?", "Rub", ["Dry", "Wet"], "The routine goes: wet, soap, rub, rinse, dry."),
         ("Tam does her bedtime steps the same way every night. What do we call that?", "A routine", ["A surprise", "A mistake"], "A routine is a set of steps you do the same way each time."),
         ("Sam wants to name a routine. Which one can he name?", "Brushing your teeth every morning", ["Seeing a rainbow one day", "Losing a mitten"], "Brushing your teeth is done the same way each time. That is a routine."),
         ("Every school day, Ana wakes up, gets dressed, eats breakfast and goes to school. Today is a school day. Ana has woken up and dressed. What most likely comes next?", "She eats breakfast", ["She goes to bed", "She wakes up again"], "Ana's routine goes: wake up, get dressed, eat breakfast, go to school."),
         ("Morning, afternoon, night. Morning, afternoon, night. What comes after afternoon?", "Night", ["Morning", "Lunch"], "The pattern of a day goes: morning, afternoon, night."),
         ("Leo's routine did not work. What should Leo look for?", "A step he missed", ["A new pair of shoes", "A different house"], "When a step is missing, the routine may not work."),
         ("You find the step you missed. What do you do next?", "Do the missing step", ["Skip another step", "Stop and never try again"], "When you find the missing step, do it. Then the routine can work."),
         ("Why does each step in a routine matter?", "Each step does a job", ["Each step is a joke", "Only the last step does anything"], "Each step in a routine does a job.")]
for n, ((prompt, right, wrongs, why), place) in enumerate(zip(IDEAS, places(len(IDEAS), 3, 313)), 1):
    ask(f'c-idea-{n}', prompt, right, wrongs if n % 2 else wrongs[::-1], place, why, 'pool:routines-and-patterns')
L.check({"which-step-is-missing": 3, "what-goes-wrong": 3, "routines-and-patterns": 2}, {"which-step-is-missing": 2, "what-goes-wrong": 1, "routines-and-patterns": 1},
        ['which-step-is-missing', 'what-goes-wrong', 'routines-and-patterns'])

NOTES = {
    "estimatedTimeMinutes": "20 minutes, in one or two short sittings, with about 5 minutes of acting out routines",
    "howToIntroduce": [
        "Read every part of this lesson aloud. Your child is not expected to read it alone.",
        "No device is needed. This lesson starts a group about the thinking behind computing: steps, order, patterns and sorting. A computer follows steps exactly, so finding a missing step is an early kind of finding a mistake in a set of instructions.",
        "The standard asks children to observe patterns of daily life and routines, and to describe steps missing from a scenario for an intended outcome. Use your own family's routines. They do not have to match the ones in the lesson.",
        "Routines differ between homes. Some families bathe in the morning and some at night, and some read a story after lights out. In the questions, the steps a child did are always told in the question, so your child does not need to know another family's routine.",
        "In the missing-step questions, read the steps slowly and let your child say them back on their fingers. The lesson's method is to say each step and ask, \"Did I do this?\"",
        "When you act out a routine with a step left out, make the result visible if you can: hands that are still dirty, a cup with nothing in it. Ask, \"What went wrong? Which step would fix it?\"",
        "The questions on the screen cannot hear your child tell the steps of a routine of their own. \"Apply and explain\" is where you hear it. The app keeps what is typed and does not mark it. Tick each line of the answer key as you see or hear it.",
    ],
    "commonMisconceptions": [
        {"misconception": "Naming a step that was done as the missing one.", "coachingPrompt": "Let us say the steps. Did Sam wet his hands? Then is that step missing?"},
        {"misconception": "Thinking a routine is anything you do once.", "coachingPrompt": "Do we do it the same way each time? Then is it a routine?"},
        {"misconception": "Thinking a missing step does not matter if the other steps were done.", "coachingPrompt": "What job does the soap do? What happens to the mud without it?"},
        {"misconception": "Starting the whole routine over, without looking for what was missed.", "coachingPrompt": "Which step did we leave out? Can we do just that step now?"},
    ],
    "checkCoverage": [
        "Each mastery check has 8 questions. Your child passes with no more than 2 wrong. Read each question and its choices aloud.",
        "Three questions tell the steps a child did and what went wrong, and ask which step was missed.",
        "Three questions name a skipped step and ask what could go wrong.",
        "Two questions ask about routines and the pattern of a day, some of them about Cosmo's launch routine from the chart.",
        "The check shows that your child can find a missing step in a routine that is told to them. It cannot hear your child describe a routine of their own. That is for you to hear in \"Apply and explain\".",
    ],
}

if __name__ == '__main__':
    print(L.write(sys.argv[1], NOTES, None))
