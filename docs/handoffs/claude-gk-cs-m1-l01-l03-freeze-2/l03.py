"""Kindergarten Computer Science M1-L03, SC.K.CO.1.6: python3 l03.py <candidate root>."""
import sys
from gkcs import Lesson, places, put

L = Lesson(1, 3, "Little Pictures, Big Meanings: What Icons Tell Us",
           {"skill": 'gk.computer-science.co.universal_icons', "standard": 'SC.K.CO.1.6', "prerequisites": ['SC.K.CO.1.1']})

L.text('goal', 'g-world', "Beeper the robot looks at the screen in Sprocket Lab. There are no words on the buttons, only little pictures: a house, a printer, a trash can. Beeper cannot read yet. Can Beeper still tell what each button does?")
L.text('goal', 'g-goal', "Goal: I can tell what an icon means, and pick the icon for a job.")
L.items('goal', 'g-before', ["You know the parts of a computer, such as the screen.", "Ask a grown-up before you touch a computer, a tablet or a phone.", "A grown-up reads this lesson aloud with you."])
L.word('g-word1', 'Icon', "A little picture that stands for something.")
L.word('g-word2', 'Tool', "Something that helps you do a job.")
L.word('g-word3', 'Information', "Something you can find out or know.")
L.word('g-word4', 'Home page', "The page where you start.")

L.text('teach', 't-head', "Icons and What They Mean")
L.items('teach', 't-chart', [
    "A house: go to the home page.",
    "A magnifying glass: search for something.",
    "A trash can: throw it away.",
    "A printer: print it on paper.",
    "A triangle pointing right: play it.",
    "Two bars side by side: pause it. It waits for you.",
    "An X: close it.",
    "An arrow pointing left: go back.",
    "A speaker: change the sound.",
    "A question mark: get help.",
    "A camera: take a picture.",
    "An envelope: open the mail.",
])
L.text('teach', 't-idea1', "1. An icon is a little picture that stands for something. You do not have to read words to know what it means.")
L.text('teach', 't-idea2', "2. Many icons stand for tools. A tool icon does a job when you press it. Press the printer, and your picture prints on paper. Press the trash can, and the thing is thrown away.")
L.text('teach', 't-idea3', "3. Some icons give information. They tell you something. A battery that looks almost empty tells you the power is low. A speaker with a line across it tells you the sound is off. A lock tells you it is locked.")
L.text('teach', 't-idea4', "4. An icon often looks like a real thing. A magnifying glass is a round glass with a handle. It helps you look closely. So it stands for searching.")
L.text('teach', 't-idea5', "5. An icon is a picture, not the real thing. The trash can on the screen is not a real trash can. It stands for throwing away.")
L.text('teach', 't-idea6', "6. Many icons are used in the same way on lots of computers, tablets and phones. A house very often means home page. So an icon you have learned helps you in new places. But it is not a promise. On a music player, a triangle pointing right means play. Next to a list, a small triangle can mean \"show more\".")
L.text('teach', 't-idea7', "7. Icons are on other things too. On a remote control or a music player, look for the play triangle next to the two pause bars.")
L.text('teach', 't-idea8', "8. If you do not know an icon, do not guess and press. Ask a grown-up what it means.")

L.text('worked', 'w1-intro', "Worked Example 1: Beeper sees an icon of a printer. What does it mean?")
L.step('w1-s1', "A printer puts pictures and words on paper.")
L.step('w1-s2', "The icon means: print it on paper.")
L.text('worked', 'w2-intro', "Worked Example 2: Ana went to the wrong page. She wants to go back. Which icon should she press: the arrow pointing left, or the camera?")
L.step('w2-s1', "The camera takes a picture. That is not what Ana wants.")
L.step('w2-s2', "The arrow pointing left means go back. Ana presses the arrow.")
L.text('worked', 'w3-intro', "Worked Example 3: A little battery in the corner of the screen looks almost empty. Is it a tool to press, or information?")
L.step('w3-s1', "The battery icon does not do a job. It tells you something.")
L.step('w3-s2', "It is information: the power is low. Tell a grown-up.")

ICONS = ['house', 'search', 'trash', 'printer', 'play', 'pause', 'close', 'back', 'sound', 'help', 'camera', 'mail']
SHOWS = {'house': "a little house", 'search': "a magnifying glass", 'trash': "a trash can", 'printer': "a printer", 'play': "a triangle pointing right", 'pause': "two bars side by side",
         'close': "an X", 'back': "an arrow pointing left", 'sound': "a speaker", 'help': "a question mark", 'camera': "a camera", 'mail': "an envelope"}
NAME = {'house': "The house", 'search': "The magnifying glass", 'trash': "The trash can", 'printer': "The printer", 'play': "The triangle pointing right", 'pause': "The two bars",
        'close': "The X", 'back': "The arrow pointing left", 'sound': "The speaker", 'help': "The question mark", 'camera': "The camera", 'mail': "The envelope"}
MEANS = {'house': "Go to the home page", 'search': "Search for something", 'trash': "Throw it away", 'printer': "Print it on paper", 'play': "Play it", 'pause': "Pause it",
         'close': "Close it", 'back': "Go back", 'sound': "Change the sound", 'help': "Get help", 'camera': "Take a picture", 'mail': "Open the mail"}
WHY = {'house': "A house stands for the home page, where you start.", 'search': "A magnifying glass helps you look closely, so it stands for searching.", 'trash': "A trash can stands for throwing something away.",
       'printer': "A printer stands for printing on paper.", 'play': "A triangle pointing right means play.", 'pause': "Two bars side by side mean pause. It waits for you.",
       'close': "An X means close it.", 'back': "An arrow pointing left means go back.", 'sound': "A speaker stands for the sound.", 'help': "A question mark means help.",
       'camera': "A camera stands for taking a picture.", 'mail': "An envelope stands for mail."}


def means(id, prompt, right, others, place, where, **more):
    L.one(id, prompt, put(MEANS[right], [MEANS[o] for o in others], place), place, WHY[right], where, **more)


def icon(id, prompt, right, others, place, where, **more):
    L.one(id, prompt, put(NAME[right], [NAME[o] for o in others], place), place, WHY[right], where, **more)


def tell(id, prompt, right, wrongs, place, why, where, **more):
    L.one(id, prompt, put(right, wrongs, place), place, why, where, **more)


means('gp1', "Beeper sees an icon of a trash can. What does the icon mean?", 'trash', ['printer', 'play'], 2, 'guided', hint="What do you do with a trash can?")
icon('gp2', "Ana wants to take a picture of her cat. Which icon should she press?", 'camera', ['mail', 'house'], 1, 'guided', hint="Which real thing takes pictures?")
tell('gp3', "A speaker icon has a line across it. What does it tell you?", "The sound is off", ["The power is low", "The page is printing"], 3,
     "A speaker with a line across it tells you the sound is off.", 'guided', hint="A line across a picture often means \"no\" or \"off\".")

means('ip1', "Ana sees an icon of an envelope. What does the icon mean?", 'mail', ['pause', 'back'], 3, 'independent')
means('ip2', "Beeper sees an icon of a question mark. What does the icon mean?", 'help', ['close', 'camera'], 1, 'independent')
means('ip3', "Ana sees an icon of a little house. What does the icon mean?", 'house', ['sound', 'trash'], 2, 'independent')
icon('ip4', "Beeper wants to find a song about trains. Which icon is for searching?", 'search', ['printer', 'close'], 2, 'independent')
icon('ip5', "Ana wants the song to start. Which icon should she press?", 'play', ['back', 'help'], 3, 'independent')
icon('ip6', "Beeper is done with a game. Which icon closes it?", 'close', ['sound', 'search'], 1, 'independent')
tell('ip7', "What is an icon?", "A little picture that stands for something", ["A long story with many words", "A part that plays loud sounds"], 2, "An icon is a little picture that stands for something.", 'independent')
tell('ip8', "You see an icon you do not know. What should you do?", "Ask a grown-up what it means", ["Press it five times", "Turn the computer upside down"], 1,
     "If you do not know an icon, do not guess and press. Ask a grown-up.", 'independent')

L.written('ae1', "Go on an icon hunt with a grown-up. Use real icons on a device or a remote control, or icons a grown-up draws. You do not need to press anything. First, practise: point to an icon and say what you think it means. A grown-up tells you what it really means there. Then comes the check. A grown-up points to three of the icons again, in a new order. Say what each one means. For one, say if it is a tool to press or a sign that tells you something. On a screen, a grown-up may type for you. On the printed page, you may draw the icons and a grown-up may write your words.",
          ["Asks a grown-up before touching a device. No icon needs to be pressed.", "Practice: guesses, and hears from you what each icon really means on that device or drawing. Guesses are not marked.",
           "Check: when you point again in a new order, says the right meaning of three icons, looking at the real or hand-drawn pictures. A guess that is sensible but wrong does not count yet: tell the meaning again and come back to that icon later.",
           "For at least one icon, says correctly whether it is a tool that does a job when pressed, or a sign that only tells you something, such as a battery or a lock."],
          "I found a triangle on the remote. It means play. It is a tool, because it does a job when you press it. I found a house on the tablet. It means home page. I found a little battery. It tells you how much power is left.", 'apply')
L.written('ext1', "Make your own icon. Think of a job at home, such as \"feed the cat\" or \"time to brush teeth\". Draw one little picture for it, with no words. Show it to a grown-up. Can the grown-up guess what it means? If not, what could you change? On a screen, a grown-up may type what you say about your icon. On the printed page, draw it.",
          ["Draws one simple picture with no words.", "The picture has something to do with the job it stands for.", "Shows it to a grown-up and hears the guess.", "Says one thing to keep or change so the meaning is clearer."],
          "I drew a bowl with a fish in it for \"feed the cat\". My mom guessed \"eat dinner\". I will add cat ears on the bowl.", 'extension')

# The picture is told; the child says what it means. Each of the twelve meanings is right once and wrong twice.
for n, (key, place) in enumerate(zip(ICONS, places(12, 3, 131)), 1):
    others = [ICONS[(n - 1 + 5) % 12], ICONS[(n - 1 + 8) % 12]]
    means(f'c-means-{n}', f"An icon shows {SHOWS[key]}. What does it mean?", key, others if n % 2 else others[::-1], place, 'pool:what-the-icon-means')

# A wish is told; the child picks the icon. Each of the twelve icons is right once and wrong twice.
WISH = {'house': "Beeper is lost in a game and wants to go to the home page.", 'search': "Ana wants to search for a video about frogs.", 'trash': "Beeper made a drawing by mistake and wants to throw it away.",
        'printer': "Ana wants her drawing to come out on paper.", 'play': "Beeper wants the song to start playing.", 'pause': "Ana's dad calls her. She wants the video to wait for her.",
        'close': "Beeper is done with the counting game and wants to close it.", 'back': "Ana went to the wrong page and wants to go back one page.", 'sound': "The song is too loud. Beeper wants to change the sound.",
        'help': "Ana does not know what to do next and wants help.", 'camera': "Beeper wants to take a picture of a gear.", 'mail': "Ana's mom wants to read her mail."}
for n, (key, place) in enumerate(zip(ICONS, places(12, 3, 132)), 1):
    others = [ICONS[(n - 1 + 4) % 12], ICONS[(n - 1 + 9) % 12]]
    icon(f'c-icon-{n}', f"{WISH[key]} Which icon is for that?", key, others if n % 2 else others[::-1], place, 'pool:which-icon-for-the-job')

# What icons are, icons that give information, and what to do with an icon you do not know.
IDEAS = [("A little battery on the screen looks almost empty. What does it tell you?", "The power is low", ["The sound is off", "The page is locked"], "A battery that looks almost empty tells you the power is low."),
         ("A little lock shows next to a game. What does it tell you?", "The game is locked", ["The game is loud", "The game is printing"], "A lock tells you it is locked."),
         ("A speaker icon has a line across it. Beeper hears nothing. What does the icon tell Beeper?", "The sound is turned off", ["The battery is full", "The mail is here"], "A speaker with a line across it tells you the sound is off."),
         ("Ana cannot read the word PRINT yet. How can she find the print button?", "Look for the picture of a printer", ["Press every button she sees", "Look for the biggest button"], "An icon is a picture, so you can find it without reading. The printer icon means print."),
         ("On Ana's tablet, a little house means home page. The library computer shows a little house too. What is the best thing for Ana to think?", "It most likely means home page here too", ["It surely means print on this one", "It cannot mean anything here"], "Many icons are used in the same way on lots of devices, so a house most likely means home page here too. If Ana is not sure, she asks a grown-up."),
         ("The screen shows a trash can icon. What is it?", "A picture that stands for throwing away", ["A real trash can inside the screen", "A place to put real trash"], "An icon is a picture, not the real thing. It stands for throwing away."),
         ("Beeper presses the printer icon, and a page prints. What kind of icon is it?", "A tool: it does a job", ["Information: it only tells you something", "A game: it is only for fun"], "A tool icon does a job when you press it. The printer icon prints."),
         ("A battery icon looks full. Ana presses nothing. She only looks. What does the icon give her?", "Information", ["A tool", "A game"], "The battery icon tells her something, so it gives information."),
         ("Beeper sees an icon of a gear and does not know what it means. What should Beeper do?", "Ask a grown-up", ["Press it and see", "Press all the icons"], "If you do not know an icon, do not guess and press. Ask a grown-up."),
         ("Ana's dad points at the TV remote. Next to the two pause bars, it has a triangle pointing right. What does the triangle mean there?", "Play", ["Print", "Mail"], "Next to the pause bars on a remote control, a triangle pointing right means play.")]
for n, ((prompt, right, wrongs, why), place) in enumerate(zip(IDEAS, places(len(IDEAS), 3, 133)), 1):
    tell(f'c-idea-{n}', prompt, right, wrongs if n % 2 else wrongs[::-1], place, why, 'pool:about-icons')
L.check({"what-the-icon-means": 3, "which-icon-for-the-job": 3, "about-icons": 2}, {"what-the-icon-means": 2, "which-icon-for-the-job": 1, "about-icons": 1},
        ['what-the-icon-means', 'which-icon-for-the-job', 'about-icons'])

NOTES = {
    "estimatedTimeMinutes": "20 minutes, in one or two short sittings, with about 5 minutes hunting for real icons",
    "howToIntroduce": [
        "Read every part of this lesson aloud. Your child is not expected to read it alone.",
        "Keep the habit: your child asks you before touching a computer, a tablet or a phone, and you say yes out loud.",
        "This lesson names icons in words, because the lesson page cannot show them all. Your child needs to see the real pictures. Before the practice questions, show each icon from the chart on a device, a remote control, a music player or a printed leaflet, or draw it: house, magnifying glass, trash can, printer, play triangle, pause bars, X, back arrow, speaker, question mark, camera, envelope.",
        "For each one ask, \"What does this picture look like? So what might it do?\" Let your child guess before you tell.",
        "Say the two kinds out loud: a tool icon does a job when you press it (printer, trash can); an information icon tells you something (battery, lock, sound off). Some icons do both. Do not press this point hard.",
        "Icons differ from one device to another. Your magnifying glass may lean the other way, and your mail icon may be a different color. Meanings can differ too: a triangle on a music player means play, while a small triangle beside a list often opens more lines. Teach the meanings in the chart as the common ones, and tell your child what each icon does on your own device.",
        "Teach the rule in step 8 as a safety rule: an icon your child does not know is not pressed until you have said what it does. Some icons buy things, delete things or go online.",
        "The questions on the screen describe icons in words. Only you can see whether your child knows the real pictures. In \"Apply and explain\", guessing and your correction are practice. For the check, point again to three icons, real or drawn by you, in a new order, and tick a line only when your child gives the right meaning. Nothing needs to be pressed. The app keeps what is typed and does not mark it.",
    ],
    "commonMisconceptions": [
        {"misconception": "Thinking the icon is the real thing, such as a real trash can inside the screen.", "coachingPrompt": "Can you put a banana peel in it? So what is it a picture for?"},
        {"misconception": "Mixing up play and pause.", "coachingPrompt": "The triangle points the way to go. The two bars are like two hands saying wait. Which one is this?"},
        {"misconception": "Thinking an icon must mean exactly the same thing everywhere, or that it means something new every time.", "coachingPrompt": "Let us find the house on the phone and on the computer. Do they do the same thing here? What do we do if we are not sure?"},
        {"misconception": "Pressing an unknown icon to find out what it does.", "coachingPrompt": "Stop. What is our rule for an icon we do not know?"},
    ],
    "checkCoverage": [
        "Each mastery check has 8 questions. Your child passes with no more than 2 wrong. Read each question and its choices aloud.",
        "Three questions say what an icon shows, such as a little house, and ask what it means.",
        "Three questions tell what someone wants to do and ask which icon is for that.",
        "Two questions ask about icons in general: icons that give information, such as a battery or a lock, what a known icon most likely means on another device, and what to do with an icon you do not know.",
        "The check describes icons in words. It cannot show that your child knows the real pictures on sight. That is for you to see in \"Apply and explain\".",
    ],
}

if __name__ == '__main__':
    print(L.write(sys.argv[1], NOTES, None))
