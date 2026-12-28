"""Kindergarten Computer Science M3-L02, SC.K.PE.3.2: python3 l02.py <candidate root>."""
import sys
from gkcs import Lesson, places, put

L = Lesson(3, 2, "First, Next, Last: Putting Steps in Order",
           {"skill": 'gk.computer-science.pe.logical_order_sequencing', "standard": 'SC.K.PE.3.2', "prerequisites": ['SC.K.PE.3.3']})

L.text('goal', 'g-world', "The Starhop crew has three picture cards for today's job: \"Pour the star juice.\" \"Drink the star juice.\" \"Get a cup.\" The cards are mixed up. Cosmo laughs. \"I cannot pour before I have a cup! Get a cup is first.\"")
L.text('goal', 'g-goal', "Goal: I can put the steps of a job in an order that works, and tell why.")
L.items('goal', 'g-before', ["Think of a routine and its steps.", "A grown-up reads this lesson aloud with you."])
L.word('g-word1', 'Order', "Which step comes first, which comes next and which comes last.")
L.word('g-word2', 'First', "Before all the other steps.")
L.word('g-word3', 'Next', "Right after the step before.")
L.word('g-word4', 'Last', "After all the other steps.")

L.text('teach', 't-head', "First, Next, Last")
L.items('teach', 't-chart', [
    "First: get a cup.",
    "Next: pour the juice.",
    "Last: drink the juice.",
    "Check: can I do this step yet? What has to happen before it?",
])
L.text('teach', 't-idea1', "1. Many jobs have steps. The order of the steps is which one comes first, which comes next and which comes last.")
L.text('teach', 't-idea2', "2. Order matters. You put on socks before shoes. If you put on shoes first, the socks cannot go on.")
L.text('teach', 't-idea3', "3. Some steps need another step to happen before them. You cannot pour juice until you have a cup. You cannot drink until the juice is poured.")
L.text('teach', 't-idea4', "4. To find the first step, ask, \"Which step does not need any other step before it?\" For the juice, that is \"get a cup.\"")
L.text('teach', 't-idea5', "5. To find the last step, ask, \"Which step needs all the others to be done?\" For the juice, that is \"drink the juice.\"")
L.text('teach', 't-idea6', "6. To check an order, act it out or say it out loud. At each step ask, \"Can I do this step yet?\" If the answer is no, a step is in the wrong place.")
L.text('teach', 't-idea7', "7. Order matters on a computer too. To take a photo with a tablet, you open the camera first, next you point it, and last you tap the button.")
L.text('teach', 't-idea8', "8. If the order does not work, move a step and check again. That is how you solve the problem.")

L.text('worked', 'w1-intro', "Worked Example 1: Three steps are mixed up: \"put on shoes,\" \"tie the laces,\" \"put on socks.\" Which step comes first?")
L.step('w1-s1', "Ask, \"Which step does not need any other step before it?\" Shoes go over socks. Laces are on the shoes.")
L.step('w1-s2', "\"Put on socks\" comes first. Next is \"put on shoes.\" Last is \"tie the laces.\"")
L.text('worked', 'w2-intro', "Worked Example 2: Cosmo's order is: \"drink the juice, get a cup, pour the juice.\" Does this order work?")
L.step('w2-s1', "Act it out. Step one: drink the juice. Can Cosmo do this step yet? No. There is no cup and no juice.")
L.step('w2-s2', "The order does not work. Move \"drink the juice\" to the end: get a cup, pour the juice, drink the juice.")
L.text('worked', 'w3-intro', "Worked Example 3: Tam wants to take a photo with a tablet. She opens the camera. She points it at her dog. What comes next?")
L.step('w3-s1', "The camera is open and it is pointing at the dog.")
L.step('w3-s2', "Next, Tam taps the button to take the photo.")


def ask(id, prompt, right, wrongs, place, why, where, **more):
    L.one(id, prompt, put(right, wrongs, place), place, why, where, **more)


ask('gp1', "Which do you put on first?", "Socks", ["Shoes", "Laces tied in a bow"], 1,
    "Shoes go over socks, so socks go on first.", 'guided', hint="Which one goes under the other?")
ask('gp2', "Cosmo wants a drink of juice. The steps are mixed up. Which step comes last?", "Drink the juice", ["Get a cup", "Pour the juice"], 3,
    "Cosmo can only drink when there is a cup and the juice is poured.", 'guided', hint="Which step needs all the others to be done?")
ask('gp3', "Sam's order is: \"eat the toast, put bread in the toaster.\" Does it work?", "No. The bread is not toast yet", ["Yes. Any order works", "Yes. Eating is always first"], 2,
    "Sam cannot eat toast before the bread is toasted.", 'guided', hint="Act it out. Can Sam do step one yet?")

ask('ip1', "What does \"first\" mean?", "Before all the other steps", ["After all the other steps", "In the middle"], 2, "First means before all the other steps.", 'independent')
ask('ip2', "What does \"last\" mean?", "After all the other steps", ["Before all the other steps", "Right now"], 1, "Last means after all the other steps.", 'independent')
ask('ip3', "Mia wants to mail a letter. Which step comes first?", "Write the letter", ["Put it in the mailbox", "Put it in the envelope"], 3, "There is nothing to put in the envelope until the letter is written.", 'independent')
ask('ip4', "Ben builds a tower of three blocks. Which block goes on last?", "The top block", ["The bottom block", "The middle block"], 1, "The top block needs the other two under it.", 'independent')
ask('ip5', "Tam opens the camera on a tablet. She points it at a flower. What comes next?", "She taps the button to take the photo", ["She opens the camera", "She shows the photo to her mom"], 2, "The camera is open and pointing. Next she taps the button.", 'independent')
ask('ip6', "How can you check if an order works?", "Act it out, one step at a time", ["Mix the steps up again", "Pick the longest step"], 3, "Act it out or say it out loud, and ask at each step, \"Can I do this step yet?\"", 'independent')
ask('ip7', "Ana wants to plant a seed. Which step comes last?", "Cover the seed with soil", ["Dig a hole", "Drop the seed in the hole"], 1, "The seed has to be in the hole before it can be covered.", 'independent')
ask('ip8', "An order does not work. What can you do?", "Move a step and check again", ["Do it the same way again", "Give up on the job"], 2, "If the order does not work, move a step and check again.", 'independent')

L.written('ae1', "Do this with real things, with a grown-up watching. Your grown-up gives you three or four picture cards or objects for one job, all mixed up. The job can be getting dressed, making a snack or brushing teeth. One: put them in an order that works. Two: tell why that order works. What has to happen before what? Three: do it again with a new job. If you cannot move the cards yourself, tell or show your grown-up where each one goes. On a screen, a grown-up may type what you did. On the printed page, you may draw your cards in order.",
          ["Puts three or four real cards or objects for a job in an order that works. Directing you to move them counts.", "Gives a reason for the order, such as socks go on before shoes because shoes go over socks.",
           "Does the same with a second, different job.", "If an order did not work, moves a step and checks again.", "Any order that really works is accepted, even if it is not the one you had in mind."],
          "I put the sock, then the shoe, then the bow card. Socks go first because shoes go on top. For the snack I put get the bread, spread the jam, eat. I cannot spread jam before I have bread.", 'apply')
L.written('ext1', "Make a mixed-up story for someone else. On three pieces of paper, draw the three steps of a job you know, one step on each. Mix them up. Ask someone in your family to put them in order. Tell them if their order works, and why. On a screen, a grown-up may type what happened. On the printed page, draw your three steps.",
          ["Draws three steps of a real job, one on each paper.", "The three steps have an order that matters.", "Checks the other person's order and says whether it works.", "Gives a reason."],
          "I drew get the bowl, pour the food, the dog eats. Dad put the dog eating first. I said no, the bowl is empty. He fixed it.", 'extension')

# Three mixed-up steps of a job are the choices; the child picks the one that comes first.
FIRST = [("Sam wants a drink of water. The three steps are mixed up. Which step comes first?", "Get a cup", ["Fill the cup with water", "Drink"], "Sam needs a cup before he can fill it."),
         ("Mia wants to give her friend a card. The three steps are mixed up. Which step comes first?", "Make the card", ["Put it in an envelope", "Hand it to her friend"], "There is no card to put in the envelope until Mia makes it."),
         ("Ben builds a snowman. The three steps are mixed up. Which step comes first?", "Roll a big ball of snow for the bottom", ["Put the head on top", "Put a hat on the head"], "The bottom ball has to be there before anything goes on top."),
         ("Tam makes a jam sandwich. The three steps are mixed up. Which step comes first?", "Get the bread", ["Spread jam on the bread", "Eat"], "Tam needs bread before she can spread jam on it."),
         ("Ana takes a bath. The three steps are mixed up. Which step comes first?", "Fill the tub with water", ["Wash", "Dry off with a towel"], "Ana needs water in the tub before she can wash."),
         ("Leo paints a picture. The three steps are mixed up. Which step comes first?", "Open the paint", ["Dip the brush in the paint", "Paint the paper"], "The paint has to be open before the brush can go in."),
         ("Sam gets his feet ready to go out. The three steps are mixed up. Which step comes first?", "Put on socks", ["Tie the laces", "Put on shoes over them"], "Shoes go over socks, so socks go on first."),
         ("Mia wraps a present. The three steps are mixed up. Which step comes first?", "Put the present in a box", ["Wrap the box in paper", "Tie a bow"], "The present goes in the box before the box is wrapped."),
         ("Ben and his dad make a cake. The three steps are mixed up. Which step comes first?", "Mix the batter", ["Bake it in the oven", "Eat a slice"], "There is nothing to bake until the batter is mixed."),
         ("Cosmo gets ready to fly. The three steps are mixed up. Which step comes first?", "Climb into the Starhop", ["Buckle in", "Lift off into space"], "Cosmo has to be in the ship before buckling in."),
         ("Tam reads a book. The three steps are mixed up. Which step comes first?", "Open the book", ["Read the pages", "Close the book at the end"], "The book has to be open before Tam can read the pages."),
         ("Ana wants to play a game on the tablet. Her dad said yes. The three steps are mixed up. Which step comes first?", "Turn the tablet on", ["Tap the game", "Play the game for a while"], "The tablet has to be on before Ana can tap the game.")]
for n, ((prompt, right, wrongs, why), place) in enumerate(zip(FIRST, places(len(FIRST), 3, 321)), 1):
    ask(f'c-first-{n}', prompt, right, wrongs if n % 2 else wrongs[::-1], place, why, 'pool:which-step-is-first')

# The same, for the step that comes last.
LAST = [("Leo washes a plate. The three steps are mixed up. Which step comes last?", "Dry it", ["Scrub it with soap", "Rinse off the soap"], "The plate is dried after it is scrubbed and rinsed."),
        ("Sam brushes his teeth. The three steps are mixed up. Which step comes last?", "Rinse his mouth", ["Put toothpaste on the brush", "Brush"], "Sam rinses after he has brushed."),
        ("Mia walks her dog. The three steps are mixed up. Which step comes last?", "Take the leash off at home", ["Clip the leash on", "Walk"], "The leash comes off when the walk is over."),
        ("Ben helps with the laundry. The three steps are mixed up. Which step comes last?", "Fold the dry clothes", ["Wash the clothes", "Dry the wet clothes"], "Clothes are folded after they are washed and dried."),
        ("Tam builds a tower of three blocks. The three steps are mixed up. Which step comes last?", "Put on the top block", ["Put down the bottom block", "Add one"], "The top block needs the other two under it."),
        ("Ana helps cook an egg. The three steps are mixed up. Which step comes last?", "Eat the egg", ["Crack the egg", "Cook the egg in the pan"], "The egg is eaten after it is cracked and cooked."),
        ("Leo wants some juice. The three steps are mixed up. Which step comes last?", "Drink it", ["Open the carton", "Pour it into a cup"], "Leo drinks after the juice is poured."),
        ("Sam goes to bed. The three steps are mixed up. Which step comes last?", "Fall asleep", ["Get in bed", "Pull up the blanket"], "Sam falls asleep after he is in bed under the blanket."),
        ("Mia rides the bus to school. The three steps are mixed up. Which step comes last?", "Get off at school", ["Wait at the bus stop", "Get on"], "Mia gets off after she has waited and got on."),
        ("Ben washes his hands. The three steps are mixed up. Which step comes last?", "Dry them on a towel", ["Rub them with soap", "Rinse"], "Hands are dried after they are washed and rinsed."),
        ("Tam goes for a bike ride. The three steps are mixed up. Which step comes last?", "Ride away", ["Put on her helmet", "Get on the bike seat"], "Tam rides away after her helmet is on and she is on the bike."),
        ("Ana takes a photo with a tablet. The three steps are mixed up. Which step comes last?", "Tap the button to take the photo", ["Open the camera", "Point it"], "Ana taps the button after the camera is open and pointing.")]
for n, ((prompt, right, wrongs, why), place) in enumerate(zip(LAST, places(len(LAST), 3, 322)), 1):
    ask(f'c-last-{n}', prompt, right, wrongs if n % 2 else wrongs[::-1], place, why, 'pool:which-step-is-last')

# Two steps are done; the child picks what comes next. One wrong choice is a step already done and the other is a
# step that comes later.
NEXT = [("Sam presses the button to turn the tablet on. The screen lights up. What comes next?", "He taps the game his mom picked", ["He turns the tablet on", "He tells his mom his score"], "The tablet is on. Next Sam taps the game."),
        ("Mia opens the camera on the tablet. She points it at her cat. What comes next?", "She taps the button", ["She opens the camera", "She looks at the photo of her cat"], "The camera is open and pointing. Next Mia taps the button to take the photo."),
        ("Ben's dad taps Grandma's name for a video call. The call rings. What comes next?", "Grandma answers and they say hello", ["Dad taps Grandma's name", "They say goodbye"], "After the call rings, Grandma answers."),
        ("Tam puts on her socks. Then she puts on her shoes. What comes next?", "She ties the laces", ["She puts on her socks", "She takes her shoes off at bedtime"], "Socks and shoes are on. Next Tam ties the laces."),
        ("Leo pours cereal into a bowl. He pours milk on it. What comes next?", "He eats it with a spoon", ["He pours the cereal", "He washes the empty bowl"], "The cereal and milk are in the bowl. Next Leo eats."),
        ("Cosmo puts on the space suit. Cosmo buckles in. What comes next?", "Cosmo counts down", ["Cosmo puts on the suit", "Cosmo lands on the moon"], "The launch routine goes: suit on, buckle in, count down, lift off."),
        ("Mia writes a letter. She puts it in an envelope. What comes next?", "She mails it", ["She writes the letter", "Her friend reads the letter"], "The letter is in the envelope. Next Mia mails it."),
        ("Ben digs a hole. He drops a seed into it. What comes next?", "He covers the seed with soil", ["He digs the hole", "He picks the flower"], "The seed is in the hole. Next Ben covers it."),
        ("Ana gets two slices of bread. She spreads jam on one. What comes next?", "She puts the slices together", ["She gets the bread", "She washes her plate"], "The jam is on. Next Ana puts the slices together."),
        ("Sam fills the tub. He gets in and washes. What comes next?", "He gets out and dries off", ["He fills the tub", "He goes to sleep in his bed"], "Sam has washed. Next he gets out and dries off.")]
for n, ((prompt, right, wrongs, why), place) in enumerate(zip(NEXT, places(len(NEXT), 3, 323)), 1):
    ask(f'c-next-{n}', prompt, right, wrongs if n % 2 else wrongs[::-1], place, why, 'pool:what-comes-next')
L.check({"which-step-is-first": 3, "which-step-is-last": 3, "what-comes-next": 2}, {"which-step-is-first": 1, "which-step-is-last": 1, "what-comes-next": 2},
        ['which-step-is-first', 'which-step-is-last', 'what-comes-next'])

NOTES = {
    "estimatedTimeMinutes": "20 minutes, in one or two short sittings, with about 5 minutes of ordering real cards or objects",
    "howToIntroduce": [
        "Read every part of this lesson aloud. Your child is not expected to read it alone.",
        "The standard asks children to solve problems that involve logical order or sequencing, with or without technology. Most of this lesson uses jobs away from a screen. A few questions use the order of steps on a tablet.",
        "What you need to see: your child puts three or four real picture cards or objects in order for a job, and tells you why that order works. Choosing answers on a screen is practice. It does not stand in for this.",
        "Before \"Apply and explain\", get two sets ready. Objects work well: a sock, a shoe and a lace; a cup, a juice carton and a straw. Or draw three or four simple pictures on separate pieces of paper. Mix each set up before you hand it over.",
        "Pick jobs where the order really matters. In the lesson's questions, each first step is one that the others cannot happen without, and each last step needs the others done. Jobs where two steps can swap, such as hat and coat, are fine for talking but make a poor test.",
        "If your child gives an order you did not expect, act it out together. If it works, it is right. The answer key says so.",
        "The lesson's checking question is \"Can I do this step yet?\" Use the same words when your child is stuck.",
        "If your child cannot handle the cards, they can tell you or show you where each one goes. The thinking is what counts.",
        "The questions on the screen cannot see your child order real things. \"Apply and explain\" is where you see it. The app keeps what is typed and does not mark it. Tick each line of the answer key as you see or hear it.",
    ],
    "commonMisconceptions": [
        {"misconception": "Putting the most exciting step first, such as eating the cake.", "coachingPrompt": "Can we eat it yet? What has to happen before that?"},
        {"misconception": "Thinking the order the cards were handed over in is the right order.", "coachingPrompt": "I mixed them up. Which one does not need any other step before it?"},
        {"misconception": "Thinking there is only one right order for every job.", "coachingPrompt": "Let us act your order out. Did it work? Then it is a good order."},
        {"misconception": "Mixing up next and last.", "coachingPrompt": "Next is the very next one. Last is at the end. Which did I ask for?"},
    ],
    "checkCoverage": [
        "Each mastery check has 8 questions. Your child passes with no more than 2 wrong. Read each question and its choices aloud.",
        "Three questions give three mixed-up steps of a job and ask which comes first.",
        "Three questions give three mixed-up steps of a job and ask which comes last.",
        "Two questions tell two steps that are done and ask what comes next.",
        "The check shows that your child can find the first, next and last step among choices. It cannot show your child putting real things in order and explaining why. That is what you watch for in \"Apply and explain\", and it is the part the standard is about.",
    ],
}

if __name__ == '__main__':
    print(L.write(sys.argv[1], NOTES, None))
