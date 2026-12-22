/**
 * NOVA CALC — Odisea Galáctica
 * Datos del universo: clases de piloto, planetas/sectores, enemigos, jefes y tienda del Hangar.
 */
window.NOVA_DATA = {
  CLASSES: {
    guerrero: {
      id: 'guerrero',
      name: 'Ingeniero Cibernético',
      icon: '🤖',
      desc: '+25 Casco máximo y blindaje reforzado desde el inicio.',
      bonusHp: 25,
      bonusAtk: 2,
      critMult: 1.65,
      creditMult: 1.0,
      startItems: { repair: 2, scanner: 1, shieldCell: 1 }
    },
    mago: {
      id: 'mago',
      name: 'Piloto Cuántico',
      icon: '⚡',
      desc: '+4 Ataque base y ataques críticos de Plasma devastadores.',
      bonusHp: 0,
      bonusAtk: 4,
      critMult: 1.9,
      creditMult: 1.0,
      startItems: { repair: 1, scanner: 2, shieldCell: 1 }
    },
    explorador: {
      id: 'explorador',
      name: 'Explorador Estelar',
      icon: '🧭',
      desc: '+30% Créditos de botín en combate y 2 Escáneres 50/50 extra.',
      bonusHp: 10,
      bonusAtk: 2,
      critMult: 1.7,
      creditMult: 1.3,
      startItems: { repair: 1, scanner: 3, shieldCell: 1 }
    }
  },

  ZONES: [
    {
      id: 0,
      code: 'S-01',
      name: 'Estación Lunar Alpha',
      subtitle: 'Cálculo rápido y series básicas',
      tier: 1,
      icon: '🛰️',
      color: '#38bdf8',
      x: 115,
      y: 265,
      battlesToBoss: 2,
      enemies: [
        { name: 'Dron Descarriado', icon: '🛸', hp: 55, atk: 10, xp: 35, credits: 30, score: 120 },
        { name: 'Torreta Oxidada', icon: '📡', hp: 65, atk: 12, xp: 42, credits: 35, score: 140 }
      ],
      boss: {
        name: 'Centinela MK-I',
        icon: '🤖',
        title: 'JEFE DE SECTOR',
        hp: 105,
        atk: 16,
        xp: 90,
        credits: 85,
        score: 350,
        quote: '«Escaneando intruso... Demuestra tu cálculo para pasar.»'
      }
    },
    {
      id: 1,
      code: 'S-02',
      name: 'Cinturón de Asteroides',
      subtitle: 'Enteros, jerarquía y porcentajes ágiles',
      tier: 2,
      icon: '☄️',
      color: '#a78bfa',
      x: 290,
      y: 135,
      battlesToBoss: 2,
      enemies: [
        { name: 'Sonda Minera', icon: '⚙️', hp: 85, atk: 15, xp: 55, credits: 48, score: 190 },
        { name: 'Chatarrero Pirata', icon: '🚀', hp: 95, atk: 17, xp: 62, credits: 56, score: 220 }
      ],
      boss: {
        name: 'Capitán Krag-7',
        icon: '👾',
        title: 'JEFE PIRATA',
        hp: 150,
        atk: 21,
        xp: 130,
        credits: 130,
        score: 520,
        quote: '«¡Nadie cruza mi cinturón sin pagar en créditos o en neuronas!»'
      }
    },
    {
      id: 2,
      code: 'S-03',
      name: 'Planeta Rojo K-9',
      subtitle: 'Potencias, raíces y deducción lógica',
      tier: 3,
      icon: '🔴',
      color: '#fb7185',
      x: 495,
      y: 255,
      battlesToBoss: 3,
      enemies: [
        { name: 'Autómata de Arena', icon: '🦾', hp: 120, atk: 20, xp: 78, credits: 70, score: 280 },
        { name: 'Cazador Térmico', icon: '🔥', hp: 135, atk: 23, xp: 88, credits: 80, score: 310 }
      ],
      boss: {
        name: 'Coloso de Magma',
        icon: '🌋',
        title: 'GUARDIÁN PLANETARIO',
        hp: 210,
        atk: 27,
        xp: 185,
        credits: 180,
        score: 750,
        quote: '«Mi núcleo arde a mil grados. ¿Resiste tu mente la presión?»'
      }
    },
    {
      id: 3,
      code: 'S-04',
      name: 'Nebulosa Cuántica',
      subtitle: 'Ecuaciones mentales, secuencias y lógica',
      tier: 4,
      icon: '🌌',
      color: '#34d399',
      x: 690,
      y: 125,
      battlesToBoss: 3,
      enemies: [
        { name: 'Espectro de Datos', icon: '💠', hp: 165, atk: 26, xp: 105, credits: 98, score: 380 },
        { name: 'IA Corrupta', icon: '🧠', hp: 180, atk: 29, xp: 120, credits: 112, score: 420 }
      ],
      boss: {
        name: 'Oráculo Binario',
        icon: '🔮',
        title: 'SUPREMA IA',
        hp: 280,
        atk: 34,
        xp: 250,
        credits: 250,
        score: 1050,
        quote: '«He calculado 10 millones de futuros. En casi todos pierdes.»'
      }
    },
    {
      id: 4,
      code: 'S-05',
      name: 'Estrella Oscura',
      subtitle: 'Desafío Supremo · Cálculo y Lógica',
      tier: 5,
      icon: '🕳️',
      color: '#fbbf24',
      x: 875,
      y: 235,
      battlesToBoss: 3,
      enemies: [
        { name: 'Guardián del Vacío', icon: '🛡️', hp: 220, atk: 33, xp: 150, credits: 140, score: 520 },
        { name: 'Acorazado Omega', icon: '🛸', hp: 245, atk: 36, xp: 170, credits: 160, score: 600 }
      ],
      boss: {
        name: 'Emperador Singularity',
        icon: '👑',
        title: 'JEFE FINAL DE LA GALAXIA',
        hp: 380,
        atk: 42,
        xp: 400,
        credits: 400,
        score: 1800,
        quote: '«Soy el fin de toda ecuación. ¡Demuestra que mereces liberar la galaxia!»'
      }
    }
  ],

  SHOP: {
    weapons: [
      { id: 'w0', name: 'Bláster de Prácticas', icon: '🔫', atk: 16, price: 0, desc: 'Arma estándar de la academia.' },
      { id: 'w1', name: 'Láser de Pulsos', icon: '⚡', atk: 24, price: 75, desc: '+8 daño base con gran precisión.' },
      { id: 'w2', name: 'Cañón de Iones', icon: '🔵', atk: 34, price: 175, desc: 'Perfora blindajes pesados de asteroides.' },
      { id: 'w3', name: 'Rifle de Plasma Solar', icon: '🔥', atk: 46, price: 320, desc: 'Energía estelar concentrada.' },
      { id: 'w4', name: 'Espada Fotónica Nova', icon: '⚔️', atk: 62, price: 540, desc: 'Arma legendaria contra jefes galácticos.' }
    ],
    shields: [
      { id: 's0', name: 'Casco Básico', icon: '🛡️', hp: 0, def: 0, price: 0, desc: 'Chasis ligero sin blindaje extra.' },
      { id: 's1', name: 'Escudo Deflector I', icon: '🔷', hp: 30, def: 3, price: 70, desc: '+30 Casco máx. y −3 daño recibido.' },
      { id: 's2', name: 'Coraza de Titanio', icon: '🔩', hp: 65, def: 6, price: 170, desc: '+65 Casco máx. y −6 daño recibido.' },
      { id: 's3', name: 'Campo Cuántico', icon: '🌐', hp: 110, def: 10, price: 330, desc: '+110 Casco máx. y −10 daño recibido.' },
      { id: 's4', name: 'Égida de Singularity', icon: '✨', hp: 165, def: 15, price: 560, desc: '+165 Casco máx. y −15 daño recibido.' }
    ],
    consumables: [
      { id: 'repair', name: 'Célula de Reparación', icon: '🧪', price: 30, desc: 'Restaura 45% de tu casco al instante sin perder turno.' },
      { id: 'scanner', name: 'Escáner Lógico 50/50', icon: '🔎', price: 35, desc: 'Elimina 2 opciones incorrectas en la pregunta actual.' },
      { id: 'shieldCell', name: 'Batería de Escudo', icon: '🔋', price: 40, desc: 'Bloquea el 65% del próximo ataque enemigo.' }
    ]
  }
};
