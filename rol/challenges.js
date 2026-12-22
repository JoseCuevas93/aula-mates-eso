/**
 * NOVA CALC — Generador de retos de Cálculo Mental y Lógica General (5 niveles de dificultad)
 * Cada reto devuelve: { category, prompt, options: [4 strings], answer: string, explain: string, timeSec: number }
 */
(function () {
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

  function makeNumericOptions(correct, deltas) {
    const set = new Set([correct]);
    const pool = shuffle(deltas || [-10, -4, -3, -2, -1, 1, 2, 3, 4, 5, 10]);
    for (const d of pool) {
      if (set.size >= 4) break;
      const cand = correct + d;
      if (cand !== correct) set.add(cand);
    }
    let step = 1;
    while (set.size < 4) {
      set.add(correct + step);
      step++;
    }
    return shuffle(Array.from(set).map(String));
  }

  function fmtSigned(n) {
    return n < 0 ? `(${n})` : String(n);
  }

  /* ---------- BANCO DE LÓGICA GENERAL POR NIVEL ---------- */
  const LOGIC_BANK = {
    1: [
      {
        prompt: 'Completa la serie lógica:  3,  6,  9,  12,  ¿?',
        options: ['14', '15', '16', '18'],
        answer: '15',
        explain: 'Se suma 3 en cada paso: 12 + 3 = 15.'
      },
      {
        prompt: 'Completa la serie:  2,  4,  8,  16,  ¿?',
        options: ['24', '30', '32', '36'],
        answer: '32',
        explain: 'Cada número es el doble del anterior: 16 × 2 = 32.'
      },
      {
        prompt: 'Si 3 drones cuestan 18 créditos, ¿cuánto cuestan 5 drones?',
        options: ['25', '28', '30', '35'],
        answer: '30',
        explain: 'Cada dron cuesta 18 : 3 = 6 créditos ⇒ 5 × 6 = 30.'
      },
      {
        prompt: '¿Qué número NO encaja en este grupo?  12,  18,  25,  30',
        options: ['12', '18', '25', '30'],
        answer: '25',
        explain: 'Todos son múltiplos de 6 menos el 25.'
      },
      {
        prompt: 'En una carrera espacial, adelantas al que va 2.º. ¿En qué posición vas ahora?',
        options: ['1.º', '2.º', '3.º', '4.º'],
        answer: '2.º',
        explain: 'Si adelantas al 2.º, pasas a ocupar su puesto: el 2.º.'
      },
      {
        prompt: 'Una nave sale a las 14:40 y tarda 35 minutos. ¿A qué hora llega?',
        options: ['15:05', '15:10', '15:15', '15:25'],
        answer: '15:15',
        explain: '14:40 + 20 min = 15:00; + 15 min = 15:15.'
      }
    ],
    2: [
      {
        prompt: 'Completa la secuencia:  5,  7,  10,  14,  19,  ¿?',
        options: ['24', '25', '26', '27'],
        answer: '25',
        explain: 'Los saltos aumentan de 1 en 1 (+2, +3, +4, +5, +6) ⇒ 19 + 6 = 25.'
      },
      {
        prompt: 'Si el doble de un número más 4 es 20, ¿qué número es?',
        options: ['6', '8', '10', '12'],
        answer: '8',
        explain: '20 − 4 = 16; la mitad de 16 es 8.'
      },
      {
        prompt: 'Un escudo de 80 créditos tiene un 25 % de descuento. ¿Cuánto cuesta?',
        options: ['55', '60', '65', '70'],
        answer: '60',
        explain: 'El 25 % es la cuarta parte: 80 : 4 = 20 ⇒ 80 − 20 = 60.'
      },
      {
        prompt: 'Ana es mayor que Luis, y Carlos es menor que Luis. ¿Quién es el mayor?',
        options: ['Ana', 'Luis', 'Carlos', 'Tienen la misma edad'],
        answer: 'Ana',
        explain: 'Orden de mayor a menor: Ana > Luis > Carlos.'
      },
      {
        prompt: 'Completa la secuencia:  1,  4,  9,  16,  25,  ¿?',
        options: ['30', '34', '36', '42'],
        answer: '36',
        explain: 'Son los cuadrados perfectos: 1², 2², 3², 4², 5², 6² = 36.'
      },
      {
        prompt: 'Si 4 baterías duran 12 horas en total, ¿cuánto duran 7 baterías iguales?',
        options: ['18 h', '20 h', '21 h', '24 h'],
        answer: '21 h',
        explain: 'Cada batería dura 12 : 4 = 3 horas ⇒ 7 × 3 = 21 horas.'
      }
    ],
    3: [
      {
        prompt: 'Secuencia de Fibonacci:  2,  3,  5,  8,  13,  21,  ¿?',
        options: ['29', '32', '34', '36'],
        answer: '34',
        explain: 'Cada término es la suma de los dos anteriores: 13 + 21 = 34.'
      },
      {
        prompt: 'Pienso un número, lo multiplico por 3 y le resto 7: sale 20. ¿Qué número pensé?',
        options: ['7', '8', '9', '11'],
        answer: '9',
        explain: 'Al revés: 20 + 7 = 27; 27 : 3 = 9.'
      },
      {
        prompt: 'Dos robots construyen 2 piezas en 2 minutos. ¿Cuánto tardan 6 robots en construir 6 piezas?',
        options: ['1 min', '2 min', '6 min', '12 min'],
        answer: '2 min',
        explain: 'Cada robot tarda 2 minutos en hacer 1 pieza. Trabajando a la vez, 6 robots hacen 6 piezas en 2 minutos.'
      },
      {
        prompt: 'Una nave vale 120 créditos y sube un 10 %. ¿Cuál es su nuevo precio?',
        options: ['126', '130', '132', '136'],
        answer: '132',
        explain: '10 % de 120 = 12 ⇒ 120 + 12 = 132.'
      },
      {
        prompt: 'Un sensor parpadea cada 6 s y otro cada 8 s. Si coinciden ahora, ¿en cuántos segundos vuelven a coincidir?',
        options: ['14 s', '18 s', '24 s', '48 s'],
        answer: '24 s',
        explain: 'm.c.m.(6, 8) = 24 segundos.'
      },
      {
        prompt: 'Completa el patrón:  81,  27,  9,  3,  ¿?',
        options: ['0', '1', '2', '−1'],
        answer: '1',
        explain: 'Se divide entre 3 en cada paso: 3 : 3 = 1.'
      }
    ],
    4: [
      {
        prompt: 'Completa la serie:  3,  7,  15,  31,  ¿?',
        options: ['47', '59', '62', '63'],
        answer: '63',
        explain: 'Cada número es (el anterior × 2) + 1: 31 × 2 + 1 = 63.'
      },
      {
        prompt: 'Un láser y una pila cuestan 110 € juntos. El láser cuesta 100 € más que la pila. ¿Cuánto cuesta la pila?',
        options: ['5 €', '10 €', '15 €', '20 €'],
        answer: '5 €',
        explain: 'Si la pila cuesta 5 €, el láser cuesta 105 € (100 € más) y suman 110 €.'
      },
      {
        prompt: 'En un cofre hay 3 cajas y dentro de cada caja hay 4 cápsulas. ¿Cuántos objetos hay contando el cofre, cajas y cápsulas?',
        options: ['12', '15', '16', '19'],
        answer: '16',
        explain: '1 cofre + 3 cajas + (3 × 4 = 12 cápsulas) = 16.'
      },
      {
        prompt: 'La suma de tres números consecutivos es 36. ¿Cuál es el mayor de los tres?',
        options: ['11', '12', '13', '14'],
        answer: '13',
        explain: 'El central es 36 : 3 = 12 ⇒ los números son 11, 12 y 13.'
      },
      {
        prompt: 'Si hoy es martes, ¿qué día de la semana será dentro de 16 días?',
        options: ['Miércoles', 'Jueves', 'Viernes', 'Sábado'],
        answer: 'Jueves',
        explain: '16 días = 2 semanas (14 días) + 2 días ⇒ martes + 2 = jueves.'
      },
      {
        prompt: 'Si el 20 % de una energía es 18 unidades, ¿cuál es la energía total (100 %)?',
        options: ['72', '80', '90', '100'],
        answer: '90',
        explain: 'El 20 % es la quinta parte ⇒ 18 × 5 = 90.'
      }
    ],
    5: [
      {
        prompt: 'Completa la serie:  2,  6,  12,  20,  30,  ¿?',
        options: ['40', '42', '44', '48'],
        answer: '42',
        explain: 'Son productos n·(n+1): 1·2, 2·3, 3·4, 4·5, 5·6, 6·7 = 42.'
      },
      {
        prompt: 'Una bacteria duplica su tamaño cada minuto y llena un frasco en 20 minutos. ¿En qué minuto estaba por la mitad?',
        options: ['Minuto 10', 'Minuto 15', 'Minuto 18', 'Minuto 19'],
        answer: 'Minuto 19',
        explain: 'Como se duplica cada minuto, justo 1 minuto antes de llenarse (minuto 19) estaba a la mitad.'
      },
      {
        prompt: 'El triple de mi edad hace 2 años es 33. ¿Cuántos años tengo hoy?',
        options: ['11', '12', '13', '15'],
        answer: '13',
        explain: '33 : 3 = 11 (edad hace 2 años) ⇒ hoy tengo 11 + 2 = 13.'
      },
      {
        prompt: 'En una sala hay 5 pilotos y todos chocan la mano una vez con cada uno de los demás. ¿Cuántos saludos hay en total?',
        options: ['10', '15', '20', '25'],
        answer: '10',
        explain: '5 × 4 : 2 = 10 saludos distintos.'
      },
      {
        prompt: 'Un precio sube un 10 % y luego baja un 10 %. Respecto al inicio, el precio final es...',
        options: ['Igual', '1 % menor', '1 % mayor', '10 % menor'],
        answer: '1 % menor',
        explain: 'Ej. con 100 €: sube a 110 €, baja el 10 % (11 €) y queda en 99 € (1 % menor).'
      },
      {
        prompt: 'Completa la secuencia:  1,  2,  6,  24,  120,  ¿?',
        options: ['240', '480', '600', '720'],
        answer: '720',
        explain: 'Se multiplica por 2, 3, 4, 5 y ahora por 6: 120 × 6 = 720 (factoriales).'
      }
    ]
  };

  /* ---------- GENERADORES PROCEDURALES DE CÁLCULO MENTAL ---------- */
  function genTier1() {
    const roll = Math.random();
    if (roll < 0.32) {
      const q = pick(LOGIC_BANK[1]);
      return { category: 'Lógica', ...q, options: shuffle(q.options), timeSec: 22 };
    }
    if (roll < 0.65) {
      const a = randInt(14, 58);
      const b = randInt(9, 39);
      const add = Math.random() < 0.55;
      const ans = add ? a + b : a - b;
      return {
        category: 'Cálculo Mental',
        prompt: `Calcula rápido:  ${a} ${add ? '+' : '−'} ${b}`,
        options: makeNumericOptions(ans, [-10, -2, -1, 1, 2, 10]),
        answer: String(ans),
        explain: `${a} ${add ? '+' : '−'} ${b} = ${ans}.`,
        timeSec: 18
      };
    }
    const a = randInt(3, 9);
    const b = randInt(4, 12);
    const ans = a * b;
    return {
      category: 'Multiplicación',
      prompt: `Calcula:  ${a} × ${b}`,
      options: makeNumericOptions(ans, [-a, -b, -2, 2, a, b]),
      answer: String(ans),
      explain: `${a} × ${b} = ${ans}.`,
      timeSec: 16
    };
  }

  function genTier2() {
    const roll = Math.random();
    if (roll < 0.34) {
      const q = pick(LOGIC_BANK[2]);
      return { category: 'Lógica', ...q, options: shuffle(q.options), timeSec: 24 };
    }
    if (roll < 0.60) {
      const a = randInt(4, 14);
      const b = randInt(2, 7);
      const c = randInt(3, 9);
      const ans = a + b * c;
      const trap = (a + b) * c;
      return {
        category: 'Jerarquía',
        prompt: `Calcula respetando la jerarquía:  ${a} + ${b} × ${c}`,
        options: makeNumericOptions(ans, [trap - ans, -3, -2, 2, 3, 5]),
        answer: String(ans),
        explain: `Primero la multiplicación: ${b} × ${c} = ${b * c}; luego ${a} + ${b * c} = ${ans}.`,
        timeSec: 20
      };
    }
    if (roll < 0.82) {
      const a = randInt(-14, -3);
      const b = randInt(4, 16);
      const sub = Math.random() < 0.5;
      const ans = sub ? a - b : a + b;
      return {
        category: 'Números Enteros',
        prompt: `Calcula:  ${a} ${sub ? '−' : '+'} ${b}`,
        options: makeNumericOptions(ans, [-ans * 2, -4, -2, 2, 4, 6]),
        answer: String(ans),
        explain: `${a} ${sub ? '−' : '+'} ${b} = ${ans}.`,
        timeSec: 18
      };
    }
    const pct = pick([10, 20, 25, 50]);
    const base = pct === 25 ? pick([40, 60, 80, 120, 160]) : pick([40, 60, 80, 120, 140, 200]);
    const ans = (base * pct) / 100;
    return {
      category: 'Porcentaje Mental',
      prompt: `Calcula el ${pct} % de ${base}`,
      options: makeNumericOptions(ans, [-10, -5, -2, 4, 5, 10]),
      answer: String(ans),
      explain: `${pct} % de ${base} = (${base} × ${pct}) : 100 = ${ans}.`,
      timeSec: 20
    };
  }

  function genTier3() {
    const roll = Math.random();
    if (roll < 0.36) {
      const q = pick(LOGIC_BANK[3]);
      return { category: 'Lógica', ...q, options: shuffle(q.options), timeSec: 26 };
    }
    if (roll < 0.62) {
      const base = randInt(2, 6);
      const exp = base <= 3 ? 3 : 2;
      const rootBase = randInt(3, 9);
      const sq = rootBase * rootBase;
      const add = Math.random() < 0.55;
      const pVal = Math.pow(base, exp);
      const ans = add ? pVal + rootBase : pVal - rootBase;
      const expStr = exp === 2 ? '²' : '³';
      return {
        category: 'Potencias y Raíces',
        prompt: `Calcula:  ${base}${expStr} ${add ? '+' : '−'} √${sq}`,
        options: makeNumericOptions(ans, [-4, -2, -1, 1, 2, 5]),
        answer: String(ans),
        explain: `${base}${expStr} = ${pVal} y √${sq} = ${rootBase} ⇒ ${pVal} ${add ? '+' : '−'} ${rootBase} = ${ans}.`,
        timeSec: 22
      };
    }
    if (roll < 0.84) {
      const a = randInt(3, 8);
      const b = randInt(2, 9);
      const c = randInt(4, 12);
      const ans = a * (b - c);
      return {
        category: 'Operación Combinada',
        prompt: `Calcula:  ${a} × (${b} − ${c})`,
        options: makeNumericOptions(ans, [-ans * 2, -a, a, -3, 3, 6]),
        answer: String(ans),
        explain: `${b} − ${c} = ${b - c} ⇒ ${a} × (${b - c}) = ${ans}.`,
        timeSec: 22
      };
    }
    const b = randInt(3, 9);
    const ans = randInt(6, 15);
    const a = b * ans;
    return {
      category: 'División Mental',
      prompt: `Calcula:  ${a} : ${b}`,
      options: makeNumericOptions(ans, [-3, -2, -1, 1, 2, 4]),
      answer: String(ans),
      explain: `${b} × ${ans} = ${a}, así que ${a} : ${b} = ${ans}.`,
      timeSec: 18
    };
  }

  function genTier4() {
    const roll = Math.random();
    if (roll < 0.40) {
      const q = pick(LOGIC_BANK[4]);
      return { category: 'Lógica', ...q, options: shuffle(q.options), timeSec: 28 };
    }
    if (roll < 0.70) {
      const x = randInt(3, 12);
      const m = randInt(2, 5);
      const k = randInt(3, 15);
      const rhs = m * x + k;
      return {
        category: 'Ecuación Mental',
        prompt: `Halla el valor de x:   ${m}x + ${k} = ${rhs}`,
        options: makeNumericOptions(x, [-3, -2, -1, 1, 2, 4]),
        answer: String(x),
        explain: `${m}x = ${rhs} − ${k} = ${m * x} ⇒ x = ${m * x} : ${m} = ${x}.`,
        timeSec: 22
      };
    }
    const a = randInt(-9, -2);
    const b = randInt(-6, -2);
    const c = randInt(4, 18);
    const ans = a * b - c;
    return {
      category: 'Enteros y Signos',
      prompt: `Calcula:  ${fmtSigned(a)} × ${fmtSigned(b)} − ${c}`,
      options: makeNumericOptions(ans, [-a * b * 2, -6, -3, 3, 6, 10]),
      answer: String(ans),
      explain: `(${a}) × (${b}) = ${a * b}; luego ${a * b} − ${c} = ${ans}.`,
      timeSec: 22
    };
  }

  function genTier5() {
    const roll = Math.random();
    if (roll < 0.44) {
      const q = pick(LOGIC_BANK[5]);
      return { category: 'Lógica Suprema', ...q, options: shuffle(q.options), timeSec: 30 };
    }
    if (roll < 0.72) {
      const p = randInt(3, 6);
      const a = randInt(2, 5);
      const b = randInt(3, 7);
      const c = randInt(8, 13);
      const ans = p * p - a * (b - c);
      return {
        category: 'Combinada Crítica',
        prompt: `Calcula:  ${p}² − ${a} × (${b} − ${c})`,
        options: makeNumericOptions(ans, [-8, -4, -2, 2, 4, 10]),
        answer: String(ans),
        explain: `${p}² = ${p * p}; (${b} − ${c}) = ${b - c}; −${a} × (${b - c}) = +${-a * (b - c)} ⇒ ${ans}.`,
        timeSec: 26
      };
    }
    const d = pick([2, 3, 4, 5]);
    const q = randInt(4, 10);
    const a = d * q;
    const b = randInt(-5, -2);
    const c = randInt(2, 6);
    const ans = -q + b * c;
    return {
      category: 'Cálculo Extremo',
      prompt: `Calcula:  (−${a}) : ${d} + (${b}) × ${c}`,
      options: makeNumericOptions(ans, [-6, -4, -2, 2, 4, 8]),
      answer: String(ans),
      explain: `(−${a}) : ${d} = −${q}; (${b}) × ${c} = ${b * c} ⇒ −${q} + (${b * c}) = ${ans}.`,
      timeSec: 26
    };
  }

  window.NovaChallenges = {
    generate(tier) {
      const t = Math.max(1, Math.min(5, Number(tier) || 1));
      if (t === 1) return genTier1();
      if (t === 2) return genTier2();
      if (t === 3) return genTier3();
      if (t === 4) return genTier4();
      return genTier5();
    }
  };
})();
