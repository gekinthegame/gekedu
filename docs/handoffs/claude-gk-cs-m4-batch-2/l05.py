"""Kindergarten Computer Science M4-L05, SC.K.CC.1.1 (parent-reviewed mission): python3 l05.py <candidate root>."""
import sys
from gkcs import Lesson, places, put

L = Lesson(4, 5, "I Like How You...: Giving a Kind, Specific Compliment",
           {"skill": 'gk.computer-science.cc.positive_feedback', "standard": 'SC.K.CC.1.1', "prerequisites": ['SC.K.CO.1.4']})

L.text('goal', 'g-world', "It is show day at the Magnifier Club. Pip holds up a block castle with a red roof. \"Good job,\" says Jo. Pip smiles a little. Then Nora looks closely. \"I like how you made the roof red,\" she says. \"It looks like a real castle.\" Pip smiles a lot. Now Pip knows just what Nora liked.")
L.text('goal', 'g-goal', "Goal: I can give a kind compliment that names something I like in another child's project.")
L.items('goal', 'g-before', ["Think of the project you made, and how it felt to show it.", "A grown-up reads this lesson aloud with you."])
L.word('g-word1', 'Compliment', "Kind words about something a person did or made.")
L.word('g-word2', 'Specific', "Naming one part, such as \"the red roof\", not just \"it is good\".")
L.word('g-word3', 'Feedback', "What you tell someone about their work.")
L.word('g-word4', 'Kind', "Said in a way that helps and does not hurt.")

L.text('teach', 't-head', "A Kind, Specific Compliment")
L.items('teach', 't-chart', [
    "Look closely at the project.",
    "Find one part you really like.",
    "Say it kindly, and name the part: \"I like how you made the roof red.\"",
    "Say it to the person who made it.",
])
L.text('teach', 't-idea1', "1. Feedback is what you tell someone about their work. A compliment is feedback with kind words about what they did or made.")
L.text('teach', 't-idea2', "2. \"Good job\" is kind. But it does not tell the maker what you liked. It is not specific.")
L.text('teach', 't-idea3', "3. A specific compliment names one part. \"I like how you made the roof red.\" \"Your dog has such a waggy tail.\" Now the maker knows what you liked.")
L.text('teach', 't-idea4', "4. To find a part, look closely first. Look at the colors, the shapes, the small parts and the idea.")
L.text('teach', 't-idea5', "5. A compliment is about the work. \"I like your shoes\" is kind, but it is not about the project.")
L.text('teach', 't-idea6', "6. A compliment is true. Pick a part you really do like.")
L.text('teach', 't-idea7', "7. Words that hurt are not a compliment. \"That is ugly\" and \"mine is better\" are not kind.")
L.text('teach', 't-idea8', "8. When someone gives you a compliment, you can say, \"Thank you.\"")
L.text('teach', 't-idea9', "9. The same goes for a message. If a grown-up helps you send a note about a friend's project, make it kind and name a part.")

L.text('worked', 'w1-intro', "Worked Example 1: Pip made a block castle with a red roof. Jo says, \"Good job.\" Is that specific?")
L.step('w1-s1', "\"Good job\" is kind. Does it name a part of the castle? No.")
L.step('w1-s2', "It is kind, but it is not specific.")
L.text('worked', 'w2-intro', "Worked Example 2: How can Jo make the compliment specific?")
L.step('w2-s1', "Jo looks closely. The castle has a red roof, four towers and a door that opens.")
L.step('w2-s2', "Jo picks a part: \"I like the door that opens. That is clever.\"")
L.text('worked', 'w3-intro', "Worked Example 3: Sam looks at Pip's castle and says, \"I like your hat.\" Is that a compliment on the project?")
L.step('w3-s1', "It is kind. But the hat is not part of the castle.")
L.step('w3-s2', "It is not about the work. Sam can look at the castle and name a part of it.")


def ask(id, prompt, right, wrongs, place, why, where, **more):
    L.one(id, prompt, put(right, wrongs, place), place, why, where, **more)


ask('gp1', "What is a compliment?", "Kind words about what someone did or made", ["A kind of block", "Words that hurt"], 3,
    "A compliment is kind words about something a person did or made.", 'guided', hint="What did Nora give Pip?")
ask('gp2', "Which compliment is specific?", "I like how you made the roof red", ["Good job", "Nice"], 1,
    "It names a part: the red roof.", 'guided', hint="Which one names a part?")
ask('gp3', "What do you do before you give a compliment on a project?", "Look closely at it", ["Close your eyes", "Walk away"], 2,
    "Look closely first, to find a part you like.", 'guided', hint="Look at the first line of the chart.")

ask('ip1', "What does \"specific\" mean here?", "Naming one part", ["Saying it very loudly", "Saying nothing"], 2, "Specific means naming one part, not just \"it is good.\"", 'independent')
ask('ip2', "Jo says, \"Good job.\" What is true about that?", "It is kind, but it does not name a part", ["It is not kind", "It names three parts"], 1, "\"Good job\" is kind, but it is not specific.", 'independent')
ask('ip3', "Mia made a clay cat. Sam says, \"I like your shoes.\" What is true about that?", "It is not about her project", ["It names a part of the cat", "It is not kind"], 3, "Shoes are not part of the clay cat.", 'independent')
ask('ip4', "Ben drew a rocket with orange fire. Which compliment is kind and specific?", "The orange fire looks so hot!", ["It is OK, I guess", "Good, good, good"], 2, "It names a part: the orange fire.", 'independent')
ask('ip5', "Someone gives you a compliment. What can you say?", "Thank you", ["Go away", "I know"], 1, "You can say, \"Thank you.\"", 'independent')
ask('ip6', "Is \"mine is better\" a compliment?", "No. It is not kind", ["Yes. It names a part", "Yes. It is kind"], 3, "Words that hurt are not a compliment.", 'independent')
ask('ip7', "Should a compliment be true?", "Yes. Pick a part you really like", ["No. Say anything at all", "No. Make it up"], 2, "A compliment is true.", 'independent')
ask('ip8', "Who do you say the compliment to?", "The person who made the project", ["Nobody", "Only yourself"], 1, "Say it to the person who made it.", 'independent')

L.written('ae1', "Mission: give a real compliment. Look at a project made by another child, such as a brother, sister, cousin or friend. One: look closely. Two: find one part you really like. Three: tell the child who made it, kindly, and name the part. Start with \"I like how you...\" if that helps. You can say it, sign it or point to the part and show that you like it. If no other child is near, practice on a project your grown-up made. That is practice only. The mission stays open until you can do it with another child. A grown-up may type what you said.",
          ["The project was made by another child. A compliment on an adult's project is practice, and the mission stays open.", "The compliment was kind.",
           "It was about the other child's work, not their clothes or the child's own project.", "It named a specific part, not only \"good job\".",
           "The child gave it to the maker, by speech, sign, pointing or a communication aid. You did not supply the words."],
          "My cousin made a paper boat. I said, I like how you put a flag on top, it looks like a pirate ship. She said thank you.", 'apply')
L.written('ext1', "Give two more compliments this week. Each one is on something another person made: a drawing, a meal, a block building, a song. Each one names a part. Then tell your grown-up how the person looked when they heard it. A grown-up may type what you said. On the printed page, you may draw one of the things you liked.",
          ["Gives two compliments on things people made.", "Each one is kind.", "Each one names a part.", "Says how the person looked or what they said."],
          "I told Dad the soup had good carrots. He laughed. I told Ben his tower had a cool window. He showed me how he made it.", 'extension')

# Another child's project is described, and three things someone could say. Only one is kind, about the work and
# names a part. The wrong ones are kind but name no part (V), about something that is not the work (O), or not
# kind (U). Each question has two of those three.
SAY = [("Pip made a block castle with a red roof. Which is a kind, specific compliment?", "The red roof looks so real!", ["Good job, Pip. Good job!", "Your socks are so stripy!"], "It is kind and names a part: the red roof."),
       ("Mia painted a whale with a big spout of water. Which is a kind, specific compliment?", "I like how high the water goes", ["The whale is a funny, lumpy blob", "That is very, very nice, Mia"], "It is kind and names a part: the spout of water."),
       ("Ben made a clay snake with green dots. Which is a kind, specific compliment?", "The green dots are so neat", ["I have a much longer snake!", "Nice one, Ben. Really nice!"], "It is kind and names a part: the green dots."),
       ("Ana drew a bus with six round wheels. Which is a kind, specific compliment?", "You drew every wheel so round", ["I like your new blue hair clip", "Buses do not look like that one"], "It is kind and names a part: the round wheels."),
       ("Leo built a block bridge that a toy car can go under. Which is a kind, specific compliment?", "A car fits under it! So smart", ["Good work, Leo. Good work", "Your bridge is too wobbly"], "It is kind and names a part: the space under the bridge."),
       ("Tam recorded a song with a fast clapping part. Which is a kind, specific compliment?", "The fast clapping made me dance", ["I like your shirt", "Great. That was just great, Tam!"], "It is kind and names a part: the fast clapping."),
       ("Sam made a paper mask with long whiskers. Which is a kind, specific compliment?", "Those long whiskers look just like a real cat's", ["That mask is a bit silly and too big", "Good job"], "It is kind and names a part: the whiskers."),
       ("Jo drew a garden with a tiny snail on a leaf. Which is a kind, specific compliment?", "I love the tiny snail on the leaf", ["Wow. Wow. Wow. Wow. Wow", "Mine has more flowers"], "It is kind and names a part: the tiny snail."),
       ("Mia made a clay bowl with a wavy edge. Which is a kind, specific compliment?", "The wavy edge is so pretty", ["Your dog is cute", "I like it, I like it a lot, I do"], "It is kind and names a part: the wavy edge."),
       ("Ben used a drawing app to make a robot with a heart on its chest. Which is a kind, specific compliment?", "The heart makes the robot look friendly", ["That is good", "The robot has a very strange, wrong head"], "It is kind and names a part: the heart."),
       ("Ana built a tall block tower with a flag on top. Which is a kind, specific compliment?", "I like the flag", ["It is nice. It is so, so nice", "I like your backpack a lot"], "It is kind and names a part: the flag."),
       ("Leo painted a night sky with a yellow moon. Which is a kind, specific compliment?", "Your yellow moon really glows", ["Super. Just super, Leo. Super!", "The sky is a big mess of paint"], "It is kind and names a part: the yellow moon.")]
for n, ((prompt, right, wrongs, why), place) in enumerate(zip(SAY, places(len(SAY), 3, 451)), 1):
    ask(f'c-say-{n}', prompt, right, wrongs if n % 2 else wrongs[::-1], place, why, 'pool:which-compliment')

# One thing a child says about another child's project; the child sorts it. The three choices are the same in every
# question and each is right four times.
SORT = {'s': "Kind and specific", 'v': "Kind, but not specific", 'u': "Not kind"}
SAID = [("Mia shows her drawing of a horse. Sam says, \"The mane looks like it is blowing in the wind.\"", 's', "It is kind and names a part: the mane."),
        ("Ben shows his block garage. Ana says, \"Good job.\"", 'v', "It is kind, but it names no part."),
        ("Leo shows his clay frog. Tam says, \"That does not look like a frog at all.\"", 'u', "Those words hurt. They are not kind."),
        ("Jo shows her painting of a boat. Pip says, \"Nice.\"", 'v', "It is kind, but it names no part."),
        ("Sam shows his paper crown. Mia says, \"I like the pointy tops. They look like mountains.\"", 's', "It is kind and names a part: the pointy tops."),
        ("Ana shows her song. Ben says, \"Mine is way better than yours.\"", 'u', "Those words hurt. They are not kind."),
        ("Tam shows her drawing of a cake. Leo says, \"You put a candle for every year. I counted five.\"", 's', "It is kind and names a part: the candles."),
        ("Pip shows a clay cup. Jo says, \"That is ugly.\"", 'u', "Those words hurt. They are not kind."),
        ("Mia shows her block zoo. Sam says, \"I like it.\"", 'v', "It is kind, but it names no part."),
        ("Ben shows his robot picture. Ana says, \"The buttons on its tummy are so colorful.\"", 's', "It is kind and names a part: the buttons."),
        ("Leo shows his paper plane. Tam says, \"Great work.\"", 'v', "It is kind, but it names no part."),
        ("Jo shows her painting of a tree. Pip says, \"Why did you make it so messy?\"", 'u', "Those words hurt. They are not kind.")]
for n, ((prompt, kind, why), place) in enumerate(zip(SAID, places(len(SAID), 3, 452)), 1):
    wrongs = [SORT[k] for k in SORT if k != kind]
    ask(f'c-sort-{n}', f"{prompt} What kind of feedback is that?", SORT[kind], wrongs if n % 2 else wrongs[::-1], place, why, 'pool:what-kind-of-feedback')

# About compliments and feedback.
IDEAS = [("Why is a specific compliment better than only \"good job\"?", "The maker knows what you liked", ["It takes much longer to say", "It is a secret"], "A specific compliment tells the maker what you liked."),
         ("How do you find a part to name?", "Look closely at the project", ["Look far out of the window instead", "Guess with your eyes shut"], "Look closely at the colors, the shapes, the small parts and the idea."),
         ("Sam does not like anything about the color of Mia's painting. He does like the smiling sun in it. What can he say?", "I like the smiling sun", ["I love the color you used the most", "It is bad"], "A compliment is true. Sam names a part he really likes."),
         ("Pip gives Jo a kind, specific compliment. How might Jo feel?", "Glad that Pip looked closely", ["Sad that Pip looked at her work", "Cross that Pip said anything at all"], "A kind, specific compliment shows that you looked and cared."),
         ("What is feedback?", "What you tell someone about their work", ["A snack for after a show", "A way to feed a cat"], "Feedback is what you tell someone about their work."),
         ("Ana's dad helps her send a note about her cousin's drawing. What does a good note say?", "I like the purple cat you drew", ["I did not look at your drawing at all", "Mine is nicer"], "A note is like a spoken compliment: kind, and it names a part."),
         ("Ben gets a compliment on his tower. What can he say?", "Thank you", ["Go and look at something else now", "I know. Mine is the best one"], "When someone gives you a compliment, you can say thank you."),
         ("Which one is about the project?", "Your tower has a clever door", ["Your jacket is so soft", "Your lunch box is shiny"], "The door is part of the tower. A jacket and a lunch box are not."),
         ("Leo wants to give a compliment, but he has not looked at the project yet. What does he do first?", "He looks at it closely", ["He says \"good job\" fast", "He talks about his own"], "Look closely first."),
         ("Is \"I like how you made the wings sparkle\" specific?", "Yes. It names the wings", ["No. It names no part at all", "No. It is not kind"], "It names a part: the sparkly wings.")]
for n, ((prompt, right, wrongs, why), place) in enumerate(zip(IDEAS, places(len(IDEAS), 3, 453)), 1):
    ask(f'c-idea-{n}', prompt, right, wrongs if n % 2 else wrongs[::-1], place, why, 'pool:about-compliments')
L.check({"which-compliment": 3, "what-kind-of-feedback": 3, "about-compliments": 2}, {"which-compliment": 1, "what-kind-of-feedback": 2, "about-compliments": 1},
        ['which-compliment', 'what-kind-of-feedback', 'about-compliments'])

NOTES = {
    "estimatedTimeMinutes": "15 minutes for the lesson. The mission takes a few minutes whenever your child is next with another child who has made something",
    "howToIntroduce": [
        "Read every part of this lesson aloud. Your child is not expected to read it alone.",
        "This lesson is a mission that you review. The standard asks children to provide positive feedback, and expects specific compliments on peer projects. The questions on the screen are practice. The mission completes the lesson.",
        "The mission: your child looks at a project made by another child, such as a brother, sister, cousin or friend, and gives a compliment that names something specific in it. \"I like how you made the roof red,\" not only \"good job\".",
        "What you check: the compliment was kind, it was about the other child's work, and it named a specific part.",
        "If no other child is available, your child may compliment a project you made. That is a rehearsal. Record it as practice. The mission stays open until your child can do it with another child. A video call with a cousin who holds up a drawing counts, with you there.",
        "Do not supply the words. You may ask, \"What do you see? Which part do you like?\" and then let your child speak, sign or point.",
        "The compliment has to be true. If your child does not like the project much, help them look for one small part they do like, not pretend.",
        "A child who does not speak may sign, use a communication aid, or point to the part and show pleasure. Naming the part by pointing counts.",
        "The other child may be shy or may not answer. That is fine. The mission is about what your child gives.",
        "The project your child made in the last lesson can be shown at the same time, so both children give and get a compliment.",
        "The app keeps what is typed in \"Apply and explain\" and does not mark it. Tick each line of the answer key as you see it.",
    ],
    "commonMisconceptions": [
        {"misconception": "Thinking \"good job\" is all a compliment needs.", "coachingPrompt": "That was kind. Which part did you like? Tell them that part."},
        {"misconception": "Complimenting the person's clothes or toys and not the work.", "coachingPrompt": "That is kind. Now look at what they made. What do you like in it?"},
        {"misconception": "Turning the talk to their own project.", "coachingPrompt": "We will get to yours. Right now, what do you see in theirs?"},
        {"misconception": "Saying something untrue to be nice.", "coachingPrompt": "Find one part you really like, even a small one."},
    ],
    "checkCoverage": [
        "Each mastery check has 8 questions. Your child passes with no more than 2 wrong. Read each question and its choices aloud.",
        "Three questions describe another child's project and ask which of three things to say is a kind, specific compliment.",
        "Three questions give one thing a child said and ask what kind of feedback it is: kind and specific; kind, but not specific; or not kind.",
        "Two questions ask about compliments: why to name a part, looking first, telling the truth and saying thank you.",
        "The check is practice in telling a specific compliment from a vague or unkind one. It does not show your child giving one. The mission in \"Apply and explain\" does, and it is what completes this lesson.",
    ],
}

if __name__ == '__main__':
    print(L.write(sys.argv[1], NOTES, None))
