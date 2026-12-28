"""Kindergarten Computer Science M2-L03, SC.K.HS.1.1: python3 l03.py <candidate root>."""
import sys
from gkcs import Lesson, places, put

L = Lesson(2, 3, "Who Is There? Staying Safe with People Online",
           {"skill": 'gk.computer-science.hs.risks_of_internet', "standard": 'SC.K.HS.1.1', "prerequisites": ['SC.K.HS.1.2']})

L.text('goal', 'g-world', "Nova's friend Tam plays a game on the helper tablet. A player with a puppy picture writes, \"Hi! I am six. Where do you live?\" Tam looks at the puppy. \"I cannot see who that is,\" Tam says. Tam does not answer. Tam goes to get Nova's dad.")
L.text('goal', 'g-goal', "Goal: I can tell what can go wrong when I talk to people online, and what to do.")
L.items('goal', 'g-before', ["Think of Nova's rule: ask a grown-up first.", "A grown-up reads this lesson aloud with you."])
L.word('g-word1', 'Online', "Connected, so a device can reach people and places far away.")
L.word('g-word2', 'Stranger', "A person you and your family do not know.")
L.word('g-word3', 'Risk', "Something that could go wrong.")
L.word('g-word4', 'Pretend', "To act like someone or something you are not.")

L.text('teach', 't-head', "Stop, Do Not Answer, Tell")
L.items('teach', 't-chart', [
    "A stranger online asks about you, or something feels wrong?",
    "Stop. Take your hands off.",
    "Do not answer.",
    "Tell a grown-up right away.",
])
L.text('teach', 't-idea1', "1. Online, a device can reach many people. Some are people your family knows, like Grandma. Some are strangers. A stranger is a person you and your family do not know.")
L.text('teach', 't-idea2', "2. Online, you cannot see who is there. A stranger can pretend. A grown-up can say, \"I am six.\" A picture of a puppy does not tell you who the person is.")
L.text('teach', 't-idea3', "3. Most people are kind. Some are not. You cannot tell which by looking at a screen. That is a risk. A risk is something that could go wrong.")
L.text('teach', 't-idea4', "4. One risk: a stranger asks about you. Your name, where you live, your phone number, your school and your picture tell a stranger who you are and where to find you. Do not share them with strangers.")
L.text('teach', 't-idea5', "5. More risks: a stranger asks to meet you, asks you to keep a secret from your grown-ups, or sends something and says, \"Tap here.\" Someone may use unkind words.")
L.text('teach', 't-idea6', "6. A person you only know from a game is still a stranger, even if they are nice and you have played many times.")
L.text('teach', 't-idea7', "7. What to do: Stop. Do not answer. Tell a grown-up right away. You will not be in trouble for telling, even if you made a mistake.")
L.text('teach', 't-idea8', "8. It is fine to talk online with people your family knows when a grown-up has said yes, like a video call with Grandma that your mom set up.")

L.text('worked', 'w1-intro', "Worked Example 1: A player Tam does not know asks, \"Where do you live?\" What could go wrong if Tam tells?")
L.step('w1-s1', "The player is a stranger. Tam cannot see who it is.")
L.step('w1-s2', "If Tam tells, a stranger would know where to find Tam. That is the risk. Tam does not tell.")
L.text('worked', 'w2-intro', "Worked Example 2: A player writes to Nova, \"I am a kid like you. Send me your picture. Do not tell your dad.\" What should Nova do?")
L.step('w2-s1', "Nova cannot see who is there. The player asks for her picture and for a secret. Those are risks.")
L.step('w2-s2', "Nova stops. She does not answer. She tells Captain Dad right away.")
L.text('worked', 'w3-intro', "Worked Example 3: Captain Dad starts a video call. Nova sees her grandma's face and hears her voice. Captain Dad sits beside Nova. What can Nova do?")
L.step('w3-s1', "Nova's family knows Grandma, and a grown-up said yes and is right there.")
L.step('w3-s2', "Nova can talk with Grandma.")


def ask(id, prompt, right, wrongs, place, why, where, **more):
    L.one(id, prompt, put(right, wrongs, place), place, why, where, **more)


ask('gp1', "What is a stranger?", "A person you and your family do not know", ["A person who is taller than you", "A person who lives on your street"], 2,
    "A stranger is a person you and your family do not know.", 'guided', hint="Look at the word list.")
ask('gp2', "A player has a kitten picture and says, \"I am five.\" Can Sam be sure the player is five?", "No. Sam cannot see who is there", ["Yes. The picture shows a kitten", "Yes. People online never pretend"], 1,
    "Online, you cannot see who is there. A person can pretend.", 'guided', hint="Can a picture of a kitten tell you who is typing?")
ask('gp3', "A stranger online asks Mia, \"What is your phone number?\" What should Mia do?", "Stop, do not answer, and tell a grown-up", ["Say the number slowly", "Ask the stranger for a number too"], 3,
    "A phone number helps a stranger reach Mia's family. Mia stops, does not answer and tells a grown-up.", 'guided', hint="Use the chart: stop, do not answer, tell.")

ask('ip1', "What is a risk?", "Something that could go wrong", ["A kind of game", "A part of a tablet"], 1, "A risk is something that could go wrong.", 'independent')
ask('ip2', "Ben has played a game with the same player ten times. Ben's family has never met the player. Is the player a stranger?", "Yes. Ben's family does not know the player", ["No. Ten games makes a friend", "No. Strangers do not play games"], 3,
    "A person you only know from a game is still a stranger.", 'independent')
ask('ip3', "Which one should you not tell a stranger online?", "Where you live", ["That the sky is blue", "That dogs can bark"], 2,
    "Where you live tells a stranger where to find you.", 'independent')
ask('ip4', "A player Tam does not know writes, \"Let's meet at the playground.\" What should Tam do?", "Do not answer, and tell a grown-up", ["Say yes and go", "Ask which playground"], 1,
    "A stranger asking to meet is a risk. Tam does not answer and tells a grown-up.", 'independent')
ask('ip5', "Ana's mom sets up a video call with Ana's uncle and stays with her. What can Ana do?", "Talk with her uncle", ["Run and hide", "Turn the tablet off fast"], 2,
    "Ana's family knows her uncle, and her mom said yes and is there. Ana can talk with him.", 'independent')
ask('ip6', "Someone in a game calls Leo unkind names. What should Leo do?", "Stop and tell a grown-up", ["Call names back", "Keep playing and feel sad"], 3,
    "Unkind words are not okay. Leo stops and tells a grown-up.", 'independent')
ask('ip7', "Sam told a player his name by mistake. Then he remembered the rule. What should Sam do now?", "Tell a grown-up right away", ["Keep it a secret", "Tell the player more"], 2,
    "Sam will not be in trouble for telling. A grown-up can help.", 'independent')
ask('ip8', "Are all people online unkind?", "No. Most are kind, but you cannot tell", ["Yes. Every one of them", "No. Everyone online is a friend"], 1,
    "Most people are kind and some are not. You cannot tell which by looking at a screen.", 'independent')

L.written('ae1', "Talk and act with a grown-up. Do this on paper or out loud, not on a device. One: tell two things that can go wrong when a child talks to strangers online. Two: your grown-up pretends to be a stranger in a game and asks, \"What is your name? Where do you live?\" Show what you do. Three: name two grown-ups you can tell if something online feels wrong. On a screen, a grown-up may type for you. On the printed page, you may draw and a grown-up may write your words.",
          ["Tells two risks, such as a stranger can pretend, a stranger could find out where I live, or someone could be unkind.", "In the pretend game, does not give a name or a home, in words or signs.",
           "Says or shows the plan: stop, do not answer, tell a grown-up.", "Names two real grown-ups to tell."],
          "A stranger can pretend to be a kid. A stranger could find out where I live. When you asked my name, I did not tell. I stop, I do not answer, and I tell. I can tell Mom or my teacher.", 'apply')
L.written('ext1', "Draw your telling team. Draw three grown-ups you can tell if something online feels wrong, at home, at school or somewhere else. Show your picture to one of them and tell them, \"If something online feels wrong, I will tell you.\" On a screen, a grown-up may type the names. On the printed page, draw your team and a grown-up may write the names.",
          ["Draws or names three real grown-ups.", "The three are grown-ups you agree are right to tell.", "Shows the picture to one of them, or tells you who they will show.", "Says what they will do if something online feels wrong: tell."],
          "My team is Mom, Grandpa and Ms. Lee. I showed Grandpa. I said, if something online feels wrong, I will tell you.", 'extension')

# A story is told; the child picks what could go wrong. Every right answer is its own risk.
RISK = [("A player Sam does not know asks, \"Where do you live?\" What could go wrong if Sam tells?", "A stranger could find Sam", ["The game would run out of levels", "Sam would forget his own street"], "Where you live tells a stranger where to find you."),
        ("A player says, \"I am six, just like you.\" Mia cannot see the player. What is the risk?", "The player may be a grown-up who is pretending", ["The player may be too good", "The player may like a different game"], "Online, you cannot see who is there. A person can pretend."),
        ("A stranger online asks Ben for his mom's phone number. What could go wrong if Ben gives it?", "A stranger could call his family", ["His mom's phone would lose all its games", "The phone would ring louder"], "A phone number lets a stranger reach your family."),
        ("A player Tam does not know says, \"Send me a photo of you.\" What could go wrong if Tam sends one?", "A stranger would have her picture", ["The photo would come out much too dark", "Tam would run out of photos to take"], "A picture shows a stranger who you are. Once it is sent, you cannot get it back."),
        ("A message from a stranger says, \"Tap here for free coins!\" What is the risk if Ana taps?", "It could take her somewhere that is not safe", ["The coins could be heavy", "She could get too many coins"], "You do not know what a stranger's message will open. It could be something that is not safe."),
        ("A player writes to Leo, \"Meet me at the park. Do not tell your mom.\" What could go wrong if Leo goes?", "Leo would be with a stranger and no grown-up", ["The park would be closed for the day", "Leo would miss a turn"], "Meeting a stranger with no grown-up to keep you safe is a big risk."),
        ("A person online tells Sam, \"This is our secret.\" Why is that a risk?", "No grown-up could help Sam", ["Secrets make the tablet run slow", "Sam would win the game too fast"], "A secret from your grown-ups means nobody knows to help you."),
        ("A player Mia does not know asks, \"What school do you go to?\" What could go wrong if Mia tells?", "A stranger would know where Mia is each day", ["Her school would get a new name and a new bell", "Mia would be late"], "Your school tells a stranger where you are on school days."),
        ("A player Ben does not know keeps calling him mean names. What can go wrong here?", "The unkind words can hurt Ben's feelings", ["The words can break the screen", "The names can change his real name for good"], "Unkind words online can hurt, just like unkind words in person."),
        ("A stranger writes, \"I am your dad's friend. Tell me your full name.\" Tam cannot see who it is. What is the risk?", "The person may not be telling the truth", ["Her dad may have too many friends to count", "Tam may spell her name wrong"], "Anyone can say they are a family friend. Tam cannot see who it is, so she asks her dad."),
        ("A player asks Ana to chat in a different place where her mom cannot see. What is the risk?", "Her mom could not see to help", ["The new place could be a bit slow", "Ana could lose her high score there"], "If a grown-up cannot see, a grown-up cannot help."),
        ("A stranger online asks Leo, \"Are you home by yourself?\" What could go wrong if Leo answers?", "A stranger would know if a grown-up is there", ["Leo would have to clean up", "The stranger would be bored"], "A stranger should not know who is at home with you.")]
for n, ((prompt, right, wrongs, why), place) in enumerate(zip(RISK, places(len(RISK), 3, 231)), 1):
    ask(f'c-risk-{n}', prompt, right, wrongs, place, why, 'pool:what-could-go-wrong')

# A story is told; the child picks what to do. Three of the twelve are safe calls with people the family knows.
DO = [("A player Sam does not know writes, \"Hi! What is your name?\" What should Sam do?", "Not answer, and tell a grown-up", ["Type his name", "Ask the player for their name first"], "Sam does not know the player. He does not answer, and he tells a grown-up."),
      ("Mia's mom starts a video call with Mia's grandma and sits with her. What can Mia do?", "Talk with her grandma", ["Hide under the table until the call ends", "Hang up the call and walk away"], "Mia's family knows Grandma, and her mom said yes and is there."),
      ("A stranger in a game tells Ben, \"Do not tell your dad about me.\" What should Ben do?", "Tell his dad right away", ["Keep the secret for the player", "Promise, and keep playing the game"], "A safe person does not ask a child to keep a secret from a grown-up. Ben tells his dad."),
      ("A player asks Tam for a photo of her face. Tam does not know the player. What should Tam do?", "Say nothing, and go and get a grown-up", ["Send one photo", "Send a photo of her whole family"], "A picture shows a stranger who you are. Tam does not send one. She gets a grown-up."),
      ("Ana's teacher sets up a class call with a zookeeper. The teacher stays with the class. What can Ana do?", "Listen and ask her question", ["Leave the room", "Tell the zookeeper where she lives"], "The teacher set up the call and is there. Ana can listen and ask about animals. She still keeps her home private."),
      ("Leo told a player which street he lives on. Now he feels worried. What should Leo do?", "Tell a grown-up, even if it was a mistake", ["Hide the tablet", "Tell the player to forget it"], "Leo will not be in trouble for telling. A grown-up can help."),
      ("A message pops up from a name Sam does not know. It says, \"Tap here to win!\" What should Sam do?", "Leave it alone and show a grown-up", ["Tap it one time", "Tap it fast before it can go away"], "Sam does not know who sent it or what it opens. He shows a grown-up."),
      ("Mia's dad says yes to a call with her cousin and starts the call. What can Mia do?", "Say hello to her cousin", ["Tell her cousin to go away", "Close the call and stay very quiet"], "Mia's family knows her cousin, and her dad said yes and started the call."),
      ("A player keeps sending Ben unkind words. What should Ben do?", "Stop playing and tell a grown-up", ["Send unkind words back to the player", "Keep it inside"], "Ben stops and tells a grown-up, who can help."),
      ("A player Tam met in a game last week says, \"We are friends now. What is your address?\" What should Tam do?", "Not answer, and tell", ["Give the address, since they are friends", "Give only half of the address"], "A person you only know from a game is still a stranger. Tam does not answer, and she tells a grown-up."),
      ("A player says to Ana, \"Come and chat with me in a different place.\" Ana does not know the player. What should Ana do?", "Stay where she is and get her mom", ["Go and look at the new place for a minute", "Go, but be quick"], "Ana does not follow a stranger to a place her mom cannot see. She gets her mom."),
      ("Someone Leo does not know asks, \"Is your mom home?\" What should Leo do?", "Not answer, and go and find his grown-up", ["Say no", "Say yes, and tell where she is"], "A stranger should not know who is at home. Leo does not answer, and he finds his grown-up.")]
for n, ((prompt, right, wrongs, why), place) in enumerate(zip(DO, places(len(DO), 3, 232)), 1):
    ask(f'c-do-{n}', prompt, right, wrongs, place, why, 'pool:what-to-do')

# About people online.
IDEAS = [("Online, can you always see who you are talking to?", "No. A person online can pretend", ["Yes. The picture always shows them", "Yes, if it is a game"], "Online, you cannot see who is there. A person can pretend."),
         ("A player's picture is a smiling teddy bear. What does the picture tell you about the player?", "Not who the player is", ["That the player is a child your age", "That the player is kind"], "Anyone can pick any picture. It does not tell you who the person is."),
         ("Who is a stranger?", "Someone you and your family do not know", ["Someone who wears a hat", "Your teacher"], "A stranger is a person you and your family do not know."),
         ("A player you have never met is nice to you in every game. Is that player still a stranger?", "Yes", ["No. Nice people are not strangers", "No. Not after three games"], "A person you only know from a game is still a stranger, even if they are nice."),
         ("What are the three steps when a stranger online asks about you?", "Stop, do not answer, tell", ["Stop, answer, hide", "Answer, wait, tell nobody about it"], "Stop. Do not answer. Tell a grown-up right away."),
         ("Will you be in trouble for telling a grown-up about a stranger online?", "No. Telling is the safe thing to do", ["Yes, always", "Yes, if you answered"], "You will not be in trouble for telling, even if you made a mistake."),
         ("When is it fine to talk with someone online?", "When your family knows them and a grown-up said yes", ["When they ask nicely", "When they say they are a child"], "It is fine to talk with people your family knows when a grown-up has said yes."),
         ("Why should you not tell a stranger where you live?", "It tells them where to find you", ["It is too hard to say", "Strangers already know where everyone lives"], "Where you live tells a stranger where to find you."),
         ("A stranger online asks you to keep a secret from your mom. What does that tell you?", "Something is wrong. Tell your mom", ["The stranger is a very good friend to have", "Secrets online are fun to keep"], "A safe person does not ask a child to keep a secret from a grown-up."),
         ("Are most people online kind?", "Yes, but you cannot tell who is not", ["No. Nobody online is kind", "Yes, and so there is no risk"], "Most people are kind and some are not. You cannot tell which by looking at a screen.")]
for n, ((prompt, right, wrongs, why), place) in enumerate(zip(IDEAS, places(len(IDEAS), 3, 233)), 1):
    ask(f'c-idea-{n}', prompt, right, wrongs, place, why, 'pool:about-people-online')
L.check({"what-could-go-wrong": 3, "what-to-do": 3, "about-people-online": 2}, {"what-could-go-wrong": 1, "what-to-do": 2, "about-people-online": 1},
        ['what-could-go-wrong', 'what-to-do', 'about-people-online'])

NOTES = {
    "estimatedTimeMinutes": "20 minutes, in one or two short sittings, with about 5 minutes of pretend play away from any device",
    "howToIntroduce": [
        "Read every part of this lesson aloud. Your child is not expected to read it alone.",
        "The standard asks children to determine the risks of using the Internet, and names talking with other people online and sharing identifying information with strangers. This lesson is about people. The next lesson is about which information is private.",
        "Keep the tone calm. The message is not that the Internet is full of bad people. It is that a child cannot tell who is on the other side of a screen, so the child stops and tells a grown-up.",
        "Use the word stranger the way the lesson does: a person you and your family do not know. A friendly player met only in a game is still a stranger.",
        "The lesson also shows safe talking online: a call that a grown-up sets up with someone the family knows. Children need both sides so that the rule is not \"never talk to anyone\".",
        "Say plainly, and more than once, that your child will not be in trouble for telling you, even if they already answered a stranger or were using a device without asking. Fear of punishment is the main reason children keep quiet.",
        "No part of this lesson asks your child to go online or to chat with anyone. The pretend game in \"Apply and explain\" is done out loud or on paper. Do not test your child with a real stranger or a real chat.",
        "If your child uses games or apps that let players write to each other, look at what the maker of each one offers for limiting or turning off messages. This lesson cannot tell you what your own games allow.",
        "If your child tells you about a real message that worries you, stay calm, thank them for telling, and keep the message so that you can decide what to do next.",
        "The questions on the screen cannot watch your child refuse to answer. \"Apply and explain\" is where you see it. The app keeps what is typed and does not mark it. Tick each line of the answer key as you see or hear it.",
    ],
    "commonMisconceptions": [
        {"misconception": "Thinking a picture or a name shows who a player really is.", "coachingPrompt": "Could a grown-up choose a puppy picture? So what does the picture tell us?"},
        {"misconception": "Thinking a nice player from a game is a friend the family knows.", "coachingPrompt": "Have we met this person? Do Mom or Dad know them? Then what do we call them?"},
        {"misconception": "Thinking that telling will lead to trouble.", "coachingPrompt": "If someone online asks about you, what do I want you to do? Will I be cross with you for telling?"},
        {"misconception": "Thinking every person online is dangerous, so calls with family are scary.", "coachingPrompt": "Who set up the call with Grandma? Do we know Grandma? Then is it fine to talk?"},
    ],
    "checkCoverage": [
        "Each mastery check has 8 questions. Your child passes with no more than 2 wrong. Read each question and its choices aloud.",
        "Three questions tell a short story and ask what could go wrong.",
        "Three questions tell a short story and ask what the child in it should do. Some of the stories are safe calls with people the family knows.",
        "Two questions ask about people online: that a person can pretend, who a stranger is, and the three steps.",
        "The check shows that your child knows the risks and the plan. It cannot show what your child does when a real message arrives. That is why the telling rule, and your calm answer when they tell, matter most.",
    ],
}

if __name__ == '__main__':
    print(L.write(sys.argv[1], NOTES, None))
