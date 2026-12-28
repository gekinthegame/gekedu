"""Kindergarten Science M3-L02, SC.K.E.5.3: python3 l02.py <candidate root>."""
import sys
from gksci import Lesson, places, put

L = Lesson(3, 2, "Where Is the Sun? Only in the Daytime Sky",
           {"skill": 'gk.science.e.sun_in_daytime', "standard": 'SC.K.E.5.3', "prerequisites": ['SC.K.E.5.2']})

L.text('goal', 'g-world', "Cosmo the space explorer plays outside. The Sun is up, and the yard is bright and warm. At bedtime Cosmo looks out of the window. The sky is dark. Cosmo looks high and low. Where is the Sun? Cosmo cannot find it anywhere.")
L.text('goal', 'g-goal', "Goal: I can tell that the Sun can be seen only in the daytime.")
L.items('goal', 'g-before', ["You know that day and night come again and again.", "Have paper and crayons.", "Be ready to look out of a window with a grown-up, once in the daytime and once after dark.", "A grown-up reads this lesson aloud with you."])
L.word('g-word1', 'Sun', "The big, bright light in the daytime sky. It gives us light and heat.")
L.word('g-word2', 'Daytime', "The time when the sky is light.")
L.word('g-word3', 'Sunrise', "When the Sun comes up and the day starts.")
L.word('g-word4', 'Sunset', "When the Sun goes down and the night starts.")

L.text('teach', 't-head', "The Sun and the Daytime")
L.items('teach', 't-chart', [
    "Daytime: the Sun is in the sky. It gives light and heat.",
    "Nighttime: the Sun cannot be seen. The sky is dark.",
    "Sunrise: the Sun comes up. Day starts.",
    "Sunset: the Sun goes down. Night starts.",
])
L.text('teach', 't-idea1', "1. In the daytime the Sun is in the sky. Its light makes the sky bright. Its heat warms the land, the water and you.")
L.text('teach', 't-idea2', "2. At night you cannot see the Sun. Look all over the night sky. It is not there to see.")
L.text('teach', 't-idea3', "3. The Sun can be seen only in the daytime. If the Sun is up, it is day. The stars are still there in the daytime, but the sky is so bright that you cannot see them.")
L.text('teach', 't-idea4', "4. In the morning the Sun comes up. That is sunrise, and the day starts. In the evening the Sun goes down. That is sunset, and the night starts.")
L.text('teach', 't-idea5', "5. On a cloudy day, clouds can hide the Sun. It is still daytime, and the sky is still light, because the Sun is up behind the clouds. The sky looks gray, and shadows are faint or gone.")
L.text('teach', 't-idea6', "6. Sunshine makes sharp shadows. If you see your shadow on the ground outside in the daytime, the Sun is up.")
L.text('teach', 't-idea7', "7. Stay safe. Never look right at the Sun, not even for a moment. It can hurt your eyes. Look at the sunshine on the ground and at shadows.")

L.text('worked', 'w1-intro', "Worked Example 1: It is the middle of the night. Cosmo looks at the whole sky. Is the Sun there to see?")
L.step('w1-s1', "The Sun can be seen only in the daytime.")
L.step('w1-s2', "It is night, so the Sun cannot be seen.")
L.text('worked', 'w2-intro', "Worked Example 2: The Sun comes up over the hill. What is starting: daytime or nighttime?")
L.step('w2-s1', "When the Sun comes up, the sky gets light.")
L.step('w2-s2', "Daytime is starting.")
L.text('worked', 'w3-intro', "Worked Example 3: Cosmo sees a dark shadow of Cosmo on the sunny grass. Is the Sun in the sky?")
L.step('w3-s1', "Sunshine makes shadows.")
L.step('w3-s2', "Yes. The Sun is in the sky, and it is daytime.")

SKY = {'sun': "Sunshine and sharp shadows", 'stars': "Stars in a dark sky", 'gray': "A gray sky and no sharp shadows"}
WHYSKY = {'sun': "On a clear day the Sun shines on the ground and makes sharp shadows. The stars are still there, but the bright sky hides them.",
          'stars': "On a clear night the Sun cannot be seen. The sky is dark, and stars can be seen.",
          'gray': "It is daytime, so the Sun is up, but clouds hide it. The sky is gray, and shadows are faint or gone."}


def insky(id, story, right, place, why, where, **more):
    others = [k for k in ['sun', 'stars', 'gray'] if k != right]
    L.one(id, f"{story} What can Cosmo see?", put(SKY[right], [SKY[o] for o in others], place), place, why, where, **more)


def one(id, prompt, right, wrongs, place, why, where, **more):
    L.one(id, prompt, put(right, wrongs, place), place, why, where, **more)


insky('gp1', "It is the middle of the day, and the sky is clear and blue. Cosmo has a picnic on the grass.", 'sun', 2, WHYSKY['sun'], 'guided', hint="It is day, and no clouds are in the way.")
one('gp2', "Which one is true?", "The Sun is up in the daytime", ["The Sun is up at midnight", "The Sun is never up"], 1,
    "The Sun can be seen only in the daytime.", 'guided', hint="When is the sky light?")
one('gp3', "The Sun goes down behind the sea. What is starting?", "Nighttime", ["Daytime", "Lunchtime"], 3, "When the Sun goes down, the night starts.", 'guided', hint="When the Sun goes down, the sky gets dark.")

insky('ip1', "It is late at night, and there are no clouds. Cosmo wakes up and peeks out of the window.", 'stars', 1, WHYSKY['stars'], 'independent')
insky('ip2', "It is the middle of the morning. Cosmo waters the garden. Clouds cover the whole sky.", 'gray', 3, WHYSKY['gray'], 'independent')
one('ip3', "Which one is true?", "The Sun cannot be seen at night", ["The Sun is brightest at night", "The Sun comes out with the stars"], 2,
    "The Sun can be seen only in the daytime.", 'independent')
one('ip4', "The Sun comes up over the trees. What is starting?", "Daytime", ["Nighttime", "Bedtime"], 2, "When the Sun comes up, the day starts.", 'independent')
one('ip5', "Cosmo wants to dry a wet towel in the sunshine. When should Cosmo hang it outside?", "In the daytime", ["In the nighttime", "Any time is the same"], 1,
    "Sunshine comes only in the daytime, when the Sun is up.", 'independent')
one('ip6', "Cosmo takes a flashlight on a walk. Why?", "It is night, and the Sun cannot be seen", ["It is the middle of the day", "The Sun is too bright"], 3,
    "At night the Sun cannot be seen, so the sky is dark and you need a light.", 'independent')
one('ip7', "It is daytime, but gray clouds cover the whole sky. Cosmo cannot find the Sun. Is it night?", "No. The Sun is up behind the clouds", ["Yes. Clouds make it night", "Yes. The Sun is gone for good"], 1,
    "Clouds can hide the Sun. It is still daytime, and the sky is still light.", 'independent')
L.one('ip8', "What should you never do?", ["Look at a shadow", "Look right at the Sun", "Play in the shade"], 2, "Looking right at the Sun can hurt your eyes.", 'independent')

L.written('ae1', "Do this at two times with a grown-up. In the daytime, go outside or to a window. Do not look at the Sun. Look for sunshine on the ground and for a shadow. If clouds hide the Sun, say so, and tell how you know it is still day. After dark, look out again. Can you find the Sun? Draw two pictures: the daytime sky you saw and the nighttime sky you saw. Tell a grown-up when the Sun can be seen. On a screen, a grown-up may type for you. On the printed page, a grown-up may write your words on the lines.",
          ["Looks outside in the daytime, without looking at the Sun, and finds sunshine or a shadow. On a cloudy day, says clouds hide the Sun and the sky is still light. A cloudy look counts, and you may also try again on a sunny day.",
           "Says the Sun is up in the daytime, shining or behind clouds.",
           "Looks at the sky after dark and says the Sun cannot be seen.", "Draws the daytime sky as it was really seen, sunny or cloudy, and a nighttime sky with no Sun.",
           "Says that the Sun can be seen only in the daytime."],
          "In the day I saw sunshine on the grass and my shadow. The Sun was up. After dark I looked all over. I could not see the Sun. You can see the Sun only in the daytime.", 'apply')
L.written('ext1', "With a grown-up, watch the sky get dark one evening, or get light one morning. Do not look at the Sun. Watch the sky and the ground. What changes? Draw what you saw. Tell a grown-up if the day was starting or ending. On a screen, a grown-up may type for you. On the printed page, a grown-up may write your words on the lines.",
          ["Watches a real evening or morning sky with the grown-up.", "Tells one or two changes, such as the sky getting darker or lighter, colors in the sky, or lamps coming on.", "Says whether the day was starting or ending."],
          "We watched in the evening. The sky turned orange and then dark blue. The street lamp came on. The day was ending and the night was starting.", 'extension')

# In the bank four stories are on a clear day, four on a clear night and four on a cloudy day. The story gives the time
# and the clouds and does not name the Sun, the stars or shadows. The question is about what can be seen, not about what
# is there: stars are still in the daytime sky but cannot be seen.
INSKY = [("It is the middle of the day. Cosmo eats lunch outside. There are no clouds.", 'sun'),
         ("It is the middle of the night. Cosmo's street is asleep. There are no clouds.", 'stars'),
         ("It is the middle of the day. Thick clouds cover the whole sky. Cosmo eats lunch on the porch.", 'gray'),
         ("It is morning, and there is not a cloud anywhere. Cosmo walks to the park.", 'sun'),
         ("It is long past bedtime, with not a cloud anywhere. Cosmo peeks out of the window.", 'stars'),
         ("It is morning. Clouds cover the sky from side to side. Cosmo walks to the park.", 'gray'),
         ("It is the afternoon, and the sky is clear and blue. Cosmo plays on the slide.", 'sun'),
         ("It is late at night. Cosmo camps in the yard. The air is clear, with no clouds.", 'stars'),
         ("It is the afternoon. A blanket of cloud hides all the blue. Cosmo plays on the slide.", 'gray'),
         ("It is the middle of the day. Wet socks hang on the line, and no clouds are in the way.", 'sun'),
         ("It is the middle of the night. Every house is dark, and no clouds are in the way.", 'stars'),
         ("It is the middle of the day. Wet socks hang on the line, and low clouds fill the whole sky.", 'gray')]
for n, ((story, right), place) in enumerate(zip(INSKY, places(len(INSKY), 3, 121)), 1):
    insky(f'c-insky-{n}', story, right, place, WHYSKY[right], 'pool:what-cosmo-can-see')

# Four stories on a clear day, four at night and four on a cloudy day. The three choices are the same in every question.
SEE = {'yes': "Yes. The Sun is up in a clear sky", 'night': "No. It is night, with no Sun to see", 'cloud': "No. It is day, but clouds hide it"}
CAN = [("It is lunchtime. The sky is blue from side to side.", 'yes', "In the daytime, with no clouds in the way, the Sun can be seen. Never look right at it."),
       ("It is midnight. Stars fill a black sky.", 'night', "At night the Sun cannot be seen."),
       ("It is lunchtime. Thick gray clouds cover the whole sky, and rain falls.", 'cloud', "It is daytime, so the Sun is up. The clouds hide it."),
       ("It is morning recess. Cosmo's shadow is sharp and dark on the sidewalk.", 'yes', "A sharp shadow in the daytime means the Sun is shining with no clouds in the way."),
       ("Cosmo is in bed. It has been dark for hours, and the street lamps are on.", 'night', "At night the Sun cannot be seen."),
       ("It is morning recess. The whole sky is pale gray, with no blue at all and no shadows.", 'cloud', "It is daytime, so the Sun is up. The clouds hide it."),
       ("It is the middle of the afternoon. There is not one cloud, and Cosmo wears a sun hat.", 'yes', "In the daytime, with no clouds in the way, the Sun can be seen. Never look right at it."),
       ("It is long after supper. The sky is black, and Cosmo needs a flashlight.", 'night', "At night the Sun cannot be seen."),
       ("It is the middle of the afternoon. A storm covers all of the sky, but Cosmo can still see the playground with no lamp.", 'cloud', "It is daytime, so the Sun is up. The storm clouds hide it."),
       ("Cosmo eats breakfast on the porch. Bright sunbeams come over the roof, and the sky is blue.", 'yes', "In the daytime, with no clouds in the way, the Sun can be seen. Never look right at it."),
       ("Cosmo wakes up long before morning. The window is black, and stars are out.", 'night', "At night the Sun cannot be seen."),
       ("Cosmo eats breakfast on the porch. Fog and low clouds make the whole sky white.", 'cloud', "It is daytime, so the Sun is up. The fog and clouds hide it.")]
for n, ((story, right, why), place) in enumerate(zip(CAN, places(len(CAN), 3, 122)), 1):
    others = [k for k in ['yes', 'night', 'cloud'] if k != right]
    one(f'c-can-{n}', f"{story} Could Cosmo find the Sun in the sky right now?", SEE[right], [SEE[o] for o in (others if n % 2 else others[::-1])], place, why, 'pool:can-the-sun-be-seen')

# Five pairs: one question of each pair is about the day and one about the night.
PAIRS = [("The Sun comes up over the rooftops. What is starting?", "Daytime", ["Nighttime", "Bedtime"], "When the Sun comes up, the day starts."),
         ("The Sun goes down behind the hill. What is starting?", "Nighttime", ["Daytime", "Lunchtime"], "When the Sun goes down, the night starts."),
         ("It is the middle of the day, with no clouds. Where is the Sun?", "Up in the sky", ["Nowhere to be seen", "Down in the sea"], "In the daytime the Sun is up in the sky."),
         ("It is the middle of the night, with no clouds. Where is the Sun?", "Nowhere to be seen", ["Up in the sky", "Next to the stars"], "At night the Sun cannot be seen."),
         ("Cosmo wants to make shadow shapes on the sidewalk with the sunshine. When should Cosmo go outside?", "In the daytime", ["In the nighttime", "Any time is the same"], "Sunshine comes only in the daytime, and sunshine makes the shadows."),
         ("Cosmo wants to see a sky with no Sun in it. When should Cosmo look?", "In the nighttime", ["In the daytime", "Any time is the same"], "At night the Sun cannot be seen."),
         ("Cosmo's shadow follows Cosmo across the sunny playground. Is the Sun in the sky?", "Yes. It is daytime", ["No. It is nighttime", "No. The Sun is never in the sky"], "Sunshine makes shadows, so the Sun is up and it is daytime."),
         ("Cosmo looks out at midnight. The sky is black from side to side. Is the Sun in the sky?", "No. It is nighttime", ["Yes. It is daytime", "Yes. The Sun is always there to see"], "At night the Sun cannot be seen."),
         ("Cosmo puts on a hat and sunglasses to play outside. Why?", "The Sun is up, and it is bright", ["The sky is dark", "The stars are too bright"], "In the daytime the Sun is up, and its light is bright."),
         ("Cosmo takes a flashlight to walk outside. Why?", "The Sun cannot be seen, and it is dark", ["The Sun is up, and it is bright", "It is the middle of the day"], "At night the Sun cannot be seen, so it is dark.")]
for n, ((prompt, right, wrongs, why), place) in enumerate(zip(PAIRS, places(len(PAIRS), 3, 123)), 1):
    one(f'c-pair-{n}', prompt, right, wrongs, place, why, 'pool:sun-up-sun-down')
L.check({"what-cosmo-can-see": 3, "can-the-sun-be-seen": 2, "sun-up-sun-down": 3}, {"what-cosmo-can-see": 1, "can-the-sun-be-seen": 1, "sun-up-sun-down": 2},
        ['what-cosmo-can-see', 'can-the-sun-be-seen', 'sun-up-sun-down'])

NOTES = {
    "estimatedTimeMinutes": "15 to 20 minutes for the lesson, plus two short looks outside: one in the daytime and one after dark",
    "howToIntroduce": [
        "Read every part of this lesson aloud. Your child is not expected to read it alone.",
        "Safety comes first in this lesson. Nobody looks at the Sun, not through a window, sunglasses or a camera. Look at sunshine on the ground, at shadows, and at the bright sky away from the Sun.",
        "In the daytime, look for sunshine and a shadow together. Ask, \"Is the Sun up? How do you know?\" On a cloudy day the look still counts: the sky is light, so the Sun is up behind the clouds. You can try again on a sunny day too.",
        "The lesson says the Sun can be seen only in the daytime. It does not say the stars are gone in the day. They are still there, and the bright sky hides them.",
        "After dark, look at the whole sky together. Ask, \"Can you find the Sun?\" Let your child search and report.",
        "Say it the way the lesson does: \"The Sun can be seen only in the daytime.\" Try not to say the Sun \"goes to sleep\" or \"goes away\". If your child asks where it is at night, you can say that the Earth turns, and at night our side faces away from the Sun.",
        "Clouds: on a gray day the Sun is hidden, but it is still daytime and the sky is still light.",
        "\"Apply and explain\" needs two real looks outside and two drawings. The app keeps what is typed and does not mark it. Tick each line of the answer key as you see or hear it, and keep the drawings.",
        "A child who is blind or has low vision can feel the Sun's warmth on the skin in the daytime and its absence after dark.",
    ],
    "commonMisconceptions": [
        {"misconception": "Thinking the Sun goes to sleep, or goes out like a lamp.", "coachingPrompt": "We cannot see it at night. It will be there to see again in the morning. Let us check tomorrow."},
        {"misconception": "Thinking the Sun and the stars are out together at night.", "coachingPrompt": "Look at the night sky. Can you find the Sun anywhere?"},
        {"misconception": "Thinking a cloudy day has no Sun.", "coachingPrompt": "Can you see the trees with no lamp on? The light comes from the Sun behind the clouds."},
        {"misconception": "Thinking it is safe to take a quick look at the Sun.", "coachingPrompt": "Not even a quick look. Show me where the sunshine lands on the ground."},
    ],
    "checkCoverage": [
        "Each mastery check has 8 questions. Your child passes with no more than 2 wrong. Read each question and its choices aloud.",
        "Three questions tell the time and whether there are clouds, and ask what Cosmo can see: sunshine and sharp shadows, stars in a dark sky, or a gray sky and no sharp shadows. In the bank of twelve, each is the answer four times. A check takes three of the twelve.",
        "Two questions tell about the time and the sky and ask if Cosmo could find the Sun: yes on a clear day, no at night, and no on a cloudy day, when it is day but clouds hide the Sun. Your child only answers; nobody looks at the Sun.",
        "Three questions come in day and night pairs, about sunrise and sunset, shadows, and when sunshine comes.",
        "The check shows that your child knows the Sun can be seen only in the daytime. Looking at the real day and night sky is for you to see in \"Apply and explain\".",
    ],
}

if __name__ == '__main__':
    print(L.write(sys.argv[1], NOTES, None))
