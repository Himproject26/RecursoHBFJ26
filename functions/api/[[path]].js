// functions/api/[[path]].js — Cloudflare Pages Functions para FE360
const ALLOWED_ORIGINS = [
  'https://pages.dev',
  'capacitor://localhost',
  'http://localhost',
];

function corsHeaders(origin) {
  return {
    'Access-Control-Allow-Origin': ALLOWED_ORIGINS.includes(origin) ? origin : '*',
    'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    'Content-Type': 'application/json',
  };
}

function json(data, status = 200, origin = '*') {
  return new Response(JSON.stringify(data), { status, headers: corsHeaders(origin) });
}

async function readBody(request) {
  try {
    return await request.json();
  } catch {
    return {};
  }
}

export async function onRequest(context) {
  const { request, env } = context;
  const url = new URL(request.url);
  const origin = request.headers.get('Origin') || '*';
  const path = url.pathname;
  const method = request.method;

  if (method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders(origin) });
  }

  if (path === '/api/v1/health' && method === 'GET') {
    return json({ status: 'ok', service: 'fe360-api', db: !!env.DB }, 200, origin);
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
  if (path === '/api/v1/sync') {
    const authHeader = request.headers.get('Authorization') || '';
    const usuarioId = authHeader.replace('Bearer ', '').trim();
    if (!usuarioId) {
      return json({ error: 'No autorizado' }, 401, origin);
    }

    if (method === 'POST') {
      const { favoritos = [], progreso = [], notas = [] } = await readBody(request);
      for (const fav of favoritos) {
        await env.DB.prepare('INSERT OR REPLACE INTO favoritos (id, usuario_id, modulo, item_id) VALUES (?, ?, ?, ?)').bind(fav.id || crypto.randomUUID(), usuarioId, fav.modulo, String(fav.item_id)).run();
      }
      for (const prog of progreso) {
        await env.DB.prepare('INSERT OR REPLACE INTO progreso (id, usuario_id, modulo, clave, valor) VALUES (?, ?, ?, ?, ?)').bind(prog.id || crypto.randomUUID(), usuarioId, prog.modulo, prog.clave, String(prog.valor)).run();
      }
      for (const nota of notas) {
        await env.DB.prepare('INSERT OR REPLACE INTO notas (id, usuario_id, modulo, referencia, contenido) VALUES (?, ?, ?, ?, ?)').bind(nota.id || crypto.randomUUID(), usuarioId, nota.modulo, nota.referencia, nota.contenido).run();
      }
      return json({ success: true, synced: { favoritos: favoritos.length, progreso: progreso.length, notas: notas.length } }, 200, origin);
    }

    if (method === 'GET') {
      const favoritos = await env.DB.prepare('SELECT * FROM favoritos WHERE usuario_id = ?').bind(usuarioId).all();
      const progreso = await env.DB.prepare('SELECT * FROM progreso WHERE usuario_id = ?').bind(usuarioId).all();
      const notas = await env.DB.prepare('SELECT * FROM notas WHERE usuario_id = ?').bind(usuarioId).all();
      return json({ favoritos: favoritos.results || [], progreso: progreso.results || [], notas: notas.results || [] }, 200, origin);
    }
  }

  if (path.startsWith('/api/v1/contenido/') && method === 'GET') {
    // Sirve contenido REAL redirigiendo a los archivos estaticos de /data
    const parts = path.split('/');
    const modulo = parts[4];
    const MAP = {
      'himnario': 'himnario',
      'creencias': 'creencias',
      'las-28-creencias': 'creencias',
      'fe-de-jesus': 'fe-de-jesus',
      'biblia': 'biblia-rv1960',
      'biblia-lbla': 'biblia-lbla',
    };
    const file = MAP[modulo];
    if (!file) {
      return json({ error: 'Modulo sin dataset estatico disponible', modulo }, 404, origin);
    }
    return Response.redirect(new URL(`/data/${file}.json`, url).toString(), 302);
  }

  if (path.startsWith('/api/v1/buscar/') && method === 'GET') {
    const parts = path.split('/');
    const modulo = parts[4];
    const q = url.searchParams.get('q') || '';
    if (!modulo) {
      return json({ error: 'Modulo requerido' }, 400, origin);
    }
    return json({ modulo, q, resultados: [], mensaje: 'Búsqueda local en IndexedDB' }, 200, origin);
  }

  if (path === '/api/v1/modulos' && method === 'GET') {
    return json([
      { id: 'himnario', name: 'Himnario', route: '/himnario' },
      { id: 'biblia', name: 'Biblia', route: '/biblia' },
      { id: 'escuela-sabatica', name: 'Escuela Sabática', route: '/escuela-sabatica' },
      { id: 'devocion-matutina', name: 'Devoción Matutina', route: '/devocion-matutina' },
      { id: 'fe-de-jesus', name: 'Fe de Jesús', route: '/fe-de-jesus' },
      { id: 'las-28-creencias', name: 'Las 28 Creencias', route: '/las-28-creencias' },
      { id: 'clubes-ja', name: 'Clubes y JA', route: '/clubes-ja' },
      { id: 'calendario', name: 'Calendario', route: '/calendario' },
    ], 200, origin);
  }

  return json({ error: 'Ruta no encontrada' }, 404, origin);
}

