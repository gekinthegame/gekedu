"""Kindergarten Spanish M2-L02 (WL.K12.NM.3.6): Wave, Smile, and Say It Clearly."""
import sys
from gksp import Lesson, places, put

L = Lesson(
    2,
    2,
    'Wave, Smile, and Say It Clearly',
    'gk.spanish.nm.k_gestures_and_tone',
    'WL.K12.NM.3.6',
    ['WL.K12.NM.3.1'],
)

L.text(
    'goal',
    'g-world',
    'Lucia shows how hands, eyes, and voice tone help Spanish words shine clearly! '
    'A rising voice asks a question, a bright cheerful voice shares excitement, and a gentle wave makes ¡Hola! crystal clear. '
    'You do not need any game for this lesson.',
)
L.text(
    'goal',
    'g-goal',
    'Goal: I can use friendly gestures, facial expressions, and voice tone to make my Spanish message clear.',
)
L.items(
    'goal',
    'g-before',
    [
        'A grown-up reads every word and cue aloud with you.',
        'Practice smiling, waving, nodding sí, and shaking your head gently for no!',
    ],
)
L.word('g-word1', 'Gesture', 'A helpful hand, head, or body movement that makes your meaning clear (like waving or nodding).')
L.word('g-word2', 'Question tone (¿...?)', 'Your voice glides UP at the end, just like asking "¿Cómo te llamas?"')
L.word('g-word3', 'Happy exclamation (¡...!)', 'A bright, warm, excited voice—like "¡Hola!" or "¡Gracias!"')
L.word('g-word4', 'Calm gentle tone', 'A soft, polite voice—great for asking "por favor" or "perdón."')

L.text('teach', 't-head', 'Hands, Faces, and Voices Work Together!')
L.text('teach', 't-1', '1. Upside-down marks give voice clues! Spanish puts ¿ before a question (voice goes UP!) and ¡ before an excited greeting (bright happy voice!).')
L.text('teach', 't-2', '2. Match your body to your word: wave for ¡Hola! and Adiós, nod yes for Sí, shake head gently for No, cup ear for Escucha.')
L.text('teach', 't-3', '3. Kind face clues: A soft smile fits Gracias and Buenos días; a gentle tilted head fits ¿Cómo estás?')
L.text('teach', 't-4', '4. Remember: Polite gestures never force hugs or kisses—waving and smiling are always wonderful!')

L.text('worked', 'w1-intro', 'Worked Example 1: You see the mark "¿Cómo estás?" How should your voice sound at the end?')
L.step('w1-s1', 'The ¿ and ? marks tell us it is a QUESTION.')
L.step('w1-s2', 'Lift your voice gently UP at the end and tilt your head curiously!')

L.text('worked', 'w2-intro', 'Worked Example 2: You say "No, gracias" to extra broccoli. Which gesture helps clarify your meaning?')
L.step('w2-s1', 'A smile stays polite while shaking your head gently side to side.')
L.step('w2-s2', 'Gentle head shake + calm voice = clear, kind message!')

# Guided (3)
L.one(
    'gp1',
    'Which gesture clearly matches saying "¡Hola!" from across the courtyard?',
    ['A friendly wave', 'Crossing arms', 'Closing eyes'],
    1,
    'A warm wave matches saying hello clearly.',
    'guided',
    hint='Move one open hand side to side with a smile.',
)
L.one(
    'gp2',
    'How does your voice move at the end of "¿Cómo te llamas?"',
    ['Stops silently', 'Goes gently up', 'Turns to a yawn'],
    2,
    'Question tone rises at the end to show you are asking.',
    'guided',
    hint='Think of asking your friend a curious question.',
)
L.one(
    'gp3',
    'Which gesture clearly matches saying "Sí"?',
    ['Turn backward', 'Shrug fast', 'Nod yes'],
    3,
    'Nodding reinforces the meaning of Sí (yes).',
    'guided',
    hint='Move your chin gently down and up.',
)

# Independent (6)
L.one(
    'ip1',
    'What do the marks ¡ and ! tell your voice to do on "¡Gracias!"?',
    ['Sound bright', 'Whisper low', 'Stop speaking'],
    1,
    'Exclamation marks signal warm, happy expression.',
    'independent',
)
L.one(
    'ip2',
    'Which head movement matches saying "No, gracias"?',
    ['High bounce', 'Gentle shake', 'Deep bow'],
    2,
    'A gentle side-to-side head shake clarifies No.',
    'independent',
)
L.one(
    'ip3',
    'Which voice tone fits asking softly for "agua, por favor"?',
    ['Loud yell', 'Grumpy growl', 'Polite calm'],
    3,
    'A calm polite voice matches por favor.',
    'independent',
)
L.one(
    'ip4',
    'Which mark sits at the VERY START of a Spanish question?',
    ['Upside-down ¿', 'Tiny comma ,', 'Straight bar |'],
    1,
    'Spanish places ¿ at the start and ? at the end of questions.',
    'independent',
)
L.one(
    'ip5',
    'Why do gestures help when you are learning a brand-new language?',
    ['Hide words', 'Show meaning', 'Stop listening'],
    2,
    'Gestures give extra visual clues so listeners understand clearly.',
    'independent',
)
L.one(
    'ip6',
    'Which hand clue matches saying "Escucha" (listen)?',
    ['Waving foot', 'Pointing toe', 'Cupping ear'],
    3,
    'Cupping an ear clearly shows listening.',
    'independent',
)

L.written(
    'ae1',
    'Speaking mission (grown-up checks): Say three short Spanish cues aloud with matching gestures and voice tone: (1) a happy greeting (¡Hola!), (2) a gentle please (agua, por favor), and (3) a curious question (¿Cómo estás?).',
    'Observe clear pairing of voice tone + gesture: warm wave for greeting, calm polite voice for please, rising voice for question.',
    'Child waved brightly for ¡Hola!, asked calmly for agua, por favor, and lifted voice upward on ¿Cómo estás?',
    'apply',
)
L.written(
    'ext1',
    'Have a grown-up say "¿Sí?" with a puzzled face, and answer "Sí!" (nod + bright smile) or "No, gracias" (gentle head shake).',
    'Verify gesture and voice tone clearly match the chosen answer.',
    'Child nodded with a big smile and said "¡Sí!"',
    'extension',
)

# Pool A: helpful-gestures (12)
pA_slots = places(12, 3, 5021)
pA_items = [
    ('hg-01', 'Which gesture matches "¡Hola!" best?', 'Open wave', ['Clap', 'Closed eyes'], 'A wave clarifies hello.'),
    ('hg-02', 'Which gesture matches "Sí" best?', 'Gentle nod', ['Side shake', 'Yawn'], 'A nod shows yes.'),
    ('hg-03', 'Which gesture matches "No" best?', 'Head shake', ['Two hops', 'Big clap'], 'A gentle shake shows no.'),
    ('hg-04', 'Which gesture matches "Adiós" best?', 'Bye wave', ['Toe tap', 'Ear tug'], 'Waving goodbye clarifies Adiós.'),
    ('hg-05', 'Which gesture matches "Escucha" best?', 'Hand by ear', ['Foot in air', 'Shut eyelids'], 'Cupping an ear signals listening.'),
    ('hg-06', 'Which gesture matches "Mira" best?', 'Point eyes', ['Clap knees', 'Pat tummy'], 'Pointing near eyes highlights looking.'),
    ('hg-07', 'Which face matches "Feliz" best?', 'Warm smile', ['Tiny frown', 'Angry scowl'], 'A smile matches feeling happy.'),
    ('hg-08', 'Which face matches "Triste" best?', 'Soft frown', ['Wide grin', 'Quick wink'], 'A gentle frown shows sadness.'),
    ('hg-09', 'Which gesture matches "Aplaude"?', 'Hand claps', ['Leg swings', 'Head rolls'], 'Clapping clarifies aplaude.'),
    ('hg-10', 'Which gesture matches "Para"?', 'Open palm', ['Spin jump', 'Wave foot'], 'Holding up a palm signals stop.'),
    ('hg-11', 'Which polite greeting avoids forcing hugs?', 'Wave, smile', ['Stomp, glare', 'Hide, frown'], 'A wave and smile are always respectful.'),
    ('hg-12', 'Why add a gesture to a new Spanish word?', 'Adds clarity', ['Hides sounds', 'Blocks meaning'], 'Gestures clarify meaning for listeners.'),
]
for (qid, prompt, right, wrongs, why), slot in zip(pA_items, pA_slots):
    L.one(qid, prompt, put(right, wrongs, slot), slot, why, 'pool:helpful-gestures')

# Pool B: voice-tone-clues (12)
pB_slots = places(12, 3, 5022)
pB_items = [
    ('vt-01', 'Which tone fits "¿Cómo estás?"?', 'Rising end', ['Flat yawn', 'Loud stomp'], 'Questions lift at the end.'),
    ('vt-02', 'Which tone fits "¡Hola!"?', 'Bright cheer', ['Sleepy sigh', 'Quiet whisper'], 'Greetings sound warm and bright.'),
    ('vt-03', 'Which tone fits "por favor"?', 'Soft polite', ['Shrill yell', 'Angry bark'], 'Polite requests stay calm and gentle.'),
    ('vt-04', 'Which tone fits "perdón"?', 'Gentle calm', ['Harsh shout', 'Mean teasing'], 'Apologies sound gentle and sincere.'),
    ('vt-05', 'Which mark opens a Spanish question?', 'Inverted ¿', ['Period dot', 'Comma curl'], 'Spanish questions begin with ¿.'),
    ('vt-06', 'Which mark opens a Spanish exclamation?', 'Inverted ¡', ['Slash line', 'Colon pair'], 'Spanish exclamations begin with ¡.'),
    ('vt-07', 'Seeing "¿" tells a speaker to:', 'Lift voice', ['Mute sound', 'Whisper no'], '¿ gives an early clue to ask a question.'),
    ('vt-08', 'Seeing "¡" tells a speaker to:', 'Sound glad', ['Close book', 'Turn away now'], '¡ gives an early clue for warm excitement.'),
    ('vt-09', 'A calm voice + open palm for "Para" means:', 'Clear stop', ['Silly song', 'Fast chase'], 'Palm + steady voice make stop unmistakable.'),
    ('vt-10', 'What helps a listener tell "¿Sí?" from "¡Sí!"?', 'Voice tone', ['Shirt hue', 'Room rug'], 'Rising tone asks; bright tone answers gladly.'),
    ('vt-11', 'Saying "Gracias" with a smile feels:', 'Warm, kind', ['Cold, rude', 'Loud, harsh'], 'Expression matches polite gratitude.'),
    ('vt-12', 'Should a speaker yell Spanish words loudly to be clear?', 'No, speak slow', ['Yes, scream hi', 'Yes, talk fast'], 'Slow, clear speech beats shouting.'),
]
for (qid, prompt, right, wrongs, why), slot in zip(pB_items, pB_slots):
    L.one(qid, prompt, put(right, wrongs, slot), slot, why, 'pool:voice-tone-clues')

# Practice (6 + 6)
prA_slots = places(6, 3, 5023)
prA_items = [
    ('play-hg-1', 'Gesture for "¡Hola!":', 'Wave', ['Yawn', 'Hide'], 'Wave hello.'),
    ('play-hg-2', 'Gesture for "Sí":', 'Nod', ['Run', 'Nap'], 'Nod yes.'),
    ('play-hg-3', 'Gesture for "No":', 'Shake', ['Stomp', 'Shout'], 'Gentle head shake.'),
    ('play-hg-4', 'Gesture for "Escucha":', 'Cup ear', ['Tap toe', 'Rub nose'], 'Cup your ear to listen.'),
    ('play-hg-5', 'Gesture for "Para":', 'Palm up', ['Toe hop', 'Big wink'], 'Open palm signals stop.'),
    ('play-hg-6', 'Face for "Feliz":', 'Smile', ['Scowl', 'Frown'], 'Smile shows happy.'),
]
for (qid, prompt, right, wrongs, why), slot in zip(prA_items, prA_slots):
    L.one(qid, prompt, put(right, wrongs, slot), slot, why, 'practice:helpful-gestures')

prB_slots = places(6, 3, 5024)
prB_items = [
    ('play-vt-1', 'Start mark for questions:', '¿', ['.', ','], '¿ starts Spanish questions.'),
    ('play-vt-2', 'Start mark for cheers:', '¡', [';', ':'], '¡ starts Spanish exclamations.'),
    ('play-vt-3', 'End tone on "¿Cómo estás?":', 'Goes up', ['Whispers', 'Stops flat'], 'Questions rise at the end.'),
    ('play-vt-4', 'Best tone for "por favor":', 'Polite', ['Rude', 'Shouting'], 'Calm polite tone fits please.'),
    ('play-vt-5', 'Best pace to speak clearly:', 'Slow', ['Zoom', 'Rush'], 'Slow and clear beats rushing.'),
    ('play-vt-6', 'What tells "¿Sí?" from "¡Sí!"?', 'Tone', ['Sock', 'Desk'], 'Voice tone changes meaning.'),
]
for (qid, prompt, right, wrongs, why), slot in zip(prB_items, prB_slots):
    L.one(qid, prompt, put(right, wrongs, slot), slot, why, 'practice:voice-tone-clues')

L.set_checks('helpful-gestures', 'voice-tone-clues')

NOTES = {
    'estimatedTimeMinutes': '15-20 minutes read aloud with a parent, plus 5 minutes acting out tone and gestures',
    'howToIntroduce': [
        'Show how ¡ and ¿ act like friendly road signs BEFORE the words begin!',
        'Try saying "¿Sí?" (curious rising tone) next to "¡Sí!" (joyful cheer) — kids love hearing the difference.',
        'Pronunciation model clips are recommended but unrecorded pending D14/D15 (AUDIO_MANIFEST_D14_D15.json).',
    ],
    'commonMisconceptions': [
        {
            'misconception': 'Reading Spanish questions with a flat voice.',
            'coachingPrompt': 'Trace a little curved hill in the air going UP at the end of ¿Cómo estás?',
        },
        {
            'misconception': 'Thinking bigger/louder volume makes Spanish clearer.',
            'coachingPrompt': 'Model slow, warm, clear speech paired with one simple hand clue.',
        },
    ],
    'checkCoverage': [
        'Mastery check asks 8 questions: 4 on helpful gestures and 4 on voice-tone clues. Passing is 6 of 8 (75%).',
        'Review check asks 5 questions: 2 on helpful gestures and 3 on voice-tone clues. Passing is 4 of 5 (80%).',
        'Apply, Extension, and the parent-observed mission below are checked by you and are NOT scored by the computer.',
    ],
    'mission': {
        'title': 'Speaking mission: Say it with hands, face, and voice (parent-observed)',
        'rounds': ['First try', 'Second try'],
        'practiceLabel': 'Tone or gesture cues to practice again',
        'steps': [
            'Ask your child to say ¡Hola! with a bright voice and a friendly wave.',
            'Ask for a polite agua, por favor with a calm, gentle tone.',
            'Ask ¿Cómo estás? with a curious rising voice at the end and a small head tilt.',
        ],
        'checklist': [
            {'skill': 'Happy greeting + gesture', 'lookFor': 'Bright friendly voice paired with a wave or smile.'},
            {'skill': 'Polite please tone', 'lookFor': 'Calm, gentle voice on por favor.'},
            {'skill': 'Rising question tone', 'lookFor': 'Voice rises upward at the end of ¿Cómo estás?'},
        ],
    },
}

if __name__ == '__main__':
    print(L.write(sys.argv[1], NOTES))
