"""Kindergarten Spanish M1-L02 (WL.K12.NM.6.1): Friendly Greetings Where Spanish Is Spoken."""
import sys
from gksp import Lesson, places, put

L = Lesson(
    1,
    2,
    'Friendly Greetings Where Spanish Is Spoken',
    'gk.spanish.nm.k_greeting_customs',
    'WL.K12.NM.6.1',
    ['WL.K12.NM.3.1'],
)

L.text(
    'goal',
    'g-world',
    'Mateo tells us that Spanish is spoken in more than 20 countries! People everywhere use kind greetings, '
    'yet different families and places have slightly different polite habits—like saying Buenos días, shaking hands, '
    'waving, or using respectful titles with grown-ups. You do not need any game for this lesson.',
)
L.text(
    'goal',
    'g-goal',
    'Goal: I can recognize basic greeting and celebration customs in Spanish-speaking places and understand that polite customs can differ.',
)
L.items(
    'goal',
    'g-before',
    [
        'A grown-up reads every word and choice aloud with you.',
        'Talk about one friendly greeting your own family likes to use at home.',
    ],
)
L.word('g-word1', 'Custom', 'A polite habit or way families do things, like greeting elders or singing birthday songs.')
L.word('g-word2', 'Señor [seh-NYOR] / Señora [seh-NYOH-rah]', 'Polite words like Mr. and Mrs. used with grown-ups you are meeting.')
L.word('g-word3', '¡Feliz cumpleaños! [feh-LEES koom-pleh-AH-nyohs]', 'Happy birthday! Remember the wavy ñ sounds like ny in canyon.')
L.word('g-word4', 'Chao [CHOW]', 'Another friendly way to say goodbye, popular in many Spanish-speaking countries.')

L.text('teach', 't-head', 'Kind Customs Across Spanish-Speaking Places')
L.text('teach', 't-1', '1. Respect for grown-ups: Many children greet a new grown-up politely with Buenos días, señor or Buenos días, señora (with a wave, smile, or gentle handshake).')
L.text('teach', 't-2', '2. More than one right way! In some countries people say Adiós; in others people often say Chao. Some families greet with a hug or cheek kiss, and a friendly wave is ALWAYS polite too.')
L.text('teach', 't-3', '3. Celebration greetings: On birthdays, families sing and say ¡Feliz cumpleaños! During festive days, towns may hang bright paper banners like papel picado in Mexico.')
L.text('teach', 't-4', '4. Remember: Even in one country, families and regions differ. Saying "both ways can be right" shows respect!')

L.text('worked', 'w1-intro', 'Worked Example 1: You meet your neighbor Mrs. Gomez in the morning. Which polite Spanish title fits?')
L.step('w1-s1', 'Señor is for a man; señora is for a woman.')
L.step('w1-s2', 'Smile, wave, and say: Buenos días, señora! [seh-NYOH-rah].')

L.text('worked', 'w2-intro', 'Worked Example 2: One friend says "Adiós" and another says "Chao" when leaving the park. Who is right?')
L.step('w2-s1', 'Spanish is spoken in over 20 countries, so people use different goodbye words.')
L.step('w2-s2', 'Both Adiós and Chao are friendly, correct ways to say goodbye!')

# Guided (3)
L.one(
    'gp1',
    'Which polite word means "Mr." when greeting a grown-up man?',
    ['Señor', '¡Hola!', 'Chao'],
    1,
    'Señor [seh-NYOR] is a respectful title for a man.',
    'guided',
    hint='Pick the title word with the wavy ñ sound.',
)
L.one(
    'gp2',
    'What does "¡Feliz cumpleaños!" celebrate?',
    ['Bedtime', 'A birthday', 'Lunchtime'],
    2,
    '¡Feliz cumpleaños! means Happy birthday.',
    'guided',
    hint='Think of candles, cake, and a party song.',
)
L.one(
    'gp3',
    'Which choice is true about greeting customs across Spanish-speaking places?',
    ['Only one town', 'Never wave hi', 'Customs vary'],
    3,
    'Different countries and families share varied, equally polite customs.',
    'guided',
    hint='Remember Spanish is spoken in over 20 countries.',
)

# Independent (6)
L.one(
    'ip1',
    'Which polite word means "Mrs." when greeting a grown-up woman?',
    ['Señora', 'Noches', 'Tardes'],
    1,
    'Señora [seh-NYOH-rah] is a respectful title for a woman.',
    'independent',
)
L.one(
    'ip2',
    'One friend says "Chao" and another says "Adiós." What do both mean?',
    ['Thank you', 'Goodbye', 'Morning'],
    2,
    'Both Chao and Adiós mean goodbye.',
    'independent',
)
L.one(
    'ip3',
    'How does the Spanish letter ñ sound in "Señor"?',
    ['Like ch', 'Like sh', 'Like ny'],
    3,
    'The ñ sounds like ny in canyon: seh-NYOR.',
    'independent',
)
L.one(
    'ip4',
    'If a child does not want a hug during a greeting, what is polite?',
    ['Wave kindly', 'Stomp away', 'Hide quietly'],
    1,
    'A warm wave and smile with polite words are always respectful.',
    'independent',
)
L.one(
    'ip5',
    'In how many countries is Spanish spoken?',
    ['Only one', 'Over twenty', 'Just two'],
    2,
    'Spanish is spoken in more than 20 countries worldwide.',
    'independent',
)
L.one(
    'ip6',
    'What are colorful cut-paper festival banners seen in parts of Mexico called?',
    ['Azulejos', 'Alpacas', 'Papel picado'],
    3,
    'Papel picado are traditional festive cut-paper banners in parts of Mexico.',
    'independent',
)

L.written(
    'ae1',
    'With a grown-up, pretend to greet a new grown-up neighbor using a polite title (señor or señora) and a wave or smile. Tell why both Adiós and Chao are good goodbyes.',
    'Check that the child chooses señor/señora with a polite wave/greeting and explains that Spanish speakers in different places use different friendly words.',
    'Buenos días, señora! (waves) Both Adiós and Chao mean goodbye in different places.',
    'apply',
)
L.written(
    'ext1',
    'Share one polite greeting or birthday habit from your own home with a grown-up. Notice one way it feels similar to or different from "¡Feliz cumpleaños!" or polite waves.',
    'Verify one respectful observation linking a Spanish custom to an unnamed home/family tradition (no private details needed).',
    'We sing Happy Birthday at home just like Spanish families sing ¡Feliz cumpleaños!',
    'extension',
)

# Pool A: polite-customs (12)
pA_slots = places(12, 3, 4021)
pA_items = [
    ('pc-01', 'Which word shows polite respect to a man?', 'Señor', ['Tarde', 'Noche'], 'Señor means Mr. or sir.'),
    ('pc-02', 'Which word shows polite respect to a woman?', 'Señora', ['Luego', 'Gusto'], 'Señora means Mrs. or ma’am.'),
    ('pc-03', 'Which friendly goodbye is also used in many countries?', 'Chao', ['Días', 'Llamo'], 'Chao is a widely used friendly goodbye.'),
    ('pc-04', 'What is a polite greeting if you skip hugs?', 'Warm smile', ['Loud stomp', 'Turned back'], 'A smile and wave are always polite.'),
    ('pc-05', 'How do families show respect in varied places?', 'Different ways', ['Always yelling', 'Never speaking'], 'Polite customs vary respectfully by place and family.'),
    ('pc-06', 'Which letter shape signals the "ny" sound?', 'Wavy ñ', ['Soft c', 'Silent h'], 'The tilde (~) marks ñ as a ny sound.'),
    ('pc-07', 'Is Spanish spoken in only one country?', 'No, over twenty', ['Yes, only Spain', 'Yes, only Peru'], 'Over 20 countries speak Spanish.'),
    ('pc-08', 'When is morning greeting time in most places?', 'Breakfast time', ['Midnight stars', 'Late bedtime'], 'Morning starts the day with Buenos días.'),
    ('pc-09', 'A family says "¡Adiós!" while another says "¡Chao!" Truth?', 'Both are right', ['Only one works', 'Both mean hello'], 'Different regions share valid goodbye words.'),
    ('pc-10', 'What is a "custom" in a community?', 'Shared habit', ['Secret puzzle', 'Broken pencil'], 'Customs are shared polite habits and traditions.'),
    ('pc-11', 'Which greeting fits meeting a new coach respectfully?', 'Hola, señor', ['Adiós, agua', 'Noche, sopa'], 'Hola, señor greets a new adult politely.'),
    ('pc-12', 'How does respectful listening handle new customs?', 'Stay curious', ['Tease others', 'Refuse waves'], 'Curiosity and kindness respect cultural differences.'),
]
for (qid, prompt, right, wrongs, why), slot in zip(pA_items, pA_slots):
    L.one(qid, prompt, put(right, wrongs, slot), slot, why, 'pool:polite-customs')

# Pool B: celebrations-and-respect (12)
pB_slots = places(12, 3, 4022)
pB_items = [
    ('cr-01', 'Which phrase means "Happy birthday"?', 'Feliz cumpleaños', ['Saludos amigos', 'Hasta mañana'], '¡Feliz cumpleaños! wishes someone a happy birthday.'),
    ('cr-02', 'Colorful cut-paper banners in Mexico are:', 'Papel picado', ['Azulejo tile', 'Buenas tardes'], 'Papel picado decorates festive Mexican courtyards.'),
    ('cr-03', 'Which celebration uses birthday wishes in Spanish?', 'A friend’s party', ['Washing dishes', 'Folding clean rugs'], 'Birthdays bring songs and ¡Feliz cumpleaños!'),
    ('cr-04', 'Do ALL families in Mexico look and celebrate the exact same way?', 'No, regions vary', ['Yes, all the same', 'Only one festival'], 'Every country has diverse regions and family traditions.'),
    ('cr-05', 'When greeting with a wave instead of a hug, you are:', 'Still polite', ['Being grumpy', 'Breaking rules'], 'Waves, smiles, and kind words are always respectful.'),
    ('cr-06', 'Which sound matches the "ñ" in "cumpleaños"?', 'ny as in canyon', ['zz as in zero', 'kk as in kettles'], 'The ñ sounds like ny: koom-pleh-AH-nyohs.'),
    ('cr-07', 'Which phrase fits arriving at a birthday gathering?', '¡Feliz cumpleaños!', ['¡Hasta luego!', '¡Buenas noches!'], 'Wish the birthday friend ¡Feliz cumpleaños!'),
    ('cr-08', 'Saying "both words are right" about Chao and Adiós shows:', 'Cultural respect', ['Careless guessing', 'Silly teasing'], 'Recognizing regional variety shows respect.'),
    ('cr-09', 'Which setting inspired Mateo’s sunny courtyard theme?', 'Central Mexico', ['Snowy glacier', 'Outer space'], 'Mateo’s world is a regional composite inspired by Guanajuato and Oaxaca.'),
    ('cr-10', 'What helps two families celebrate kindly together?', 'Sharing stories', ['Walking out fast', 'Ignoring guests'], 'Listening and sharing build friendship.'),
    ('cr-11', 'Which clue says a picture shows a festive custom?', 'Party banners', ['Quiet closet', 'Empty eraser'], 'Festive banners signal celebrations and traditions.'),
    ('cr-12', 'How do children greet elders warmly in Spanish?', 'Polite titles', ['Loud whistles', 'Sleepy shrugs'], 'Titles like señor and señora show courtesy.'),
]
for (qid, prompt, right, wrongs, why), slot in zip(pB_items, pB_slots):
    L.one(qid, prompt, put(right, wrongs, slot), slot, why, 'pool:celebrations-and-respect')

# Practice (6 + 6)
prA_slots = places(6, 3, 4023)
prA_items = [
    ('play-pc-1', 'Polite word for "Mr.":', 'Señor', ['Tarde', 'Luego'], 'Señor is a polite title for a man.'),
    ('play-pc-2', 'Polite word for "Mrs.":', 'Señora', ['Noches', 'Buenos'], 'Señora is a polite title for a woman.'),
    ('play-pc-3', 'Another friendly goodbye:', 'Chao', ['Días', 'Hola'], 'Chao means goodbye in many places.'),
    ('play-pc-4', 'Sound of Spanish letter ñ:', 'Like ny', ['Like zz', 'Like th'], 'The ñ sounds like ny in canyon.'),
    ('play-pc-5', 'Spanish-speaking countries:', 'Over twenty', ['Just one', 'Only two'], 'Spanish is spoken in over 20 countries.'),
    ('play-pc-6', 'Polite greeting without hugs:', 'Wave', ['Yell', 'Hide'], 'A wave and smile are polite.'),
]
for (qid, prompt, right, wrongs, why), slot in zip(prA_items, prA_slots):
    L.one(qid, prompt, put(right, wrongs, slot), slot, why, 'practice:polite-customs')

prB_slots = places(6, 3, 4024)
prB_items = [
    ('play-cr-1', 'Spanish birthday wish:', 'Feliz cumpleaños', ['Buenos días', 'Buenas noches'], '¡Feliz cumpleaños! means happy birthday.'),
    ('play-cr-2', 'Mexican cut-paper banners:', 'Papel picado', ['Gran teatro', 'Calle nueva'], 'Papel picado are festive cut-paper banners.'),
    ('play-cr-3', 'A shared family habit:', 'Custom', ['Pencil', 'Eraser'], 'Customs are shared traditions.'),
    ('play-cr-4', 'Do customs match everywhere?', 'They vary', ['Always same', 'Never exist'], 'Traditions differ across regions and families.'),
    ('play-cr-5', 'Both Chao and Adiós are:', 'Correct', ['Invalid', 'Mistakes'], 'Both are valid ways to say goodbye.'),
    ('play-cr-6', 'Greeting new elders uses:', 'Respect', ['Shouting', 'Teasing'], 'Courtesy honors elders.'),
]
for (qid, prompt, right, wrongs, why), slot in zip(prB_items, prB_slots):
    L.one(qid, prompt, put(right, wrongs, slot), slot, why, 'practice:celebrations-and-respect')

L.set_checks('polite-customs', 'celebrations-and-respect')

NOTES = {
    'estimatedTimeMinutes': '15-20 minutes read aloud with a parent',
    'howToIntroduce': [
        'Reference dossier: docs/handoffs/ag-gk-spanish-m1-pilot/CULTURAL_SOURCES_DOSSIER.md (culture-mexico@v1 requires independent cultural review before publication).',
        'Explain that Mateo’s courtyard is a friendly regional composite inspired by central/southern Mexico (Guanajuato and Oaxaca), NOT how all of Mexico looks.',
        'Read sound guides slowly: ñ sounds like ny (señor = seh-NYOR, cumpleaños = koom-pleh-AH-nyohs); chao sounds like CHOW.',
        'Audio status (D14/D15): unrecorded; parent reads aloud with bracketed guides.',
    ],
    'commonMisconceptions': [
        {
            'misconception': 'Thinking there is only one right Spanish greeting or that every family celebrates the exact same way.',
            'coachingPrompt': 'Remind your child that over 20 countries speak Spanish, so Adiós and Chao (and waves or handshakes) are all polite choices.',
        },
        {
            'misconception': 'Pronouncing ñ like a plain n ("seh-NOR").',
            'coachingPrompt': 'Practice the canyon sound: "ny" -> seh-NYOR, seh-NYOH-rah.',
        },
    ],
    'checkCoverage': [
        'Mastery check asks 8 questions: 4 on polite customs and 4 on celebrations and respect. Passing is 6 of 8 (75%).',
        'Review check asks 5 questions: 2 on polite customs and 3 on celebrations and respect. Passing is 4 of 5 (80%).',
        'Apply and Extension are checked by you and are not scored by the computer.',
    ],
}

if __name__ == '__main__':
    print(L.write(sys.argv[1], NOTES))
