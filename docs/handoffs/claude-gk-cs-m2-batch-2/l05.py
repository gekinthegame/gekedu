"""Kindergarten Computer Science M2-L05, SC.K.HS.1.3: python3 l05.py <candidate root>."""
import sys
from gkcs import Lesson, places, put

L = Lesson(2, 5, "A Password Is a Key: Keep It Between You and Your Parent",
           {"skill": 'gk.computer-science.hs.passwords_protect_privacy', "standard": 'SC.K.HS.1.3', "prerequisites": ['SC.K.HS.1.4']})

L.text('goal', 'g-world', "The Skybridge Helpers keep their maps in a room with a locked door. Only the Helpers have the key. Nova's helper tablet has a lock too. Its key is a secret word. \"That word is a password,\" says Captain Dad. \"It keeps what is inside private. You know it and I know it. Nobody else.\"")
L.text('goal', 'g-goal', "Goal: I can tell what a password does, and who may know it.")
L.items('goal', 'g-before', ["Think of what private means: not for everyone.", "A grown-up reads this lesson aloud with you."])
L.word('g-word1', 'Password', "A secret word or set of numbers that opens a device or a game, the way a key opens a door.")
L.word('g-word2', 'Private', "Not for everyone. For you and your parent or guardian.")
L.word('g-word3', 'Protect', "To keep something safe.")
L.word('g-word4', 'Guardian', "The grown-up who takes care of you the way a parent does.")

L.text('teach', 't-head', "A Password Is Like a Key")
L.items('teach', 't-chart', [
    "A key opens a door. A password opens a device or a game.",
    "A lock keeps a room private. A password keeps information private.",
    "You may tell your password to your parent or guardian.",
    "Anyone else asks? Say, \"My password is private.\" Then tell your parent or guardian.",
])
L.text('teach', 't-idea1', "1. A password is a secret word or a set of numbers. You type it to open a device or a game, the way a key opens a door.")
L.text('teach', 't-idea2', "2. A password protects what is inside: photos, messages, saved games and other private information. People who do not know the password cannot get in.")
L.text('teach', 't-idea3', "3. A password only works if it stays secret. If you give a friend your house key, your friend can open your door. If you tell someone your password, that person can get in and see what is private.")
L.text('teach', 't-idea4', "4. You may tell your password to your parent or guardian. They help you keep it safe, and they can help if you forget it.")
L.text('teach', 't-idea5', "5. Do not tell your password to anyone else. Not a best friend. Not a brother, a sister or a cousin. Not a player in a game. Not a person who says, \"I promise I will not tell.\"")
L.text('teach', 't-idea6', "6. At school, your teacher may give you a password for school and help you with it. Your parent or guardian and your school decide that together.")
L.text('teach', 't-idea7', "7. Keep it secret when you use it. Do not say it out loud. Do not let other people watch you type it. When someone else types a password, look away.")
L.text('teach', 't-idea8', "8. If someone else finds out your password, tell your parent or guardian. They can change it to a new one. You will not be in trouble for telling.")

L.text('worked', 'w1-intro', "Worked Example 1: Nova's friend Tam says, \"Tell me the password for your tablet. I am your best friend.\" What should Nova do?")
L.step('w1-s1', "A password is for Nova and her parent or guardian. A best friend is not a parent or guardian.")
L.step('w1-s2', "Nova says, \"My password is private.\" Then she tells Captain Dad that Tam asked.")
L.text('worked', 'w2-intro', "Worked Example 2: Nova forgets the password. Captain Dad asks, \"Do you want me to help?\" May Nova's dad know the password?")
L.step('w2-s1', "Captain Dad is Nova's parent.")
L.step('w2-s2', "Yes. A parent or guardian may know the password. He helps Nova with it.")
L.text('worked', 'w3-intro', "Worked Example 3: Nova says her password out loud while she types. A boy near her hears it. What should Nova do now?")
L.step('w3-s1', "Someone else knows the password now. It is not secret, so it cannot protect what is inside.")
L.step('w3-s2', "Nova tells Captain Dad. He changes the password to a new one.")


def ask(id, prompt, right, wrongs, place, why, where, **more):
    L.one(id, prompt, put(right, wrongs, place), place, why, where, **more)


ask('gp1', "What is a password like?", "A key", ["A window", "A snack"], 2,
    "A password opens a device or a game, the way a key opens a door.", 'guided', hint="Look at the first line of the chart.")
ask('gp2', "Who may know your password?", "Your parent or guardian", ["Your best friend", "A player in a game"], 1,
    "You may tell your password to your parent or guardian.", 'guided', hint="Look at the third line of the chart.")
ask('gp3', "A friend asks for your password. What can you say?", "\"My password is private.\"", ["\"I will whisper it.\"", "\"Guess, and I will say yes or no.\""], 3,
    "A password is private. You say so, and then you tell your parent or guardian.", 'guided', hint="Look at the last line of the chart.")

ask('ip1', "What does a password protect?", "Private information on a device", ["The paint on a wall", "Shoes by the door"], 3,
    "A password protects what is inside a device or a game, such as photos, messages and saved games.", 'independent')
ask('ip2', "Sam's cousin says, \"Tell me your password. I promise I will not tell.\" Should Sam tell?", "No. A promise does not change the rule", ["Yes. His cousin promised", "Yes. Cousins are family"], 1,
    "A password is for Sam and his parent or guardian. A promise does not change that.", 'independent')
ask('ip3', "Mia's mom types a password on her phone. What should Mia do?", "Look away", ["Watch closely", "Say the letters out loud"], 2,
    "When someone else types a password, look away. Their password is private too.", 'independent')
ask('ip4', "Ben thinks a boy saw him type his password. What should Ben do?", "Tell his parent or guardian", ["Hope the boy forgets", "Tell the boy to keep it secret"], 1,
    "A parent or guardian can change the password to a new one.", 'independent')
ask('ip5', "Why does a password have to stay secret?", "So only the right people can get in", ["So it is hard to spell", "So it is fun to shout"], 3,
    "A password only works if it stays secret.", 'independent')
ask('ip6', "Tam forgets her password. Who can help her?", "Her parent or guardian", ["A player in her game", "A girl in her class"], 2,
    "A parent or guardian may know the password and can help if you forget it.", 'independent')
ask('ip7', "Ana types her password. Should she say it out loud as she types?", "No. Other people could hear it", ["Yes. It helps other people learn it", "Yes. Loud is better"], 1,
    "Do not say a password out loud. Other people could hear it.", 'independent')
ask('ip8', "Leo's big sister says, \"Tell me your password or I will not play with you.\" What should Leo do?", "Not tell, and tell his parent or guardian", ["Tell her, so she will play", "Tell her half of it"], 3,
    "A password is not for a brother or a sister. Leo does not tell, and he tells his parent or guardian.", 'independent')

L.written('ae1', "Talk and act with a grown-up. Do not say or write a real password. One: tell what a password does. How is it like a key? Two: tell who may know your password. Three: your grown-up pretends to be a friend and says, \"Tell me your password. I will not tell anyone.\" Show what you say and do. Four: tell what you would do if someone found out your password. On a screen, a grown-up may type for you. On the printed page, you may draw and a grown-up may write your words.",
          ["Says a password opens a device or a game and keeps what is inside private, like a key and a lock.", "Says a parent or guardian may know it, and names who that is for them.",
           "In the pretend, does not tell, in words or signs, even after the promise.", "Says they would tell you, so the password can be changed.", "Does not say or write a real password."],
          "A password opens the tablet like a key opens a door. It keeps our photos private. Mom and Dad may know it. No, my password is private. If someone found out, I would tell Mom, and she would make a new one.", 'apply')
L.written('ext1', "Play the secret word game. With your parent or guardian, choose a pretend password for a toy box or a pillow fort. Only the two of you know it. Ask someone else in your family to try to get you to tell. Keep it secret. Afterward, tell that person why you did not tell. Do not use a real password for this game. On a screen, a grown-up may type what you say. On the printed page, draw your toy box or fort with a lock on it.",
          ["Chooses a pretend password with you, not a real one.", "Keeps it secret when another person asks, begs or promises.", "Explains afterward that a password only works if it stays secret, or that it is for the child and a parent or guardian.", "Draws or shows the box or fort with its lock."],
          "Dad and I made a secret word for my fort. My brother asked three times. I did not tell. I told him a password only works if it stays secret.", 'extension')

# Three people are named. In six questions one of them may know the password; in six, one of them may not.
MAY = [('Sam', "Sam's mom", ["Sam's best friend", "A player in Sam's game"]), ('Mia', "Mia's dad", ["Mia's cousin", "A girl who sits by Mia at school"]),
       ('Ben', "Ben's grandma, who is his guardian", ["Ben's big brother", "A boy next door"]), ('Tam', "Tam's dad", ["A caller on the phone who asks for it", "Tam's little sister"]),
       ('Ana', "Ana's aunt, who is her guardian", ["Ana's friend from dance class", "A new girl"]), ('Leo', "Leo's mom", ["Leo's friend, who promises not to tell anyone", "The boy who sits behind Leo"])]
NOT = [('Sam', "Sam's big sister", ["Sam's mom", "Sam's dad"]), ('Mia', "A player in a game who says, \"I am your friend\"", ["Mia's mom", "Mia's dad"]),
       ('Ben', "Ben's best friend", ["Ben's dad", "Ben's grandma, who is his guardian"]), ('Tam', "A boy at the park", ["Tam's mom", "Tam's grandpa, who is her guardian"]),
       ('Ana', "Ana's cousin, who is ten", ["Ana's mom", "Ana's aunt, who is her guardian"]), ('Leo', "A girl in Leo's class", ["Leo's mom, who set up the tablet for him", "Leo's dad"])]
WHO = []
for a, b in zip(MAY, NOT):
    WHO += [(f"{a[0]} has a password for the family tablet. Who may know {a[0]}'s password?", a[1], a[2], f"{a[1]} may know. A password is for you and your parent or guardian."),
            (f"{b[0]} has a password for a learning game. Two of these people may know it. Who may not know it?", b[1], b[2], "A password is for you and your parent or guardian, and nobody else.")]
for n, ((prompt, right, wrongs, why), place) in enumerate(zip(WHO, places(len(WHO), 3, 251)), 1):
    ask(f'c-who-{n}', prompt, right, wrongs, place, why, 'pool:who-may-know')

# A story is told; the child picks what to do.
DO = [("Sam's best friend says, \"Tell me your password. Friends share.\" What should Sam do?", "Say, \"My password is private.\"", ["Tell it", "Tell it, since friends share things"], "A password is not for a friend. Sam says it is private, and tells his parent or guardian."),
      ("A player in a game writes to Mia, \"Give me your password and I will give you 100 coins.\" What should Mia do?", "Not answer, and tell a grown-up", ["Give it and take the coins", "Give half"], "Coins are not a reason to share a password. Mia does not answer, and she tells a grown-up."),
      ("Ben's mom says, \"I need your game password so I can fix the game.\" What can Ben do?", "Tell his mom", ["Say no to his mom and hide the tablet", "Tell the whole street"], "A parent or guardian may know the password."),
      ("Tam is about to type her password. A boy leans over to watch. What should Tam do?", "Wait until he cannot see", ["Type it slowly so that he can read it", "Say it out loud as she types"], "Do not let other people watch you type a password."),
      ("Ana cannot remember her password. Her friend says, \"Use mine.\" What should Ana do?", "Say no thank you, and ask her parent for help", ["Use her friend's", "Guess her friend's other passwords"], "A friend's password is private too. Ana's parent or guardian can help with hers."),
      ("Leo finds a note with his sister's password on it. What should Leo do?", "Not use it, and give the note to a parent", ["Open her game", "Show the note to all his friends"], "His sister's password is private. Leo does not use it."),
      ("At school, Sam's teacher gives him a card with his school password and helps him type it. Is that fine?", "Yes. His teacher gave it to him for school", ["No. He must hide it from his teacher", "No. He must tear it"], "A teacher may give you a password for school and help you with it."),
      ("A box pops up on Mia's game. It says, \"Type your password here to get a prize.\" What should Mia do?", "Leave it and get her grown-up", ["Type her password", "Type every password that she knows"], "Mia does not know who is asking. She leaves the box and gets her grown-up."),
      ("Ben told his friend his password last week. Now he knows the rule. What should Ben do?", "Tell his parent, who can change it", ["Do nothing at all", "Ask his friend to tell nobody else at all"], "Ben's parent or guardian can change the password to a new one."),
      ("Tam's dad types the password on his own phone. Tam is sitting beside him. What should Tam do?", "Look away while he types", ["Watch his fingers very closely", "Say each letter as he types it in"], "Other people's passwords are private too."),
      ("Ana's cousin says, \"If you tell me your password, I will tell you mine.\" What should Ana do?", "Not tell, and not ask for his", ["Tell hers first", "Tell hers after he has told her his"], "A trade does not change the rule. Both passwords are private."),
      ("Leo wants to write his password on a sticky note and put it on the front of the tablet. Is that a good plan?", "No. Anyone who sees it can get in", ["Yes. Then he cannot forget what it is", "Yes. Notes are neat and look very nice"], "A password that everyone can see does not protect anything.")]
for n, ((prompt, right, wrongs, why), place) in enumerate(zip(DO, places(len(DO), 3, 252)), 1):
    ask(f'c-do-{n}', prompt, right, wrongs, place, why, 'pool:what-to-do')

# About passwords.
IDEAS = [("What is a password?", "A secret word or numbers that open a device", ["A game about words", "A kind of screen"], "A password is a secret word or set of numbers that opens a device or a game."),
         ("How is a password like a key?", "It opens something that is locked", ["It is made of metal", "It hangs on a metal ring by the front door"], "A key opens a door. A password opens a device or a game."),
         ("What does a password help protect?", "Private information", ["The glass on the screen", "The color of the tablet's case"], "A password keeps the information inside private."),
         ("What happens if you tell a friend your password?", "Your friend can get in and see what is private", ["Nothing can happen", "The password gets stronger"], "If someone knows your password, that person can get in."),
         ("When does a password work best?", "When it stays secret", ["When everyone in class knows it", "When it is said out loud"], "A password only works if it stays secret."),
         ("Someone finds out your password. What can your parent or guardian do?", "Change it to a new one", ["Nothing. It is too late for that now", "Tell it to a lot more people"], "A parent or guardian can change the password to a new one."),
         ("Nova's password is for her and one more person. Who?", "Her parent or guardian", ["Her best friend at school", "Her teammate"], "A password is for you and your parent or guardian."),
         ("A person says, \"I promise not to tell.\" Does that make it fine to share your password?", "No", ["Yes. A promise makes it safe", "Yes, if they say please too"], "A promise does not change the rule. A password is for you and your parent or guardian."),
         ("Is a friend's password private too?", "Yes. Do not ask for it or use it", ["No. Only yours is", "No. Friends share all passwords"], "Other people's passwords are private too."),
         ("Will you be in trouble for telling your parent that someone knows your password?", "No. Telling lets them fix it", ["Yes, every time", "Yes, so keep it quiet and tell no one"], "You will not be in trouble for telling. A parent or guardian can change the password.")]
for n, ((prompt, right, wrongs, why), place) in enumerate(zip(IDEAS, places(len(IDEAS), 3, 253)), 1):
    ask(f'c-idea-{n}', prompt, right, wrongs, place, why, 'pool:about-passwords')
L.check({"who-may-know": 3, "what-to-do": 3, "about-passwords": 2}, {"who-may-know": 1, "what-to-do": 2, "about-passwords": 1},
        ['who-may-know', 'what-to-do', 'about-passwords'])

NOTES = {
    "estimatedTimeMinutes": "20 minutes, in one or two short sittings, with about 5 minutes of pretend play",
    "howToIntroduce": [
        "Read every part of this lesson aloud. Your child is not expected to read it alone.",
        "The standard asks children to discuss that a password helps protect the privacy of information, and that it is not shared with anyone other than a parent or guardian. The lesson uses one picture throughout: a password is a key, and a key only works if other people do not have it.",
        "A real key or a lock in your home makes a good start. Ask, \"Who has a key to our door? Why not everyone?\"",
        "Your child may not have a password of their own. The lesson still applies to a family passcode they have seen you type, or to one they will get later. If your child knows a family passcode, tell them plainly that it is private too.",
        "School is the one planned exception in the lesson. Many schools give young children a password on a card and teachers help with it. That is something you and the school have agreed to. If your school does this, tell your child it is fine.",
        "The lesson says not to tell a brother, a sister or a cousin. If your family lets children share one device and one passcode, tell your child who is allowed to know it. The questions are about the rule in the standard: a parent or guardian.",
        "Do not ask your child to say, write or type a real password during this lesson. Every activity uses pretend ones. Do not type a real password into the answer box in the app.",
        "This lesson does not teach how to make a strong password. At this age the one idea is to keep it secret. Choosing and storing passwords is your job for now.",
        "Say plainly that your child will not be in trouble for telling you that someone knows a password, even if they told it themselves.",
        "The questions on the screen cannot hear your child refuse a friend. \"Apply and explain\" is where you see it. The app keeps what is typed and does not mark it. Tick each line of the answer key as you see or hear it.",
    ],
    "commonMisconceptions": [
        {"misconception": "Thinking a best friend or a brother or sister is a safe person to tell.", "coachingPrompt": "Who is your password for? Is your friend your parent or guardian?"},
        {"misconception": "Thinking a promise or a trade makes sharing fine.", "coachingPrompt": "If I give someone our door key and they promise not to use it, can they still open the door?"},
        {"misconception": "Thinking a password must be kept secret from a parent too.", "coachingPrompt": "Who helps you if you forget it? So who may know it?"},
        {"misconception": "Thinking nothing can be done once someone knows it.", "coachingPrompt": "If we lost a door key, what could we do with the lock? What can we do with a password?"},
    ],
    "checkCoverage": [
        "Each mastery check has 8 questions. Your child passes with no more than 2 wrong. Read each question and its choices aloud.",
        "Three questions name three people and ask who may know a child's password, or who may not.",
        "Three questions tell a short story and ask what the child in it should do.",
        "Two questions ask about passwords: what one is, what it protects and why it stays secret.",
        "The check shows that your child knows the rule and its reason. It cannot show whether your child keeps a real password secret. That is for you to see over time.",
    ],
}

if __name__ == '__main__':
    print(L.write(sys.argv[1], NOTES, None))
