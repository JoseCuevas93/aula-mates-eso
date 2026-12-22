(() => {
  'use strict';

  // --- SYNTH AUDIO ---
  const SFX = {
    enabled: true,
    ctx: null,
    init() {
      if (!this.ctx && (window.AudioContext || window.webkitAudioContext)) {
        this.ctx = new (window.AudioContext || window.webkitAudioContext)();
      }
    },
    tone(freq, dur = 0.1, type = 'sine', vol = 0.07, delay = 0) {
      if (!this.enabled) return;
      try {
        this.init();
        if (!this.ctx) return;
        if (this.ctx.state === 'suspended') this.ctx.resume();
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = type;
        osc.frequency.setValueAtTime(freq, this.ctx.currentTime + delay);
        gain.gain.setValueAtTime(vol, this.ctx.currentTime + delay);
        gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + delay + dur);
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(this.ctx.currentTime + delay);
        osc.stop(this.ctx.currentTime + delay + dur);
      } catch (_) {}
    },
    click() { this.tone(520, 0.05, 'triangle', 0.06); },
    good() { this.tone(523, 0.08, 'triangle', 0.07, 0); this.tone(659, 0.09, 'triangle', 0.07, 0.07); this.tone(784, 0.14, 'triangle', 0.07, 0.14); },
    bad() { this.tone(240, 0.14, 'sawtooth', 0.05, 0); this.tone(185, 0.18, 'sawtooth', 0.05, 0.12); }
  };

  // --- LINEAR DAILY STOPS (No route choices — straight from stop to stop!) ---
  const STOPS = [
    {
      loc: 'kiosco', icon: '🏪', label: 'Kiosco', time: 'morning', clock: '08:15', phase: 'Mañana',
      title: 'Parada 1: El Kiosco', sub: '2 pruebas rápidas de cálculo real',
      badge: '🏪 2 pruebas', color: '#e11d48',
      path: [{ x: 178, y: 465 }, { x: 350, y: 465 }, { x: 350, y: 380 }, { x: 545, y: 380 }, { x: 545, y: 175 }]
    },
    {
      loc: 'insti', icon: '🏫', label: 'Insti', time: 'midday', clock: '11:30', phase: 'Recreo',
      title: 'Parada 2: El Insti', sub: '2 pruebas: gráfico trucado + lógica',
      badge: '🏫 2 pruebas', color: '#4f46e5',
      path: [{ x: 545, y: 175 }, { x: 735, y: 175 }, { x: 912, y: 175 }]
    },
    {
      loc: 'bus', icon: '🚌', label: 'Bus', time: 'afternoon', clock: '16:30', phase: 'Tarde',
      title: 'Parada 3: Parada de Bus', sub: '2 pruebas: tarifas y reloj',
      badge: '🚌 2 pruebas', color: '#0284c7',
      path: [{ x: 912, y: 175 }, { x: 735, y: 175 }, { x: 735, y: 252 }, { x: 350, y: 252 }, { x: 350, y: 155 }, { x: 178, y: 155 }]
    },
    {
      loc: 'super', icon: '🛒', label: 'Súper', time: 'afternoon', clock: '17:30', phase: 'Tarde',
      title: 'Parada 4: El Súper', sub: '2 pruebas: descuentos y precio real',
      badge: '🛒 2 pruebas', color: '#059669',
      path: [{ x: 178, y: 155 }, { x: 350, y: 155 }, { x: 350, y: 252 }, { x: 735, y: 252 }, { x: 735, y: 474 }, { x: 912, y: 474 }]
    },
    {
      loc: 'plaza', icon: '🌳', label: 'Plaza', time: 'afternoon', clock: '18:30', phase: 'Tarde',
      title: 'Parada 5: La Plaza', sub: '2 pruebas: pensamiento crítico y filtro lógico',
      badge: '🌳 2 pruebas', color: '#d97706',
      path: [{ x: 912, y: 474 }, { x: 735, y: 474 }, { x: 735, y: 380 }, { x: 545, y: 380 }]
    },
    {
      loc: 'home', icon: '🏠', label: 'Casa', time: 'night', clock: '20:30', phase: 'Noche',
      title: 'Parada final: Tu Casa', sub: 'Comprobar recuperación y cerrar el día',
      badge: '🏠 Fin del día', color: '#6366f1',
      path: [{ x: 545, y: 380 }, { x: 350, y: 380 }, { x: 350, y: 465 }, { x: 178, y: 465 }]
    }
  ];

  // --- RECOVERY EXERCISES BANK (Matched by failed category!) ---
  const RECOVERY_BANK = {
    mates: [
      {
        tag: 'RECUPERACIÓN · CÁLCULO',
        q: 'Cuesta 6,40 € y pagas con un billete de 10,00 €. ¿Cuánto te devuelven?',
        opts: [
          { label: '3,60 €', ok: true },
          { label: '3,40 €', ok: false },
          { label: '4,60 €', ok: false }
        ],
        hint: 'Suma desde 6,40 hasta 7,00 (0,60 €) y luego hasta 10,00 (+3 €) → 3,60 €.'
      },
      {
        tag: 'RECUPERACIÓN · PORCENTAJE',
        q: 'Una camiseta cuesta 20,00 € y tiene un 25% de descuento. ¿Cuánto pagas?',
        opts: [
          { label: '15,00 €', ok: true },
          { label: '16,00 €', ok: false },
          { label: '17,50 €', ok: false }
        ],
        hint: 'El 25% es la cuarta parte: 20 ÷ 4 = 5 € de descuento → 20 − 5 = 15 €.'
      },
      {
        tag: 'RECUPERACIÓN · PRECIO / PESO',
        q: '¿Qué café sale más barato por kilo?',
        opts: [
          { label: '250g a 2,00 €', ok: true },
          { label: '500g a 4,40 €', ok: false }
        ],
        hint: 'Si 250g cuestan 2,00 €, entonces 500g salen a 4,00 € (más barato que 4,40 €).'
      },
      {
        tag: 'RECUPERACIÓN · RELOJ',
        q: 'Una peli empieza a las 18:20 y dura 55 minutos. ¿A qué hora acaba?',
        opts: [
          { label: '19:15', ok: true },
          { label: '19:05', ok: false },
          { label: '19:25', ok: false }
        ],
        hint: '18:20 + 40 min = 19:00; quedan 15 min → 19:15.'
      },
      {
        tag: 'RECUPERACIÓN · PACKS',
        q: '¿Qué cuesta menos: 3 latas sueltas a 0,90 € o un Pack de 3 a 2,95 €?',
        opts: [
          { label: '3 sueltas (2,70 €)', ok: true },
          { label: 'Pack de 3 (2,95 €)', ok: false }
        ],
        hint: '3 × 0,90 € = 2,70 €, que es 0,25 € menos que el pack.'
      }
    ],
    critico: [
      {
        tag: 'RECUPERACIÓN · PENSAMIENTO CRÍTICO',
        q: '"Encuesta: 3 de mis 4 amigos votan al equipo A → ¡75% seguro que gana!" ¿Cuál es el fallo?',
        opts: [
          { label: 'Muestra demasiado pequeña (solo 4 personas)', ok: true },
          { label: 'El porcentaje está mal calculado', ok: false },
          { label: 'Ninguno, 75% es mucho', ok: false }
        ],
        hint: '3 de 4 sí es 75%, pero preguntar solo a 4 amigos no representa nada.'
      },
      {
        tag: 'RECUPERACIÓN · PENSAMIENTO CRÍTICO',
        q: '"Lo compra muchísima gente, así que seguro que es el mejor producto." ¿Por qué falla?',
        opts: [
          { label: 'Que sea popular no demuestra que sea el mejor', ok: true },
          { label: 'Porque es caro', ok: false },
          { label: 'Es totalmente lógico', ok: false }
        ],
        hint: 'Es la falacia de popularidad: algo puede venderse mucho solo por moda o publicidad.'
      },
      {
        tag: 'RECUPERACIÓN · PROBABILIDAD',
        q: 'Ruleta: pagas 1 € por jugar. 1 de cada 10 veces ganas 5 €. ¿Compensa?',
        opts: [
          { label: 'No (valor medio 0,50 € < 1 €)', ok: true },
          { label: 'Sí, porque 5 € es mucho más que 1 €', ok: false }
        ],
        hint: '5 € ÷ 10 casillas = 0,50 € de media por tirada. Pagando 1 € pierdes la mitad.'
      },
      {
        tag: 'RECUPERACIÓN · FUENTES',
        q: 'Un perfil anónimo recién creado publica un rumor alarmante sin pruebas. ¿Qué haces?',
        opts: [
          { label: 'Comprobar una fuente fiable antes de creerlo', ok: true },
          { label: 'Reenviarlo por si acaso', ok: false }
        ],
        hint: 'Sin fuente verificable ni pruebas, un rumor anónimo no tiene credibilidad.'
      }
    ],
    logica: [
      {
        tag: 'RECUPERACIÓN · LÓGICA',
        q: 'Regla: "Todos los buses de la Línea 4 son azules." Ves pasar un bus ROJO. ¿Qué es seguro?',
        opts: [
          { label: 'No es de la Línea 4', ok: true },
          { label: 'Puede ser de la Línea 4', ok: false },
          { label: 'Todos los buses rojos son de la Línea 2', ok: false }
        ],
        hint: 'Si TODOS los de la Línea 4 son azules, ninguno puede ser rojo.'
      },
      {
        tag: 'RECUPERACIÓN · LÓGICA',
        q: 'Sara es más alta que Leo. Paula es más baja que Leo. ¿Quién es la más baja?',
        opts: [
          { label: 'Paula', ok: true },
          { label: 'Leo', ok: false },
          { label: 'Sara', ok: false }
        ],
        hint: 'Orden de mayor a menor: Sara > Leo > Paula.'
      }
    ],
    computacional: [
      {
        tag: 'RECUPERACIÓN · COMPUTACIÓN',
        q: 'Un robot hace esto 4 veces: avanzar 3 pasos. Al final retrocede 2 pasos. ¿Dónde acaba?',
        opts: [
          { label: 'Paso 10', ok: true },
          { label: 'Paso 12', ok: false },
          { label: 'Paso 5', ok: false }
        ],
        hint: 'Bucle: 4 × 3 = 12 pasos hacia delante, y luego 12 − 2 = 10.'
      },
      {
        tag: 'RECUPERACIÓN · LÓGICA BOOLEANA',
        q: 'Regla: SI llueve Y llevas paraguas → llegas seco. Hoy llueve pero NO llevas paraguas. ¿Se cumple?',
        opts: [
          { label: 'No, porque "Y" exige ambas', ok: true },
          { label: 'Sí, porque sí llueve', ok: false }
        ],
        hint: 'Con el operador "Y" tienen que ser verdad las dos condiciones a la vez.'
      }
    ]
  };

  const TOTAL_TESTS = 10;
  let state = {};

  function freshState() {
    return {
      stopIdx: 0, // 0..5 (5 = home), 6 = completed
      hits: 0,
      failsTotal: 0,
      recoveryQueue: [], // array of categories to recover at night, e.g. ['mates', 'critico']
      usedRecovery: { mates: 0, critico: 0, logica: 0, computacional: 0 },
      recoveredCount: 0,
      skills: { mates: 0, critico: 0, logica: 0, computacional: 0 },
      isMoving: false
    };
  }

  const $ = (id) => document.getElementById(id);
  const els = {
    body: document.body,
    clock: $('hud-clock'),
    phase: $('hud-phase'),
    stepper: $('hud-stepper'),
    hits: $('stat-hits'),
    recovery: $('stat-recovery'),
    pillRecovery: $('pill-recovery'),
    guidePath: $('guide-path'),
    avatar: $('player-avatar'),
    dockIcon: $('dock-icon'),
    dockTitle: $('dock-title'),
    dockSub: $('dock-sub'),
    btnDockGo: $('btn-dock-go'),
    toastStack: $('toast-stack'),
    backdrop: $('scene-backdrop'),
    modal: $('scene-modal'),
    btnSound: $('btn-sound'),
    btnRestart: $('btn-restart')
  };

  function toast(msg, kind = '') {
    const d = document.createElement('div');
    d.className = `toast ${kind}`;
    d.textContent = msg;
    els.toastStack.appendChild(d);
    setTimeout(() => {
      d.style.opacity = '0';
      d.style.transition = 'opacity 0.25s';
      setTimeout(() => d.remove(), 260);
    }, 2600);
  }

  function bump(sel) {
    const el = document.querySelector(sel);
    if (!el) return;
    el.classList.remove('bump');
    void el.offsetWidth;
    el.classList.add('bump');
    setTimeout(() => el.classList.remove('bump'), 280);
  }

  function recordResult(ok, category) {
    if (ok) {
      SFX.good();
      state.hits += 1;
      state.skills[category] = Math.min(100, state.skills[category] + 25);
      bump('.stat-pill.hits');
    } else {
      SFX.bad();
      state.failsTotal += 1;
      state.recoveryQueue.push(category);
      bump('.stat-pill.recovery');
      toast('📝 Fallo → +1 ejercicio de recuperación en casa', 'bad');
    }
    renderHUD();
  }

  function renderHUD() {
    els.hits.textContent = `${state.hits}/${TOTAL_TESTS}`;
    const pending = state.recoveryQueue.length;
    els.recovery.textContent = `${pending} recup.`;
    els.pillRecovery.classList.toggle('has-debt', pending > 0);

    els.stepper.innerHTML = STOPS.map((s, idx) => {
      const cls = idx < state.stopIdx ? 'done' : idx === state.stopIdx ? 'current' : '';
      return `<span class="step-dot ${cls}">${s.icon} ${s.label}</span>`;
    }).join('');
  }

  function pathToSvgD(pts) {
    if (!pts || pts.length < 2) return '';
    return pts.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ');
  }

  function setupCurrentStop() {
    const stop = STOPS[state.stopIdx];
    els.body.dataset.time = stop.time;
    els.clock.textContent = stop.clock;
    els.phase.textContent = stop.phase;
    renderHUD();

    // Guide line on 2D map
    els.guidePath.setAttribute('d', pathToSvgD(stop.path));

    // Active building glow & badge
    const pending = state.recoveryQueue.length;
    ['home', 'bus', 'kiosco', 'insti', 'plaza', 'super'].forEach((k) => {
      const node = $(`loc-${k}`);
      const badge = $(`badge-${k}`);
      const active = k === stop.loc;
      node.classList.toggle('active-target', active);
      let label = stop.badge;
      let color = stop.color;
      if (stop.loc === 'home') {
        label = pending > 0 ? `📝 ${pending} recup.` : '🏆 ¡Día libre!';
        color = pending > 0 ? '#dc2626' : '#16a34a';
      }
      badge.innerHTML = active
        ? `<rect x="-58" y="-15" width="116" height="28" rx="14" fill="${color}" stroke="#fff" stroke-width="2.5" />
           <text y="3" text-anchor="middle" fill="#fff" font-size="11.5" font-weight="800" font-family="Plus Jakarta Sans, sans-serif">${label}</text>`
        : '';
    });

    // Bottom dock
    els.dockIcon.textContent = stop.icon;
    els.dockTitle.textContent = stop.title;
    if (stop.loc === 'home') {
      els.dockSub.textContent = pending > 0
        ? `Tienes ${pending} ejercicio(s) de recuperación pendiente(s) antes de terminar`
        : '¡0 fallos hoy! Vuelve a casa para recoger tu medalla';
      els.btnDockGo.textContent = pending > 0 ? `Ir a recuperar (${pending}) →` : 'Volver a Casa →';
    } else {
      els.dockSub.textContent = stop.sub;
      els.btnDockGo.textContent = `Ir a ${stop.label} →`;
    }
  }

  function moveAvatar(points, done) {
    if (!points || points.length < 2) { if (done) done(); return; }
    state.isMoving = true;
    els.guidePath.setAttribute('d', '');
    let i = 0;
    function seg() {
      if (i >= points.length - 1) {
        state.isMoving = false;
        if (done) done();
        return;
      }
      const p0 = points[i], p1 = points[i + 1];
      const dur = Math.max(130, Math.hypot(p1.x - p0.x, p1.y - p0.y) * 1.1);
      const t0 = performance.now();
      function frame(now) {
        const t = Math.min(1, (now - t0) / dur);
        const e = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
        const x = p0.x + (p1.x - p0.x) * e;
        const y = p0.y + (p1.y - p0.y) * e;
        els.avatar.setAttribute('transform', `translate(${x.toFixed(1)}, ${y.toFixed(1)})`);
        if (t < 1) requestAnimationFrame(frame);
        else { i += 1; seg(); }
      }
      requestAnimationFrame(frame);
    }
    seg();
  }

  function openModal(html, isRecovery = false) {
    els.modal.classList.toggle('recovery-mode', isRecovery);
    els.modal.innerHTML = html;
    els.backdrop.classList.remove('hidden');
  }

  function closeModal() {
    els.backdrop.classList.add('hidden');
    els.modal.classList.remove('recovery-mode');
    els.modal.innerHTML = '';
  }

  function advanceToNextStop() {
    closeModal();
    state.stopIdx += 1;
    setupCurrentStop();
  }

  // =========================================================================
  // INTRO (Ultra concise)
  // =========================================================================
  function showIntro() {
    openModal(`
      <div class="modal-top">
        <span class="kicker">DÍA 1 · LUNES</span>
        <span class="round-pill">5 paradas · 10 pruebas</span>
      </div>
      <h2 class="q-title">MODO BARRIO 🏙️</h2>
      <p class="q-sub">Sigue el recorrido del mapa y supera las <strong>10 pruebas</strong> de cálculo, lógica y ojo crítico.</p>
      <div class="visual-box" style="display:flex; gap:12px; align-items:center;">
        <div style="font-size:2rem;">📝</div>
        <div style="font-size:0.9rem;">
          <strong>Regla del día:</strong> Cada fallo te suma <strong>+1 ejercicio de recuperación</strong> en casa al final del día. Si haces 10/10, ¡te libras de la recuperación!
        </div>
      </div>
      <div class="modal-actions">
        <button class="btn-primary" id="btn-start">Empezar el día →</button>
      </div>
    `);
    $('btn-start').addEventListener('click', () => {
      SFX.good();
      closeModal();
      setupCurrentStop();
    });
  }

  // =========================================================================
  // PARADA 1: EL KIOSCO (Prueba 1: Pack + Prueba 2: Cambio)
  // =========================================================================
  function runStop1_Q1() {
    openModal(`
      <div class="modal-top">
        <span class="kicker">🏪 EL KIOSCO · CÁLCULO</span>
        <span class="round-pill">Prueba 1 / 10</span>
      </div>
      <h2 class="q-title">¿Qué desayuno sale más barato? 🥐🧃</h2>
      <div class="tap-grid two">
        <button class="tap-card promo" data-ok="0">
          <span class="tap-ribbon">🔥 PACK OFERTA</span>
          <div class="tap-emoji">🥐 + 🧃</div>
          <div class="tap-name">Pack Desayuno</div>
          <div class="tap-big">3,20 €</div>
        </button>
        <button class="tap-card" data-ok="1">
          <span class="kicker" style="margin:0;">SUELTO</span>
          <div class="tap-emoji">🥐 · 🧃</div>
          <div class="tap-name">Por separado</div>
          <div class="tap-big">1,40 € + 1,50 €</div>
        </button>
      </div>
      <div id="fb"></div>
    `);
    wireSimpleChoice('mates',
      '✅ Correcto: 1,40 + 1,50 = 2,90 € (el pack era 0,30 € más caro).',
      '❌ Sueltos eran 2,90 €, más barato que el pack de 3,20 €.',
      () => runStop1_Q2());
  }

  function runStop1_Q2() {
    openModal(`
      <div class="modal-top">
        <span class="kicker">🏪 EL KIOSCO · CÁLCULO MENTAL</span>
        <span class="round-pill">Prueba 2 / 10</span>
      </div>
      <h2 class="q-title">¿Está bien el cambio? 🪙</h2>
      <div class="visual-box counter-visual">
        <div class="money-chip"><span>Pagas</span><strong>💵 5,00 €</strong></div>
        <div class="money-chip"><span>Total</span><strong>🧾 3,70 €</strong></div>
        <div class="money-chip">
          <span>Te devuelven</span>
          <div class="coin-row">
            <div class="coin">1,00€</div>
            <div class="coin">0,10€</div>
          </div>
        </div>
      </div>
      <div class="tap-grid">
        <button class="tap-card" data-ok="0"><div class="tap-emoji">👍</div><div class="tap-name">Está bien</div></button>
        <button class="tap-card" data-ok="1"><div class="tap-emoji">✋</div><div class="tap-name">Faltan 0,20 €</div></button>
        <button class="tap-card" data-ok="0"><div class="tap-emoji">😅</div><div class="tap-name">Sobran 0,20 €</div></button>
      </div>
      <div id="fb"></div>
    `);
    wireSimpleChoice('mates',
      '✅ Exacto: 5,00 − 3,70 = 1,30 €. Solo te dieron 1,10 €.',
      '❌ 5,00 − 3,70 = 1,30 €, así que faltaban 0,20 €.',
      advanceToNextStop, 'Ir a Parada 2 →');
  }

  // =========================================================================
  // PARADA 2: EL INSTI (Prueba 3: Gráfico trucado + Prueba 4: Lógica)
  // =========================================================================
  function runStop2_Q3() {
    const svgChart = (fixed) => {
      const h1 = fixed ? 64 : 26, h2 = fixed ? 67 : 112;
      const ticks = fixed ? ['100%', '50%', '0%'] : ['52%', '50%', '48%'];
      return `
        <svg class="chart-svg" viewBox="0 0 380 170">
          <line x1="55" y1="18" x2="55" y2="138" stroke="${fixed ? '#16a34a' : '#ef4444'}" stroke-width="3" />
          <line x1="55" y1="138" x2="340" y2="138" stroke="#64748b" stroke-width="2" />
          <text x="46" y="24" text-anchor="end" font-size="12" font-weight="800" fill="${fixed ? '#16a34a' : '#dc2626'}">${ticks[0]}</text>
          <text x="46" y="82" text-anchor="end" font-size="12" font-weight="800" fill="#64748b">${ticks[1]}</text>
          <text x="46" y="141" text-anchor="end" font-size="12" font-weight="800" fill="${fixed ? '#16a34a' : '#dc2626'}">${ticks[2]}</text>
          <rect x="105" y="${138 - h1}" width="66" height="${h1}" rx="8" fill="#6366f1" />
          <text x="138" y="${132 - h1}" text-anchor="middle" font-size="13" font-weight="800">49%</text>
          <text x="138" y="158" text-anchor="middle" font-size="12" font-weight="700" fill="#475569">Mes pasado</text>
          <rect x="225" y="${138 - h2}" width="66" height="${h2}" rx="8" fill="#ef4444" />
          <text x="258" y="${132 - h2}" text-anchor="middle" font-size="13" font-weight="800" fill="#991b1b">51%</text>
          <text x="258" y="158" text-anchor="middle" font-size="12" font-weight="700" fill="#475569">Este mes</text>
        </svg>
      `;
    };

    openModal(`
      <div class="modal-top">
        <span class="kicker">🏫 EL INSTI · PENSAMIENTO CRÍTICO</span>
        <span class="round-pill">Prueba 3 / 10</span>
      </div>
      <h2 class="q-title">¿Dónde está el engaño de este gráfico? 📊</h2>
      <div class="visual-box">
        <div class="chart-headline" id="ch-hl">😱 "¡SE CUADRUPLICAN LOS SUSPENSOS!"</div>
        <div id="ch-wrap">${svgChart(false)}</div>
      </div>
      <div class="tap-grid">
        <button class="tap-card" data-ok="0"><div class="tap-emoji">😱</div><div class="tap-name">No hay engaño, es 4x</div></button>
        <button class="tap-card" data-ok="1"><div class="tap-emoji">📏</div><div class="tap-name">El eje empieza en 48%</div></button>
        <button class="tap-card" data-ok="0"><div class="tap-emoji">🎨</div><div class="tap-name">El color rojo</div></button>
      </div>
      <div id="fb"></div>
    `);

    wireSimpleChoice('critico',
      '✅ ¡Pillado! Al poner el eje desde 0% se ve que solo subió un 2%.',
      '❌ Mira el gráfico corregido desde 0%: solo era una diferencia del 2%.',
      () => runStop2_Q4(), 'Siguiente →', () => {
        $('ch-hl').textContent = '✅ ESCALA REAL (0% a 100%): ¡Solo subió un 2%!';
        $('ch-hl').style.color = '#15803d';
        $('ch-wrap').innerHTML = svgChart(true);
      });
  }

  function runStop2_Q4() {
    openModal(`
      <div class="modal-top">
        <span class="kicker">🏫 EL INSTI · LÓGICA</span>
        <span class="round-pill">Prueba 4 / 10</span>
      </div>
      <h2 class="q-title">¿Quién llegó el último al patio? 🧩</h2>
      <div class="visual-box clue-lines">
        <div class="clue-line">1️⃣ Ana llegó <strong>antes</strong> que Luis.</div>
        <div class="clue-line">2️⃣ Marcos llegó <strong>después</strong> que Luis.</div>
        <div class="clue-line">3️⃣ Nadie más entró al patio.</div>
      </div>
      <div class="tap-grid">
        <button class="tap-card" data-ok="0"><div class="tap-emoji">👧</div><div class="tap-name">Ana</div></button>
        <button class="tap-card" data-ok="0"><div class="tap-emoji">👦</div><div class="tap-name">Luis</div></button>
        <button class="tap-card" data-ok="1"><div class="tap-emoji">🧢</div><div class="tap-name">Marcos</div></button>
      </div>
      <div id="fb"></div>
    `);
    wireSimpleChoice('logica',
      '✅ Orden: Ana → Luis → Marcos. Marcos fue el último.',
      '❌ Orden de llegada: 1º Ana, 2º Luis, 3º Marcos.',
      advanceToNextStop, 'Ir a Parada 3 →');
  }

  // =========================================================================
  // PARADA 3: PARADA BUS (Prueba 5: Tarifas + Prueba 6: Reloj)
  // =========================================================================
  function runStop3_Q5() {
    openModal(`
      <div class="modal-top">
        <span class="kicker">🚌 PARADA BUS · CÁLCULO</span>
        <span class="round-pill">Prueba 5 / 10</span>
      </div>
      <h2 class="q-title">12 viajes este mes. ¿Qué tarifa cuesta menos? 🚌</h2>
      <div class="tap-grid">
        <button class="tap-card" data-ok="0">
          <div class="tap-emoji">🎫</div>
          <div class="tap-name">12 billetes sueltos</div>
          <div class="tap-big">1,50 € × 12</div>
        </button>
        <button class="tap-card" data-ok="1">
          <div class="tap-emoji">💳</div>
          <div class="tap-name">Bono 10 + 2 sueltos</div>
          <div class="tap-big">10 € + 2 × 1,50 €</div>
        </button>
        <button class="tap-card promo" data-ok="0">
          <span class="tap-ribbon">✨ ILIMITADO</span>
          <div class="tap-emoji">📆</div>
          <div class="tap-name">Abono Mensual</div>
          <div class="tap-big">18,00 €</div>
        </button>
      </div>
      <div id="fb"></div>
    `);
    wireSimpleChoice('mates',
      '✅ Bono 10 + 2 sueltos = 13 € (frente a 18 € de las otras opciones).',
      '❌ Sueltos = 18 €, Mensual = 18 €, pero Bono 10 + 2 = 13 €.',
      () => runStop3_Q6());
  }

  function runStop3_Q6() {
    openModal(`
      <div class="modal-top">
        <span class="kicker">🚌 PARADA BUS · CÁLCULO DE TIEMPO</span>
        <span class="round-pill">Prueba 6 / 10</span>
      </div>
      <h2 class="q-title">¿A qué hora llegas a tu destino? ⏰</h2>
      <div class="visual-box counter-visual">
        <div class="money-chip"><span>Ahora son</span><strong>🕒 16:35</strong></div>
        <div class="money-chip"><span>Espera bus</span><strong>+ 12 min</strong></div>
        <div class="money-chip"><span>Trayecto</span><strong>+ 18 min</strong></div>
      </div>
      <div class="tap-grid">
        <button class="tap-card" data-ok="0"><div class="tap-big">16:55</div></button>
        <button class="tap-card" data-ok="1"><div class="tap-big">17:05</div></button>
        <button class="tap-card" data-ok="0"><div class="tap-big">17:15</div></button>
      </div>
      <div id="fb"></div>
    `);
    wireSimpleChoice('mates',
      '✅ 12 + 18 = 30 min → 16:35 + 30 min = 17:05.',
      '❌ 12 + 18 = 30 min. 16:35 + 30 min son las 17:05.',
      advanceToNextStop, 'Ir a Parada 4 →');
  }

  // =========================================================================
  // PARADA 4: EL SÚPER (Prueba 7: Descuentos + Prueba 8: Precio Ancla)
  // =========================================================================
  function runStop4_Q7() {
    openModal(`
      <div class="modal-top">
        <span class="kicker">🛒 EL SÚPER · PORCENTAJES</span>
        <span class="round-pill">Prueba 7 / 10</span>
      </div>
      <h2 class="q-title">Compras 2 bebidas (2,00 € c/u). ¿Cuál paga menos? 🥤</h2>
      <div class="tap-grid two">
        <button class="tap-card promo" data-ok="0">
          <span class="tap-ribbon">🔥 2ª AL 50%</span>
          <div class="tap-emoji">🥤🥤</div>
          <div class="tap-name">2ª unidad al 50%</div>
          <div class="tap-note">2,00 € + 1,00 €</div>
        </button>
        <button class="tap-card" data-ok="1">
          <div class="tap-emoji">🏷️</div>
          <div class="tap-name">30% descuento directo</div>
          <div class="tap-note">-30% en cada bebida</div>
        </button>
      </div>
      <div id="fb"></div>
    `);
    wireSimpleChoice('mates',
      '✅ 30% directo = 1,40 × 2 = 2,80 € (mejor que los 3,00 € de la 2ª al 50%).',
      '❌ "2ª al 50%" cuesta 3,00 €; el 30% directo cuesta 2,80 €.',
      () => runStop4_Q8());
  }

  function runStop4_Q8() {
    openModal(`
      <div class="modal-top">
        <span class="kicker">🛒 EL SÚPER · PENSAMIENTO CRÍTICO</span>
        <span class="round-pill">Prueba 8 / 10</span>
      </div>
      <h2 class="q-title">Misma mochila en dos sitios. ¿Cuál es más barata? 🎒</h2>
      <div class="tap-grid two">
        <button class="tap-card promo" data-ok="0">
          <span class="tap-ribbon">🔴 ¡-50% REBAJA!</span>
          <div class="tap-emoji">🏷️</div>
          <div class="tap-name">Antes 60 €</div>
          <div class="tap-big">30,00 €</div>
        </button>
        <button class="tap-card" data-ok="1">
          <div class="tap-emoji">🎒</div>
          <div class="tap-name">Sin cartel de oferta</div>
          <div class="tap-big">25,00 €</div>
        </button>
      </div>
      <div id="fb"></div>
    `);
    wireSimpleChoice('critico',
      '✅ ¡Bien! No te cegó el "-50%": 25 € es menor que 30 €.',
      '❌ Sesgo de anclaje: aunque ponga "-50%", pagar 30 € es más caro que 25 €.',
      advanceToNextStop, 'Ir a Parada 5 →');
  }

  // =========================================================================
  // PARADA 5: LA PLAZA (Prueba 9: Correlación + Prueba 10: Operador lógico)
  // =========================================================================
  function runStop5_Q9() {
    openModal(`
      <div class="modal-top">
        <span class="kicker">🌳 LA PLAZA · PENSAMIENTO CRÍTICO</span>
        <span class="round-pill">Prueba 9 / 10</span>
      </div>
      <h2 class="q-title">¿Por qué es falso este titular viral? 🍦☀️</h2>
      <div class="visual-box" style="text-align:center; font-weight:800; font-size:0.98rem;">
        "Cuando se venden más helados hay más quemaduras solares.<br/>
        <span style="color:#dc2626;">→ ¡Comer helado quema la piel!</span>"
      </div>
      <div class="tap-grid">
        <button class="tap-card" data-ok="0"><div class="tap-emoji">😱</div><div class="tap-name">Es verdad</div></button>
        <button class="tap-card" data-ok="1"><div class="tap-emoji">☀️</div><div class="tap-name">Ambos suben por el verano</div></button>
        <button class="tap-card" data-ok="0"><div class="tap-emoji">🍦</div><div class="tap-name">Faltan sabores</div></button>
      </div>
      <div id="fb"></div>
    `);
    wireSimpleChoice('critico',
      '✅ Correlación ≠ Causa: el calor del verano provoca las dos cosas.',
      '❌ Que dos cosas suban a la vez no significa que una cause la otra (ambas son por el verano).',
      () => runStop5_Q10());
  }

  function runStop5_Q10() {
    openModal(`
      <div class="modal-top">
        <span class="kicker">🌳 LA PLAZA · PENSAMIENTO COMPUTACIONAL</span>
        <span class="round-pill">Prueba 10 / 10</span>
      </div>
      <h2 class="q-title">Filtro anti-estafas: ¿pones "Y" o "O"? 🤖</h2>
      <div class="visual-box">
        <div style="font-weight:800; margin-bottom:8px; text-align:center; font-family:'Space Grotesk',sans-serif;">
          SI dice "GRATIS"  <span style="background:#fef08a; padding:2px 8px; border-radius:6px;">[ ? ]</span>  pide tarjeta → 🛡️ BLOQUEAR
        </div>
        <div class="sim-list" style="margin-bottom:0;">
          <div class="sim-msg"><span>💸 "Prueba GRATIS + mete tarjeta"</span><span>🎯 Bloquear</span></div>
          <div class="sim-msg"><span>🥐 "Croissant GRATIS (sin tarjeta)"</span><span>🎯 Dejar pasar</span></div>
        </div>
      </div>
      <div class="tap-grid two">
        <button class="tap-card" data-ok="1">
          <div class="tap-big">Y</div>
          <div class="tap-note">Solo si cumple AMBAS a la vez</div>
        </button>
        <button class="tap-card" data-ok="0">
          <div class="tap-big">O</div>
          <div class="tap-note">Si cumple cualquiera de las dos</div>
        </button>
      </div>
      <div id="fb"></div>
    `);
    wireSimpleChoice('computacional',
      '✅ ¡Correcto! Con "Y" bloqueas la estafa pero dejas pasar el croissant gratis sin tarjeta.',
      '❌ Con "O" también bloquearías el croissant gratis aunque no pida tarjeta. Hace falta "Y".',
      advanceToNextStop, 'Volver a Casa →');
  }

  // Reusable 1-tap choice handler for all day trials
  function wireSimpleChoice(category, okText, badText, onNext, nextLabel = 'Siguiente →', onResolved = null) {
    els.modal.querySelectorAll('.tap-card').forEach((btn) => {
      btn.addEventListener('click', () => {
        els.modal.querySelectorAll('.tap-card').forEach((b) => (b.disabled = true));
        const ok = btn.dataset.ok === '1';
        els.modal.querySelector('[data-ok="1"]').classList.add('correct');
        if (!ok) btn.classList.add('wrong');
        if (onResolved) onResolved(ok);

        recordResult(ok, category);

        $('fb').innerHTML = `
          <div class="feedback-strip ${ok ? 'good' : 'bad'}">
            <span>${ok ? okText : `${badText} <span class="penalty-tag">+1 recup.</span>`}</span>
            <button class="btn-primary" id="btn-step-next">${nextLabel}</button>
          </div>
        `;
        $('btn-step-next').addEventListener('click', () => { SFX.click(); onNext(); });
      });
    });
  }

  // =========================================================================
  // PARADA 6: TU CASA — NIGHT RECOVERY (Only if you failed any test!)
  // =========================================================================
  function enterHomeNight() {
    if (state.recoveryQueue.length === 0) {
      SFX.good();
      showEndOfDaySummary();
      return;
    }
    showRecoveryIntro();
  }

  function showRecoveryIntro() {
    const n = state.recoveryQueue.length;
    openModal(`
      <div class="modal-top">
        <span class="kicker rec">🏠 TU CASA · RECUPERACIÓN NOCTURNA</span>
        <span class="round-pill">📝 ${n} pendiente${n > 1 ? 's' : ''}</span>
      </div>
      <h2 class="q-title">Toca recuperar tus ${n} fallo${n > 1 ? 's' : ''} de hoy 📝</h2>
      <p class="q-sub">
        Has fallado <strong>${n} prueba${n > 1 ? 's' : ''}</strong> durante el día. Para cerrar el lunes tienes que resolver <strong>${n} ejercicio${n > 1 ? 's' : ''} de recuperación</strong> de los temas que fallaste.
      </p>
      <div class="modal-actions">
        <button class="btn-primary" id="btn-start-rec">Empezar recuperación (1/${n}) →</button>
      </div>
    `, true);

    $('btn-start-rec').addEventListener('click', () => {
      SFX.click();
      runNextRecoveryExercise();
    });
  }

  function pickRecoveryExercise(category) {
    const bank = RECOVERY_BANK[category] || RECOVERY_BANK.mates;
    const idx = state.usedRecovery[category] % bank.length;
    state.usedRecovery[category] += 1;
    // Shuffle options slightly so position isn't always first!
    const ex = bank[idx];
    const opts = [...ex.opts].sort(() => Math.random() - 0.5);
    return { ...ex, opts };
  }

  function runNextRecoveryExercise() {
    if (state.recoveryQueue.length === 0) {
      SFX.good();
      showEndOfDaySummary();
      return;
    }

    const cat = state.recoveryQueue[0];
    const ex = pickRecoveryExercise(cat);
    const totalPending = state.recoveryQueue.length;
    const currentNum = state.recoveredCount + 1;

    openModal(`
      <div class="modal-top">
        <span class="kicker rec">📝 ${ex.tag}</span>
        <span class="round-pill">Ejercicio ${currentNum} / ${state.failsTotal} · Quedan ${totalPending}</span>
      </div>
      <h2 class="q-title">${ex.q}</h2>
      <p class="q-sub">Resuélvelo bien para tachar este fallo de tu lista.</p>
      <div class="tap-grid ${ex.opts.length === 2 ? 'two' : 'one'}">
        ${ex.opts.map((o, i) => `
          <button class="tap-card" data-idx="${i}" data-ok="${o.ok ? '1' : '0'}">
            <div class="tap-name">${o.label}</div>
          </button>
        `).join('')}
      </div>
      <div id="fb"></div>
    `, true);

    els.modal.querySelectorAll('.tap-card').forEach((btn) => {
      btn.addEventListener('click', () => {
        const ok = btn.dataset.ok === '1';
        if (ok) {
          SFX.good();
          els.modal.querySelectorAll('.tap-card').forEach((b) => (b.disabled = true));
          btn.classList.add('correct');
          state.recoveryQueue.shift();
          state.recoveredCount += 1;
          state.skills[cat] = Math.min(100, state.skills[cat] + 20);
          renderHUD();

          const more = state.recoveryQueue.length > 0;
          $('fb').innerHTML = `
            <div class="feedback-strip good">
              <span>✅ ¡Recuperado! ${ex.hint}</span>
              <button class="btn-primary" id="btn-rec-next">${more ? 'Siguiente ejercicio →' : 'Terminar el día 🎉'}</button>
            </div>
          `;
          $('btn-rec-next').addEventListener('click', () => { SFX.click(); runNextRecoveryExercise(); });
        } else {
          SFX.bad();
          btn.classList.add('wrong');
          btn.disabled = true;
          $('fb').innerHTML = `
            <div class="feedback-strip bad">
              <span>❌ Aún no. Pista: ${ex.hint.split('→')[0]}… ¡Inténtalo otra vez!</span>
            </div>
          `;
        }
      });
    });
  }

  // =========================================================================
  // END OF DAY SUMMARY
  // =========================================================================
  function showEndOfDaySummary() {
    state.stopIdx = 6;
    renderHUD();
    const isPerfect = state.failsTotal === 0;

    openModal(`
      <div class="modal-top">
        <span class="kicker">DÍA 1 COMPLETADO</span>
        <span class="round-pill">✅ ${state.hits}/${TOTAL_TESTS} a la primera</span>
      </div>
      <div class="summary-banner ${isPerfect ? 'perfect' : ''}">
        <h3>${isPerfect ? '🏆 ¡DÍA PERFECTO! 0 FALLOS' : '💪 ¡DÍA SUPERADO Y RECUPERADO!'}</h3>
        <p>${isPerfect
          ? 'Has acertado las 10 pruebas a la primera. ¡Te libras de la recuperación nocturna!'
          : `Fallaste ${state.failsTotal} durante el día, pero completaste los ${state.recoveredCount} ejercicios de recuperación en casa.`}</p>
      </div>
      <div class="skills-grid">
        <div class="skill-card">
          <div class="skill-head"><span>💶 Cálculo Real</span><span>${state.skills.mates}%</span></div>
          <div class="skill-bar"><div class="skill-fill" style="width:${state.skills.mates}%"></div></div>
        </div>
        <div class="skill-card">
          <div class="skill-head"><span>🔍 Ojo Crítico</span><span>${state.skills.critico}%</span></div>
          <div class="skill-bar"><div class="skill-fill" style="width:${state.skills.critico}%"></div></div>
        </div>
        <div class="skill-card">
          <div class="skill-head"><span>🧩 Lógica</span><span>${state.skills.logica}%</span></div>
          <div class="skill-bar"><div class="skill-fill" style="width:${state.skills.logica}%"></div></div>
        </div>
        <div class="skill-card">
          <div class="skill-head"><span>🤖 Computación</span><span>${state.skills.computacional}%</span></div>
          <div class="skill-bar"><div class="skill-fill" style="width:${state.skills.computacional}%"></div></div>
        </div>
      </div>
      <div class="modal-actions">
        <button class="btn-primary" id="btn-replay">↺ Volver a jugar Día 1</button>
      </div>
    `);
    $('btn-replay').addEventListener('click', () => { SFX.click(); resetGame(); });
  }

  // =========================================================================
  // TRIGGER CURRENT STOP (Click building OR click bottom button)
  // =========================================================================
  function goToCurrentStop() {
    if (state.isMoving) return;
    if (state.stopIdx >= STOPS.length) {
      showEndOfDaySummary();
      return;
    }
    SFX.click();
    const stop = STOPS[state.stopIdx];
    moveAvatar(stop.path, () => {
      if (stop.loc === 'kiosco') runStop1_Q1();
      else if (stop.loc === 'insti') runStop2_Q3();
      else if (stop.loc === 'bus') runStop3_Q5();
      else if (stop.loc === 'super') runStop4_Q7();
      else if (stop.loc === 'plaza') runStop5_Q9();
      else if (stop.loc === 'home') enterHomeNight();
    });
  }

  function bindEvents() {
    els.btnDockGo.addEventListener('click', goToCurrentStop);
    document.querySelectorAll('.location-node').forEach((node) => {
      node.addEventListener('click', () => {
        if (state.isMoving) return;
        const stop = STOPS[state.stopIdx];
        if (!stop) { showEndOfDaySummary(); return; }
        if (node.dataset.loc === stop.loc) {
          goToCurrentStop();
        } else {
          SFX.click();
          toast(`👉 Ahora toca ir a: ${stop.icon} ${stop.label}`);
        }
      });
    });

    els.btnSound.addEventListener('click', () => {
      SFX.enabled = !SFX.enabled;
      els.btnSound.textContent = SFX.enabled ? '🔊' : '🔇';
    });
    els.btnRestart.addEventListener('click', () => { SFX.click(); resetGame(); });
  }

  function resetGame() {
    state = freshState();
    els.avatar.setAttribute('transform', 'translate(178, 465)');
    els.guidePath.setAttribute('d', '');
    renderHUD();
    showIntro();
  }

  bindEvents();
  resetGame();
})();
