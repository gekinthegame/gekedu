"""Kindergarten Spanish M1-L01 pilot (WL.K12.NM.3.1): ¡Hola y adiós! Saying Hello and Goodbye."""
import sys
from gksp import Lesson, places, put

L = Lesson(
    1,
    1,
    '¡Hola y adiós! Saying Hello and Goodbye',
    'gk.spanish.nm.k_greetings',
    'WL.K12.NM.3.1',
    [],
)

L.text(
    'goal',
    'g-world',
    '¡Hola! Mateo waves from a sunny courtyard in Mexico with a big friendly smile. '
    'Today a grown-up reads these words aloud with you so you can say hello, share a name (your own or a favorite toy’s name), '
    'and say goodbye in Spanish! You do not need any game for this lesson; everything is right on these pages.',
)
L.text(
    'goal',
    'g-goal',
    'Goal: I can say hello, share a name, meet someone politely, and say goodbye in Spanish with a wave and a smile.',
)
L.items(
    'goal',
    'g-before',
    [
        'A grown-up reads every word and choice aloud with you.',
        'Pick one stuffed animal, puppet, or toy friend to practice greeting together.',
    ],
)
L.word('g-word1', '¡Hola! [OH-lah]', 'Hello! The h is silent—say OH-lah.')
L.word('g-word2', 'Buenos días [BWEH-nohs DEE-ahs]', 'Good morning! Use it when you wake up and eat breakfast.')
L.word('g-word3', 'Buenas tardes [BWEH-nahs TAR-dehs]', 'Good afternoon! Use it after lunch or late in the afternoon.')
L.word('g-word4', 'Buenas noches [BWEH-nahs NOH-chehs]', 'Good evening or good night! Use it when it is dark outside or at bedtime.')
L.word('g-word5', 'Me llamo… [meh YAH-moh]', 'My name is… The double l sounds like y in yes.')
L.word('g-word6', '¿Cómo te llamas? [KOH-moh teh YAH-mahs]', 'What is your name? A friendly way to ask a child or toy friend.')
L.word('g-word7', 'Mucho gusto [MOO-choh GOO-stoh]', 'Nice to meet you! Reply with Mucho gusto or Igualmente [ee-gwahl-MEHN-teh].')
L.word('g-word8', 'Adiós [ah-DYOHS] / Hasta luego [AH-stah LWEH-goh]', 'Goodbye / See you later! (The h in hasta is silent too.)')

L.text('teach', 't-head', 'Four Easy Steps to Say Hello and Goodbye')
L.text('teach', 't-1', '1. Say hello for the time of day: ¡Hola! works anytime. Use Buenos días in the morning, Buenas tardes in the late afternoon, and Buenas noches after dark.')
L.text('teach', 't-2', '2. Share a name and ask back: Say Me llamo ___ (My name is ___). Then ask a friend or toy, ¿Cómo te llamas? (What is your name?).')
L.text('teach', 't-3', '3. Be glad to meet them: Say Mucho gusto (Nice to meet you). Your friend can answer Mucho gusto or Igualmente (Same to you)!')
L.text('teach', 't-4', '4. Wave goodbye kindly: Say Adiós (Goodbye) or Hasta luego (See you later). A warm smile or wave is always polite—you never have to hug anyone you do not want to hug.')
L.text('teach', 't-5', 'Sound tip: Spanish h is silent (OH-lah, AH-stah). Double l (ll) sounds like y in yes (meh YAH-moh). Read each sound guide in brackets slowly!')

L.text('worked', 'w1-intro', 'Worked Example 1: It is breakfast time and the morning sun is just coming up. Which Spanish greeting fits best?')
L.step('w1-s1', 'Breakfast happens in the morning—not late afternoon or bedtime.')
L.step('w1-s2', 'Wave and say: Buenos días! [BWEH-nohs DEE-ahs].')

L.text('worked', 'w2-intro', 'Worked Example 2: You meet Mateo’s toy rabbit for the first time. How do you tell the rabbit your name (or a silly pretend name) and say nice to meet you?')
L.step('w2-s1', 'Say your name first: Me llamo ___ [meh YAH-moh].')
L.step('w2-s2', 'Add polite meeting words: Mucho gusto! [MOO-choh GOO-stoh].')

# Guided (3) — read aloud by parent, non-leaking hints
L.one(
    'gp1',
    'At breakfast, you wave to your grown-up. Which Spanish phrase means "Good morning"?',
    ['Buenos días', 'Buenas noches', 'Hasta luego'],
    1,
    'Buenos días [BWEH-nohs DEE-ahs] is the morning greeting.',
    'guided',
    hint='Pick the phrase with the sunny morning word "días."',
)
L.one(
    'gp2',
    'You meet a friendly puppet and want to say "My name is..." Which phrase starts that?',
    ['Mucho gusto', 'Me llamo', '¡Adiós!'],
    2,
    'Me llamo [meh YAH-moh] means "My name is."',
    'guided',
    hint='Choose the two short words starting with "Me."',
)
L.one(
    'gp3',
    'It is time to head home after playing. Which phrase means "See you later"?',
    ['Buenos días', 'Igualmente', 'Hasta luego'],
    3,
    'Hasta luego [AH-stah LWEH-goh] means "See you later."',
    'guided',
    hint='Pick the friendly parting phrase with a silent h at the start.',
)

# Independent (6) — no hints
L.one(
    'ip1',
    'Which Spanish word means "Hello" at ANY time of day?',
    ['¡Hola!', 'Adiós', 'Noches'],
    1,
    '¡Hola! [OH-lah] works morning, afternoon, or night.',
    'independent',
)
L.one(
    'ip2',
    'The moon and stars are out at bedtime. Which phrase means "Good night"?',
    ['Buenos días', 'Buenas noches', 'Buenas tardes'],
    2,
    'Buenas noches [BWEH-nahs NOH-chehs] is used after dark and at bedtime.',
    'independent',
)
L.one(
    'ip3',
    'How do you say the first letter "h" in ¡Hola!?',
    ['Loud hiss', 'Say like y', 'Completely silent'],
    3,
    'Spanish h is silent: say OH-lah.',
    'independent',
)
L.one(
    'ip4',
    'A new toy friend says "Mucho gusto!" What is a polite reply?',
    ['Igualmente', 'Buenos días', 'Hasta luego'],
    1,
    'Igualmente [ee-gwahl-MEHN-teh] means "Likewise" or "Same to you."',
    'independent',
)
L.one(
    'ip5',
    'At 4:30 in the sunny late afternoon, which greeting fits best?',
    ['Buenas noches', 'Buenas tardes', 'Hasta mañana'],
    2,
    'Buenas tardes [BWEH-nahs TAR-dehs] fits late afternoon.',
    'independent',
)
L.one(
    'ip6',
    'How does the double "ll" sound in "Me llamo"?',
    ['Like an s', 'Like an l', 'Like a y'],
    3,
    'In most Spanish-speaking places, ll sounds like y: meh YAH-moh.',
    'independent',
)

L.written(
    'ae1',
    'Speaking mission (grown-up writes or checks): Pick one toy friend. Wave and say hello for the time of day, say "Me llamo ___" (your name or a pretend name), say "Mucho gusto," and say goodbye in Spanish.',
    'Listen for clear effort (a perfect accent is not expected): one time-fitting greeting or ¡Hola!, "Me llamo ___", "Mucho gusto", and "Adiós" or "Hasta luego".',
    'Child waved and said: "Buenos días, me llamo Bear. Mucho gusto. ¡Adiós!"',
    'apply',
)
L.written(
    'ext1',
    'Try it twice today: say one greeting in the morning and a different greeting in the late afternoon or at bedtime. Tell your grown-up which two phrases you used.',
    'Verify the child chose two distinct greetings matching the actual parts of the day (e.g., Buenos días and Buenas noches).',
    'Morning: Buenos días. Bedtime: Buenas noches.',
    'extension',
)

# Pool A: greetings-and-goodbyes (12) — exact 4/4/4 slots, naturally balanced lengths & alpha
pA_slots = places(12, 3, 4011)
pA_items = [
    ('gg-01', 'Which phrase means "Hello" morning, noon, or night?', '¡Hola!', ['Adiós', 'Buenos días'], '¡Hola! works at any time of day.'),
    ('gg-02', 'When the sun rises before breakfast, say:', 'Buenos días', ['Buenas noches', 'Hasta luego'], 'Use Buenos días in the morning.'),
    ('gg-03', 'At 4:30 in the late afternoon, say:', 'Buenas tardes', ['Buenos días', 'Buenas noches'], 'Use Buenas tardes in the late afternoon.'),
    ('gg-04', 'When stars shine at bedtime, say:', 'Buenas noches', ['Adiós', 'Hasta luego'], 'Use Buenas noches after dark and at bedtime.'),
    ('gg-05', 'When waving bye to a toy friend, say:', 'Adiós', ['¡Hola!', 'Buenas tardes'], 'Adiós means goodbye.'),
    ('gg-06', 'Which phrase means "See you later"?', 'Hasta luego', ['¡Hola!', 'Buenos días'], 'Hasta luego means see you later.'),
    ('gg-07', 'Which greeting fits eating oatmeal at 8:00 AM?', 'Buenos días', ['Buenas tardes', 'Adiós'], '8:00 AM is morning, so say Buenos días.'),
    ('gg-08', 'Which greeting fits snack time at 4:00 PM?', 'Buenas tardes', ['Adiós', 'Hasta luego'], '4:00 PM is late afternoon, so say Buenas tardes.'),
    ('gg-09', 'Which phrase fits tucking a teddy bear into bed?', 'Buenas noches', ['Buenas tardes', '¡Hola!'], 'Bedtime calls for Buenas noches.'),
    ('gg-10', 'Your friend visits at noon. Which anytime hello fits?', '¡Hola!', ['Buenas noches', 'Hasta luego'], '¡Hola! is the friendly everyday hello.'),
    ('gg-11', 'You leave the park at 2:00 PM and will play again soon. Say:', 'Hasta luego', ['Buenas noches', 'Buenas tardes'], 'Hasta luego says goodbye until later.'),
    ('gg-12', 'Which parting word matches "Bye-bye" in English?', 'Adiós', ['¡Hola!', 'Buenos días'], 'Adiós means goodbye.'),
]
for (qid, prompt, right, wrongs, why), slot in zip(pA_items, pA_slots):
    L.one(qid, prompt, put(right, wrongs, slot), slot, why, 'pool:greetings-and-goodbyes')

# Pool B: names-and-meeting (12) — exact 4/4/4 slots, naturally balanced lengths & alpha
pB_slots = places(12, 3, 4012)
pB_items = [
    ('nm-01', 'Which phrase says "My name is Mateo"?', 'Me llamo Mateo', ['Vamos al parque', 'Hasta muy pronto'], 'Me llamo starts sharing a name.'),
    ('nm-02', 'Which question asks a friend "What is your name?"', '¿Cómo te llamas?', ['¿Cómo estás hoy?', '¿Qué tal amigos?'], '¿Cómo te llamas? asks a friendly name question.'),
    ('nm-03', 'Which phrase means "Nice to meet you"?', 'Mucho gusto', ['Hasta luego', 'Buenos días'], 'Say Mucho gusto when meeting someone new.'),
    ('nm-04', 'When someone says "Mucho gusto," you can answer:', 'Igualmente', ['Hasta luego', '¡Adiós!'], 'Igualmente means likewise / same to you.'),
    ('nm-05', 'In ¡Hola!, how do you sound out the letter h?', 'Say nothing', ['Loud h puff', 'Say like sh'], 'The h in ¡Hola! is silent: OH-lah.'),
    ('nm-06', 'In Hasta luego, how do you sound out the letter h?', 'Stay silent', ['Say like th', 'Say like ch'], 'The h in Hasta is silent: AH-stah.'),
    ('nm-07', 'In Me llamo, how does double "ll" usually sound?', 'Like y in yes', ['Like r in run', 'Like z in zoo'], 'Double l usually sounds like y: meh YAH-moh.'),
    ('nm-08', 'Which greeting gesture is ALWAYS polite if you skip hugs?', 'Wave and smile', ['Yell and shout', 'Stomp your feet'], 'A warm wave and smile are always respectful.'),
    ('nm-09', 'A puppet says "¿Cómo te llamas?" How do you begin?', 'Me llamo Pip', ['¡Adiós!', '¡Gracias!'], 'Answer with Me llamo and a name.'),
    ('nm-10', 'You hear the sound "OH-lah." Which Spanish word is it?', '¡Hola!', ['Adiós', 'Gracias'], 'OH-lah is how you say ¡Hola! (Hello).'),
    ('nm-11', 'Which sound guide matches "¡Hola!"?', 'OH-lah', ['HO-yah', 'PO-lah'], '¡Hola! is pronounced OH-lah.'),
    ('nm-12', 'Which sound guide matches "Adiós"?', 'ah-DYOHS', ['eh-LAHYO', 'oo-TEEYS'], 'Adiós is pronounced ah-DYOHS.'),
]
for (qid, prompt, right, wrongs, why), slot in zip(pB_items, pB_slots):
    L.one(qid, prompt, put(right, wrongs, slot), slot, why, 'pool:names-and-meeting')

# Practice (6 + 6) — standalone prospective game bank (zero hints, zero figures, prompt <= 280, label <= 45)
prA_slots = places(6, 3, 4013)
prA_items = [
    ('play-gg-1', 'Spanish word for "Hello":', '¡Hola!', ['Adiós!', 'Luego!'], '¡Hola! means hello.'),
    ('play-gg-2', 'Morning greeting in Spanish:', 'Buenos días', ['Buenas tardes', 'Buenas noches'], 'Buenos días is good morning.'),
    ('play-gg-3', 'Late afternoon greeting:', 'Buenas tardes', ['Buenos días', 'Buenas noches'], 'Buenas tardes is good afternoon.'),
    ('play-gg-4', 'Bedtime greeting in Spanish:', 'Buenas noches', ['Buenos días', 'Buenas tardes'], 'Buenas noches is good night.'),
    ('play-gg-5', 'Spanish word for "Goodbye":', 'Adiós', ['Gusto', 'Llamo'], 'Adiós means goodbye.'),
    ('play-gg-6', 'Spanish for "See you later":', 'Hasta luego', ['Mucho gusto', 'Buenos días'], 'Hasta luego means see you later.'),
]
for (qid, prompt, right, wrongs, why), slot in zip(prA_items, prA_slots):
    L.one(qid, prompt, put(right, wrongs, slot), slot, why, 'practice:greetings-and-goodbyes')

prB_slots = places(6, 3, 4014)
prB_items = [
    ('play-nm-1', 'Start saying "My name is":', 'Me llamo', ['Te gusto', 'Ya luego'], 'Me llamo means my name is.'),
    ('play-nm-2', 'Ask a toy "What is your name?":', '¿Cómo te llamas?', ['¿Cómo estás hoy?', '¿Qué tal amigos?'], '¿Cómo te llamas? asks a name.'),
    ('play-nm-3', 'Say "Nice to meet you":', 'Mucho gusto', ['Buenos días', 'Hasta luego'], 'Mucho gusto means nice to meet you.'),
    ('play-nm-4', 'Polite reply to Mucho gusto:', 'Igualmente', ['Buenos días', 'Hasta luego'], 'Igualmente means likewise.'),
    ('play-nm-5', 'First letter h in ¡Hola! is:', 'Silent', ['Loudly', 'Rolled'], 'Spanish h is silent.'),
    ('play-nm-6', 'Sound of ll in Me llamo:', 'Like y', ['Like z', 'Like p'], 'Double l usually sounds like y.'),
]
for (qid, prompt, right, wrongs, why), slot in zip(prB_items, prB_slots):
    L.one(qid, prompt, put(right, wrongs, slot), slot, why, 'practice:names-and-meeting')

L.set_checks('greetings-and-goodbyes', 'names-and-meeting')

NOTES = {
    'estimatedTimeMinutes': '15-25 minutes read aloud with a parent, plus 5-10 minutes for the toy-friend speaking mission',
    'howToIntroduce': [
        'You do not need to speak Spanish! Every Spanish phrase has a simple English sound guide in brackets; stress the CAPITAL letters slightly.',
        'Key sounds: h is silent (¡Hola! = OH-lah; Hasta = AH-stah); double l (ll) usually sounds like y in yes (llamo = YAH-moh). Vowels stay short and clear: a (father), e (pet), i (machine), o (note), u (rule).',
        'Audio status (D14/D15): no recorded clips are shipped yet. See AUDIO_MANIFEST_D14_D15.json. When possible, let your child also hear a fluent Spanish speaker say these greetings.',
        'Kindergarten note: read every prompt and choice aloud together—independent sentence reading is NOT expected.',
        'Regional note: Spanish is spoken in 20+ countries. Chao/chau, ¿Qué tal?, ¿Cómo estás?, and Rioplatense ll = sh are all correct. Noon vs. late afternoon shifts vary by country, so this lesson uses clearly morning, clearly late-afternoon (4:00-4:30 PM), and bedtime cues.',
        'Comfort & privacy: waving and smiling are always polite—never require hugs or cheek kisses. Saying a toy’s or fictional character’s name works just as well as a real name.',
    ],
    'commonMisconceptions': [
        {
            'misconception': 'Pronouncing the h in ¡Hola! ("HOH-lah") or saying ll like an English l ("LAH-moh").',
            'coachingPrompt': 'Smile and whisper-check together: "Silent h: OH-lah! Double l says y: meh YAH-moh!"',
        },
        {
            'misconception': 'Using Buenos días at bedtime or late afternoon.',
            'coachingPrompt': 'Point out the window: morning sun = Buenos días; late afternoon = Buenas tardes; dark/stars = Buenas noches.',
        },
        {
            'misconception': 'Thinking a greeting requires hugging or kissing someone.',
            'coachingPrompt': 'Remind your child that a friendly wave, smile, or high-five with kind words is always polite.',
        },
    ],
    'checkCoverage': [
        'Mastery check asks 8 questions: 4 on greetings/goodbyes and 4 on names/meeting/sounds. Passing is 6 of 8 (75%).',
        'Review check asks 5 questions: 2 on greetings/goodbyes and 3 on names/meeting/sounds. Passing is 4 of 5 (80%) per Ace #3912 Decision 2.',
        'Apply, Extension, and the parent-observed speaking mission below are checked by you and are NOT scored by the computer.',
        'Because WL.K12.NM.3.1 is a speaking standard, a child can pass the read-aloud check and still need gentle practice saying the greetings aloud.',
    ],
    'mission': {
        'title': 'Speaking mission: Say hello to a toy friend (parent-observed)',
        'rounds': ['First try', 'Second try'],
        'practiceLabel': 'Phrases to practice again',
        'steps': [
            'Choose one toy, puppet, or doll friend. A grown-up plays the toy’s voice.',
            'Wave and greet the toy with ¡Hola! or the greeting that matches the real time of day.',
            'Say "Me llamo ___" (own name or a fun pretend name) and echo "¿Cómo te llamas?" together.',
            'Say "Mucho gusto!" and trade "Igualmente!" with a smile.',
            'Finish by waving goodbye with "Adiós" or "Hasta luego." Try once more later at a different time of day.',
        ],
        'checklist': [
            {
                'skill': 'Greeting or time-of-day match',
                'lookFor': 'Says ¡Hola!, or matches Buenos días (morning), Buenas tardes (late afternoon), or Buenas noches (after dark).',
            },
            {
                'skill': 'Shares a name',
                'lookFor': 'Says "Me llamo ___" (real or fictional character/toy name).',
            },
            {
                'skill': 'Polite meeting words',
                'lookFor': 'Says "Mucho gusto" or "Igualmente" with a wave or smile.',
            },
            {
                'skill': 'Says goodbye',
                'lookFor': 'Says "Adiós" or "Hasta luego" (or "Buenas noches" at bedtime).',
            },
        ],
    },
}

if __name__ == '__main__':
    print(L.write(sys.argv[1], NOTES))
