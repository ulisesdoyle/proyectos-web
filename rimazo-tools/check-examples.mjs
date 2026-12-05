// Comprueba que las palabras de "Valía: …" cumplen TODAS las reglas visibles de la ronda.
import '../rimazo/public/core.js';
const C = globalThis.RimazoCore;

// Regla tal y como la lee el jugador en las etiquetas
const visibleOk = (n, r) =>
  n.endsWith(r.end) && n !== r.seedN &&
  (!r.start || n[0] === r.start) &&
  (!r.minLen || n.length >= r.minLen) &&
  (!r.ban || !n.includes(r.ban));

let bad = 0, rounds = 0;
const report = (where, r, w) => { if (bad++ < 15) console.log('MAL', where, { seed: r.seedD, end: r.end, start: r.start, minLen: r.minLen, ban: r.ban }, '→', w); };

for (let lv = 0; lv < C.RULES.length; lv++) {
  for (let k = 0; k < 3000; k++) {
    const used = new Set(), famsUsed = new Set();
    const r = C.makeRound(C.RULES[lv], { rng: Math.random, used, famsUsed, prev: null });
    rounds++;
    for (const w of r.fam) if (C.fits(w.n, r) && !visibleOk(w.n, r)) report('nivel ' + (lv + 1), r, w.d);
    // La palabra mostrada en el chip "Acaba en" tiene que coincidir con lo que se comprueba
    if (C.norm(r.endD) !== r.end) report('endD≠end nivel ' + (lv + 1), r, r.endD);
  }
}
for (let d = 0; d < 400; d++) {
  const dt = new Date(Date.UTC(2026, 11, 1 + d));
  const key = dt.toISOString().slice(0, 10);
  for (const r of C.dailyPlan(key)) {
    rounds++;
    for (const w of r.fam) if (C.fits(w.n, r) && !visibleOk(w.n, r)) report('reto ' + key, r, w.d);
    if (C.norm(r.endD) !== r.end) report('endD≠end reto ' + key, r, r.endD);
  }
}
// Familias: ¿todas sus palabras riman de verdad (mismas 3 últimas letras)?
for (const f of C.FAMS) {
  const ends = new Set(f.map((w) => w.n.slice(-3)));
  if (ends.size > 1) console.log('FAMILIA MEZCLADA', f.map((w) => w.d).join(' '), [...ends]);
}
console.log(`${rounds} rondas revisadas, ${bad} ejemplos incorrectos`);
