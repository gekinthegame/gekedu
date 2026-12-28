"""Kindergarten Science M3-L01, SC.K.E.5.2: python3 l01.py <candidate root>."""
import sys
from gksci import Lesson, places, put

L = Lesson(3, 1, "Day, Night, Day, Night: A Pattern That Repeats",
           {"skill": 'gk.science.e.day_and_night_pattern', "standard": 'SC.K.E.5.2', "prerequisites": ['SC.K.N.1.2']})

L.text('goal', 'g-world', "Cosmo the space explorer looks out of the window. The sky is light and blue. Later, Cosmo looks again. The sky is dark, and stars are out. Cosmo sleeps, wakes up, and looks again. The sky is light! Day, night, day, night. It happens again and again.")
L.text('goal', 'g-goal', "Goal: I can tell day from night, and tell that day and night come again and again in a pattern.")
L.items('goal', 'g-before', ["You can observe a thing with your senses and say what you notice.", "Have paper, a yellow crayon and a black or dark blue crayon.", "Be ready to look out of a window with a grown-up.", "A grown-up reads this lesson aloud with you."])
L.word('g-word1', 'Day', "The time when the sky is light.")
L.word('g-word2', 'Night', "The time when the sky is dark.")
L.word('g-word3', 'Pattern', "Something that happens again and again in the same order.")
L.word('g-word4', 'Repeat', "To happen again.")

L.text('teach', 't-head', "Day, Night, Day, Night")
L.items('teach', 't-chart', [
    "Day: the sky is light. The Sun is up. You can see without a lamp.",
    "Night: the sky is dark. You may see stars. You need a lamp to see.",
    "After day comes night. After night comes day.",
    "The pattern repeats. It does not stop.",
])
L.text('teach', 't-idea1', "1. In the daytime the sky is light. The Sun is up, and you can see outside without a lamp.")
L.text('teach', 't-idea2', "2. In the nighttime the sky is dark. You may see stars. People turn on lamps to see.")
L.text('teach', 't-idea3', "3. Day does not last for good. When the day ends, night comes.")
L.text('teach', 't-idea4', "4. Night does not last for good. When the night ends, day comes.")
L.text('teach', 't-idea5', "5. Day, night, day, night, day, night. This is a pattern. A pattern happens again and again in the same order.")
L.text('teach', 't-idea6', "6. There was a day and a night yesterday. There is a day and a night today. There will be a day and a night tomorrow.")
L.text('teach', 't-idea7', "7. Stay safe. Never look right at the Sun. It can hurt your eyes.")

L.text('worked', 'w1-intro', "Worked Example 1: Cosmo looks outside. The sky is dark and stars are out. Is it daytime or nighttime?")
L.step('w1-s1', "A dark sky with stars is a clue.")
L.step('w1-s2', "It is nighttime.")
L.text('worked', 'w2-intro', "Worked Example 2: Day, night, day, night, day. What comes next?")
L.step('w2-s1', "The pattern goes day, then night, again and again. The last one was day.")
L.step('w2-s2', "After day comes night. Night comes next.")
L.text('worked', 'w3-intro', "Worked Example 3: It is daytime. What can Cosmo see in the sky: many stars, a dark sky, or a light sky?")
L.step('w3-s1', "Stars and a dark sky are for night.")
L.step('w3-s2', "In the daytime, Cosmo can see a light sky.")

WHEN = {'day': "Daytime", 'night': "Nighttime", 'both': "Both at once"}
NEXT = {'day': "Day", 'night': "Night", 'stop': "Nothing. The pattern stops"}


def when(id, story, right, place, why, where, **more):
    others = [k for k in ['day', 'night', 'both'] if k != right]
    L.one(id, f"{story} What time is it?", put(WHEN[right], [WHEN[o] for o in others], place), place, why, where, **more)


def nxt(id, prompt, right, place, why, where, **more):
    others = [k for k in ['day', 'night', 'stop'] if k != right]
    L.one(id, prompt, put(NEXT[right], [NEXT[o] for o in others], place), place, why, where, **more)


def sky(id, prompt, right, wrongs, place, why, where, **more):
    L.one(id, prompt, put(right, wrongs, place), place, why, where, **more)


when('gp1', "Cosmo looks up. The sky is light, with puffy white clouds. No lamps are on.", 'day', 2, "A light sky is a clue for daytime.", 'guided', hint="Is the sky light or dark?")
nxt('gp2', "Night, day, night. What comes next?", 'day', 1, "After night comes day.", 'guided', hint="Say the pattern out loud. What was the last word?")
sky('gp3', "It is nighttime. What can Cosmo see in the sky?", "Stars in a dark sky", ["A light blue sky", "The Sun high up"], 3, "At night the sky is dark, and you may see stars.", 'guided', hint="Which one is dark?")

when('ip1', "Cosmo looks outside. The sky is black. The street lamps are on, and stars are out.", 'night', 1, "A dark sky with stars is a clue for nighttime.", 'independent')
when('ip2', "Cosmo rides a bike in the park. The Sun is up, and the sky is bright.", 'day', 3, "The Sun is up, so it is daytime.", 'independent')
nxt('ip3', "Day, night, day. What comes next?", 'night', 2, "After day comes night.", 'independent')
nxt('ip4', "The sky got dark, and Cosmo went to bed. What will come when this dark time is over?", 'day', 3, "After night comes day.", 'independent')
sky('ip5', "It is daytime. What is the sky like?", "It is light", ["It is dark", "It is full of stars"], 2, "In the daytime the sky is light.", 'independent')
sky('ip6', "It is nighttime. Why does Cosmo turn on a lamp to read?", "The sky is dark", ["The sky is light", "The Sun is high up"], 1, "At night the sky is dark, so you need a lamp to see.", 'independent')
L.one('ip7', "There was a day and a night yesterday. There is a day and a night today. What will happen tomorrow?", ["There will be only night", "There will be a day and a night", "There will be only day"], 2,
      "Day and night come again and again. The pattern repeats.", 'independent')
L.one('ip8', "What is a pattern?", ["Something that happens one time", "Something that never happens", "Something that happens again and again in the same order"], 3,
      "A pattern happens again and again in the same order, like day, night, day, night.", 'independent')

L.written('ae1', "Look out of a window with a grown-up. Do not look at the Sun. Is it day or night right now? Tell two clues you can see, in the sky or outside. What will come next? Then fold a sheet of paper into six boxes. Color them to show day, night, day, night, day, night: yellow for a light sky and black for a dark sky. Point to each box and say the pattern. Tell what would come in a seventh box. On a screen, a grown-up may type for you. On the printed page, a grown-up may write your words on the lines.",
          ["Looks outside and says correctly whether it is day or night.", "Gives two clues that can be seen, such as a light or dark sky, the Sun being up, stars, or lamps being on.",
           "Says what comes next: night after day, or day after night.", "Colors six boxes in turn, light then dark, and says \"day, night, day, night, day, night\" while pointing.",
           "Says that the seventh box would be day, and that the pattern goes on."],
          "It is day. The sky is light and I can see the tree with no lamp. Night comes next. My boxes go day, night, day, night, day, night. The next one is day. It keeps going.", 'apply')
L.written('ext1', "Keep a sky record for two days. With a grown-up, pick a time when the sky is light and a time when it is dark. If the sky is still light at your bedtime, a grown-up can pick a later look or use another day. Each time, look out of the same window and draw the sky in a new box. A grown-up writes the day and the time under each picture. When you have four pictures, tell a grown-up what you see in them. On a screen, a grown-up may type for you. On the printed page, a grown-up may write your words on the lines.",
          ["Draws the sky four times, each time after really looking.", "Each picture has the day and the time of the look under it.",
           "Tells what the record really shows. With a light look and a dark look on each day, that is light, dark, light, dark, or day, night, day, night.",
           "If every look was in a light sky, the record truly shows light each time. Credit that, and plan a look after dark on another day before talking about the pattern."],
          "Monday morning the sky was light. Monday after dark it was dark. Tuesday morning it was light again. Tuesday after dark it was dark again. Day, night, day, night.", 'extension')

# Six stories are in the daytime and six in the nighttime. The words day and night are not in the stories, and the Moon
# is not used as a clue, because the Moon can be seen in the daytime too.
WHENS = [("Cosmo looks outside. The sky is light and blue. Cosmo can see the trees with no lamp on.", 'day', "A light sky is a clue for daytime."),
         ("Cosmo looks outside. The sky is black, and stars are out.", 'night', "A dark sky with stars is a clue for nighttime."),
         ("Cosmo plays in the yard. The Sun is up, and Cosmo's shadow is on the grass.", 'day', "The Sun is up, so it is daytime."),
         ("Cosmo looks outside. It is too dark to see the trees. The street lamps are on.", 'night', "A dark sky is a clue for nighttime."),
         ("Cosmo reads a book outside with no lamp. White clouds drift across a blue sky.", 'day', "A light, blue sky is a clue for daytime."),
         ("Cosmo needs a flashlight to find the path. The sky is dark from one side to the other.", 'night', "A dark sky is a clue for nighttime."),
         ("Sunlight comes in the window and makes a bright patch on the floor.", 'day', "Sunlight means the Sun is up, so it is daytime."),
         ("Cosmo counts stars from the porch. The sky around them is black.", 'night', "Stars in a dark sky are a clue for nighttime."),
         ("Cosmo puts on a sun hat. The Sun is high over the playground.", 'day', "The Sun is up, so it is daytime."),
         ("Cosmo's window is dark. Cosmo turns on the lamp to see the toys.", 'night', "A dark window means a dark sky, so it is nighttime."),
         ("Cosmo sees a rainbow in a light sky after the rain. The Sun is out again.", 'day', "A light sky with the Sun out is a clue for daytime."),
         ("Cars on the road have their lights on. The sky above them is black and full of stars.", 'night', "A dark sky with stars is a clue for nighttime.")]
for n, ((story, right, why), place) in enumerate(zip(WHENS, places(len(WHENS), 3, 111)), 1):
    when(f'c-when-{n}', story, right, place, why, 'pool:day-or-night')

# Day comes next five times and night five times.
NEXTS = [("Day, night, day, night, day, night, day. What comes next?", 'night', "After day comes night."),
         ("Night, day, night, day, night. What comes next?", 'day', "After night comes day."),
         ("Day, night, day, night. What comes next?", 'day', "After night comes day."),
         ("Night, day, night, day. What comes next?", 'night', "After day comes night."),
         ("The Sun went down and the sky got dark. Cosmo went to sleep. What will come when this dark time is over?", 'day', "After night comes day."),
         ("The sky has been light for a long time, and Cosmo has played outside. What will come when this light time is over?", 'night', "After day comes night."),
         ("It is nighttime now. What will come after this night?", 'day', "After night comes day."),
         ("It is daytime now. What will come after this day?", 'night', "After day comes night."),
         ("Cosmo says the pattern: \"Night, day, night.\" What does Cosmo say next?", 'day', "After night comes day."),
         ("Cosmo says the pattern: \"Day, night, day.\" What does Cosmo say next?", 'night', "After day comes night.")]
for n, ((prompt, right, why), place) in enumerate(zip(NEXTS, places(len(NEXTS), 3, 112)), 1):
    nxt(f'c-next-{n}', prompt, right, place, why, 'pool:what-comes-next')

# Five pairs. In each pair one question is about the daytime and one about the nighttime, and the choices are the same.
SKY = [("Cosmo plays outside at noon. What can Cosmo see overhead?", "A light sky", ["A dark sky", "A sky full of stars"], "In the daytime the sky is light."),
       ("Cosmo steps outside long after bedtime. What can Cosmo see overhead?", "A dark sky", ["A light sky", "The Sun high up"], "Long after bedtime it is night, and at night the sky is dark."),
       ("It is nighttime, and there are no clouds. What can Cosmo count in the sky?", "Stars", ["Rainbows", "Suns"], "On a clear night you can see many stars."),
       ("It is daytime. Cosmo wants to read outside. What does Cosmo need?", "Just the light from the sky", ["A flashlight", "A lamp and a candle"], "In the daytime the sky is light, so you can see without a lamp."),
       ("It is nighttime. Cosmo wants to read outside. What does Cosmo need?", "A flashlight", ["Just the light from the sky", "A sun hat"], "At night the sky is dark, so you need a light to see."),
       ("The sky is dark. Cosmo is in bed. When Cosmo wakes up, the sky is light. What happened?", "Night ended and day came", ["Day ended and night came", "Night will never end"], "Dark, then light: the night ended and the day came."),
       ("The sky is light. Cosmo plays for a long time. Then the sky gets dark. What happened?", "Day ended and night came", ["Night ended and day came", "Day will never end"], "Light, then dark: the day ended and the night came."),
       ("It is daytime. Where does the light outside come from?", "The Sun", ["The stars", "The street lamps"], "In the daytime the Sun lights the sky."),
       ("It is nighttime. Cosmo walks down the road. What lights the road?", "The street lamps", ["The Sun", "A rainbow"], "At night the Sun is not up, so people use lamps."),
       ("Yesterday had a day and a night. Today has a day and a night. What will tomorrow have?", "A day and a night", ["Only a day", "Only a night"], "Day and night come again and again. The pattern repeats.")]
for n, ((prompt, right, wrongs, why), place) in enumerate(zip(SKY, places(len(SKY), 3, 113)), 1):
    sky(f'c-sky-{n}', prompt, right, wrongs if n % 2 else wrongs[::-1], place, why, 'pool:what-day-and-night-are-like')
L.check({"day-or-night": 3, "what-comes-next": 3, "what-day-and-night-are-like": 2}, {"day-or-night": 1, "what-comes-next": 2, "what-day-and-night-are-like": 1},
        ['day-or-night', 'what-comes-next', 'what-day-and-night-are-like'])

NOTES = {
    "estimatedTimeMinutes": "15 to 20 minutes for the lesson, plus a minute at the window at a light time and a dark time on two days",
    "howToIntroduce": [
        "Read every part of this lesson aloud. Your child is not expected to read it alone.",
        "You need paper, a yellow crayon and a black or dark blue crayon, and a window.",
        "Start at the window. Ask, \"Is it day or night? How can you tell?\" Take any clue your child can see.",
        "Say the pattern together and clap it: day (clap), night (pat), day (clap), night (pat). Stop and ask, \"What comes next?\"",
        "The Moon is not used as a clue for night in this lesson, because the Moon can often be seen in the daytime. A later lesson is about that. If your child says \"the Moon means night\", say, \"We can see the Moon in the day sometimes too. Let us look for it this week.\"",
        "You do not need to explain why day and night happen. This lesson is about noticing that they repeat. If your child asks, you can say that the Earth turns, and it is day on the side that faces the Sun.",
        "Safety: never look right at the Sun, and do not let your child try.",
        "\"Apply and explain\" needs a real look out of the window and a six-box pattern strip. The app keeps what is typed and does not mark it. Tick each line of the answer key as you see or hear it. The two-day sky record in the extension is worth keeping.",
        "For that sky record, choose one time when the sky is light and one when it is dark. At some times of year the sky is still light at a young child's bedtime. Then look later together if you can, or take another day. Credit what the record really shows, and keep the six-box pattern strip as the model of the pattern.",
    ],
    "commonMisconceptions": [
        {"misconception": "Thinking night comes because we go to sleep, or day comes because we wake up.", "coachingPrompt": "If you stayed awake, would the sky still get dark? Let us watch from the window at bedtime."},
        {"misconception": "Thinking the pattern might stop, or that a day might be skipped.", "coachingPrompt": "Was there a night yesterday? The day before? Has there ever been a time with no night?"},
        {"misconception": "Thinking the Moon is only out at night.", "coachingPrompt": "Let us look for the Moon in the daytime this week."},
        {"misconception": "Thinking a cloudy day is night because the Sun cannot be seen.", "coachingPrompt": "Can you see the trees with no lamp on? Then the sky is still light. It is day."},
    ],
    "checkCoverage": [
        "Each mastery check has 8 questions. Your child passes with no more than 2 wrong. Read each question and its choices aloud.",
        "Three questions tell what Cosmo sees and ask if it is daytime or nighttime. In the bank of twelve, six are day and six are night. A check takes three of them, so one check is never half and half, and now and then all three have the same answer.",
        "Three questions ask what comes next in the pattern of day and night. In the bank of ten, day is the answer five times and night five times.",
        "Two questions ask what day and night are like, or what happened when the sky changed.",
        "The check shows that your child knows the pattern of day and night. Looking at the real sky and making the pattern strip is for you to see in \"Apply and explain\".",
    ],
}

if __name__ == '__main__':
    print(L.write(sys.argv[1], NOTES, None))
