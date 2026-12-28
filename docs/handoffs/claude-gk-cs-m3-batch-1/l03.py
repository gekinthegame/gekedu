"""Kindergarten Computer Science M3-L03, SC.K.PE.1.2 (hands-on mission): python3 l03.py <candidate root>."""
import sys
from gkcs import Lesson, places, put

L = Lesson(3, 3, "My Steps: Telling a Grown-Up How to Do a Job",
           {"skill": 'gk.computer-science.pe.develop_steps_for_a_task', "standard": 'SC.K.PE.1.2', "prerequisites": ['SC.K.PE.3.2']})

L.text('goal', 'g-world', "Bix is the robot on the Starhop. Bix does exactly what the steps say, and nothing more. Cosmo says, \"Bix, pick up the juice. Pour.\" Bix picks up the juice and pours. Splash! The juice goes all over the table. \"Oh no,\" says Cosmo. \"I never said to get a cup.\"")
L.text('goal', 'g-goal', "Goal: I can make up the steps for a job, watch someone follow them, and fix them.")
L.items('goal', 'g-before', ["Think of first, next and last.", "A grown-up reads this lesson aloud with you."])
L.word('g-word1', 'Steps', "The things to do for a job, one at a time, in order.")
L.word('g-word2', 'Exactly', "Just what was said, and nothing more.")
L.word('g-word3', 'Test', "To try something out to see if it works.")
L.word('g-word4', 'Fix', "To change something so that it works.")

L.text('teach', 't-head', "Make Steps, Test Them, Fix Them")
L.items('teach', 't-chart', [
    "Think: what is the job? What should be true at the end?",
    "Make: say each step. One thing at a time, in order.",
    "Test: someone does exactly what you say.",
    "Fix: add a step, move a step or make a step clearer. Test again.",
])
L.text('teach', 't-idea1', "1. You can make up the steps for a job yourself. First think about the job. What should be true at the end? For Cosmo's job, there should be juice in a cup.")
L.text('teach', 't-idea2', "2. Say each step. A good step tells one thing to do. \"Get a cup\" is one step. \"Pick up the juice\" is another step.")
L.text('teach', 't-idea3', "3. Say the steps in order: what comes first, what comes next, what comes last.")
L.text('teach', 't-idea4', "4. Use clear words. \"Put the cup on the table\" is clear. \"Do the thing\" is not clear. Bix would not know what to do.")
L.text('teach', 't-idea5', "5. Bix does exactly what the steps say, and nothing more. Bix does not guess. If a step is left out, Bix does not do it.")
L.text('teach', 't-idea6', "6. Test your steps. Ask someone to be the robot and do exactly what you say. Watch what happens.")
L.text('teach', 't-idea7', "7. If the job did not work, find out why. A step may be missing. A step may be in the wrong place. A step may not be clear.")
L.text('teach', 't-idea8', "8. Fix the steps and test again. Everyone who makes steps has to fix them. Fixing is part of the job.")

L.text('worked', 'w1-intro', "Worked Example 1: Cosmo's steps are: \"Pick up the juice. Pour.\" Bix does exactly what the steps say. What happens?")
L.step('w1-s1', "Bix picks up the juice. Bix pours. No step says to get a cup, so Bix does not get one.")
L.step('w1-s2', "The juice goes on the table. Bix did just what the steps said.")
L.text('worked', 'w2-intro', "Worked Example 2: How can Cosmo fix the steps?")
L.step('w2-s1', "A step is missing: \"Get a cup.\" It has to come before \"Pour,\" and the steps have to say where to pour.")
L.step('w2-s2', "New steps: \"Get a cup. Pick up the juice. Pour the juice into the cup.\" Cosmo tests again. It works.")
L.text('worked', 'w3-intro', "Worked Example 3: Tam tells Bix, \"Do the thing with the blocks.\" Bix does not move. Why?")
L.step('w3-s1', "\"Do the thing\" is not clear. Bix does not guess.")
L.step('w3-s2', "Tam makes it clear: \"Put the red block on top of the blue block.\" Now Bix can do it.")


def ask(id, prompt, right, wrongs, place, why, where, **more):
    L.one(id, prompt, put(right, wrongs, place), place, why, where, **more)


ask('gp1', "What does Bix do?", "Exactly what the steps say", ["Whatever Bix likes best", "The opposite of the steps"], 3,
    "Bix does exactly what the steps say, and nothing more.", 'guided', hint="Look at idea 5.")
ask('gp2', "Cosmo's steps are: \"Pick up the juice. Pour.\" What step is missing?", "Get a cup", ["Pick up the juice", "Pour"], 1,
    "No step says to get a cup.", 'guided', hint="Where should the juice go?")
ask('gp3', "Which step is clear?", "Put the hat on the hook", ["Do that hat thing", "You know what to do"], 2,
    "\"Put the hat on the hook\" tells what to do and where.", 'guided', hint="Which one would Bix understand?")

ask('ip1', "What is the first thing to think about when you make steps for a job?", "What should be true at the end", ["How fast you can talk", "What color the robot is"], 1, "First think about the job and what should be true at the end.", 'independent')
ask('ip2', "A step is left out. What does Bix do?", "Bix does not do that step", ["Bix guesses the step", "Bix asks a friend"], 2, "Bix does not guess. If a step is left out, Bix does not do it.", 'independent')
ask('ip3', "How do you test your steps?", "Someone does exactly what you say", ["You say them faster", "You hide them"], 3, "To test, someone does exactly what you say, and you watch.", 'independent')
ask('ip4', "The job did not work. What do you do?", "Find out why, fix the steps and test again", ["Blame the robot", "Throw the steps away"], 1, "Fix the steps and test again. Fixing is part of the job.", 'independent')
ask('ip5', "Which one is one step?", "Open the box", ["Open the box, take out a toy and play", "Do all of it"], 2, "A good step tells one thing to do.", 'independent')
ask('ip6', "Sam tells Bix, \"Walk.\" Sam does not say when to stop. What does Bix do?", "Bix keeps on walking", ["Bix stops at the door", "Bix sits down"], 3, "No step says to stop, so Bix keeps walking.", 'independent')
ask('ip7', "Mia's steps for Bix are in the wrong order. What can Mia do?", "Move a step and test again", ["Say them louder", "Add ten more steps"], 1, "A step in the wrong place can be moved. Then test again.", 'independent')
ask('ip8', "Does everyone who makes steps have to fix them sometimes?", "Yes. Fixing is part of the job", ["No. Good steps never need a fix", "No. Only robots fix steps"], 2, "Everyone who makes steps has to fix them.", 'independent')

L.written('ae1', "Mission. Your grown-up picks a safe job that is not in this lesson, such as making a sandwich, setting a place at the table or feeding a pet. One: think up the steps yourself. Say or draw them in order. Your grown-up writes them down and does not help. Two: your grown-up is the robot and does exactly what your steps say. Watch. Three: did the job work? If not, add a step, move a step or make a step clearer. Four: test again. On a screen, a grown-up may type your steps. On the printed page, you may draw them.",
          ["The steps are the child's own. You wrote down what they said, signed or drew, and added nothing.", "The steps are in an order that can work.",
           "The child watched you follow the steps exactly and saw what went wrong, or saw that the job worked.", "When a step was missing, in the wrong place or not clear, the child fixed it.",
           "The fixed steps were tested again. The job does not have to be perfect at the end."],
          "My steps: get bread, put cheese on, eat. You could not put the cheese on because it was in the fridge. I added: get the cheese from the fridge. Then you did it and the sandwich worked.", 'apply')
L.written('ext1', "Swap places. Now your grown-up gives you the steps for a small job, such as putting a toy away, and leaves one step out on purpose. You are the robot. Do exactly what the steps say. Stop when you cannot go on, and say which step is missing. On a screen, a grown-up may type what happened. On the printed page, draw the step that was missing.",
          ["Follows your steps exactly, without filling the gap.", "Stops, or shows what goes wrong, at the missing step.", "Says or shows which step is missing.", "Says where the missing step belongs."],
          "You said pick up the bear and put it in the box. The box was shut. I could not put it in. You forgot open the box. It goes first.", 'extension')

# Steps are given with a gap. Bix does exactly what they say. One wrong choice has Bix fill the gap, which Bix never
# does; the other is something no step says.
BIX = [("Cosmo's steps for Bix: \"Pick up the toothbrush. Brush your teeth.\" No step says to put on toothpaste. What does Bix do?", "Bix brushes with a dry brush", ["Bix adds toothpaste and then brushes", "Bix sings a song about brushing"], "No step says to put on toothpaste, so Bix does not."),
       ("Cosmo's steps for Bix: \"Walk to the wall.\" No step says to stop. What does Bix do?", "Bix walks until it bumps into the wall", ["Bix stops just before the wall", "Bix turns and waves"], "No step says to stop, so Bix does not stop."),
       ("Cosmo's steps for Bix: \"Put on your shoes.\" No step says to put on socks. What does Bix do?", "Bix puts shoes on its bare feet", ["Bix puts on socks first, then shoes", "Bix puts on a hat"], "No step says to put on socks, so Bix does not."),
       ("Cosmo's steps for Bix: \"Pick up the watering can. Tip it over the plant.\" No step says to fill the can. What does Bix do?", "Bix tips an empty can", ["Bix fills the can and waters the plant", "Bix picks a flower"], "No step says to fill the can, so the can is empty."),
       ("Cosmo's steps for Bix: \"Draw a circle on the paper.\" No step says to pick up a crayon. What does Bix do?", "Bix moves its empty hand in a circle", ["Bix picks up a crayon and draws", "Bix folds the paper"], "No step says to pick up a crayon, so Bix has nothing to draw with."),
       ("Cosmo's steps for Bix: \"Put the toys in the box.\" The box has its lid on. No step says to take the lid off. What does Bix do?", "Bix puts the toys on top of the lid", ["Bix takes the lid off and fills the box", "Bix plays"], "No step says to take the lid off, so Bix does not."),
       ("Cosmo's steps for Bix: \"Rub the plate with the sponge.\" No step says to wet the sponge or use soap. What does Bix do?", "Bix rubs with a dry sponge", ["Bix wets the sponge and adds soap first", "Bix eats what is on the plate"], "No step says to wet the sponge, so the sponge is dry."),
       ("Cosmo's steps for Bix: \"Turn the pages of the book.\" The book is shut. No step says to open it. What does Bix do?", "Bix cannot turn any pages", ["Bix opens the book and turns pages", "Bix reads the story out loud"], "No step says to open the book, so Bix does not."),
       ("Cosmo's steps for Bix: \"Put the letter in the mailbox.\" No step says to put it in an envelope. What does Bix do?", "Bix mails the letter with no envelope", ["Bix finds an envelope and uses it", "Bix reads it"], "No step says to use an envelope, so Bix does not."),
       ("Cosmo's steps for Bix: \"Sit down.\" No step says to go to a chair. Bix is in the middle of the room. What does Bix do?", "Bix sits on the floor", ["Bix walks to a chair and sits", "Bix lies down on the bed"], "No step says to go to a chair, so Bix sits where it is."),
       ("Cosmo's steps for Bix: \"Zip up your coat.\" Bix's coat is on the hook. No step says to put it on. What does Bix do?", "Bix zips the coat on the hook", ["Bix puts the coat on and zips it up", "Bix goes out"], "No step says to put the coat on, so Bix zips it where it is."),
       ("Cosmo's steps for Bix: \"Put the paint on the paper.\" No step says to use a brush. What does Bix do?", "Bix tips the pot of paint onto the paper", ["Bix gets a brush and paints", "Bix washes up"], "No step says to use a brush, so Bix does not.")]
for n, ((prompt, right, wrongs, why), place) in enumerate(zip(BIX, places(len(BIX), 3, 331)), 1):
    ask(f'c-bix-{n}', prompt, right, wrongs if n % 2 else wrongs[::-1], place, why, 'pool:what-does-bix-do')

# Steps and what went wrong are given; the child picks the step to add. One wrong choice is a step already there.
ADD = [("Tam's steps for Bix: \"Get a bowl. Get a spoon. Eat the cereal.\" The bowl is empty. Which step should Tam add?", "Pour cereal into the bowl", ["Get a bowl", "Wash the spoon"], "No step put cereal in the bowl."),
       ("Sam's steps for Bix: \"Get paper. Draw a sun.\" Bix has nothing to draw with. Which step should Sam add?", "Pick up a crayon", ["Get paper", "Hang the picture up"], "No step gave Bix a crayon."),
       ("Mia's steps for Bix: \"Get in the tub. Wash.\" The tub is dry. Which step should Mia add?", "Fill the tub with water", ["Get in the tub", "Dry off"], "No step put water in the tub."),
       ("Ben's steps for Bix: \"Put the book in the bag. Carry the bag to the door.\" The book falls out on the way. Which step should Ben add?", "Zip up the bag", ["Carry the bag to the door", "Read the book"], "No step closed the bag."),
       ("Ana's steps for Bix: \"Pick up the ball. Throw the ball to me.\" The ball is in a shut cupboard, and Bix cannot reach it. Which step should Ana add?", "Open the cupboard", ["Pick up the ball", "Catch the ball when it comes back"], "No step opened the cupboard."),
       ("Leo's steps for Bix: \"Put the seed in the hole. Water it.\" There is no hole. Which step should Leo add?", "Dig a hole", ["Water it", "Pick the flower when it grows"], "No step made the hole."),
       ("Tam's steps for Bix: \"Go to the door. Walk outside.\" Bix bumps into the shut door. Which step should Tam add?", "Open the door", ["Go to the door", "Come back inside"], "No step opened the door."),
       ("Sam's steps for Bix: \"Get the kite. Hold the string. Fly the kite.\" Bix is still inside the house. Which step should Sam add?", "Go outside", ["Hold the string", "Put the kite away"], "No step took Bix outside."),
       ("Mia's steps for Bix: \"Take off the cap. Glue the star on the card.\" The glue dries out by the next day. Which step should Mia add?", "Put the cap back on", ["Take off the cap", "Buy a new card"], "No step put the cap back on."),
       ("Ben's steps for Bix: \"Put on your coat. Go out in the rain.\" Bix's head gets wet. Which step should Ben add?", "Put up the hood", ["Put on your coat", "Jump in a puddle"], "No step put the hood up."),
       ("Ana's steps for Bix: \"Lie down in bed. Go to sleep.\" The room is bright and Bix cannot sleep. Which step should Ana add?", "Turn off the light", ["Lie down in bed", "Wake up"], "No step turned off the light."),
       ("Leo's steps for Bix: \"Get the blocks. Build a tower.\" The blocks are still in a shut tub. Which step should Leo add?", "Open the tub", ["Build a tower", "Knock the tower down"], "No step opened the tub.")]
for n, ((prompt, right, wrongs, why), place) in enumerate(zip(ADD, places(len(ADD), 3, 332)), 1):
    ask(f'c-add-{n}', prompt, right, wrongs if n % 2 else wrongs[::-1], place, why, 'pool:which-step-to-add')

# About making, testing and fixing steps.
IDEAS = [("Which step is clear enough for Bix?", "Put the red block on the blue block", ["Do the block thing", "Make it nice, the way I like"], "A clear step tells what to do and where."),
         ("Which step tells Bix one thing to do?", "Pick up the cup", ["Pick up the cup, fill it and drink", "Do it all"], "A good step tells one thing to do."),
         ("Why did the juice go on the table?", "No step said to get a cup", ["Bix was being very silly on purpose", "The juice was much too cold to pour"], "Bix does exactly what the steps say. No step said to get a cup."),
         ("Cosmo's steps did not work the first time. What does that mean?", "The steps need a fix", ["Cosmo can never make steps", "Bix is broken"], "Everyone who makes steps has to fix them. Fixing is part of the job."),
         ("What are the four parts on the chart, in order?", "Think, make, test, fix", ["Fix, test, make, think", "Make, fix, stop, go, hop"], "Think about the job. Make the steps. Test them. Fix them."),
         ("What does \"test\" mean?", "Try the steps to see if they work", ["Say the steps in a very quiet whisper", "Hide the steps under the big blue rug"], "To test is to try something out to see if it works."),
         ("Bix is told, \"Do the thing.\" Why does Bix not move?", "The step is not clear", ["Bix is asleep", "Bix only likes long steps"], "\"Do the thing\" is not clear, and Bix does not guess."),
         ("After you fix your steps, what do you do?", "Test them again", ["Never look at them", "Tell Bix to guess"], "Fix the steps and test again."),
         ("Three things can be wrong with steps. Which list is right?", "A step is missing, in the wrong place or not clear", ["A step is too kind", "A step is red, blue or green"], "A step may be missing, in the wrong place or not clear."),
         ("Sam and Mia each make up steps for the same job. Their steps are not the same, and both sets work. Is that fine?", "Yes. More than one set of steps can work", ["No. Only Sam's can be right", "No. Both are wrong"], "More than one set of steps can do the same job.")]
for n, ((prompt, right, wrongs, why), place) in enumerate(zip(IDEAS, places(len(IDEAS), 3, 333)), 1):
    ask(f'c-idea-{n}', prompt, right, wrongs if n % 2 else wrongs[::-1], place, why, 'pool:make-test-fix')
L.check({"what-does-bix-do": 3, "which-step-to-add": 3, "make-test-fix": 2}, {"what-does-bix-do": 2, "which-step-to-add": 1, "make-test-fix": 1},
        ['what-does-bix-do', 'which-step-to-add', 'make-test-fix'])

NOTES = {
    "estimatedTimeMinutes": "25 minutes: about 10 for the lesson and about 15 for the mission, in one or two sittings",
    "howToIntroduce": [
        "Read every part of this lesson aloud. Your child is not expected to read it alone.",
        "This lesson is a hands-on mission. The standard asks children to develop a series of steps to complete a task. Only you can see that happen. The questions on the screen are practice and do not complete the standard.",
        "The mission: your child makes up the steps for a job that is not practiced in the lesson. You write the steps down just as they are given. Then you follow them exactly, without filling gaps. Together you see whether the job worked, and your child fixes the steps.",
        "Choose the job. It should be safe, short and familiar: making a sandwich, setting a place at the table, feeding a pet, putting on a coat. Nothing with heat, sharp tools or anything your child should not handle. You do the doing; your child does the telling.",
        "Do not help with the steps. No hints, no \"and then what?\" If your child says three steps, write three. The gaps are the point.",
        "Following exactly does not mean making a mess or doing anything unsafe. When a step cannot be done or would go wrong, stop and say what you see: \"My steps say spread the jam. I am not holding anything to spread with.\" Then wait.",
        "Let your child find the fix. Adding a step, moving a step and making a step clearer are all fixes. Then follow the new steps from the start. Two or three rounds are normal.",
        "Your child may say the steps, sign them, draw them, point to pictures or use a communication aid. The steps have to be their own. The handwriting is yours.",
        "Keep it light. Getting it wrong the first time is how the lesson is supposed to go, for adults who write computer programs too.",
        "The app keeps what is typed in \"Apply and explain\" and does not mark it. Tick each line of the answer key as you see it. If a line is not there yet, try again another day with a different job.",
    ],
    "commonMisconceptions": [
        {"misconception": "Expecting the person following the steps to know what was meant.", "coachingPrompt": "I can only do what the steps say. What do my steps say right now?"},
        {"misconception": "Giving one big step, such as \"make the sandwich.\"", "coachingPrompt": "That is the whole job. What is the very first small thing I do with my hands?"},
        {"misconception": "Thinking a plan that did not work is a failure.", "coachingPrompt": "Good, we found the spot. What step would fix it?"},
        {"misconception": "Starting over with new steps when one small fix would do.", "coachingPrompt": "Most of your steps worked. Which one step do we need to add or move?"},
    ],
    "checkCoverage": [
        "Each mastery check has 8 questions. Your child passes with no more than 2 wrong. Read each question and its choices aloud.",
        "Three questions give steps with a gap and ask what Bix, who does exactly what the steps say, will do.",
        "Three questions give steps and what went wrong, and ask which step to add.",
        "Two questions ask about making, testing and fixing steps.",
        "The check is practice in reading steps the way a robot would. It does not show that your child can make up steps. The mission in \"Apply and explain\" does, and it is what completes this lesson.",
    ],
}

if __name__ == '__main__':
    print(L.write(sys.argv[1], NOTES, None))
