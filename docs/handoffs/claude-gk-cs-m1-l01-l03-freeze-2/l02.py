"""Kindergarten Computer Science M1-L02, SC.K.CO.1.2: python3 l02.py <candidate root>."""
import sys
from gkcs import Lesson, places, put

L = Lesson(1, 2, "See It, Hear It, Touch It: Computer Parts and Our Senses",
           {"skill": 'gk.computer-science.co.components_and_senses', "standard": 'SC.K.CO.1.2', "prerequisites": ['SC.K.CO.1.1']})

L.text('goal', 'g-world', "Beeper the robot is playing a counting game in Sprocket Lab. Beeper's eyes watch the screen. Beeper's ears hear a song. Beeper's fingers press the keys. Three parts of the computer, and three ways to sense them!")
L.text('goal', 'g-goal', "Goal: I can tell which sense I use with each part of a computer.")
L.items('goal', 'g-before', ["You know the names of the parts: screen, keyboard, mouse, touchpad, speakers and headphones.", "Ask a grown-up before you touch a computer, a tablet or a phone.", "A grown-up reads this lesson aloud with you."])
L.word('g-word1', 'Senses', "The ways your body finds things out. You see, hear, touch, smell and taste.")
L.word('g-word2', 'Sight', "Seeing with your eyes.")
L.word('g-word3', 'Hearing', "Hearing with your ears.")
L.word('g-word4', 'Touch', "Feeling with your skin, such as your fingers.")

L.text('teach', 't-head', "Computer Parts and Our Senses")
L.items('teach', 't-chart', [
    "Screen: you see it with your eyes. That is sight.",
    "Speakers and headphones: you hear them with your ears. That is hearing.",
    "Keyboard, mouse and touchpad: you feel them with your fingers. That is touch.",
    "Smell and taste: we do not use them with a computer.",
])
L.text('teach', 't-idea1', "1. You have five senses: sight, hearing, touch, smell and taste.")
L.text('teach', 't-idea2', "2. A screen shows pictures and words. You see them with your eyes. You use sight.")
L.text('teach', 't-idea3', "3. Speakers and headphones play sounds. You hear them with your ears. You use hearing.")
L.text('teach', 't-idea4', "4. You press the keys of a keyboard. You slide a mouse. You slide a finger on a touchpad. Your fingers feel these parts. You use touch.")
L.text('teach', 't-idea5', "5. A touch screen is special. You see it with your eyes and you touch it with a finger. You use two senses: sight and touch.")
L.text('teach', 't-idea6', "6. We do not smell or taste a computer. Nothing in a computer is food, and no part goes in your mouth.")
L.text('teach', 't-idea7', "7. Some parts send things to you. A screen sends pictures to your eyes. Speakers send sounds to your ears. Some parts take things from you. A keyboard and a mouse take the moves your fingers make.")
L.text('teach', 't-idea8', "8. People use different senses. A person who cannot see well can have the computer read the words out loud. A person who cannot hear well can read the words on the screen.")

L.text('worked', 'w1-intro', "Worked Example 1: Beeper wears headphones and listens to a story. Which sense is Beeper using with the headphones?")
L.step('w1-s1', "Headphones play sounds.")
L.step('w1-s2', "Beeper hears sounds with ears. The sense is hearing.")
L.text('worked', 'w2-intro', "Worked Example 2: Ana wants to use her sense of touch. Which part can she use: the keyboard or the speakers?")
L.step('w2-s1', "Her fingers press the keys of the keyboard. She feels them.")
L.step('w2-s2', "The speakers are for ears. For touch, she can use the keyboard.")
L.text('worked', 'w3-intro', "Worked Example 3: Beeper taps a picture on a tablet's touch screen. Which two senses is Beeper using?")
L.step('w3-s1', "Beeper sees the picture. That is sight.")
L.step('w3-s2', "Beeper feels the screen with a finger. That is touch. The two senses are sight and touch.")

SENSE = {'sight': "Sight", 'hearing': "Hearing", 'touch': "Touch", 'smell': "Smell", 'taste': "Taste"}
PART = {'screen': "The screen", 'keyboard': "The keyboard", 'mouse': "The mouse", 'touchpad': "The touchpad", 'speakers': "The speakers", 'headphones': "The headphones"}


def sense(id, prompt, right, others, place, why, where, **more):
    L.one(id, prompt, put(SENSE[right], [SENSE[o] for o in others], place), place, why, where, **more)


def part(id, prompt, right, others, place, why, where, **more):
    L.one(id, prompt, put(PART[right], [PART[o] for o in others], place), place, why, where, **more)


def tell(id, prompt, right, wrongs, place, why, where, **more):
    L.one(id, prompt, put(right, wrongs, place), place, why, where, **more)


sense('gp1', "Beeper looks at a picture of a gear on the screen. Which sense is Beeper using?", 'sight', ['hearing', 'taste'], 1,
      "Beeper sees the picture with eyes. That is sight.", 'guided', hint="Which part of the body looks?")
part('gp2', "Ana wants to hear a song. Which part can she use?", 'speakers', ['keyboard', 'mouse'], 3,
     "Speakers play sounds, and you hear them with your ears.", 'guided', hint="Which part plays sounds?")
sense('gp3', "Beeper presses the keys of the keyboard. Which sense is Beeper using with the keys?", 'touch', ['smell', 'hearing'], 2,
      "Beeper's fingers feel the keys. That is touch.", 'guided', hint="What do fingers do?")

sense('ip1', "Ana listens to a counting song from the speakers. Which sense is she using?", 'hearing', ['sight', 'touch'], 2, "She hears the song with her ears. That is hearing.", 'independent')
sense('ip2', "Beeper slides the mouse across the desk. Which sense is Beeper using with the mouse?", 'touch', ['hearing', 'smell'], 3, "Beeper's hand feels the mouse. That is touch.", 'independent')
sense('ip3', "Ana reads the word CAT on the screen. Which sense is she using?", 'sight', ['taste', 'hearing'], 1, "She sees the word with her eyes. That is sight.", 'independent')
part('ip4', "Beeper wants to use the sense of sight. Which part is for sight?", 'screen', ['headphones', 'mouse'], 2, "You see the screen with your eyes.", 'independent')
part('ip5', "Ana wants to use the sense of hearing, and not bother anyone. Which part can she use?", 'headphones', ['keyboard', 'screen'], 1, "Headphones play sounds for just your ears.", 'independent')
part('ip6', "Beeper wants to use the sense of touch. Which part is for touch?", 'touchpad', ['speakers', 'headphones'], 3, "You slide a finger on the touchpad and feel it.", 'independent')
tell('ip7', "Which two senses do you use with a touch screen?", "Sight and touch", ["Smell and taste", "Hearing and taste"], 2, "You see a touch screen and you touch it with a finger.", 'independent')
tell('ip8', "Which sense do we not use with a computer?", "Taste", ["Sight", "Hearing"], 3, "No part of a computer goes in your mouth, so we do not use taste.", 'independent')

L.written('ae1', "Work with a grown-up. Ask first. Use a real computer, tablet or phone for one minute. Then stop. Tell one thing you touched, and name the part. Tell one thing you saw or one thing you heard, and name the part. If you can, tell both. If there was no sound, say which part would play it. If you do not see, or do not hear, tell how the computer helps you, such as words read out loud. You may rest at any time. On a screen, a grown-up may type for you. On the printed page, you may draw and a grown-up may write your words.",
          ["Asks a grown-up before using the device.", "Tells one thing touched and names the keyboard, mouse, touchpad or touch screen.",
           "Tells one thing seen and names the screen, or one thing heard and names the speakers or headphones. Both are welcome. Only the senses your child uses are needed.",
           "Links each part named to a sense in their own words, such as \"I saw it with my eyes\" or \"I felt the keys\".",
           "A child who does not use sight or hearing tells how the device helps instead, such as words read aloud, captions or large print. That counts in full."],
          "I asked first. I saw a blue fish on the screen with my eyes. I heard a song from the speakers with my ears. I pressed the keys with my fingers.", 'apply')
L.written('ext1', "Play \"one sense at a time\" with a grown-up. Pick one or both. One: look away from the screen while a short song plays. What can you still tell? Two: watch the screen while a grown-up turns the sound off. What can you still tell? Say which sense you used, and which one you did not. If you use one of these senses only a little or not at all, do the part that works for you, or tell how the computer helps you. On a screen, a grown-up may type for you. On the printed page, you may draw and a grown-up may write your words.",
          ["Does at least one of the two parts, whichever suits your child.", "Says what could still be told: the sound when looking away, or the picture when the sound was off.",
           "Names the sense that was used and the one that was not.", "No child is asked to block a sense they rely on. Telling how the device helps counts instead."],
          "When I looked away I could hear the song, but I could not see the picture. I was using hearing, not sight. With the sound off I could see the fish, but I could not hear it.", 'extension')

# Someone uses a part; the child names the sense. Sight, hearing and touch are each right four times, and all three
# are offered every time, in changing order.
SENSES = [("Beeper watches a cartoon on the screen.", 'sight'),
          ("Ana hears a bell ring from the speakers.", 'hearing'),
          ("Beeper presses the space bar on the keyboard.", 'touch'),
          ("Ana looks for the letter A on the screen.", 'sight'),
          ("Beeper puts on headphones and listens to a drum beat.", 'hearing'),
          ("Ana slides one finger across the touchpad.", 'touch'),
          ("Beeper sees a green light blink on the screen.", 'sight'),
          ("Ana listens to a story through her headphones.", 'hearing'),
          ("Beeper holds the mouse and clicks it.", 'touch'),
          ("Ana finds a picture of a dog on the screen.", 'sight'),
          ("Beeper hears a beep come out of the speakers.", 'hearing'),
          ("Ana types her name on the keys, one key at a time.", 'touch')]
WHY = {'sight': "You see with your eyes. That is sight.", 'hearing': "You hear with your ears. That is hearing.", 'touch': "Fingers feel the part. That is touch."}
REST = {'sight': ['hearing', 'touch'], 'hearing': ['touch', 'sight'], 'touch': ['sight', 'hearing']}
for n, ((story, right), place) in enumerate(zip(SENSES, places(len(SENSES), 3, 121)), 1):
    others = REST[right]
    sense(f'c-sense-{n}', f"{story} Which sense is this?", right, others if n % 2 else others[::-1], place, WHY[right], 'pool:which-sense')

# A wish is given; the child picks the part. Every question offers the screen (sight), one part for hearing and one
# part for touch, so it is the sense that has to be matched. Sight, hearing and touch are each right four times, and
# every part is right in one third of the questions that offer it.
PARTS = [("Beeper wants to see a picture of a rocket. Which part is for seeing?", 'screen', ['speakers', 'keyboard'], "You see the screen with your eyes."),
         ("Ana wants the whole class to hear a rhyme. Which part is for hearing?", 'speakers', ['screen', 'mouse'], "Speakers play sounds, and everyone hears them."),
         ("The lab's desktop computer has no touch screen. Beeper wants to type a word on it. Which part has keys that go down when fingers press them?", 'keyboard', ['screen', 'headphones'], "The keyboard has keys that go down when fingers press them."),
         ("Beeper wants to read a word. Which part do the eyes look at?", 'screen', ['headphones', 'mouse'], "Eyes look at the screen."),
         ("Ana wants to hear a story that nobody else hears. Which part is for her ears?", 'headphones', ['screen', 'keyboard'], "Headphones play sounds for just your ears."),
         ("Beeper wants to click on a game. Which part does a hand hold and press?", 'mouse', ['screen', 'speakers'], "A hand holds the mouse and presses it to click."),
         ("Ana wants to watch a video of a puppy. Which part shows it to her eyes?", 'screen', ['speakers', 'touchpad'], "The screen shows the video, and she sees it with her eyes."),
         ("Beeper wants music to fill the lab. Which part sends sound to everyone's ears?", 'speakers', ['screen', 'touchpad'], "Speakers send sound to the whole room."),
         ("Below the keys, Ana's laptop has a flat square for her finger. Its screen is not a touch screen. Which part does her finger slide on?", 'touchpad', ['screen', 'headphones'], "A finger slides on the touchpad."),
         ("Ana wants to look at a photo of her grandma. Which part does she look at?", 'screen', ['headphones', 'keyboard'], "She looks at the screen."),
         ("Ana wants to listen to music in a quiet room without making noise. Which part goes on her ears?", 'headphones', ['screen', 'keyboard'], "Headphones go on your ears."),
         ("Ana types her name on the lab's desktop computer. Its screen is not a touch screen. Which part has raised keys that she feels go down?", 'keyboard', ['screen', 'speakers'], "She feels the raised keys of the keyboard go down under her fingers.")]
for n, ((prompt, right, others, why), place) in enumerate(zip(PARTS, places(len(PARTS), 3, 122)), 1):
    part(f'c-part-{n}', prompt, right, others if n % 2 else others[::-1], place, why, 'pool:which-part-for-the-sense')

# Short facts from the lesson. Ten different right answers.
FACTS = [("Which two senses do you use with a tablet's touch screen?", "Sight and touch", ["Smell and hearing", "Taste and hearing"], "You see a touch screen, and you touch it with a finger."),
         ("Beeper watches a cartoon with the sound turned off. One hand rests on the mouse. Which sense is Beeper not using?", "Hearing", ["Sight", "Touch"], "With the sound off there is nothing to hear, so Beeper is not using hearing."),
         ("Ana shuts her eyes and listens to a song. Her fingers tap the keys in time. Which sense is Ana not using?", "Sight", ["Hearing", "Touch"], "Her eyes are shut, so she is not using sight."),
         ("Which of these parts sends something to your ears?", "The speakers", ["The keyboard", "The touchpad"], "Speakers send sounds to your ears."),
         ("Which of these parts sends something to your eyes?", "The screen", ["The mouse", "The headphones"], "A screen sends pictures and words to your eyes."),
         ("Which of these parts takes the moves your fingers make?", "The keyboard", ["The speakers", "The headphones"], "A keyboard takes the presses your fingers make."),
         ("A man cannot see the words on the screen. What can the computer do to help?", "Read the words out loud", ["Make the room dark", "Turn the sound off"], "The computer can read the words out loud, so he can use hearing."),
         ("A girl who is deaf cannot hear the story from the speakers. What can help her?", "Words to read on the screen", ["A longer story from the speakers", "A darker screen"], "She can read the words on the screen, so she can use sight."),
         ("Why do we not use taste with a computer?", "No part goes in your mouth", ["Computers are too loud", "The screen is too bright"], "No part of a computer is food, and no part goes in your mouth."),
         ("Ana plays a game with the sound on. She looks, listens and clicks. How many senses is she using?", "Three", ["Only one", "Two"], "She uses sight to look, hearing to listen and touch to click. That is three senses.")]
for n, ((prompt, right, wrongs, why), place) in enumerate(zip(FACTS, places(len(FACTS), 3, 123)), 1):
    tell(f'c-fact-{n}', prompt, right, wrongs if n % 2 else wrongs[::-1], place, why, 'pool:senses-and-computers')
L.check({"which-sense": 3, "which-part-for-the-sense": 3, "senses-and-computers": 2}, {"which-sense": 2, "which-part-for-the-sense": 1, "senses-and-computers": 1},
        ['which-sense', 'which-part-for-the-sense', 'senses-and-computers'])

NOTES = {
    "estimatedTimeMinutes": "20 minutes, in one or two short sittings, with a minute or two on a real device",
    "howToIntroduce": [
        "Read every part of this lesson aloud. Your child is not expected to read it alone.",
        "Keep the habit from lesson 1: your child asks you before touching a computer, a tablet or a phone, and you say yes out loud.",
        "Start away from the computer. Ask, \"What do you see with? What do you hear with? What do you feel with?\" Point near your eyes, to your ears and to your fingertips.",
        "Then go to a device. Point to the screen: \"Which sense?\" Play a short sound: \"Which sense? Which part made it?\" Press a key together: \"Which sense?\"",
        "Keep the sound low. If your child uses headphones, set the volume yourself first, low enough that your child can still hear you speak. A later lesson is about caring for eyes and ears.",
        "Smell and taste are in the lesson so your child can say they do not belong: no part of a computer goes in the mouth.",
        "If your child is blind, has low vision, is deaf or is hard of hearing, change the examples to the senses your child uses, and show how the device helps: words read aloud, captions, large print, or a key that can be felt. Step 8 says that people use different senses.",
        "The questions on the screen cannot see or hear what your child senses. \"Apply and explain\" is where you see it. The app keeps what is typed and does not mark it. Tick each line of the answer key as you see or hear it.",
    ],
    "commonMisconceptions": [
        {"misconception": "Saying the screen is for touch only, because a tablet is touched.", "coachingPrompt": "Your finger touches it. What are your eyes doing at the same time?"},
        {"misconception": "Saying the keyboard is for sight because the keys have letters on them.", "coachingPrompt": "You look to find the key. Then what does your finger do?"},
        {"misconception": "Thinking headphones and speakers use different senses.", "coachingPrompt": "Which part of your body do both of them work with?"},
        {"misconception": "Mixing up the name of a sense with the body part, such as saying \"eyes\" for sight.", "coachingPrompt": "Yes, you use your eyes. What is the sense called when you see?"},
    ],
    "checkCoverage": [
        "Each mastery check has 8 questions. Your child passes with no more than 2 wrong. Read each question and its choices aloud.",
        "Three questions tell what someone does at a computer and ask which sense it is: sight, hearing or touch.",
        "Three questions say what someone wants to see, hear or touch, and ask which part to use. The choices are always the screen, one part for hearing and one part for touch. Where the answer is a part for touch, the question says the screen is not a touch screen.",
        "Two questions ask about facts from the lesson, such as the two senses used with a touch screen, or which sense is not being used.",
        "The check shows that your child links each part with a sense. It cannot tell what your child really saw, heard and touched. That is for you to see in \"Apply and explain\".",
    ],
}

if __name__ == '__main__':
    print(L.write(sys.argv[1], NOTES, None))
