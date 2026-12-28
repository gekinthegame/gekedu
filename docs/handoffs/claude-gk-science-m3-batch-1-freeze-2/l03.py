"""Kindergarten Science M3-L03, SC.K.E.5.4: python3 l03.py <candidate root>."""
import sys
from gksci import Lesson, places, put

L = Lesson(3, 3, "Moon Watch: Sometimes at Night, Sometimes in the Day",
           {"skill": 'gk.science.e.moon_day_and_night', "standard": 'SC.K.E.5.4', "prerequisites": ['SC.K.E.5.2']})

L.text('goal', 'g-world', "Cosmo the space explorer walks to the park in the morning. The sky is blue. And look! Above the trees is a pale, white Moon. \"The Moon? In the daytime?\" says Cosmo. \"I saw it at bedtime last week. Can it be out in the day too?\"")
L.text('goal', 'g-goal', "Goal: I can tell that the Moon can sometimes be seen at night and sometimes in the day.")
L.items('goal', 'g-before', ["You know that day and night come again and again.", "Have paper and crayons for a Moon notebook.", "Be ready to look at the sky with a grown-up on a few days and nights.", "A grown-up reads this lesson aloud with you."])
L.word('g-word1', 'Moon', "The big, round thing in the sky that is not as bright as the Sun. It is safe to look at.")
L.word('g-word2', 'Sometimes', "At some times, but not at all times.")
L.word('g-word3', 'Pale', "Light in color and not bright.")
L.word('g-word4', 'Record', "A drawing or note that shows what you saw.")

L.text('teach', 't-head', "When Can You See the Moon?")
L.items('teach', 't-chart', [
    "Sometimes at night: the Moon is bright in a dark sky.",
    "Sometimes in the day: the Moon is pale and white in a light sky.",
    "Sometimes you look and cannot find it at all.",
    "Keep looking on other days and nights.",
])
L.text('teach', 't-idea1', "1. On many nights you can see the Moon. It looks bright in the dark sky. It looks much bigger than the stars.")
L.text('teach', 't-idea2', "2. On many days you can see the Moon too. In the light sky it looks pale and white, like a bit of cloud that does not move away.")
L.text('teach', 't-idea3', "3. So the Moon is not only for the night. Sometimes it can be seen at night, and sometimes it can be seen in the day.")
L.text('teach', 't-idea4', "4. Sometimes you look and cannot find the Moon. Clouds may hide it. Or it may not be in your sky right then. Look again at another time.")
L.text('teach', 't-idea5', "5. The Moon is not the Sun. The Sun is too bright to look at, and it gives heat. The Moon is not too bright to look at.")
L.text('teach', 't-idea6', "6. The Moon does not look the same every time. Sometimes it looks round. Sometimes it looks like half a circle or a thin curve.")
L.text('teach', 't-idea7', "7. Scientists keep a record. Each time you look, draw what you saw: the Moon in a dark sky, the Moon in a light sky, or a sky with no Moon.")

L.text('worked', 'w1-intro', "Worked Example 1: It is daytime. Cosmo sees a pale white shape in the blue sky. It is not too bright to look at. What is it: the Sun, the Moon or a star?")
L.step('w1-s1', "The Sun is much too bright to look at. Stars are seen at night.")
L.step('w1-s2', "It is the Moon. The Moon can sometimes be seen in the day.")
L.text('worked', 'w2-intro', "Worked Example 2: Which one is true? The Moon can be seen only at night. The Moon can be seen on some nights and some days.")
L.step('w2-s1', "Cosmo saw the Moon at bedtime last week, and in the morning today.")
L.step('w2-s2', "The Moon can be seen on some nights and some days.")
L.text('worked', 'w3-intro', "Worked Example 3: At bedtime, Cosmo sees the Moon out of the window, with stars around it. What should Cosmo draw in the Moon notebook?")
L.step('w3-s1', "Bedtime with stars out is night, so the sky is dark.")
L.step('w3-s2', "Cosmo should draw the Moon in a dark sky.")

SAW = {'moon': "The Moon", 'sun': "The Sun", 'stars': "Stars"}
DRAW = {'light': "The Moon in a light sky", 'dark': "The Moon in a dark sky", 'none': "A sky with no Moon"}


def saw(id, story, right, place, why, where, **more):
    others = [k for k in ['moon', 'sun', 'stars'] if k != right]
    L.one(id, f"{story} What is it?", put(SAW[right], [SAW[o] for o in others], place), place, why, where, **more)


def true(id, right, wrongs, place, where, **more):
    L.one(id, "Which one is true?", put(right, wrongs, place), place, "The Moon can sometimes be seen at night and sometimes in the day.", where, **more)


def draw(id, story, right, place, why, where, **more):
    others = [k for k in ['light', 'dark', 'none'] if k != right]
    L.one(id, f"{story} What should Cosmo draw in the Moon notebook?", put(DRAW[right], [DRAW[o] for o in others], place), place, why, where, **more)


saw('gp1', "It is nighttime. Cosmo sees one big, bright, round shape in the dark sky. It is much bigger than the little dots of light around it.", 'moon', 2,
    "The big, bright shape in the night sky is the Moon. The little dots are stars.", 'guided', hint="The Sun cannot be seen at night. Stars look like tiny dots.")
true('gp2', "The Moon can be out in the daytime", ["The Moon can never be out in the daytime", "The Moon is the Sun"], 1, 'guided', hint="Think of what Cosmo saw on the way to the park.")
draw('gp3', "Cosmo eats breakfast and looks out of the window. The sky is light blue. The Moon is above the roof next door.", 'light', 3,
     "Cosmo saw the Moon, and the sky was light blue. Cosmo should draw the Moon in a light sky.", 'guided', hint="Did Cosmo find the Moon? What was the sky like?")

saw('ip1', "It is the middle of the day. Cosmo sees a pale half circle in the blue sky. It is easy to look at and gives no heat.", 'moon', 3,
    "It is easy to look at and gives no heat, so it is not the Sun. It is the Moon in the daytime.", 'independent')
saw('ip2', "It is the middle of the day. Something in the sky is much too bright to look at. It makes the sand hot.", 'sun', 1,
    "The Sun is too bright to look at, and it gives heat.", 'independent')
saw('ip3', "It is nighttime. Cosmo sees more tiny dots of light in the sky than Cosmo can count.", 'stars', 2, "The tiny dots of light in the night sky are stars.", 'independent')
true('ip4', "Some days and some nights have a Moon to see", ["Only nights have a Moon to see", "Only days have a Moon to see"], 2, 'independent')
draw('ip5', "After supper the sky is black. Cosmo sees the Moon over the hill, with stars near it.", 'dark', 1,
     "Cosmo saw the Moon, and the sky was black. Cosmo should draw the Moon in a dark sky.", 'independent')
draw('ip6', "At lunchtime a grown-up picks a spot with the Sun behind a building. From there Cosmo looks at the light blue sky and cannot find the Moon.", 'none', 3,
     "Cosmo looked and did not find the Moon, so the record should show a sky with no Moon.", 'independent')
L.one('ip7', "On Monday night, clouds cover the whole sky, and Cosmo cannot find the Moon. What should Cosmo do?", ["Say there is no Moon any more", "Look again on another night", "Draw the Moon anyway"], 2,
      "Clouds can hide the Moon. Look again at another time. A record shows only what you really saw.", 'independent')
L.one('ip8', "Is it safe to look at the Moon?", ["Yes. The Moon is not too bright", "No. The Moon is as bright as the Sun", "No. The Moon is too hot"], 1,
      "The Moon is not too bright to look at. Never look at the Sun.", 'independent')

L.written('ae1', "This one takes a few days. Keep a Moon notebook with a grown-up. Look for the Moon at least four times: two times in the daytime and two times after dark, on more than one day. Never look at the Sun. Each time, draw what you saw: the Moon in a light sky, the Moon in a dark sky, or a sky with no Moon. A grown-up writes the day and \"day\" or \"night\". If clouds hide the sky, try again at another time. Then tell a grown-up when the Moon can be seen. On a screen, a grown-up may type for you. On the printed page, a grown-up may write your words on the lines.",
          ["Looks at the real sky at least four times, in the day and after dark, on more than one day.", "Draws what was really seen each time, including a sky with no Moon when the Moon was not found.",
           "Each drawing has the day and \"day\" or \"night\" written by it.", "Tries again when clouds or timing got in the way. It is fine if the Moon was found only in the day or only at night this week; keep looking next week.",
           "Says that the Moon can sometimes be seen at night and sometimes in the day, or says truly what the record shows so far."],
          "Monday day: no Moon. Monday night: I saw the Moon. It was round. Wednesday day: I saw the Moon! It was white in the blue sky. Wednesday night: clouds. Sometimes you can see the Moon at night and sometimes in the day.", 'apply')
L.written('ext1', "Look at your Moon notebook. Did the Moon look the same shape every time? Draw the shapes you saw side by side. Tell a grown-up how they are alike and how they are different. On a screen, a grown-up may type for you. On the printed page, a grown-up may write your words on the lines.",
          ["Uses the real drawings from the Moon notebook.", "Tells truly whether the shape looked the same or different, such as round, half or a thin curve.", "Explaining why the shape changes is not expected."],
          "On Monday it was round. On Thursday it looked like a round cookie with a bite out of it. It was the Moon both times, but not the same shape.", 'extension')

# The Moon, the Sun and stars are each the answer four times. Two of the Moon stories are in the day and two at night.
# The story does not name what Cosmo sees.
SAWS = [("It is daytime. Cosmo sees a faint white shape, like a bitten cookie, in the blue sky. It is not too bright to look at.", 'moon', "The Sun is too bright to look at. The faint shape in the daytime sky is the Moon."),
        ("It is daytime. Something in the sky is much too bright to look at. It warms Cosmo's face.", 'sun', "The Sun is too bright to look at, and it gives heat."),
        ("It is nighttime. Cosmo sees tiny dots of light all over the dark sky.", 'stars', "The tiny dots of light in the night sky are stars."),
        ("It is nighttime. A bright, round shape comes up over the hill. Cosmo can look right at it and see gray patches on it.", 'moon', "A bright, round shape with gray patches that is easy to look at in the night sky is the Moon."),
        ("It is the middle of the day. Something in the sky makes dark shadows on the ground and heats the slide.", 'sun', "The Sun makes shadows and gives heat."),
        ("It is late at night. Cosmo counts ten small, twinkling lights high over the house.", 'stars', "The small, twinkling lights in the night sky are stars."),
        ("It is morning, and the sky is light. Above the trees Cosmo sees a white half circle, as pale as a cloud.", 'moon', "The pale half circle in the daytime sky is the Moon."),
        ("It is morning. Something comes up over the hill. Soon it is too bright to look at, and the whole sky is light.", 'sun', "The Sun comes up in the morning and lights the sky."),
        ("It is nighttime. Far from the city, Cosmo sees more tiny lights in the sky than Cosmo can count.", 'stars', "The tiny lights in the night sky are stars."),
        ("It is bedtime, and the sky is dark. One thin, bright curve hangs over the roof. It is far bigger than any dot of light near it.", 'moon', "The thin, bright curve in the night sky is the Moon."),
        ("It is the afternoon. Cosmo puts on a hat and sunglasses, because something in the sky is very bright and hot.", 'sun', "The Sun is very bright and gives heat."),
        ("It is the middle of the night. Cosmo sees little points of light that seem to twinkle.", 'stars', "The little points of light in the night sky are stars.")]
for n, ((story, right, why), place) in enumerate(zip(SAWS, places(len(SAWS), 3, 131)), 1):
    saw(f'c-saw-{n}', story, right, place, why, 'pool:what-did-cosmo-see')

# Pia says four true things, four things that forget the daytime Moon, and four that forget the nights with no Moon to
# see. The three choices are the same in every question.
TELL = {'right': "Yes. Pia is right", 'day': "No. Pia forgot the daytime Moon", 'none': "No. Pia forgot the nights with no Moon to see"}
SAYS = [("Some days I can see the Moon in a light sky.", 'right', "The Moon can sometimes be seen in the day."),
        ("The Moon comes out only at night.", 'day', "The Moon can sometimes be seen in the day too."),
        ("The Moon is out every single night.", 'none', "On some nights the Moon cannot be found."),
        ("The Moon is sometimes out at night and sometimes out in the day.", 'right', "The Moon can sometimes be seen at night and sometimes in the day."),
        ("You can never see the Moon when the sky is light.", 'day', "The Moon can sometimes be seen in a light daytime sky."),
        ("If the sky is dark, you can always find the Moon.", 'none', "On some nights the Moon cannot be found, even in a dark sky."),
        ("On some nights I look and look and cannot find the Moon.", 'right', "On some nights the Moon cannot be found."),
        ("The Moon is only for bedtime.", 'day', "The Moon can sometimes be seen in the day too."),
        ("Every night at bedtime the Moon is there, and it never misses a night.", 'none', "On some nights the Moon cannot be found."),
        ("A Moon in the morning sky can happen.", 'right', "The Moon can sometimes be seen in the day."),
        ("When the Sun is up, the Moon is never in the sky.", 'day', "The Moon can sometimes be seen in the day, while the Sun is up."),
        ("No night is ever without a Moon to see.", 'none', "On some nights the Moon cannot be found.")]
for n, ((claim, right, why), place) in enumerate(zip(SAYS, places(len(SAYS), 3, 132)), 1):
    others = [k for k in ['right', 'day', 'none'] if k != right]
    L.one(f'c-says-{n}', f"Pia says, \"{claim}\" Is Pia right?", put(TELL[right], [TELL[o] for o in (others if n % 2 else others[::-1])], place), place, why, 'pool:is-pia-right')

# In the bank a light sky, a dark sky and no Moon are each the answer four times. Every story says what the sky is like
# and whether Cosmo found the Moon, and the explanation points back to those two things.
DRAWS = [("Cosmo waters the garden under a pale blue sky. The Moon is above the trees.", 'light', "Cosmo saw the Moon, and the sky was pale blue."),
         ("Cosmo rides home late. The sky is black, and the car lights are on. The Moon is over the hill.", 'dark', "Cosmo saw the Moon, and the sky was black."),
         ("Cosmo looks for the Moon under a light sky at lunchtime, and again under a dark sky at bedtime. Cosmo cannot find it either time.", 'none', "Cosmo looked two times and did not find the Moon. A record shows what you really saw."),
         ("Cosmo plays at the park after lunch under a bright blue sky. Cosmo points to the Moon over the swings.", 'light', "Cosmo saw the Moon, and the sky was bright blue."),
         ("Cosmo wakes up long before sunrise. The sky is still black. The Moon shines over the roof.", 'dark', "Cosmo saw the Moon, and the sky was black."),
         ("Cosmo looks up after supper. The sky is dark and stars are out, but Cosmo cannot find the Moon.", 'none', "Cosmo looked and did not find the Moon. A record shows what you really saw."),
         ("On the walk to school the sky is light. The Moon is over the school.", 'light', "Cosmo saw the Moon, and the sky was light."),
         ("The sky is dark, and Cosmo walks to the tent with a flashlight. The Moon is over the lake.", 'dark', "Cosmo saw the Moon, and the sky was dark."),
         ("Thick gray clouds cover the whole sky from morning to bedtime. Cosmo looks four times and never finds the Moon.", 'none', "Clouds hid the sky. Cosmo did not see the Moon, so the record shows a sky with no Moon."),
         ("Cosmo flies a kite in the afternoon. The sky is light blue. Far beyond the kite is the Moon.", 'light', "Cosmo saw the Moon, and the sky was light blue."),
         ("An owl hoots. The sky is black, and Cosmo is in pajamas. The Moon is at the window.", 'dark', "Cosmo saw the Moon, and the sky was black."),
         ("At recess a grown-up picks a spot in the shade, with the Sun behind the school. Cosmo looks at the light blue sky from there. There is no Moon to find.", 'none', "Cosmo looked and did not find the Moon. A record shows what you really saw.")]
for n, ((story, right, why), place) in enumerate(zip(DRAWS, places(len(DRAWS), 3, 133)), 1):
    draw(f'c-draw-{n}', story, right, place, f"{why} Cosmo should draw {DRAW[right][0].lower() + DRAW[right][1:]}.".replace("the Moon", "the Moon").replace("draw the moon", "draw the Moon"), 'pool:moon-notebook')
L.check({"what-did-cosmo-see": 3, "is-pia-right": 2, "moon-notebook": 3}, {"what-did-cosmo-see": 1, "is-pia-right": 1, "moon-notebook": 2},
        ['what-did-cosmo-see', 'is-pia-right', 'moon-notebook'])

NOTES = {
    "estimatedTimeMinutes": "15 to 20 minutes for the lesson, plus a minute or two of sky watching at least four times over several days",
    "howToIntroduce": [
        "Read every part of this lesson aloud. Your child is not expected to read it alone.",
        "Many children, and many grown-ups, think the Moon is only out at night. The best cure is to see it in the daytime. A calendar or weather app that shows moonrise and moonset times will tell you when to look. In the week before a full Moon, look in the afternoon. In the week after a full Moon, look in the morning.",
        "The Moon is safe to look at. The Sun is not. When you look for the daytime Moon, stand so that the Sun is behind you or behind a building.",
        "Start the Moon notebook today: one small drawing per look, with the day and \"day\" or \"night\" written under it. A sky with no Moon is a real record too, so draw it.",
        "Expect cloudy nights and missed looks. That is normal in science. Try again at another time, and say so: \"We could not see it tonight. We will look again.\"",
        "You do not need to explain why the Moon changes shape or why it is out in the day. Noticing is enough at this age.",
        "\"Apply and explain\" takes several days. The app keeps what is typed and does not mark it. Tick each line of the answer key as the notebook fills up. If the Moon has been found only at night or only in the day by the end of the week, your child should say what the record shows, and you can keep watching.",
        "A child who is blind or has low vision can keep the notebook from what a partner reports, and can use raised stickers for the Moon.",
    ],
    "commonMisconceptions": [
        {"misconception": "Thinking the Moon is only out at night.", "coachingPrompt": "Let us look for it this afternoon and draw what we find."},
        {"misconception": "Thinking the daytime Moon is a cloud or the Sun.", "coachingPrompt": "Stop and look down. A grown-up will choose a safe spot with the Sun behind a building. We can use a Moon picture if we are unsure."},
        {"misconception": "Thinking the Moon is gone when it cannot be found.", "coachingPrompt": "We could not find it today. Let us look again tomorrow and see."},
        {"misconception": "Drawing the Moon in the notebook on a time when it was not seen.", "coachingPrompt": "Did you see it this time? The notebook shows only what we really saw."},
    ],
    "checkCoverage": [
        "Each mastery check has 8 questions. Your child passes with no more than 2 wrong. Read each question and its choices aloud.",
        "Three questions tell what Cosmo sees in the day or night sky, without naming it, and ask if it is the Moon, the Sun or stars. In the bank of twelve, each is the answer four times, and two of the Moon stories are in the day and two at night. A check takes three of the twelve, so one check may not have all three.",
        "Two questions tell something a friend, Pia, says about the Moon and ask if she is right. The choices are yes, no because she forgot the daytime Moon, and no because she forgot the nights with no Moon to see.",
        "Three questions tell what the sky was like when Cosmo looked, and whether Cosmo found the Moon, and ask what belongs in the Moon notebook: the Moon in a light sky, the Moon in a dark sky, or a sky with no Moon.",
        "The check shows that your child knows the Moon can be seen in the day and at night. Observing the real Moon is for you to see in the Moon notebook in \"Apply and explain\".",
    ],
}

if __name__ == '__main__':
    print(L.write(sys.argv[1], NOTES, None))
