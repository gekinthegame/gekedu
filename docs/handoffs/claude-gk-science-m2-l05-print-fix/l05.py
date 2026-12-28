"""Kindergarten Science M2-L05, SC.K.P.10.1: python3 l05.py <candidate root>."""
import sys
from gksci import Lesson, places, put

L = Lesson(2, 5, "Shake and Hum: Things That Make Sound Vibrate",
           {"skill": 'gk.science.p.sound_vibrates', "standard": 'SC.K.P.10.1', "prerequisites": ['SC.K.L.14.1', 'SC.K.N.1.2']})

L.text('goal', 'g-world', "Beeper the robot plucks a rubber band. Twang! Beeper looks closely. The rubber band is a blur. It is moving back and forth, very fast. Then it slows and stops, and the sound is gone. What does the moving have to do with the sound?")
L.text('goal', 'g-goal', "Goal: I can tell that things that make sound vibrate, and find the part that vibrates.")
L.items('goal', 'g-before', ["You know that you hear with your ears and feel with your skin.", "Have a big rubber band stretched around an open box or cup. A grown-up puts it on. Keep it away from faces.", "Have a ruler and a table.", "A grown-up reads this lesson aloud with you."])
L.word('g-word1', 'Sound', "What you hear with your ears.")
L.word('g-word2', 'Vibrate', "To move back and forth, very fast.")
L.word('g-word3', 'Pluck', "To pull a string with a finger and let it go.")
L.word('g-word4', 'Hum', "To make a sound with your lips closed: mmmm.")

L.text('teach', 't-head', "Sound Comes from Vibrating")
L.items('teach', 't-chart', [
    "Pluck a rubber band. It vibrates, and you hear a twang.",
    "Hit a drum. Its top vibrates, and you hear a boom.",
    "Hum. Your throat vibrates, and you hear mmmm.",
    "Tap a drum gently, then a bit harder. Bigger shakes sound louder.",
    "When the vibrating stops, the sound stops.",
])
L.text('teach', 't-idea1', "1. To vibrate is to move back and forth, very fast. A plucked rubber band vibrates. It looks like a blur.")
L.text('teach', 't-idea2', "2. Things that make sound vibrate. A guitar string vibrates. A drum top vibrates. A bell vibrates when it rings.")
L.text('teach', 't-idea3', "3. Your voice is made by vibrating too. Put your hand on your throat and hum. You can feel a buzz.")
L.text('teach', 't-idea4', "4. Sometimes you can see a thing vibrate. Sometimes it is too fast or too small to see, but you can feel it as a buzz or a tickle on your skin.")
L.text('teach', 't-idea5', "5. Put grains of rice on a drum and hit the drum. The rice jumps. The vibrating drum top tosses it up.")
L.text('teach', 't-idea6', "6. When the vibrating stops, the sound stops. Put a finger on a ringing bell and it goes quiet.")
L.text('teach', 't-idea7', "7. Tap a drum gently. Its top makes small moves, and the sound is soft. Tap the same drum a bit harder. Its top makes bigger moves, and the sound is louder. Bigger shakes, louder sound. Smaller shakes, softer sound.")
L.text('teach', 't-idea8', "8. A thing that is still and not vibrating makes no sound. Stay safe: never make loud sounds close to an ear.")

L.text('worked', 'w1-intro', "Worked Example 1: Beeper plucks a guitar. The guitar has strings, a strap and a case. Which part vibrates to make the sound?")
L.step('w1-s1', "Beeper plucks the strings. They move back and forth very fast.")
L.step('w1-s2', "The strings vibrate to make the sound.")
L.text('worked', 'w2-intro', "Worked Example 2: A bell is ringing. Beeper grabs it and holds it tight, so it cannot shake. What happens to the sound?")
L.step('w2-s1', "Now the bell is not vibrating.")
L.step('w2-s2', "When the vibrating stops, the sound stops.")
L.text('worked', 'w3-intro', "Worked Example 3: Ana hums a song and puts her hand on her throat. What will Ana feel?")
L.step('w3-s1', "Her voice is making a sound, so something is vibrating.")
L.step('w3-s2', "Her throat is vibrating. She will feel a buzz.")

SOUND = {'start': "A sound starts", 'stop': "The sound stops", 'loud': "The sound gets louder", 'soft': "The sound gets softer"}


def part(id, story, right, wrongs, place, why, where, **more):
    L.one(id, f"{story} Which part vibrates to make the sound?", put(right, wrongs, place), place, why, where, **more)


def sound(id, story, right, others, place, why, where, **more):
    L.one(id, f"{story} What happens?", put(SOUND[right], [SOUND[o] for o in others], place), place, why, where, **more)


def tell(id, prompt, right, wrongs, place, why, where, **more):
    L.one(id, prompt, put(right, wrongs, place), place, why, where, **more)


part('gp1', "Beeper bangs a big drum. The drum has a top, a stand and a handle.", "The top", ["The stand", "The handle"], 2,
     "The stick hits the drum's top. The top vibrates to make the boom.", 'guided', hint="Which part did the stick hit?")
sound('gp2', "A banjo string is still. Beeper plucks it. Now it moves back and forth very fast.", 'start', ['stop', 'soft'], 1,
      "It was still, and now it vibrates. A vibrating thing makes a sound.", 'guided', hint="Was it making a sound when it was still?")
sound('gp3', "Beeper taps a drum gently. Then Beeper taps the same drum a bit harder. Now the top makes bigger moves.", 'loud', ['soft', 'stop'], 3,
      "The drum top makes bigger moves. Bigger shakes make a louder sound.", 'guided', hint="Bigger shakes, louder sound. Smaller shakes, softer sound.")

part('ip1', "Beeper plucks a banjo. A sticker is on the banjo, and it has pegs and strings.", "The strings", ["The sticker", "The pegs"], 1, "Beeper plucks the strings. They vibrate to make the sound.", 'independent')
part('ip2', "A fly buzzes by. The fly has wings, legs and eyes.", "Its wings", ["Its legs", "Its eyes"], 3, "A fly's wings move back and forth very fast. They vibrate to make the buzz.", 'independent')
sound('ip3', "A metal triangle is ringing. Beeper closes a hand around it. Now it cannot shake.", 'stop', ['loud', 'start'], 2, "When the vibrating stops, the sound stops.", 'independent')
sound('ip4', "Beeper plucks a rubber band gently. Then Beeper plucks it harder. Now it makes much bigger moves.", 'loud', ['stop', 'soft'], 3, "Bigger shakes make a louder sound.", 'independent')
tell('ip5', "Beeper puts bits of paper on a drum and hits the drum. What will the bits of paper do?", "Jump up and down", ["Lie still", "Turn to water"], 1,
     "The drum top vibrates and tosses the bits of paper up.", 'independent')
tell('ip6', "Beeper puts bits of paper on a drum. Nobody hits the drum. What will the bits of paper do?", "Lie still", ["Jump up and down", "Turn to water"], 2,
     "A drum that nobody hits is not vibrating, so the bits of paper lie still.", 'independent')
tell('ip7', "A strip of plastic sticks out past the edge of a desk. Beeper holds one end down and flicks the other end. What will Beeper see?", "The end moving up and down fast", ["The end staying still", "The end changing color"], 3,
     "The flicked end vibrates. It moves up and down very fast.", 'independent')
L.one('ip8', "What do all things that make sound do?", ["They glow", "They vibrate", "They melt"], 2, "Things that make sound vibrate.", 'independent')

L.written('ae1', "Work with a grown-up. One: pluck the rubber band on the box. Look at it and listen. Then put a finger on it. Two: hold a ruler flat on a table with one end sticking out. Flick that end. Look and listen. Three: put your hand on your throat. Hum, then stop. Tell a grown-up what vibrated each time, and what happened to the sound when the vibrating stopped. On a screen, a grown-up may type for you. On the printed page, a grown-up may write your words on the lines.",
          ["Plucks the rubber band, and says it moved back and forth fast, or vibrated, while it made a sound.", "Says the sound stopped when the finger stopped the rubber band.",
           "Flicks the ruler and says its end vibrated while it made a sound.", "Hums and says the throat buzzed or vibrated, and that the buzz stopped when the humming stopped.",
           "Says that the thing making the sound was vibrating each time."],
          "The rubber band went back and forth very fast and made a twang. I put my finger on it and the sound stopped. The ruler went up and down fast. My throat buzzed when I hummed. When I stopped, the buzz stopped.", 'apply')
L.written('ext1', "Go on a sound hunt at home with a grown-up. Find three things that are making a sound, such as a radio, a washing machine or a ticking clock. If a grown-up says it is safe, touch each one gently. Can you feel it vibrate? Tell a grown-up what you found. On a screen, a grown-up may type for you. On the printed page, a grown-up may write your words on the lines.",
          ["Finds three real things that are making a sound.", "Touches only the things the grown-up says are safe.", "Tells which ones could be felt vibrating. A vibration that is too small to feel is fine to report as \"I could not feel it\"."],
          "The radio buzzed on my hand. The washing machine shook a lot. I could not feel the clock, but I could hear it tick.", 'extension')

# The two wrong choices are things named in the story. The vibrating part is named too, first, second and third in turn,
# except in the humming story, where the child has to know it is the throat.
PARTS = [("Beeper taps a triangle with a metal stick. There is a triangle, a loop of ribbon and a music stand.", "The triangle", ["The loop of ribbon", "The music stand"], "The stick taps the triangle. The triangle vibrates to make the ring."),
         ("Beeper hits a drum with a stick. The drum has legs, a top and a strap.", "The top", ["The legs", "The strap"], "The stick hits the drum's top. The top vibrates to make the boom."),
         ("Beeper rings a bell on a post. There is a post, a wooden sign and a bell.", "The bell", ["The post", "The wooden sign"], "The bell shakes very fast when it rings. It vibrates to make the sound."),
         ("A rubber band is stretched around a box. Beeper wears a cap and boots, and plucks the rubber band.", "The rubber band", ["Beeper's cap", "Beeper's boots"], "Beeper plucks the rubber band. It vibrates to make the twang."),
         ("Ana wears a sun hat and red shoes. Ana hums a song.", "Her throat", ["Her sun hat", "Her red shoes"], "Your voice comes from your throat. Ana's throat vibrates when she hums."),
         ("A bee buzzes by. The bee has stripes, eyes and wings.", "Its wings", ["Its stripes", "Its eyes"], "A bee's wings move back and forth very fast. They vibrate to make the buzz."),
         ("Beeper hits a cymbal. There is a cymbal, a stand and a little stool.", "The cymbal", ["The stand", "The little stool"], "The stick hits the cymbal. The cymbal vibrates to make the crash."),
         ("Beeper holds one end of a ruler flat on a desk, next to a book and a pencil cup, and flicks the end that sticks out.", "The end of the ruler", ["The book", "The pencil cup"], "The flicked end moves up and down very fast. It vibrates to make the sound."),
         ("Beeper plays a harp. The harp has a base, strings and a stool beside it.", "The strings", ["The base", "The stool"], "Beeper plucks the strings. They vibrate to make the sound."),
         ("A toy xylophone has wheels, a pull cord and bars. Beeper taps it with a stick.", "The bars", ["The wheels", "The pull cord"], "The stick taps the bars. They vibrate to make the sound.")]
for n, ((story, right, wrongs, why), place) in enumerate(zip(PARTS, places(len(PARTS), 3, 101)), 1):
    part(f'c-part-{n}', story, right, wrongs if n % 2 else wrongs[::-1], place, why, 'pool:which-part-vibrates')

# Each of the four changes is the answer three times and is offered nine times. The words sound, loud and soft are not
# in the stories.
SOUNDS = [("A rubber band is stretched and still. Beeper plucks it. Now it moves back and forth very fast.", 'start', ['stop', 'soft'], "It was still, and now it vibrates. A vibrating thing makes a sound."),
          ("A bell is ringing. Beeper grabs it and holds it tight. Now it cannot shake.", 'stop', ['loud', 'start'], "When the vibrating stops, the sound stops."),
          ("Beeper taps a pot lid gently. Then Beeper taps it harder. Now the lid makes much bigger moves.", 'loud', ['soft', 'stop'], "Bigger shakes make a louder sound."),
          ("Beeper plucks a string hard. Then Beeper plucks it very gently. Now the string makes only small moves.", 'soft', ['start', 'loud'], "Smaller shakes make a softer sound."),
          ("A drum sits still. Nobody is near it. Then Beeper hits it. Now the top shakes very fast.", 'start', ['loud', 'soft'], "It was still, and now it vibrates. A vibrating thing makes a sound."),
          ("A guitar string is humming. Beeper lays a flat hand on it. Now the string is still.", 'stop', ['soft', 'start'], "When the vibrating stops, the sound stops."),
          ("Ana hums one long note. As she keeps humming, the shakes in her throat get bigger.", 'loud', ['start', 'stop'], "The shakes in her throat get bigger. Bigger shakes make a louder sound."),
          ("Beeper bangs a cymbal. As time goes by, the cymbal's moves get smaller and smaller, but it has not stopped.", 'soft', ['loud', 'stop'], "Smaller shakes make a softer sound."),
          ("A ruler lies still on a table with one end sticking out. Beeper flicks that end. Now it moves up and down very fast.", 'start', ['stop', 'loud'], "It was still, and now it vibrates. A vibrating thing makes a sound."),
          ("A cymbal is ringing. Beeper pinches its edge with two fingers. Now it is still.", 'stop', ['start', 'soft'], "When the vibrating stops, the sound stops."),
          ("Beeper flicks a ruler gently. Then Beeper flicks it harder. Now its end swings much farther up and down.", 'loud', ['soft', 'start'], "Swinging farther is a bigger shake. Bigger shakes make a louder sound."),
          ("Beeper hits a drum hard. Then Beeper taps it with one finger. Now the top makes only tiny moves.", 'soft', ['stop', 'loud'], "Smaller shakes make a softer sound.")]
for n, ((story, right, others, why), place) in enumerate(zip(SOUNDS, places(len(SOUNDS), 3, 102)), 1):
    sound(f'c-sound-{n}', story, right, others, place, why, 'pool:what-happens-to-the-sound')

# Five pairs. In each pair the thing vibrates in one story and is still in the other, and the choices are the same.
TELLS = [("Beeper puts grains of rice on a drum and hits the drum. What will the rice do?", "Jump up and down", ["Lie still", "Turn to water"], "The drum top vibrates and tosses the rice up."),
         ("Beeper puts grains of rice on a drum. Nobody hits the drum. What will the rice do?", "Lie still", ["Jump up and down", "Turn to water"], "A drum that nobody hits is not vibrating, so the rice lies still."),
         ("Ana's dad sings a low song. Ana rests her hand on his throat. What will Ana feel on her hand?", "A buzz", ["No buzz", "A cold wind"], "His throat vibrates when he sings. Ana feels it as a buzz."),
         ("Ana's dad is silent. Ana rests her hand on his throat. What will Ana feel on her hand?", "No buzz", ["A buzz", "A cold wind"], "With no singing, his throat is not vibrating, so there is no buzz."),
         ("A bell is ringing. Beeper touches it gently with one finger. What will Beeper feel?", "A tickle from the shaking bell", ["A bell that is not moving", "A bell as soft as a pillow"], "A ringing bell vibrates. A finger feels it as a tickle."),
         ("A bell hangs silent. Beeper touches it gently with one finger. What will Beeper feel?", "A bell that is not moving", ["A tickle from the shaking bell", "A bell as soft as a pillow"], "A silent bell is not vibrating, so it is not moving."),
         ("A ruler sticks out past the edge of a table. Beeper holds one end down and flicks the other end. What will Beeper see?", "The end moving up and down fast", ["The end staying still", "The end changing color"], "The flicked end vibrates. It moves up and down very fast."),
         ("A ruler sticks out past the edge of a table. Beeper holds one end down and does not flick it. What will Beeper see?", "The end staying still", ["The end moving up and down fast", "The end changing color"], "Nobody flicked the ruler, so it is not vibrating. The end stays still."),
         ("Beeper sprinkles dry paper dots on a tambourine and taps the tambourine beside the dots. What will the paper dots do?", "Hop up and down", ["Lie still", "Turn to ice"], "The tapped tambourine vibrates and tosses the paper dots up."),
         ("Beeper sprinkles dry paper dots on a tambourine and sets it down. Nobody taps it. What will the paper dots do?", "Lie still", ["Hop up and down", "Turn to ice"], "A tambourine that nobody taps is not vibrating, so the paper dots lie still.")]
for n, ((prompt, right, wrongs, why), place) in enumerate(zip(TELLS, places(len(TELLS), 3, 103)), 1):
    tell(f'c-tell-{n}', prompt, right, wrongs, place, why, 'pool:see-it-feel-it')
L.check({"which-part-vibrates": 2, "what-happens-to-the-sound": 3, "see-it-feel-it": 3}, {"which-part-vibrates": 1, "what-happens-to-the-sound": 2, "see-it-feel-it": 1},
        ['which-part-vibrates', 'what-happens-to-the-sound', 'see-it-feel-it'])

NOTES = {
    "estimatedTimeMinutes": "20 minutes, in one or two short sittings, with about 10 minutes of hands-on work",
    "howToIntroduce": [
        "Read every part of this lesson aloud. Your child is not expected to read it alone.",
        "You need a big rubber band stretched around an open box, a tin or a sturdy cup, and a ruler. Put the rubber band on yourself, and check that it is not cracked.",
        "Safety: rubber bands can snap. Keep the band away from faces, yours and your child's, from the first pluck on. No loud sounds near ears.",
        "Start with the throat: hand on the throat, hum, stop, hum. Ask, \"When do you feel the buzz?\"",
        "Teach vibrate as \"move back and forth, very fast\". Let your child see it (the rubber band blurs), hear it (the twang) and feel it (the buzz).",
        "If you have a drum, a pot with plastic wrap pulled tight, or an upturned tin, put a few grains of rice on top and tap beside them. The rice jumps.",
        "Step 7 is about loud and soft. Before the practice questions, tap the same drum, pot or box gently and then a bit harder, and ask, \"What changed in the shaking? What changed in the sound?\" Bigger shakes sound louder. This is about how big the shaking is, not how fast. Faster shaking makes a higher sound, which is for a later grade.",
        "The questions on the screen cannot hear or see your child's work. \"Apply and explain\" is where you see it. The app keeps what is typed and does not mark it. Tick each line of the answer key as you see or hear it.",
        "A child who is deaf or hard of hearing can do this whole lesson by sight and touch: seeing the blur, feeling the buzz, and watching rice jump.",
    ],
    "commonMisconceptions": [
        {"misconception": "Thinking sound just comes out of a thing, with nothing moving.", "coachingPrompt": "Pluck it and look very closely. Is it still, or is it moving?"},
        {"misconception": "Thinking only musical instruments vibrate.", "coachingPrompt": "Put your hand on your throat and say your name. What do you feel?"},
        {"misconception": "Thinking a thing is not vibrating when the vibrating is too small to see.", "coachingPrompt": "You cannot see it. Touch it gently. Can your finger feel it?"},
        {"misconception": "Not linking the end of the vibrating with the end of the sound.", "coachingPrompt": "Pluck it. Now put your finger on it. What happened to the twang?"},
    ],
    "checkCoverage": [
        "Each mastery check has 8 questions. Your child passes with no more than 2 wrong. Read each question and its choices aloud.",
        "Two questions tell about a thing that makes a sound and ask which part vibrates. The two wrong choices are things named in the story. The vibrating part is named too, except in the humming story, where your child has to know it is the throat.",
        "Three questions tell how a thing's shaking changes and ask what happens: a sound starts, the sound stops, it gets louder (bigger shakes), or it gets softer (smaller shakes).",
        "Three questions ask what you would see or feel. They come in pairs: in one the thing is vibrating, and in the other it is still.",
        "The check shows that your child links sound with vibrating. It cannot see or hear real things. Observing real things vibrate is for you to see in \"Apply and explain\".",
    ],
}

if __name__ == '__main__':
    print(L.write(sys.argv[1], NOTES, None))
