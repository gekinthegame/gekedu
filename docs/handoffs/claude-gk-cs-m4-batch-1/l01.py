"""Kindergarten Computer Science M4-L01, SC.K.PE.2.1: python3 l01.py <candidate root>."""
import sys
from gkcs import Lesson, places, put

L = Lesson(4, 1, "Clues Are Data: Kinds of Information",
           {"skill": 'gk.computer-science.pe.types_of_data', "standard": 'SC.K.PE.2.1', "prerequisites": ['SC.K.PE.3.1']})

L.text('goal', 'g-world', "Someone ate the last muffin at the Magnifier Club! Nora opens her notebook. She writes the number of crumbs: 6. She writes a word: blueberry. She draws a picture of a paw print. She hears a sound: woof! \"These clues are my data,\" says Nora. \"Now I can sort them out.\"")
L.text('goal', 'g-goal', "Goal: I can tell what data is, and name kinds of data: numbers, words, pictures and sounds.")
L.items('goal', 'g-before', ["Think of sorting things into groups.", "A grown-up reads this lesson aloud with you."])
L.word('g-word1', 'Information', "Things you can find out or know, such as how many, what color or whose.")
L.word('g-word2', 'Data', "Information that has been collected. It can be sorted and organized.")
L.word('g-word3', 'Collect', "To gather things together, such as clues in a notebook.")
L.word('g-word4', 'Organize', "To put things in groups or in order so they are easy to use.")

L.text('teach', 't-head', "Four Kinds of Data")
L.items('teach', 't-chart', [
    "A number: 6 crumbs.",
    "A word: blueberry.",
    "A picture: a drawing or a photo of a paw print.",
    "A sound: woof!",
])
L.text('teach', 't-idea1', "1. Information is what you can find out or know: how many, what color, whose, what it looks like.")
L.text('teach', 't-idea2', "2. When you collect information, you have data. Nora's clues are data. So is a list of your friends' favorite colors.")
L.text('teach', 't-idea3', "3. Data can be a number. A number tells how many or how much: 6 crumbs, 5 years old, 2 dogs.")
L.text('teach', 't-idea4', "4. Data can be a word. A name is a word. So is a color word, such as red, or a kind of pet, such as cat.")
L.text('teach', 't-idea5', "5. Data can be a picture. A photo is a picture. So is a drawing.")
L.text('teach', 't-idea6', "6. Data can be a sound. A bark, a song and a voice saying hello are sounds. A phone or a tablet can record a sound and play it back.")
L.text('teach', 't-idea7', "7. Data can be sorted and organized. Nora can put all the paw-print clues in one group. She can put her numbers in order.")
L.text('teach', 't-idea8', "8. Collect the data that fits your question. To find the club's favorite fruit, Nora asks each friend for their favorite fruit. Their shoe sizes would not help.")
L.text('teach', 't-idea9', "9. Computers keep data too: numbers, words, pictures and sounds. Some data is private, such as your full name and your address. You share it only with a parent or guardian.")

L.text('worked', 'w1-intro', "Worked Example 1: Nora counts 6 crumbs and writes 6. What kind of data is that?")
L.step('w1-s1', "6 tells how many crumbs.")
L.step('w1-s2', "It is a number.")
L.text('worked', 'w2-intro', "Worked Example 2: Nora takes a photo of the paw print. What kind of data is that?")
L.step('w2-s1', "A photo shows what something looks like.")
L.step('w2-s2', "It is a picture.")
L.text('worked', 'w3-intro', "Worked Example 3: Nora wants to know which fruit the club likes best. Which data helps: each friend's favorite fruit, or each friend's shoe size?")
L.step('w3-s1', "The question is about fruit.")
L.step('w3-s2', "Each friend's favorite fruit helps. Shoe sizes do not fit the question.")


def ask(id, prompt, right, wrongs, place, why, where, **more):
    L.one(id, prompt, put(right, wrongs, place), place, why, where, **more)


ask('gp1', "What is data?", "Information that has been collected", ["A kind of muffin", "A part of a keyboard"], 2,
    "Data is information that has been collected.", 'guided', hint="What did Nora call her clues?")
ask('gp2', "Nora writes the word \"blueberry.\" What kind of data is that?", "A word", ["A number", "A sound"], 1,
    "\"Blueberry\" is a word.", 'guided', hint="Look at the chart.")
ask('gp3', "Nora hears \"woof!\" What kind of data is that?", "A sound", ["A picture", "A number"], 3,
    "A bark is a sound.", 'guided', hint="Did Nora see it or hear it?")

ask('ip1', "What does \"collect\" mean?", "To gather things together", ["To throw things away", "To run fast"], 3, "To collect is to gather things together.", 'independent')
ask('ip2', "Sam writes that he is 5 years old. What kind of data is the 5?", "A number", ["A picture", "A sound"], 1, "5 tells how many years. It is a number.", 'independent')
ask('ip3', "Mia draws her house. What kind of data is the drawing?", "A picture", ["A number", "A word"], 2, "A drawing is a picture.", 'independent')
ask('ip4', "What can you do with data?", "Sort it and organize it", ["Eat it for lunch", "Wear it on your feet"], 1, "Data can be sorted and organized.", 'independent')
ask('ip5', "Nora wants to know the club's favorite fruit. Which data helps?", "Each friend's favorite fruit", ["Each friend's shoe size", "The color of the club door"], 3, "The question is about fruit, so she asks about fruit.", 'independent')
ask('ip6', "Ben writes his dog's name: Rex. What kind of data is that?", "A word", ["A sound", "A picture"], 2, "A name is a word.", 'independent')
ask('ip7', "A tablet plays back Ana's song. What kind of data is the song?", "A sound", ["A word on paper", "A number"], 1, "A song you can hear is a sound.", 'independent')
ask('ip8', "Who do you share private data with, such as your address?", "Only a parent or guardian", ["Anyone who asks", "Everyone in a game"], 2, "Private data is shared only with a parent or guardian.", 'independent')

L.written('ae1', "Be a data detective, with a grown-up. Choose something at home to find out about, such as a pet, a toy or your breakfast. Collect four clues about it: one number, one word, one picture and one sound. You can say them, draw them or make the sound. Tell your grown-up which kind each clue is. Then tell one way you could sort or organize your clues. Do not use real private data, such as your address. A grown-up may type what you say. On the printed page, you may draw your clues.",
          ["Gives a number, a word, a picture and a sound about one real thing.", "Names the kind of each clue correctly.", "Tells one way to sort or organize the clues, such as numbers together or in the order found.",
           "Says in some way that the clues are data, or information that was collected.", "Saying, signing, drawing or pointing all count. A described sound counts for a child who does not hear or speak it."],
          "My cat. Number: 4 legs. Word: Mittens. Picture: I drew her tail. Sound: meow. I can put the number first and the sound last.", 'apply')
L.written('ext1', "Ask a question and collect data for it. Choose a question, such as \"What is our family's favorite color?\" Ask three or four people. Your grown-up writes down what they say. Then sort the answers into groups. A grown-up may type what you found. On the printed page, you may draw the groups.",
          ["Asks a question that data can answer.", "Collects an answer from three or four people.", "The data fits the question.", "Sorts the answers into groups and says what the groups show."],
          "I asked what color do you like. Mom said blue. Dad said green. Grandma said blue. Blue has two. Green has one.", 'extension')

# One clue, and the child names its kind. Four kinds; each question offers three. Each kind is right three times and
# wrong six times. `skip` is the kind left out.
KIND = {'n': "A number", 'w': "A word", 'p': "A picture", 's': "A sound"}
CLUES = [("Nora counts the footprints by the door and writes 4. What kind of data is the 4?", 'n', 'p', "4 tells how many. It is a number."),
         ("Sam writes how many teeth he has lost: 2. What kind of data is the 2?", 'n', 's', "2 tells how many. It is a number."),
         ("Mia's list says there are 7 apples in the bowl. What kind of data is the 7?", 'n', 'w', "7 tells how many. It is a number."),
         ("Nora writes the color of the hat she found: green. What kind of data is \"green\"?", 'w', 'n', "\"Green\" is a color word."),
         ("Ben writes his sister's name on a card: Lily. What kind of data is \"Lily\"?", 'w', 'p', "A name is a word."),
         ("Ana writes what kind of pet her friend has: rabbit. What kind of data is \"rabbit\"?", 'w', 's', "\"Rabbit\" is a word."),
         ("Nora takes a photo of a muddy boot. What kind of data is the photo?", 'p', 'n', "A photo is a picture."),
         ("Leo draws the shape of a leaf he found. What kind of data is the drawing?", 'p', 'w', "A drawing is a picture."),
         ("Tam's mom takes a photo of Tam's block tower with a phone. What kind of data is the photo?", 'p', 's', "A photo is a picture."),
         ("Nora uses a tablet to record the squeak of the gate. What kind of data is the squeak?", 's', 'w', "A squeak is a sound."),
         ("Sam's dad records Sam singing. What kind of data is the singing on the recording?", 's', 'n', "Singing you can hear is a sound."),
         ("Mia hears a bell ring three rooms away. What kind of data is the ring of the bell?", 's', 'p', "A ring you can hear is a sound.")]
for n, ((prompt, right, skip, why), place) in enumerate(zip(CLUES, places(len(CLUES), 3, 411)), 1):
    wrongs = [KIND[k] for k in 'nwps' if k not in (right, skip)]
    ask(f'c-kind-{n}', prompt, KIND[right], wrongs if n % 2 else wrongs[::-1], place, why, 'pool:what-kind-of-data')

# A question someone wants to answer, and the data that fits it. The wrong choices are data about something else.
FITS = [("Nora wants to know which pet the club likes best. Which data does she collect?", "Each friend's favorite pet", ["Each friend's bedtime", "How tall the club's front door is"], "The question is about pets."),
        ("Sam wants to know how many children in his class walk to school. Which data does he collect?", "How each child gets to school", ["What each child ate for lunch", "The color of each coat"], "The question is about getting to school."),
        ("Mia wants to know which color is the family's favorite. Which data does she collect?", "The color each person likes best", ["How old each person is", "Each person's middle name"], "The question is about favorite colors."),
        ("Ben wants to know who in his family is the tallest. Which data does he collect?", "How tall each person is", ["What each person likes to eat", "The song each one likes"], "The question is about how tall people are."),
        ("Ana wants to know which bird comes to the feeder most. Which data does she collect?", "The kind of bird at each visit", ["The kind of car on the road", "How many socks she has"], "The question is about birds at the feeder."),
        ("Leo wants to know if it rained more days than it was sunny this week. Which data does he collect?", "The weather each day", ["His breakfast each day", "The shoes he wore each day of the week"], "The question is about the weather."),
        ("Tam wants to know what her dog's bark sounds like when the mail comes. Which data does she collect, with her mom's help?", "A recording of the bark", ["A photo of the mailbox", "The number of letters"], "The question is about a sound, so a recording helps."),
        ("Nora wants to know whose boot made the muddy print. Which data does she collect?", "The bottom of each friend's boot", ["Each friend's favorite game", "The number of windows"], "The question is about boots and the print."),
        ("Sam wants to know which fruit there is the most of in the bowl. Which data does he collect?", "How many of each fruit there are", ["How many spoons are in the drawer", "The color of the bowl"], "The question is about how many of each fruit."),
        ("Mia wants to remember what her sandcastle looked like. Which data does she collect, with her dad's help?", "A photo of it", ["The number of shells in her bucket", "A recording of the waves"], "The question is about what it looked like, so a picture helps."),
        ("Ben wants to know how many books each friend read this week. Which data does he collect?", "A number from each friend", ["A drawing of the library shelf", "A recording of the bus horn"], "The question is how many, so he collects numbers."),
        ("Ana wants to know the names of all the pets on her street. Which data does she collect, with her mom?", "The name of each pet", ["How long each pet's tail is", "A recording of rain"], "The question is about names.")]
for n, ((prompt, right, wrongs, why), place) in enumerate(zip(FITS, places(len(FITS), 3, 412)), 1):
    ask(f'c-fits-{n}', prompt, right, wrongs if n % 2 else wrongs[::-1], place, why, 'pool:which-data-helps')

# About data: what it is, and that it can be sorted and organized.
IDEAS = [("Nora's notebook has six clues in it. What are the clues?", "Data", ["Crumbs", "Muffins"], "Clues that have been collected are data."),
         ("Nora has these favorite colors from her friends: red, blue, red, red, blue. How can she organize this data?", "Put the reds together and the blues together", ["Rub out every answer", "Ask about shoes"], "Data can be sorted into groups."),
         ("Sam has the ages of four friends: 6, 5, 6, 5. How can he organize this data?", "Sort the ages into fives and sixes", ["Turn the ages into pets", "Hide his list"], "Data can be sorted into groups."),
         ("Which one is data?", "A list of the birds Ana saw today", ["A long nap on the sofa after a big lunch", "A jump in a puddle"], "A list of what Ana saw is information that was collected."),
         ("Why does Nora organize her data?", "So it is easy to use", ["So it gets lost", "So the muffin comes back"], "Organizing puts data in groups or in order so it is easy to use."),
         ("Nora has a number, a word, a picture and a sound in her notebook app. Are they all data?", "Yes. Data comes in many kinds", ["No. Only numbers can ever be data", "No. Only words are"], "Numbers, words, pictures and sounds can all be data."),
         ("A tablet keeps Mia's photos and songs. What is the tablet keeping?", "Her data", ["Her crayons", "Muffin crumbs"], "Photos and songs kept on a tablet are data."),
         ("A game asks Ben to type his home address. His address is private data. What does Ben do?", "He stops and tells his parent or guardian", ["He types his address in", "He asks the game for a prize"], "Private data is shared only with a parent or guardian."),
         ("Leo collected the names of his friends' pets. Which is a way to organize them?", "Put the names in ABC order", ["Forget the names", "Give all of the pets new names"], "Arranging in order is a way to organize data."),
         ("Tam wrote down the weather for five days. What did Tam do?", "Collected data", ["Changed the weather", "Made it rain for five days"], "Writing down what you find out is collecting data.")]
for n, ((prompt, right, wrongs, why), place) in enumerate(zip(IDEAS, places(len(IDEAS), 3, 413)), 1):
    ask(f'c-idea-{n}', prompt, right, wrongs if n % 2 else wrongs[::-1], place, why, 'pool:about-data')
L.check({"what-kind-of-data": 3, "which-data-helps": 3, "about-data": 2}, {"what-kind-of-data": 2, "which-data-helps": 1, "about-data": 1},
        ['what-kind-of-data', 'which-data-helps', 'about-data'])

NOTES = {
    "estimatedTimeMinutes": "20 minutes, in one or two short sittings",
    "howToIntroduce": [
        "Read every part of this lesson aloud. Your child is not expected to read it alone.",
        "The standard asks children to recognize different types of data, with data defined as a collection of information that can be used to sort and organize details. The lesson uses four kinds a child can tell apart: a number, a word, a picture and a sound.",
        "\"Data\" is a new word. Link it to the detective story: clues that Nora has collected are her data.",
        "The kind is about the clue itself, not what it is about. A photo of a number 4 on a door is a picture. The word \"four\" is a word. The lesson avoids these tricky cases; if your child raises one, it is a good talk.",
        "Sound questions say that a sound is heard or recorded. A child who does not hear can treat a sound as something a device records and plays, shows as a moving line, or that can be felt as a buzz.",
        "The lesson repeats one safety point from Map 2: private data, such as a full name or an address, is shared only with a parent or guardian. Every name in this lesson is made up. Do not type real private data into the app.",
        "In \"Apply and explain\", if a device is used to take a photo or record a sound, your child asks you first and you work it together. Drawing the picture and making the sound out loud are just as good.",
        "The app keeps what is typed in \"Apply and explain\" and does not mark it. Tick each line of the answer key as you hear or see it.",
    ],
    "commonMisconceptions": [
        {"misconception": "Thinking only numbers are data.", "coachingPrompt": "Nora drew the paw print. Is that a clue she collected? Then it is data too."},
        {"misconception": "Naming what the clue is about and not its kind, such as saying \"a dog\" for a bark.", "coachingPrompt": "Yes, it is about a dog. Is the bark a number, a word, a picture or a sound?"},
        {"misconception": "Collecting data that does not fit the question.", "coachingPrompt": "What do we want to find out? Will this help us answer that?"},
        {"misconception": "Thinking data is only something on a computer.", "coachingPrompt": "Nora's clues are in a paper notebook. Are they data?"},
    ],
    "checkCoverage": [
        "Each mastery check has 8 questions. Your child passes with no more than 2 wrong. Read each question and its choices aloud.",
        "Three questions give one clue and ask what kind of data it is.",
        "Three questions give something a child wants to find out and ask which data helps.",
        "Two questions ask what data is and how it can be organized.",
        "The check shows that your child can name kinds of data from a description. In \"Apply and explain\" you see your child collect real clues of each kind.",
    ],
}

if __name__ == '__main__':
    print(L.write(sys.argv[1], NOTES, None))
