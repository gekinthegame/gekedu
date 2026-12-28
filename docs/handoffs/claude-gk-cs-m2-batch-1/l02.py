"""Kindergarten Computer Science M2-L02, SC.K.HS.1.2: python3 l02.py <candidate root>."""
import sys
from gkcs import Lesson, places, put

L = Lesson(2, 2, "Ask First: A Grown-Up Says Yes Before You Use a Device",
           {"skill": 'gk.computer-science.hs.ask_adult_permission', "standard": 'SC.K.HS.1.2', "prerequisites": ['SC.K.TI.2.1', 'SC.K.CO.1.1']})

L.text('goal', 'g-world', "Nova has a helper tablet in her cape pocket. It can call the Skybridge Helpers on the far side of the city. \"It can reach people far away,\" says Nova. \"So before I use it, I ask Captain Dad. Every time.\"")
L.text('goal', 'g-goal', "Goal: I can tell why I ask a grown-up before I use a phone, a tablet or a computer.")
L.items('goal', 'g-before', ["Think of the rule from the last lesson: every good rule has a reason.", "A grown-up reads this lesson aloud with you."])
L.word('g-word1', 'Device', "A phone, a tablet, a computer or another machine like them.")
L.word('g-word2', 'Connect', "To join up with other devices, near or far away.")
L.word('g-word3', 'Online', "Connected, so a device can reach people and places far away.")
L.word('g-word4', 'Permission', "A yes from the grown-up who is looking after you.")

L.text('teach', 't-head', "Nova's Three Safe Checks")
L.items('teach', 't-chart', [
    "Check 1. A grown-up said yes.",
    "Check 2. A grown-up knows what you are doing.",
    "Check 3. The people you talk to are people your family knows.",
    "If one check is missing: stop and tell a grown-up.",
])
L.text('teach', 't-idea1', "1. A phone, a tablet and a computer can connect. That means they can reach other devices, near or far away. When a device is connected like this, we say it is online.")
L.text('teach', 't-idea2', "2. Online, you can do good things. You can see Grandma on a video call. You can play a learning game. You can watch a show.")
L.text('teach', 't-idea3', "3. Online, a device can also reach people you do not know. Not every person online is kind. That is the reason for the rule: ask a grown-up first.")
L.text('teach', 't-idea4', "4. Ask the grown-up who is looking after you: a parent, a grandparent, a teacher or a babysitter. A bigger child cannot give the yes.")
L.text('teach', 't-idea5', "5. You cannot always tell if a device is online. So ask first every time, for a phone, a tablet or a computer.")
L.text('teach', 't-idea6', "6. Nova asks each time. A yes is for the thing the grown-up said yes to. If you want to do a new thing, ask again. Your family may have its own rule about when to ask. Keep your family's rule.")
L.text('teach', 't-idea7', "7. Sometimes the answer is no, or not now. No is an answer too. Leave the device and do something else.")
L.text('teach', 't-idea8', "8. Use Nova's three safe checks. A grown-up said yes. A grown-up knows what you are doing. The people you talk to are people your family knows. If one check is missing, or something feels wrong, stop and tell a grown-up. You will not be in trouble for telling.")

L.text('worked', 'w1-intro', "Worked Example 1: Nova sees the helper tablet on the table. She wants to draw on it. What should Nova do first?")
L.step('w1-s1', "The tablet is a device that can connect. The rule is: ask a grown-up first.")
L.step('w1-s2', "Nova asks Captain Dad, \"May I draw on the tablet?\" She waits for his answer.")
L.text('worked', 'w2-intro', "Worked Example 2: Nova is on a video call with her grandma. Captain Dad started the call and sits beside her. Is this safe? Use the three checks.")
L.step('w2-s1', "Check 1: a grown-up said yes. Check 2: Captain Dad knows what Nova is doing. Check 3: Nova's family knows Grandma.")
L.step('w2-s2', "All three checks are there. This is a safe way to talk online.")
L.text('worked', 'w3-intro', "Worked Example 3: Nova's friend Tam plays a game. A player Tam does not know sends a message: \"Hi! What is your name?\" Is this safe? Use the three checks.")
L.step('w3-s1', "Check 3 is missing. Tam's family does not know this player.")
L.step('w3-s2', "It is not safe. Tam does not answer. Tam stops and tells a grown-up.")


def ask(id, prompt, right, wrongs, place, why, where, **more):
    L.one(id, prompt, put(right, wrongs, place), place, why, where, **more)


ask('gp1', "Sam wants to watch a show on the tablet. What should Sam do first?", "Ask a grown-up", ["Turn it on", "Pick a show"], 1,
    "A tablet can connect. Sam asks a grown-up first.", 'guided', hint="What is the rule for a device that can connect?")
ask('gp2', "Why do we ask a grown-up before we use a phone?", "A phone can reach people we do not know", ["A phone is too heavy to hold", "A phone only works for grown-ups"], 3,
    "A phone can connect to people far away, and some are people we do not know. A grown-up helps keep us safe.", 'guided', hint="Look at idea 3.")
ask('gp3', "Mia's mom said yes to a learning game and sits near Mia. Is this safe?", "Yes. A grown-up said yes and knows", ["No. Games are never safe", "No. Mia should hide the tablet"], 2,
    "A grown-up said yes and knows what Mia is doing. The checks are there.", 'guided', hint="Use Nova's three safe checks.")

ask('ip1', "Ben wants to use the computer at the library. Who should Ben ask?", "The grown-up who came with him", ["A boy at the next table", "Nobody. It is a library"], 2,
    "Ben asks the grown-up who is looking after him.", 'independent')
ask('ip2', "What does it mean when a device is online?", "It is connected and can reach far away", ["It is switched off", "It is on a long shelf"], 1,
    "Online means connected. The device can reach people and places far away.", 'independent')
ask('ip3', "Tam asks to use the phone. Her mom says no. What should Tam do?", "Leave the phone and play something else", ["Use the phone under her bed", "Use the phone until Mom sees"], 3,
    "No is an answer too. Tam leaves the phone and does something else.", 'independent')
ask('ip4', "Ana cannot tell if the tablet is online. Should she ask before she uses it?", "Yes. Ask first every time", ["No. Ask only if it is online", "No. Ask only on school days"], 1,
    "You cannot always tell if a device is online. Ask first every time.", 'independent')
ask('ip5', "Sam's cousin is seven. She says, \"I say you can use the laptop.\" Can she give the yes?", "No. The yes comes from a grown-up", ["Yes. She is older than Sam", "Yes. She asked nicely"], 2,
    "The yes comes from the grown-up who is looking after Sam. A bigger child cannot give it.", 'independent')
ask('ip6', "Someone Mia does not know sends her a message in a game. What should Mia do?", "Stop and tell a grown-up", ["Write back to say hello", "Keep it a secret"], 3,
    "Mia's family does not know this person. Mia stops and tells a grown-up.", 'independent')
ask('ip7', "Which one is a good thing to do online, with a grown-up's yes?", "Call Grandma on a video call", ["Chat with a stranger", "Tap every box you see"], 2,
    "A video call with Grandma, with a grown-up's yes, is a good thing to do online.", 'independent')
ask('ip8', "Something on the screen makes Ben feel scared. He tells his dad. Will Ben be in trouble for telling?", "No. Telling is the right thing to do", ["Yes. He should have kept quiet", "Yes. He should have hidden it"], 1,
    "Telling a grown-up is the right thing to do. You will not be in trouble for telling.", 'independent')

L.written('ae1', "Talk with a grown-up about your family's ask-first rule. One: name the devices in your home that can connect, such as a phone, a tablet, a computer, a game machine or a TV. Two: say who you ask before you use one, at home and when you are somewhere else. Three: say why you ask. Four: act it out. Ask your grown-up, \"May I use it?\" Show what you do for a yes and what you do for a no. On a screen, a grown-up may type for you. On the printed page, you may draw and a grown-up may write your words.",
          ["Names at least two devices in your home that can connect. Pointing counts.", "Says who to ask at home, and that somewhere else it is the grown-up looking after them.",
           "Gives a reason in their own words, such as a device can reach people we do not know, or a grown-up helps keep me safe.", "Asks in words, signs or with a picture card, and waits for your answer.",
           "For a no, leaves the device and does something else without using it."],
          "We have a phone, a tablet and the TV. I ask Mom or Dad. At Nana's I ask Nana. I ask because the tablet can reach people I do not know, and Mom keeps me safe. May I use the tablet? If you say no, I go and play with my blocks.", 'apply')
L.written('ext1', "Make an ask-first sign for your home. Draw a phone, a tablet or a computer. Draw a child asking a grown-up. With your grown-up, choose where the sign goes. Then tell someone in your family what the sign means and why. On a screen, a grown-up may type what you say. On the printed page, draw your sign and a grown-up may write your words.",
          ["Draws a device and a child asking a grown-up.", "Chooses a place for the sign with you.", "Tells someone what the sign means: ask a grown-up first.", "Gives a reason for the rule."],
          "My sign shows me asking Dad for the tablet. We put it by the charger. It means ask first. We ask because a tablet can reach people we do not know.", 'extension')

# A story is told; the child picks what to do. Each right answer is its own action, and no wrong action is safe.
DO = [("Sam sees his mom's phone on the couch. He wants to play a game on it. What should Sam do first?", "Go and ask his mom", ["Play one game", "Take the phone to his room and play"], "A phone can connect. Sam asks his mom first."),
      ("Mia asks to use the tablet. Her dad says, \"Not now.\" What should Mia do?", "Leave it and play something else", ["Use it with no sound", "Use it when Dad looks away"], "Not now is an answer. Mia leaves the tablet and does something else."),
      ("Ben's dad said yes to one counting game. The game is over. Ben sees a new game he has never played. What should Ben do?", "Ask about the new game", ["Start the new game", "Try every game he can find"], "The yes was for the counting game. A new thing needs a new ask."),
      ("Tam wants to use the computer. Her grandma is busy talking to a neighbor. What should Tam do?", "Wait until Grandma can listen, then ask", ["Start now and tell Grandma later", "Turn it on very quietly"], "Tam waits until Grandma can listen, and then she asks."),
      ("Ana is at Leo's house. Leo says, \"Let's use my mom's laptop.\" Leo's mom is in the kitchen. What should they do?", "Go to the kitchen and ask Leo's mom", ["Use it. Leo said yes", "Hide with it under the table"], "Leo is a child. The yes comes from the grown-up who is looking after them."),
      ("In Sam's house the rule is: ask each time. Mom said yes yesterday. Today Sam wants the tablet again. What should Sam do?", "Ask again", ["Use it before Mom wakes up", "Use it. Yesterday's yes is still good"], "In Sam's house the rule is to ask each time. Sam asks again today."),
      ("Mia plays a game her mom picked. A box pops up on the screen. Mia cannot read the words in it. What should Mia do?", "Stop and show her mom the box", ["Tap the box", "Tap each button until it goes"], "Mia does not know what the box will do. She stops and shows her mom."),
      ("Ben's sister is eight. She says, \"You can use Dad's phone. I say yes.\" Dad is out in the yard. What should Ben do?", "Go and ask Dad", ["Use it until Dad comes back inside", "Use it. His sister said yes"], "A bigger child cannot give the yes. Ben asks Dad."),
      ("Tam finds a tablet on a bench at the park. Nobody is near it. What should Tam do?", "Leave it and tell her grown-up", ["Take it home", "Turn it on and look at the games"], "The tablet is not Tam's, and no grown-up has said yes. Tam tells her grown-up."),
      ("Ana's dad set up a video call with her aunt. The call ends. Then a call from a name Ana does not know starts to ring. What should Ana do?", "Get her dad", ["Answer it and say her name", "Answer it to see who it is"], "Ana's family may not know this caller. Ana gets her dad."),
      ("Sam's teacher says, \"Tablets stay in the basket until I say go.\" The basket is right beside Sam. What should Sam do?", "Wait until the teacher says go", ["Take one now", "Peek at one game while he waits"], "The teacher is the grown-up looking after Sam. Sam waits for the teacher's yes."),
      ("Leo's parents are out. A babysitter is looking after him. Leo wants to play on the game machine. What should Leo do?", "Ask the babysitter", ["Ask his baby sister if he may play", "Play. His parents are not home"], "The babysitter is the grown-up looking after Leo tonight. Leo asks the babysitter.")]
for n, ((prompt, right, wrongs, why), place) in enumerate(zip(DO, places(len(DO), 3, 221)), 1):
    ask(f'c-do-{n}', prompt, right, wrongs, place, why, 'pool:what-to-do')

# Safe or not safe, by Nova's three checks. Six safe ways and six ways that are not safe; each is right once and
# wrong twice across the twelve questions.
SAFE = {'s1': "A video call with Grandma, with Dad beside you", 's2': "A learning game your mom picked for you", 's3': "A show your dad chose for you to watch",
        's4': "A call to your cousin that Mom started", 's5': "A drawing game your teacher opened", 's6': "A photo for your aunt, sent with Mom's help"}
NOT = {'u1': "A chat with a player you do not know", 'u2': "A tablet game after a grown-up said no", 'u3': "A box that pops up and asks your name",
       'u4': "A stranger in a game who asks where you live", 'u5': "A phone you took to your room so nobody sees", 'u6': "A person online who says, \"Keep this a secret\""}
WHYS = {'s1': "A grown-up said yes and is right there, and your family knows Grandma.", 's2': "Your mom picked the game, so she said yes and knows what you are doing.", 's3': "Your dad chose the show, so he said yes and knows what you are watching.",
        's4': "Mom started the call, and your family knows your cousin.", 's5': "Your teacher opened the game, so a grown-up said yes and knows.", 's6': "Mom is helping, and your family knows your aunt.",
        'u1': "Your family does not know that player. Stop and tell a grown-up.", 'u2': "The grown-up said no. No yes means not safe.", 'u3': "You do not know who is asking. Stop and tell a grown-up.",
        'u4': "A stranger should not ask where you live. Stop and tell a grown-up.", 'u5': "No grown-up knows what you are doing. That check is missing.", 'u6': "A safe person does not ask a child to keep a secret from a grown-up. Stop and tell."}
SORT = [('s1', ['u2', 'u6']), ('u1', ['s3', 's5']), ('s2', ['u4', 'u5']), ('u2', ['s4', 's6']), ('s3', ['u1', 'u3']), ('u3', ['s1', 's2']),
        ('s4', ['u5', 'u6']), ('u4', ['s5', 's6']), ('s5', ['u1', 'u2']), ('u5', ['s1', 's3']), ('s6', ['u3', 'u4']), ('u6', ['s2', 's4'])]
ALL = {**SAFE, **NOT}
for n, ((right, others), place) in enumerate(zip(SORT, places(len(SORT), 3, 222)), 1):
    prompt = "Two of these are not safe. One is safe. Which one is safe?" if right in SAFE else "Two of these are safe. One is not safe. Which one is not safe?"
    who = ['Sam', 'Mia', 'Ben', 'Tam', 'Ana', 'Leo'][(n - 1) // 2]
    prompt = f"{who} looks at three ways to use a device. Use Nova's three safe checks. {prompt}"
    ask(f'c-safe-{n}', prompt, ALL[right], [ALL[o] for o in (others if n % 4 < 2 else others[::-1])], place, WHYS[right], 'pool:safe-or-not-safe')

# Why we ask first.
WHY = [("Why do we ask a grown-up before we use a tablet?", "So a grown-up can help keep us safe", ["So the tablet gets louder", "So the screen grows"], "A grown-up who knows what we are doing can help keep us safe."),
       ("A phone, a tablet and a computer can connect. What does that mean?", "They can reach far away", ["They can only work in one room of a house", "They are tied together with string"], "Connect means join up with other devices, near or far away."),
       ("Nova asks first, so Captain Dad knows she is on the tablet. How does that help Nova?", "He can help if something goes wrong", ["He can make the tablet heavier", "He can hide it"], "A grown-up who knows what you are doing can help if something goes wrong."),
       ("Can a tablet reach people you do not know?", "Yes. That is one reason we ask first", ["No. A tablet only knows your own family", "No. Only a phone can"], "A device that is online can reach people you do not know. That is one reason we ask first."),
       ("Who gives the yes before you use a device?", "The grown-up looking after you", ["A child who is a bit older than you are", "A friend who has a tablet"], "The yes comes from the grown-up who is looking after you."),
       ("Nova cannot tell if the tablet is online right now. Does she still ask first?", "Yes", ["No. She asks only when she knows it is online", "No. She asks only for a phone"], "You cannot always tell if a device is online. Ask first every time."),
       ("Mom says yes and picks a game for Sam. Why is that good?", "Mom can pick a game that is right for Sam", ["Mom always wins", "Then Sam never has to stop playing"], "A grown-up can pick games that are right for you."),
       ("What is the ask-first rule for?", "Keeping you safe", ["Making you wait all day long", "Keeping devices a secret"], "The reason for the ask-first rule is to keep you safe."),
       ("Something on the screen makes you feel scared or mixed up. What should you do?", "Stop and tell a grown-up", ["Keep it a secret from everyone", "Keep on tapping"], "If something feels wrong, stop and tell a grown-up. You will not be in trouble for telling."),
       ("Nova asks, and her mom says no. What does Nova know?", "No is an answer too", ["She should ask until the answer is yes", "Now she may use it for a short time"], "No is an answer too. Nova leaves the device and does something else.")]
for n, ((prompt, right, wrongs, why), place) in enumerate(zip(WHY, places(len(WHY), 3, 223)), 1):
    ask(f'c-why-{n}', prompt, right, wrongs, place, why, 'pool:why-we-ask-first')
L.check({"what-to-do": 3, "safe-or-not-safe": 3, "why-we-ask-first": 2}, {"what-to-do": 2, "safe-or-not-safe": 1, "why-we-ask-first": 1},
        ['what-to-do', 'safe-or-not-safe', 'why-we-ask-first'])

NOTES = {
    "estimatedTimeMinutes": "20 minutes, in one or two short sittings, with about 5 minutes of talking about and acting out your own family's rule",
    "howToIntroduce": [
        "Read every part of this lesson aloud. Your child is not expected to read it alone.",
        "The standard asks children to explore why a grown-up's permission is needed before using a device that can connect to others. In this lesson that means a phone, a tablet or a computer. Add the ones in your own home, such as a game machine, a smart TV or a speaker that listens.",
        "Start from the last lesson: every good rule has a reason. The reason here is that a connected device can reach people your child does not know, and a grown-up who knows what the child is doing can help.",
        "The lesson says \"ask first every time\" because a young child cannot tell whether a device is online. If your family has set times when no asking is needed, tell your child that rule plainly. The story questions name the rule of the house they are about.",
        "\"The grown-up who is looking after you\" is deliberate. Tell your child who that is at school, at a relative's home and with a babysitter, and tell those adults your rules.",
        "Nova's three safe checks are a simple sorting tool for this age: a grown-up said yes, a grown-up knows what you are doing, and the people you talk to are people your family knows. They do not make any online use free of risk, and people a family knows can also behave badly. Keep the last line of the chart in front: if something feels wrong, stop and tell.",
        "Say out loud that your child will not be in trouble for telling you about something they saw or someone who wrote to them, even if they were using a device without asking. Children who fear punishment hide things.",
        "This lesson does not ask your child to go online. The acting out in \"Apply and explain\" can be done with a device that is switched off. If your child does not speak, accept signs, pointing or a picture card for the ask.",
        "The questions on the screen cannot watch your child ask. \"Apply and explain\" is where you see it. The app keeps what is typed and does not mark it. Tick each line of the answer key as you see or hear it.",
    ],
    "commonMisconceptions": [
        {"misconception": "Thinking a yes from an older child counts.", "coachingPrompt": "Who is looking after you right now? Is your sister a grown-up?"},
        {"misconception": "Thinking one yes lasts for everything.", "coachingPrompt": "What did I say yes to? Is this the same thing or a new thing?"},
        {"misconception": "Thinking the rule is only for when the device is online.", "coachingPrompt": "Can you tell by looking if it is online? So when do we ask?"},
        {"misconception": "Thinking that telling a grown-up about something strange means trouble.", "coachingPrompt": "If something on the screen feels wrong, what do I want you to do? Will I be cross with you for telling?"},
    ],
    "checkCoverage": [
        "Each mastery check has 8 questions. Your child passes with no more than 2 wrong. Read each question and its choices aloud.",
        "Three questions tell a short story and ask what the child in it should do: ask, wait, ask again for a new thing, or stop and tell.",
        "Three questions show three ways to use a device and ask which one is safe, or which one is not safe, by the three checks.",
        "Two questions ask why we ask first.",
        "The check shows that your child knows the rule and its reason. It cannot show whether your child asks in real life. That is for you to see at home, starting with the acting out in \"Apply and explain\".",
    ],
}

if __name__ == '__main__':
    print(L.write(sys.argv[1], NOTES, None))
