(() => {
  'use strict';

  // Curriculum-aligned Grade 2 Reading / ELA data (FL ELA.2.F.1.3 & ELA.2.V.1.3)
  // Paired to Clapp's Magnifier Club (detectives v1) worksheets M1-L01, M1-L02, M1-L03, M1-L05.
  window.MAGNIFIER_BEAT_DATA = {
    chapters: [
      {
        id: 'm1-l01',
        label: 'Ch 1 · Vowel Teams (M1-L01)',
        code: 'ELA.2.F.1.3 (Part 1)',
        worksheetHref: '../../../content/worksheets/grade-2/ela/m1-l01-ela-2-f-1-3/v1/student-print.html',
        lanes: [
          { key: '1', label: 'oo (moon)', sub: 'long /uː/', color: '#38BDF8' },
          { key: '2', label: 'oo (book)', sub: 'short /ʊ/', color: '#34D399' },
          { key: '3', label: 'ea (eat/bread/great)', sub: 'ea team', color: '#FBBF24' },
          { key: '4', label: 'oi / oy / ou / ow', sub: 'sliding sound', color: '#F472B6' }
        ],
        items: [
          { word: 'moon', sentence: 'Soon the moon will shine on the lake.', lane: 0, why: 'In moon, oo makes the long oo sound.' },
          { word: 'spoon', sentence: 'Nora stirred her soup with a silver spoon.', lane: 0, why: 'Spoon has the same long oo sound as moon.' },
          { word: 'pool', sentence: 'Leaves floated gently on the quiet pool.', lane: 0, why: 'Pool rhymes with cool and sounds like oo in moon.' },
          { word: 'boot', sentence: 'A muddy boot print sat beside the door.', lane: 0, why: 'Boot uses the long oo sound like moon.' },
          { word: 'good', sentence: 'The detective read a good mystery book.', lane: 1, why: 'In good, oo makes the short oo sound like book.' },
          { word: 'wood', sentence: 'The clue box was carved from dark wood.', lane: 1, why: 'Wood uses the short oo sound like book.' },
          { word: 'foot', sentence: 'Leo measured one foot with his ruler.', lane: 1, why: 'Foot uses the short oo sound like book.' },
          { word: 'hood', sentence: 'Nora pulled up her rain hood in the mist.', lane: 1, why: 'Hood rhymes with good and sounds like book.' },
          { word: 'bread', sentence: 'The fresh bread smelled warm in the kitchen.', lane: 2, why: 'In bread, the vowel team ea makes the short e sound.' },
          { word: 'great', sentence: 'Great work cracking the Magnifier Club case!', lane: 2, why: 'In great, the vowel team ea makes the rare long a sound.' },
          { word: 'feather', sentence: 'A tiny blue feather rested near the bench.', lane: 2, why: 'In feather, the vowel team ea sounds like ea in bread.' },
          { word: 'leaf', sentence: 'A bright green leaf hid the brass key.', lane: 2, why: 'In leaf, the vowel team ea makes the long e sound like eat.' },
          { word: 'coin', sentence: 'The boy found a shiny coin in the garden.', lane: 3, why: 'In coin, oi makes the sliding diphthong sound.' },
          { word: 'cloud', sentence: 'A puffy cloud drifted over the treehouse.', lane: 3, why: 'In cloud, ou makes the sliding sound like out.' },
          { word: 'brown', sentence: 'The brown notebook held three coded clues.', lane: 3, why: 'In brown, ow makes the sliding sound like cow.' },
          { word: 'toy', sentence: 'A wooden toy train sat on the top shelf.', lane: 3, why: 'In toy, oy at the end makes the sliding sound like boy.' }
        ]
      },
      {
        id: 'm1-l02',
        label: 'Ch 2 · Syllables (M1-L02)',
        code: 'ELA.2.F.1.3 (Part 2)',
        worksheetHref: '../../../content/worksheets/grade-2/ela/m1-l02-ela-2-f-1-3/v1/student-print.html',
        lanes: [
          { key: '1', label: 'Open Syllable', sub: 'ends in vowel (ba-by)', color: '#38BDF8' },
          { key: '2', label: 'Closed Syllable', sub: 'ends in cons. (nap-kin)', color: '#34D399' },
          { key: '3', label: 'Vowel Team', sub: '2 vowels (rain-coat)', color: '#FBBF24' },
          { key: '4', label: 'Consonant -le', sub: 'ends in -le (cir-cle)', color: '#F472B6' }
        ],
        items: [
          { word: 'MO-ment', sentence: 'Wait one moment while Nora checks the lock.', lane: 0, why: 'Mo ends with the vowel o, so the first syllable is open and long.' },
          { word: 'BA-by', sentence: 'The baby owl blinked from the oak branch.', lane: 0, why: 'Ba ends with a vowel and says its long a name: open syllable.' },
          { word: 'PA-per', sentence: 'Write the clue neatly on lined paper.', lane: 0, why: 'Pa ends with a single vowel saying long a: open syllable.' },
          { word: 'TI-ger', sentence: 'A toy tiger guarded the library shelf.', lane: 0, why: 'Ti ends in the vowel i making a long i sound: open syllable.' },
          { word: 'NAP-kin', sentence: 'A clue was scribbled on a paper napkin.', lane: 1, why: 'Nap is closed by p and has a short a vowel sound.' },
          { word: 'BAS-ket', sentence: 'Carry the field guides in the wicker basket.', lane: 1, why: 'Bas ends with consonant s, making a short a closed syllable.' },
          { word: 'SUN-shine', sentence: 'Morning sunshine lit up the secret note.', lane: 1, why: 'Sun ends with consonant n and keeps a short u sound.' },
          { word: 'RAB-bit', sentence: 'The rabbit hopped past the garden gate.', lane: 1, why: 'Rab is closed by b with a short a vowel.' },
          { word: 'RAIN-coat', sentence: 'Nora hung her yellow raincoat by the door.', lane: 2, why: 'Rain uses the ai vowel team to make one long a sound.' },
          { word: 'BOAT-house', sentence: 'Follow the trail down to the wooden boathouse.', lane: 2, why: 'Boat uses the oa vowel team to make one long o sound.' },
          { word: 'TEAM-mate', sentence: 'Leo was a helpful teammate on the mystery.', lane: 2, why: 'Team uses the ea vowel team for a long e sound.' },
          { word: 'SNOW-flake', sentence: 'A paper snowflake hung inside the window.', lane: 2, why: 'Snow uses the ow vowel team for a long o sound.' },
          { word: 'pur-PLE', sentence: 'A purple ribbon marked the hidden page.', lane: 3, why: 'Ple is a consonant-le ending (p + le).' },
          { word: 'cir-CLE', sentence: 'Draw a neat circle around the first clue.', lane: 3, why: 'Cle is a consonant-le ending (c + le).' },
          { word: 'stum-BLE', sentence: 'Watch the loose stone so you do not stumble.', lane: 3, why: 'Ble is a consonant-le ending (b + le).' },
          { word: 'can-DLE', sentence: 'A brass candle holder sat on the desk.', lane: 3, why: 'Dle is a consonant-le ending (d + le).' }
        ]
      },
      {
        id: 'm1-l03',
        label: 'Ch 3 · Affixes & Silent (M1-L03)',
        code: 'ELA.2.F.1.3 (Part 3)',
        worksheetHref: '../../../content/worksheets/grade-2/ela/m1-l03-ela-2-f-1-3/v1/student-print.html',
        lanes: [
          { key: '1', label: 'Prefix', sub: 'un-, re-, pre-', color: '#38BDF8' },
          { key: '2', label: 'Suffix', sub: '-ful, -less, -ly', color: '#34D399' },
          { key: '3', label: 'Silent Letters', sub: 'kn-, wr-, -mb, gh-', color: '#FBBF24' },
          { key: '4', label: 'Sight Word', sub: 'irregular spelling', color: '#F472B6' }
        ],
        items: [
          { word: 'unlock', sentence: 'Use the brass key to unlock the chest.', lane: 0, why: 'The prefix un- attaches to the front of lock to mean open.' },
          { word: 'reread', sentence: 'Detectives reread the clue to check every word.', lane: 0, why: 'The prefix re- at the start means read again.' },
          { word: 'preview', sentence: 'Let us preview the map before we hike.', lane: 0, why: 'The prefix pre- at the start means look before.' },
          { word: 'unfair', sentence: 'Hiding the rules would be unfair to the team.', lane: 0, why: 'The prefix un- changes fair to mean not fair.' },
          { word: 'helpful', sentence: 'Leo gave Nora a helpful hint for the puzzle.', lane: 1, why: 'The suffix -ful at the end means full of help.' },
          { word: 'careless', sentence: 'A careless rush can miss an easy clue.', lane: 1, why: 'The suffix -less at the end means without care.' },
          { word: 'quietly', sentence: 'Both detectives tiptoed quietly down the hall.', lane: 1, why: 'The suffix -ly at the end tells how they tiptoed.' },
          { word: 'kindness', sentence: 'Thank you for your kindness and teamwork.', lane: 1, why: 'The suffix -ness at the end turns kind into a noun.' },
          { word: 'knight', sentence: 'A silver knight statue stood by the bookshelf.', lane: 2, why: 'Knight begins with a silent k before n (and silent gh).' },
          { word: 'write', sentence: 'Please write the time on your notepad.', lane: 2, why: 'Write begins with a silent w before r.' },
          { word: 'comb', sentence: 'A pocket comb rested beside the mirror.', lane: 2, why: 'Comb ends with a silent b after m.' },
          { word: 'ghost', sentence: 'The playful ghost story was only a joke.', lane: 2, why: 'Ghost has a silent h after g.' },
          { word: 'island', sentence: 'The treasure map showed a tiny island.', lane: 2, why: 'Island has a silent s in the middle.' },
          { word: 'because', sentence: 'We stayed inside because rain began to fall.', lane: 3, why: 'Because is a high-frequency word with an irregular spelling.' },
          { word: 'through', sentence: 'Sunlight shone through the treehouse window.', lane: 3, why: 'Through is a high-frequency sight word to know automatically.' },
          { word: 'enough', sentence: 'Three flashlights are enough for the whole club.', lane: 3, why: 'Enough is a high-frequency word with irregular -ough.' }
        ]
      },
      {
        id: 'm1-l05',
        label: 'Ch 4 · Context Clues (M1-L05)',
        code: 'ELA.2.V.1.3',
        worksheetHref: '../../../content/worksheets/grade-2/ela/m1-l05-ela-2-v-1-3/v1/student-print.html',
        lanes: [
          { key: '1', label: 'Clue A', sub: 'Option 1', color: '#38BDF8' },
          { key: '2', label: 'Clue B', sub: 'Option 2', color: '#34D399' },
          { key: '3', label: 'Clue C', sub: 'Option 3', color: '#FBBF24' },
          { key: '4', label: 'Clue D', sub: 'Option 4', color: '#F472B6' }
        ],
        items: [
          {
            word: 'drenched',
            sentence: 'The kitten was drenched. Water dripped from its fur after the storm.',
            choices: ['Very sleepy', 'Very wet', 'Very small', 'Very loud'],
            lane: 1,
            why: '"Water dripped from its fur" shows drenched means very wet.'
          },
          {
            word: 'weary',
            sentence: 'Leo was weary after the long hike, so he lay down to rest.',
            choices: ['Tired', 'Cheerful', 'Hungry', 'Noisy'],
            lane: 0,
            why: 'Because Leo lay down to rest after a long hike, weary means tired.'
          },
          {
            word: 'tidy',
            sentence: "Nora's desk was tidy, but Leo's desk was messy with papers everywhere.",
            choices: ['Dark', 'Heavy', 'Neat', 'Broken'],
            lane: 2,
            why: 'The opposite clue "but ... was messy" shows tidy means neat.'
          },
          {
            word: 'famished',
            sentence: 'The puppy was famished; it had not eaten all day and gobbled its snack.',
            choices: ['Very hungry', 'Very fast', 'Very cold', 'Very shy'],
            lane: 0,
            why: '"Had not eaten all day and gobbled its snack" means very hungry.'
          },
          {
            word: 'narrow',
            sentence: 'The first path was narrow, not wide enough for a bicycle.',
            choices: ['Deep', 'Bright', 'Sunny', 'Thin'],
            lane: 3,
            why: 'The opposite clue "not wide" shows narrow means thin.'
          },
          {
            word: 'enormous',
            sentence: 'The oak tree was enormous; its top branches reached higher than the house.',
            choices: ['Very old', 'Very green', 'Very big', 'Very soft'],
            lane: 2,
            why: '"Higher than the house" shows enormous means very big.'
          },
          {
            word: 'scurried',
            sentence: 'The tiny mouse scurried across the floor and darted under the rug.',
            choices: ['Slept quietly', 'Ran fast with small steps', 'Sang a tune', 'Sat still'],
            lane: 1,
            why: '"Darted under the rug" shows scurried means ran fast with small steps.'
          },
          {
            word: 'crevice',
            sentence: 'The brass key was tucked inside a crevice, a narrow crack in the stone wall.',
            choices: ['A narrow crack', 'A tall door', 'A wide window', 'A soft pillow'],
            lane: 0,
            why: 'The sentence explains crevice right after the comma: a narrow crack.'
          },
          {
            word: 'scalding',
            sentence: 'The soup was scalding, so Nora waited for it to cool before taking a sip.',
            choices: ['Very salty', 'Very cold', 'Very sweet', 'Very hot'],
            lane: 3,
            why: 'Waiting for it to cool shows scalding means very hot.'
          },
          {
            word: 'elated',
            sentence: 'Nora was elated when she solved the case; she jumped up and cheered.',
            choices: ['Worried', 'Overjoyed', 'Sleepy', 'Confused'],
            lane: 1,
            why: '"Jumped up and cheered" shows elated means overjoyed.'
          },
          {
            word: 'provisions',
            sentence: 'The club packed provisions, such as apples, crackers, and water, for the trip.',
            choices: ['Maps and compasses', 'Food and drink supplies', 'Winter coats', 'Board games'],
            lane: 1,
            why: 'The example clue "such as apples, crackers, and water" shows food and drink.'
          },
          {
            word: 'timid',
            sentence: 'At first the squirrel was timid, but soon it grew brave enough to hop closer.',
            choices: ['Shy and fearful', 'Loud and playful', 'Fast and clumsy', 'Tall and strong'],
            lane: 0,
            why: 'The opposite clue "but soon it grew brave" shows timid means shy/fearful.'
          }
        ]
      }
    ]
  };
})();
