"""Kindergarten Computer Science M3-L04, SC.K.PE.1.1: python3 l04.py <candidate root>."""
import sys
from gkcs import Lesson, places, put

L = Lesson(3, 4, "People Write the Steps: What a Computer Program Is",
           {"skill": 'gk.computer-science.pe.program_is_instructions', "standard": 'SC.K.PE.1.1', "prerequisites": ['SC.K.PE.1.2', 'SC.K.CO.1.1']})

L.text('goal', 'g-world', "The Starhop has a computer. Cosmo presses the green button and the door slides open. \"How does the ship know what to do?\" asks Cosmo. Pip the engineer smiles. \"I wrote steps for it. One step says: when the green button is pressed, open the door. The steps are called a program.\"")
L.text('goal', 'g-goal', "Goal: I can tell that a computer program is a set of instructions that people make to show a computer how to do a job.")
L.items('goal', 'g-before', ["Think of the steps you made up for a grown-up to follow.", "A grown-up reads this lesson aloud with you."])
L.word('g-word1', 'Instructions', "Steps that tell what to do.")
L.word('g-word2', 'Program', "A set of instructions that people make to show a computer how to do a job.")
L.word('g-word3', 'App', "A program on a phone, tablet or computer, such as a game or a camera app.")
L.word('g-word4', 'Follow', "To do what the instructions say.")

L.text('teach', 't-head', "What Is a Computer Program?")
L.items('teach', 't-chart', [
    "A program is a set of instructions.",
    "People make the instructions.",
    "The computer follows the instructions.",
    "The instructions show the computer how to do a job.",
])
L.text('teach', 't-idea1', "1. You made up steps for a grown-up to follow. Steps that tell what to do are called instructions.")
L.text('teach', 't-idea2', "2. A computer needs instructions too. A set of instructions for a computer is called a program.")
L.text('teach', 't-idea3', "3. People make programs. A person thinks about the job, writes the instructions and tests them, the way you did with your steps.")
L.text('teach', 't-idea4', "4. The computer follows the instructions. It does what they say. It does not think up its own job.")
L.text('teach', 't-idea5', "5. Each program shows the computer how to do a job. A camera app takes photos. A drawing app makes lines where you move your finger. A game shows the game and keeps the score.")
L.text('teach', 't-idea6', "6. Games and apps are programs. You cannot hold a program in your hand. The screen, the keyboard and the mouse are parts you can touch. They are not programs.")
L.text('teach', 't-idea7', "7. A crayon, a ball and a paper book are not programs. They have no instructions for a computer.")
L.text('teach', 't-idea8', "8. Sometimes a program does the wrong thing. Then people look at the instructions, find the mistake and fix it. Pip did that, and so did you.")

L.text('worked', 'w1-intro', "Worked Example 1: Pip's program says: \"When the green button is pressed, open the door.\" Cosmo presses the green button. What does the Starhop do?")
L.step('w1-s1', "The Starhop follows its instructions. The green button was pressed.")
L.step('w1-s2', "The Starhop opens the door.")
L.text('worked', 'w2-intro', "Worked Example 2: Cosmo presses the red button. The program has no instruction for the red button. What does the Starhop do?")
L.step('w2-s1', "The computer does what its instructions say. No instruction tells it what to do for the red button.")
L.step('w2-s2', "Nothing happens. If Pip wants the red button to do a job, Pip writes a new instruction.")
L.text('worked', 'w3-intro', "Worked Example 3: Which one is a program: a mouse, a drawing app or a crayon?")
L.step('w3-s1', "A mouse is a part you can touch. A crayon is not for a computer at all.")
L.step('w3-s2', "The drawing app is a program. People wrote its instructions.")


def ask(id, prompt, right, wrongs, place, why, where, **more):
    L.one(id, prompt, put(right, wrongs, place), place, why, where, **more)


ask('gp1', "What is a program?", "A set of instructions for a computer", ["A part of a computer you can hold", "A kind of screen"], 2,
    "A program is a set of instructions that people make for a computer.", 'guided', hint="Look at the chart.")
ask('gp2', "Who made the Starhop's door program?", "Pip, a person", ["The door", "Nobody. It was always there"], 1,
    "People make programs. Pip wrote this one.", 'guided', hint="Who said \"I wrote steps for it\"?")
ask('gp3', "Which one is a program?", "A game on a tablet", ["A keyboard", "A ball"], 3,
    "Games and apps are programs. A keyboard is a part you can touch.", 'guided', hint="Which one is made of instructions?")

ask('ip1', "What are instructions?", "Steps that tell what to do", ["Parts of a keyboard", "Pictures on a wall"], 1, "Instructions are steps that tell what to do.", 'independent')
ask('ip2', "Who makes programs?", "People", ["Computers, all by themselves", "Nobody"], 3, "People make programs.", 'independent')
ask('ip3', "What does a computer do with a program?", "It follows the instructions", ["It eats the instructions", "It hides them from people"], 2, "The computer follows the instructions.", 'independent')
ask('ip4', "Leo wants to open a program. Which one is a program?", "A camera app", ["A screen", "A paper book"], 1, "An app is a program. A screen is a part you can touch.", 'independent')
ask('ip5', "Which one is not a program?", "A mouse", ["A drawing app", "A game on a phone"], 2, "A mouse is a part you can touch. It is not a program.", 'independent')
ask('ip6', "A program does the wrong thing. Who can fix it?", "People, by fixing the instructions", ["Nobody can ever fix it", "The crayon"], 3, "People look at the instructions, find the mistake and fix it.", 'independent')
ask('ip7', "What job does a camera app show a phone how to do?", "Take photos", ["Wash dishes", "Grow plants"], 1, "A camera app shows the phone how to take photos.", 'independent')
ask('ip8', "A program has no instruction for the red button. Cosmo presses it. What happens?", "Nothing happens", ["The ship thinks up a new job", "The ship flies home"], 2, "The computer does what its instructions say. There is no instruction for the red button.", 'independent')

L.written('ae1', "Talk with a grown-up about a program you know. It can be a game, a camera app, a drawing app or a video call app. You do not need to open it. One: what job does the program do? Two: who made its instructions? Three: make up one instruction that might be in it. Start with \"When I tap...\" and say what the computer does. Four: if the program did the wrong thing, who could fix it, and how? A grown-up may type what you say. On the printed page, you may draw the program doing its job.",
          ["Names a program and the job it does.", "Says that people made its instructions.", "Gives one instruction that fits the program, such as when I tap the button, take a photo.",
           "Says that people can fix the instructions when the program does the wrong thing.", "Saying, signing, pointing to pictures or using a communication aid all count."],
          "The camera app takes pictures. People made it. When I tap the round button, it takes a photo. If it took a photo of the wrong thing, the people who made it would fix the steps.", 'apply')
L.written('ext1', "Be the program writer. Think of a job you wish a tablet could do, such as play a song when you clap. Tell a grown-up two or three instructions for it, in order. A grown-up may type what you say. On the printed page, you may draw it.",
          ["Names a job for the tablet.", "Gives two or three instructions.", "The instructions are in an order that could work.", "Says who is making the instructions: the child."],
          "My program feeds the fish. Step one: when the clock says morning, open the lid. Step two: drop in a little food. Step three: close the lid. I made it up.", 'extension')

# A program's instructions are given, then something happens. The computer does what the instructions say. One wrong
# choice is something no instruction says, and the other has the computer choosing for itself.
SAYS = [("People wrote a program for a robot vacuum. It says: \"Go forward. When you bump something, turn.\" The vacuum bumps a chair. What does it do?", "It turns away from the chair", ["It sings to the chair", "It picks a new job it likes better"], "The instruction says: when you bump something, turn."),
        ("People wrote a music app. It says: \"When the play button is tapped, play the song.\" Sam taps the play button. What does the tablet do?", "It plays the song", ["It takes a photo of Sam", "It thinks about what it wants to do"], "The instruction says: when the play button is tapped, play the song."),
        ("People wrote a drawing app. It says: \"When a finger moves on the screen, draw a line there.\" Mia moves her finger across the screen. What does the tablet do?", "It draws a line where her finger went", ["It rings a bell", "It draws what it feels like"], "The instruction says to draw a line where the finger moves."),
        ("People wrote a timer app. It says: \"Count down. When the count gets to zero, beep.\" The count gets to zero. What does the phone do?", "It beeps", ["It shows a cartoon about a dog", "It makes up its mind to wait"], "The instruction says: when the count gets to zero, beep."),
        ("People wrote a game. It says: \"When the star is tapped, add one point.\" Ben taps the star. What does the game do?", "It adds one point for Ben", ["It takes all his points", "It gives points if it likes Ben"], "The instruction says: when the star is tapped, add one point."),
        ("People wrote a camera app. It says: \"When the round button is tapped, take a photo.\" Ana taps the round button. What does the phone do?", "It takes a photo of what it sees", ["It plays a loud song", "It waits until it wants to"], "The instruction says: when the round button is tapped, take a photo."),
        ("People wrote a reading app. It says: \"When the arrow is tapped, show the next page.\" Leo taps the arrow. What does the tablet do?", "It shows the next page of the story", ["It closes the book", "It picks the page it likes"], "The instruction says: when the arrow is tapped, show the next page."),
        ("Pip wrote a program for the Starhop's lights. It says: \"When it gets dark, turn the lights on.\" It gets dark. What does the Starhop do?", "It turns the lights on", ["It opens the big door", "It thinks of a plan of its own"], "The instruction says: when it gets dark, turn the lights on."),
        ("People wrote a game. It says: \"When the frog is tapped, make the frog jump.\" Tam taps the frog. What does the game do?", "The frog jumps", ["The frog turns into a fish", "The frog does what it wants"], "The instruction says: when the frog is tapped, make the frog jump."),
        ("People wrote a program for a toy robot. It says: \"Walk three steps. Stop.\" The robot has walked three steps. What does it do?", "It stops", ["It walks three more steps", "It makes up its own steps"], "After three steps, the next instruction is: stop."),
        ("People wrote a counting app. It says: \"When the plus button is tapped, show the next number.\" The screen shows 4. Sam taps the plus button. What does the app show?", "The number 5", ["4 again", "A number the app likes best"], "The next number after 4 is 5."),
        ("People wrote a game. It only has one instruction: \"When the sun is tapped, play a chime.\" Mia taps the moon. What does the game do?", "Nothing. No instruction is for the moon", ["It plays a chime", "It thinks up a new sound"], "The game does what its instructions say. No instruction is for the moon.")]
for n, ((prompt, right, wrongs, why), place) in enumerate(zip(SAYS, places(len(SAYS), 3, 341)), 1):
    ask(f'c-says-{n}', prompt, right, wrongs if n % 2 else wrongs[::-1], place, why, 'pool:what-the-program-says')

# Three things; the child picks the one that is a program, or the one that is not. The others are parts you can
# touch and things that are not for a computer.
PROG = [("Tam wants to find a program. Which one is a program?", "A drawing app", ["A mouse", "A box of crayons"], "An app is a program. A mouse is a part you can touch."),
        ("Leo wants to find a program. Which one is a program?", "A game on a tablet", ["A screen", "A soccer ball"], "A game on a tablet is a program. A screen is a part you can touch."),
        ("Sam wants to find a program. Which one is a program?", "A camera app on a phone", ["A keyboard", "A paper book"], "An app is a program. A keyboard is a part you can touch."),
        ("Mia wants to find a program. Which one is a program?", "A music app", ["A pair of headphones", "A drum"], "An app is a program. Headphones are a part you can touch."),
        ("Ben wants to find a program. Which one is a program?", "A video call app", ["A phone's screen", "A letter in an envelope"], "An app is a program. A screen is a part you can touch."),
        ("Ana wants to find a program. Which one is a program?", "A reading app that shows a story", ["A touchpad", "A spoon"], "An app is a program. A touchpad is a part you can touch."),
        ("Ana looks at three things. Which one is not a program?", "A laptop's keyboard", ["A painting app", "A puzzle game on a phone"], "A keyboard is a part you can touch. Apps and games are programs."),
        ("Leo looks at three things. Which one is not a program?", "A wooden block", ["A photo app", "A piano app on a tablet"], "A block has no instructions for a computer. Apps are programs."),
        ("Tam looks at three things. Which one is not a program?", "A screen", ["A timer app", "A story app"], "A screen is a part you can touch. Apps are programs."),
        ("Sam looks at three things. Which one is not a program?", "A mouse", ["A counting app", "A maze game"], "A mouse is a part you can touch. Apps and games are programs."),
        ("Mia looks at three things. Which one is not a program?", "A paintbrush", ["A drawing app on a tablet", "A video call app"], "A paintbrush has no instructions for a computer. Apps are programs."),
        ("Ben looks at three things. Which one is not a program?", "A pair of headphones", ["A song app", "A game on a laptop"], "Headphones are a part you can touch. Apps and games are programs.")]
for n, ((prompt, right, wrongs, why), place) in enumerate(zip(PROG, places(len(PROG), 3, 342)), 1):
    ask(f'c-prog-{n}', prompt, right, wrongs if n % 2 else wrongs[::-1], place, why, 'pool:program-or-not')

# About programs: instructions, made by people, followed by the computer, for a job.
IDEAS = [("What is a program made of?", "Instructions", ["Glass and metal", "Paper"], "A program is a set of instructions."),
         ("Who wrote the instructions in a game on a tablet?", "People who make programs", ["The tablet wrote them itself", "The game wrote them"], "People make programs."),
         ("Why does a camera app take a photo when you tap the button?", "Its instructions say to", ["The phone feels like it", "The button is round"], "The computer follows the instructions in the program."),
         ("A game adds two points when it should add one. What is wrong?", "A mistake in the instructions", ["The tablet is in a very bad mood today", "The screen is much too clean to work"], "When a program does the wrong thing, there is a mistake in its instructions."),
         ("A game adds two points when it should add one. What can the people who made it do?", "Find the mistake in the instructions and fix it", ["Shout at the tablet", "Wait for the tablet to learn"], "People find the mistake and fix the instructions."),
         ("How is making a program like the steps you made up for a grown-up?", "You think of the job, make steps and test them", ["You need a sandwich", "You have to be a robot"], "A person thinks about the job, writes the instructions and tests them."),
         ("Can you hold a program in your hand, the way you hold a mouse?", "No. A program is instructions", ["Yes. It is under the keyboard keys", "Yes. It is the same as the screen"], "A program is a set of instructions, not a part you can touch."),
         ("What does a drawing app show a tablet how to do?", "Make lines where you move your finger", ["Take photos of your dog and your cat in the yard", "Play songs when you clap"], "A drawing app makes lines where you move your finger."),
         ("Does a computer think up its own job?", "No. It follows its instructions", ["Yes. It picks what is the most fun", "Yes. It does every single morning"], "A computer does what its instructions say."),
         ("Pip wants the red button to turn on the fan. What does Pip do?", "Write a new instruction for the red button", ["Press the red button harder", "Tell the fan a story"], "People make the instructions. Pip writes a new one.")]
for n, ((prompt, right, wrongs, why), place) in enumerate(zip(IDEAS, places(len(IDEAS), 3, 343)), 1):
    ask(f'c-idea-{n}', prompt, right, wrongs if n % 2 else wrongs[::-1], place, why, 'pool:about-programs')
L.check({"what-the-program-says": 3, "program-or-not": 3, "about-programs": 2}, {"what-the-program-says": 1, "program-or-not": 2, "about-programs": 1},
        ['what-the-program-says', 'program-or-not', 'about-programs'])

NOTES = {
    "estimatedTimeMinutes": "20 minutes, in one or two short sittings",
    "howToIntroduce": [
        "Read every part of this lesson aloud. Your child is not expected to read it alone.",
        "The standard asks children to discuss how a computer program is a set of instructions made by people to show a computer how to complete a task. The word to listen for is \"discuss\": the talk in \"Apply and explain\" is where that happens.",
        "This lesson builds on the last one, where your child made up steps and you followed them exactly. Say so: \"You wrote a program for me.\"",
        "No device is needed. If you do open an app together to look at it, your child asks you first, as in every lesson.",
        "The four ideas are on the chart: a program is instructions; people make them; the computer follows them; they show the computer how to do a job.",
        "The lesson sorts three kinds of things: programs (games and apps), parts you can touch (screen, keyboard, mouse, headphones, touchpad) and things that are not for a computer (a crayon, a ball). Your child met the parts in Map 1.",
        "The lesson says a computer follows its instructions and does not think up its own job. That is the right picture for the games and apps in this lesson. If your child asks about a talking helper or a chatbot, a fair answer is: people made that program too.",
        "The app keeps what is typed in \"Apply and explain\" and does not mark it. Tick each line of the answer key as you hear it.",
    ],
    "commonMisconceptions": [
        {"misconception": "Thinking the computer decides what to do by itself.", "coachingPrompt": "Who wrote the steps it is following?"},
        {"misconception": "Thinking a program is a part of the computer, like the screen.", "coachingPrompt": "Can you pick it up? The screen shows the program. The program is the instructions."},
        {"misconception": "Thinking a game that goes wrong is being naughty.", "coachingPrompt": "It is following its instructions. Where could the mistake in the instructions be?"},
        {"misconception": "Thinking programs just appear, and nobody makes them.", "coachingPrompt": "A person thought about the job and wrote each step. Could you write one step?"},
    ],
    "checkCoverage": [
        "Each mastery check has 8 questions. Your child passes with no more than 2 wrong. Read each question and its choices aloud.",
        "Three questions give a program's instructions and ask what the computer does.",
        "Three questions ask which of three things is a program, or which is not.",
        "Two questions ask about programs: what they are made of, who makes them, and who fixes them.",
        "The check shows that your child can choose answers about programs. It cannot hear your child discuss them. Listen for that in \"Apply and explain\".",
    ],
}

if __name__ == '__main__':
    print(L.write(sys.argv[1], NOTES, None))
