/**
 * NOVA CALC — Motor Anti-Repetición de Cálculo Mental y Lógica Dinámica
 * - Generadores procedurales tanto de cálculo como de lógica (miles de preguntas únicas).
 * - Memoria anti-repetición por jugador (nunca repite una pregunta ni dos categorías seguidas).
 * - Desbloqueo progresivo de nuevas mecánicas según nivel/victorias del piloto.
 * - Carga automática de tandas externas desde ./extra-questions.json.
 */
(function () {
  const DAYS = ['lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado', 'domingo'];
  const PILOTS = ['Ana', 'Luis', 'Sofía', 'Marco', 'Nora', 'Leo', 'Clara', 'Hugo', 'Vega', 'Dani'];

  let externalPacks = [];
  let lastCategory = '';

  function randInt(min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
  }

  function pick(arr) {
    return arr[Math.floor(Math.random() * arr.length)];
  }

  function shuffle(arr) {
    const copy = arr.slice();
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }

  function gcd(a, b) {
    let x = Math.abs(a), y = Math.abs(b);
    while (y) { const t = x % y; x = y; y = t; }
    return x;
  }

  function lcm(a, b) {
    return Math.abs(a * b) / gcd(a, b);
  }

  function makeNumericOptions(correct, deltas, suffix = '') {
    const set = new Set([correct]);
    const pool = shuffle(deltas || [-10, -5, -3, -2, -1, 1, 2, 3, 5, 10]);
    for (const d of pool) {
      if (set.size >= 4) break;
      const cand = correct + d;
      if (cand !== correct) set.add(cand);
    }
    let step = 1;
    while (set.size < 4) {
      if (!set.has(correct + step)) set.add(correct + step);
      step++;
    }
    return shuffle(Array.from(set).map((v) => `${v}${suffix}`));
  }

  function fmtTime(h, m) {
    return `${String(h % 24).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
  }

  /* =========================================================================
     FAMILIAS DE GENERADORES (Cálculo Mental + Lógica Dinámica Parametrizada)
     ========================================================================= */

  const GENERATORS = {
    // --- NIVEL 1 ---
    t1_addsub: () => {
      const a = randInt(15, 78);
      const b = randInt(8, 46);
      const add = Math.random() < 0.55;
      const ans = add ? a + b : a - b;
      return {
        key: `t1_as_${a}_${add ? '+' : '-'}_${b}`,
        category: 'Cálculo Mental',
        prompt: `Calcula rápido:  ${a} ${add ? '+' : '−'} ${b}`,
        options: makeNumericOptions(ans, [-10, -2, -1, 1, 2, 10]),
        answer: String(ans),
        explain: `${a} ${add ? '+' : '−'} ${b} = ${ans}.`,
        timeSec: 18
      };
    },

    t1_mul: () => {
      const a = randInt(3, 9);
      const b = randInt(4, 12);
      const ans = a * b;
      return {
        key: `t1_mul_${a}_${b}`,
        category: 'Multiplicación Ágil',
        prompt: `Calcula:  ${a} × ${b}`,
        options: makeNumericOptions(ans, [-a, -b, -2, 2, a, b]),
        answer: String(ans),
        explain: `${a} × ${b} = ${ans}.`,
        timeSec: 16
      };
    },

    t1_series_arith: () => {
      const start = randInt(2, 18);
      const step = randInt(3, 9);
      const seq = [0, 1, 2, 3].map((i) => start + i * step);
      const ans = start + 4 * step;
      return {
        key: `t1_sa_${start}_${step}`,
        category: 'Serie Lógica',
        prompt: `Completa la serie:  ${seq.join(',  ')},  ¿?`,
        options: makeNumericOptions(ans, [-step, -2, -1, 1, 2, step]),
        answer: String(ans),
        explain: `Se suma ${step} en cada paso: ${seq[3]} + ${step} = ${ans}.`,
        timeSec: 20
      };
    },

    t1_clock: () => {
      const h = randInt(9, 20);
      const m = pick([15, 20, 25, 30, 35, 40, 45, 50]);
      const addM = pick([20, 25, 30, 35, 40, 45]);
      const total = h * 60 + m + addM;
      const ansH = Math.floor(total / 60);
      const ansM = total % 60;
      const ansStr = fmtTime(ansH, ansM);
      const opts = new Set([ansStr]);
      for (const delta of [-15, -10, -5, 5, 10, 15, 20]) {
        if (opts.size >= 4) break;
        const t2 = total + delta;
        opts.add(fmtTime(Math.floor(t2 / 60), t2 % 60));
      }
      return {
        key: `t1_clk_${h}_${m}_${addM}`,
        category: 'Lógica de Horarios',
        prompt: `Una nave despega a las ${fmtTime(h, m)} y el viaje dura ${addM} minutos. ¿A qué hora aterriza?`,
        options: shuffle(Array.from(opts)),
        answer: ansStr,
        explain: `${fmtTime(h, m)} + ${addM} min = ${ansStr}.`,
        timeSec: 22
      };
    },

    t1_unit_price: () => {
      const unit = randInt(3, 9);
      const q1 = randInt(2, 5);
      const q2 = q1 + randInt(2, 5);
      const ans = unit * q2;
      return {
        key: `t1_up_${unit}_${q1}_${q2}`,
        category: 'Proporción Mental',
        prompt: `Si ${q1} drones cuestan ${unit * q1} créditos, ¿cuánto cuestan ${q2} drones iguales?`,
        options: makeNumericOptions(ans, [-unit, -3, -2, 2, 3, unit]),
        answer: String(ans),
        explain: `Cada dron cuesta ${unit * q1} : ${q1} = ${unit} créditos ⇒ ${q2} × ${unit} = ${ans}.`,
        timeSec: 22
      };
    },

    t1_intruder: () => {
      const base = pick([3, 4, 5, 6, 7]);
      const mults = shuffle([2, 3, 4, 5, 6, 7, 8]).slice(0, 3).map((k) => k * base);
      let intruder = base * randInt(3, 7) + randInt(1, base - 1);
      while (mults.includes(intruder)) intruder++;
      const all = shuffle([...mults, intruder]).map(String);
      return {
        key: `t1_int_${base}_${intruder}`,
        category: 'Intruso Lógico',
        prompt: `¿Qué número NO encaja en este grupo?  ${all.join(',  ')}`,
        options: all,
        answer: String(intruder),
        explain: `Todos son múltiplos de ${base} excepto el ${intruder}.`,
        timeSec: 22
      };
    },

    // --- NIVEL 2 ---
    t2_hierarchy: () => {
      const a = randInt(4, 18);
      const b = randInt(2, 8);
      const c = randInt(3, 9);
      const ans = a + b * c;
      const trap = (a + b) * c;
      return {
        key: `t2_h_${a}_${b}_${c}`,
        category: 'Jerarquía',
        prompt: `Calcula respetando la jerarquía:  ${a} + ${b} × ${c}`,
        options: makeNumericOptions(ans, [trap - ans, -4, -2, 2, 4, 6]),
        answer: String(ans),
        explain: `Primero multiplicas: ${b} × ${c} = ${b * c}; luego ${a} + ${b * c} = ${ans}.`,
        timeSec: 20
      };
    },

    t2_integers: () => {
      const a = randInt(-18, -3);
      const b = randInt(4, 20);
      const sub = Math.random() < 0.5;
      const ans = sub ? a - b : a + b;
      return {
        key: `t2_int_${a}_${sub ? '-' : '+'}_${b}`,
        category: 'Números Enteros',
        prompt: `Calcula:  ${a} ${sub ? '−' : '+'} ${b}`,
        options: makeNumericOptions(ans, [-ans * 2, -4, -2, 2, 4, 6]),
        answer: String(ans),
        explain: `${a} ${sub ? '−' : '+'} ${b} = ${ans}.`,
        timeSec: 18
      };
    },

    t2_growing_series: () => {
      const start = randInt(2, 10);
      const d0 = randInt(2, 4);
      const seq = [start];
      for (let i = 0; i < 4; i++) seq.push(seq[i] + d0 + i);
      const ans = seq[4] + d0 + 4;
      return {
        key: `t2_gs_${start}_${d0}`,
        category: 'Serie Creciente',
        prompt: `Descubre el patrón:  ${seq.join(',  ')},  ¿?`,
        options: makeNumericOptions(ans, [-3, -2, -1, 1, 2, 4]),
        answer: String(ans),
        explain: `Los saltos crecen de 1 en 1 (+${d0}, +${d0 + 1}, +${d0 + 2}, +${d0 + 3}, +${d0 + 4}) ⇒ ${seq[4]} + ${d0 + 4} = ${ans}.`,
        timeSec: 24
      };
    },

    t2_percent_discount: () => {
      const pct = pick([10, 20, 25, 50]);
      const base = pct === 25 ? pick([40, 60, 80, 120, 160, 200]) : pick([30, 50, 60, 80, 120, 140, 180, 200]);
      const discount = (base * pct) / 100;
      const ans = base - discount;
      return {
        key: `t2_pd_${base}_${pct}`,
        category: 'Porcentaje y Descuento',
        prompt: `Un módulo de ${base} créditos tiene un ${pct} % de descuento. ¿Cuánto cuesta ahora?`,
        options: makeNumericOptions(ans, [discount - ans, -10, -5, 5, 10, 15]),
        answer: String(ans),
        explain: `${pct} % de ${base} = ${discount} ⇒ ${base} − ${discount} = ${ans} créditos.`,
        timeSec: 22
      };
    },

    t2_order_logic: () => {
      const trio = shuffle(PILOTS).slice(0, 3);
      const [first, second, third] = trio;
      const askMax = Math.random() < 0.5;
      const prompt = Math.random() < 0.5
        ? `${first} tiene más puntos que ${second}, y ${third} tiene menos que ${second}. ¿Quién va ${askMax ? 'primero' : 'último'}?`
        : `${second} es más veloz que ${third}, pero más lento que ${first}. ¿Quién es el más ${askMax ? 'rápido' : 'lento'}?`;
      const ans = askMax ? first : third;
      return {
        key: `t2_ord_${first}_${second}_${third}_${askMax}`,
        category: 'Deducción Lógica',
        prompt,
        options: shuffle([first, second, third, 'Empatan todos']),
        answer: ans,
        explain: `Orden de mayor a menor: ${first} > ${second} > ${third}.`,
        timeSec: 22
      };
    },

    t2_guess_number: () => {
      const x = randInt(4, 15);
      const k = randInt(3, 12);
      const res = 2 * x + k;
      return {
        key: `t2_gn_${x}_${k}`,
        category: 'Acertijo Numérico',
        prompt: `El doble de un número más ${k} es ${res}. ¿Qué número es?`,
        options: makeNumericOptions(x, [-3, -2, -1, 1, 2, 4]),
        answer: String(x),
        explain: `${res} − ${k} = ${2 * x}; la mitad de ${2 * x} es ${x}.`,
        timeSec: 22
      };
    },

    // --- NIVEL 3 ---
    t3_pow_root: () => {
      const base = randInt(2, 7);
      const exp = base <= 3 ? 3 : 2;
      const r = randInt(3, 11);
      const add = Math.random() < 0.55;
      const pVal = Math.pow(base, exp);
      const ans = add ? pVal + r : pVal - r;
      return {
        key: `t3_pr_${base}_${exp}_${r}_${add}`,
        category: 'Potencias y Raíces',
        prompt: `Calcula:  ${base}${exp === 2 ? '²' : '³'} ${add ? '+' : '−'} √${r * r}`,
        options: makeNumericOptions(ans, [-4, -2, -1, 1, 2, 5]),
        answer: String(ans),
        explain: `${base}${exp === 2 ? '²' : '³'} = ${pVal} y √${r * r} = ${r} ⇒ ${pVal} ${add ? '+' : '−'} ${r} = ${ans}.`,
        timeSec: 22
      };
    },

    t3_combined_paren: () => {
      const a = randInt(3, 9);
      const b = randInt(2, 9);
      const c = randInt(b + 2, b + 8);
      const ans = a * (b - c);
      return {
        key: `t3_cp_${a}_${b}_${c}`,
        category: 'Combinada con Signos',
        prompt: `Calcula:  ${a} × (${b} − ${c})`,
        options: makeNumericOptions(ans, [-ans * 2, -a, a, -3, 3, 6]),
        answer: String(ans),
        explain: `${b} − ${c} = ${b - c} ⇒ ${a} × (${b - c}) = ${ans}.`,
        timeSec: 22
      };
    },

    t3_fibo_dynamic: () => {
      const a = randInt(1, 5);
      const b = randInt(2, 6);
      const seq = [a, b];
      for (let i = 2; i < 6; i++) seq.push(seq[i - 1] + seq[i - 2]);
      const ans = seq[5] + seq[4];
      return {
        key: `t3_fib_${a}_${b}`,
        category: 'Secuencia Fibonacci',
        prompt: `Cada número es la suma de los dos anteriores:  ${seq.slice(0, 5).join(',  ')},  ${seq[5]},  ¿?`,
        options: makeNumericOptions(ans, [-5, -3, -2, 2, 3, 6]),
        answer: String(ans),
        explain: `${seq[4]} + ${seq[5]} = ${ans}.`,
        timeSec: 24
      };
    },

    t3_mcm_sensors: () => {
      const pair = pick([[4, 6], [6, 8], [6, 9], [8, 12], [9, 12], [10, 15], [12, 18]]);
      const ans = lcm(pair[0], pair[1]);
      return {
        key: `t3_mcm_${pair[0]}_${pair[1]}`,
        category: 'Lógica · Coincidencia',
        prompt: `Un radar emite cada ${pair[0]} s y otro cada ${pair[1]} s. Si coinciden ahora, ¿en cuántos segundos volverán a coincidir?`,
        options: makeNumericOptions(ans, [pair[0] + pair[1] - ans, -6, -4, 4, 6, pair[0] * pair[1] - ans], ' s'),
        answer: `${ans} s`,
        explain: `m.c.m.(${pair[0]}, ${pair[1]}) = ${ans} segundos.`,
        timeSec: 24
      };
    },

    t3_div_mental: () => {
      const b = randInt(4, 12);
      const ans = randInt(7, 16);
      const a = b * ans;
      return {
        key: `t3_div_${a}_${b}`,
        category: 'División Mental',
        prompt: `Calcula:  ${a} : ${b}`,
        options: makeNumericOptions(ans, [-3, -2, -1, 1, 2, 4]),
        answer: String(ans),
        explain: `${b} × ${ans} = ${a} ⇒ ${a} : ${b} = ${ans}.`,
        timeSec: 18
      };
    },

    t3_reverse_op: () => {
      const x = randInt(5, 14);
      const m = randInt(3, 5);
      const k = randInt(4, 13);
      const rhs = m * x - k;
      return {
        key: `t3_rev_${x}_${m}_${k}`,
        category: 'Acertijo Inverso',
        prompt: `Pienso un número, lo multiplico por ${m} y le resto ${k}: sale ${rhs}. ¿Qué número pensé?`,
        options: makeNumericOptions(x, [-3, -2, -1, 1, 2, 4]),
        answer: String(x),
        explain: `Al revés: ${rhs} + ${k} = ${m * x} ⇒ ${m * x} : ${m} = ${x}.`,
        timeSec: 24
      };
    },

    // --- NIVEL 4 ---
    t4_equation: () => {
      const x = randInt(3, 14);
      const m = randInt(2, 6);
      const k = randInt(4, 19);
      const rhs = m * x + k;
      return {
        key: `t4_eq_${m}_${x}_${k}`,
        category: 'Ecuación Mental',
        prompt: `Halla el valor de x:   ${m}x + ${k} = ${rhs}`,
        options: makeNumericOptions(x, [-3, -2, -1, 1, 2, 4]),
        answer: String(x),
        explain: `${m}x = ${rhs} − ${k} = ${m * x} ⇒ x = ${x}.`,
        timeSec: 22
      };
    },

    t4_weekdays: () => {
      const startIdx = randInt(0, 6);
      const shift = randInt(9, 27);
      const ansIdx = (startIdx + shift) % 7;
      const ans = DAYS[ansIdx];
      const opts = new Set([ans]);
      for (const d of [1, 2, 3, 4, 5, 6]) {
        if (opts.size >= 4) break;
        opts.add(DAYS[(ansIdx + d) % 7]);
      }
      return {
        key: `t4_day_${startIdx}_${shift}`,
        category: 'Lógica de Calendario',
        prompt: `Si hoy es ${DAYS[startIdx]}, ¿qué día de la semana será dentro de ${shift} días?`,
        options: shuffle(Array.from(opts)),
        answer: ans,
        explain: `${shift} días = ${Math.floor(shift / 7)} semana(s) + ${shift % 7} día(s) ⇒ ${DAYS[startIdx]} + ${shift % 7} = ${ans}.`,
        timeSec: 24
      };
    },

    t4_consecutive: () => {
      const mid = randInt(8, 22);
      const sum = mid * 3;
      const askMax = Math.random() < 0.5;
      const ans = askMax ? mid + 1 : mid - 1;
      return {
        key: `t4_con_${mid}_${askMax}`,
        category: 'Lógica Numérica',
        prompt: `La suma de 3 números consecutivos es ${sum}. ¿Cuál es el ${askMax ? 'mayor' : 'menor'} de los tres?`,
        options: makeNumericOptions(ans, [-3, -2, -1, 1, 2, 3]),
        answer: String(ans),
        explain: `El central es ${sum} : 3 = ${mid} ⇒ son ${mid - 1}, ${mid} y ${mid + 1}.`,
        timeSec: 24
      };
    },

    t4_double_plus: () => {
      const start = randInt(2, 5);
      const add = pick([1, 2, 3]);
      const seq = [start];
      for (let i = 0; i < 3; i++) seq.push(seq[i] * 2 + add);
      const ans = seq[3] * 2 + add;
      return {
        key: `t4_dp_${start}_${add}`,
        category: 'Patrón Oculto',
        prompt: `Completa la serie:  ${seq.join(',  ')},  ¿?`,
        options: makeNumericOptions(ans, [-4, -2, -1, 1, 2, 4]),
        answer: String(ans),
        explain: `Regla: (anterior × 2) + ${add} ⇒ ${seq[3]} × 2 + ${add} = ${ans}.`,
        timeSec: 26
      };
    },

    t4_signed_mul: () => {
      const a = randInt(-9, -2);
      const b = randInt(-7, -2);
      const c = randInt(5, 22);
      const ans = a * b - c;
      return {
        key: `t4_sm_${a}_${b}_${c}`,
        category: 'Enteros y Signos',
        prompt: `Calcula:  (${a}) × (${b}) − ${c}`,
        options: makeNumericOptions(ans, [-a * b * 2, -6, -3, 3, 6, 10]),
        answer: String(ans),
        explain: `(${a}) × (${b}) = ${a * b}; luego ${a * b} − ${c} = ${ans}.`,
        timeSec: 22
      };
    },

    t4_pct_inverse: () => {
      const pct = pick([10, 20, 25, 50]);
      const mult = 100 / pct;
      const part = randInt(6, 22);
      const ans = part * mult;
      return {
        key: `t4_pi_${pct}_${part}`,
        category: 'Porcentaje Inverso',
        prompt: `Si el ${pct} % de la batería son ${part} unidades, ¿cuál es la capacidad total (100 %)?`,
        options: makeNumericOptions(ans, [-20, -10, -5, 5, 10, 20]),
        answer: String(ans),
        explain: `Como ${pct} % es 1/${mult} del total: ${part} × ${mult} = ${ans}.`,
        timeSec: 24
      };
    },

    // --- NIVEL 5 ---
    t5_comb_power: () => {
      const p = randInt(3, 7);
      const a = randInt(2, 6);
      const b = randInt(2, 7);
      const c = randInt(b + 2, b + 6);
      const ans = p * p - a * (b - c);
      return {
        key: `t5_cp_${p}_${a}_${b}_${c}`,
        category: 'Combinada Crítica',
        prompt: `Calcula:  ${p}² − ${a} × (${b} − ${c})`,
        options: makeNumericOptions(ans, [-8, -4, -2, 2, 4, 10]),
        answer: String(ans),
        explain: `${p}² = ${p * p}; (${b} − ${c}) = ${b - c}; −${a}×(${b - c}) = +${-a * (b - c)} ⇒ ${ans}.`,
        timeSec: 26
      };
    },

    t5_handshakes: () => {
      const n = randInt(4, 8);
      const ans = (n * (n - 1)) / 2;
      return {
        key: `t5_hs_${n}`,
        category: 'Combinatoria Lógica',
        prompt: `En una estación hay ${n} pilotos y todos saludan una vez a cada uno de los demás. ¿Cuántos saludos hay en total?`,
        options: makeNumericOptions(ans, [n * n - ans, -4, -2, 2, 4, n]),
        answer: String(ans),
        explain: `Cada uno saluda a ${n - 1} pilotos y dividimos entre 2: (${n} × ${n - 1}) : 2 = ${ans}.`,
        timeSec: 26
      };
    },

    t5_age_riddle: () => {
      const age = randInt(11, 20);
      const back = randInt(2, 5);
      const mult = pick([2, 3, 4]);
      const rhs = mult * (age - back);
      return {
        key: `t5_age_${age}_${back}_${mult}`,
        category: 'Acertijo de Edades',
        prompt: `${mult === 2 ? 'El doble' : (mult === 3 ? 'El triple' : 'El cuádruple')} de mi edad hace ${back} años es ${rhs}. ¿Cuántos años tengo hoy?`,
        options: makeNumericOptions(age, [-3, -2, -1, 1, 2, 4]),
        answer: String(age),
        explain: `${rhs} : ${mult} = ${age - back} (hace ${back} años) ⇒ hoy tengo ${age - back} + ${back} = ${age}.`,
        timeSec: 26
      };
    },

    t5_div_signed: () => {
      const d = pick([2, 3, 4, 5, 6]);
      const q = randInt(4, 11);
      const a = d * q;
      const b = randInt(-6, -2);
      const c = randInt(2, 6);
      const ans = -q + b * c;
      return {
        key: `t5_ds_${a}_${d}_${b}_${c}`,
        category: 'Cálculo Extremo',
        prompt: `Calcula:  (−${a}) : ${d} + (${b}) × ${c}`,
        options: makeNumericOptions(ans, [-6, -4, -2, 2, 4, 8]),
        answer: String(ans),
        explain: `(−${a}) : ${d} = −${q} y (${b}) × ${c} = ${b * c} ⇒ −${q} + (${b * c}) = ${ans}.`,
        timeSec: 26
      };
    },

    t5_quadratic_series: () => {
      const offset = randInt(1, 5);
      const seq = [1, 2, 3, 4, 5].map((n) => n * n + offset);
      const ans = 36 + offset;
      return {
        key: `t5_qs_${offset}`,
        category: 'Serie Cuadrática',
        prompt: `Descubre el patrón:  ${seq.join(',  ')},  ¿?`,
        options: makeNumericOptions(ans, [-4, -2, -1, 1, 2, 5]),
        answer: String(ans),
        explain: `Son cuadrados + ${offset} (1²+${offset}, 2²+${offset}..., 6²+${offset} = ${ans}).`,
        timeSec: 28
      };
    }
  };

  const TIER_POOLS = {
    1: ['t1_addsub', 't1_mul', 't1_series_arith', 't1_clock', 't1_unit_price', 't1_intruder'],
    2: ['t2_hierarchy', 't2_integers', 't2_growing_series', 't2_percent_discount', 't2_order_logic', 't2_guess_number'],
    3: ['t3_pow_root', 't3_combined_paren', 't3_fibo_dynamic', 't3_mcm_sensors', 't3_div_mental', 't3_reverse_op'],
    4: ['t4_equation', 't4_weekdays', 't4_consecutive', 't4_double_plus', 't4_signed_mul', 't4_pct_inverse'],
    5: ['t5_comb_power', 't5_handshakes', 't5_age_riddle', 't5_div_signed', 't5_quadratic_series']
  };

  async function loadExternalPacks() {
    try {
      const res = await fetch('./extra-questions.json', { cache: 'no-store' });
      if (!res.ok) return;
      const data = await res.json();
      if (data && Array.isArray(data.packs)) {
        externalPacks = data.packs;
      }
    } catch (_) {}
  }

  function pickExternalForTier(tier, seenSet) {
    const candidates = [];
    for (const pack of externalPacks) {
      if (tier >= (pack.minTier || 1) && tier <= (pack.maxTier || 5)) {
        for (const q of (pack.questions || [])) {
          const key = `ext_${q.id || q.prompt}`;
          if (!seenSet.has(key)) {
            candidates.push({ ...q, key, options: shuffle(q.options) });
          }
        }
      }
    }
    return candidates.length ? pick(candidates) : null;
  }

  window.NovaChallenges = {
    loadExternalPacks,

    /**
     * Genera un reto único (evitando repetir preguntas ya vistas y evitando dos categorías idénticas seguidas).
     * @param {number} tier Nivel del planeta (1-5)
     * @param {string[]} seenKeys Historial reciente de preguntas vistas por el jugador
     * @param {number} playerLevel Nivel actual del piloto (desbloquea progresivamente variedad de niveles superiores)
     */
    generate(tier, seenKeys = [], playerLevel = 1) {
      const baseTier = Math.max(1, Math.min(5, Number(tier) || 1));
      const seenSet = new Set(Array.isArray(seenKeys) ? seenKeys : []);

      // 18% de probabilidad de sacar una pregunta fresca del paquete externo actualizable (sin repetir)
      if (Math.random() < 0.18) {
        const ext = pickExternalForTier(baseTier, seenSet);
        if (ext && ext.category !== lastCategory) {
          lastCategory = ext.category;
          return ext;
        }
      }

      // Evolución progresiva: al subir de nivel, mezcla un 20% de retos de un nivel superior para mantener frescura
      let effectiveTier = baseTier;
      if (playerLevel >= 3 && baseTier < 5 && Math.random() < 0.22) {
        effectiveTier = baseTier + 1;
      }

      const pool = TIER_POOLS[effectiveTier] || TIER_POOLS[1];
      let best = null;

      for (let attempt = 0; attempt < 24; attempt++) {
        const genName = pick(pool);
        const q = GENERATORS[genName]();
        best = q;
        if (!seenSet.has(q.key) && q.category !== lastCategory) {
          lastCategory = q.category;
          return q;
        }
      }

      lastCategory = best.category;
      return best;
    }
  };
})();
