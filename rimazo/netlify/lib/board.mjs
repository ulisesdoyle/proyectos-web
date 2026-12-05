/* Rimazo · API de clasificaciones.
   Recibe resultados, los vuelve a comprobar con las mismas reglas y el mismo diccionario
   que el juego, y guarda una entrada por jugador.

   Claves en el store (cada jugador solo escribe las suyas, sin leer-y-modificar datos compartidos):
     n/<nombre normalizado>                          → id del jugador dueño del nombre
     p/<id>                                          → { name, best: { nivel: puntos } }
     d/<fecha>/<id>~<aciertos>~<media ms>~<puntos>~<nombre>   → entrada del reto diario (vacía)
     g/<id>~<total>~<niveles>~<nombre>               → entrada de la clasificación general (vacía)
   Las clasificaciones se montan listando claves, sin abrir cada entrada. */
import '../../public/core.js';

const C = globalThis.RimazoCore;
const TOP = 20;

/* ---------- Diccionario (el mismo palabras.txt que usa la web) ---------- */
let dictPromise = null;
function loadDict(origin) {
  if (!dictPromise) {
    dictPromise = fetch(`${origin}/palabras.txt`)
      .then((r) => {
        if (!r.ok) throw new Error(`palabras.txt ${r.status}`);
        return r.text();
      })
      .then((text) => {
        let n = 1;
        for (let i = 0; i < text.length; i++) if (text.charCodeAt(i) === 10) n++;
        const offs = new Uint32Array(n + 1);
        let k = 1;
        for (let i = 0; i < text.length; i++) if (text.charCodeAt(i) === 10) offs[k++] = i + 1;
        offs[n] = text.length + 1;
        return (w) => {
          let lo = 0, hi = n - 1;
          while (lo <= hi) {
            const mid = (lo + hi) >> 1;
            const s = text.slice(offs[mid], offs[mid + 1] - 1);
            if (s === w) return true;
            if (s < w) lo = mid + 1; else hi = mid - 1;
          }
          return false;
        };
      })
      .catch((e) => {
        dictPromise = null;
        throw e;
      });
  }
  return dictPromise;
}

/* ---------- Utilidades ---------- */
const json = (data, status = 200) =>
  new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });
const fail = (error, status = 400) => json({ error }, status);
class Invalid extends Error {}

const PID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const DATE = /^\d{4}-\d{2}-\d{2}$/;

const BANNED = [
  'puta', 'puto', 'mierda', 'polla', 'coño', 'cono', 'cabron', 'gilipollas', 'maricon', 'zorra', 'nazi', 'hitler',
  'follar', 'verga', 'pene', 'vagina', 'culo', 'joder', 'idiota', 'subnormal', 'retrasado', 'negrata', 'sudaca', 'putin',
];

export function cleanName(raw) {
  const name = String(raw || '').trim().replace(/\s+/g, ' ');
  if (name.length < 2 || name.length > 16) return { error: 'El nombre tiene que tener entre 2 y 16 caracteres' };
  if (!/^[\p{L}\p{N} _.-]+$/u.test(name)) return { error: 'Solo letras, números, espacios, puntos, guiones y _' };
  const flat = C.norm(name).replace(/[^a-zñ0-9]/g, '');
  const leet = flat.replace(/0/g, 'o').replace(/1/g, 'i').replace(/3/g, 'e').replace(/4/g, 'a').replace(/5/g, 's');
  if (flat.length < 2) return { error: 'El nombre necesita al menos 2 letras o números' };
  if (BANNED.some((b) => flat.includes(b) || leet.includes(b))) return { error: 'Ese nombre no está permitido' };
  return { name, key: flat };
}

function dateOk(date) {
  if (!DATE.test(date)) return false;
  const [y, m, d] = date.split('-').map(Number);
  const t = Date.UTC(y, m - 1, d, 12);
  return Math.abs(t - Date.now()) <= 38 * 3600 * 1000; // hoy en cualquier zona horaria
}

const enc = (s) => encodeURIComponent(s);
const dec = (s) => { try { return decodeURIComponent(s); } catch { return s; } };

async function keys(store, prefix) {
  const { blobs } = await store.list({ prefix });
  return blobs.map((b) => b.key);
}

/* ---------- Comprobación de una respuesta ---------- */
function checkAnswer(a, r, used, inDict, time, reveal = C.REVEAL) {
  if (!a || typeof a.w !== 'string' || a.w.length > 24) throw new Invalid('respuesta');
  const n = C.norm(a.w.trim());
  const t = Number(a.t);
  if (!/^[a-zñ]+$/.test(n)) throw new Invalid('letras');
  if (!C.fits(n, r)) throw new Invalid('regla');
  if (used.has(n)) throw new Invalid('repetida');
  if (!Number.isFinite(t) || t < C.minTime(n, reveal) || t > reveal + time + 1500) throw new Invalid('tiempo');
  if (!inDict(n)) throw new Invalid('diccionario');
  used.add(n);
  return { n, t };
}

/* ---------- Reto diario ---------- */
function judgeDaily(date, answers, inDict) {
  const plan = C.dailyPlan(date);
  if (!Array.isArray(answers) || answers.length !== plan.length) throw new Invalid('rondas');
  const used = new Set(plan.map((r) => r.seedN));
  let ok = 0, score = 0, streak = 0;
  const times = [];
  plan.forEach((r, i) => {
    const a = answers[i];
    if (!a || a.w == null) { streak = 0; return; }
    const { t } = checkAnswer(a, r, used, inDict, C.TIME);
    streak++;
    ok++;
    score += C.points(t, C.TIME, streak).pts;
    times.push(Math.max(0, t - C.REVEAL)); // la media cuenta desde que arranca el contador
  });
  const avg = times.length ? Math.round(times.reduce((s, x) => s + x, 0) / times.length) : 0;
  return { ok, score, avg };
}

const parseDaily = (key) => {
  const [id, ok, avg, score, ...name] = key.split('/').pop().split('~');
  return { id, ok: +ok, avg: +avg, score: +score, name: dec(name.join('~')) };
};
const sortDaily = (a, b) => b.ok - a.ok || (a.ok ? a.avg - b.avg : 0) || b.score - a.score;

async function dailyBoard(store, date, pid) {
  const rows = (await keys(store, `d/${date}/`)).map(parseDaily).sort(sortDaily);
  const out = rows.map((r, i) => ({ rank: i + 1, name: r.name, ok: r.ok, avg: r.avg, score: r.score, you: r.id === pid }));
  return { count: out.length, top: out.slice(0, TOP), me: out.find((r) => r.you) || null };
}

/* ---------- Niveles ---------- */
function judgeLevel(level, events, inDict) {
  const cfg = C.RULES[level];
  const time = C.timeOf(level);
  if (!Array.isArray(events) || events.length < C.ROUNDS || events.length > C.ROUNDS + C.LIVES - 1) throw new Invalid('rondas');
  const used = new Set();
  let prev = null, streak = 0, score = 0, ok = 0, fails = 0;
  for (const [k, ev] of events.entries()) {
    const reveal = C.revealOf(cfg, k);
    if (ok >= C.ROUNDS || !ev || typeof ev.seed !== 'string') throw new Invalid('evento');
    const seedN = C.norm(ev.seed.trim());
    let fam;
    if (cfg.chain && prev) {
      if (seedN !== prev) throw new Invalid('cadena');
      fam = C.FAM_BY_END.get(seedN.slice(-3)) || [];
    } else {
      fam = C.WORD_FAM.get(seedN);
      if (!fam) throw new Invalid('semilla');
    }
    const r = { seedN, rhyme: cfg.rhyme, end: seedN.slice(-cfg.rhyme), fam };
    const has = { start: ev.start != null, long: ev.minLen != null, ban: ev.ban != null };
    const count = has.start + has.long + has.ban;
    if (cfg.extra === 'mix' ? count !== 1 : cfg.extra ? count !== 1 || !has[cfg.extra] : count !== 0) throw new Invalid('regla');
    if (has.start) { if (!/^[a-zñ]$/.test(ev.start)) throw new Invalid('inicial'); r.start = ev.start; }
    if (has.long) { if (ev.minLen !== 7) throw new Invalid('largo'); r.minLen = 7; }
    if (has.ban) { if (!/^[a-zñ]$/.test(ev.ban) || r.end.includes(ev.ban)) throw new Invalid('prohibida'); r.ban = ev.ban; }
    used.add(seedN);

    if (ev.w == null) {
      fails++;
      streak = 0;
      if (fails >= C.LIVES) throw new Invalid('sin vidas');
      continue;
    }
    const { n, t } = checkAnswer(ev, r, used, inDict, time, reveal);
    streak++;
    ok++;
    score += C.points(t, time, streak, reveal).pts;
    if (cfg.chain) prev = n;
  }
  if (ok !== C.ROUNDS) throw new Invalid('incompleto');
  return score;
}

const parseGlobal = (key) => {
  const [id, total, levels, ...name] = key.slice(2).split('~');
  return { id, total: +total, levels: +levels, name: dec(name.join('~')) };
};

async function globalBoard(store, pid) {
  const rows = (await keys(store, 'g/')).map(parseGlobal).sort((a, b) => b.total - a.total || b.levels - a.levels);
  const out = rows.map((r, i) => ({ rank: i + 1, name: r.name, total: r.total, levels: r.levels, you: r.id === pid }));
  return { count: out.length, top: out.slice(0, TOP), me: out.find((r) => r.you) || null };
}

async function writeGlobal(store, pid, player) {
  for (const k of await keys(store, `g/${pid}~`)) await store.delete(k);
  const levels = Object.keys(player.best).length;
  if (!levels) return;
  const total = Object.values(player.best).reduce((s, x) => s + x, 0);
  await store.set(`g/${pid}~${total}~${levels}~${enc(player.name)}`, '');
}

/* ---------- Router ---------- */
export async function handle(req, store) {
  const url = new URL(req.url);
  const route = url.pathname.replace(/^\/api\/?/, '');

  try {
    if (req.method === 'GET' && route === 'board') {
      const date = url.searchParams.get('date') || '';
      const pid = url.searchParams.get('pid') || '';
      if (!DATE.test(date)) return fail('fecha');
      const [daily, global] = await Promise.all([dailyBoard(store, date, pid), globalBoard(store, pid)]);
      return json({ daily, global });
    }

    if (req.method !== 'POST') return fail('ruta', 404);
    let body;
    try { body = await req.json(); } catch { return fail('json'); }
    const pid = String(body.pid || '');
    if (!PID.test(pid)) return fail('jugador');

    if (route === 'name') {
      const c = cleanName(body.name);
      if (c.error) return json({ error: c.error }, 422);
      const owner = await store.get(`n/${c.key}`);
      if (owner && owner !== pid) return json({ error: 'Ese nombre ya lo tiene otra persona' }, 409);
      if (!owner) {
        const { modified } = await store.set(`n/${c.key}`, pid, { onlyIfNew: true });
        if (!modified && (await store.get(`n/${c.key}`)) !== pid) return json({ error: 'Ese nombre ya lo tiene otra persona' }, 409);
      }
      const player = (await store.get(`p/${pid}`, { type: 'json' })) || { best: {} };
      if (player.name) {
        const old = cleanName(player.name);
        if (old.key && old.key !== c.key && (await store.get(`n/${old.key}`)) === pid) await store.delete(`n/${old.key}`);
      }
      player.name = c.name;
      await store.setJSON(`p/${pid}`, player);
      await writeGlobal(store, pid, player);
      return json({ ok: true, name: c.name });
    }

    const player = await store.get(`p/${pid}`, { type: 'json' });
    if (!player || !player.name) return fail('sin nombre', 403);
    const inDict = await loadDict(url.origin);

    if (route === 'daily') {
      const date = String(body.date || '');
      if (!dateOk(date)) return fail('fecha');
      const mine = await keys(store, `d/${date}/${pid}~`);
      if (!mine.length) {
        const res = judgeDaily(date, body.answers, inDict);
        await store.set(`d/${date}/${pid}~${res.ok}~${res.avg}~${res.score}~${enc(player.name)}`, '');
      }
      const board = await dailyBoard(store, date, pid);
      return json({ already: mine.length > 0, me: board.me, count: board.count });
    }

    if (route === 'level') {
      const level = Number(body.level);
      if (!Number.isInteger(level) || level < 0 || level >= C.RULES.length) return fail('nivel');
      const score = judgeLevel(level, body.events, inDict);
      const prevBest = player.best[level + 1] || 0;
      if (score > prevBest) {
        player.best[level + 1] = score;
        await store.setJSON(`p/${pid}`, player);
        await writeGlobal(store, pid, player);
      }
      const board = await globalBoard(store, pid);
      return json({ score, best: Math.max(prevBest, score), improved: score > prevBest, me: board.me, count: board.count });
    }

    return fail('ruta', 404);
  } catch (e) {
    if (e instanceof Invalid) return json({ error: 'Resultado no válido', why: e.message }, 422);
    console.error(e);
    return fail('servidor', 500);
  }
}
