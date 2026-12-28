"""Kindergarten Computer Science M2-L04, SC.K.HS.1.4: python3 l04.py <candidate root>."""
import sys
from gkcs import Lesson, places, put

L = Lesson(2, 4, "Keep It Private: Information We Do Not Share",
           {"skill": 'gk.computer-science.hs.private_information', "standard": 'SC.K.HS.1.4', "prerequisites": ['SC.K.HS.1.1']})

L.text('goal', 'g-world', "Nova is making an All About Me poster for the hallway at Skybridge School. Anyone who walks by can read it. She writes, \"I like green. I like owls.\" Then she starts to write where she lives. \"Wait,\" says Nova. \"That is private.\" She puts her pencil down and asks Captain Dad.")
L.text('goal', 'g-goal', "Goal: I can tell which information is private, and why I do not share it online or in person.")
L.items('goal', 'g-before', ["Think of the three steps: stop, do not answer, tell.", "A grown-up reads this lesson aloud with you."])
L.word('g-word1', 'Information', "Things that can be known or told about a person, a place or a thing.")
L.word('g-word2', 'Private', "Not for everyone. For you and your parent or guardian.")
L.word('g-word3', 'Share', "To tell or show something to another person.")
L.word('g-word4', 'Guardian', "The grown-up who takes care of you the way a parent does.")

L.text('teach', 't-head', "Fine to Share, or Private?")
L.items('teach', 't-chart', [
    "Fine to share: your favorite color, an animal you like, a joke, a game you like.",
    "Private, about you: your full name, your home address, your phone number, your school.",
    "Private, about your family: a password, where a spare key is kept, when your family will be away, the numbers on a bank card.",
    "Not sure? Say, \"I have to ask my grown-up first.\"",
])
L.text('teach', 't-idea1', "1. Information is what can be known or told. Some information is fine to share. You can tell a new friend your favorite color, an animal you like, or a joke.")
L.text('teach', 't-idea2', "2. Some information is private. Private means it is not for everyone. It is for you and your parent or guardian.")
L.text('teach', 't-idea3', "3. Your full name, your home address, your phone number and the name of your school are private. They tell a person who you are and where to find you.")
L.text('teach', 't-idea4', "4. Some family information is private too: a password, where a spare key is kept, when your family will be away, and the numbers on a grown-up's bank card. They could let someone get into your home, your things or your family's money.")
L.text('teach', 't-idea5', "5. The rule is the same online and in person. A player in a game, a box on a screen, a caller on the phone or a person at the park may ask. Private stays private.")
L.text('teach', 't-idea6', "6. Your parent or guardian decides who may know. They may say, \"You can tell the doctor,\" or, \"You can tell your teacher.\" Then it is fine to tell that person.")
L.text('teach', 't-idea7', "7. If someone asks and you are not sure, say, \"I have to ask my grown-up first.\" Then go and ask.")
L.text('teach', 't-idea8', "8. Once you share something, you cannot take it back. If you shared something private by mistake, tell your parent or guardian. You will not be in trouble for telling. Other people's information is private too. Do not share a friend's address.")

L.text('worked', 'w1-intro', "Worked Example 1: Nova's poster is for the hallway. Anyone can read it. Which is fine to put on it: her favorite color, or her home address?")
L.step('w1-s1', "A favorite color does not tell anyone where to find Nova. It is fine to share.")
L.step('w1-s2', "A home address tells a person where Nova lives. It is private. Nova leaves it off.")
L.text('worked', 'w2-intro', "Worked Example 2: At the park, a woman Tam does not know asks, \"What is your phone number?\" What should Tam do?")
L.step('w2-s1', "A phone number is private. It is the same rule in person as online.")
L.step('w2-s2', "Tam says, \"I have to ask my grown-up first,\" and goes to her grown-up.")
L.text('worked', 'w3-intro', "Worked Example 3: At the doctor's office, a nurse asks Nova for her address. Captain Dad is beside her and says, \"You can tell the nurse.\" What can Nova do?")
L.step('w3-s1', "The address is private. Nova's parent decides who may know.")
L.step('w3-s2', "Her dad said she can tell the nurse. Nova tells the nurse.")


def ask(id, prompt, right, wrongs, place, why, where, **more):
    L.one(id, prompt, put(right, wrongs, place), place, why, where, **more)


ask('gp1', "What does private mean?", "Not for everyone", ["For everyone to know", "Very funny"], 2,
    "Private means not for everyone. It is for you and your parent or guardian.", 'guided', hint="Look at the word list.")
ask('gp2', "Which one is private?", "Your home address", ["Your favorite color", "A joke you know"], 3,
    "Your home address tells a person where to find you. It is private.", 'guided', hint="Which one tells a person where you live?")
ask('gp3', "A boy Sam just met asks, \"What is your phone number?\" What can Sam say?", "\"I have to ask my grown-up first.\"", ["\"I will tell you all of it.\"", "\"Here is my mom's too.\""], 1,
    "A phone number is private. Sam says he has to ask his grown-up first.", 'guided', hint="Look at the last line of the chart.")

ask('ip1', "Which one is fine to tell a new friend?", "An animal you like", ["Where your spare key is", "Your family's password"], 2,
    "An animal you like does not tell anyone where to find you or how to get into your things.", 'independent')
ask('ip2', "Why is your home address private?", "It tells a person where to find you", ["It is too long to say", "It is a silly word"], 1,
    "Your address tells a person where you live.", 'independent')
ask('ip3', "Who decides who may know your private information?", "Your parent or guardian", ["A child in your class", "A player in a game"], 3,
    "Your parent or guardian decides who may know.", 'independent')
ask('ip4', "Is the rule different online and in person?", "No. Private stays private in both", ["Yes. Online, you can tell it all", "Yes. In person, you can tell it all"], 2,
    "The rule is the same online and in person.", 'independent')
ask('ip5', "A box on the screen asks Mia to type her full name and her school. What should Mia do?", "Stop and get her grown-up", ["Type them both", "Type just her school"], 1,
    "A full name and a school are private. Mia stops and gets her grown-up.", 'independent')
ask('ip6', "Ben's mom says, \"You can tell your teacher our phone number.\" Is it fine for Ben to tell his teacher?", "Yes. His mom said he can", ["No. He can never tell anyone", "No. Teachers must not know"], 3,
    "Ben's parent decides who may know. His mom said he can tell his teacher.", 'independent')
ask('ip7', "Tam knows where her friend Ana lives. A girl at the pool asks Tam for Ana's address. Should Tam tell?", "No. Ana's address is private too", ["Yes. It is not Tam's own address", "Yes. Ana is not there"], 2,
    "Other people's information is private too.", 'independent')
ask('ip8', "Leo told a boy at the park when his family will be away. Then he remembered that it is private. What should Leo do?", "Tell his parent or guardian", ["Keep it to himself", "Tell the boy more"], 1,
    "Leo will not be in trouble for telling. His parent or guardian can help.", 'independent')

L.written('ae1', "Talk and act with a grown-up. One: tell three things about you or your family that are private, and say why one of them is private. Two: tell two things that are fine to share. Three: your grown-up pretends to be someone you do not know and asks, \"Where do you live?\" Show what you say and do. Four: ask your grown-up, \"Who may I tell if I am lost or need help?\" Say the answer back. On a screen, a grown-up may type for you. On the printed page, you may draw and a grown-up may write your words.",
          ["Names three private things, such as a home address, a phone number, a full name, a school, a password or where a key is kept.", "Gives a reason for one, such as it tells a person where to find me.",
           "Names two things that are fine to share, such as a favorite color or a joke.", "In the pretend, does not tell where they live, and says or signs that they have to ask their grown-up first.",
           "Says back who you have told them they may tell when lost or in need of help."],
          "My address, our phone number and our password are private. My address tells a person where to find me. My favorite color and my joke are fine to share. I have to ask my grown-up first. If I am lost, I can tell a police officer or a worker with a name tag, because you said so.", 'apply')
L.written('ext1', "Make a private box picture. Draw a big box with a lock on it. Inside the box, draw or name three things that are private. Outside the box, draw or name three things that are fine to share. Do not write your real address or phone number on the picture. Tell a grown-up about it. On a screen, a grown-up may type what you say. On the printed page, draw your box and a grown-up may write the words.",
          ["Puts three private things inside the box, as pictures or words, such as a house for the address or a phone for the phone number.", "Puts three things that are fine to share outside the box.",
           "Does not write a real address or phone number on the picture.", "Tells you why the things inside the box are private."],
          "Inside my box are a house, a phone and a key. They are private because they tell people where I live and how to get in. Outside are my color, my owl and my joke.", 'extension')

# An All About Me poster that anyone can read. Six private things and six things that are fine to share; each is
# right once and wrong twice across the twelve questions.
PRIV = {'p1': "A home address", 'p2': "The family's phone number", 'p3': "A password", 'p4': "Where the spare key is kept", 'p5': "When the family will be away", 'p6': "A grown-up's bank card numbers"}
FINE = {'f1': "A favorite color", 'f2': "An animal the child likes", 'f3': "A joke", 'f4': "A food that tastes good", 'f5': "A drawing of a rainbow", 'f6': "A game the child likes to play"}
WHYS = {'p1': "A home address tells anyone who reads it where the child lives.", 'p2': "A phone number lets anyone who reads it call the family.", 'p3': "A password could let someone get into the family's things.",
        'p4': "Where the spare key is kept could let someone get into the home.", 'p5': "When the family will be away tells people the home will be empty.", 'p6': "The numbers on a bank card could let someone take the family's money.",
        'f1': "A favorite color does not tell anyone where to find the child.", 'f2': "An animal the child likes is fine to share.", 'f3': "A joke is fine to share.",
        'f4': "A food that tastes good is fine to share.", 'f5': "A drawing of a rainbow is fine to share.", 'f6': "A game the child likes is fine to share."}
SORT = [('p1', ['f4', 'f5']), ('f1', ['p1', 'p6']), ('p2', ['f4', 'f6']), ('f2', ['p5', 'p6']), ('p3', ['f1', 'f3']), ('f3', ['p2', 'p5']),
        ('p4', ['f1', 'f5']), ('f4', ['p2', 'p4']), ('p5', ['f2', 'f6']), ('f5', ['p1', 'p3']), ('p6', ['f2', 'f3']), ('f6', ['p3', 'p4'])]
ALL = {**PRIV, **FINE}
for n, ((right, others), place) in enumerate(zip(SORT, places(len(SORT), 3, 241)), 1):
    who = ['Sam', 'Mia', 'Ben', 'Tam', 'Ana', 'Leo'][(n - 1) // 2]
    tail = "Two of these are fine to put on it. One is private. Which one is private?" if right in PRIV else "Two of these are private. One is fine to put on it. Which one is fine to put on it?"
    ask(f'c-sort-{n}', f"{who} is making an All About Me poster for the hallway. Anyone who walks by can read it. {tail}", ALL[right],
        [ALL[o] for o in (others if n % 4 < 2 else others[::-1])], place, WHYS[right], 'pool:private-or-fine-to-share')

# A story is told; the child picks what to do. In three of the twelve a parent or guardian asks, or says who may know.
DO = [("At the park, a man Sam does not know asks, \"Where do you live, buddy?\" What should Sam do?", "Not tell, and go to his grown-up", ["Tell the street", "Point to his house"], "A home address is private, in person as well as online."),
      ("A player in a game asks Mia, \"What school do you go to?\" What should Mia do?", "Stop, not answer, and tell a grown-up", ["Type the name of her school for the player", "Tell her school and her teacher"], "The name of her school is private. Mia stops, does not answer and tells a grown-up."),
      ("Ben's dad asks, \"Can you tell me our phone number? Let's practice.\" What can Ben do?", "Say the number to his dad", ["Say, \"That is private,\" and run away", "Hide behind the big green chair"], "Private information is for you and your parent or guardian. Ben can say it to his dad."),
      ("A box on the screen says, \"Type your home address to win a prize.\" What should Tam do?", "Leave the box and get her grown-up", ["Type her address", "Type her address and then her full name"], "An address is private. A prize is not a reason to share it."),
      ("A girl in Ana's class asks, \"What is your phone number?\" Ana is not sure if she may tell. What can Ana say?", "\"I have to ask my grown-up first.\"", ["\"I will tell you now.\"", "\"I will write it on the wall for you.\""], "If you are not sure, say, \"I have to ask my grown-up first.\""),
      ("At the doctor's office, a nurse asks Leo for his address. Leo's mom says, \"You can tell the nurse.\" What can Leo do?", "Tell the nurse", ["Tell everyone in the waiting room too", "Run out of the room"], "Leo's parent decides who may know. His mom said he can tell the nurse."),
      ("A caller on the phone asks Sam, \"When will your family be away on your trip?\" What should Sam do?", "Not tell, and give the phone to a grown-up", ["Tell the day they will leave", "Tell the day and how long"], "When the family will be away is private."),
      ("A boy who lives next door asks Mia, \"Where does your family keep the spare key?\" What should Mia do?", "Not tell him, and tell her parent that he asked", ["Show him where the key is", "Whisper it"], "Where a spare key is kept is private. Mia does not tell, and she tells her parent that he asked."),
      ("Ben's grandma is his guardian. She asks, \"What is our address? Let's see if you know it.\" What can Ben do?", "Tell his grandma the address", ["Say he must ask a stranger first", "Keep quiet and look at the floor"], "Private information is for you and your parent or guardian."),
      ("A player online asks Tam, \"What is your friend Ana's full name?\" What should Tam do?", "Not answer, and tell a grown-up", ["Type Ana's full name", "Type Ana's full name and her street"], "Other people's information is private too."),
      ("Ana told a player her phone number. Now she remembers that it is private. What should Ana do?", "Tell her parent or guardian right away", ["Tell nobody at all", "Tell the player her address as well"], "Ana will not be in trouble for telling. Her parent or guardian can help."),
      ("A woman at the store says to Leo, \"I know your mom. What is your full name?\" Leo has never seen her before. What should Leo do?", "Not tell, and go to his mom", ["Tell his first and last name", "Tell his name and where he lives"], "Leo has never seen her. His full name is private. He goes to his mom.")]
for n, ((prompt, right, wrongs, why), place) in enumerate(zip(DO, places(len(DO), 3, 242)), 1):
    ask(f'c-do-{n}', prompt, right, wrongs, place, why, 'pool:what-to-do')

# About private information.
IDEAS = [("Nova says her address is private. What does she mean?", "It is not for everyone", ["It is for anyone who asks nicely", "It is printed on thick paper"], "Private means not for everyone. It is for you and your parent or guardian."),
         ("Why is your phone number private?", "It lets a person reach your family", ["It has too many numbers", "Numbers are always a secret from everyone"], "A phone number lets a person reach you and your family."),
         ("Tam is not sure if she may tell her teacher her address. Who decides?", "Her parent or guardian", ["Any child who is older than Tam", "The person who asks"], "Your parent or guardian decides who may know."),
         ("Is the rule about private information only for when you are online?", "No. It is for online and in person", ["Yes. Only for games", "Yes. Only for tablets and for phones"], "The rule is the same online and in person."),
         ("You shared something, and now you wish you had not. Can you take it back?", "No. Once it is shared, it stays shared", ["Yes. Just say \"take it back\"", "Yes. Close your eyes"], "Once you share something, you cannot take it back. That is why we stop and think first."),
         ("Is your friend's address private too?", "Yes", ["No. Only your own address is private", "No. Friends do not mind"], "Other people's information is private too."),
         ("Why is \"when your family will be away\" private?", "It tells people your home will be empty", ["Trips are boring to hear about", "It is hard to count the days"], "When your family will be away tells people that your home will be empty."),
         ("Someone asks for private information, and you are not sure what to do. What can you say?", "\"I have to ask my grown-up first.\"", ["\"Yes. Here it is.\"", "\"Ask me again and I will tell you.\""], "If you are not sure, say, \"I have to ask my grown-up first.\" Then go and ask."),
         ("Which of these tells a person where to find you?", "Your home address", ["Your favorite color", "A joke about a duck that you know"], "Your home address tells a person where you live."),
         ("Your parent says, \"You can tell the doctor your full name.\" Is it fine to tell the doctor?", "Yes. Your parent decides who may know", ["No. Never tell a doctor", "No. Only tell it online"], "Your parent or guardian decides who may know. Then it is fine to tell that person.")]
for n, ((prompt, right, wrongs, why), place) in enumerate(zip(IDEAS, places(len(IDEAS), 3, 243)), 1):
    ask(f'c-idea-{n}', prompt, right, wrongs, place, why, 'pool:about-private-information')
L.check({"private-or-fine-to-share": 3, "what-to-do": 3, "about-private-information": 2}, {"private-or-fine-to-share": 1, "what-to-do": 2, "about-private-information": 1},
        ['private-or-fine-to-share', 'what-to-do', 'about-private-information'])

NOTES = {
    "estimatedTimeMinutes": "20 minutes, in one or two short sittings, with about 5 minutes of pretend play and talk about your own family's plan",
    "howToIntroduce": [
        "Read every part of this lesson aloud. Your child is not expected to read it alone.",
        "The standard asks children to explain that some information is private and should not be shared online or in person, and that it is for a parent or guardian. This lesson puts you in charge of the exceptions: you decide who else may know, such as a teacher, a doctor or a helper when your child is lost.",
        "Knowing an address and a phone number is useful and worth practicing with you. Knowing it and telling it are different things. The lesson teaches that the telling is for you to decide.",
        "Before \"Apply and explain\", decide what your family's plan is if your child is lost or needs help, and whom they may tell their name and your phone number. The lesson does not choose those people for you.",
        "The lesson treats a full name as private. Whether your child may tell a first name to another child at the park is your decision. Tell your child your rule.",
        "The chart also lists family information: a password, where a spare key is kept and when the family will be away. Add anything else your family keeps private.",
        "The sentence to practice is \"I have to ask my grown-up first.\" It lets a child refuse politely, to a child or an adult, without having to judge the person who is asking.",
        "Say plainly that your child will not be in trouble for telling you about a mistake. A child who has already shared something needs to be able to say so.",
        "Do not have your child write a real address or phone number on the poster or the private box picture. No part of this lesson asks your child to type private information into a device.",
        "The questions on the screen cannot hear your child refuse. \"Apply and explain\" is where you see it. The app keeps what is typed and does not mark it, so do not type real private details there. Tick each line of the answer key as you see or hear it.",
    ],
    "commonMisconceptions": [
        {"misconception": "Thinking private means never telling anyone, even a parent, a doctor or a helper when lost.", "coachingPrompt": "Who is private information for? If I say you can tell the nurse, is it fine to tell the nurse?"},
        {"misconception": "Thinking the rule is only for screens.", "coachingPrompt": "If a person at the park asks where you live, is that private too?"},
        {"misconception": "Thinking a friendly person or a prize makes it fine to share.", "coachingPrompt": "Does a prize change what your address can tell someone? What do you say?"},
        {"misconception": "Thinking a friend's information is fine to pass on.", "coachingPrompt": "Whose address is it? Who gets to decide about it?"},
    ],
    "checkCoverage": [
        "Each mastery check has 8 questions. Your child passes with no more than 2 wrong. Read each question and its choices aloud.",
        "Three questions are about a poster that anyone can read, and ask which thing is private or which is fine to put on it.",
        "Three questions tell a short story, online or in person, and ask what the child in it should do. In some stories a parent or guardian asks, or says who may know.",
        "Two questions ask about private information: what private means, why, and who decides.",
        "The check shows that your child can sort information and knows the plan. It cannot show what your child says when a real person asks. That is for you to practice in \"Apply and explain\".",
    ],
}

if __name__ == '__main__':
    print(L.write(sys.argv[1], NOTES, None))
