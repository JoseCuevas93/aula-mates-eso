/**
 * Capa de persistencia híbrida para el Juego de Rol Matemático.
 * - Si window.ROL_SUPABASE_CONFIG tiene url y anonKey, guarda en Supabase (nube).
 * - Si están vacíos, guarda en localStorage del navegador (modo pruebas / local).
 * - Las contraseñas se cifran siempre con salt aleatorio + SHA-256 antes de guardarse.
 */
(function () {
  const LOCAL_DB_KEY = 'aula_mates_rol_players_v1';
  const SESSION_KEY = 'aula_mates_rol_session_v1';

  function getConfig() {
    const cfg = window.ROL_SUPABASE_CONFIG || {};
    const url = (cfg.url || '').trim().replace(/\/+$/, '');
    const key = (cfg.anonKey || '').trim();
    return { url, key, isCloud: Boolean(url && key) };
  }

  function normalizeUsername(name) {
    return String(name || '').trim().replace(/\s+/g, ' ');
  }

  function randomSalt() {
    const arr = new Uint8Array(12);
    if (window.crypto && crypto.getRandomValues) {
      crypto.getRandomValues(arr);
    } else {
      for (let i = 0; i < arr.length; i++) arr[i] = Math.floor(Math.random() * 256);
    }
    return Array.from(arr, (b) => b.toString(16).padStart(2, '0')).join('');
  }

  async function sha256Hex(text) {
    if (window.crypto && crypto.subtle) {
      const data = new TextEncoder().encode(text);
      const hashBuf = await crypto.subtle.digest('SHA-256', data);
      return Array.from(new Uint8Array(hashBuf), (b) => b.toString(16).padStart(2, '0')).join('');
    }
    // Fallback sencillo para contextos sin WebCrypto (ej. file:// en navegadores antiguos)
    let h = 2166136261;
    for (let i = 0; i < text.length; i++) {
      h ^= text.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return ('00000000' + (h >>> 0).toString(16)).slice(-8);
  }

  async function hashPassword(password, salt) {
    const s = salt || randomSalt();
    const digest = await sha256Hex(`${s}:${password}`);
    return `${s}:${digest}`;
  }

  async function verifyPassword(password, storedHash) {
    if (!storedHash || !storedHash.includes(':')) return false;
    const [salt] = storedHash.split(':');
    const candidate = await hashPassword(password, salt);
    return candidate === storedHash;
  }

  function sanitizeUser(row) {
    if (!row) return null;
    return {
      id: row.id,
      username: row.username,
      curso: row.curso || '1eso',
      clase: row.clase || 'guerrero',
      nivel: Number(row.nivel || 1),
      xp: Number(row.xp || 0),
      puntos: Number(row.puntos || 0),
      estado_json: row.estado_json || {},
      updated_at: row.updated_at || new Date().toISOString()
    };
  }

  /* ---------- ALMACENAMIENTO LOCAL ---------- */
  function readLocalDB() {
    try {
      const raw = localStorage.getItem(LOCAL_DB_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch (_) {
      return [];
    }
  }

  function writeLocalDB(list) {
    localStorage.setItem(LOCAL_DB_KEY, JSON.stringify(list));
  }

  /* ---------- ALMACENAMIENTO SUPABASE REST ---------- */
  async function supaFetch(path, options = {}) {
    const { url, key } = getConfig();
    const res = await fetch(`${url}/rest/v1/${path}`, {
      ...options,
      headers: {
        apikey: key,
        Authorization: `Bearer ${key}`,
        'Content-Type': 'application/json',
        ...(options.headers || {})
      }
    });
    if (!res.ok) {
      const txt = await res.text().catch(() => '');
      throw new Error(txt || `Error Supabase (${res.status})`);
    }
    const text = await res.text();
    return text ? JSON.parse(text) : null;
  }

  /* ---------- API PÚBLICA ---------- */
  const RolStorage = {
    isCloudEnabled() {
      return getConfig().isCloud;
    },

    getSession() {
      try {
        const raw = localStorage.getItem(SESSION_KEY);
        return raw ? JSON.parse(raw) : null;
      } catch (_) {
        return null;
      }
    },

    setSession(user) {
      if (user) localStorage.setItem(SESSION_KEY, JSON.stringify(sanitizeUser(user)));
      else localStorage.removeItem(SESSION_KEY);
    },

    logout() {
      localStorage.removeItem(SESSION_KEY);
    },

    async register({ username, password, curso = '1eso', clase = 'guerrero' }) {
      const cleanName = normalizeUsername(username);
      if (cleanName.length < 2 || cleanName.length > 24) {
        throw new Error('El nombre de usuario debe tener entre 2 y 24 caracteres.');
      }
      if (!password || password.length < 4) {
        throw new Error('La contraseña o PIN debe tener al menos 4 caracteres.');
      }

      const password_hash = await hashPassword(password);
      const now = new Date().toISOString();

      if (this.isCloudEnabled()) {
        const existing = await supaFetch(
          `rol_jugadores?username=ilike.${encodeURIComponent(cleanName)}&select=id`
        );
        if (existing && existing.length > 0) {
          throw new Error('Ese nombre de usuario ya existe. Elige otro o inicia sesión.');
        }
        const created = await supaFetch('rol_jugadores', {
          method: 'POST',
          headers: { Prefer: 'return=representation' },
          body: JSON.stringify({
            username: cleanName,
            password_hash,
            curso,
            clase,
            nivel: 1,
            xp: 0,
            puntos: 0,
            estado_json: { misionesCompletadas: 0 },
            updated_at: now
          })
        });
        const user = sanitizeUser(Array.isArray(created) ? created[0] : created);
        this.setSession(user);
        return user;
      }

      // Modo Local
      const db = readLocalDB();
      if (db.some((p) => p.username.toLowerCase() === cleanName.toLowerCase())) {
        throw new Error('Ese nombre de usuario ya existe en este dispositivo.');
      }
      const newRow = {
        id: 'local-' + Date.now() + '-' + Math.floor(Math.random() * 1000),
        username: cleanName,
        password_hash,
        curso,
        clase,
        nivel: 1,
        xp: 0,
        puntos: 0,
        estado_json: { misionesCompletadas: 0 },
        created_at: now,
        updated_at: now
      };
      db.push(newRow);
      writeLocalDB(db);
      const user = sanitizeUser(newRow);
      this.setSession(user);
      return user;
    },

    async login({ username, password }) {
      const cleanName = normalizeUsername(username);
      if (!cleanName || !password) {
        throw new Error('Introduce tu usuario y contraseña.');
      }

      let found = null;
      if (this.isCloudEnabled()) {
        const rows = await supaFetch(
          `rol_jugadores?username=ilike.${encodeURIComponent(cleanName)}&select=*`
        );
        found = rows && rows[0];
      } else {
        const db = readLocalDB();
        found = db.find((p) => p.username.toLowerCase() === cleanName.toLowerCase());
      }

      if (!found) {
        throw new Error('Usuario no encontrado.');
      }
      const ok = await verifyPassword(password, found.password_hash);
      if (!ok) {
        throw new Error('Contraseña incorrecta.');
      }
      const user = sanitizeUser(found);
      this.setSession(user);
      return user;
    },

    async saveProgress(patch) {
      const current = this.getSession();
      if (!current) throw new Error('No hay sesión activa.');

      const updated = {
        ...current,
        ...patch,
        updated_at: new Date().toISOString()
      };
      // Cálculo automático de nivel: cada 100 XP sube 1 nivel
      updated.nivel = Math.max(1, Math.floor((updated.xp || 0) / 100) + 1);

      if (this.isCloudEnabled()) {
        await supaFetch(`rol_jugadores?id=eq.${encodeURIComponent(current.id)}`, {
          method: 'PATCH',
          body: JSON.stringify({
            curso: updated.curso,
            clase: updated.clase,
            nivel: updated.nivel,
            xp: updated.xp,
            puntos: updated.puntos,
            estado_json: updated.estado_json,
            updated_at: updated.updated_at
          })
        });
      } else {
        const db = readLocalDB();
        const idx = db.findIndex((p) => p.id === current.id);
        if (idx >= 0) {
          db[idx] = { ...db[idx], ...updated };
          writeLocalDB(db);
        }
      }

      this.setSession(updated);
      return updated;
    },

    async getLeaderboard(limit = 20) {
      if (this.isCloudEnabled()) {
        const rows = await supaFetch(
          `rol_jugadores?select=id,username,curso,clase,nivel,xp,puntos&order=puntos.desc&limit=${limit}`
        );
        return (rows || []).map(sanitizeUser);
      }
      return readLocalDB()
        .map(sanitizeUser)
        .sort((a, b) => b.puntos - a.puntos)
        .slice(0, limit);
    }
  };

  window.RolStorage = RolStorage;
})();
