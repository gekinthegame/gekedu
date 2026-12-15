// Print pages that each break one rule of docs/LESSON_FORMAT.md section 4 (checks F3 and F4). The
// lesson and key are left as they are, with every id and the order intact unless the case says
// otherwise; only the page named is changed.
const STUDENT = 'print/student.html';
const LARGE = 'print/student-large.html';
const GUIDE = 'print/parent-guide.html';

/** Changes one place in one page; the place must be there exactly as written. */
export function swap(files, rel, from, to) {
  const at = typeof from === 'string' ? files[rel].indexOf(from) : files[rel].search(from);
  if (at < 0) throw new Error(`the test's own change did not find ${from} in ${rel}`);
  files[rel] = files[rel].replace(from, to);
}
const edit = (rel, from, to) => (files) => swap(files, rel, from, to);
const block = (id) => new RegExp(`<div data-question="${id}".*?</div>`, 's');
const inQuestion = (id, extra) => (files) => swap(files, STUDENT, new RegExp(`(<div data-question="${id}"[^>]*>)`), `$1${extra}`);

const CASES = [
  { rule: 'print-files', name: 'a listed page that is not there', files: (x) => { delete x[LARGE]; }, expect: /student-large\.html: listed in lesson\.json but not in the folder/ },
  { rule: 'print-files', name: 'a page nobody listed', files: (x) => { x['print/extra.html'] = '<p>TEST</p>'; }, expect: /extra\.html: is in the folder but not listed/ },

  { rule: 'print-plain', name: 'a script', files: edit(STUDENT, '</body>', '<script>window.print()</script></body>'), expect: /has a <script> element/ },
  { rule: 'print-plain', name: 'an inline handler', files: edit(STUDENT, '<h1>', '<h1 onclick="window.print()">'), expect: /has an inline handler \(onclick\)/ },
  { rule: 'print-plain', name: 'a picture from an outside address', files: edit(GUIDE, '</body>', '<img src="https://example.test/a.png" alt=""></body>'), expect: /points outside the page/ },
  { rule: 'print-plain', name: 'a script address in a link', files: edit(STUDENT, '</body>', '<a href="javascript:void(0)">TEST</a></body>'), expect: /holds a script address/ },
  { rule: 'print-plain', name: 'a stylesheet that imports another', files: (x) => { x['print/sheet.css'] = '@import "other.css";\n'; }, expect: /sheet\.css: uses @import/ },
  { rule: 'print-plain', name: 'a style that fetches a file', files: edit(STUDENT, '<h1>', '<h1 style="background: url(//example.test/a.png)">'), expect: /a style attribute fetches a file with url\(\)/ },
  { rule: 'print-plain', name: 'a stylesheet that is not in the folder', files: edit(STUDENT, 'href="sheet.css"', 'href="other.css"'), expect: /link href="other\.css" points outside the page/ },
  { rule: 'print-plain', name: 'a frame', files: edit(LARGE, '</body>', '<iframe src="#x"></iframe></body>'), expect: /has a <iframe> element/ },
  { rule: 'print-plain', name: 'a page that sends the reader elsewhere', files: edit(STUDENT, '<meta charset="utf-8">', '<meta charset="utf-8"><meta http-equiv="refresh" content="0">'), expect: /<meta http-equiv>/ },

  { rule: 'print-plain', name: 'a stylesheet that fetches with url spelt by an escape (audit finding L4a-3)', files: (x) => { x['print/sheet.css'] = 'h1 { background-image: u\\72l("/probe.png"); }\n'; }, expect: /sheet\.css: fetches a file with url\(\)/ },
  { rule: 'print-plain', name: 'a style attribute that fetches with url spelt by an escape', files: edit(STUDENT, '<h1>', '<h1 style="background: \\75rl(/probe.png)">'), expect: /a style attribute fetches a file with url\(\)/ },
  { rule: 'print-plain', name: 'a stylesheet that uses another function that fetches', files: (x) => { x['print/sheet.css'] = 'h1 { background: cross-fade("/probe.png", red); }\n'; }, expect: /sheet\.css: uses a function that can fetch or run/ },

  { rule: 'print-showable', name: 'an element the print screen does not copy', files: edit(STUDENT, '</body>', '<marquee>TEST</marquee></body>'), expect: /student\.html: <marquee> is not an element a print page may have/ },
  { rule: 'print-showable', name: 'an attribute the print screen does not copy', files: edit(STUDENT, '<h1>', '<h1 contenteditable="true">'), expect: /<h1 contenteditable> is not one a print page may have/ },
  { rule: 'print-showable', name: 'a drawing attribute that fetches, spelt by an escape', files: edit(GUIDE, '</body>', '<svg viewBox="0 0 9 9"><rect fill="u\\72l(https://example.test/p.svg#a)"/></svg></body>'), expect: /parent-guide\.html: <rect fill> points outside the page/ },
  { rule: 'print-showable', name: 'a box that could send', files: edit(STUDENT, '</body>', '<input type="submit" data-answer-space></body>'), expect: /<input type> is a kind of box a print page may not have/ },
  { rule: 'print-showable', name: 'a stylesheet that may or may not apply (audit finding L4a-1)', files: edit(LARGE, '</head>', '<style title="other">h1 { color: red; }</style></head>'), expect: /student-large\.html: <style title> is not one a print page's stylesheet may have/ },
  { rule: 'print-showable', name: 'a stylesheet link that is switched off', files: edit(STUDENT, '<link rel="stylesheet"', '<link disabled rel="stylesheet"'), expect: /<link disabled> is not one a print page's stylesheet may have/ },
  { rule: 'print-showable', name: 'a <style> in the body', files: edit(STUDENT, '</body>', '<style>h1 { color: red; }</style></body>'), expect: /<style> is not an element a print page may have/ },
  { rule: 'print-showable', name: 'something else in the head', files: edit(STUDENT, '</head>', '<noscript>TEST</noscript></head>'), expect: /<noscript> is not an element a print page's head may have/ },

  { rule: 'print-blocks', name: 'a question left off the page', files: edit(STUDENT, block('w-ip3'), ''), expect: /student\.html: is missing question w-ip3/ },
  { rule: 'print-blocks', name: 'a teaching block left off the page', files: edit(LARGE, /<div data-block="t-list">.*?<\/div>/s, ''), expect: /student-large\.html: is missing teaching block t-list/ },
  { rule: 'print-blocks', name: 'a question shown twice', files: (x) => swap(x, STUDENT, block('w-ae1'), `${block('w-ae1').exec(x[STUDENT])[0]}${block('w-ae1').exec(x[STUDENT])[0]}`), expect: /shows question w-ae1 more than once/ },
  { rule: 'print-blocks', name: 'two questions in the other order', files: (x) => { const a = block('w-ip1').exec(x[STUDENT])[0]; const b = block('w-ip2').exec(x[STUDENT])[0]; swap(x, STUDENT, a, 'HOLD'); swap(x, STUDENT, b, a); swap(x, STUDENT, 'HOLD', b); }, expect: /not in the lesson's order: question w-ip2 appears where question w-ip1 belongs/ },
  { rule: 'print-blocks', name: 'a block the lesson does not have', files: edit(STUDENT, '</body>', '<div data-block="t-ghost"><p data-part="text">TEST GHOST</p></div></body>'), expect: /has teaching block t-ghost, which the lesson does not/ },
  { rule: 'print-blocks', name: 'a question with another number', files: edit(STUDENT, 'data-question="w-ip2" data-number="2"', 'data-question="w-ip2" data-number="3"'), expect: /question w-ip2 must be numbered 2/ },
  { rule: 'print-blocks', name: 'a question that prints another number', files: edit(STUDENT, /(data-question="w-ip4"[^>]*><span data-part="number">)4\./, '$19.'), expect: /question w-ip4 must be numbered 4/ },
  { rule: 'print-blocks', name: 'a question in another section', files: edit(STUDENT, 'data-section="guided"', 'data-section="independent"'), expect: /question w-gp1 is not inside the section marked "guided"/ },
  { rule: 'print-blocks', name: 'an answer left out of the parent guide', files: edit(GUIDE, /<div data-answer="w-ip2">.*?<\/div>/s, ''), expect: /parent-guide\.html: the answers: is missing question w-ip2/ },

  { rule: 'print-words', name: 'F4: one changed number in a prompt', files: edit(STUDENT, 'rounds to 40 and is below 40', 'rounds to 50 and is below 40'), expect: /question w-ip4: the prompt reads ".*rounds to 50.*"; the lesson's says ".*rounds to 40/ },
  { rule: 'print-words', name: 'F4: one changed word in a prompt', files: edit(LARGE, 'Explain how you round', 'Explain why you round'), expect: /student-large\.html: question w-ext1: the prompt reads/ },
  { rule: 'print-words', name: 'F4: one changed option', files: edit(STUDENT, '>TEST CHOICE B<', '>TEST CHOICE X<'), expect: /question w-ip1: the option reads "TEST CHOICE X"; the lesson's says "TEST CHOICE B"/ },
  { rule: 'print-words', name: 'F4: one missing option', files: edit(STUDENT, '<span data-part="option">TEST CHOICE C</span>', ''), expect: /question w-ip1: the option "TEST CHOICE C" is missing/ },
  { rule: 'print-words', name: 'F4: two options in the other order', files: edit(STUDENT, '<span data-part="option">12</span><span data-part="option">15</span>', '<span data-part="option">15</span><span data-part="option">12</span>'), expect: /question w-ip2: the option reads "15"; the lesson's says "12"/ },
  { rule: 'print-words', name: 'F4: one changed field label', files: edit(STUDENT, 'TEST LABEL: the ten above', 'TEST LABEL: the ten below'), expect: /question w-gp2: the field-label reads/ },
  { rule: 'print-words', name: 'F4: one changed worked step', files: edit(STUDENT, '37 is 3 jumps from 40', '37 is 4 jumps from 40'), expect: /teaching block t-step1: the step reads/ },
  { rule: 'print-words', name: 'a changed unit', files: edit(STUDENT, /(data-question="w-ip4".*?data-part="unit">)TEST UNIT/s, '$1TEST OTHER'), expect: /question w-ip4: the unit reads "TEST OTHER"/ },
  { rule: 'print-words', name: 'a changed hint', files: edit(STUDENT, 'count the jumps from 20.', 'the answer is 26.'), expect: /question w-gp1: the hint is not the lesson's hint/ },
  { rule: 'print-words', name: 'a hint the lesson does not have', files: inQuestion('w-ip3', '<p data-part="hint">TEST HINT</p>'), expect: /question w-ip3: the hint is not the lesson's hint/ },
  { rule: 'print-words', name: 'a changed vocabulary meaning', files: edit(STUDENT, 'TEST MEANING of the word.', 'TEST MEANING changed.'), expect: /teaching block t-word: the meaning reads/ },
  { rule: 'print-words', name: 'a second prompt', files: inQuestion('w-ip5', '<p data-part="prompt">TEST EXTRA</p>'), expect: /question w-ip5: the prompt reads "TEST EXTRA"/ },

  { rule: 'print-figures', name: 'F4: one changed figure value', files: edit(STUDENT, /(aria-label="TEST DESCRIPTION: a line from 20 to 30\. Point P.*?)data-tick="30"/s, '$1data-tick="31"'), expect: /question w-gp1 figure: the marks drawn are .*31; the lesson's line has/ },
  { rule: 'print-figures', name: 'F4: one changed figure label', files: edit(STUDENT, /(Point P.*?<text data-label="30"[^>]*>)30/s, '$140'), expect: /the label for 30 reads "40"/ },
  { rule: 'print-figures', name: 'F4: a label moved to another mark', files: edit(STUDENT, /(Point P.*?<text data-label="30" x=")320"/s, '$1260"'), expect: /the label 30 is not drawn at its own mark/ },
  { rule: 'print-figures', name: 'F4: a label left out', files: edit(STUDENT, /(Point P.*?)<text data-label="20"[^>]*>20<\/text>/s, '$1'), expect: /the labels drawn are 30; the lesson's are 20,? ?30/ },
  { rule: 'print-figures', name: 'F4: the point drawn at another place', files: edit(STUDENT, 'data-point="P" cx="200"', 'data-point="P" cx="230"'), expect: /point P is not drawn where the lesson puts it/ },
  { rule: 'print-figures', name: 'the point left out', files: edit(STUDENT, /<circle data-point="P"[^>]*\/>/, ''), expect: /point P must be drawn exactly once/ },
  { rule: 'print-figures', name: 'F4: a changed figure description', files: edit(STUDENT, 'Point P is six jumps right of 20.', 'Point P is five jumps right of 20.'), expect: /the lesson's description as its aria-label, word for word/ },
  { rule: 'print-figures', name: 'F4: a missing figure description', files: edit(LARGE, / role="img" aria-label="TEST DESCRIPTION: 2 hundreds, 3 tens and 4 ones\."/, ''), expect: /teaching block t-step2 figure: must have role="img"/ },
  { rule: 'print-figures', name: 'F3: the withheld label printed on the drawing', files: edit(STUDENT, /(<circle data-point="P"[^>]*\/>)/, '$1<text x="200" y="76">26</text>'), expect: /the drawing has words that are not the lesson's labels: "26"/ },
  { rule: 'print-figures', name: 'marks that are not drawn evenly', files: edit(STUDENT, /(Point P.*?data-tick="25" )x1="170" x2="170"/s, '$1x1="150" x2="150"'), expect: /the marks are not drawn evenly/ },
  { rule: 'print-figures', name: 'a drawing whose places cannot be read', files: edit(STUDENT, /(<svg data-figure="number-line" role="img" aria-label="TEST DESCRIPTION: a line from 20 to 30\. Point P[^>]*)>/, '$1 transform="scale(-1 1)">'), expect: /may not use transform/ },
  { rule: 'print-figures', name: 'a base-ten picture with a piece missing', files: edit(STUDENT, '<i data-piece="ones"></i>', ''), expect: /teaching block t-step2 figure: 3 ones are drawn; the lesson has 4/ },
  { rule: 'print-figures', name: 'a ten-frame with a filled dot missing', files: edit(STUDENT, '<circle data-dot="filled" cx="20" cy="20" r="7" fill="#000"/>', ''), expect: /teaching block t-step3 figure: frame 1 must show 8 filled dots in its first boxes, then 2 ringed dots/ },
  { rule: 'print-figures', name: 'a ten-frame dot drawn in another box', files: edit(STUDENT, '<circle data-dot="filled" cx="140" cy="20"', '<circle data-dot="filled" cx="220" cy="40"'), expect: /frame 2 must show 4 filled dots in its first boxes/ },
  { rule: 'print-figures', name: 'a ringed dot that is filled in', files: edit(STUDENT, /(<circle data-dot="ringed"[^>]*)fill="none" stroke="#000"/, '$1fill="#000"'), expect: /a ringed dot must be an outline/ },
  { rule: 'print-figures', name: 'a ten-frame with nine boxes', files: edit(STUDENT, /<rect data-box="10"[^>]*\/>/, ''), expect: /frame 1 must hold exactly ten boxes/ },
  { rule: 'print-figures', name: 'a ten-frame whose boxes are not two even rows', files: edit(STUDENT, '<rect data-box="3" x="50"', '<rect data-box="3" x="58"'), expect: /not two even rows of five/ },
  { rule: 'print-figures', name: 'a ten-frame left off', files: edit(STUDENT, /<g data-frame="2">.*?<\/g>/s, ''), expect: /1 frame\(s\) are drawn; the lesson has 2/ },
  { rule: 'print-figures', name: 'a pair with its lower dot missing', files: edit(STUDENT, /<circle data-dot="paired" data-column="3" data-row="bottom"[^>]*\/>/, ''), expect: /teaching block t-step4 figure: must show 5 pair\(s\)/ },
  { rule: 'print-figures', name: 'the left-over dot left out', files: edit(STUDENT, /<circle data-dot="left-over"[^>]*\/>/, ''), expect: /and one left-over dot alone on top of the next column/ },
  { rule: 'print-figures', name: 'the left-over dot filled in like the others', files: edit(STUDENT, /(<circle data-dot="left-over"[^>]*)fill="none" stroke="#000"/, '$1fill="#000"'), expect: /the left-over dot must be an outline/ },
  { rule: 'print-figures', name: 'L1-R2: a left-over dot with an empty stroke', files: edit(STUDENT, /(<circle data-dot="left-over"[^>]*)stroke="#000"/, '$1stroke=""'), expect: /the left-over dot must be an outline/ },
  { rule: 'print-figures', name: 'L1-R2: a left-over dot with no stroke', files: edit(STUDENT, /(<circle data-dot="left-over"[^>]*)stroke="#000"/, '$1'), expect: /the left-over dot must be an outline/ },
  { rule: 'print-figures', name: 'L1-R2: a left-over dot with a stroke that is not a paint', files: edit(STUDENT, /(<circle data-dot="left-over"[^>]*)stroke="#000"/, '$1stroke="transparent"'), expect: /the left-over dot must be an outline/ },
  { rule: 'print-figures', name: 'L1-R2: a left-over dot outlined in white', files: edit(STUDENT, /(<circle data-dot="left-over"[^>]*)stroke="#000"/, '$1stroke="#fff"'), expect: /the left-over dot must be an outline/ },
  { rule: 'print-figures', name: 'L1-R2: a left-over dot with an outline of no width', files: edit(STUDENT, /(<circle data-dot="left-over"[^>]*)stroke="#000"/, '$1stroke="#000" stroke-width="0"'), expect: /the left-over dot must be an outline/ },
  { rule: 'print-figures', name: 'L1-R2: a left-over dot of no size', files: edit(STUDENT, /(<circle data-dot="left-over"[^>]*)r="7"/, '$1r="0"'), expect: /the left-over dot must be an outline/ },
  { rule: 'print-figures', name: 'L1-R2: a dot made see-through', files: edit(STUDENT, /(<circle data-dot="left-over"[^>]*)stroke="#000"/, '$1stroke="#000" opacity="0"'), expect: /may not use style, opacity/ },
  { rule: 'print-figures', name: 'L1-R2: a ringed dot with an empty stroke', files: edit(STUDENT, /(<circle data-dot="ringed"[^>]*)stroke="#000"/, '$1stroke=""'), expect: /a ringed dot must be an outline/ },
  { rule: 'print-figures', name: 'L1-R2: a filled dot with no paint of its own', files: edit(STUDENT, /(<circle data-dot="filled"[^>]*)fill="#000"/, '$1fill=""'), expect: /a ringed dot must be an outline/ },
  { rule: 'print-figures', name: 'L1-R2: a paired dot painted white', files: edit(STUDENT, /(<circle data-dot="paired"[^>]*)fill="#000"/, '$1fill="#ffffff"'), expect: /the left-over dot must be an outline/ },
  { rule: 'print-figures', name: 'pairs whose columns are not even', files: edit(STUDENT, 'data-column="4" data-row="top" cx="110"', 'data-column="4" data-row="top" cx="125"'), expect: /not in even columns/ },
  { rule: 'print-figures', name: 'words inside a dot picture', files: edit(STUDENT, '<svg data-figure="pairs" role="img" aria-label="TEST DESCRIPTION: 11 dots drawn in pairs: 5 pairs, and 1 dot with no partner." viewBox="0 0 420 70">', '<svg data-figure="pairs" role="img" aria-label="TEST DESCRIPTION: 11 dots drawn in pairs: 5 pairs, and 1 dot with no partner." viewBox="0 0 420 70"><text x="5" y="5">11</text>'), expect: /has words that the lesson's picture does not: "11"/ },
  { rule: 'print-figures', name: 'a figure the lesson does not have', files: inQuestion('w-ip3', '<div data-figure="base-ten" role="img" aria-label="TEST"><i data-piece="ones"></i></div>'), expect: /question w-ip3 shows 1 figure\(s\); the lesson has none/ },
  { rule: 'print-figures', name: 'a figure left off the page', files: edit(STUDENT, /<svg data-figure="number-line" role="img" aria-label="TEST DESCRIPTION: a line from 20 to 30 with a mark.*?<\/svg>/s, ''), expect: /teaching block t-idea shows 0 figure\(s\); the lesson has one/ },
  { rule: 'print-figures', name: 'a marked figure outside every block', files: edit(STUDENT, '</body>', '<div data-figure="base-ten" role="img" aria-label="TEST"></div></body>'), expect: /a marked figure sits outside the block it belongs to/ },

  { rule: 'print-answer-spaces', name: 'F3: a prefilled answer space', files: edit(STUDENT, /(data-question="w-gp1".*?<span data-answer-space>)/s, '$126'), expect: /an answer space is not empty \(question w-gp1\)/ },
  { rule: 'print-answer-spaces', name: 'a box that is not marked as an answer space', files: inQuestion('w-ip3', '<input type="text">'), expect: /a <input> is not marked as an answer space/ },
  { rule: 'print-answer-spaces', name: 'a marked box that already holds a value', files: inQuestion('w-ip3', '<input type="text" data-answer-space value="three">'), expect: /an answer space is not empty \(question w-ip3\)/ },
  { rule: 'print-answer-spaces', name: 'a field with no answer space', files: edit(STUDENT, '<span data-answer-space="upper"></span>', ''), expect: /question w-gp2 needs one answer space for each of: lower, upper, sum, words/ },
  { rule: 'print-answer-spaces', name: 'a question with nowhere to write', files: edit(LARGE, /(data-question="w-ip3".*?)<span data-answer-space><\/span>/s, '$1'), expect: /student-large\.html: question w-ip3 has no place marked for the child to write/ },

  { rule: 'print-no-guide', name: 'F3: an answer on a student page', files: inQuestion('w-gp1', '<span data-part="answer">26</span>'), expect: /a student page holds a part of the parent guide \(answer\)/ },
  { rule: 'print-no-guide', name: 'F3: a block of the parent guide on a student page', files: edit(STUDENT, '</body>', '<div data-answer="w-gp1"></div></body>'), expect: /a student page holds a part of the parent guide \(w-gp1\)/ },
  { rule: 'print-no-guide', name: 'an explanation on a student page', files: inQuestion('w-ip1', '<p data-part="explanation">TEST EXPLANATION.</p>'), expect: /\(explanation\)/ },

  { rule: 'print-guide-answers', name: 'F4: a changed answer in the parent guide', files: edit(GUIDE, '<div data-answer="w-gp1"><span data-part="answer">26<', '<div data-answer="w-gp1"><span data-part="answer">27<'), expect: /the answer to w-gp1 reads "27"; the key's is "26"/ },
  { rule: 'print-guide-answers', name: 'a changed range in the parent guide', files: edit(GUIDE, '35 to 39', '35 to 40'), expect: /the answer to w-ip4 reads "35 to 40"/ },
  { rule: 'print-guide-answers', name: 'a set of choices with one left out', files: edit(GUIDE, '<span data-part="answer">18</span>', ''), expect: /the answer to w-ip2 reads "12"; the key's is "12; 18"/ },
  { rule: 'print-guide-answers', name: 'a field\'s answer under another field', files: edit(GUIDE, 'data-field="upper"', 'data-field="lower"'), expect: /the answer to w-gp2 reads/ },
  { rule: 'print-guide-answers', name: 'a changed explanation', files: edit(GUIDE, /(data-answer="w-ip1".*?)TEST EXPLANATION\./s, '$1TEST OTHER.'), expect: /the answer to w-ip1: the explanation reads "TEST OTHER\."/ },
  { rule: 'print-guide-answers', name: 'a changed thing to look for', files: edit(GUIDE, 'TEST GUIDE: counts the jumps.', 'TEST GUIDE: counts the hops.'), expect: /the answer to w-ae1: the guide reads/ },
  { rule: 'print-guide-answers', name: 'a sample left out', files: edit(GUIDE, /<p data-part="sample">.*?<\/p>/s, ''), expect: /the answer to w-ae1: the sample ".*" is missing/ },
];

/**
 * A plain page (nothing that runs or fetches) and a showable page (only what the print screen
 * copies) are two rules about the same things, so a script, say, breaks both. A print-plain case
 * may be refused by print-showable as well; it must still be refused by print-plain.
 */
export const PRINT_CASES = CASES.map((c) => (c.rule === 'print-plain' ? { ...c, also: ['print-showable'] } : c));
