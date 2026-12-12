// =========================================================================
// FE360 — API GLOBAL (Cloudflare Pages Functions)
// Capa intermedia central: fuentes -> API -> App -> almacenamiento local
// =========================================================================

const ALLOWED_ORIGINS = [
  'https://adventia.pages.dev',
  'https://pages.dev',
  'capacitor://localhost',
  'http://localhost',
];

const R2_PUBLIC = 'https://pub-ad6aa7c3314b4a6782e0904b31955ea6.r2.dev';
const R2_BUCKET = 'archivos-fe360';

const DATA_MAP = {
  himnario: 'himnario',
  creencias: 'creencias',
  'las-28-creencias': 'creencias',
  'fe-de-jesus': 'fe-de-jesus',
  'biblia-rv1960': 'biblia-rv1960',
  'biblia-lbla': 'biblia-lbla',
};

const MODULES_META = {
  himnario: { id: 'himnario', name: 'Himnario', icon: '\u{1F3B5}', total: 613, tipo: 'audio+texto', fuente: 'datos/Himnario/himnos.json' },
  'biblia-rv1960': { id: 'biblia-rv1960', name: 'Biblia RV1960', icon: '\u{1F4D6}', total: 66, tipo: 'biblia', version: 'Reina Valera 1960', fuente: 'datos/Biblias' },
  'biblia-lbla': { id: 'biblia-lbla', name: 'Biblia LBLA', icon: '\u{1F4D6}', total: 66, tipo: 'biblia', version: 'La Biblia de las Americas', fuente: 'datos/Biblias' },
  'las-28-creencias': { id: 'las-28-creencias', name: 'Las 28 Creencias', icon: '\u{1F4DC}', total: 28, tipo: 'doctrina', fuente: 'datos/28creencias/creencias.json' },
  'fe-de-jesus': { id: 'fe-de-jesus', name: 'Fe de Jesus', icon: '\u271D\uFE0F', total: 42, tipo: 'lecciones', fuente: 'datos/Fedejesus/la_fe_de_jesus.json' },
  escuela_sabatica: { id: 'escuela_sabatica', name: 'Escuela Sabatica', icon: '\u{1F3EB}', tipo: 'externo', fuente: 'https://www.adventistas.org/es/escuela-sabatica/' },
  devocion_matutina: { id: 'devocion_matutina', name: 'Devocion Matutina', icon: '\u{1F305}', tipo: 'externo', fuente: 'https://www.adventistas.org/es/devocional/' },
  clubes_ja: { id: 'clubes_ja', name: 'Clubes y JA', icon: '\u{1F91D}', tipo: 'externo', fuente: 'https://mundoja.org/' },
  calendario: { id: 'calendario', name: 'Calendario', icon: '\u{1F4C5}', tipo: 'local', fuente: 'localStorage' },
};

function corsHeaders(origin) {
  const allow = ALLOWED_ORIGINS.includes(origin) ? origin : ALLOWED_ORIGINS[0];
  return {
    'Access-Control-Allow-Origin': allow,
    'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    'Access-Control-Max-Age': '86400',
    'Content-Type': 'application/json; charset=utf-8',
  };
}

function json(data, status = 200, origin = '*') {
  return new Response(JSON.stringify(data), { status, headers: corsHeaders(origin) });
}

async function readBody(request) {
  try { return await request.json(); } catch { return {}; }
}

const rateMap = new Map();
function rateLimit(ip) {
  const now = Date.now();
  const entry = rateMap.get(ip) || { count: 0, reset: now + 60000 };
  if (now > entry.reset) { entry.count = 0; entry.reset = now + 60000; }
  entry.count++;
  rateMap.set(ip, entry);
  return entry.count <= 60;
}

export async function onRequest(context) {
  const { request, env } = context;
  const url = new URL(request.url);
  const origin = request.headers.get('Origin') || ALLOWED_ORIGINS[0];
  const ip = request.headers.get('CF-Connecting-IP') || 'unknown';
  const path = url.pathname;
  const method = request.method;

  if (!rateLimit(ip)) {
    return json({ error: 'Demasiadas solicitudes. Intenta de nuevo mas tarde.' }, 429, origin);
  }

  if (method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders(origin) });
  }

  if (path === '/api/v1/health' && method === 'GET') {
    return json({
      status: 'ok', service: 'fe360-api', version: '2.0.0', db: !!env.DB,
      timestamp: new Date().toISOString(), origins: ALLOWED_ORIGINS,
    }, 200, origin);
  }

  if (path === '/api/v1/auth/register' && method === 'POST') {
    const { email, password_hash, nombre } = await readBody(request);
    if (!email || !password_hash) {
      return json({ error: 'Email y password_hash requeridos' }, 400, origin);
    }
    const id = crypto.randomUUID();
    await env.DB.prepare('INSERT INTO usuarios (id, email, password_hash, nombre) VALUES (?, ?, ?, ?)').bind(id, email, password_hash, nombre || 'Usuario FE360').run();
    return json({ success: true, user: { id, email, nombre: nombre || 'Usuario FE360' }, token: id }, 201, origin);
  }

  if (path === '/api/v1/auth/login' && method === 'POST') {
    const { email, password } = await readBody(request);
    if (!email || !password) {
      return json({ error: 'Credenciales requeridas' }, 400, origin);
    }
    const user = await env.DB.prepare('SELECT id, email, nombre, password_hash FROM usuarios WHERE email = ?').bind(email).first();
    if (!user || user.password_hash !== password) {
      return json({ error: 'Credenciales inválidas' }, 401, origin);
    }
    return json({ success: true, token: user.id, user: { id: user.id, email: user.email, nombre: user.nombre } }, 200, origin);
  }

  // ---------- SYNC (datos pequeños del usuario) ----------
  if (path === '/api/v1/sync') {
    const authHeader = request.headers.get('Authorization') || '';
    const usuarioId = authHeader.replace('Bearer ', '').trim();
    if (!usuarioId) {
      return json({ error: 'No autorizado' }, 401, origin);
    }

    if (method === 'GET') {
      const favoritos = await env.DB.prepare('SELECT * FROM favoritos WHERE usuario_id = ?').bind(usuarioId).all();
      const progreso = await env.DB.prepare('SELECT * FROM progreso WHERE usuario_id = ?').bind(usuarioId).all();
      const notas = await env.DB.prepare('SELECT * FROM notas WHERE usuario_id = ?').bind(usuarioId).all();
      return json({
        favoritos: favoritos.results || [],
        progreso: progreso.results || [],
        notas: notas.results || [],
        sincronizado: new Date().toISOString(),
      }, 200, origin);
    }

    if (method === 'POST') {
      const { favoritos = [], progreso = [], notas = [] } = await readBody(request);
      for (const fav of favoritos) {
        await env.DB.prepare('INSERT OR REPLACE INTO favoritos (id, usuario_id, modulo, item_id, titulo) VALUES (?, ?, ?, ?, ?)').bind(fav.id || crypto.randomUUID(), usuarioId, fav.modulo, String(fav.item_id), fav.titulo || '').run();
      }
      for (const prog of progreso) {
        await env.DB.prepare('INSERT OR REPLACE INTO progreso (id, usuario_id, modulo, clave, valor) VALUES (?, ?, ?, ?, ?)').bind(prog.id || crypto.randomUUID(), usuarioId, prog.modulo, prog.clave, String(prog.valor)).run();
      }
      for (const nota of notas) {
        await env.DB.prepare('INSERT OR REPLACE INTO notas (id, usuario_id, modulo, referencia, contenido) VALUES (?, ?, ?, ?, ?)').bind(nota.id || crypto.randomUUID(), usuarioId, nota.modulo, nota.referencia, nota.contenido).run();
      }
      return json({
        success: true,
        synced: { favoritos: favoritos.length, progreso: progreso.length, notas: notas.length },
        timestamp: new Date().toISOString(),
      }, 200, origin);
    }
  }


  // ---------- CONTENIDO (redirige a archivos estaticos / datos grandes) ----------
  if (path.startsWith('/api/v1/contenido/') && method === 'GET') {
    const parts = path.split('/');
    const modulo = parts[4];
    const id = parts[5];
    const file = DATA_MAP[modulo];
    if (!file) {
      return json({ error: 'Modulo sin dataset estatico disponible', modulo }, 404, origin);
    }
    return Response.redirect(new URL(`/data/${file}.json${id ? '?id=' + encodeURIComponent(id) : ''}`, url).toString(), 302);
  }

  // ---------- BÚSQUEDA UNIFICADA ----------
  if (path === '/api/v1/buscar' && method === 'GET') {
    const q = (url.searchParams.get('q') || '').trim().toLowerCase();
    const modulo = url.searchParams.get('modulo') || '';
    const resultados = [];
    if (!q) {
      return json({ q, modulo, resultados: [], total: 0 }, 200, origin);
    }
    if (!modulo || modulo === 'himnario') {
      try {
        const res = await fetch(new URL('/data/himnario.json', url.origin).toString());
        const data = await res.json();
        data.himnos.slice(0, 20).forEach(h => {
          if (h.titulo.toLowerCase().includes(q) || String(h.numero) === q) {
            resultados.push({ modulo: 'himnario', id: h.numero, titulo: h.titulo, tipo: 'himno', referencia: h.referencia || '', url: '/api/v1/contenido/himnario/' + h.numero, icon: '\u{1F3B5}' });
          }
        });
      } catch {}
    }
    if (!modulo || modulo === 'las-28-creencias') {
      try {
        const res = await fetch(new URL('/data/creencias.json', url.origin).toString());
        const data = await res.json();
        data.creencias.slice(0, 20).forEach(c => {
          if (c.titulo.toLowerCase().includes(q) || c.declaracion.toLowerCase().includes(q) || String(c.numero) === q) {
            resultados.push({ modulo: 'las-28-creencias', id: c.numero, titulo: c.titulo, tipo: 'creencia', categoria: c.categoria, url: '/api/v1/contenido/las-28-creencias/' + c.numero, icon: '\u{1F4DC}' });
          }
        });
      } catch {}
    }
    if (!modulo || modulo === 'fe-de-jesus') {
      try {
        const res = await fetch(new URL('/data/fe-de-jesus.json', url.origin).toString());
        const data = await res.json();
        data.lecciones.slice(0, 20).forEach(l => {
          if (l.titulo.toLowerCase().includes(q) || String(l.numero) === q) {
            resultados.push({ modulo: 'fe-de-jesus', id: l.numero, titulo: l.titulo, tipo: 'leccion', preguntas: l.preguntas?.length || 0, url: '/api/v1/contenido/fe-de-jesus/' + l.numero, icon: '\u271D\uFE0F' });
          }
        });
      } catch {}
    }
    return json({ q, modulo, resultados, total: resultados.length }, 200, origin);
  }

  // ---------- MODULOS ----------
  if (path === '/api/v1/modulos' && method === 'GET') {
    return json({
      modulos: Object.values(MODULES_META),
      total: Object.keys(MODULES_META).length,
      timestamp: new Date().toISOString(),
    }, 200, origin);
  }

  // ---------- ESTADO ----------
  if (path === '/api/v1/estado' && method === 'GET') {
    return json({
      online: true, servicio: 'fe360-api', version: '2.0.0',
      contenido_disponible: { himnario: 'disponible', biblia_rv1960: 'disponible', biblia_lbla: 'disponible', creencias: 'disponible', fe_de_jesus: 'disponible' },
      fuentes_externas: { escuela_sabatica: 'https://www.adventistas.org/es/escuela-sabatica/', devocion_matutina: 'https://www.adventistas.org/es/devocional/', clubes_ja: 'https://mundoja.org/' },
      r2_public: R2_PUBLIC,
    }, 200, origin);
  }

  // ---------- CONFIGURACION ----------
  if (path === '/api/v1/config' && method === 'GET') {
    return json({
      app: { name: 'FE360', version: '2.0.0' },
      r2: { public: R2_PUBLIC, bucket: R2_BUCKET },
      modulos: Object.keys(MODULES_META),
      login_optional: true,
      offline_first: true,
    }, 200, origin);
  }

  return json({ error: 'Ruta no encontrada' }, 404, origin);
}

