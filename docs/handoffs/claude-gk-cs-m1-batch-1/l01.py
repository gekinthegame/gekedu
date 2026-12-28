"""Kindergarten Computer Science M1-L01, SC.K.CO.1.1: python3 l01.py <candidate root>."""
import sys
from gkcs import Lesson, places, put

L = Lesson(1, 1, "Sprocket Lab Parts: Screen, Keyboard, Mouse and More",
           {"skill": 'gk.computer-science.co.device_components', "standard": 'SC.K.CO.1.1', "prerequisites": []})

L.text('goal', 'g-world', "Beeper the robot works in Sprocket Lab. The lab has two computers. One is big and stays on the desk. One is small and folds shut like a book. Beeper wants to know the name of every part, and what each part is for.")
L.text('goal', 'g-goal', "Goal: I can name the parts of a computer, and tell a laptop from a desktop computer.")
L.items('goal', 'g-before', ["Ask a grown-up before you touch a computer, a tablet or a phone. Do this every time.", "If you can, sit by a real computer with a grown-up. It can stay turned off.", "A grown-up reads this lesson aloud with you."])
L.word('g-word1', 'Screen', "The flat part that shows pictures and words.")
L.word('g-word2', 'Keyboard', "The rows of buttons with letters and numbers on them.")
L.word('g-word3', 'Mouse', "A small part you slide with your hand to move the little arrow.")
L.word('g-word4', 'Laptop', "A small computer that folds shut. You can carry it.")

L.text('teach', 't-head', "The Parts of a Computer")
L.items('teach', 't-chart', [
    "Screen: shows pictures and words.",
    "Keyboard: for typing letters and numbers.",
    "Mouse: slide it to move the little arrow. Press it to click.",
    "Touchpad: a flat square on a laptop. Slide a finger on it to move the little arrow.",
    "Speakers: play sounds for the whole room.",
    "Headphones: play sounds for just your ears.",
    "Camera: takes pictures and video.",
    "Microphone: picks up your voice.",
])
L.text('teach', 't-idea1', "1. A computer has parts. Each part has a name and a job.")
L.text('teach', 't-idea2', "2. You look at the screen. You press the buttons on the keyboard. The buttons are called keys.")
L.text('teach', 't-idea3', "3. A mouse and a touchpad do the same job. Both move the little arrow on the screen. You hold a mouse in your hand. You slide a finger on a touchpad.")
L.text('teach', 't-idea4', "4. Speakers and headphones both play sounds. Speakers are for everyone in the room. Headphones go on your ears, so only you hear.")
L.text('teach', 't-idea5', "5. A desktop computer stays on a desk. Its screen, keyboard and mouse are separate pieces. Cables join the pieces together. It must stay plugged into the wall.")
L.text('teach', 't-idea6', "6. A laptop is one piece. The screen is the top half. The keyboard and the touchpad are the bottom half. It folds shut like a book, so it is easy to carry. A battery inside gives it power when it is not plugged in.")
L.text('teach', 't-idea7', "7. A tablet is one flat piece with no keys. You touch its screen with a finger.")
L.text('teach', 't-idea8', "8. Laptops, desktop computers and tablets are all computers. They have many of the same parts, put together in different ways.")

L.text('worked', 'w1-intro', "Worked Example 1: Beeper slides a small part on the desk with one hand. The little arrow moves. Which part is Beeper using?")
L.step('w1-s1', "Beeper holds it in a hand and slides it on the desk.")
L.step('w1-s2', "It moves the little arrow. It is the mouse.")
L.text('worked', 'w2-intro', "Worked Example 2: Ana's computer is one piece. She opens the lid. The screen is on top and the keyboard is below. Which kind of computer is it?")
L.step('w2-s1', "It is one piece, and it opens and shuts.")
L.step('w2-s2', "The screen and the keyboard are joined. It is a laptop.")
L.text('worked', 'w3-intro', "Worked Example 3: Beeper's computer has a screen that stands by itself. A cable joins it to a keyboard. Which kind of computer is it?")
L.step('w3-s1', "The screen and the keyboard are separate pieces.")
L.step('w3-s2', "Cables join them. It is a desktop computer.")

PART = {'screen': "The screen", 'keyboard': "The keyboard", 'mouse': "The mouse", 'touchpad': "The touchpad", 'speakers': "The speakers", 'headphones': "The headphones"}
KIND = {'laptop': "A laptop", 'desktop': "A desktop computer", 'tablet': "A tablet"}


def part(id, prompt, right, others, place, why, where, **more):
    L.one(id, prompt, put(PART[right], [PART[o] for o in others], place), place, why, where, **more)


def kind(id, story, right, others, place, why, where, **more):
    L.one(id, f"{story} Which kind of computer is it?", put(KIND[right], [KIND[o] for o in others], place), place, why, where, **more)


def tell(id, prompt, right, wrongs, place, why, where, **more):
    L.one(id, prompt, put(right, wrongs, place), place, why, where, **more)


part('gp1', "Beeper wants to hear a song without bothering Ana. Which part should Beeper use?", 'headphones', ['speakers', 'keyboard'], 2,
     "Headphones play sounds for just your ears, so Ana does not hear the song.", 'guided', hint="Which part goes on your ears?")
kind('gp2', "Ana's computer folds shut like a book.", 'laptop', ['tablet', 'desktop'], 3,
     "A laptop is one piece that folds shut.", 'guided', hint="Which computer opens and shuts?")
tell('gp3', "Beeper clicks the mouse. What does a mouse help you do?", "Move the little arrow", ["Hear a song", "Take a picture"], 1,
     "You slide a mouse to move the little arrow, and press it to click.", 'guided', hint="Look at the chart. Find the mouse.")

part('ip1', "Ana wants to write her name on the computer. Which part does she need?", 'keyboard', ['speakers', 'headphones'], 1, "You type letters on the keyboard.", 'independent')
part('ip2', "Beeper wants to see a picture of a robot. Which part shows it?", 'screen', ['mouse', 'speakers'], 3, "The screen shows pictures and words.", 'independent')
part('ip3', "Ana wants the whole family to hear a song. Which part plays it out loud?", 'speakers', ['screen', 'touchpad'], 2, "Speakers play sounds for the whole room.", 'independent')
part('ip4', "Beeper uses a laptop without a mouse. Which part moves the little arrow?", 'touchpad', ['headphones', 'speakers'], 1, "A touchpad does the same job as a mouse. Slide a finger on it to move the little arrow.", 'independent')
kind('ip5', "A computer sits on a desk. Its screen and its keyboard are separate pieces.", 'desktop', ['laptop', 'tablet'], 2, "A desktop computer has separate pieces and stays on a desk.", 'independent')
kind('ip6', "A computer is one flat piece. You touch the screen to use it. It has no keys.", 'tablet', ['desktop', 'laptop'], 3, "A tablet is one flat piece with no keys. You touch its screen.", 'independent')
tell('ip7', "What gives a laptop power when it is not plugged in?", "A battery", ["A mouse", "A screen"], 2, "A battery inside a laptop gives it power when it is not plugged in.", 'independent')
tell('ip8', "How is a laptop different from a desktop computer?", "A laptop folds shut and is easy to carry", ["A laptop has no screen at all", "A laptop cannot play any sounds"], 3,
     "A laptop is one piece that folds shut, so it is easy to carry. A desktop computer stays on a desk.", 'independent')

L.written('ae1', "Work with a grown-up. Ask first: \"May I look at the computer?\" Look at a real computer, tablet or phone. It can stay turned off. Point to each part you can find and say its name. Tell what each part is for. Then tell which kind it is: a laptop, a desktop computer, a tablet or a phone. How do you know? On a screen, a grown-up may type for you. On the printed page, you may draw the computer and a grown-up may write your words.",
          ["Asks a grown-up before touching the device.", "Points to and names at least three parts, such as the screen, the keyboard, and the mouse or touchpad.",
           "Tells what at least two of those parts are for.", "Says which kind of device it is and gives a reason, such as \"it folds\" or \"the keyboard is a separate piece\"."],
          "I asked first. This is the screen. It shows pictures. This is the keyboard. It is for typing. This flat square is the touchpad. It is a laptop, because it folds shut.", 'apply')
L.written('ext1', "Go on a parts hunt with a grown-up. Find a different kind of computer from the one you looked at. It can be at home, at a library, in a shop, or in a picture. Tell a grown-up one part that both have. Tell one thing that is different. On a screen, a grown-up may type for you. On the printed page, you may draw and a grown-up may write your words.",
          ["Finds a second device of a different kind, real or in a picture.", "Names one part both devices have.", "Tells one real difference, such as folding, separate pieces, a touch screen or size."],
          "The library computer is a desktop. Ours is a laptop. Both have a screen and a keyboard. The library one has a mouse and does not fold.", 'extension')

# What someone does with a part, without its name; the child names the part. Each of the six parts is right twice and
# is a wrong choice four times.
PARTS = [("Beeper looks at the flat part where the pictures and words show up. Which part is Beeper looking at?", 'screen', ['keyboard', 'speakers'], "The screen shows pictures and words."),
         ("Ana's game shows a red rocket. Ana points to the part of the computer where the rocket shows. Which part is Ana pointing to?", 'screen', ['mouse', 'headphones'], "The screen shows pictures and words."),
         ("Beeper pushes the buttons with letters on them to write a name. Which part is Beeper using?", 'keyboard', ['mouse', 'touchpad'], "The buttons with letters are the keys of the keyboard."),
         ("Ana presses a button with a 5 on it. The button sits in rows with many other buttons. Which part is Ana using?", 'keyboard', ['screen', 'headphones'], "The rows of buttons with letters and numbers are the keyboard."),
         ("Beeper holds a small part in one hand and slides it on the desk. The little arrow moves too. Which part is Beeper using?", 'mouse', ['keyboard', 'speakers'], "You hold a mouse in your hand and slide it to move the little arrow."),
         ("Ana rests her hand on a small part beside the desktop computer and presses it down. Click! Which part is Ana using?", 'mouse', ['screen', 'headphones'], "A mouse sits beside the computer. You press it to click."),
         ("Beeper slides one finger on a flat square below the keys of a laptop. The little arrow moves. Which part is Beeper using?", 'touchpad', ['keyboard', 'speakers'], "The flat square on a laptop is the touchpad. A finger on it moves the little arrow."),
         ("Ana taps a smooth flat square on the bottom half of her laptop with one finger, to pick a game. Which part is Ana using?", 'touchpad', ['screen', 'headphones'], "The flat square on the bottom half of a laptop is the touchpad."),
         ("Beeper plays a song. The whole room can hear it. The sound comes out of two little boxes beside the computer. Which part is playing the song?", 'speakers', ['touchpad', 'mouse'], "Speakers play sounds for the whole room."),
         ("Ana and three friends sit around one laptop. All four hear the story at once. Which part is playing the story?", 'speakers', ['touchpad', 'screen'], "Everyone hears it, so the sound comes from the speakers."),
         ("Beeper puts a part over both ears. Now only Beeper can hear the song. Which part is Beeper using?", 'headphones', ['speakers', 'keyboard'], "Headphones go on your ears and play sounds for just you."),
         ("The lab is a quiet place. Ana wears a part on her ears, so that her story does not bother anyone. Which part is Ana using?", 'headphones', ['touchpad', 'mouse'], "Headphones play sounds for just your ears, so nobody else is bothered.")]
for n, ((prompt, right, others, why), place) in enumerate(zip(PARTS, places(len(PARTS), 3, 111)), 1):
    part(f'c-part-{n}', prompt, right, others if n % 2 else others[::-1], place, why, 'pool:which-part')

# A computer is described without its name. Each kind is right four times; all three kinds are always offered.
KINDS = [("Ana closes her computer like a book. The screen folds down onto the keyboard.", 'laptop', "A laptop folds shut. Its screen and keyboard are joined."),
         ("Beeper's computer stays on the desk. Its screen, its keyboard and its mouse are three separate pieces.", 'desktop', "A desktop computer has separate pieces and stays on a desk."),
         ("Beeper's computer is one flat piece with no keys. Beeper taps the screen with a finger.", 'tablet', "A tablet is one flat piece with no keys. You touch its screen."),
         ("Beeper's computer is one piece that opens up. The keyboard and the screen are joined together.", 'laptop', "A laptop is one piece. Its screen and keyboard are joined."),
         ("Ana's computer has a screen that stands by itself. Cables join the screen to a keyboard and to a big box.", 'desktop', "A desktop computer has separate pieces joined by cables."),
         ("Ana holds her computer in two hands. The front is all screen. She slides a finger across it to turn a page.", 'tablet', "A tablet is one flat piece. You touch its screen."),
         ("Ana carries her computer to the couch. She lifts the lid and types on the keys under the screen.", 'laptop', "A laptop is easy to carry. It has a lid that opens, with the keys under the screen."),
         ("This computer does not fold. It has a screen, a keyboard, a mouse and a box, all joined by cables.", 'desktop', "A desktop computer has separate pieces joined by cables. It does not fold."),
         ("Beeper's computer has no lid to open and no keys to press. Beeper draws on the screen with one finger.", 'tablet', "A tablet has no lid and no keys. You touch its screen."),
         ("Beeper's computer has a screen on the top half. The bottom half has a keyboard and a touchpad.", 'laptop', "A laptop has the screen on the top half and the keyboard and touchpad on the bottom half."),
         ("Ana picks up the keyboard and moves it far from the screen. A cable still joins it to the computer.", 'desktop', "The keyboard is a separate piece on a cable, so it is a desktop computer."),
         ("Ana's computer is thin and flat, like a clipboard. To write, she touches letters that show up on the screen.", 'tablet', "A tablet is thin and flat with no keys. The letters show up on the screen for you to touch.")]
ORDERS = {'laptop': ['desktop', 'tablet'], 'desktop': ['tablet', 'laptop'], 'tablet': ['laptop', 'desktop']}
for n, ((story, right, why), place) in enumerate(zip(KINDS, places(len(KINDS), 3, 112)), 1):
    others = ORDERS[right]
    kind(f'c-kind-{n}', story, right, others if n % 2 else others[::-1], place, why, 'pool:which-kind-of-computer')

# The part is named; the child tells its job. Each job is right once and is a wrong choice twice. A mouse's job and a
# touchpad's job are never offered together, and neither are a speaker's and headphones'.
JOB = {'screen': "Showing pictures and words", 'keyboard': "Typing letters and numbers", 'mouse': "Moving the little arrow when you slide it", 'touchpad': "Moving the little arrow under your finger",
       'speakers': "Playing sounds for the whole room", 'headphones': "Playing sounds for just your ears", 'camera': "Taking pictures and video", 'microphone': "Picking up your voice",
       'battery': "Giving power with no plug", 'cables': "Joining the pieces together"}
JOBS = [("What is a screen for?", 'screen', ['keyboard', 'microphone'], "A screen shows pictures and words."),
        ("What is a keyboard for?", 'keyboard', ['speakers', 'camera'], "A keyboard is for typing letters and numbers."),
        ("What is a mouse for?", 'mouse', ['headphones', 'battery'], "You slide a mouse to move the little arrow."),
        ("What is the touchpad on a laptop for?", 'touchpad', ['screen', 'cables'], "You slide a finger on a touchpad to move the little arrow."),
        ("What are speakers for?", 'speakers', ['keyboard', 'camera'], "Speakers play sounds for the whole room."),
        ("What are headphones for?", 'headphones', ['screen', 'battery'], "Headphones play sounds for just your ears."),
        ("What is the camera on a computer for?", 'camera', ['mouse', 'cables'], "The camera takes pictures and video."),
        ("What is the microphone on a computer for?", 'microphone', ['touchpad', 'speakers'], "The microphone picks up your voice."),
        ("What is the battery in a laptop for?", 'battery', ['headphones', 'microphone'], "The battery gives a laptop power when it is not plugged in."),
        ("What are the cables on a desktop computer for?", 'cables', ['mouse', 'touchpad'], "Cables join the pieces of a desktop computer together.")]
for n, ((prompt, right, others, why), place) in enumerate(zip(JOBS, places(len(JOBS), 3, 113)), 1):
    tell(f'c-job-{n}', prompt, JOB[right], [JOB[o] for o in (others if n % 2 else others[::-1])], place, why, 'pool:what-is-it-for')
L.check({"which-part": 3, "which-kind-of-computer": 3, "what-is-it-for": 2}, {"which-part": 2, "which-kind-of-computer": 1, "what-is-it-for": 1},
        ['which-part', 'which-kind-of-computer', 'what-is-it-for'])

NOTES = {
    "estimatedTimeMinutes": "20 minutes, in one or two short sittings, with about 5 minutes beside a real device",
    "howToIntroduce": [
        "Read every part of this lesson aloud. Your child is not expected to read it alone.",
        "Start a habit today: your child asks you before touching a computer, a tablet or a phone, every time, whether or not it is online. Say yes out loud, so the asking and the answer are both heard. A later lesson teaches the reason.",
        "Sit beside a real device if you have one. It can stay turned off: this lesson is about the parts, not about using them. If you have no computer at home, a library computer, a phone, or pictures in a shop leaflet all work.",
        "Point and name: screen, keyboard, mouse or touchpad, speakers, headphones, camera, microphone. Let your child touch each part gently as they say its name.",
        "The \"little arrow\" is the pointer on the screen. If the device is on, let your child slide the mouse or a finger on the touchpad and watch the arrow move.",
        "For laptop and desktop, ask, \"Is it one piece, or separate pieces? Does it fold?\" A laptop is one piece that folds. A desktop computer is separate pieces joined by cables, though some cables are replaced by wireless links your child cannot see.",
        "Some computers do not fit neatly: a desktop with the computer built into the screen, a tablet with a clip-on keyboard, a laptop with a touch screen. If yours is one of these, say so, and talk about which parts it has.",
        "The questions on the screen cannot see your child point to real parts. \"Apply and explain\" is where you see it. The app keeps what is typed and does not mark it. Tick each line of the answer key as you see or hear it.",
    ],
    "commonMisconceptions": [
        {"misconception": "Calling the screen \"the computer\" and the other parts extras.", "coachingPrompt": "The screen is one part. What other parts does this computer need so you can type?"},
        {"misconception": "Mixing up the mouse and the touchpad.", "coachingPrompt": "Do you hold it in your hand, or slide a finger on it?"},
        {"misconception": "Thinking a laptop is a different thing from a computer.", "coachingPrompt": "Does it have a screen and a keyboard? Then what is it?"},
        {"misconception": "Mixing up speakers and headphones.", "coachingPrompt": "Who can hear it: everyone in the room, or only you?"},
    ],
    "checkCoverage": [
        "Each mastery check has 8 questions. Your child passes with no more than 2 wrong. Read each question and its choices aloud.",
        "Three questions tell what someone does with a part, without saying its name, and ask which part it is: the screen, the keyboard, the mouse, the touchpad, the speakers or the headphones.",
        "Three questions describe a computer and ask which kind it is: a laptop, a desktop computer or a tablet.",
        "Two questions name a part and ask what it is for.",
        "The check shows that your child knows the names and jobs of the parts. It cannot see your child find the parts on a real device. That is for you to see in \"Apply and explain\".",
    ],
}

if __name__ == '__main__':
    print(L.write(sys.argv[1], NOTES, None))
