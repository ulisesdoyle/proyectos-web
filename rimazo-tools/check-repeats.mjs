import '../rimazo/public/core.js';
const C = globalThis.RimazoCore;
// Simula un jugador que juega todos los niveles varias veces el mismo día
const sim = (useAvoid) => {
  const seen = new Set(); let repeats = 0, total = 0;
  for (let partida = 0; partida < 4; partida++) for (let lv = 0; lv < 7; lv++) {
    if (C.RULES[lv].chain) continue;
    const used = new Set(), famsUsed = new Set();
    for (let k = 0; k < 3; k++) {
      const r = C.makeRound(C.RULES[lv], { rng: Math.random, used, famsUsed, prev: null, avoid: useAvoid ? seen : undefined });
      used.add(r.seedN); famsUsed.add(r.fam); total++;
      if (seen.has(r.seedN)) repeats++;
      seen.add(r.seedN);
      // ejemplos que se le enseñarían si falla
      r.fam.filter((w) => C.fits(w.n, r)).slice(0, 3).forEach((w) => useAvoid && seen.add(w.n));
    }
  }
  return `${repeats} repetidas de ${total} palabras`;
};
let a = 0, b = 0; const N = 200;
const runs = (f) => { let s = 0; for (let i = 0; i < N; i++) s += +f().split(' ')[0]; return (s / N).toFixed(1); };
console.log('Sin el cambio (media):', runs(() => sim(false)), 'repetidas en 72 palabras (6 niveles x 3 rondas x 4 partidas)');
console.log('Con el cambio (media):', runs(() => sim(true)), 'repetidas, contando también los ejemplos ya vistos');
