// Builds ../palabras.txt: normalized Spanish words (no accents, ñ kept), one per line.
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');
const words = require('an-array-of-spanish-words');

const norm = (w) =>
  w
    .toLowerCase()
    .replace(/ñ/g, '\u0001')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/\u0001/g, 'ñ');

const set = new Set();
for (const w of words) {
  const n = norm(w);
  if (/^[a-zñ]{2,14}$/.test(n)) set.add(n);
}
const list = [...set].sort();
const out = list.join('\n');
fs.writeFileSync(path.join(__dirname, '..', 'rimazo', 'palabras.txt'), out);
console.log('raw', words.length, 'kept', list.length, 'bytes', out.length, 'gzip', zlib.gzipSync(out).length, 'brotli', zlib.brotliCompressSync(out).length);
const sample = ['cancion', 'camion', 'balcon', 'pasion', 'emocion', 'perro', 'gato', 'zapato', 'cantando', 'saltado', 'xxxcion', 'niño', 'cariño', 'avion', 'estacion'];
console.log(sample.map((s) => s + ':' + set.has(s)).join(' '));
