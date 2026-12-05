import '../rimazo/public/core.js';
import fs from 'node:fs';
const C = globalThis.RimazoCore;
const dict = new Set(fs.readFileSync(new URL('../rimazo/public/palabras.txt', import.meta.url), 'utf8').split('\n').map(s=>s.trim()));
const all = C.FAMS.flat(); const seen = new Map(); let miss = [], dup = [];
for (const w of all) { if (!dict.has(w.n)) miss.push(w.d); if (seen.has(w.n)) dup.push(w.d); seen.set(w.n, 1); }
console.log('palabras comunes:', all.length, '| no están en el diccionario:', miss.join(', ') || 'ninguna', '| repetidas:', dup.join(', ') || 'ninguna');
