"""Kindergarten Spanish M2-L03 (WL.K12.NM.6.2): Polite Gestures and Traditions."""
import sys
from gksp import Lesson, places, put

L = Lesson(
    2,
    3,
    'Polite Gestures and Traditions',
    'gk.spanish.nm.k_cultural_gestures',
    'WL.K12.NM.6.2',
    ['WL.K12.NM.6.1'],
)

L.text(
    'goal',
    'g-world',
    'In Lucia’s Andalusian courtyard in Spain, blue-and-gold ceramic azulejo tiles line the walls and potted orange trees shade the bench. '
    'Today we explore polite body language, everyday greetings, and traditional arts across Spain and other Spanish-speaking places! '
    'You do not need any game for this lesson.',
)
L.text(
    'goal',
    'g-goal',
    'Goal: I can recognize polite gestures, body language, and regional traditions in Spanish-speaking cultures.',
)
L.items(
    'goal',
    'g-before',
    [
        'A grown-up reads every word aloud with you.',
        'Notice how waving, smiling, and saying polite words help neighbors feel welcome anywhere!',
    ],
)
L.word('g-word1', 'Azulejo [ah-soo-LEH-hoh]', 'Glazed ceramic tiles with geometric patterns seen in parts of Spain (like Córdoba and Seville).')
L.word('g-word2', 'Sobremesa [soh-breh-MEH-sah]', 'A warm tradition in Spain and other places of staying at the table after a meal to talk and laugh together.')
L.word('g-word3', 'Tú [TOO] / Usted [oo-STEHD]', 'Two ways to say "you": friendly tú with peers/family, polite usted with new grown-ups.')
L.word('g-word4', 'Tradition', 'A special custom passed down in families or neighborhoods over many years.')

L.text('teach', 't-head', 'Body Language & Everyday Traditions')
L.text('teach', 't-1', '1. Polite greetings vary! Some families hug or give cheek kisses; others shake hands or wave. Every family decides what feels comfortable, and waving with a smile is ALWAYS respectful.')
L.text('teach', 't-2', '2. Friendly tú vs. polite usted: In Spain, people often use friendly tú freely, while many families in Mexico and Latin America teach children to use usted with new grown-ups.')
L.text('teach', 't-3', '3. Together at the table: Sobremesa is the happy time after eating when families stay seated to chat and share stories.')
L.text('teach', 't-4', '4. Regional beauty: Blue-and-gold azulejo tiles decorate courtyards in Andalusia (southern Spain)—one special region, NOT all of Spain!')

L.text('worked', 'w1-intro', 'Worked Example 1: After dinner, Lucia’s family stays at the table chatting happily for 20 minutes. What is that tradition called?')
L.step('w1-s1', 'Azulejo is a decorative tile; sobremesa literally means "over the table."')
L.step('w1-s2', 'It is called sobremesa!')

L.text('worked', 'w2-intro', 'Worked Example 2: You see colorful blue-and-gold courtyard tiles in Córdoba, Spain. Does EVERY city in Spain look identical to Córdoba?')
L.step('w2-s1', 'Spain has many different regions, climates, foods, and building styles.')
L.step('w2-s2', 'No! Andalusia is one wonderful regional tradition within Spain.')

# Guided (3)
L.one(
    'gp1',
    'What are patterned ceramic tiles seen in southern Spain called?',
    ['Azulejos', 'Sobremesa', 'Crayolas'],
    1,
    'Azulejos [ah-soo-LEH-hohs] are traditional glazed ceramic tiles.',
    'guided',
    hint='Pick the Spanish tile word starting with A.',
)
L.one(
    'gp2',
    'Which tradition means relaxing and chatting after a meal together?',
    ['Buenos días', 'Sobremesa', 'Hasta luego'],
    2,
    'Sobremesa celebrates lingering warmly around the table.',
    'guided',
    hint='Think of sitting together right after dinner.',
)
L.one(
    'gp3',
    'When meeting a new grown-up respectfully, which Spanish word for "you" is polite?',
    ['Chao', 'Agua', 'Usted'],
    3,
    'Usted [oo-STEHD] is the formal, respectful way to say "you."',
    'guided',
    hint='Pick the polite U-word used for adults you just met.',
)

# Independent (6)
L.one(
    'ip1',
    'Which word for "you" is friendly and used with peers or family?',
    ['Tú', 'No', 'Yo'],
    1,
    'Tú [TOO] is the friendly form of "you."',
    'independent',
)
L.one(
    'ip2',
    'Is Andalusia’s courtyard style the ONLY style in all of Spain?',
    ['Yes, every town', 'No, regions vary', 'Only one street'],
    2,
    'Spain has many diverse regional landscapes and traditions.',
    'independent',
)
L.one(
    'ip3',
    'In Spain, do people tend to use "tú" more freely than in some Latin American places?',
    ['Never allowed', 'Only on Fridays', 'Yes, often'],
    3,
    'Usage of tú vs. usted varies respectfully by country and family.',
    'independent',
)
L.one(
    'ip4',
    'Lucia’s everyday outfit is a cardigan, jeans/trousers, and sneakers. Why?',
    ['Kids wear modern clothes', 'Only one costume exists', 'Tiles require sneakers'],
    1,
    'Contemporary children dress in everyday modern clothing—not costumes.',
    'independent',
)
L.one(
    'ip5',
    'Which gesture is ALWAYS respectful if someone prefers personal space?',
    ['Pulling sleeves', 'Smiling and waving', 'Shouting closely'],
    2,
    'Waves and smiles respect personal comfort everywhere.',
    'independent',
)
L.one(
    'ip6',
    'Where is Spain located?',
    ['South America', 'Outer space', 'Europe'],
    3,
    'Spain is in Europe.',
    'independent',
)

L.written(
    'ae1',
    'Tell a grown-up what "sobremesa" means and one polite way families show kindness during greetings (such as smiling, waving, or using usted).',
    'Verify accurate description of sobremesa (lingering/chatting after a meal) and one respectful greeting habit.',
    'Sobremesa is talking together after eating. Waving and saying usted are polite ways to greet.',
    'apply',
)
L.written(
    'ext1',
    'Draw a simple square tile pattern using blue, gold, and white inspired by geometric azulejo designs. Point to the repeating shapes!',
    'Confirm simple geometric pattern inspired respectfully by ceramic tile traditions.',
    'Child drew blue stars and gold diamonds alternating in a 2×2 tile square.',
    'extension',
)

# Pool A: polite-body-language (12)
pA_slots = places(12, 3, 5031)
pA_items = [
    ('pb-01', 'Which word for "you" is polite for new elders?', 'Usted', ['Amigo', 'Lunes'], 'Usted is the polite adult "you."'),
    ('pb-02', 'Which word for "you" is friendly for peers?', 'Tú', ['Sí', 'No'], 'Tú is the friendly "you."'),
    ('pb-03', 'A wave and warm smile show:', 'Kind respect', ['Loud anger', 'Hasty exit'], 'Waves and smiles are always respectful.'),
    ('pb-04', 'Does every Spanish-speaking family greet with cheek kisses?', 'No, habits vary', ['Yes, every time', 'Always three hugs'], 'Greeting comfort varies by family and region.'),
    ('pb-05', 'When unsure whether to hug or wave, best choice?', 'Offer a wave', ['Grab both arms', 'Stare silently'], 'A friendly wave respects everyone’s comfort.'),
    ('pb-06', 'In Spain vs. Mexico, how is "tú" used?', 'Varies by place', ['Banned in Spain', 'Only used at noon'], 'Spain often uses tú more freely; both norms are polite.'),
    ('pb-07', 'Which habit shows good listening during sobremesa?', 'Facing speaker', ['Blocking ears', 'Throwing bread'], 'Facing the speaker shows care and attention.'),
    ('pb-08', 'Which gesture works across countries for "hello"?', 'Friendly wave', ['Grumpy scowl', 'Foot stomping'], 'A friendly wave is widely understood.'),
    ('pb-09', 'A thumbs-up icon inside our app is:', 'Modern UI pose', ['Old salute', 'Ancient dances'], 'App feedback poses are modern UI cues, not cultural gestures.'),
    ('pb-10', 'How do polite speakers treat unfamiliar gestures?', 'Ask and learn', ['Mock and tease', 'Ignore people'], 'Curiosity and kindness show cultural respect.'),
    ('pb-11', 'Which phrase pairs well with a polite wave to a teacher?', 'Hola, señora', ['Adiós, agua', 'Noche, mesa'], 'Hola, señora is warm and polite.'),
    ('pb-12', 'Do everyday children in Spain wear costumes to school?', 'No, modern clothes', ['Yes, fancy costumes', 'Yes, heavy ball gowns'], 'Children wear normal modern clothing day to day.'),
]
for (qid, prompt, right, wrongs, why), slot in zip(pA_items, pA_slots):
    L.one(qid, prompt, put(right, wrongs, slot), slot, why, 'pool:polite-body-language')

# Pool B: traditions-of-spain (12)
pB_slots = places(12, 3, 5032)
pB_items = [
    ('ts-01', 'Which Spanish word names glazed patterned tiles?', 'Azulejo', ['Viernes', 'Mañana'], 'Azulejos are ceramic tiles with geometric designs.'),
    ('ts-02', 'Which Spanish word names chatting after a meal?', 'Sobremesa', ['Buenos días', 'Hasta luego'], 'Sobremesa means staying at the table to visit.'),
    ('ts-03', 'Which continent is Spain located in?', 'Europe', ['Africa', 'Arctic'], 'Spain is in Europe.'),
    ('ts-04', 'Which Spanish region inspired Lucia’s tile courtyard?', 'Andalusia', ['Antarctica', 'Alaska'], 'Córdoba and Seville are in Andalusia, southern Spain.'),
    ('ts-05', 'Does Andalusia represent ALL regions of Spain?', 'No, just one', ['Yes, all towns', 'Yes, every hill'], 'Spain has diverse regions, foods, and architecture.'),
    ('ts-06', 'Which museum in Valencia preserves ceramic traditions?', 'Ceramics museum', ['Train depot', 'Rocket launchpad'], 'Museo Nacional de Cerámica “González Martí” is in Valencia.'),
    ('ts-07', 'Which fruit trees shade Lucia’s sunny courtyard?', 'Orange trees', ['Cactus poles', 'Frozen pines'], 'Potted citrus orange trees appear in Andalusian patios.'),
    ('ts-08', 'What is a "tradition"?', 'Shared custom', ['Old pencil', 'Empty backpack'], 'Traditions are customs shared across generations.'),
    ('ts-09', 'Why do families enjoy sobremesa together?', 'Share stories', ['Rush outside', 'Wash sneakers'], 'Sobremesa builds warm connection after eating.'),
    ('ts-10', 'What shape patterns often decorate azulejo tiles?', 'Star shapes', ['Mud puddles', 'Shoe prints'], 'Geometric stars and rosettes adorn ceramic tiles.'),
    ('ts-11', 'Which two cities are UNESCO sites in Andalusia?', 'Córdoba, Seville', ['Oaxaca, Guanajuato', 'Cusco, Machu Picchu'], 'Córdoba and Seville are in southern Spain.'),
    ('ts-12', 'How does "c" in "gracias" often sound in Spain?', 'Gentle th', ['Hard k', 'Rolling r'], 'In Spain, c before i often sounds like th.'),
]
for (qid, prompt, right, wrongs, why), slot in zip(pB_items, pB_slots):
    L.one(qid, prompt, put(right, wrongs, slot), slot, why, 'pool:traditions-of-spain')

# Practice (6 + 6)
prA_slots = places(6, 3, 5033)
prA_items = [
    ('play-pb-1', 'Polite "you" for new elders:', 'Usted', ['Amigo', 'Lunes'], 'Usted is polite/formal.'),
    ('play-pb-2', 'Friendly "you" for peers:', 'Tú', ['Yo', 'No'], 'Tú is friendly/informal.'),
    ('play-pb-3', 'Kind greeting with space:', 'Wave', ['Poke', 'Yell'], 'Waving respects personal space.'),
    ('play-pb-4', 'Everyday kids in Spain wear:', 'Jeans', ['Armor', 'Robes'], 'Modern everyday clothing.'),
    ('play-pb-5', 'Tú and usted rules:', 'Vary', ['Same', 'Zero'], 'Norms differ by region/family.'),
    ('play-pb-6', 'App thumbs-up icon is:', 'UI cue', ['Statue', 'Custom'], 'Modern UI feedback pose.'),
]
for (qid, prompt, right, wrongs, why), slot in zip(prA_items, prA_slots):
    L.one(qid, prompt, put(right, wrongs, slot), slot, why, 'practice:polite-body-language')

prB_slots = places(6, 3, 5034)
prB_items = [
    ('play-ts-1', 'Patterned ceramic tiles:', 'Azulejo', ['Sobremesa', 'Viernes'], 'Azulejos are patterned tiles.'),
    ('play-ts-2', 'Chatting after a meal:', 'Sobremesa', ['Azulejo', 'Viernes'], 'Sobremesa means lingering to talk.'),
    ('play-ts-3', 'Continent holding Spain:', 'Europe', ['Arctic', 'Canada'], 'Spain is in Europe.'),
    ('play-ts-4', 'Southern Spain courtyard region:', 'Andalusia', ['Antarctic', 'Greenland'], 'Córdoba and Seville are in Andalusia.'),
    ('play-ts-5', 'Courtyard potted fruit trees:', 'Orange', ['Banana', 'Spruce'], 'Citrus orange trees grace patios.'),
    ('play-ts-6', 'Shared custom over time:', 'Tradition', ['Backpack', 'Umbrella'], 'Traditions are shared customs.'),
]
for (qid, prompt, right, wrongs, why), slot in zip(prB_items, prB_slots):
    L.one(qid, prompt, put(right, wrongs, slot), slot, why, 'practice:traditions-of-spain')

L.set_checks('polite-body-language', 'traditions-of-spain')

NOTES = {
    'estimatedTimeMinutes': '15-20 minutes read aloud with a parent',
    'howToIntroduce': [
        'Reference dossier: docs/handoffs/ag-gk-spanish-m1-pilot/CULTURAL_SOURCES_DOSSIER.md (culture-spain@v1 requires independent cultural review; UNESCO 313/383 + Museo Nacional de Cerámica Valencia cited).',
        'Highlight that Andalusia is ONE region of Spain—just like Florida is one region of the United States!',
        'Note that Lucia wears modern everyday clothing and app thumbs-up poses are modern UI cues, not traditional gestures.',
    ],
    'commonMisconceptions': [
        {
            'misconception': 'Thinking all of Spain looks like southern Andalusian courtyards.',
            'coachingPrompt': 'Explain that Spain also has snowy mountains, green coasts, busy modern cities, and varied traditions.',
        },
        {
            'misconception': 'Assuming cheek kisses or hugs are required in greetings.',
            'coachingPrompt': 'Always honor your child’s comfort: a smile, wave, or handshake is always polite.',
        },
    ],
    'checkCoverage': [
        'Mastery check asks 8 questions: 4 on polite body language and 4 on traditions of Spain. Passing is 6 of 8 (75%).',
        'Review check asks 5 questions: 2 on polite body language and 3 on traditions of Spain. Passing is 4 of 5 (80%).',
        'Apply and Extension are checked by you and are not scored by the computer.',
    ],
}

if __name__ == '__main__':
    print(L.write(sys.argv[1], NOTES))
