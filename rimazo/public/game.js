(() => {
  'use strict';

  const C = window.RimazoCore;
  const { ROUNDS, LIVES, TIME, REVEAL, norm, fits, makeRound } = C;

  /* ================= Textos de los niveles (las reglas están en core.js) ================= */
  const TEXTS = [
    { name: 'Calentando', desc: 'Rima con las 2 últimas letras',
      intro: 'Escribe una palabra que acabe igual que la mía en las <b>2 últimas letras</b>.',
      example: 'canción → balc<em>ón</em>' },
    { name: 'Rima fina', desc: 'Rima con las 3 últimas letras',
      intro: 'Ahora tienen que coincidir las <b>3 últimas letras</b>.',
      example: 'helado → pesc<em>ado</em>' },
    { name: 'Con inicial', desc: 'Rima y empieza por una letra',
      intro: 'Rima de 3 letras y además tiene que <b>empezar por la letra</b> que te diga.',
      example: 'gato + P → <em>p</em>ato' },
    { name: 'Larga', desc: 'Rima con 7 letras o más',
      intro: 'Rima de 3 letras, pero la palabra tiene que tener <b>7 letras o más</b>.',
      example: 'rosa → <em>mariposa</em>' },
    { name: 'Prohibida', desc: 'Rima sin usar una letra',
      intro: 'Rima de 3 letras <b>sin usar la letra</b> que te prohíba.',
      example: 'canción, sin la A → <em>emoción</em>' },
    { name: 'Cadena', desc: `Tu palabra es la siguiente · ${C.timeOf(5) / 1000} segundos`,
      intro: 'Cada palabra que escribes pasa a ser <b>la siguiente que hay que rimar</b>. Sin repetir.',
      example: 'perro → burro → <em>gorro</em>' },
    { name: 'Jefe final', desc: `Reglas mezcladas · ${C.timeOf(6) / 1000} segundos`,
      intro: `Reglas mezcladas y solo <b>${C.timeOf(6) / 1000} segundos</b> por palabra. Suerte.`,
      example: '6 · 5 · 4 · 3 · 2 · 1…' },
  ];
  const LEVELS = TEXTS.map((t, i) => ({ ...C.RULES[i], ...t }));

  const PRAISE = ['¡Bien!', '¡Rimazo!', '¡Toma!', '¡Eso es!', '¡Fino!', '¡Crack!', '¡Limpio!'];

  /* ================= Helpers ================= */
  const $ = (s) => document.querySelector(s);
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const shuffle = (a, rng = Math.random) => {
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  };
  const dayKey = (d = new Date()) =>
    `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const dayLabel = () => new Date().toLocaleDateString('es-ES', { day: 'numeric', month: 'short' }).replace('.', '');
  const secs = (ms) => `${(ms / 1000).toFixed(1).replace('.', ',')} s`;
  const fmt = (n) => Number(n).toLocaleString('es-ES');
  const restart = (el, cls) => { el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); };
  const uuid = () =>
    (crypto.randomUUID ? crypto.randomUUID() : '10000000-1000-4000-8000-100000000000'.replace(/[018]/g, (c) =>
      (c ^ (crypto.getRandomValues(new Uint8Array(1))[0] & (15 >> (c / 4)))).toString(16)));

  /* ================= Storage ================= */
  const KEY = 'rimazo:v1';
  let store;
  try { store = JSON.parse(localStorage.getItem(KEY)) || {}; } catch { store = {}; }
  store.unlocked = store.unlocked || 1;
  store.best = store.best || {};
  store.pid = store.pid || uuid();
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(store)); } catch { /* modo privado */ } };
  save();

  /* ================= API de clasificaciones ================= */
  // Devuelve { ok, status, data }. status 0 = sin conexión / sin servidor (p. ej. en local).
  async function api(path, body) {
    try {
      const res = await fetch(`/api/${path}`, body
        ? { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) }
        : { cache: 'no-store' });
      const isJson = (res.headers.get('content-type') || '').includes('json');
      if (!isJson) return { ok: false, status: 0, data: null };
      return { ok: res.ok, status: res.status, data: await res.json() };
    } catch {
      return { ok: false, status: 0, data: null };
    }
  }

  const registerName = (name) => api('name', { pid: store.pid, name });

  // Envía un resultado; si el servidor no conoce aún el nombre, lo registra y reintenta.
  async function submit(path, body) {
    let res = await api(path, { pid: store.pid, ...body });
    if (res.status === 403 && store.name) {
      const reg = await registerName(store.name);
      if (reg.ok) res = await api(path, { pid: store.pid, ...body });
    }
    return res;
  }

  /* ================= Dictionary ================= */
  let dict = null;
  const dictReady = fetch('palabras.txt')
    .then((r) => { if (!r.ok) throw new Error(r.status); return r.text(); })
    .then((text) => {
      let n = 1;
      for (let i = 0; i < text.length; i++) if (text.charCodeAt(i) === 10) n++;
      const offs = new Uint32Array(n + 1);
      let k = 1;
      for (let i = 0; i < text.length; i++) if (text.charCodeAt(i) === 10) offs[k++] = i + 1;
      offs[n] = text.length + 1;
      dict = { text, offs, n };
      $('#dictStatus').textContent = `${fmt(n)} palabras en el diccionario`;
    })
    .catch(() => {
      $('#dictStatus').textContent = 'No se pudo cargar el diccionario. Recarga la página.';
    });

  const dictWord = (i) => dict.text.slice(dict.offs[i], dict.offs[i + 1] - 1);
  const inDict = (w) => {
    let lo = 0, hi = dict.n - 1;
    while (lo <= hi) {
      const mid = (lo + hi) >> 1;
      const s = dictWord(mid);
      if (s === w) return true;
      if (s < w) lo = mid + 1; else hi = mid - 1;
    }
    return false;
  };

  // Palabras que el jugador ya ha visto hoy (de salida o de ejemplo), para no repetírselas
  // en otras partidas del mismo día. Se guarda en el navegador y se vacía al cambiar de día.
  function seenToday() {
    const today = dayKey();
    if (!store.seen || store.seen.date !== today) store.seen = { date: today, w: [] };
    return new Set(store.seen.w);
  }
  function markSeen(words) {
    const set = seenToday();
    words.forEach((w) => set.add(norm(w)));
    store.seen.w = [...set].slice(-400);
    save();
  }

  // Palabras que valían en una ronda perdida. Primero las de la lista de palabras comunes;
  // el diccionario completo (que tiene palabras muy raras) solo si no queda ninguna común.
  function examples(r) {
    const seen = new Set();
    const ok = (n) => fits(n, r) && !S.used.has(n) && !seen.has(n) && seen.add(n);
    let out = (r.fam || []).filter((w) => ok(w.n)).map((w) => w.d);
    // Mejor las que acaban exactamente igual, tilde incluida (librería → panadería, no noria)
    const same = out.filter((d) => d.slice(-r.rhyme) === r.endD);
    if (same.length) out = same;
    // Y mejor las que no le hayan salido ya hoy
    const before = seenToday();
    const fresh = out.filter((d) => !before.has(norm(d)));
    if (fresh.length) out = fresh;
    if (!out.length && dict) {
      const found = [];
      for (let i = 0; i < dict.n && found.length < 300; i++) {
        const w = dictWord(i);
        if (w.length >= 4 && w.length <= 8 && ok(w)) found.push(w);
      }
      out = shuffle(found).slice(0, 2);
    }
    // Comprobación final: nunca enseñar algo que no cumpla todas las reglas de la ronda
    const shown = shuffle(out).filter((d) => fits(norm(d), r)).slice(0, 3);
    markSeen(shown);
    return shown;
  }

  /* ================= Audio ================= */
  let AC = null;
  const tone = (freq, dur, type = 'sine', vol = 0.12, when = 0) => {
    if (store.muted) return;
    try {
      AC = AC || new (window.AudioContext || window.webkitAudioContext)();
      const t = AC.currentTime + when;
      const o = AC.createOscillator();
      const g = AC.createGain();
      o.type = type;
      o.frequency.setValueAtTime(freq, t);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(vol, t + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g).connect(AC.destination);
      o.start(t);
      o.stop(t + dur + 0.03);
    } catch { /* sin audio */ }
  };
  const sfx = {
    ok: () => { tone(660, 0.14, 'triangle', 0.14); tone(990, 0.22, 'triangle', 0.11, 0.07); },
    nope: () => tone(150, 0.12, 'square', 0.04),
    tick: () => tone(1250, 0.05, 'square', 0.025),
    timeout: () => { tone(320, 0.22, 'sawtooth', 0.05); tone(210, 0.35, 'sawtooth', 0.05, 0.13); },
    win: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.28, 'triangle', 0.12, i * 0.09)),
  };

  const ICON_ON = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 5 6 9H3v6h3l5 4z"/><path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13"/></svg>';
  const ICON_OFF = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 5 6 9H3v6h3l5 4z"/><path d="m22 9-6 6M16 9l6 6"/></svg>';

  /* ================= DOM ================= */
  const input = $('#answer');
  const wrap = $('#answerWrap');
  const mirror = $('#mirror');
  const wordEl = $('#word');
  const bar = $('#bar');
  const timerEl = $('#timer');
  const feedback = $('#feedback');
  const ghost = $('#ghost');
  const spot = $('#spot');
  const modalEl = $('#modal');
  const card = $('#card');

  const show = (id) => document.querySelectorAll('.screen').forEach((s) => s.classList.toggle('active', s.id === id));

  /* ================= Home ================= */
  function renderHome() {
    const total = LEVELS.length;
    const next = Math.min(store.unlocked, total);
    $('#play').textContent = store.unlocked > total ? 'Jugar otra vez' : `Jugar · Nivel ${next}`;
    const done = store.daily && store.daily.date === dayKey();
    $('#daily').textContent = done ? 'Reto diario ✓' : 'Reto diario';
    $('#mute').innerHTML = store.muted ? ICON_OFF : ICON_ON;
    $('#who').innerHTML = store.name
      ? `Hola, <b>${esc(store.name)}</b> <span class="edit">cambiar</span>`
      : 'Juego de rimas';
    $('#who').classList.toggle('named', !!store.name);

    const ol = $('#levels');
    ol.innerHTML = '';
    LEVELS.forEach((L, i) => {
      const n = i + 1;
      const locked = n > store.unlocked;
      const best = store.best[n];
      const li = document.createElement('li');
      li.className = locked ? 'locked' : best != null ? 'done' : n === next ? 'next' : '';
      li.innerHTML = `
        <span class="num">${String(n).padStart(2, '0')}</span>
        <div><div class="name">${L.name}</div><div class="desc">${L.desc}</div></div>
        <span class="meta">${locked ? '🔒' : best != null ? `${fmt(best)} pts` : 'Nuevo'}</span>`;
      if (!locked) li.addEventListener('click', () => withName(() => openIntro(i)));
      ol.append(li);
    });
    ghost.textContent = '';
  }

  /* ================= Modal ================= */
  let modalOpenedAt = 0;
  function openModal(html, actions, cls = '') {
    card.className = 'card ' + cls;
    card.innerHTML = html + '<div class="actions"></div>';
    const box = card.querySelector('.actions');
    actions.forEach(([label, fn, primary]) => {
      const b = document.createElement('button');
      b.className = `btn ${primary ? 'primary' : 'ghost-btn'}`;
      b.textContent = label;
      b.addEventListener('click', () => fn(b));
      box.append(b);
    });
    input.blur();
    modalEl.hidden = false;
    modalOpenedAt = performance.now();
  }
  const closeModal = () => { modalEl.hidden = true; };

  /* ================= Nombre ================= */
  // Pide el nombre la primera vez y luego sigue con `next`.
  function withName(next) {
    if (store.name) return next();
    askName(next);
  }

  function askName(next, changing = false) {
    openModal(
      `<div class="kicker">${changing ? 'Cambiar nombre' : 'Antes de empezar'}</div>
       <h2>¿Cómo te <em>llamas</em>?</h2>
       <p>Es el nombre que saldrá en la clasificación.</p>
       <input id="nameInput" class="name-input" maxlength="16" autocomplete="nickname" spellcheck="false"
              placeholder="Tu nombre o apodo" value="${esc(store.name || '')}" />
       <p id="nameError" class="name-error"></p>`,
      [
        [changing ? 'Guardar' : 'Empezar', (b) => saveName(b, next), true],
        ...(changing ? [['Cancelar', () => { closeModal(); renderHome(); }]] : []),
      ],
    );
    const field = $('#nameInput');
    setTimeout(() => field.focus(), 30);
    field.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); card.querySelector('.btn.primary').click(); }
    });
  }

  async function saveName(btn, next) {
    const field = $('#nameInput');
    const err = $('#nameError');
    const name = field.value.trim().replace(/\s+/g, ' ');
    if (name.length < 2) { err.textContent = 'Escribe al menos 2 caracteres'; return; }
    btn.disabled = true;
    btn.textContent = 'Guardando…';
    const res = await registerName(name);
    btn.disabled = false;
    if (res.status === 0) {
      // Sin servidor (por ejemplo en local): se guarda en el navegador y se registra más tarde
      store.name = name;
    } else if (!res.ok) {
      btn.textContent = 'Guardar';
      err.textContent = (res.data && res.data.error) || 'No se pudo guardar el nombre';
      restart(field, 'shake');
      return;
    } else {
      store.name = res.data.name;
    }
    save();
    closeModal();
    renderHome();
    if (next) next();
  }

  /* ================= Intro de nivel ================= */
  function openIntro(i) {
    const L = LEVELS[i];
    openModal(
      `<div class="kicker">Nivel ${i + 1} de ${LEVELS.length}</div>
       <h2>${L.name}</h2>
       <p>${L.intro}</p>
       <div class="example">${L.example}</div>
       <div class="facts">${ROUNDS} rondas · ${LIVES} vidas · ${C.timeOf(i) / 1000} segundos</div>`,
      [
        ['¡Vamos!', () => beginLevel(i), true],
        ['Volver', () => { closeModal(); goHome(); }],
      ],
    );
    card.insertAdjacentHTML('beforeend', '<div class="hint">o pulsa <span class="key">Enter</span></div>');
  }

  /* ================= Estado de partida ================= */
  let S = null;
  const later = (fn, ms) => { const id = setTimeout(fn, ms); S.timers.push(id); };
  const stopAll = () => {
    hideSpot();
    if (!S) return;
    cancelAnimationFrame(S.raf);
    S.timers.forEach(clearTimeout);
  };

  function beginLevel(i) {
    closeModal();
    stopAll();
    S = {
      mode: 'level', i, cfg: LEVELS[i], total: ROUNDS, time: C.timeOf(i),
      round: 0, lives: LIVES, score: 0, streak: 0,
      used: new Set(), famsUsed: new Set(), rng: Math.random,
      prev: null, trail: [], timers: [], raf: 0, phase: 'wait', marks: [], events: [],
    };
    enterGame();
  }

  function beginDaily() {
    const today = dayKey();
    if (store.daily && store.daily.date === today) return showDailyResult();
    closeModal();
    stopAll();
    const plan = C.dailyPlan(today);
    plan.forEach((r) => { r.levelName = LEVELS[r.level].name; });
    S = {
      mode: 'daily', date: today, plan, total: plan.length, time: TIME,
      round: 0, score: 0, streak: 0, used: new Set(), famsUsed: new Set(),
      results: [], times: [], answers: [], trail: [], timers: [], raf: 0, phase: 'wait', marks: [],
    };
    enterGame();
  }

  function enterGame() {
    show('game');
    input.value = '';
    input.focus();
    $('#hudLevel').textContent = S.mode === 'daily' ? `Reto · ${dayLabel()}` : `Nivel ${S.i + 1}`;
    $('#hudName').textContent = S.mode === 'daily' ? '' : S.cfg.name;
    $('#lives').style.display = S.mode === 'daily' ? 'none' : '';
    renderHud();
    if (!dict) {
      wordEl.className = 'word loading';
      wordEl.textContent = 'Cargando diccionario…';
      dictReady.then(() => { if (S && S.phase === 'wait') nextRound(); });
    } else {
      nextRound();
    }
  }

  function renderHud() {
    $('#score').textContent = fmt(S.score);
    $('#dots').innerHTML = Array.from({ length: S.total }, (_, k) => {
      const m = S.marks[k];
      return `<i class="${m === true ? 'on' : m === false ? 'miss' : k === S.round ? 'now' : ''}"></i>`;
    }).join('');
    if (S.mode === 'level') {
      $('#lives').innerHTML = Array.from({ length: LIVES }, (_, k) => `<i class="${k < S.lives ? '' : 'off'}"></i>`).join('');
    }
  }

  function nextRound() {
    const r = S.mode === 'daily'
      ? S.plan[S.round]
      : makeRound(S.cfg, { rng: S.rng, used: S.used, famsUsed: S.famsUsed, prev: S.cfg.chain ? S.prev : null, avoid: seenToday() });
    S.r = r;
    S.famsUsed.add(r.fam);
    S.used.add(r.seedN);
    markSeen([r.seedN]);
    S.reveal = S.mode === 'level' ? C.revealOf(S.cfg, S.events.length) : REVEAL;
    if (S.mode === 'daily') $('#hudName').textContent = r.levelName;

    const chars = [...r.seedD];
    wordEl.className = 'word' + (chars.length > 9 ? ' long' : '');
    wordEl.innerHTML = chars
      .map((c, k) => `<span class="ch${k >= chars.length - r.rhyme ? ' rh' : ''}" style="animation-delay:${k * 35}ms">${esc(c)}</span>`)
      .join('');

    ghost.classList.add('out');
    setTimeout(() => { ghost.textContent = '-' + r.endD; ghost.classList.remove('out'); }, 180);

    $('#trail').innerHTML = S.trail.length ? S.trail.map((w) => `<span>${esc(w)}</span>`).join(' → ') + ' →' : '';

    // Las reglas extra (inicial, letras, letra prohibida) se marcan como "clave"; si no hay, la clave es la rima
    const extra = !!(r.start || r.minLen || r.ban);
    const chip = (k, html, key) => `<span class="chip${key ? ' clave' : ''}" data-k="${k}"${key ? ' data-clave="1"' : ''}>${html}</span>`;
    const chips = [chip('end', `Acaba en <b>-${esc(r.endD)}</b>`, !extra)];
    if (r.start) chips.push(chip('start', `Empieza por <b>${r.start.toUpperCase()}</b>`, true));
    if (r.minLen) chips.push(chip('len', `<b>${r.minLen}+</b> letras`, true));
    if (r.ban) chips.push(chip('ban', `Sin la <b>${r.ban.toUpperCase()}</b>`, true));
    $('#rules').innerHTML = chips.join('');

    // La regla clave, en grande y con el fondo oscurecido, durante la pausa
    const big = [];
    if (!extra) big.push(`Acaba en <b>-${esc(r.endD)}</b>`);
    if (r.start) big.push(`Empieza por <b>${r.start.toUpperCase()}</b>`);
    if (r.minLen) big.push(`<b>${r.minLen}+</b> letras`);
    if (r.ban) big.push(`Sin la <b>${r.ban.toUpperCase()}</b>`);
    spot.innerHTML = `<div class="spot-in">
        <div class="spot-kicker">${extra ? '¡Ojo a la regla!' : 'Prepárate…'}</div>
        ${big.map((h) => `<div class="spot-chip">${h}</div>`).join('')}
        ${extra ? `<div class="spot-sub">y que acabe en <b>-${esc(r.endD)}</b></div>` : ''}
        <div class="spot-bar"><i></i></div>
      </div>`;
    input.value = '';
    wrap.classList.remove('win', 'shake');
    S.hint = S.round === 0 && (S.mode === 'daily' || S.lives === LIVES)
      ? '<span class="hint">Escribe y se valida sola · <span class="key">Enter</span> para ver qué falla</span>' : '';
    timerEl.classList.remove('danger');
    renderHud();
    S.shownAt = performance.now();
    S.t0 = S.shownAt + S.reveal;
    S.lastTick = null;

    if (S.reveal) {
      // Pausa de lectura: el contador no corre y no se puede escribir; la regla se ve en grande
      spot.style.setProperty('--d', S.reveal + 'ms');
      spot.hidden = false;
      restart(spot, 'on');
      feedback.className = 'feedback ready';
      feedback.textContent = extra ? '¡Ojo a la regla!' : 'Prepárate…';
      timerEl.classList.add('charge');
      bar.style.transform = 'scaleX(0)';
      S.phase = 'ready';
      $('#stage').classList.add('ready');
      renderMirror();
    } else {
      // Sin pausa (Cadena después de la primera palabra): el contador arranca ya
      bar.style.transform = 'scaleX(1)';
      go(true);
    }
    cancelAnimationFrame(S.raf);
    S.raf = requestAnimationFrame(loop);
    input.focus();
  }

  function hideSpot() {
    spot.classList.remove('on');
    spot.hidden = true;
  }

  function go(silent) {
    hideSpot();
    S.phase = 'play';
    $('#stage').classList.remove('ready');
    timerEl.classList.remove('charge');
    feedback.className = 'feedback';
    feedback.innerHTML = S.hint;
    renderMirror();
    if (!silent) sfx.tick();
  }

  function loop(now) {
    if (!S || (S.phase !== 'play' && S.phase !== 'ready')) return;
    if (S.phase === 'ready') {
      if (now < S.t0) {
        bar.style.transform = `scaleX(${Math.min(1, (now - S.shownAt) / S.reveal)})`;
        S.raf = requestAnimationFrame(loop);
        return;
      }
      go();
    }
    const left = S.time - Math.max(0, now - S.t0);
    bar.style.transform = `scaleX(${Math.max(0, Math.min(1, left / S.time))})`;
    timerEl.classList.toggle('danger', left < 1500);
    const sec = Math.ceil(left / 1000);
    if (left > 0 && left < 3000 && sec !== S.lastTick) { S.lastTick = sec; sfx.tick(); }
    if (left <= 0) return timeout();
    S.raf = requestAnimationFrame(loop);
  }

  /* ================= Input ================= */
  function renderMirror() {
    const raw = input.value;
    if (!raw) {
      mirror.className = 'mirror';
      const ph = S && S.phase === 'ready' ? 'lee la regla…' : 'escribe…';
      mirror.innerHTML = `<span class="caret"></span><span class="ph">${ph}</span>`;
      return;
    }
    const k = S && S.r ? S.r.rhyme : 0;
    const n = norm(raw);
    let html = esc(raw);
    if (S && S.r && n.length > k && n.endsWith(S.r.end) && raw.length >= k) {
      html = esc(raw.slice(0, -k)) + `<span class="rh">${esc(raw.slice(-k))}</span>`;
    }
    mirror.className = 'mirror' + (raw.length > 11 ? ' long' : '');
    mirror.innerHTML = `<span class="txt">${html}</span><span class="caret"></span>`;
  }

  function updateChips() {
    const n = norm(input.value.trim());
    const r = S.r;
    document.querySelectorAll('#rules .chip').forEach((c) => {
      let st = '';
      if (n) {
        switch (c.dataset.k) {
          case 'end': st = n.length > r.rhyme && n.endsWith(r.end) ? 'ok' : ''; break;
          case 'start': st = n[0] === r.start ? 'ok' : 'bad'; break;
          case 'len': st = n.length >= r.minLen ? 'ok' : ''; break;
          case 'ban': st = n.includes(r.ban) ? 'bad' : 'ok'; break;
        }
      }
      c.className = 'chip' + (st ? ' ' + st : c.dataset.clave ? ' clave' : '');
    });
  }

  function check(raw) {
    const r = S.r;
    const n = norm(raw.trim());
    if (!n) return { ok: false, why: '' };
    if (!/^[a-zñ]+$/.test(n)) return { ok: false, why: 'Solo letras, sin espacios' };
    if (n === r.seedN) return { ok: false, why: 'Esa es la misma palabra 😏' };
    if (S.used.has(n)) return { ok: false, why: 'Esa ya ha salido' };
    if (n.length <= r.rhyme || !n.endsWith(r.end)) return { ok: false, why: `Tiene que acabar en -${r.endD}` };
    if (r.start && n[0] !== r.start) return { ok: false, why: `Tiene que empezar por ${r.start.toUpperCase()}` };
    if (r.minLen && n.length < r.minLen) return { ok: false, why: `Mínimo ${r.minLen} letras (llevas ${n.length})` };
    if (r.ban && n.includes(r.ban)) return { ok: false, why: `No puede llevar la ${r.ban.toUpperCase()}` };
    if (!inDict(n)) return { ok: false, why: 'Esa palabra no está en el diccionario' };
    return { ok: true, n };
  }

  input.addEventListener('input', () => {
    if (!S || S.phase !== 'play') { input.value = ''; return; }
    renderMirror();
    updateChips();
    if (feedback.classList.contains('bad')) { feedback.className = 'feedback'; feedback.textContent = ''; }
    const res = check(input.value);
    if (res.ok) accept(res.n, input.value.trim());
  });

  input.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter') return;
    e.preventDefault();
    if (!S || S.phase !== 'play') return;
    const res = check(input.value);
    if (res.ok) return accept(res.n, input.value.trim());
    if (res.why) {
      feedback.className = 'feedback bad';
      feedback.textContent = res.why;
      restart(wrap, 'shake');
      sfx.nope();
    }
  });

  input.addEventListener('focus', () => wrap.classList.add('focus'));
  input.addEventListener('blur', () => wrap.classList.remove('focus'));
  $('#stage').addEventListener('pointerup', () => { if (S && (S.phase === 'play' || S.phase === 'ready')) input.focus(); });

  /* ================= Resultados de cada ronda ================= */
  // Lo que se manda al servidor para que pueda comprobar la partida
  const roundInfo = (r) => {
    const o = { seed: r.seedD };
    if (r.start) o.start = r.start;
    if (r.minLen) o.minLen = r.minLen;
    if (r.ban) o.ban = r.ban;
    return o;
  };

  function accept(n, raw) {
    S.phase = 'done';
    cancelAnimationFrame(S.raf);
    const shown = Math.round(performance.now() - S.shownAt);
    S.used.add(n);
    S.streak++;
    const { pts, mult } = C.points(shown, S.time, S.streak, S.reveal);
    S.score += pts;
    S.marks[S.round] = true;
    if (S.mode === 'daily') {
      S.results.push(true);
      S.times.push(Math.max(0, shown - REVEAL));
      S.answers.push({ w: raw, t: shown });
    } else {
      S.events.push({ ...roundInfo(S.r), w: raw, t: shown });
    }

    sfx.ok();
    restart($('#flash'), 'good');
    wordEl.classList.add('win');
    wrap.classList.add('win');
    const pop = $('#pop');
    pop.textContent = `+${pts}`;
    restart(pop, 'go');
    feedback.className = 'feedback good';
    feedback.textContent = PRAISE[Math.floor(Math.random() * PRAISE.length)] + (mult > 1 ? ` · racha x${mult}` : '');

    if (S.mode === 'level' && S.cfg.chain) {
      S.trail.push(S.r.seedD);
      S.prev = { d: raw.toLowerCase(), n };
    }
    S.round++;
    renderHud();
    later(() => (S.round >= S.total ? finish() : nextRound()), 950);
  }

  function timeout() {
    S.phase = 'done';
    S.streak = 0;
    bar.style.transform = 'scaleX(0)';
    sfx.timeout();
    restart($('#flash'), 'bad');
    restart($('#stage'), 'shake');
    const ex = examples(S.r);
    feedback.className = 'feedback bad';
    feedback.innerHTML = '¡Tiempo!' + (ex.length ? `<span class="ex">Valía: ${ex.map((w) => `<b>${esc(w)}</b>`).join(' · ')}</span>` : '');

    if (S.mode === 'daily') {
      S.results.push(false);
      S.answers.push(null);
      S.marks[S.round] = false;
      S.round++;
      renderHud();
      later(() => (S.round >= S.total ? finish() : nextRound()), 2000);
      return;
    }
    S.events.push({ ...roundInfo(S.r), w: null });
    S.lives--;
    renderHud();
    if (S.lives <= 0) later(gameOver, 1900);
    else later(nextRound, 2100); // misma ronda, palabra nueva (en Cadena se mantiene la palabra)
  }

  /* ================= Final de nivel ================= */
  function finish() {
    S.phase = 'over';
    if (S.mode === 'daily') return finishDaily();
    sfx.win();
    const n = S.i + 1;
    const prevBest = store.best[n];
    const record = prevBest == null || S.score > prevBest;
    store.best[n] = Math.max(prevBest || 0, S.score);
    store.unlocked = Math.max(store.unlocked, n + 1);
    save();

    const stats = `<div class="stats">
        <div><b>${fmt(S.score)}</b><span>Puntos</span></div>
        <div><b>${S.lives}/${LIVES}</b><span>Vidas</span></div>
        <div><b>${fmt(store.best[n])}</b><span>${record ? 'Récord ✦' : 'Récord'}</span></div>
      </div>
      <p class="rank-line" id="rankLine">Guardando en la clasificación…</p>`;

    if (n === LEVELS.length) {
      openModal(
        `<div class="kicker">Nivel ${n} superado</div><h2>¡Eres un <em>rimazo</em>!</h2>
         <p>Te has pasado todos los niveles. Vuelve mañana al reto diario o mejora tus récords.</p>${stats}`,
        [['Reto diario', beginDaily, true], ['Clasificación', () => openBoard('global')], ['Menú', goHome]],
      );
    } else {
      openModal(
        `<div class="kicker">Nivel ${n} superado</div><h2>¡Bien <em>rimado</em>!</h2>${stats}`,
        [
          [`Siguiente: ${LEVELS[n].name}`, () => openIntro(n), true],
          ['Repetir nivel', () => beginLevel(S.i)],
          ['Clasificación', () => openBoard('global')],
          ['Menú', goHome],
        ],
      );
    }

    submit('level', { level: S.i, events: S.events }).then((res) => {
      const line = $('#rankLine');
      if (!line) return;
      if (res.ok && res.data.me) {
        line.innerHTML = `Vas <b>${res.data.me.rank}º de ${fmt(res.data.count)}</b> en la clasificación general`;
      } else if (res.status === 0) {
        line.textContent = 'La clasificación funciona en la web publicada.';
      } else {
        line.textContent = 'No se pudo guardar en la clasificación.';
      }
    });
  }

  function gameOver() {
    S.phase = 'over';
    openModal(
      `<div class="kicker">Nivel ${S.i + 1} · ${S.cfg.name}</div>
       <h2>Sin <em class="red">vidas</em></h2>
       <p>Te quedaste en la ronda ${S.round + 1} de ${ROUNDS}. A la próxima sale.</p>
       <div class="stats"><div><b>${fmt(S.score)}</b><span>Puntos</span></div></div>`,
      [['Reintentar', () => beginLevel(S.i), true], ['Menú', goHome]],
    );
  }

  /* ================= Reto diario ================= */
  function finishDaily() {
    const ok = S.results.filter(Boolean).length;
    const avg = S.times.length ? S.times.reduce((a, b) => a + b, 0) / S.times.length : null;
    store.daily = { date: S.date, results: S.results, avg, score: S.score, answers: S.answers, sent: false };
    save();
    ok >= 3 ? sfx.win() : sfx.timeout();
    showDailyResult();
  }

  let sendingDaily = false;
  async function sendDaily() {
    const d = store.daily;
    if (!d || d.sent || !d.answers || sendingDaily) return;
    sendingDaily = true;
    const res = await submit('daily', { date: d.date, answers: d.answers });
    sendingDaily = false;
    if (res.ok) {
      d.sent = true;
      d.rank = res.data.me ? res.data.me.rank : null;
      d.count = res.data.count;
      save();
    }
    const line = $('#dailyRank');
    if (line) line.innerHTML = dailyRankText(res.status);
  }

  function dailyRankText(status) {
    const d = store.daily;
    if (d.sent && d.rank) return `Has quedado <b>${d.rank}º de ${fmt(d.count)}</b> hoy`;
    if (status === 0) return 'La clasificación funciona en la web publicada.';
    if (status) return 'No se pudo guardar en la clasificación.';
    return 'Guardando en la clasificación…';
  }

  function showDailyResult() {
    const d = store.daily;
    const ok = d.results.filter(Boolean).length;
    const squares = d.results.map((x) => (x ? '🟩' : '🟥')).join('');
    const avgTxt = d.avg != null ? secs(d.avg) : '—';
    openModal(
      `<div class="kicker">Reto del ${dayLabel()}</div>
       <h2><em>${ok}</em>/${d.results.length}</h2>
       <div class="squares">${squares}</div>
       <div class="stats"><div><b>${avgTxt}</b><span>Media</span></div><div><b>${fmt(d.score)}</b><span>Puntos</span></div></div>
       <p class="rank-line" id="dailyRank">${dailyRankText(d.sent ? 200 : null)}</p>`,
      [
        ['Compartir resultado', (b) => share(squares, ok, d.results.length, avgTxt, d.rank, b), true],
        ['Ver clasificación', () => openBoard('daily')],
        ['Menú', goHome],
      ],
    );
    if (!d.sent) sendDaily(); // también reintenta si la otra vez no hubo conexión
  }

  function share(squares, ok, total, avgTxt, rank, btn) {
    const url = location.protocol.startsWith('http') ? `\n${location.origin}${location.pathname}` : '';
    const pos = rank ? ` · ${rank}º del día` : '';
    const text = `Rimazo · Reto del ${dayLabel()}\n${squares} ${ok}/${total} · ${avgTxt}${pos}${url}`;
    const mobile = matchMedia('(pointer: coarse)').matches;
    if (mobile && navigator.share) {
      navigator.share({ text }).catch(() => {});
      return;
    }
    navigator.clipboard.writeText(text).then(
      () => { btn.textContent = '¡Copiado! Pégalo donde quieras'; },
      () => { btn.textContent = 'No se pudo copiar'; },
    );
  }

  /* ================= Clasificación ================= */
  let boardTab = 'daily';
  let boardData = null;

  async function openBoard(tab = boardTab) {
    boardTab = tab;
    stopAll();
    openModal(
      `<div class="kicker">Clasificación</div>
       <div class="tabs" role="tablist">
         <button class="tab" data-tab="daily" role="tab">Hoy</button>
         <button class="tab" data-tab="global" role="tab">General</button>
       </div>
       <div id="boardBody" class="board"><p class="board-empty">Cargando…</p></div>`,
      [['Cerrar', goHome, true]],
      'wide',
    );
    card.querySelectorAll('.tab').forEach((t) =>
      t.addEventListener('click', () => { boardTab = t.dataset.tab; renderBoard(); }));
    renderBoard();
    const res = await api(`board?date=${dayKey()}&pid=${encodeURIComponent(store.pid)}`);
    boardData = res.ok ? res.data : { error: res.status === 0 ? 'offline' : 'error' };
    renderBoard();
  }

  function renderBoard() {
    card.querySelectorAll('.tab').forEach((t) => t.classList.toggle('on', t.dataset.tab === boardTab));
    const body = $('#boardBody');
    if (!body) return;
    if (!boardData) { body.innerHTML = '<p class="board-empty">Cargando…</p>'; return; }
    if (boardData.error) {
      body.innerHTML = `<p class="board-empty">${boardData.error === 'offline'
        ? 'La clasificación funciona en la web publicada.'
        : 'No se pudo cargar la clasificación. Inténtalo en un rato.'}</p>`;
      return;
    }
    const b = boardData[boardTab];
    if (!b.count) {
      body.innerHTML = `<p class="board-empty">${boardTab === 'daily'
        ? 'Todavía no ha jugado nadie el reto de hoy.<br><b>¡Sé el primero!</b>'
        : 'Todavía no hay nadie en la general.<br><b>Pásate un nivel y estrénala.</b>'}</p>`;
      return;
    }
    const value = (r) => boardTab === 'daily'
      ? `<b>${r.ok}/5</b><small>${r.ok ? secs(r.avg) : '—'}</small>`
      : `<b>${fmt(r.total)}</b><small>${r.levels}/7 niveles</small>`;
    const row = (r) => `<li class="${r.you ? 'you' : ''}${r.rank <= 3 ? ' podium' : ''}">
        <span class="pos">${r.rank <= 3 ? ['🥇', '🥈', '🥉'][r.rank - 1] : r.rank}</span>
        <span class="who">${esc(r.name)}${r.you ? ' <em>tú</em>' : ''}</span>
        <span class="val">${value(r)}</span></li>`;
    let html = `<ol class="board-list">${b.top.map(row).join('')}</ol>`;
    if (b.me && !b.top.some((r) => r.you)) html += `<div class="board-gap">···</div><ol class="board-list">${row(b.me)}</ol>`;
    html += `<p class="board-count">${fmt(b.count)} ${b.count === 1 ? 'jugador' : 'jugadores'}${boardTab === 'daily' ? ' hoy' : ''}</p>`;
    body.innerHTML = html;
  }

  function goHome() {
    stopAll();
    S = null;
    closeModal();
    renderHome();
    show('home');
  }

  /* ================= Eventos globales ================= */
  $('#play').addEventListener('click', () => withName(() => openIntro(Math.min(store.unlocked, LEVELS.length) - 1)));
  $('#daily').addEventListener('click', () => withName(beginDaily));
  $('#board').addEventListener('click', () => openBoard('daily'));
  $('#who').addEventListener('click', () => { if (store.name) askName(null, true); });
  $('#quit').addEventListener('click', goHome);
  $('#mute').addEventListener('click', () => {
    store.muted = !store.muted;
    save();
    $('#mute').innerHTML = store.muted ? ICON_OFF : ICON_ON;
  });

  document.addEventListener('keydown', (e) => {
    if (!modalEl.hidden) {
      if (e.key === 'Enter' && performance.now() - modalOpenedAt > 400 && e.target.id !== 'nameInput') {
        e.preventDefault();
        const b = card.querySelector('.btn.primary');
        if (b) b.click();
      } else if (e.key === 'Escape') {
        goHome();
      }
      return;
    }
    if (!S) return;
    if (e.key === 'Escape') return goHome();
    if ((S.phase === 'play' || S.phase === 'ready') && document.activeElement !== input && e.key.length === 1 && !e.ctrlKey && !e.metaKey) {
      input.focus();
    }
  });

  renderHome();
  // Si un reto diario no llegó a enviarse (sin conexión), se reintenta en silencio
  if (store.daily && !store.daily.sent && store.daily.answers) sendDaily();
})();
