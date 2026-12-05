// Verifies every family word is in the dictionary and shares the last 3 letters.
const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '..', 'rimazo');
const dict = new Set(fs.readFileSync(path.join(root, 'palabras.txt'), 'utf8').split('\n'));
const window = {};
eval(fs.readFileSync(path.join(root, 'familias.js'), 'utf8'));
const norm = (w) =>
  w.toLowerCase().replace(/ñ/g, '\u0001').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/\u0001/g, 'ñ');
let bad = 0;
const seen = new Set();
for (const fam of window.FAMILIAS) {
  const end = norm(fam[0]).slice(-3);
  for (const w of fam) {
    const n = norm(w);
    if (!dict.has(n)) (bad++, console.log('NOT IN DICT', w));
    if (n.slice(-3) !== end) (bad++, console.log('ENDING', w, 'vs', end));
    if (seen.has(n)) (bad++, console.log('DUP', w));
    seen.add(n);
  }
}
console.log('families', window.FAMILIAS.length, 'words', seen.size, 'problems', bad);
