"""Kindergarten Computer Science M2-L06, SC.K.HS.2.1: python3 l06.py <candidate root>."""
import sys
from gkcs import Lesson, places, put

L = Lesson(2, 6, "Eyes and Ears: How Screens and Headphones Feel",
           {"skill": 'gk.computer-science.hs.technology_and_senses', "standard": 'SC.K.HS.2.1', "prerequisites": ['SC.K.CO.1.2']})

L.text('goal', 'g-world', "Nova has watched the Skybridge map screen all morning. Her eyes feel tired and dry. Her headphones are loud, and she did not hear Captain Dad call her name. \"Time to rest your eyes and ears,\" he says. Nova looks out of the window at a far-off cloud. That feels better.")
L.text('goal', 'g-goal', "Goal: I can tell how technology helps my senses, and how too much can bother them.")
L.items('goal', 'g-before', ["Name your five senses: seeing, hearing, touching, smelling and tasting.", "A grown-up reads this lesson aloud with you."])
L.word('g-word1', 'Senses', "Seeing, hearing, touching, smelling and tasting. They tell you about the world.")
L.word('g-word2', 'Technology', "Tools and machines that people make to help them, such as a tablet or headphones.")
L.word('g-word3', 'Volume', "How loud or quiet a sound is.")
L.word('g-word4', 'Rest', "To stop for a while so that your body can feel better.")

L.text('teach', 't-head', "Technology and Your Five Senses")
L.items('teach', 't-chart', [
    "Seeing. Helps: pictures, and faces of people far away. Too much: eyes can feel tired or dry.",
    "Hearing. Helps: music, stories and voices. Too loud: ears can hurt.",
    "Touching. Helps: a tap or a swipe makes things happen. Too long: hands and neck can feel sore.",
    "Smelling and tasting. A screen cannot give you a smell or a taste.",
])
L.text('teach', 't-idea1', "1. Technology can help your senses. A screen lets you see pictures, and the face of someone far away. Speakers and headphones let you hear music, stories and voices.")
L.text('teach', 't-idea2', "2. A touch screen works with your sense of touch. You tap or swipe, and things happen. Some game controllers shake so that you feel the game in your hands.")
L.text('teach', 't-idea3', "3. Technology helps people whose senses work in different ways. Hearing aids make sounds louder for a person who does not hear well. A phone can read words out loud for a person who cannot see them. Words on a screen can be made bigger.")
L.text('teach', 't-idea4', "4. A screen cannot give you a smell or a taste. You can see a cake in a video, but you cannot smell it or taste it.")
L.text('teach', 't-idea5', "5. Too much can bother your senses. When you look at a screen for a long time, your eyes can feel tired or dry. To rest them, look away at something far off, and blink.")
L.text('teach', 't-idea6', "6. Sound that is too loud can hurt your ears. Keep the volume low. A good check: with headphones on, you should still hear a person who talks to you. A grown-up can help you set the volume.")
L.text('teach', 't-idea7', "7. When you hold a device for a long time, your hands and neck can feel sore. Put it down, stretch and move.")
L.text('teach', 't-idea8', "8. Listen to your body. If your eyes hurt, your ears hurt or ring, or your head aches, stop and tell a grown-up.")

L.text('worked', 'w1-intro', "Worked Example 1: Nova's grandma lives far away. On a video call, which senses does the helper tablet help Nova use?")
L.step('w1-s1', "The screen shows Grandma's face. Nova sees her. The speaker plays Grandma's voice. Nova hears her.")
L.step('w1-s2', "The tablet helps Nova see and hear Grandma. Nova cannot smell Grandma's soup through the screen.")
L.text('worked', 'w2-intro', "Worked Example 2: Tam has played a tablet game for a long time. Tam's eyes feel tired and dry. What can Tam do?")
L.step('w2-s1', "Looking at a screen for a long time can make eyes feel tired or dry.")
L.step('w2-s2', "Tam puts the tablet down, looks at something far away and blinks. Tam rests.")
L.text('worked', 'w3-intro', "Worked Example 3: Nova has headphones on. Captain Dad says her name, and she does not hear him. What does that tell Nova?")
L.step('w3-s1', "With headphones on, you should still hear a person who talks to you.")
L.step('w3-s2', "The sound is too loud. Nova asks Captain Dad to help her turn the volume down.")


def ask(id, prompt, right, wrongs, place, why, where, **more):
    L.one(id, prompt, put(right, wrongs, place), place, why, where, **more)


ask('gp1', "Which sense does a screen help you use?", "Seeing", ["Smelling", "Tasting"], 1,
    "A screen shows pictures. You see them.", 'guided', hint="What do you do with your eyes?")
ask('gp2', "Sam's eyes feel tired after a long show. What can Sam do?", "Look away at something far off", ["Move closer to the screen", "Watch a longer show"], 3,
    "To rest your eyes, look away at something far off, and blink.", 'guided', hint="Look at idea 5.")
ask('gp3', "Mia sees a pizza in a video. Can she smell it?", "No. A screen cannot give a smell", ["Yes, if the sound is loud", "Yes, if she sits close"], 2,
    "A screen cannot give you a smell or a taste.", 'guided', hint="Look at the last line of the chart.")

ask('ip1', "What do headphones help you do?", "Hear music and stories", ["Taste your lunch", "Smell the flowers"], 2, "Headphones let you hear music, stories and voices.", 'independent')
ask('ip2', "What can sound that is too loud do?", "Hurt your ears", ["Help your ears grow", "Make your eyes see more"], 1, "Sound that is too loud can hurt your ears.", 'independent')
ask('ip3', "Ben taps a picture on a touch screen and it opens. Which sense did Ben use to make that happen?", "Touching", ["Tasting", "Smelling"], 3, "A touch screen works with your sense of touch.", 'independent')
ask('ip4', "Tam's grandpa does not hear well. What technology helps him hear?", "Hearing aids", ["A flashlight", "A bigger screen"], 1, "Hearing aids make sounds louder for a person who does not hear well.", 'independent')
ask('ip5', "Ana has held the tablet for a long time. Her neck feels sore. What can she do?", "Put it down, stretch and move", ["Hold it lower and keep going", "Bend her neck more"], 2, "When you hold a device for a long time, your hands and neck can feel sore. Put it down, stretch and move.", 'independent')
ask('ip6', "Leo's ears ring after a loud game. What should Leo do?", "Stop and tell a grown-up", ["Turn the sound up", "Play one more loud game"], 3, "If your ears hurt or ring, stop and tell a grown-up.", 'independent')
ask('ip7', "Who can help you set the volume on headphones?", "A grown-up", ["Nobody. Loudest is best", "The headphones do it by magic"], 1, "A grown-up can help you set the volume.", 'independent')
ask('ip8', "Sam's aunt cannot see the words on her phone. How can her phone help?", "It can read the words out loud", ["It can make the words smell", "It can turn itself off"], 2, "A phone can read words out loud for a person who cannot see them.", 'independent')

L.written('ae1', "Talk and show with a grown-up. One: tell one way technology helps a sense. Two: tell one way too much can bother a sense. Three: show an eye rest. Look away from any screen at something far off and blink slowly five times. If you do not use your eyes to see, show how you rest your ears or hands. Four: with a grown-up holding the device, listen to a sound and help choose a volume that lets you still hear your grown-up talk. A grown-up changes the volume, not you. On a screen, a grown-up may type for you. On the printed page, you may draw and a grown-up may write your words.",
          ["Tells one way technology helps a sense, such as seeing Grandma on a call or hearing a story.", "Tells one way too much can bother a sense, such as tired eyes or sore ears.",
           "Shows a rest: looks away at something far off and blinks, or rests ears or hands in the way that fits the child.", "Helps choose a volume, by words, signs or pointing, at which they can still hear or notice you. You change the volume.",
           "Says what to do if eyes, ears or head hurt: stop and tell a grown-up."],
          "The tablet helps me see Grandma. Too loud can hurt my ears. I looked at the tree far away and blinked five times. That one is too loud. This one is good, I can hear you. If my ears hurt I stop and tell you.", 'apply')
L.written('ext1', "Be a senses detective at home. With a grown-up, find three pieces of technology, such as a TV, a phone, a doorbell or a radio. For each one, say which sense it helps you use. Then answer: did you find any technology that gives you a smell or a taste? On a screen, a grown-up may type what you find. On the printed page, draw the three things and a grown-up may write the senses.",
          ["Finds three real pieces of technology. Pointing counts.", "Names a sense each one helps: seeing, hearing or touching.", "Says whether any of them gives a smell or a taste, and gives an example.", "Does not touch or switch on anything without your yes."],
          "The TV helps me see and hear. The doorbell helps me hear. The phone buzzes and I feel it. None of them gives a smell or a taste. I can see cookies on TV but I cannot smell them.", 'extension')

# How technology helps a sense. Each story has its own right answer; the wrong choices name things the technology
# in the story does not do.
HELPS = [("Mia's grandma lives far away. They talk on a video call. How does the screen help Mia?", "Mia can see Grandma's face", ["Mia can smell Grandma's soup", "Mia can taste a pie"], "A screen shows pictures. Mia sees her grandma. A screen cannot give a smell or a taste."),
         ("Sam puts on headphones and plays a story. How do the headphones help Sam?", "Sam can hear the story", ["Sam can see in the dark with them on", "Sam can taste it"], "Headphones play sound. Sam hears the story."),
         ("Ben's grandpa does not hear well. He wears hearing aids. How do they help him?", "They make sounds louder for him", ["They make food taste sweet", "They make his eyes see far"], "Hearing aids make sounds louder for a person who does not hear well."),
         ("Tam's aunt is blind. Her phone reads her messages out loud. How does the phone help her?", "She can hear the words", ["She can see the words on the screen much better", "She can feel the words get warm"], "A phone can read words out loud for a person who cannot see them."),
         ("The words in Ana's story are too small for her to see. Her dad makes them bigger on the screen. How does that help Ana?", "She can see the words better", ["She can hear the birds", "She can feel the words get warm"], "Words on a screen can be made bigger so they are easier to see."),
         ("Leo's game controller shakes when his car hits a bump. How does that help Leo?", "He can feel the bump in his hands", ["He can see the bump", "He can hear the car"], "Some game controllers shake so that you feel the game in your hands."),
         ("Sam swipes a finger across the tablet and the page turns. Which sense makes the page turn?", "His sense of touch", ["His good sense of smell", "His sense of taste and his hearing"], "A touch screen works with your sense of touch."),
         ("Mia's class watches a video of a whale in the sea. How does the screen help the class?", "They can see an animal that is far away", ["They can smell the sea", "They can feel that the water is cold"], "A screen lets you see things that are far away."),
         ("Ben's phone buzzes in his dad's pocket. His dad cannot hear it, but he knows a call is coming. How?", "He feels the buzz", ["He sees the phone through his pocket", "He hears it ring loudly"], "A buzz is something you feel. That is the sense of touch."),
         ("Tam's teacher turns on the words at the bottom of a video for a girl who is deaf. How do the words help her?", "She can read what the people say", ["She can hear what they say", "She can feel the video"], "Words on the screen let a person who cannot hear read what is said."),
         ("Ana's dad plays a song on the speaker and the family dances. How does the speaker help them?", "They can all hear the music", ["They can all taste the song as it plays", "They can see farther"], "A speaker plays sound for everyone in the room to hear."),
         ("Leo sees a cake in a cooking video. Which of these can the screen give Leo?", "A picture of the cake", ["The warm smell of the cake", "The sweet taste of the cake"], "A screen can show a picture. It cannot give you a smell or a taste.")]
for n, ((prompt, right, wrongs, why), place) in enumerate(zip(HELPS, places(len(HELPS), 3, 261)), 1):
    ask(f'c-helps-{n}', prompt, right, wrongs, place, why, 'pool:how-technology-helps')

# Too much, and what to do about it.
CARE = [("Sam has watched shows for a long time. His eyes feel tired. What can Sam do?", "Look at something far away and blink", ["Rub his eyes hard", "Sit closer"], "To rest your eyes, look away at something far off, and blink."),
        ("Mia has headphones on. Her mom talks to her, and Mia cannot hear her at all. What does that tell Mia?", "The sound is too loud", ["Her mom is talking too quietly", "The headphones are the wrong color"], "With headphones on, you should still hear a person who talks to you."),
        ("After a loud game, Ben's ears ring. What should Ben do?", "Stop and tell a grown-up", ["Play the game again, but louder", "Wait for it to ring more and then play on"], "If your ears hurt or ring, stop and tell a grown-up."),
        ("Tam holds the tablet very close to her face. Her eyes feel sore. What can Tam do?", "Hold it farther back and take a rest", ["Hold it closer", "Open her eyes wide"], "Holding a screen farther back and resting can help your eyes."),
        ("Ana has played on a phone for a long time. Her hands and neck feel sore. What can Ana do?", "Put it down and stretch", ["Grip the phone harder with both hands", "Bend her head down more and keep playing"], "When you hold a device for a long time, your hands and neck can feel sore. Put it down, stretch and move."),
        ("Leo wants his music louder. It is so loud now that the boy next to him can hear it from Leo's headphones. What should Leo do?", "Ask a grown-up to help turn it down", ["Turn it all the way up", "Give the boy headphones too"], "Sound that is too loud can hurt your ears. A grown-up can help you set the volume."),
        ("Sam's head aches after a long time on the computer. What should Sam do?", "Stop, rest and tell a grown-up", ["Keep going until the game is over", "Start a new game"], "If your head aches, stop and tell a grown-up."),
        ("Mia's eyes feel dry while she watches a show. What often happens when we look at a screen for a long time?", "Our eyes can get tired and dry", ["Our eyes get stronger every minute", "Our ears get dry"], "When you look at a screen for a long time, your eyes can feel tired or dry."),
        ("Ben's dad says, \"Your eyes need a rest.\" Which one rests Ben's eyes?", "Looking out of the window at a tree", ["Looking at a phone", "Looking at a bigger screen"], "To rest your eyes, look away from screens at something far off."),
        ("Tam is about to put on headphones. Who can help her set a volume that is kind to her ears?", "A grown-up", ["Nobody. She should guess and hope", "The loudest song"], "A grown-up can help you set the volume."),
        ("Ana watches a show, and the TV is very loud. Her ears do not like it. What can Ana do?", "Ask for the volume to be turned down", ["Put her ear on the TV", "Ask for it to be louder so she gets used to it"], "Keep the volume low. Sound that is too loud can hurt your ears."),
        ("Leo has played a tablet game for a long time. His eyes, hands and neck all feel fine. His dad says, \"Time for a rest.\" Why is a rest still a good idea?", "Rests keep eyes and body feeling good", ["Rests break the tablet", "It is not. He should play until something hurts"], "Rests help before anything hurts. You do not have to wait until your eyes or body feel bad.")]
for n, ((prompt, right, wrongs, why), place) in enumerate(zip(CARE, places(len(CARE), 3, 262)), 1):
    ask(f'c-care-{n}', prompt, right, wrongs, place, why, 'pool:too-much-and-what-to-do')

# About technology and the senses.
IDEAS = [("Which two senses does a video call help you use the most?", "Seeing and hearing", ["Smelling and tasting", "Tasting and touching"], "On a video call you see a face and hear a voice."),
         ("Which senses can a screen not reach?", "Smelling and tasting", ["Seeing", "Seeing and hearing with the sound on"], "A screen cannot give you a smell or a taste."),
         ("Can technology help a person who does not hear well?", "Yes. Hearing aids make sounds louder", ["No. Nothing can help", "No. Technology is only for games"], "Hearing aids make sounds louder for a person who does not hear well."),
         ("What can happen to your eyes when you look at a screen for a long time?", "They can feel tired or dry", ["They can change color", "They can start to hear sounds"], "When you look at a screen for a long time, your eyes can feel tired or dry."),
         ("What is volume?", "How loud or quiet a sound is", ["How big a screen is", "How heavy a pair of headphones is"], "Volume is how loud or quiet a sound is."),
         ("What is a good check for headphones?", "You can still hear a person who talks to you", ["You cannot hear anything else", "The sound shakes your head"], "With headphones on, you should still hear a person who talks to you."),
         ("Does technology only bother your senses?", "No. It helps them too", ["Yes. It only bothers them", "Yes. It never helps anyone at all"], "Technology can help your senses, and too much can bother them."),
         ("Your eyes hurt while you use a tablet. What should you do?", "Stop and tell a grown-up", ["Keep going", "Hide it and keep going in another room"], "If your eyes hurt, stop and tell a grown-up."),
         ("Which sense do you use when you tap a touch screen?", "Touch", ["Smell", "Taste"], "A touch screen works with your sense of touch."),
         ("When is a good time to rest your eyes from a screen?", "Before they hurt, and any time they feel tired", ["Only when a show ends", "Never"], "Rests help before anything hurts.")]
for n, ((prompt, right, wrongs, why), place) in enumerate(zip(IDEAS, places(len(IDEAS), 3, 263)), 1):
    ask(f'c-idea-{n}', prompt, right, wrongs, place, why, 'pool:about-technology-and-senses')
L.check({"how-technology-helps": 3, "too-much-and-what-to-do": 3, "about-technology-and-senses": 2}, {"how-technology-helps": 1, "too-much-and-what-to-do": 2, "about-technology-and-senses": 1},
        ['how-technology-helps', 'too-much-and-what-to-do', 'about-technology-and-senses'])

NOTES = {
    "estimatedTimeMinutes": "20 minutes, in one or two short sittings, with about 5 minutes of showing an eye rest and choosing a volume together",
    "howToIntroduce": [
        "Read every part of this lesson aloud. Your child is not expected to read it alone.",
        "The standard asks children to explore how technology affects the five senses, for good and for bad. The lesson gives both sides for seeing, hearing and touching, and says that a screen gives no smell and no taste.",
        "Start with the helpful side, so that the lesson is not a list of warnings: a video call with someone far away, a story through headphones, bigger words, hearing aids, a phone that reads aloud.",
        "The lesson says that eyes can feel tired or dry after a long time on a screen, that sound that is too loud can hurt ears, and that hands and neck can feel sore. It gives no number of minutes and no volume number. Those are for you, and for your child's doctor if you have questions.",
        "The headphone check in the lesson is a simple one for this age: with headphones on, your child should still hear you when you talk at a normal voice. You set the volume. Your child does not need to touch the control.",
        "If your child uses glasses, hearing aids or other supports, they keep them on for this lesson. If your child does not see or does not hear, use the senses your child does use, and skip any step that does not fit. The answer key allows this.",
        "If your child often has sore eyes, headaches or ringing ears, with or without screens, that is a question for a doctor, not for this lesson.",
        "The questions on the screen cannot see your child rest their eyes. \"Apply and explain\" is where you see it. The app keeps what is typed and does not mark it. Tick each line of the answer key as you see or hear it.",
    ],
    "commonMisconceptions": [
        {"misconception": "Thinking technology is only bad for your senses, or only good.", "coachingPrompt": "How does the tablet help you see Grandma? And how do your eyes feel after a long show?"},
        {"misconception": "Thinking louder is better.", "coachingPrompt": "Can you hear me with those on? If not, what does that tell us?"},
        {"misconception": "Thinking you should wait until something hurts before you rest.", "coachingPrompt": "Do we wait until we are very hungry to eat? When could you rest your eyes?"},
        {"misconception": "Thinking a screen can give a smell or a taste because the food looks real.", "coachingPrompt": "Put your nose near the picture. What do you smell?"},
    ],
    "checkCoverage": [
        "Each mastery check has 8 questions. Your child passes with no more than 2 wrong. Read each question and its choices aloud.",
        "Three questions tell a short story and ask how the technology in it helps a sense.",
        "Three questions tell a story about too much, such as tired eyes or loud sound, and ask what to do or what it means.",
        "Two questions ask about technology and the senses in general.",
        "The check shows that your child knows both sides. It cannot show whether your child rests their eyes or keeps the sound low. That is for you to see in \"Apply and explain\" and afterward.",
    ],
}

if __name__ == '__main__':
    print(L.write(sys.argv[1], NOTES, None))
