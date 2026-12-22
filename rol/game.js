/**
 * NOVA CALC — Odisea Galáctica
 * Motor principal del Juego de Rol Espacial por turnos.
 */
(function () {
  const DATA = window.NOVA_DATA;
  const CLASSES = DATA.CLASSES;
  const ZONES = DATA.ZONES;
  const SHOP = DATA.SHOP;

  /* ---------- SONIDOS SINTETIZADOS WEBAUDIO ---------- */
  const SFX = {
    enabled: true,
    ctx: null,
    init() {
      if (!this.ctx && (window.AudioContext || window.webkitAudioContext)) {
        this.ctx = new (window.AudioContext || window.webkitAudioContext)();
      }
    },
    tone(freq, dur, type = 'sine', vol = 0.08, delay = 0) {
      if (!this.enabled) return;
      try {
        this.init();
        if (!this.ctx) return;
        if (this.ctx.state === 'suspended') this.ctx.resume();
        const t = this.ctx.currentTime + delay;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = type;
        osc.frequency.setValueAtTime(freq, t);
        gain.gain.setValueAtTime(vol, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(t);
        osc.stop(t + dur + 0.02);
      } catch (_) {}
    },
    laser() { this.tone(760, 0.07, 'sawtooth', 0.06, 0); this.tone(420, 0.11, 'sawtooth', 0.05, 0.06); },
    crit() { this.tone(880, 0.08, 'triangle', 0.09, 0); this.tone(1174, 0.12, 'sawtooth', 0.08, 0.07); this.tone(587, 0.16, 'triangle', 0.07, 0.15); },
    shield() { this.tone(440, 0.09, 'sine', 0.08, 0); this.tone(660, 0.14, 'sine', 0.08, 0.08); },
    hit() { this.tone(190, 0.14, 'sawtooth', 0.08, 0); this.tone(125, 0.18, 'square', 0.06, 0.09); },
    buy() { this.tone(523, 0.07, 'triangle', 0.08, 0); this.tone(784, 0.12, 'triangle', 0.08, 0.07); },
    win() { [523, 659, 784, 1046].forEach((f, i) => this.tone(f, 0.14, 'triangle', 0.08, i * 0.09)); },
    lose() { [330, 277, 220].forEach((f, i) => this.tone(f, 0.18, 'sawtooth', 0.06, i * 0.13)); }
  };

  /* ---------- ESTADO GLOBAL ---------- */
  let authMode = 'login';
  let selectedClass = 'guerrero';
  let activeTab = 'map';
  let currentUser = null;
  let combat = null;
  let qTimerHandle = null;

  /* ---------- HELPERS DE ESTADÍSTICAS Y ESTADO RPG ---------- */
  function getClassInfo(clsId) {
    return CLASSES[clsId] || CLASSES.guerrero;
  }

  function getWeapon(id) {
    return SHOP.weapons.find((w) => w.id === id) || SHOP.weapons[0];
  }

  function getShield(id) {
    return SHOP.shields.find((s) => s.id === id) || SHOP.shields[0];
  }

  function ensureRpgState(user) {
    const cls = getClassInfo(user.clase);
    const raw = (user.estado_json && typeof user.estado_json === 'object') ? user.estado_json : {};
    const weaponId = raw.weaponId || 'w0';
    const shieldId = raw.shieldId || 's0';
    const stats = computeStats(user.nivel || 1, user.clase, weaponId, shieldId);

    const state = {
      credits: typeof raw.credits === 'number' ? raw.credits : 35,
      hp: typeof raw.hp === 'number' ? Math.max(1, Math.min(stats.maxHp, raw.hp)) : stats.maxHp,
      selectedZone: typeof raw.selectedZone === 'number' ? raw.selectedZone : 0,
      unlockedZone: typeof raw.unlockedZone === 'number' ? raw.unlockedZone : 0,
      zoneWins: Array.isArray(raw.zoneWins) && raw.zoneWins.length === ZONES.length ? raw.zoneWins.slice() : ZONES.map(() => 0),
      bossesDefeated: Array.isArray(raw.bossesDefeated) ? raw.bossesDefeated.slice() : [],
      weaponId,
      shieldId,
      ownedWeapons: Array.isArray(raw.ownedWeapons) && raw.ownedWeapons.length ? raw.ownedWeapons.slice() : ['w0'],
      ownedShields: Array.isArray(raw.ownedShields) && raw.ownedShields.length ? raw.ownedShields.slice() : ['s0'],
      items: {
        repair: raw.items && typeof raw.items.repair === 'number' ? raw.items.repair : cls.startItems.repair,
        scanner: raw.items && typeof raw.items.scanner === 'number' ? raw.items.scanner : cls.startItems.scanner,
        shieldCell: raw.items && typeof raw.items.shieldCell === 'number' ? raw.items.shieldCell : cls.startItems.shieldCell
      },
      totalWins: Number(raw.totalWins || 0),
      bestStreak: Number(raw.bestStreak || 0),
      seenKeys: Array.isArray(raw.seenKeys) ? raw.seenKeys.slice(-120) : []
    };
    if (state.selectedZone > state.unlockedZone) state.selectedZone = state.unlockedZone;
    return state;
  }

  function computeStats(level, claseId, weaponId, shieldId) {
    const cls = getClassInfo(claseId);
    const w = getWeapon(weaponId);
    const s = getShield(shieldId);
    const lvl = Math.max(1, Number(level) || 1);
    return {
      maxHp: 100 + cls.bonusHp + (lvl - 1) * 14 + s.hp,
      atk: w.atk + cls.bonusAtk + (lvl - 1) * 3,
      def: s.def + Math.floor((lvl - 1) / 2),
      critMult: cls.critMult,
      creditMult: cls.creditMult
    };
  }

  async function persistState(rpgState, extraPatch = {}) {
    currentUser = await RolStorage.saveProgress({
      ...extraPatch,
      estado_json: rpgState
    });
    return currentUser;
  }

  /* ---------- UI: AUTENTICACIÓN ---------- */
  function initClassPicker() {
    const wrap = document.getElementById('class-picker');
    wrap.innerHTML = '';
    Object.values(CLASSES).forEach((cls) => {
      const div = document.createElement('div');
      div.className = 'class-opt' + (cls.id === selectedClass ? ' selected' : '');
      div.innerHTML = `
        <span class="ci">${cls.icon}</span>
        <div>
          <strong>${cls.name}</strong>
          <small>${cls.desc}</small>
        </div>
      `;
      div.onclick = () => {
        selectedClass = cls.id;
        wrap.querySelectorAll('.class-opt').forEach((el) => el.classList.remove('selected'));
        div.classList.add('selected');
      };
      wrap.appendChild(div);
    });
  }

  function setAuthMode(mode) {
    authMode = mode;
    document.getElementById('tab-login').classList.toggle('active', mode === 'login');
    document.getElementById('tab-register').classList.toggle('active', mode === 'register');
    document.getElementById('register-fields').classList.toggle('hidden', mode !== 'register');
    document.getElementById('btn-auth-submit').textContent = mode === 'login' ? 'Despegar 🚀' : 'Crear Piloto y Despegar 🚀';
    const al = document.getElementById('auth-alert');
    al.className = 'alert-msg';
  }

  /* ---------- UI: MAPA ESTELAR SVG ---------- */
  function renderStarMap(rpg) {
    const svg = document.getElementById('star-map-svg');
    let routesSvg = '';
    for (let i = 0; i < ZONES.length - 1; i++) {
      const a = ZONES[i];
      const b = ZONES[i + 1];
      const unlocked = i + 1 <= rpg.unlockedZone;
      routesSvg += `
        <line x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}"
          stroke="${unlocked ? '#38bdf8' : '#334155'}"
          stroke-width="${unlocked ? 3.5 : 2}"
          stroke-dasharray="${unlocked ? '0' : '8 7'}"
          opacity="${unlocked ? 0.72 : 0.45}" />
      `;
    }

    let nodesSvg = '';
    ZONES.forEach((z) => {
      const unlocked = z.id <= rpg.unlockedZone;
      const selected = z.id === rpg.selectedZone;
      const bossDone = rpg.bossesDefeated.includes(z.id);

      nodesSvg += `
        <g class="planet-node ${unlocked ? '' : 'locked'}" data-zone="${z.id}" transform="translate(${z.x}, ${z.y})">
          ${selected ? `<circle r="48" fill="${z.color}" class="planet-pulse" />` : ''}
          <circle r="34" fill="${unlocked ? '#0f1b38' : '#090e1d'}"
            stroke="${selected ? '#fbbf24' : (unlocked ? z.color : '#475569')}"
            stroke-width="${selected ? 4 : 2.5}" />
          <text y="9" text-anchor="middle" font-size="26">${unlocked ? z.icon : '🔒'}</text>
          ${bossDone ? `<text x="26" y="-22" text-anchor="middle" font-size="16">⭐</text>` : ''}
          ${selected ? `<text x="-30" y="-24" text-anchor="middle" font-size="18">🚀</text>` : ''}
          <rect x="-74" y="42" width="148" height="24" rx="12" fill="rgba(5,9,22,0.88)" stroke="${selected ? '#fbbf24' : 'rgba(148,163,184,0.28)'}" stroke-width="1.2" />
          <text y="58" text-anchor="middle" fill="${unlocked ? '#f8fafc' : '#64748b'}" font-size="11.5" font-weight="800">${z.name}</text>
        </g>
      `;
    });

    svg.innerHTML = `
      <g opacity="0.5">
        <circle cx="70" cy="60" r="1.5" fill="#fff"/>
        <circle cx="210" cy="295" r="2" fill="#38bdf8"/>
        <circle cx="410" cy="70" r="1.5" fill="#fff"/>
        <circle cx="580" cy="315" r="2" fill="#a78bfa"/>
        <circle cx="780" cy="60" r="1.5" fill="#fbbf24"/>
        <circle cx="920" cy="90" r="2" fill="#fff"/>
      </g>
      ${routesSvg}
      ${nodesSvg}
    `;

    svg.querySelectorAll('.planet-node').forEach((node) => {
      node.addEventListener('click', async () => {
        const zId = Number(node.getAttribute('data-zone'));
        if (zId > rpg.unlockedZone) return;
        rpg.selectedZone = zId;
        await persistState(rpg);
        renderGameUI();
      });
    });
  }

  /* ---------- UI: PANEL PRINCIPAL ---------- */
  function renderGameUI() {
    if (!currentUser) return;
    const rpg = ensureRpgState(currentUser);
    const cls = getClassInfo(currentUser.clase);
    const stats = computeStats(currentUser.nivel, currentUser.clase, rpg.weaponId, rpg.shieldId);
    if (rpg.hp > stats.maxHp) rpg.hp = stats.maxHp;

    // HUD
    document.getElementById('hud-avatar').textContent = cls.icon;
    document.getElementById('hud-name').textContent = currentUser.username;
    document.getElementById('hud-lvl').textContent = `NV. ${currentUser.nivel}`;
    document.getElementById('hud-class').textContent = `${cls.name} · ATQ ${stats.atk} · DEF ${stats.def}`;

    const hpPct = Math.max(0, Math.min(100, Math.round((rpg.hp / stats.maxHp) * 100)));
    document.getElementById('hud-hp-txt').textContent = `HP ${rpg.hp}/${stats.maxHp}`;
    const hpBar = document.getElementById('hud-hp-bar');
    hpBar.style.width = `${hpPct}%`;
    hpBar.classList.toggle('low', hpPct <= 30);

    const xpInLvl = (currentUser.xp || 0) % 100;
    document.getElementById('hud-xp-txt').textContent = `XP ${xpInLvl}/100`;
    document.getElementById('hud-xp-bar').style.width = `${xpInLvl}%`;

    document.getElementById('hud-credits').textContent = `🪙 ${rpg.credits}`;
    document.getElementById('hud-score').textContent = `⭐ ${currentUser.puntos || 0} pts`;

    // Zone panel
    const z = ZONES[rpg.selectedZone] || ZONES[0];
    const winsInZone = rpg.zoneWins[z.id] || 0;
    const bossReady = winsInZone >= z.battlesToBoss;
    const bossDefeated = rpg.bossesDefeated.includes(z.id);

    document.getElementById('zone-icon').textContent = z.icon;
    document.getElementById('zone-code').textContent = `${z.code} · DIFICULTAD ${z.tier}/5`;
    document.getElementById('zone-name').textContent = z.name;
    document.getElementById('zone-sub').textContent = z.subtitle;

    const progPct = Math.min(100, Math.round((winsInZone / z.battlesToBoss) * 100));
    document.getElementById('zone-boss-label').textContent = bossDefeated
      ? `⭐ Jefe derrotado: ${z.boss.name}`
      : (bossReady ? `🚨 ¡Jefe localizado: ${z.boss.name}!` : `Patrullas para localizar al Jefe`);
    document.getElementById('zone-boss-count').textContent = bossDefeated ? 'COMPLETADO' : `${Math.min(winsInZone, z.battlesToBoss)} / ${z.battlesToBoss}`;
    document.getElementById('zone-boss-bar').style.width = `${bossDefeated ? 100 : progPct}%`;

    const btnBoss = document.getElementById('btn-boss');
    btnBoss.disabled = !bossReady;
    btnBoss.textContent = bossDefeated
      ? `👑 Revancha contra ${z.boss.name}`
      : (bossReady ? `👑 Desafiar a ${z.boss.name}` : `🔒 Completa ${z.battlesToBoss - winsInZone} patrulla(s) más`);

    const btnHeal = document.getElementById('btn-base-heal');
    btnHeal.disabled = rpg.hp >= stats.maxHp;
    btnHeal.textContent = rpg.hp >= stats.maxHp
      ? '✅ Casco al 100 %'
      : `🔧 Reparar Casco al 100 % en Base (Gratis)`;

    const w = getWeapon(rpg.weaponId);
    const s = getShield(rpg.shieldId);
    document.getElementById('gear-summary').innerHTML = `
      <div>Arma equipada: <strong>${w.icon} ${w.name}</strong> (ATQ ${w.atk})</div>
      <div>Escudo equipado: <strong>${s.icon} ${s.name}</strong> (HP +${s.hp}, DEF ${s.def})</div>
      <div>Inventario: <strong>🧪 ${rpg.items.repair}</strong> · <strong>🔎 ${rpg.items.scanner}</strong> · <strong>🔋 ${rpg.items.shieldCell}</strong></div>
    `;

    // Aviso de mejora disponible en el Hangar
    const canUpgradeWeapon = SHOP.weapons.some((item) => !rpg.ownedWeapons.includes(item.id) && rpg.credits >= item.price);
    const canUpgradeShield = SHOP.shields.some((item) => !rpg.ownedShields.includes(item.id) && rpg.credits >= item.price);
    document.getElementById('shop-upgrade-badge').classList.toggle('hidden', !(canUpgradeWeapon || canUpgradeShield));

    // Guía clara de Misión Actual
    const mBanner = document.getElementById('mission-banner');
    const mEmoji = document.getElementById('mission-emoji');
    const mKicker = document.getElementById('mission-kicker');
    const mDesc = document.getElementById('mission-desc');
    const mBtn = document.getElementById('btn-mission-go');
    const lowHp = hpPct < 40;

    mBanner.classList.toggle('boss-alert', bossReady && !bossDefeated && !lowHp);
    if (lowHp) {
      mEmoji.textContent = '🔧';
      mKicker.textContent = 'CASCO DAÑADO';
      mDesc.textContent = `Tu nave está al ${hpPct} %. Repara gratis en la estación antes de volver a combatir.`;
      mBtn.textContent = '🔧 Reparar 100 % Gratis';
      mBtn.onclick = () => document.getElementById('btn-base-heal').click();
    } else if (bossReady && !bossDefeated) {
      mEmoji.textContent = '🚨';
      mKicker.textContent = '¡JEFE LOCALIZADO!';
      mDesc.textContent = `Derrota a ${z.boss.name} en ${z.name} para desbloquear el siguiente planeta.`;
      mBtn.textContent = `👑 Desafiar a ${z.boss.name}`;
      mBtn.onclick = () => startCombat(true);
    } else if (!bossDefeated) {
      const rem = Math.max(1, z.battlesToBoss - winsInZone);
      mEmoji.textContent = '🎯';
      mKicker.textContent = `MISIÓN EN ${z.name.toUpperCase()}`;
      mDesc.textContent = `Gana ${rem} combate(s) de patrulla más para localizar al Jefe ${z.boss.name}.`;
      mBtn.textContent = '▶ ¡A Combatir!';
      mBtn.onclick = () => startCombat(false);
    } else if (rpg.selectedZone < rpg.unlockedZone) {
      const nextZ = ZONES[rpg.unlockedZone];
      mEmoji.textContent = '🌌';
      mKicker.textContent = 'NUEVO PLANETA DESBLOQUEADO';
      mDesc.textContent = `Ya completaste ${z.name}. ¡Viaja a ${nextZ.name} para continuar la odisea!`;
      mBtn.textContent = `🚀 Ir a ${nextZ.name}`;
      mBtn.onclick = async () => {
        rpg.selectedZone = rpg.unlockedZone;
        await persistState(rpg);
        renderGameUI();
      };
    } else {
      mEmoji.textContent = '🏆';
      mKicker.textContent = 'GALAXIA LIBERADA';
      mDesc.textContent = '¡Has vencido a todos los jefes! Sigue combatiendo para batir récords en el Ranking.';
      mBtn.textContent = '▶ Combate Libre';
      mBtn.onclick = () => startCombat(false);
    }

    renderStarMap(rpg);
    renderShop(rpg);
  }

  /* ---------- UI: HANGAR / TIENDA ---------- */
  function showShopMsg(text, ok = true) {
    const el = document.getElementById('shop-alert');
    el.textContent = text;
    el.className = 'alert-msg ' + (ok ? 'ok' : 'err');
  }

  function renderShop(rpg) {
    const wGrid = document.getElementById('shop-weapons');
    wGrid.innerHTML = SHOP.weapons.map((w) => {
      const owned = rpg.ownedWeapons.includes(w.id);
      const eq = rpg.weaponId === w.id;
      const canBuy = rpg.credits >= w.price;
      let btnLabel = eq ? '✅ Equipada' : (owned ? 'Equipar' : `Comprar · 🪙 ${w.price}`);
      return `
        <div class="shop-item ${eq ? 'equipped' : ''}">
          <div>
            <div class="shop-item-top">
              <span class="shop-icon">${w.icon}</span>
              <span class="price-tag">ATQ ${w.atk}</span>
            </div>
            <h4>${w.name}</h4>
            <p>${w.desc}</p>
          </div>
          <button class="btn-buy ${owned ? 'owned' : ''}" data-buy-weapon="${w.id}" ${eq || (!owned && !canBuy) ? 'disabled' : ''}>${btnLabel}</button>
        </div>
      `;
    }).join('');

    const sGrid = document.getElementById('shop-shields');
    sGrid.innerHTML = SHOP.shields.map((s) => {
      const owned = rpg.ownedShields.includes(s.id);
      const eq = rpg.shieldId === s.id;
      const canBuy = rpg.credits >= s.price;
      let btnLabel = eq ? '✅ Equipado' : (owned ? 'Equipar' : `Comprar · 🪙 ${s.price}`);
      return `
        <div class="shop-item ${eq ? 'equipped' : ''}">
          <div>
            <div class="shop-item-top">
              <span class="shop-icon">${s.icon}</span>
              <span class="price-tag">HP +${s.hp} · DEF ${s.def}</span>
            </div>
            <h4>${s.name}</h4>
            <p>${s.desc}</p>
          </div>
          <button class="btn-buy ${owned ? 'owned' : ''}" data-buy-shield="${s.id}" ${eq || (!owned && !canBuy) ? 'disabled' : ''}>${btnLabel}</button>
        </div>
      `;
    }).join('');

    const cGrid = document.getElementById('shop-consumables');
    cGrid.innerHTML = SHOP.consumables.map((c) => {
      const qty = rpg.items[c.id] || 0;
      const canBuy = rpg.credits >= c.price;
      return `
        <div class="shop-item">
          <div>
            <div class="shop-item-top">
              <span class="shop-icon">${c.icon}</span>
              <span class="price-tag">Tienes: ${qty}</span>
            </div>
            <h4>${c.name}</h4>
            <p>${c.desc}</p>
          </div>
          <button class="btn-buy" data-buy-item="${c.id}" ${!canBuy ? 'disabled' : ''}>Comprar · 🪙 ${c.price}</button>
        </div>
      `;
    }).join('');

    wGrid.querySelectorAll('[data-buy-weapon]').forEach((btn) => {
      btn.onclick = async () => {
        const id = btn.getAttribute('data-buy-weapon');
        const w = getWeapon(id);
        const cur = ensureRpgState(currentUser);
        if (!cur.ownedWeapons.includes(id)) {
          if (cur.credits < w.price) return showShopMsg('No tienes créditos suficientes.', false);
          cur.credits -= w.price;
          cur.ownedWeapons.push(id);
        }
        cur.weaponId = id;
        SFX.buy();
        await persistState(cur);
        showShopMsg(`⚡ Has equipado ${w.name}.`, true);
        renderGameUI();
      };
    });

    sGrid.querySelectorAll('[data-buy-shield]').forEach((btn) => {
      btn.onclick = async () => {
        const id = btn.getAttribute('data-buy-shield');
        const s = getShield(id);
        const cur = ensureRpgState(currentUser);
        if (!cur.ownedShields.includes(id)) {
          if (cur.credits < s.price) return showShopMsg('No tienes créditos suficientes.', false);
          cur.credits -= s.price;
          cur.ownedShields.push(id);
        }
        cur.shieldId = id;
        const newStats = computeStats(currentUser.nivel, currentUser.clase, cur.weaponId, cur.shieldId);
        cur.hp = newStats.maxHp;
        SFX.buy();
        await persistState(cur);
        showShopMsg(`🛡️ Has equipado ${s.name} (casco recargado al máximo).`, true);
        renderGameUI();
      };
    });

    cGrid.querySelectorAll('[data-buy-item]').forEach((btn) => {
      btn.onclick = async () => {
        const id = btn.getAttribute('data-buy-item');
        const item = SHOP.consumables.find((x) => x.id === id);
        const cur = ensureRpgState(currentUser);
        if (cur.credits < item.price) return showShopMsg('No tienes créditos suficientes.', false);
        cur.credits -= item.price;
        cur.items[id] = (cur.items[id] || 0) + 1;
        SFX.buy();
        await persistState(cur);
        showShopMsg(`🎒 Has comprado 1 × ${item.name}.`, true);
        renderGameUI();
      };
    });
  }

  /* ---------- UI: LEADERBOARD ---------- */
  async function renderLeaderboards() {
    const containers = [
      document.getElementById('auth-leaderboard'),
      document.getElementById('main-leaderboard')
    ];
    try {
      const players = await RolStorage.getLeaderboard(15);
      const medals = ['🥇', '🥈', '🥉'];
      const html = !players.length
        ? '<p style="color:var(--muted); font-size:0.88rem;">Todavía no hay pilotos en el ranking. ¡Sé el primero!</p>'
        : players.map((p, idx) => {
            const cls = getClassInfo(p.clase);
            const isMe = currentUser && p.id === currentUser.id;
            const pos = idx < 3 ? medals[idx] : `${idx + 1}.º`;
            return `
              <div class="rank-row ${isMe ? 'me' : ''}">
                <div class="rank-left">
                  <span>${pos}</span>
                  <span>${cls.icon}</span>
                  <span>${p.username} <small style="color:var(--muted); font-weight:600;">(Nv.${p.nivel})</small></span>
                </div>
                <div class="rank-right">⭐ ${p.puntos} pts</div>
              </div>
            `;
          }).join('');
      containers.forEach((c) => { if (c) c.innerHTML = html; });
    } catch (err) {
      containers.forEach((c) => {
        if (c) c.innerHTML = `<p style="color:#fda4af; font-size:0.86rem;">Error al cargar ranking: ${err.message}</p>`;
      });
    }
  }

  /* ---------- MOTOR DE COMBATE POR TURNOS ---------- */
  function stopQuestionTimer() {
    if (qTimerHandle) {
      clearInterval(qTimerHandle);
      qTimerHandle = null;
    }
  }

  function flashCard(id, clsName) {
    const el = document.getElementById(id);
    if (!el) return;
    el.classList.remove(clsName);
    void el.offsetWidth;
    el.classList.add(clsName);
    setTimeout(() => el.classList.remove(clsName), 420);
  }

  function showFloatPop(cardId, text, kind = 'dmg') {
    const card = document.getElementById(cardId);
    if (!card) return;
    const pop = document.createElement('div');
    pop.className = `float-pop ${kind}`;
    pop.textContent = text;
    card.appendChild(pop);
    setTimeout(() => pop.remove(), 980);
  }

  function startCombat(isBoss) {
    const rpg = ensureRpgState(currentUser);
    const zone = ZONES[rpg.selectedZone] || ZONES[0];
    const stats = computeStats(currentUser.nivel, currentUser.clase, rpg.weaponId, rpg.shieldId);
    const enemyTemplate = isBoss
      ? zone.boss
      : zone.enemies[Math.floor(Math.random() * zone.enemies.length)];

    combat = {
      zone,
      isBoss,
      rpg,
      stats,
      enemy: { ...enemyTemplate, curHp: enemyTemplate.hp },
      streak: 0,
      shieldReduction: 0,
      currentAction: null,
      currentQuestion: null,
      scannerUsedThisQ: false,
      qStartTs: 0,
      qTotalSec: 20,
      locked: false
    };

    document.getElementById('combat-overlay').classList.remove('hidden');
    document.getElementById('cmb-phase-actions').classList.remove('hidden');
    document.getElementById('cmb-phase-question').classList.add('hidden');
    document.getElementById('cmb-phase-result').classList.add('hidden');

    const intro = isBoss && enemyTemplate.quote
      ? `🚨 ${enemyTemplate.title}: ${enemyTemplate.quote}`
      : `¡${enemyTemplate.name} intercepta tu nave! Elige tu maniobra táctica.`;
    setCombatLog(intro);
    renderCombatHUD();
  }

  function setCombatLog(html) {
    document.getElementById('cmb-log').innerHTML = html;
  }

  function renderCombatHUD() {
    if (!combat) return;
    const { zone, isBoss, rpg, stats, enemy, streak, shieldReduction } = combat;
    const cls = getClassInfo(currentUser.clase);

    document.getElementById('cmb-zone-pill').textContent = `${zone.code} · ${zone.name}`;
    const sp = document.getElementById('cmb-streak-pill');
    sp.classList.toggle('hidden', streak < 2);
    sp.textContent = `🔥 Racha x${streak} (+${Math.min(streak, 5) * 10}% daño)`;

    document.getElementById('cmb-p-sprite').textContent = cls.icon;
    document.getElementById('cmb-p-name').textContent = currentUser.username;
    document.getElementById('cmb-p-stats').textContent = `ATQ ${stats.atk} · DEF ${stats.def}`;
    document.getElementById('cmb-p-shield-tag').textContent = shieldReduction > 0
      ? `Casco · 🛡️ Escudo ${Math.round(shieldReduction * 100)}%`
      : 'Casco';
    document.getElementById('cmb-p-hp-txt').textContent = `${rpg.hp} / ${stats.maxHp}`;
    const pPct = Math.max(0, Math.round((rpg.hp / stats.maxHp) * 100));
    const pBar = document.getElementById('cmb-p-hp-bar');
    pBar.style.width = `${pPct}%`;
    pBar.classList.toggle('low', pPct <= 30);

    const cardEnemy = document.getElementById('card-enemy');
    cardEnemy.classList.toggle('boss', isBoss);
    document.getElementById('cmb-e-sprite').textContent = enemy.icon;
    document.getElementById('cmb-e-name').textContent = enemy.name;
    document.getElementById('cmb-e-sub').textContent = `ATQ ${enemy.atk} · ${isBoss ? (enemy.title || 'JEFE') : 'Hostil'}`;
    document.getElementById('cmb-e-hp-txt').textContent = `${enemy.curHp} / ${enemy.hp}`;
    document.getElementById('cmb-e-hp-bar').style.width = `${Math.max(0, Math.round((enemy.curHp / enemy.hp) * 100))}%`;

    const btnRep = document.getElementById('use-repair');
    btnRep.textContent = `🧪 Reparar (${rpg.items.repair || 0})`;
    btnRep.disabled = (rpg.items.repair || 0) <= 0 || rpg.hp >= stats.maxHp;

    const btnSh = document.getElementById('use-shield-cell');
    btnSh.textContent = `🔋 Escudo Extra (${rpg.items.shieldCell || 0})`;
    btnSh.disabled = (rpg.items.shieldCell || 0) <= 0 || shieldReduction >= 0.65;

    const btnScan = document.getElementById('use-scanner');
    btnScan.textContent = `🔎 Escáner 50/50 (${rpg.items.scanner || 0})`;
    btnScan.disabled = (rpg.items.scanner || 0) <= 0 || combat.scannerUsedThisQ;

    // Previsualización exacta del efecto de cada botón de ataque
    const streakMult = 1 + Math.min(streak, 5) * 0.1;
    const estLaser = Math.round(stats.atk * streakMult);
    const estPlasma = Math.round(stats.atk * stats.critMult * streakMult);
    const estHeal = Math.round(stats.maxHp * 0.30);
    document.getElementById('desc-laser').textContent = `~${estLaser} daño · Reto normal del sector.`;
    document.getElementById('desc-plasma').textContent = `~${estPlasma} daño crítico · Reto más difícil.`;
    document.getElementById('desc-shield').textContent = `+${estHeal} HP y reduce 50 % el golpe · Reto ágil.`;
  }

  function launchAction(actionType) {
    if (!combat || combat.locked) return;
    combat.currentAction = actionType;
    combat.scannerUsedThisQ = false;

    let tier = combat.zone.tier;
    if (actionType === 'plasma') tier = Math.min(5, tier + 1);
    if (actionType === 'shield') tier = Math.max(1, tier - 1);

    const q = window.NovaChallenges.generate(tier, combat.rpg.seenKeys || [], currentUser.nivel || 1);
    if (q.key) {
      combat.rpg.seenKeys = [...(combat.rpg.seenKeys || []), q.key].slice(-120);
    }
    combat.currentQuestion = q;
    combat.qTotalSec = actionType === 'plasma' ? Math.max(14, q.timeSec - 3) : q.timeSec;
    combat.qStartTs = Date.now();

    document.getElementById('cmb-phase-actions').classList.add('hidden');
    document.getElementById('cmb-phase-question').classList.remove('hidden');
    document.getElementById('q-explain').textContent = '';

    const modeTag = actionType === 'plasma'
      ? '💥 PLASMA CRÍTICO'
      : (actionType === 'shield' ? '🛡️ ESCUDO + REPARAR' : '⚡ DISPARO LÁSER');
    document.getElementById('q-cat').textContent = `${modeTag} · ${q.category}`;
    document.getElementById('q-prompt').textContent = q.prompt;

    const optWrap = document.getElementById('q-options');
    optWrap.innerHTML = '';
    q.options.forEach((opt, idx) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'q-opt';
      b.innerHTML = `<span class="opt-key">${idx + 1}</span><span>${opt}</span>`;
      b.dataset.value = opt;
      b.onclick = () => resolveAnswer(opt, b);
      optWrap.appendChild(b);
    });

    renderCombatHUD();
    startQuestionTimer();
  }

  function startQuestionTimer() {
    stopQuestionTimer();
    const total = combat.qTotalSec;
    let left = total;
    const timerEl = document.getElementById('q-timer');
    const fillEl = document.getElementById('q-timer-fill');

    function draw() {
      timerEl.textContent = `⏱ ${Math.ceil(left)}s`;
      timerEl.classList.toggle('urgent', left <= 5);
      fillEl.style.width = `${Math.max(0, (left / total) * 100)}%`;
    }
    draw();

    qTimerHandle = setInterval(() => {
      left -= 0.25;
      draw();
      if (left <= 0) {
        stopQuestionTimer();
        resolveAnswer(null, null);
      }
    }, 250);
  }

  function resolveAnswer(chosen, clickedBtn) {
    if (!combat || combat.locked) return;
    combat.locked = true;
    stopQuestionTimer();

    const q = combat.currentQuestion;
    const ok = chosen !== null && chosen === q.answer;
    const elapsedSec = (Date.now() - combat.qStartTs) / 1000;
    const fast = elapsedSec <= combat.qTotalSec * 0.5;

    const allBtns = document.querySelectorAll('#q-options .q-opt');
    allBtns.forEach((b) => {
      b.disabled = true;
      if (b.dataset.value === q.answer) b.classList.add('correct');
    });
    if (!ok && clickedBtn) clickedBtn.classList.add('wrong');
    document.getElementById('q-explain').textContent = q.explain;

    if (ok) {
      combat.streak += 1;
      if (combat.streak > combat.rpg.bestStreak) combat.rpg.bestStreak = combat.streak;

      if (combat.currentAction === 'shield') {
        const heal = Math.round(combat.stats.maxHp * 0.30);
        combat.rpg.hp = Math.min(combat.stats.maxHp, combat.rpg.hp + heal);
        combat.shieldReduction = Math.max(combat.shieldReduction, 0.50);
        SFX.shield();
        flashCard('card-player', 'flash-good');
        showFloatPop('card-player', `+${heal} HP`, 'heal');
        setCombatLog(`🛡️ ¡Escudo activado! Recuperas <strong>+${heal} HP</strong> y reduces a la mitad el próximo golpe.`);
      } else {
        const streakBonus = 1 + Math.min(combat.streak - 1, 5) * 0.1;
        const speedBonus = fast ? 1.15 : 1.0;
        const base = combat.currentAction === 'plasma'
          ? combat.stats.atk * combat.stats.critMult
          : combat.stats.atk;
        const dmg = Math.max(5, Math.round(base * streakBonus * speedBonus));
        combat.enemy.curHp = Math.max(0, combat.enemy.curHp - dmg);
        if (combat.currentAction === 'plasma') {
          SFX.crit();
          showFloatPop('card-enemy', `💥 −${dmg}`, 'crit');
        } else {
          SFX.laser();
          showFloatPop('card-enemy', `−${dmg}`, 'dmg');
        }
        flashCard('card-enemy', 'shake');
        setCombatLog(
          `${combat.currentAction === 'plasma' ? '💥 ¡IMPACTO CRÍTICO DE PLASMA!' : '⚡ ¡Impacto directo!'} Causas <strong>${dmg}</strong> de daño${fast ? ' (bonus velocidad)' : ''}.`
        );
      }
    } else {
      combat.streak = 0;
      SFX.hit();
      setCombatLog(
        chosen === null
          ? `⏱ ¡Se acabó el tiempo! La respuesta correcta era <strong>${q.answer}</strong>.`
          : `❌ Fallaste el disparo. La respuesta correcta era <strong>${q.answer}</strong>.`
      );
    }

    renderCombatHUD();

    setTimeout(() => {
      if (!combat) return;
      if (combat.enemy.curHp <= 0) {
        finishCombat(true);
        return;
      }

      // Contraataque enemigo
      const plasmaPenalty = (!ok && combat.currentAction === 'plasma') ? 1.2 : 1.0;
      const rawDmg = Math.max(4, (combat.enemy.atk - combat.stats.def) * plasmaPenalty);
      const finalDmg = Math.max(2, Math.round(rawDmg * (1 - combat.shieldReduction)));
      combat.shieldReduction = 0;
      combat.rpg.hp = Math.max(0, combat.rpg.hp - finalDmg);
      SFX.hit();
      flashCard('card-player', 'shake');
      showFloatPop('card-player', `−${finalDmg}`, 'dmg');
      setCombatLog(`☄️ <strong>${combat.enemy.name}</strong> contraataca y te inflige <strong>−${finalDmg} HP</strong>.`);
      renderCombatHUD();

      setTimeout(() => {
        if (!combat) return;
        if (combat.rpg.hp <= 0) {
          finishCombat(false);
          return;
        }
        combat.locked = false;
        document.getElementById('cmb-phase-question').classList.add('hidden');
        document.getElementById('cmb-phase-actions').classList.remove('hidden');
        renderCombatHUD();
      }, 900);
    }, 1250);
  }

  async function finishCombat(victory) {
    stopQuestionTimer();
    const { zone, isBoss, rpg, stats, enemy } = combat;
    document.getElementById('cmb-phase-actions').classList.add('hidden');
    document.getElementById('cmb-phase-question').classList.add('hidden');
    document.getElementById('cmb-phase-result').classList.remove('hidden');

    const prevLvl = currentUser.nivel || 1;
    let xpGain = 10;
    let creditsGain = 0;
    let scoreGain = 0;
    let unlockedNext = false;

    if (victory) {
      SFX.win();
      xpGain = enemy.xp;
      creditsGain = Math.round(enemy.credits * stats.creditMult);
      scoreGain = enemy.score + combat.streak * 25;
      rpg.credits += creditsGain;
      rpg.totalWins += 1;

      if (isBoss) {
        if (!rpg.bossesDefeated.includes(zone.id)) {
          rpg.bossesDefeated.push(zone.id);
          if (zone.id + 1 < ZONES.length && rpg.unlockedZone < zone.id + 1) {
            rpg.unlockedZone = zone.id + 1;
            unlockedNext = true;
          }
        }
      } else {
        rpg.zoneWins[zone.id] = (rpg.zoneWins[zone.id] || 0) + 1;
      }
    } else {
      SFX.lose();
      rpg.hp = Math.max(1, Math.round(stats.maxHp * 0.6));
    }

    const newXp = (currentUser.xp || 0) + xpGain;
    const newPuntos = (currentUser.puntos || 0) + scoreGain;
    const nextLvl = Math.max(1, Math.floor(newXp / 100) + 1);
    const leveledUp = nextLvl > prevLvl;

    if (leveledUp) {
      const upgradedStats = computeStats(nextLvl, currentUser.clase, rpg.weaponId, rpg.shieldId);
      rpg.hp = upgradedStats.maxHp;
    }

    await persistState(rpg, { xp: newXp, puntos: newPuntos });

    const emojiEl = document.getElementById('res-emoji');
    const titleEl = document.getElementById('res-title');
    const descEl = document.getElementById('res-desc');
    const rewardsEl = document.getElementById('res-rewards');

    if (victory) {
      emojiEl.textContent = isBoss ? '👑' : '🏆';
      titleEl.textContent = isBoss ? `¡JEFE DERROTADO: ${enemy.name}!` : `¡Victoria sobre ${enemy.name}!`;
      let msg = 'Botín recogido y progreso guardado.';
      if (unlockedNext) msg = `🌌 ¡Has desbloqueado un nuevo sector: ${ZONES[zone.id + 1].name}!`;
      else if (isBoss && zone.id === ZONES.length - 1) msg = '🌟 ¡Has liberado toda la Galaxia Nova! Eres una leyenda del cálculo.';
      if (leveledUp) msg += ` 🎉 ¡Subes al Nivel ${nextLvl} (Casco restaurado al 100 %)!`;
      descEl.textContent = msg;
      rewardsEl.innerHTML = `
        <span class="rew-chip">✨ +${xpGain} XP</span>
        <span class="rew-chip" style="color:#fde68a;">🪙 +${creditsGain} Créditos</span>
        <span class="rew-chip" style="color:#7dd3fc;">⭐ +${scoreGain} Puntos</span>
      `;
    } else {
      emojiEl.textContent = '🛠️';
      titleEl.textContent = 'Nave dañada — Retirada de emergencia';
      descEl.textContent = 'Tu nave ha regresado a la estación con el 60 % del casco. Repara gratis en base o mejora tu equipo en el Hangar.';
      rewardsEl.innerHTML = `<span class="rew-chip">✨ +${xpGain} XP por experiencia</span>`;
    }

    await renderLeaderboards();
  }

  /* ---------- EVENTOS E INICIALIZACIÓN ---------- */
  function switchTab(tab) {
    activeTab = tab;
    document.querySelectorAll('.nav-tab').forEach((b) => {
      b.classList.toggle('active', b.dataset.tab === tab);
    });
    document.getElementById('view-map').classList.toggle('hidden', tab !== 'map');
    document.getElementById('view-shop').classList.toggle('hidden', tab !== 'shop');
    document.getElementById('view-rank').classList.toggle('hidden', tab !== 'rank');
    if (tab === 'rank') renderLeaderboards();
  }

  function showAuthenticatedScreen() {
    document.getElementById('screen-auth').classList.add('hidden');
    document.getElementById('screen-game').classList.remove('hidden');
    document.getElementById('btn-logout').classList.remove('hidden');
    renderGameUI();
    renderLeaderboards();
  }

  function showAuthScreen() {
    document.getElementById('screen-game').classList.add('hidden');
    document.getElementById('screen-auth').classList.remove('hidden');
    document.getElementById('btn-logout').classList.add('hidden');
    renderLeaderboards();
  }

  function bindEvents() {
    // Storage badge
    const badge = document.getElementById('storage-badge');
    if (RolStorage.isCloudEnabled()) {
      badge.classList.add('cloud');
      badge.textContent = '☁️ Supabase Activo';
    }

    // Sound toggle
    document.getElementById('btn-sound').onclick = () => {
      SFX.enabled = !SFX.enabled;
      document.getElementById('btn-sound').textContent = SFX.enabled ? '🔊 Sonido' : '🔇 Silencio';
    };

    // Auth tabs & form
    document.getElementById('tab-login').onclick = () => setAuthMode('login');
    document.getElementById('tab-register').onclick = () => setAuthMode('register');

    document.getElementById('auth-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const al = document.getElementById('auth-alert');
      al.className = 'alert-msg';
      const username = document.getElementById('inp-user').value;
      const password = document.getElementById('inp-pass').value;
      const btn = document.getElementById('btn-auth-submit');
      btn.disabled = true;

      try {
        if (authMode === 'register') {
          currentUser = await RolStorage.register({
            username,
            password,
            curso: 'libre',
            clase: selectedClass
          });
          const initRpg = ensureRpgState(currentUser);
          await persistState(initRpg);
        } else {
          currentUser = await RolStorage.login({ username, password });
        }
        document.getElementById('inp-pass').value = '';
        showAuthenticatedScreen();
      } catch (err) {
        al.textContent = err.message || 'Error de acceso.';
        al.className = 'alert-msg err';
      } finally {
        btn.disabled = false;
      }
    });

    document.getElementById('btn-logout').onclick = () => {
      stopQuestionTimer();
      combat = null;
      document.getElementById('combat-overlay').classList.add('hidden');
      RolStorage.logout();
      currentUser = null;
      showAuthScreen();
    };

    // Nav tabs
    document.querySelectorAll('.nav-tab').forEach((btn) => {
      btn.onclick = () => switchTab(btn.dataset.tab);
    });

    // Map buttons
    document.getElementById('btn-patrol').onclick = () => startCombat(false);
    document.getElementById('btn-boss').onclick = () => startCombat(true);
    document.getElementById('btn-base-heal').onclick = async () => {
      const rpg = ensureRpgState(currentUser);
      const stats = computeStats(currentUser.nivel, currentUser.clase, rpg.weaponId, rpg.shieldId);
      rpg.hp = stats.maxHp;
      SFX.shield();
      await persistState(rpg);
      renderGameUI();
    };

    // Combat actions
    document.getElementById('act-laser').onclick = () => launchAction('laser');
    document.getElementById('act-plasma').onclick = () => launchAction('plasma');
    document.getElementById('act-shield').onclick = () => launchAction('shield');

    document.getElementById('use-repair').onclick = async () => {
      if (!combat || combat.locked || (combat.rpg.items.repair || 0) <= 0) return;
      combat.rpg.items.repair -= 1;
      const heal = Math.round(combat.stats.maxHp * 0.45);
      combat.rpg.hp = Math.min(combat.stats.maxHp, combat.rpg.hp + heal);
      SFX.shield();
      flashCard('card-player', 'flash-good');
      setCombatLog(`🧪 Célula de Reparación usada: <strong>+${heal} HP</strong> (no pierdes el turno).`);
      await persistState(combat.rpg);
      renderCombatHUD();
    };

    document.getElementById('use-shield-cell').onclick = async () => {
      if (!combat || combat.locked || (combat.rpg.items.shieldCell || 0) <= 0) return;
      combat.rpg.items.shieldCell -= 1;
      combat.shieldReduction = 0.65;
      SFX.shield();
      flashCard('card-player', 'flash-good');
      setCombatLog('🔋 Batería de Escudo activada: bloqueará el <strong>65 %</strong> del próximo ataque.');
      await persistState(combat.rpg);
      renderCombatHUD();
    };

    document.getElementById('use-scanner').onclick = async () => {
      if (!combat || combat.locked || combat.scannerUsedThisQ || (combat.rpg.items.scanner || 0) <= 0) return;
      combat.rpg.items.scanner -= 1;
      combat.scannerUsedThisQ = true;
      const wrongBtns = Array.from(document.querySelectorAll('#q-options .q-opt'))
        .filter((b) => b.dataset.value !== combat.currentQuestion.answer);
      wrongBtns.sort(() => Math.random() - 0.5).slice(0, 2).forEach((b) => b.classList.add('eliminated'));
      SFX.buy();
      await persistState(combat.rpg);
      renderCombatHUD();
    };

    document.getElementById('btn-flee').onclick = async () => {
      if (!combat) return;
      stopQuestionTimer();
      await persistState(combat.rpg);
      combat = null;
      document.getElementById('combat-overlay').classList.add('hidden');
      renderGameUI();
    };

    document.getElementById('btn-res-close').onclick = () => {
      stopQuestionTimer();
      combat = null;
      document.getElementById('combat-overlay').classList.add('hidden');
      renderGameUI();
    };

    // Acceso rápido sin contraseña (Modo Invitado)
    document.getElementById('btn-quick-guest').onclick = async () => {
      const btn = document.getElementById('btn-quick-guest');
      btn.disabled = true;
      try {
        const tag = Math.floor(1000 + Math.random() * 9000);
        currentUser = await RolStorage.register({
          username: `Cadete_${tag}`,
          password: `nova${tag}`,
          curso: 'libre',
          clase: selectedClass
        });
        await persistState(ensureRpgState(currentUser));
        showAuthenticatedScreen();
      } catch (err) {
        const al = document.getElementById('auth-alert');
        al.textContent = err.message || 'No se pudo iniciar en modo invitado.';
        al.className = 'alert-msg err';
      } finally {
        btn.disabled = false;
      }
    };

    // Atajos de teclado 1-4 durante las preguntas de combate
    document.addEventListener('keydown', (e) => {
      if (!combat || combat.locked) return;
      const qBox = document.getElementById('cmb-phase-question');
      if (qBox.classList.contains('hidden')) return;
      const idx = ['1', '2', '3', '4'].indexOf(e.key);
      if (idx >= 0) {
        const btns = document.querySelectorAll('#q-options .q-opt');
        const target = btns[idx];
        if (target && !target.disabled && !target.classList.contains('eliminated')) {
          target.click();
        }
      }
    });
  }

  /* ---------- ARRANQUE ---------- */
  initClassPicker();
  bindEvents();
  window.NovaChallenges.loadExternalPacks();

  // Si aún no hay pilotos guardados localmente, mostrar "Nuevo piloto" por defecto para que sea inmediato
  if (!RolStorage.isCloudEnabled()) {
    RolStorage.getLeaderboard(1).then((list) => {
      if (!list || list.length === 0) setAuthMode('register');
    }).catch(() => {});
  }

  currentUser = RolStorage.getSession();
  if (currentUser) {
    showAuthenticatedScreen();
  } else {
    showAuthScreen();
  }
})();
