/**
 * worker.js — API Global de FE360 en Cloudflare Workers + D1
 * Solo sincroniza datos ligeros (usuarios, favoritos, progreso, notas).
 * Nunca almacena lecturas completas ni archivos multimedia.
 */

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization',
};

function jsonResponse(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json', ...corsHeaders },
  });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const origin = request.headers.get('Origin') || '';

    // CORS explícito para los orígenes autorizados
    const allowedOrigins = [
      'https://pages.dev',
      'capacitor://localhost',
      'http://localhost',
    ];

    if (request.method === 'OPTIONS') {
      const headers = { ...corsHeaders };
      if (allowedOrigins.includes(origin)) {
        headers['Access-Control-Allow-Origin'] = origin;
      }
      return new Response(null, { headers });
    }

    // Health check
    if (url.pathname === '/api/v1/health' && request.method === 'GET') {
      return jsonResponse({ status: 'ok', service: 'fe360-api', db: !!env.recurso_hbfj26_db });
    }

    // Registro de usuario (opcional)
    if (url.pathname === '/api/v1/auth/register' && request.method === 'POST') {
      const { email, password_hash, nombre } = await request.json();
      if (!email || !password_hash) {
        return jsonResponse({ error: 'Email y password_hash requeridos' }, 400);
      }
      const id = crypto.randomUUID();
      await env.recurso_hbfj26_db
        .prepare('INSERT INTO usuarios (id, email, password_hash, nombre) VALUES (?, ?, ?, ?)')
        .bind(id, email, password_hash, nombre || 'Usuario FE360')
        .run();

      return jsonResponse({ success: true, user: { id, email, nombre: nombre || 'Usuario FE360' }, token: id }, 201);
    }

    // Login de usuario (opcional)
    if (url.pathname === '/api/v1/auth/login' && request.method === 'POST') {
      const { email, password } = await request.json();
      if (!email || !password) {
        return jsonResponse({ error: 'Credenciales requeridas' }, 400);
      }
      const user = await env.recurso_hbfj26_db
        .prepare('SELECT id, email, nombre, password_hash FROM usuarios WHERE email = ?')
        .bind(email)
        .first();

      if (!user || user.password_hash !== password) {
        return jsonResponse({ error: 'Credenciales inválidas' }, 401);
      }

      return jsonResponse({
        success: true,
        token: user.id,
        user: { id: user.id, email: user.email, nombre: user.nombre },
      });
    }

    // Sincronización de favoritos, progreso y notas
    if (url.pathname === '/api/v1/sync' && request.method === 'POST') {
      const authHeader = request.headers.get('Authorization') || '';
      const usuarioId = authHeader.replace('Bearer ', '').trim();
      if (!usuarioId) {
        return jsonResponse({ error: 'No autorizado' }, 401);
      }

      const { favoritos = [], progreso = [], notas = [] } = await request.json();

      for (const fav of favoritos) {
        await env.recurso_hbfj26_db
          .prepare('INSERT OR REPLACE INTO favoritos (id, usuario_id, modulo, item_id) VALUES (?, ?, ?, ?)')
          .bind(fav.id || crypto.randomUUID(), usuarioId, fav.modulo, String(fav.item_id))
          .run();
      }

      for (const prog of progreso) {
        await env.recurso_hbfj26_db
          .prepare('INSERT OR REPLACE INTO progreso (id, usuario_id, modulo, clave, valor) VALUES (?, ?, ?, ?, ?)')
          .bind(prog.id || crypto.randomUUID(), usuarioId, prog.modulo, prog.clave, String(prog.valor))
          .run();
      }

      for (const nota of notas) {
        await env.recurso_hbfj26_db
          .prepare('INSERT OR REPLACE INTO notas (id, usuario_id, modulo, referencia, contenido) VALUES (?, ?, ?, ?, ?)')
          .bind(nota.id || crypto.randomUUID(), usuarioId, nota.modulo, nota.referencia, nota.contenido)
          .run();
      }

      return jsonResponse({ success: true, synced: { favoritos: favoritos.length, progreso: progreso.length, notas: notas.length } });
    }

    if (url.pathname === '/api/v1/sync' && request.method === 'GET') {
      const authHeader = request.headers.get('Authorization') || '';
      const usuarioId = authHeader.replace('Bearer ', '').trim();
      if (!usuarioId) {
        return jsonResponse({ error: 'No autorizado' }, 401);
      }

      const favoritos = await env.recurso_hbfj26_db.prepare('SELECT * FROM favoritos WHERE usuario_id = ?').bind(usuarioId).all();
      const progreso = await env.recurso_hbfj26_db.prepare('SELECT * FROM progreso WHERE usuario_id = ?').bind(usuarioId).all();
      const notas = await env.recurso_hbfj26_db.prepare('SELECT * FROM notas WHERE usuario_id = ?').bind(usuarioId).all();

      return jsonResponse({
        favoritos: favoritos.results || [],
        progreso: progreso.results || [],
        notas: notas.results || [],
      });
    }

    return jsonResponse({ error: 'Ruta no encontrada' }, 404);
  },
};
