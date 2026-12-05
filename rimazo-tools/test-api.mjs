// End-to-end API checks against the local dev server (node test-api.mjs [base]).
import '../rimazo/public/core.js';
import { randomUUID } from 'node:crypto';

const C = globalThis.RimazoCore;
const base = process.argv[2] || 'http://localhost:5520';
const post = async (p, body) => {
  const r = await fetch(`${base}/api/${p}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
  return { status: r.status, data: await r.json() };
};
const get = async (p) => (await fetch(`${base}/api/${p}`)).json();
let fails = 0;
const expect = (label, cond, extra = '') => { console.log(`${cond ? 'OK  ' : 'FAIL'} ${label} ${extra}`); if (!cond) fails++; };

const today = (() => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; })();
const all = C.FAMS.flat();
const solve = (r, used) => all.find((w) => C.fits(w.n, r) && !used.has(w.n));

// --- names
const A = randomUUID(), B = randomUUID();
let r = await post('name', { pid: A, name: 'Ulises' });
expect('A registra "Ulises"', r.status === 200, JSON.stringify(r.data));
r = await post('name', { pid: B, name: 'ulisés' });
expect('B no puede quitarle el nombre (con tilde y minúsculas)', r.status === 409, r.data.error);
r = await post('name', { pid: B, name: 'P0lla' });
expect('Nombre ofensivo bloqueado', r.status === 422, r.data.error);
r = await post('name', { pid: B, name: 'x' });
expect('Nombre demasiado corto', r.status === 422, r.data.error);
r = await post('name', { pid: B, name: 'Marta' });
expect('B registra "Marta"', r.status === 200);

// --- daily
const plan = C.dailyPlan(today);
const used = new Set(plan.map((p) => p.seedN));
const answers = plan.map((p, i) => {
  if (i === 2) return null; // falla la tercera
  const w = solve(p, used); used.add(w.n);
  return { w: w.d, t: 2500 + i * 300 };
});
r = await post('daily', { pid: A, date: today, answers });
expect('A envía reto diario válido (4/5)', r.status === 200 && r.data.me?.ok === 4, JSON.stringify(r.data));
r = await post('daily', { pid: A, date: today, answers: answers.map(() => null) });
expect('A no puede reenviar el reto (se queda el primero)', r.status === 200 && r.data.already && r.data.me.ok === 4);

const fast = answers.map((a) => (a ? { ...a, t: 1500 } : a)); // escrito durante la pausa: imposible
r = await post('daily', { pid: B, date: today, answers: fast });
expect('Tiempos imposibles rechazados', r.status === 422, r.data.why);
const fake = answers.map((a, i) => (i === 0 ? { w: 'xxxxxxx' + plan[0].end, t: 3000 } : a));
r = await post('daily', { pid: B, date: today, answers: fake });
expect('Palabra inventada rechazada', r.status === 422, r.data.why);
const wrong = answers.map((a, i) => (i === 0 ? { w: 'mesa', t: 3000 } : a));
r = await post('daily', { pid: B, date: today, answers: wrong });
expect('Palabra que no rima rechazada', r.status === 422, r.data.why);
r = await post('daily', { pid: B, date: '2020-01-01', answers });
expect('Fecha antigua rechazada', r.status === 400);
r = await post('daily', { pid: randomUUID(), date: today, answers });
expect('Sin nombre registrado → 403', r.status === 403);
const perfect = plan.map((p) => { const u = new Set(plan.map((x) => x.seedN)); return p; });
const used2 = new Set(plan.map((p) => p.seedN));
const answersB = plan.map((p) => { const w = solve(p, used2); used2.add(w.n); return { w: w.d, t: 2400 }; });
r = await post('daily', { pid: B, date: today, answers: answersB });
expect('B 5/5 queda primera', r.status === 200 && r.data.me.rank === 1, JSON.stringify(r.data.me));

// --- level
function playLevel(level, failFirst = false) {
  const cfg = C.RULES[level];
  const used = new Set(), famsUsed = new Set(), events = [];
  let prev = null, ok = 0;
  if (failFirst) {
    const r0 = C.makeRound(cfg, { rng: Math.random, used, famsUsed, prev: null });
    used.add(r0.seedN); famsUsed.add(r0.fam);
    events.push({ seed: r0.seedD, ...(r0.start && { start: r0.start }), ...(r0.minLen && { minLen: 7 }), ...(r0.ban && { ban: r0.ban }), w: null });
  }
  while (ok < 3) {
    const rr = C.makeRound(cfg, { rng: Math.random, used, famsUsed, prev: cfg.chain ? prev : null });
    used.add(rr.seedN); famsUsed.add(rr.fam);
    const w = solve(rr, used);
    if (!w) return null;
    used.add(w.n);
    events.push({ seed: rr.seedD, ...(rr.start && { start: rr.start }), ...(rr.minLen && { minLen: 7 }), ...(rr.ban && { ban: rr.ban }), w: w.d, t: 3000 });
    if (cfg.chain) prev = w;
    ok++;
  }
  return events;
}
for (let lv = 0; lv < 7; lv++) {
  const ev = playLevel(lv, lv === 3);
  r = await post('level', { pid: A, level: lv, events: ev });
  expect(`A pasa nivel ${lv + 1}`, r.status === 200 && r.data.score > 0, `score=${r.data.score} rank=${r.data.me?.rank} why=${r.data.why || ''}`);
}
const ev1 = playLevel(1);
r = await post('level', { pid: B, level: 1, events: ev1.slice(0, 2) });
expect('Nivel incompleto rechazado', r.status === 422, r.data.why);
const evBad = playLevel(2).map((e, i) => (i === 0 ? { ...e, start: undefined } : e));
r = await post('level', { pid: B, level: 2, events: evBad });
expect('Regla quitada (sin inicial) rechazada', r.status === 422, r.data.why);
const evSeed = playLevel(0).map((e, i) => (i === 0 ? { ...e, seed: 'xilofón' } : e));
r = await post('level', { pid: B, level: 0, events: evSeed });
expect('Palabra de salida inventada rechazada', r.status === 422, r.data.why);
r = await post('level', { pid: B, level: 0, events: playLevel(0) });
expect('B pasa nivel 1', r.status === 200);
// Cadena: pausa solo en la primera palabra, 6 s por palabra
const evC = playLevel(5); evC[1].t = 900; evC[2].t = 900;
r = await post('level', { pid: B, level: 5, events: evC });
expect('Cadena: sin pausa tras la 1ª palabra (900 ms vale)', r.status === 200, r.data.why || '');
const evC2 = playLevel(5); evC2[0].t = 900;
r = await post('level', { pid: B, level: 5, events: evC2 });
expect('Cadena: la 1ª palabra sí tiene pausa (900 ms no vale)', r.status === 422, r.data.why);
const evC3 = playLevel(5); evC3[1].t = 8000;
r = await post('level', { pid: B, level: 5, events: evC3 });
expect('Cadena: 6 s por palabra (8 s no vale)', r.status === 422, r.data.why);

// --- rename keeps entries consistent
r = await post('name', { pid: B, name: 'Marta R.' });
expect('B cambia de nombre', r.status === 200);
r = await post('name', { pid: A, name: 'Marta' });
expect('El nombre viejo de B queda libre', r.status === 200);
await post('name', { pid: A, name: 'Ulises' });

const board = await get(`board?date=${today}&pid=${A}`);
expect('Clasificación diaria: 2 jugadores', board.daily.count === 2, JSON.stringify(board.daily.top));
expect('Clasificación general: A primero con 7 niveles', board.global.top[0].name === 'Ulises' && board.global.top[0].levels === 7 && board.global.top[0].you, JSON.stringify(board.global.top));
expect('Nombre nuevo de B en la general', board.global.top.some((x) => x.name === 'Marta R.'));
console.log(fails ? `\n${fails} FALLOS` : '\nTodo OK');
