"""Kindergarten Computer Science M1-L01, SC.K.CO.1.1: python3 l01.py <candidate root>."""
import sys
from gkcs import Lesson, places, put

L = Lesson(1, 1, "Sprocket Lab Parts: Screen, Keyboard, Mouse and More",
           {"skill": 'gk.computer-science.co.device_components', "standard": 'SC.K.CO.1.1', "prerequisites": []})

L.text('goal', 'g-world', "Beeper the robot works in Sprocket Lab. The lab has three computers. One has a big box and stays at the desk. One folds shut like a book. One is a flat piece that Beeper holds in two hands. Beeper wants to know the name of every part, and what each part is for.")
L.text('goal', 'g-goal', "Goal: I can name the parts of a computer, and tell a laptop from a desktop computer.")
L.items('goal', 'g-before', ["Ask a grown-up before you touch a computer, a tablet or a phone. Do this every time.", "If you can, sit by a real computer with a grown-up. It can stay turned off.", "A grown-up reads this lesson aloud with you."])
L.word('g-word1', 'Screen', "The flat part that shows pictures and words.")
L.word('g-word2', 'Keyboard', "The rows of buttons with letters and numbers on them.")
L.word('g-word3', 'Mouse', "A small part you slide with your hand to move the little arrow.")
L.word('g-word4', 'Laptop', "A computer that folds shut, with its screen and its keys built into one piece.")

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
L.text('teach', 't-idea5', "5. The lab's desktop computer stays at the desk. The computer is a big box. Its screen stands by itself. Its keyboard and its mouse are separate pieces too. It does not fold, and it must stay plugged into the wall.")
L.text('teach', 't-idea6', "6. The lab's laptop is one piece that folds shut like a book. The screen is built into the top half. The keys and the touchpad are built into the bottom half. It is easy to carry. A battery inside gives it power when it is not plugged in.")
L.text('teach', 't-idea7', "7. The lab's tablet is one flat piece. It has no rows of keys built in. You touch its screen with a finger. To write, you touch letters that show up on the screen.")
L.text('teach', 't-idea8', "8. All three are computers, with many of the same parts put together in different ways. Not every computer looks like the lab's three. A laptop can have an extra keyboard plugged in. A tablet can have a keyboard clipped on. If you are not sure which kind a computer is, ask a grown-up.")

L.text('worked', 'w1-intro', "Worked Example 1: Beeper slides a small part on the desk with one hand. The little arrow moves. Which part is Beeper using?")
L.step('w1-s1', "Beeper holds it in a hand and slides it on the desk.")
L.step('w1-s2', "It moves the little arrow. It is the mouse.")
L.text('worked', 'w2-intro', "Worked Example 2: Ana opens the lid of one of the lab's computers. The screen is built into the top half, and the keys are built into the bottom half. Which one of the lab's computers is it?")
L.step('w2-s1', "It is one piece, and it opens and shuts.")
L.step('w2-s2', "The screen and the keys are built into the same piece. It is the laptop.")
L.text('worked', 'w3-intro', "Worked Example 3: One of the lab's computers has a big box under the desk. Its screen stands by itself on the desk. Which one of the lab's computers is it?")
L.step('w3-s1', "The big box is the computer. The screen is a separate piece.")
L.step('w3-s2', "It does not fold. It is the desktop computer.")

PART = {'screen': "The screen", 'keyboard': "The keyboard", 'mouse': "The mouse", 'touchpad': "The touchpad", 'speakers': "The speakers", 'headphones': "The headphones"}
KIND = {'laptop': "A laptop", 'desktop': "A desktop computer", 'tablet': "A tablet"}


def part(id, prompt, right, others, place, why, where, **more):
    L.one(id, prompt, put(PART[right], [PART[o] for o in others], place), place, why, where, **more)


def kind(id, story, right, others, place, why, where, **more):
    L.one(id, f"{story} Which one of the lab's computers is it?", put(KIND[right], [KIND[o] for o in others], place), place, why, where, **more)


def tell(id, prompt, right, wrongs, place, why, where, **more):
    L.one(id, prompt, put(right, wrongs, place), place, why, where, **more)


part('gp1', "Beeper wants to hear a song without bothering Ana. Which part should Beeper use?", 'headphones', ['speakers', 'keyboard'], 2,
     "Headphones play sounds for just your ears, so Ana does not hear the song.", 'guided', hint="Which part goes on your ears?")
kind('gp2', "Ana shuts this computer like a book. Its keys are built in under its screen.", 'laptop', ['tablet', 'desktop'], 3,
     "The laptop is one piece that folds shut, with its screen and keys built in.", 'guided', hint="Which computer opens and shuts?")
tell('gp3', "Beeper clicks the mouse. What does a mouse help you do?", "Move the little arrow", ["Hear a song", "Take a picture"], 1,
     "You slide a mouse to move the little arrow, and press it to click.", 'guided', hint="Look at the chart. Find the mouse.")

part('ip1', "Ana wants to write her name on the computer. Which part does she need?", 'keyboard', ['speakers', 'headphones'], 1, "You type letters on the keyboard.", 'independent')
part('ip2', "Beeper wants to see a picture of a robot. Which part shows it?", 'screen', ['mouse', 'speakers'], 3, "The screen shows pictures and words.", 'independent')
part('ip3', "Ana wants the whole family to hear a song. Which part plays it out loud?", 'speakers', ['screen', 'touchpad'], 2, "Speakers play sounds for the whole room.", 'independent')
part('ip4', "Beeper uses a laptop without a mouse. Which part moves the little arrow?", 'touchpad', ['headphones', 'speakers'], 1, "A touchpad does the same job as a mouse. Slide a finger on it to move the little arrow.", 'independent')
kind('ip5', "This computer is a big box that stays at the desk. Its screen stands by itself.", 'desktop', ['laptop', 'tablet'], 2, "The desktop computer is a big box with a screen that stands by itself. It stays at the desk.", 'independent')
kind('ip6', "This computer is one flat piece. It has no keys built in. You touch the screen to use it.", 'tablet', ['desktop', 'laptop'], 3, "The tablet is one flat piece with no keys built in. You touch its screen.", 'independent')
tell('ip7', "What gives a laptop power when it is not plugged in?", "A battery", ["A mouse", "A screen"], 2, "A battery inside a laptop gives it power when it is not plugged in.", 'independent')
tell('ip8', "How is the lab's laptop different from the lab's desktop computer?", "The laptop folds shut and is easy to carry", ["The laptop has no screen at all", "The laptop cannot play any sounds"], 3,
     "The laptop is one piece that folds shut, so it is easy to carry. The desktop computer is a big box that stays at the desk.", 'independent')

L.written('ae1', "Work with a grown-up. Ask first: \"May I look at the computer?\" Look at a real laptop, desktop computer or tablet. It can stay turned off. Point to each part you can find and say its name. Tell what each part is for. Then tell which kind it is, and how you know. If you only have a phone, or no computer at all, use a picture of a laptop or a desktop computer: a grown-up can find one in a leaflet or draw one, and you point to the parts in the picture. On a screen, a grown-up may type for you. On the printed page, you may draw the computer and a grown-up may write your words.",
          ["Asks a grown-up before touching the device.", "Points to and names at least three parts, such as the screen, the keyboard, and the mouse or touchpad, on the real device or in the picture.",
           "Tells what at least two of those parts are for.", "Says which kind of computer it is and gives a reason that fits what is in front of them, such as \"it folds and the keys are built in\" or \"the computer is a big box\".",
           "If the device is a mix, such as a tablet with a clip-on keyboard, saying so with your help counts."],
          "I asked first. This is the screen. It shows pictures. This is the keyboard. It is for typing. This flat square is the touchpad. It is a laptop, because it folds shut and the keys are built in.", 'apply')
L.written('ext1', "Go on a parts hunt with a grown-up. Find a different kind of computer from the one you looked at. It can be at home, at a library, in a shop, or in a picture. Tell a grown-up one part that both have. Tell one thing that is different. On a screen, a grown-up may type for you. On the printed page, you may draw and a grown-up may write your words.",
          ["Finds a second device of a different kind, real or in a picture.", "Names one part both devices have.", "Tells one real difference, such as folding, separate pieces, a touch screen or size."],
          "The library computer is a desktop. Ours is a laptop. Both have a screen and a keyboard. The library one has a mouse and does not fold.", 'extension')

# What someone does with a part, without its name; the child names the part. Each of the six parts is right twice and
# is a wrong choice four times.
PARTS = [("Beeper looks at the flat part where the pictures and words show up. Which part is Beeper looking at?", 'screen', ['keyboard', 'speakers'], "The screen shows pictures and words."),
         ("Ana's game shows a red rocket. Ana points to the part of the computer where the rocket shows. Which part is Ana pointing to?", 'screen', ['mouse', 'headphones'], "The screen shows pictures and words."),
         ("Beeper pushes the buttons with letters on them to write a name. Which part is Beeper using?", 'keyboard', ['mouse', 'touchpad'], "The buttons with letters are the keys of the keyboard."),
         ("On the lab's desktop computer, Ana presses a raised key with a 5 on it. The key goes down under her finger. Which part is Ana using?", 'keyboard', ['screen', 'headphones'], "The raised keys that go down when you press them are on the keyboard."),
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

# One of the lab's three computers is described without its name. Each is right four times; all three are always
# offered. Each story gives a feature that only that computer has in this lesson: a separate big box and a screen that
# stands by itself (desktop), folding with built-in keys (laptop), one flat piece with no built-in keys (tablet). An
# extra keyboard on a cable is not used as a clue, since a laptop can have one too (Chad, room #3761).
KINDS = [("Ana closes this computer like a book. Its screen folds down onto its own keys.", 'laptop', "The laptop folds shut. Its screen and keys are built into one piece."),
         ("This computer has a big box that stays under the desk. Its screen stands by itself on the desk.", 'desktop', "The desktop computer is a big box with a screen that stands by itself."),
         ("This computer is one flat piece with no keys built in. Beeper taps its screen with a finger.", 'tablet', "The tablet is one flat piece with no keys built in. You touch its screen."),
         ("This computer is one piece that opens up. Its keys and its screen are built into the same piece.", 'laptop', "The laptop is one piece. Its screen and keys are built in."),
         ("This computer's screen stands by itself. Cables join the screen to a big box, and the big box is the computer.", 'desktop', "The desktop computer is a big box, joined by cables to a screen that stands by itself."),
         ("Ana holds this computer in two hands. It does not open. The front is all screen, and she slides a finger across it to turn a page.", 'tablet', "The tablet is one flat piece. You touch its screen."),
         ("Ana carries this computer to the couch. She lifts the lid and types on the keys built in under the screen.", 'laptop', "The laptop is easy to carry. It has a lid that opens, with keys built in under the screen."),
         ("This computer does not fold. It has a big box, a screen that stands by itself, a keyboard and a mouse.", 'desktop', "The desktop computer is a big box with separate pieces. It does not fold."),
         ("This computer has no lid to open and no keys built in. Beeper draws on its screen with one finger.", 'tablet', "The tablet has no lid and no keys built in. You touch its screen."),
         ("This computer folds shut. Its screen is built into the top half. Its keys and its touchpad are built into the bottom half.", 'laptop', "The laptop has the screen built into the top half and the keys and touchpad built into the bottom half."),
         ("Beeper cannot pick this computer up in one piece. Its big box, its screen, its keyboard and its mouse are four separate pieces.", 'desktop', "The desktop computer is a big box, a screen, a keyboard and a mouse: four separate pieces."),
         ("This computer is thin and flat, like a clipboard, and it does not open. To write, Ana touches letters that show up on its screen.", 'tablet', "The tablet is thin and flat with no keys built in. The letters show up on the screen for you to touch.")]
ORDERS = {'laptop': ['desktop', 'tablet'], 'desktop': ['tablet', 'laptop'], 'tablet': ['laptop', 'desktop']}
for n, ((story, right, why), place) in enumerate(zip(KINDS, places(len(KINDS), 3, 112)), 1):
    others = ORDERS[right]
    kind(f'c-kind-{n}', story, right, others if n % 2 else others[::-1], place, why, 'pool:which-kind-of-computer')

# The part is named; the child tells its job. Each job is right once and is a wrong choice twice. A mouse's job and a
# touchpad's job are never offered together, and neither are a speaker's and headphones'.
JOB = {'screen': "Showing pictures and words", 'keyboard': "Typing letters and numbers", 'mouse': "Moving the little arrow when you slide it", 'touchpad': "Moving the little arrow under your finger",
       'speakers': "Playing sounds for the whole room", 'headphones': "Playing sounds for just your ears", 'camera': "Taking pictures and video", 'microphone': "Picking up your voice",
       'battery': "Giving power with no plug", 'cables': "Joining the pieces together"}
JOBS = [("The screen of the lab's desktop computer is not a touch screen. What is that screen for?", 'screen', ['keyboard', 'microphone'], "The desktop computer's screen shows pictures and words. It is not a touch screen, so nobody types on it."),
        ("What is a keyboard for?", 'keyboard', ['speakers', 'camera'], "A keyboard is for typing letters and numbers."),
        ("What is a mouse for?", 'mouse', ['headphones', 'battery'], "You slide a mouse to move the little arrow."),
        ("What is the touchpad on a laptop for?", 'touchpad', ['screen', 'cables'], "You slide a finger on a touchpad to move the little arrow."),
        ("What are speakers for?", 'speakers', ['keyboard', 'camera'], "Speakers play sounds for the whole room."),
        ("What are headphones for?", 'headphones', ['screen', 'battery'], "Headphones play sounds for just your ears."),
        ("What is the camera on a computer for?", 'camera', ['mouse', 'cables'], "The camera takes pictures and video."),
        ("What is the microphone on a computer for?", 'microphone', ['touchpad', 'speakers'], "The microphone picks up your voice."),
        ("What is the battery in a laptop for?", 'battery', ['headphones', 'microphone'], "The battery gives a laptop power when it is not plugged in."),
        ("What are the cables on the lab's desktop computer for?", 'cables', ['mouse', 'touchpad'], "Cables join the pieces of the desktop computer together.")]
for n, ((prompt, right, others, why), place) in enumerate(zip(JOBS, places(len(JOBS), 3, 113)), 1):
    tell(f'c-job-{n}', prompt, JOB[right], [JOB[o] for o in (others if n % 2 else others[::-1])], place, why, 'pool:what-is-it-for')
L.check({"which-part": 3, "which-kind-of-computer": 3, "what-is-it-for": 2}, {"which-part": 2, "which-kind-of-computer": 1, "what-is-it-for": 1},
        ['which-part', 'which-kind-of-computer', 'what-is-it-for'])

NOTES = {
    "estimatedTimeMinutes": "20 minutes, in one or two short sittings, with about 5 minutes beside a real device",
    "howToIntroduce": [
        "Read every part of this lesson aloud. Your child is not expected to read it alone.",
        "Start a habit today: your child asks you before touching a computer, a tablet or a phone, every time, whether or not it is online. Say yes out loud, so the asking and the answer are both heard. A later lesson teaches the reason.",
        "Sit beside a real laptop, desktop computer or tablet if you have one. It can stay turned off: this lesson is about the parts, not about using them. A phone alone does not show enough parts. If that is all you have, or you have no device, use a library computer, or a picture of a laptop or a desktop computer from a shop leaflet, or draw one, and let your child point to the parts in the picture.",
        "Point and name: screen, keyboard, mouse or touchpad, speakers, headphones, camera, microphone. Let your child touch each part gently as they say its name.",
        "The \"little arrow\" is the pointer on the screen. If the device is on, let your child slide the mouse or a finger on the touchpad and watch the arrow move.",
        "The lesson compares the three computers in Beeper's lab: a desktop that is a big box with a screen that stands by itself, a laptop that folds with its keys built in, and a tablet that is one flat piece with no keys built in. For your own computer ask, \"Does it fold? Are the keys built in? Is the computer a separate box?\"",
        "Many real computers do not fit neatly, and the lesson says so in step 8: a desktop with the computer built into the screen, a laptop with an extra keyboard or mouse plugged in, a tablet with a clip-on keyboard, a laptop with a touch screen. If yours is one of these, say so, and talk about which parts it has. An extra keyboard on a cable does not make a laptop a desktop.",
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
        "Three questions describe one of the three computers in Beeper's lab and ask which it is: the laptop, the desktop computer or the tablet.",
        "Two questions name a part and ask what it is for.",
        "The check shows that your child knows the names and jobs of the parts. It cannot see your child find the parts on a real device. That is for you to see in \"Apply and explain\".",
    ],
}

if __name__ == '__main__':
    print(L.write(sys.argv[1], NOTES, None))
