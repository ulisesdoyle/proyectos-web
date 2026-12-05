/* Rimazo · lógica compartida.
   La usan el navegador (como <script>) y el servidor de Netlify (para revisar puntuaciones),
   así las reglas son exactamente las mismas en los dos lados. */
(function (root) {
  'use strict';

  const TIME = 10000; // ms por palabra
  const REVEAL = 2000; // ms para leer la palabra y la regla antes de que arranque el tiempo (no se puede escribir)
  const ROUNDS = 3;
  const LIVES = 3;
  const DAILY_LEVELS = [1, 2, 3, 4, 6];

  // Reglas de cada nivel (los textos están en game.js)
  const RULES = [
    { rhyme: 2 },
    { rhyme: 3 },
    { rhyme: 3, extra: 'start' },
    { rhyme: 3, extra: 'long' },
    { rhyme: 3, extra: 'ban' },
    { rhyme: 3, chain: true, time: 6000 },
    { rhyme: 3, extra: 'mix', time: 6000 },
  ];
  const timeOf = (level) => RULES[level].time || TIME;
  // Pausa de lectura antes de una ronda. En Cadena la regla es siempre la misma y la palabra
  // es la que acabas de escribir, así que solo hay pausa en el primer intento (k = nº de intento).
  const revealOf = (cfg, k) => (cfg.chain && k > 0 ? 0 : REVEAL);

  /* Familias de palabras comunes que riman (mismas 3 últimas letras).
     De aquí salen las palabras que propone el juego y los ejemplos cuando fallas. */
  const FAMILIAS = [
    'canción camión avión pasión emoción estación misión visión región opinión lección atención ilusión televisión',
    'helado pescado soldado mercado tejado cansado pasado cuidado enfadado dorado salado abogado',
    'sombrero panadero torero dinero febrero bombero viajero cartero enero primero jardinero compañero',
    'bonito mosquito grito poquito chiquito infinito perrito delito apetito cabrito',
    'zapato gato pato rato plato barato retrato contrato olfato garabato',
    'pelota gota bota nota derrota mascota flota marmota',
    'ventana manzana campana mañana semana hermana banana rana lana',
    'cabeza belleza tristeza cerveza pereza limpieza riqueza naturaleza fortaleza',
    'aventura locura altura basura cultura pintura dulzura figura cintura verdura',
    'gigante elefante diamante valiente serpiente presidente estudiante caliente puente fuente',
    'mariposa rosa cosa hermosa baldosa famosa preciosa esposa golosa',
    'ardilla mantequilla tortilla rodilla silla semilla pastilla bombilla zapatilla estrella botella',
    'panadería librería tontería frutería alegría historia memoria victoria gloria noria',
    'corazón razón buzón tazón calzón chapuzón',
    'espada almohada ensalada mermelada granada hada nada mirada llegada limonada patada',
    'comida bebida vida salida herida medida partida despedida bienvenida',
    'perro burro carro gorro churro cerro hierro barro jarro zorro',
    'sueño dueño pequeño diseño empeño risueño madrileño',
    'año baño engaño tamaño extraño rebaño castaño',
    'noche coche leche broche derroche reproche',
    'bicicleta camiseta galleta maleta receta planeta cometa trompeta chaqueta tableta',
    'cocina piscina gallina oficina medicina vecina esquina sardina bailarina harina',
    'ola hola cola bola sola pistola amapola farola consola caracola',
    'martillo cepillo bolsillo castillo cuchillo amarillo ladrillo pasillo anillo caballo pollo gallo',
    'tortuga oruga lechuga arruga verruga',
    'mesa fresa princesa sorpresa promesa empresa francesa',
    'puerta tarta carta huerta alerta oferta',
    'tienda leyenda merienda ronda onda banda agenda funda',
    'nieve breve mueve llueve nueve relieve',
    'rojo ojo cojo piojo enojo antojo manojo flojo',
    'juego fuego luego ciego riego pliego',
    'ruido nido vestido olvido sonido partido marido latido querido',
  ].map((f) => f.split(' '));

  const norm = (w) =>
    String(w).toLowerCase().replace(/ñ/g, '\u0001').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/\u0001/g, 'ñ');

  const FAMS = FAMILIAS.map((f) => f.map((d) => ({ d, n: norm(d) })));
  const FAM_BY_END = new Map(FAMS.map((f) => [f[0].n.slice(-3), f]));
  const WORD_FAM = new Map();
  FAMS.forEach((f) => f.forEach((w) => WORD_FAM.set(w.n, f)));

  const fits = (n, r) =>
    n !== r.seedN &&
    n.length > r.rhyme &&
    n.endsWith(r.end) &&
    (!r.start || n[0] === r.start) &&
    (!r.minLen || n.length >= r.minLen) &&
    (!r.ban || !n.includes(r.ban));

  // `avoid`: palabras que el jugador ya ha visto hoy; se evitan como palabra de salida mientras se pueda.
  function makeRound(cfg, { rng, used, famsUsed, prev, avoid }) {
    const pick = (a) => a[Math.floor(rng() * a.length)];
    for (let t = 0; t < 400; t++) {
      let seed, fam;
      if (prev) {
        seed = prev;
        fam = FAM_BY_END.get(prev.n.slice(-3)) || [];
      } else {
        fam = pick(FAMS);
        if (famsUsed.has(fam) && t < 200) continue;
        seed = pick(fam);
        if (used.has(seed.n)) continue;
        if (avoid && avoid.has(seed.n) && t < 300) continue;
      }
      const r = {
        seedD: seed.d, seedN: seed.n, rhyme: cfg.rhyme, fam,
        end: seed.n.slice(-cfg.rhyme), endD: seed.d.slice(-cfg.rhyme),
      };
      const pool = fam.filter((w) => w.n !== seed.n && !used.has(w.n));
      const extra = cfg.extra === 'mix' ? pick(['start', 'long', 'ban']) : cfg.extra;
      if (extra === 'start') {
        const c = pool.filter((w) => w.n[0] !== seed.n[0]);
        if (!c.length) continue;
        r.start = pick(c).n[0];
      } else if (extra === 'long') {
        r.minLen = 7;
      } else if (extra === 'ban') {
        const letters = [...new Set(seed.n.slice(0, -3))].filter(
          (L) => L !== 'ñ' && !r.end.includes(L) && pool.some((w) => !w.n.includes(L)),
        );
        if (!letters.length) continue;
        r.ban = pick(letters);
      }
      // Siempre tiene que existir al menos una respuesta "de las de toda la vida"
      if (!prev && !pool.some((w) => fits(w.n, r))) continue;
      return r;
    }
    throw new Error('No round');
  }

  const mulberry = (a) => () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const hash = (s) => {
    let h = 2166136261;
    for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
    return h >>> 0;
  };

  // Las 5 palabras del reto de un día: iguales para todo el mundo.
  function dailyPlan(dateKey) {
    const rng = mulberry(hash('rimazo-' + dateKey));
    const famsUsed = new Set();
    return DAILY_LEVELS.map((li) => {
      const r = makeRound(RULES[li], { rng, used: new Set(), famsUsed });
      famsUsed.add(r.fam);
      r.level = li;
      return r;
    });
  }

  // Tiempo mínimo humano desde que sale la palabra (anti-bots). Durante REVEAL no se puede
  // escribir, así que al menos es la pausa más un mínimo para teclear o tocar una sugerencia.
  const minTime = (n, reveal = REVEAL) => reveal + 150 + 10 * n.length;

  // Puntos de un acierto. `shown` = ms desde que apareció la palabra.
  function points(shown, time, streak, reveal = REVEAL) {
    const left = Math.max(0, Math.min(time, time - Math.max(0, shown - reveal)));
    const mult = Math.min(3, 1 + 0.5 * (streak - 1));
    return { pts: Math.round((100 + (100 * left) / time) * mult), mult };
  }

  root.RimazoCore = {
    TIME, REVEAL, ROUNDS, LIVES, DAILY_LEVELS, RULES, timeOf, revealOf,
    FAMS, FAM_BY_END, WORD_FAM, norm, fits, makeRound, mulberry, hash, dailyPlan, minTime, points,
  };
})(typeof globalThis !== 'undefined' ? globalThis : window);
