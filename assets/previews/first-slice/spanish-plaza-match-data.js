/* Plaza de Mateo: ¡Hola Español! Word Match — Grade 2 Spanish Data (FL Novice-Mid) */
window.SPANISH_PLAZA_MATCH_DATA = {
  gameId: 'spanish-plaza-match',
  title: 'Plaza de Mateo: ¡Hola Español! Word Match',
  grade: 2,
  subject: 'Spanish',
  guideName: 'Mateo',
  mapTitle: 'Map 1 · Plaza de Mateo',
  themeAssets: {
    backdrop: '../../themes/culture-mexico/v1/backdrop.webp',
    guideIdle: '../../themes/culture-mexico/v1/guide-idle.png',
    guideEncourage: '../../themes/culture-mexico/v1/guide-encourage.png',
    guideCelebrate: '../../themes/culture-mexico/v1/guide-celebrate.png',
    badge: '../../themes/culture-mexico/v1/badge.svg'
  },
  chapters: [
    {
      id: 'es-greetings',
      code: 'WL.K12.NM.3.1 · WL.K12.NM.1.1 · WL.K12.NM.1.2',
      shortLabel: '¡Hola! Greetings',
      title: 'Greetings, Introductions & Polite Words',
      goal: 'Greet people at different times of day, introduce yourself, and use polite Spanish expressions.',
      items: [
        {
          id: 'es-gr-01',
          kind: 'choice',
          badge: 'Morning Greeting',
          focusPhrase: '¡Buenos días!',
          spanishPhrase: 'Buenos días',
          prompt: 'The morning sun rises over Mateo\'s plaza! Which Spanish greeting fits the morning?',
          choices: ['¡Buenos días!', '¡Buenas noches!', '¡Adiós!'],
          correctIndex: 0,
          hint: 'Think of the word "días" (days/morning).',
          explanation: '¡Buenos días! means "Good morning!"'
        },
        {
          id: 'es-gr-02',
          kind: 'choice',
          badge: 'Afternoon Greeting',
          focusPhrase: '¡Buenas tardes!',
          spanishPhrase: 'Buenas tardes',
          prompt: 'It is 3:00 in the afternoon at the plaza market. How does Mateo greet his neighbor?',
          choices: ['¡Buenas tardes!', '¡Buenos días!', 'Por favor'],
          correctIndex: 0,
          hint: '"Tardes" means afternoon.',
          explanation: '¡Buenas tardes! means "Good afternoon!"'
        },
        {
          id: 'es-gr-03',
          kind: 'choice',
          badge: 'Evening Greeting',
          focusPhrase: '¡Buenas noches!',
          spanishPhrase: 'Buenas noches',
          prompt: 'Lanterns glow at bedtime under the starry sky. Which greeting fits nighttime?',
          choices: ['¡Buenas noches!', '¡Buenos días!', '¡Gracias!'],
          correctIndex: 0,
          hint: '"Noches" means night.',
          explanation: '¡Buenas noches! means "Good evening!" or "Good night!"'
        },
        {
          id: 'es-gr-04',
          kind: 'choice',
          badge: 'Introductions',
          focusPhrase: 'Me llamo Mateo',
          spanishPhrase: 'Me llamo Mateo',
          prompt: 'What does "Me llamo Mateo" mean in English?',
          choices: ['My name is Mateo', 'I live in a plaza', 'See you tomorrow'],
          correctIndex: 0,
          hint: 'Use "Me llamo…" when telling someone your name.',
          explanation: '"Me llamo…" means "My name is…"'
        },
        {
          id: 'es-gr-05',
          kind: 'choice',
          badge: 'Polite Expressions',
          focusPhrase: 'Por favor',
          spanishPhrase: 'Por favor',
          prompt: 'Which Spanish phrase means "Please" when asking nicely for a pencil?',
          choices: ['Por favor', 'De nada', '¡Adiós!'],
          correctIndex: 0,
          hint: 'Think of the polite words used before someone helps you.',
          explanation: '"Por favor" means "Please."'
        },
        {
          id: 'es-gr-06',
          kind: 'choice',
          badge: 'Polite Expressions',
          focusPhrase: 'Gracias / De nada',
          spanishPhrase: 'Muchas gracias, de nada',
          prompt: 'Your friend hands you a book and says "¡Muchas gracias!" What is the polite reply?',
          choices: ['De nada (You\'re welcome)', '¡Buenos días! (Good morning)', '¿Cómo te llamas?'],
          correctIndex: 0,
          hint: 'How do you reply when someone says "Thank you"?',
          explanation: '"Gracias" means "Thank you," and "De nada" means "You\'re welcome."'
        },
        {
          id: 'es-gr-07',
          kind: 'choice',
          badge: 'Asking How You Are',
          focusPhrase: '¿Cómo estás?',
          spanishPhrase: '¿Cómo estás? Muy bien, gracias',
          prompt: 'Mateo asks, "¿Cómo estás?" Which reply means "Very well, thank you"?',
          choices: ['Muy bien, gracias', 'Me llamo Mateo', 'Hasta luego'],
          correctIndex: 0,
          hint: '"Muy bien" means "very well."',
          explanation: 'To "¿Cómo estás?" ("How are you?"), "Muy bien, gracias" means "Very well, thank you."'
        },
        {
          id: 'es-gr-08',
          kind: 'choice',
          badge: 'Saying Goodbye',
          focusPhrase: '¡Hasta mañana!',
          spanishPhrase: 'Adiós, hasta mañana',
          prompt: 'School ends and you will see your friend tomorrow. What does "¡Hasta mañana!" mean?',
          choices: ['See you tomorrow!', 'My name is…', 'Excuse me!'],
          correctIndex: 0,
          hint: '"Mañana" means tomorrow.',
          explanation: '¡Hasta mañana! means "See you tomorrow!" and ¡Adiós! means "Goodbye!"'
        },
        {
          id: 'es-gr-09',
          kind: 'choice',
          badge: 'Words About Me',
          focusPhrase: 'Tengo siete años',
          spanishPhrase: 'Tengo siete años',
          prompt: 'Look at the sentence: "Tengo siete años." What does this tell about a child?',
          choices: ['The child is seven years old', 'The child has seven apples', 'The child wants to sleep'],
          correctIndex: 0,
          hint: '"Años" means years (age).',
          explanation: '"Tengo ___ años" tells your age in Spanish ("I am 7 years old").'
        },
        {
          id: 'es-gr-10',
          kind: 'choice',
          badge: 'Polite Excuse Me',
          focusPhrase: 'Con permiso',
          spanishPhrase: 'Con permiso',
          prompt: 'You need to walk politely past someone standing in the hallway. Which phrase fits?',
          choices: ['Con permiso (Excuse me)', '¡Buenas noches! (Good night)', '¿Cómo estás?'],
          correctIndex: 0,
          hint: 'You ask permission politely when stepping past someone.',
          explanation: '"Con permiso" means "Excuse me" when passing by or leaving.'
        },
        {
          id: 'es-gr-11',
          kind: 'sequence',
          badge: 'Time of Day',
          focusPhrase: 'Días → Tardes → Noches',
          spanishPhrase: 'Buenos días, buenas tardes, buenas noches',
          prompt: 'Order these three Spanish greetings from Morning (1) to Afternoon (2) to Night (3).',
          cards: [
            '¡Buenos días! (Morning)',
            '¡Buenas tardes! (Afternoon)',
            '¡Buenas noches! (Night)'
          ],
          hint: 'Start with morning (días), then afternoon (tardes), then night (noches).',
          explanation: 'Greetings follow the day: ¡Buenos días! → ¡Buenas tardes! → ¡Buenas noches!'
        },
        {
          id: 'es-gr-12',
          kind: 'sequence',
          badge: 'Mini Conversation',
          focusPhrase: 'Greeting Flow',
          spanishPhrase: 'Hola, ¿cómo estás? Muy bien, gracias',
          prompt: 'Put Mateo\'s friendly greeting exchange in order from Start (1) to End (3).',
          cards: [
            '¡Hola! ¿Cómo estás?',
            'Muy bien, gracias. ¿Y tú?',
            '¡Bien, gracias! ¡Hasta luego!'
          ],
          hint: 'First say hello and ask, then reply and ask back, then say see you later.',
          explanation: 'A conversation starts with "¡Hola! ¿Cómo estás?", gets a reply, and wraps up with "¡Hasta luego!"'
        }
      ]
    },
    {
      id: 'es-numbers-days',
      code: 'WL.K12.NM.3.5',
      shortLabel: 'Números y Días',
      title: 'Numbers, Days of the Week & Colors',
      goal: 'Read and order Spanish numbers, days of the week, and everyday color words.',
      items: [
        {
          id: 'es-nd-01',
          kind: 'choice',
          badge: 'Números 1–10',
          focusPhrase: 'cinco',
          spanishPhrase: 'cinco',
          prompt: 'Mateo counts five paper lanterns on the plaza banner. Which Spanish word means 5?',
          choices: ['cinco', 'ocho', 'tres'],
          correctIndex: 0,
          hint: 'Count: uno, dos, tres, cuatro, ___!',
          explanation: '"Cinco" means 5 (tres = 3, ocho = 8).'
        },
        {
          id: 'es-nd-02',
          kind: 'choice',
          badge: 'Números 1–10',
          focusPhrase: 'siete',
          spanishPhrase: 'siete',
          prompt: 'Which number matches the Spanish word "siete"?',
          choices: ['7', '6', '9'],
          correctIndex: 0,
          hint: 'Count: cinco (5), seis (6), siete (___).',
          explanation: '"Siete" means 7.'
        },
        {
          id: 'es-nd-03',
          kind: 'choice',
          badge: 'Números 11–20',
          focusPhrase: 'quince',
          spanishPhrase: 'quince',
          prompt: 'Mateo counts 15 tiles on the courtyard step. Which Spanish word means 15?',
          choices: ['quince', 'doce', 'veinte'],
          correctIndex: 0,
          hint: 'Doce is 12 and veinte is 20.',
          explanation: '"Quince" means 15.'
        },
        {
          id: 'es-nd-04',
          kind: 'choice',
          badge: 'Números 11–20',
          focusPhrase: 'veinte',
          spanishPhrase: 'veinte',
          prompt: 'What number is "veinte" in Spanish?',
          choices: ['20', '10', '14'],
          correctIndex: 0,
          hint: 'Diez is 10; veinte is double ten!',
          explanation: '"Veinte" means 20.'
        },
        {
          id: 'es-nd-05',
          kind: 'choice',
          badge: 'Días de la Semana',
          focusPhrase: 'lunes',
          spanishPhrase: 'lunes',
          prompt: 'In Spanish calendars, which day is Monday?',
          choices: ['lunes', 'viernes', 'domingo'],
          correctIndex: 0,
          hint: 'Think of the day right after domingo (Sunday).',
          explanation: '"Lunes" is Monday; viernes is Friday and domingo is Sunday.'
        },
        {
          id: 'es-nd-06',
          kind: 'choice',
          badge: 'Días de la Semana',
          focusPhrase: 'sábado',
          spanishPhrase: 'sábado',
          prompt: 'Saturday is market day in the plaza! Which Spanish word means Saturday?',
          choices: ['sábado', 'martes', 'jueves'],
          correctIndex: 0,
          hint: 'Notice how "sábado" starts with S like Saturday.',
          explanation: '"Sábado" means Saturday.'
        },
        {
          id: 'es-nd-07',
          kind: 'choice',
          badge: 'Días de la Semana',
          focusPhrase: 'domingo',
          spanishPhrase: 'domingo',
          prompt: 'Which Spanish day comes right after sábado (Saturday)?',
          choices: ['domingo (Sunday)', 'miércoles (Wednesday)', 'lunes (Monday)'],
          correctIndex: 0,
          hint: 'It is the weekend day after Saturday.',
          explanation: '"Domingo" is Sunday, the day after sábado.'
        },
        {
          id: 'es-nd-08',
          kind: 'choice',
          badge: 'Colores',
          focusPhrase: 'azul',
          spanishPhrase: 'azul',
          prompt: 'Look at the clear afternoon sky above the plaza. Which Spanish color word means blue?',
          choices: ['azul', 'rojo', 'verde'],
          correctIndex: 0,
          hint: 'Rojo is red and verde is green.',
          explanation: '"Azul" means blue.'
        },
        {
          id: 'es-nd-09',
          kind: 'choice',
          badge: 'Colores',
          focusPhrase: 'amarillo',
          spanishPhrase: 'amarillo',
          prompt: 'Bright marigolds bloom in golden yellow! Which Spanish word means yellow?',
          choices: ['amarillo', 'negro', 'blanco'],
          correctIndex: 0,
          hint: 'Negro is black and blanco is white.',
          explanation: '"Amarillo" means yellow.'
        },
        {
          id: 'es-nd-10',
          kind: 'sequence',
          badge: 'Count in Spanish',
          focusPhrase: 'uno → dos → tres',
          spanishPhrase: 'uno, dos, tres',
          prompt: 'Put these three Spanish numbers in counting order from Smallest (1) to Largest (3).',
          cards: [
            'cuatro (4)',
            'seis (6)',
            'nueve (9)'
          ],
          hint: 'Match 4, 6, and 9 in order.',
          explanation: 'Cuatro (4) comes before seis (6), which comes before nueve (9).'
        },
        {
          id: 'es-nd-11',
          kind: 'sequence',
          badge: 'Order the Week',
          focusPhrase: 'lunes → martes → miércoles',
          spanishPhrase: 'lunes, martes, miércoles',
          prompt: 'Order these three Spanish days of the week from Monday (1) to Wednesday (3).',
          cards: [
            'lunes (Monday)',
            'martes (Tuesday)',
            'miércoles (Wednesday)'
          ],
          hint: 'Monday, Tuesday, Wednesday!',
          explanation: 'The start of the week goes lunes → martes → miércoles.'
        },
        {
          id: 'es-nd-12',
          kind: 'sequence',
          badge: 'Count by Fives',
          focusPhrase: 'diez → quince → veinte',
          spanishPhrase: 'diez, quince, veinte',
          prompt: 'Order these three Spanish numbers from 10 to 20.',
          cards: [
            'diez (10)',
            'quince (15)',
            'veinte (20)'
          ],
          hint: '10, then 15, then 20.',
          explanation: 'Diez = 10, quince = 15, veinte = 20.'
        }
      ]
    },
    {
      id: 'es-words-directions',
      code: 'WL.K12.NM.2.1 · WL.K12.NM.8.1 · WL.K12.NM.1.6',
      shortLabel: 'Words & Actions',
      title: 'Picture Words, Cognates & Simón Dice',
      goal: 'Recognize everyday Spanish words, look-alike cognates, and Simón dice directions.',
      items: [
        {
          id: 'es-wd-01',
          kind: 'choice',
          badge: 'Picture Words',
          focusPhrase: 'el gato',
          spanishPhrase: 'el gato',
          prompt: 'A friendly striped cat naps on the plaza bench! Which Spanish phrase means "the cat"?',
          choices: ['el gato', 'el perro', 'el libro'],
          correctIndex: 0,
          hint: 'El perro is the dog and el libro is the book.',
          explanation: '"El gato" means "the cat."'
        },
        {
          id: 'es-wd-02',
          kind: 'choice',
          badge: 'Picture Words',
          focusPhrase: 'la casa',
          spanishPhrase: 'la casa',
          prompt: 'What does "la casa" mean in English?',
          choices: ['the house', 'the river', 'the apple'],
          correctIndex: 0,
          hint: 'Think of where a family lives.',
          explanation: '"La casa" means "the house."'
        },
        {
          id: 'es-wd-03',
          kind: 'choice',
          badge: 'Picture Words',
          focusPhrase: 'el agua',
          spanishPhrase: 'el agua',
          prompt: 'Mateo fills a cool pitcher from the fountain. Which Spanish word means "water"?',
          choices: ['el agua', 'el sol', 'la mesa'],
          correctIndex: 0,
          hint: 'El sol is the sun and la mesa is the table.',
          explanation: '"El agua" means "water."'
        },
        {
          id: 'es-wd-04',
          kind: 'choice',
          badge: 'Look-Alike Cognates',
          focusPhrase: 'la familia',
          spanishPhrase: 'la familia',
          prompt: 'Many Spanish words look and sound like English words! What does "la familia" mean?',
          choices: ['the family', 'the factory', 'the feather'],
          correctIndex: 0,
          hint: 'Say "fa-MEE-lee-ah" out loud and notice the English look-alike!',
          explanation: '"La familia" is a cognate that means "the family."'
        },
        {
          id: 'es-wd-05',
          kind: 'choice',
          badge: 'Look-Alike Cognates',
          focusPhrase: 'la música',
          spanishPhrase: 'la música',
          prompt: 'Guitars play on the plaza stage! What does "la música" mean?',
          choices: ['music', 'museum', 'mountain'],
          correctIndex: 0,
          hint: 'It sounds almost identical to the English word!',
          explanation: '"La música" means "music."'
        },
        {
          id: 'es-wd-06',
          kind: 'choice',
          badge: 'Look-Alike Cognates',
          focusPhrase: 'la bicicleta',
          spanishPhrase: 'la bicicleta',
          prompt: 'Which vehicle is "la bicicleta"?',
          choices: ['bicycle', 'bus', 'airplane'],
          correctIndex: 0,
          hint: 'Compare "bi-ci-cle-ta" to "bicycle."',
          explanation: '"La bicicleta" is a cognate meaning "bicycle."'
        },
        {
          id: 'es-wd-07',
          kind: 'choice',
          badge: 'Simón Dice',
          focusPhrase: '¡Escucha!',
          spanishPhrase: 'Escucha',
          prompt: 'Mateo plays Simón dice and cups a hand to his ear: "¡Escucha!" What should you do?',
          choices: ['Listen carefully', 'Jump twice', 'Close the door'],
          correctIndex: 0,
          hint: 'Why would Mateo cup his hand near his ear?',
          explanation: '¡Escucha! means "Listen!"'
        },
        {
          id: 'es-wd-08',
          kind: 'choice',
          badge: 'Simón Dice',
          focusPhrase: '¡Levántate!',
          spanishPhrase: 'Levántate',
          prompt: 'Mateo waves his hands upward and says, "¡Levántate!" What direction is he giving?',
          choices: ['Stand up', 'Sit down', 'Write your name'],
          correctIndex: 0,
          hint: 'His hands motion upward from a chair.',
          explanation: '¡Levántate! means "Stand up!"'
        },
        {
          id: 'es-wd-09',
          kind: 'choice',
          badge: 'Simón Dice',
          focusPhrase: '¡Siéntate!',
          spanishPhrase: 'Siéntate',
          prompt: 'Now Mateo points gently to a bench and says, "¡Siéntate, por favor!" What does that mean?',
          choices: ['Sit down, please', 'Run fast, please', 'Look up, please'],
          correctIndex: 0,
          hint: 'He is pointing to a bench to rest.',
          explanation: '¡Siéntate, por favor! means "Sit down, please."'
        },
        {
          id: 'es-wd-10',
          kind: 'choice',
          badge: 'Simón Dice',
          focusPhrase: '¡Mira!',
          spanishPhrase: 'Mira',
          prompt: 'Mateo points at a colorful parrot in the tree: "¡Mira!" What does "¡Mira!" mean?',
          choices: ['Look!', 'Sleep!', 'Eat!'],
          correctIndex: 0,
          hint: 'Use your eyes when someone points and says "¡Mira!"',
          explanation: '¡Mira! means "Look!"'
        },
        {
          id: 'es-wd-11',
          kind: 'sequence',
          badge: 'Simón Dice Order',
          focusPhrase: 'Escucha → Mira → Levántate',
          spanishPhrase: 'Escucha, mira, levántate',
          prompt: 'Order Mateo\'s three classroom directions from First (1) to Last (3).',
          cards: [
            '1. ¡Escucha! (Listen to the instructions first)',
            '2. ¡Mira el libro! (Look at the book next)',
            '3. ¡Cierra el libro! (Close the book when done)'
          ],
          hint: 'First listen, then look at the book, then close it at the end.',
          explanation: 'Classroom directions flow logically: ¡Escucha! → ¡Mira el libro! → ¡Cierra el libro!'
        },
        {
          id: 'es-wd-12',
          kind: 'choice',
          badge: 'Look-Alike Cognates',
          focusPhrase: 'el elefante',
          spanishPhrase: 'el elefante',
          prompt: 'Which animal is named by the Spanish cognate "el elefante"?',
          choices: ['elephant', 'rabbit', 'turtle'],
          correctIndex: 0,
          hint: 'Notice how closely the spelling matches English.',
          explanation: '"El elefante" means "the elephant."'
        }
      ]
    }
  ]
};
