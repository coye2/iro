// Builds the list of every clip Iro can say. Keys must match clipKey() in public/app.js.
import fs from 'fs';
const app = fs.readFileSync('public/app.js', 'utf8');
const grab = name => Function('return ' + app.split(`const ${name} = `)[1].split(/;\n/)[0])();
const ANIMALS = grab('ANIMALS'), STAMP_WORDS = grab('STAMP_WORDS');
const window = {}; Function('window', fs.readFileSync('public/learn.js', 'utf8'))(window);
const cap = w => w.charAt(0).toUpperCase() + w.slice(1);
export const clipKey = t => t.toLowerCase().replace(/[’‘]/g, "'").replace(/[^a-z0-9' ]+/g, ' ').trim().replace(/\s+/g, ' ');
const NUM = ['zero','one','two','three','four','five','six','seven','eight','nine','ten'];
const lines = new Map(); // key -> text to speak
const add = (t, speak) => { const k = clipKey(t); if (k && !lines.has(k)) lines.set(k, speak || t.replace(/🎯/g, 'target').replace(/Iro/g, 'Eero')); };
for (const p of window.IRO_LEARN) {
  if (p.learn === 'letter') { const w = p.word.toLowerCase(); add(`${p.letter}.`, `${p.letter}!`); add(`${p.letter} is for ${w}.`); add(`${cap(w)}!`); }
  if (p.learn === 'number') { add(`${cap(p.word)}!`); add(`Let's count the ${p.shape}.`); }
}
for (const l of 'ABCDEFGHIJKLMNOPQRSTUVWXYZ') add(`${l}.`, `${l}!`);
for (let n = 1; n <= 10; n++) add(`${n}.`, `${cap(NUM[n])}!`);
for (const [a, [sound, fact]] of Object.entries(ANIMALS)) { add(`${cap(a)}!`); add(`A ${a} says ${sound}.`); add(fact); }
for (const w of new Set(Object.values(STAMP_WORDS))) add(`${cap(w)}!`);
const COLORS = ['red','pink','orange','yellow','green','blue','purple','brown','black','white','gray'], GAME = COLORS.slice(0, 8);
for (const c of COLORS) { add(`${cap(c)}!`); add(`That's ${c}.`); }
for (const c of GAME) { add(`Can you color the glowing part ${c}?`); add(`Yes! That is ${c}!`); add(`Can you find ${c}?`); add(`Find the glowing part and color it ${c}!`); }
['Great job!', 'You got it!', 'Super coloring!', 'Wonderful!', 'You are a color champion!', 'Hi! I can talk!', "Let's spell it!",
 'Oops! That’s okay.', 'No problem, let’s try again!', 'Undo is magic!', 'A fresh new page!', 'Let’s make something new!',
 'Ooh, pretty!', 'I love that color!', 'You’re a real artist!', 'So creative!', 'Wow, look at that!', 'Keep going, it looks great!',
 'Tap a shape with the paint bucket to fill it.', 'Try the 🎯 game! I’ll ask you for colors.', 'Brushes stay inside the lines on coloring pages.',
 'Tap the book to find coloring pages!', 'Try the rainbow brush!', 'Stamps are fun! Tap the star.', 'Try stripes or dots on the paint bucket!',
 'Tap anywhere to stamp!', 'You’re doing great!', 'Every picture you make is special.', 'Let’s make something happy together!', 'Hold me for a hug!',
 'Oh! Hi again!', 'Hi! I’m back!', 'That tickles!', 'Aww, a hug! Thank you!', 'You’re my best friend!', 'Hi! Let’s make something!'].forEach(t => add(t));
const out = [...lines].map(([key, text]) => ({ key, text }));
fs.writeFileSync('tools/voice/lines.json', JSON.stringify(out, null, 1));
console.log(out.length, 'clips,', out.reduce((n, l) => n + l.text.length, 0), 'characters');
