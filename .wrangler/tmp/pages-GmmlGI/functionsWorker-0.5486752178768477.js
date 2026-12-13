var __defProp = Object.defineProperty;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });

// api/[[path]].js
var ALLOWED_ORIGINS = [
  "https://adventia.pages.dev",
  "https://pages.dev",
  "capacitor://localhost",
  "http://localhost"
];
var R2_PUBLIC = "https://pub-ad6aa7c3314b4a6782e0904b31955ea6.r2.dev";
var R2_BUCKET = "archivos-fe360";
var TOKEN_TTL_SECONDS = 900;
var REFRESH_TTL_SECONDS = 604800;
var DATA_MAP = {
  himnario: "himnario",
  creencias: "creencias",
  "las-28-creencias": "creencias",
  "fe-de-jesus": "fe-de-jesus",
  "biblia-rv1960": "biblia-rv1960",
  "biblia-lbla": "biblia-lbla"
};
var MODULES_META = {
  himnario: { id: "himnario", name: "Himnario", icon: "\u{1F3B5}", total: 613, tipo: "audio+texto", fuente: "datos/Himnario/himnos.json" },
  "biblia-rv1960": { id: "biblia-rv1960", name: "Biblia RV1960", icon: "\u{1F4D6}", total: 66, tipo: "biblia", version: "Reina Valera 1960", fuente: "datos/Biblias" },
  "biblia-lbla": { id: "biblia-lbla", name: "Biblia LBLA", icon: "\u{1F4D6}", total: 66, tipo: "biblia", version: "La Biblia de las Americas", fuente: "datos/Biblias" },
  "las-28-creencias": { id: "las-28-creencias", name: "Las 28 Creencias", icon: "\u{1F4DC}", total: 28, tipo: "doctrina", fuente: "datos/28creencias/creencias.json" },
  "fe-de-jesus": { id: "fe-de-jesus", name: "Fe de Jesus", icon: "\u271D\uFE0F", total: 42, tipo: "lecciones", fuente: "datos/Fedejesus/la_fe_de_jesus.json" },
  escuela_sabatica: { id: "escuela_sabatica", name: "Escuela Sabatica", icon: "\u{1F3EB}", tipo: "externo", fuente: "https://www.adventistas.org/es/escuela-sabatica/" },
  devocion_matutina: { id: "devocion_matutina", name: "Devocion Matutina", icon: "\u{1F305}", tipo: "externo", fuente: "https://www.adventistas.org/es/devocional/" },
  clubes_ja: { id: "clubes_ja", name: "Clubes y JA", icon: "\u{1F91D}", tipo: "externo", fuente: "https://mundoja.org/" },
  calendario: { id: "calendario", name: "Calendario", icon: "\u{1F4C5}", tipo: "local", fuente: "localStorage" }
};
function corsHeaders(origin) {
  const allow = ALLOWED_ORIGINS.includes(origin) ? origin : ALLOWED_ORIGINS[0];
  return {
    "Access-Control-Allow-Origin": allow,
    "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, Authorization",
    "Access-Control-Max-Age": "86400",
    "Content-Type": "application/json; charset=utf-8"
  };
}
__name(corsHeaders, "corsHeaders");
function json(data, status = 200, origin = "*") {
  return new Response(JSON.stringify(data), { status, headers: corsHeaders(origin) });
}
__name(json, "json");
async function readBody(request) {
  try {
    return await request.json();
  } catch {
    return {};
  }
}
__name(readBody, "readBody");
var rateMap = /* @__PURE__ */ new Map();
function rateLimit(ip) {
  const now = Date.now();
  const entry = rateMap.get(ip) || { count: 0, reset: now + 6e4 };
  if (now > entry.reset) {
    entry.count = 0;
    entry.reset = now + 6e4;
  }
  entry.count++;
  rateMap.set(ip, entry);
  return entry.count <= 60;
}
__name(rateLimit, "rateLimit");
async function derivarClave(password, salt, iteraciones = 1e5) {
  const enc = new TextEncoder();
  const keyMaterial = await crypto.subtle.importKey(
    "raw",
    enc.encode(password),
    { name: "PBKDF2" },
    false,
    ["deriveKey"]
  );
  return await crypto.subtle.deriveKey(
    { name: "PBKDF2", salt, iterations: iteraciones, hash: "SHA-256" },
    keyMaterial,
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign", "verify"]
  );
}
__name(derivarClave, "derivarClave");
async function hashPassword(password, salt = null) {
  const enc = new TextEncoder();
  if (!salt) salt = crypto.getRandomValues(new Uint8Array(16));
  const clave = await derivarClave(password, salt);
  const raw = await crypto.subtle.sign("HMAC", clave, enc.encode(password));
  const hashHex = Array.from(new Uint8Array(raw)).map((b) => b.toString(16).padStart(2, "0")).join("");
  const saltHex = Array.from(salt).map((b) => b.toString(16).padStart(2, "0")).join("");
  return { hash: hashHex, salt: saltHex };
}
__name(hashPassword, "hashPassword");
async function verificarPassword(password, hashGuardado, saltHex) {
  const enc = new TextEncoder();
  const salt = new Uint8Array(saltHex.match(/.{1,2}/g).map((byte) => parseInt(byte, 16)));
  const clave = await derivarClave(password, salt);
  const raw = await crypto.subtle.sign("HMAC", clave, enc.encode(password));
  const hashNuevo = Array.from(new Uint8Array(raw)).map((b) => b.toString(16).padStart(2, "0")).join("");
  return hashNuevo === hashGuardado;
}
__name(verificarPassword, "verificarPassword");
function generarToken() {
  const arr = new Uint8Array(32);
  crypto.getRandomValues(arr);
  return Array.from(arr).map((b) => b.toString(16).padStart(2, "0")).join("");
}
__name(generarToken, "generarToken");
function ahoraISO() {
  return (/* @__PURE__ */ new Date()).toISOString();
}
__name(ahoraISO, "ahoraISO");
function sumaSegundosISO(segundos) {
  return new Date(Date.now() + segundos * 1e3).toISOString();
}
__name(sumaSegundosISO, "sumaSegundosISO");
async function autenticarUsuario(env, request) {
  const authHeader = request.headers.get("Authorization") || "";
  const token = authHeader.replace(/^Bearer\s+/i, "").trim();
  if (!token) return null;
  const fila = await env.DB.prepare(
    "SELECT u.id, u.email, u.nombre FROM usuarios u JOIN tokens_acceso t ON t.usuario_id = u.id WHERE t.token = ? AND t.expires_at > ?"
  ).bind(token, ahoraISO()).first();
  return fila || null;
}
__name(autenticarUsuario, "autenticarUsuario");
async function onRequest(context) {
  const { request, env } = context;
  const url = new URL(request.url);
  const origin = request.headers.get("Origin") || ALLOWED_ORIGINS[0];
  const ip = request.headers.get("CF-Connecting-IP") || "unknown";
  const path = url.pathname;
  const method = request.method;
  if (!rateLimit(ip)) {
    return json({ error: "Demasiadas solicitudes. Intenta de nuevo mas tarde." }, 429, origin);
  }
  if (method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders(origin) });
  }
  if (path === "/api/v1/health" && method === "GET") {
    return json({
      status: "ok",
      service: "fe360-api",
      version: "2.0.0",
      db: !!env.DB,
      timestamp: (/* @__PURE__ */ new Date()).toISOString(),
      origins: ALLOWED_ORIGINS
    }, 200, origin);
  }
  if (path === "/api/v1/auth/register" && method === "POST") {
    const { email, password, nombre } = await readBody(request);
    if (!email || !password) {
      return json({ error: "Email y contrase\xF1a requeridos" }, 400, origin);
    }
    if (password.length < 6) {
      return json({ error: "La contrase\xF1a debe tener al menos 6 caracteres" }, 400, origin);
    }
    const existente = await env.DB.prepare("SELECT id FROM usuarios WHERE email = ?").bind(email).first();
    if (existente) {
      return json({ error: "El correo ya est\xE1 registrado" }, 409, origin);
    }
    const { hash, salt } = await hashPassword(password);
    const id = crypto.randomUUID();
    const ahora = ahoraISO();
    await env.DB.prepare(
      "INSERT INTO usuarios (id, email, password_hash, salt, nombre, creado_en, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)"
    ).bind(id, email, hash, salt, nombre || "Usuario FE360", ahora, ahora).run();
    return json({ success: true, user: { id, email, nombre: nombre || "Usuario FE360" } }, 201, origin);
  }
  if (path === "/api/v1/auth/login" && method === "POST") {
    const { email, password } = await readBody(request);
    if (!email || !password) {
      return json({ error: "Credenciales requeridas" }, 400, origin);
    }
    const user = await env.DB.prepare("SELECT id, email, nombre, password_hash, salt FROM usuarios WHERE email = ?").bind(email).first();
    if (!user) {
      return json({ error: "Credenciales inv\xE1lidas" }, 401, origin);
    }
    const valida = await verificarPassword(password, user.password_hash, user.salt);
    if (!valida) {
      return json({ error: "Credenciales inv\xE1lidas" }, 401, origin);
    }
    await env.DB.prepare("DELETE FROM tokens_acceso WHERE usuario_id = ?").bind(user.id).run();
    await env.DB.prepare("DELETE FROM refresh_tokens WHERE usuario_id = ?").bind(user.id).run();
    const accessToken = generarToken();
    await env.DB.prepare(
      "INSERT INTO tokens_acceso (id, usuario_id, token, expires_at, created_at) VALUES (?, ?, ?, ?, ?)"
    ).bind(crypto.randomUUID(), user.id, accessToken, sumaSegundosISO(TOKEN_TTL_SECONDS), ahoraISO()).run();
    const refreshToken = generarToken();
    await env.DB.prepare(
      "INSERT INTO refresh_tokens (id, usuario_id, token, expires_at, created_at) VALUES (?, ?, ?, ?, ?)"
    ).bind(crypto.randomUUID(), user.id, refreshToken, sumaSegundosISO(REFRESH_TTL_SECONDS), ahoraISO()).run();
    return json({
      success: true,
      access_token: accessToken,
      refresh_token: refreshToken,
      expires_in: TOKEN_TTL_SECONDS,
      user: { id: user.id, email: user.email, nombre: user.nombre }
    }, 200, origin);
  }
  if (path === "/api/v1/auth/refresh" && method === "POST") {
    const { refresh_token } = await readBody(request);
    if (!refresh_token) {
      return json({ error: "Refresh token requerido" }, 400, origin);
    }
    const fila = await env.DB.prepare(
      "SELECT u.id, u.email, u.nombre FROM refresh_tokens rt JOIN usuarios u ON u.id = rt.usuario_id WHERE rt.token = ? AND rt.expires_at > ?"
    ).bind(refresh_token, ahoraISO()).first();
    if (!fila) {
      return json({ error: "Refresh token inv\xE1lido o expirado" }, 401, origin);
    }
    await env.DB.prepare("DELETE FROM refresh_tokens WHERE usuario_id = ?").bind(fila.id).run();
    await env.DB.prepare("DELETE FROM tokens_acceso WHERE usuario_id = ?").bind(fila.id).run();
    const accessToken = generarToken();
    await env.DB.prepare(
      "INSERT INTO tokens_acceso (id, usuario_id, token, expires_at, created_at) VALUES (?, ?, ?, ?, ?)"
    ).bind(crypto.randomUUID(), fila.id, accessToken, sumaSegundosISO(TOKEN_TTL_SECONDS), ahoraISO()).run();
    const nuevoRefresh = generarToken();
    await env.DB.prepare(
      "INSERT INTO refresh_tokens (id, usuario_id, token, expires_at, created_at) VALUES (?, ?, ?, ?, ?)"
    ).bind(crypto.randomUUID(), fila.id, nuevoRefresh, sumaSegundosISO(REFRESH_TTL_SECONDS), ahoraISO()).run();
    return json({
      success: true,
      access_token: accessToken,
      refresh_token: nuevoRefresh,
      expires_in: TOKEN_TTL_SECONDS,
      user: { id: fila.id, email: fila.email, nombre: fila.nombre }
    }, 200, origin);
  }
  if (path === "/api/v1/auth/logout" && method === "POST") {
    const authHeader = request.headers.get("Authorization") || "";
    const token = authHeader.replace(/^Bearer\s+/i, "").trim();
    if (token) {
      await env.DB.prepare("DELETE FROM tokens_acceso WHERE token = ?").bind(token).run();
      await env.DB.prepare("DELETE FROM refresh_tokens WHERE token = ?").bind(token).run();
    }
    return json({ success: true, message: "Sesi\xF3n cerrada" }, 200, origin);
  }
  if (path === "/api/v1/auth/password-reset-request" && method === "POST") {
    const { email } = await readBody(request);
    if (!email) return json({ error: "Email requerido" }, 400, origin);
    const user = await env.DB.prepare("SELECT id FROM usuarios WHERE email = ?").bind(email).first();
    if (!user) return json({ success: true, message: "Si el correo existe, se enviar\xE1 un enlace de recuperaci\xF3n" }, 200, origin);
    const resetToken = generarToken();
    await env.DB.prepare(
      "INSERT OR REPLACE INTO password_resets (id, usuario_id, token, expires_at, creado_en, usado) VALUES (?, ?, ?, ?, ?, 0)"
    ).bind(crypto.randomUUID(), user.id, resetToken, sumaSegundosISO(3600), ahoraISO()).run();
    return json({ success: true, message: "Si el correo existe, se enviar\xE1 un enlace de recuperaci\xF3n", reset_token: resetToken }, 200, origin);
  }
  if (path === "/api/v1/auth/password-reset-confirm" && method === "POST") {
    const { token, nueva_password } = await readBody(request);
    if (!token || !nueva_password) return json({ error: "Token y nueva contrase\xF1a requeridos" }, 400, origin);
    if (nueva_password.length < 6) return json({ error: "La contrase\xF1a debe tener al menos 6 caracteres" }, 400, origin);
    const reset = await env.DB.prepare(
      "SELECT * FROM password_resets WHERE token = ? AND usado = 0 AND expires_at > ?"
    ).bind(token, ahoraISO()).first();
    if (!reset) return json({ error: "Token inv\xE1lido o expirado" }, 401, origin);
    const { hash, salt } = await hashPassword(nueva_password);
    await env.DB.prepare("UPDATE usuarios SET password_hash = ?, salt = ?, updated_at = ? WHERE id = ?").bind(hash, salt, ahoraISO(), reset.usuario_id).run();
    await env.DB.prepare("UPDATE password_resets SET usado = 1 WHERE id = ?").bind(reset.id).run();
    await env.DB.prepare("DELETE FROM tokens_acceso WHERE usuario_id = ?").bind(reset.usuario_id).run();
    await env.DB.prepare("DELETE FROM refresh_tokens WHERE usuario_id = ?").bind(reset.usuario_id).run();
    return json({ success: true, message: "Contrase\xF1a restablecida correctamente" }, 200, origin);
  }
  if (path === "/api/v1/auth/me" && method === "GET") {
    const usuario = await autenticarUsuario(env, request);
    if (!usuario) return json({ error: "No autorizado" }, 401, origin);
    const fila = await env.DB.prepare("SELECT id, email, nombre, creado_en, updated_at FROM usuarios WHERE id = ?").bind(usuario.id).first();
    return json({ success: true, user: fila }, 200, origin);
  }
  if (path === "/api/v1/auth/account" && method === "DELETE") {
    const usuario = await autenticarUsuario(env, request);
    if (!usuario) return json({ error: "No autorizado" }, 401, origin);
    const uid = usuario.id;
    const tablas = ["tokens_acceso", "refresh_tokens", "password_resets", "favoritos", "progreso", "notas", "historial", "resaltados", "preferencias", "calendario", "sync_cola", "sync_meta"];
    for (const t of tablas) {
      await env.DB.prepare(`DELETE FROM ${t} WHERE usuario_id = ?`).bind(uid).run();
    }
    await env.DB.prepare("DELETE FROM usuarios WHERE id = ?").bind(uid).run();
    return json({ success: true, message: "Cuenta y datos eliminados permanentemente" }, 200, origin);
  }
  if (path === "/api/v1/perfil" && (method === "GET" || method === "PUT")) {
    const usuario = await autenticarUsuario(env, request);
    if (!usuario) return json({ error: "No autorizado" }, 401, origin);
    if (method === "GET") {
      const fila2 = await env.DB.prepare("SELECT id, email, nombre, creado_en, updated_at FROM usuarios WHERE id = ?").bind(usuario.id).first();
      return json({ success: true, perfil: fila2 }, 200, origin);
    }
    const { nombre } = await readBody(request);
    await env.DB.prepare("UPDATE usuarios SET nombre = ?, updated_at = ? WHERE id = ?").bind(nombre || usuario.nombre, ahoraISO(), usuario.id).run();
    const fila = await env.DB.prepare("SELECT id, email, nombre, creado_en, updated_at FROM usuarios WHERE id = ?").bind(usuario.id).first();
    return json({ success: true, perfil: fila }, 200, origin);
  }
  if (path === "/api/v1/sync" || path === "/api/v1/sync/estado" || path === "/api/v1/sync/reset") {
    const usuario = await autenticarUsuario(env, request);
    if (!usuario) return json({ error: "No autorizado" }, 401, origin);
    const uid = usuario.id;
    const ahora = ahoraISO();
    if (path === "/api/v1/sync/estado" && method === "GET") {
      const pendientes = await env.DB.prepare("SELECT COUNT(*) AS c FROM sync_cola WHERE usuario_id = ? AND estado = 'pendiente'").bind(uid).first();
      const meta = await env.DB.prepare("SELECT * FROM sync_meta WHERE usuario_id = ?").bind(uid).first();
      return json({ success: true, pendientes: pendientes?.c || 0, cursor: meta?.ultimo_cursor || null, ultima_sincronizacion: meta?.ultima_sincronizacion || null, version: meta?.version || 1 }, 200, origin);
    }
    if (path === "/api/v1/sync/reset" && method === "POST") {
      await env.DB.prepare("DELETE FROM sync_cola WHERE usuario_id = ?").bind(uid).run();
      await env.DB.prepare("DELETE FROM sync_meta WHERE usuario_id = ?").bind(uid).run();
      return json({ success: true, message: "Sincronizaci\xF3n reiniciada" }, 200, origin);
    }
    if (method === "GET") {
      const desde = url.searchParams.get("cursor") || "1970-01-01T00:00:00.000Z";
      const q = /* @__PURE__ */ __name(async (sql) => (await env.DB.prepare(sql).bind(uid, desde).all()).results || [], "q");
      const favoritos = await q("SELECT * FROM favoritos WHERE usuario_id = ? AND COALESCE(actualizado_en, creado_en) > ? ORDER BY actualizado_en DESC LIMIT 200");
      const progreso = await q("SELECT * FROM progreso WHERE usuario_id = ? AND COALESCE(actualizado_en, creado_en) > ? ORDER BY actualizado_en DESC LIMIT 200");
      const notas = await q("SELECT * FROM notas WHERE usuario_id = ? AND COALESCE(actualizado_en, creado_en) > ? ORDER BY actualizado_en DESC LIMIT 200");
      const historial = await q("SELECT * FROM historial WHERE usuario_id = ? AND COALESCE(actualizado_en, creado_en) > ? ORDER BY actualizado_en DESC LIMIT 200");
      const resaltados = await q("SELECT * FROM resaltados WHERE usuario_id = ? AND COALESCE(actualizado_en, creado_en) > ? ORDER BY actualizado_en DESC LIMIT 200");
      const calendario = await q("SELECT * FROM calendario WHERE usuario_id = ? AND COALESCE(actualizado_en, creado_en) > ? ORDER BY actualizado_en DESC LIMIT 200");
      const preferencias = (await env.DB.prepare("SELECT * FROM preferencias WHERE usuario_id = ?").bind(uid).all()).results || [];
      await env.DB.prepare("INSERT OR REPLACE INTO sync_meta (usuario_id, ultimo_cursor, ultima_sincronizacion, version, pendientes) VALUES (?, ?, ?, 2, 0)").bind(uid, ahora, ahora).run();
      return json({ success: true, cursor: ahora, sincronizado_en: ahora, datos: { favoritos, progreso, notas, historial, resaltados, calendario, preferencias } }, 200, origin);
      if (method === "POST") {
        const body = await readBody(request);
        let recibidos = 0;
        for (const f of body.favoritos || []) {
          if (f.eliminado_en) {
            await env.DB.prepare("UPDATE favoritos SET eliminado_en = ?, actualizado_en = ? WHERE id = ? AND usuario_id = ?").bind(f.eliminado_en, ahora, f.id, uid).run();
          } else {
            await env.DB.prepare("INSERT OR REPLACE INTO favoritos (id, usuario_id, modulo, item_id, titulo, creado_en, actualizado_en, eliminado_en, sincronizado_en) VALUES (?, ?, ?, ?, ?, ?, ?, NULL, ?)").bind(f.id || crypto.randomUUID(), uid, f.modulo, String(f.item_id), f.titulo || "", f.creado_en || ahora, ahora, ahora).run();
            recibidos++;
          }
        }
        for (const p of body.progreso || []) {
          if (p.eliminado_en) {
            await env.DB.prepare("UPDATE progreso SET eliminado_en = ?, actualizado_en = ? WHERE id = ? AND usuario_id = ?").bind(p.eliminado_en, ahora, p.id, uid).run();
          } else {
            await env.DB.prepare("INSERT OR REPLACE INTO progreso (id, usuario_id, modulo, clave, valor, creado_en, actualizado_en, eliminado_en, sincronizado_en) VALUES (?, ?, ?, ?, ?, ?, ?, NULL, ?)").bind(p.id || crypto.randomUUID(), uid, p.modulo, p.clave, String(p.valor), p.creado_en || ahora, ahora, ahora).run();
            recibidos++;
          }
        }
        for (const n of body.notas || []) {
          if (n.eliminado_en) {
            await env.DB.prepare("UPDATE notas SET eliminado_en = ?, actualizado_en = ? WHERE id = ? AND usuario_id = ?").bind(n.eliminado_en, ahora, n.id, uid).run();
          } else {
            await env.DB.prepare("INSERT OR REPLACE INTO notas (id, usuario_id, modulo, referencia, contenido, creado_en, actualizado_en, eliminado_en, sincronizado_en) VALUES (?, ?, ?, ?, ?, ?, ?, NULL, ?)").bind(n.id || crypto.randomUUID(), uid, n.modulo, n.referencia, n.contenido || "", n.creado_en || ahora, ahora, ahora).run();
            recibidos++;
          }
        }
        await env.DB.prepare("INSERT OR REPLACE INTO sync_meta (usuario_id, ultimo_cursor, ultima_sincronizacion, version, pendientes) VALUES (?, ?, ?, 2, 0)").bind(uid, ahora, ahora).run();
        return json({ success: true, sincronizado_en: ahora, cambios_recibidos: recibidos, cursor_cliente: body.cursor_cliente || null }, 200, origin);
      }
    }
  }
  if (path.startsWith("/api/v1/contenido/") && method === "GET") {
    const parts = path.split("/");
    const modulo = parts[4];
    const id = parts[5];
    const PRIVADOS = {
      favoritos: "favoritos",
      historial: "historial",
      progreso: "progreso",
      notas: "notas",
      resaltados: "resaltados",
      preferencias: "preferencias",
      calendario: "calendario"
    };
    for (const [ruta, tabla] of Object.entries(PRIVADOS)) {
      const base = `/api/v1/${ruta}`;
      if ((path === base || path.startsWith(base + "/")) && ["GET", "POST", "PUT", "DELETE"].includes(method)) {
        const usuario = await autenticarUsuario(env, request);
        if (!usuario) return json({ error: "No autorizado" }, 401, origin);
        const uid = usuario.id;
        const id2 = path.split("/")[4] || null;
        if (method === "GET") {
          const sql = id2 ? `SELECT * FROM ${tabla} WHERE usuario_id = ? AND id = ?` : `SELECT * FROM ${tabla} WHERE usuario_id = ? ORDER BY actualizado_en DESC LIMIT 200`;
          const filas = id2 ? (await env.DB.prepare(sql).bind(uid, id2).all()).results || [] : (await env.DB.prepare(sql).bind(uid).all()).results || [];
          return json({ success: true, datos: filas }, 200, origin);
        }
        if (method === "POST" || method === "PUT") {
          const body = await readBody(request);
          const rid = id2 || body.id || crypto.randomUUID();
          const ahora2 = ahoraISO();
          if (tabla === "favoritos") {
            await env.DB.prepare("INSERT OR REPLACE INTO favoritos (id, usuario_id, modulo, item_id, titulo, creado_en, actualizado_en, eliminado_en, sincronizado_en) VALUES (?, ?, ?, ?, ?, ?, ?, NULL, ?)").bind(rid, uid, body.modulo, String(body.item_id), body.titulo || "", body.creado_en || ahora2, ahora2, ahora2).run();
          } else if (tabla === "historial") {
            await env.DB.prepare("INSERT OR REPLACE INTO historial (id, usuario_id, modulo, contenido_id, titulo, creado_en, actualizado_en, eliminado_en, sincronizado_en) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)").bind(rid, uid, body.modulo, String(body.contenido_id), body.titulo || "", body.creado_en || ahora2, ahora2, body.eliminado_en || null, ahora2).run();
          } else if (tabla === "progreso") {
            await env.DB.prepare("INSERT OR REPLACE INTO progreso (id, usuario_id, modulo, clave, valor, creado_en, actualizado_en, eliminado_en, sincronizado_en) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)").bind(rid, uid, body.modulo, body.clave, String(body.valor), body.creado_en || ahora2, ahora2, body.eliminado_en || null, ahora2).run();
          } else if (tabla === "notas") {
            await env.DB.prepare("INSERT OR REPLACE INTO notas (id, usuario_id, modulo, referencia, contenido, creado_en, actualizado_en, eliminado_en, sincronizado_en) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)").bind(rid, uid, body.modulo, body.referencia, body.contenido || "", body.creado_en || ahora2, ahora2, body.eliminado_en || null, ahora2).run();
          } else if (tabla === "resaltados") {
            await env.DB.prepare("INSERT OR REPLACE INTO resaltados (id, usuario_id, modulo, contenido_id, texto, posicion_inicio, posicion_fin, color, creado_en, actualizado_en, eliminado_en, sincronizado_en) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)").bind(rid, uid, body.modulo, String(body.contenido_id), body.texto || "", body.posicion_inicio || 0, body.posicion_fin || 0, body.color || "#ffff00", body.creado_en || ahora2, ahora2, body.eliminado_en || null, ahora2).run();
          } else if (tabla === "preferencias") {
            await env.DB.prepare("INSERT OR REPLACE INTO preferencias (id, usuario_id, clave, valor, actualizado_en, sincronizado_en) VALUES (?, ?, ?, ?, ?, ?)").bind(rid, uid, body.clave, String(body.valor), ahora2, ahora2).run();
          } else if (tabla === "calendario") {
            await env.DB.prepare("INSERT OR REPLACE INTO calendario (id, usuario_id, titulo, descripcion, fecha_inicio, fecha_fin, recordatorio, repeticion, creado_en, actualizado_en, eliminado_en, sincronizado_en) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)").bind(rid, uid, body.titulo || "", body.descripcion || "", body.fecha_inicio || null, body.fecha_fin || null, body.recordatorio || 0, body.repeticion || "ninguna", body.creado_en || ahora2, ahora2, body.eliminado_en || null, ahora2).run();
          }
          return json({ success: true, id: rid }, 200, origin);
        }
        if (method === "DELETE") {
          if (!id2) return json({ error: "ID requerido" }, 400, origin);
          const col = tabla === "preferencias" ? null : "eliminado_en";
          if (col) {
            await env.DB.prepare(`UPDATE ${tabla} SET eliminado_en = ?, actualizado_en = ? WHERE id = ? AND usuario_id = ?`).bind(ahoraISO(), ahoraISO(), id2, uid).run();
          } else {
            await env.DB.prepare(`DELETE FROM ${tabla} WHERE id = ? AND usuario_id = ?`).bind(id2, uid).run();
          }
          return json({ success: true, eliminado: id2 }, 200, origin);
        }
      }
    }
    const file = DATA_MAP[modulo];
    if (!file) {
      return json({ error: "Modulo sin dataset estatico disponible", modulo }, 404, origin);
    }
    return Response.redirect(new URL(`/data/${file}.json${id ? "?id=" + encodeURIComponent(id) : ""}`, url).toString(), 302);
  }
  if (path === "/api/v1/buscar" && method === "GET") {
    const q = (url.searchParams.get("q") || "").trim().toLowerCase();
    const modulo = url.searchParams.get("modulo") || "";
    const resultados = [];
    if (!q) {
      return json({ q, modulo, resultados: [], total: 0 }, 200, origin);
    }
    if (!modulo || modulo === "himnario") {
      try {
        const res = await fetch(new URL("/data/himnario.json", url.origin).toString());
        const data = await res.json();
        data.himnos.slice(0, 20).forEach((h) => {
          if (h.titulo.toLowerCase().includes(q) || String(h.numero) === q) {
            resultados.push({ modulo: "himnario", id: h.numero, titulo: h.titulo, tipo: "himno", referencia: h.referencia || "", url: "/api/v1/contenido/himnario/" + h.numero, icon: "\u{1F3B5}" });
          }
        });
      } catch {
      }
    }
    if (!modulo || modulo === "las-28-creencias") {
      try {
        const res = await fetch(new URL("/data/creencias.json", url.origin).toString());
        const data = await res.json();
        data.creencias.slice(0, 20).forEach((c) => {
          if (c.titulo.toLowerCase().includes(q) || c.declaracion.toLowerCase().includes(q) || String(c.numero) === q) {
            resultados.push({ modulo: "las-28-creencias", id: c.numero, titulo: c.titulo, tipo: "creencia", categoria: c.categoria, url: "/api/v1/contenido/las-28-creencias/" + c.numero, icon: "\u{1F4DC}" });
          }
        });
      } catch {
      }
    }
    if (!modulo || modulo === "fe-de-jesus") {
      try {
        const res = await fetch(new URL("/data/fe-de-jesus.json", url.origin).toString());
        const data = await res.json();
        data.lecciones.slice(0, 20).forEach((l) => {
          if (l.titulo.toLowerCase().includes(q) || String(l.numero) === q) {
            resultados.push({ modulo: "fe-de-jesus", id: l.numero, titulo: l.titulo, tipo: "leccion", preguntas: l.preguntas?.length || 0, url: "/api/v1/contenido/fe-de-jesus/" + l.numero, icon: "\u271D\uFE0F" });
          }
        });
      } catch {
      }
    }
    return json({ q, modulo, resultados, total: resultados.length }, 200, origin);
  }
  if (path === "/api/v1/modulos" && method === "GET") {
    return json({
      modulos: Object.values(MODULES_META),
      total: Object.keys(MODULES_META).length,
      timestamp: (/* @__PURE__ */ new Date()).toISOString()
    }, 200, origin);
  }
  if (path === "/api/v1/estado" && method === "GET") {
    return json({
      online: true,
      servicio: "fe360-api",
      version: "2.0.0",
      contenido_disponible: { himnario: "disponible", biblia_rv1960: "disponible", biblia_lbla: "disponible", creencias: "disponible", fe_de_jesus: "disponible" },
      fuentes_externas: { escuela_sabatica: "https://www.adventistas.org/es/escuela-sabatica/", devocion_matutina: "https://www.adventistas.org/es/devocional/", clubes_ja: "https://mundoja.org/" },
      r2_public: R2_PUBLIC
    }, 200, origin);
  }
  const ABSG_BASE = "https://absg.sspmadventist.org";
  if (path === "/api/v1/escuela-sabatica/quarterlies" && method === "GET") {
    try {
      const res = await fetch(`${ABSG_BASE}/api/v2/es/quarterlies/index.json`, {
        headers: { "Accept": "application/json" }
      });
      if (!res.ok) throw new Error(`ABSG error: ${res.status}`);
      const data = await res.json();
      const trimestres = data.map((q) => ({
        id: q.id,
        index: q.index,
        title: q.title,
        description: q.description,
        human_date: q.human_date,
        start_date: q.start_date,
        end_date: q.end_date,
        color_primary: q.color_primary,
        color_primary_dark: q.color_primary_dark,
        splash: q.splash,
        cover: q.cover,
        lang: q.lang,
        path: q.path,
        full_path: q.full_path,
        introduction: q.introduction || "",
        lessons_count: q.lessons?.length || 0
      }));
      return json({ success: true, trimestres, fuente: ABSG_BASE, total: trimestres.length }, 200, origin);
    } catch (e) {
      return json({ error: "No se pudieron obtener los trimestres de Escuela Sab\xE1tica", detalle: e.message }, 502, origin);
    }
  }
  if (path.startsWith("/api/v1/escuela-sabatica/quarterlies/") && method === "GET") {
    const parts = path.split("/");
    const id = parts[parts.length - 1];
    try {
      const res = await fetch(`${ABSG_BASE}/api/v2/es/quarterlies/${id}/index.json`, {
        headers: { "Accept": "application/json" }
      });
      if (!res.ok) throw new Error(`ABSG error: ${res.status}`);
      const data = await res.json();
      const lecciones = (data.lessons || []).map((l, idx) => ({
        id: l.id || `ss-${idx + 1}`,
        numero: l.number || l.numero || idx + 1,
        titulo: l.title || l.titulo || "Lecci\xF3n",
        dia: l.day || l.dia || "",
        fecha: l.date || l.fecha || "",
        texto: l.content || l.texto || l.content_md || "",
        versiculoClave: l.key_verse || l.versiculo_clave || "",
        audioUrl: l.audio || l.audioUrl || "",
        videoUrl: l.video || l.videoUrl || "",
        secciones: l.sections || l.secciones || []
      }));
      return json({
        success: true,
        trimestre: {
          id: data.id,
          index: data.index,
          title: data.title,
          description: data.description,
          human_date: data.human_date,
          start_date: data.start_date,
          end_date: data.end_date,
          color_primary: data.color_primary,
          color_primary_dark: data.color_primary_dark,
          splash: data.splash,
          cover: data.cover,
          lang: data.lang,
          introduction: data.introduction || "",
          lessons: lecciones
        },
        fuente: ABSG_BASE
      }, 200, origin);
    } catch (e) {
      return json({ error: "No se pudo obtener el trimestre de Escuela Sab\xE1tica", detalle: e.message }, 502, origin);
    }
  }
  if (path === "/api/v1/config" && method === "GET") {
    return json({
      app: { name: "FE360", version: "2.0.0" },
      r2: { public: R2_PUBLIC, bucket: R2_BUCKET },
      modulos: Object.keys(MODULES_META),
      login_optional: true,
      offline_first: true
    }, 200, origin);
  }
  return json({ error: "Ruta no encontrada" }, 404, origin);
}
__name(onRequest, "onRequest");

// ../.wrangler/tmp/pages-GmmlGI/functionsRoutes-0.6180717328836914.mjs
var routes = [
  {
    routePath: "/api/:path*",
    mountPath: "/api",
    method: "",
    middlewares: [],
    modules: [onRequest]
  }
];

// ../../../AppData/Roaming/npm/node_modules/wrangler/node_modules/path-to-regexp/dist.es2015/index.js
function lexer(str) {
  var tokens = [];
  var i = 0;
  while (i < str.length) {
    var char = str[i];
    if (char === "*" || char === "+" || char === "?") {
      tokens.push({ type: "MODIFIER", index: i, value: str[i++] });
      continue;
    }
    if (char === "\\") {
      tokens.push({ type: "ESCAPED_CHAR", index: i++, value: str[i++] });
      continue;
    }
    if (char === "{") {
      tokens.push({ type: "OPEN", index: i, value: str[i++] });
      continue;
    }
    if (char === "}") {
      tokens.push({ type: "CLOSE", index: i, value: str[i++] });
      continue;
    }
    if (char === ":") {
      var name = "";
      var j = i + 1;
      while (j < str.length) {
        var code = str.charCodeAt(j);
        if (
          // `0-9`
          code >= 48 && code <= 57 || // `A-Z`
          code >= 65 && code <= 90 || // `a-z`
          code >= 97 && code <= 122 || // `_`
          code === 95
        ) {
          name += str[j++];
          continue;
        }
        break;
      }
      if (!name)
        throw new TypeError("Missing parameter name at ".concat(i));
      tokens.push({ type: "NAME", index: i, value: name });
      i = j;
      continue;
    }
    if (char === "(") {
      var count = 1;
      var pattern = "";
      var j = i + 1;
      if (str[j] === "?") {
        throw new TypeError('Pattern cannot start with "?" at '.concat(j));
      }
      while (j < str.length) {
        if (str[j] === "\\") {
          pattern += str[j++] + str[j++];
          continue;
        }
        if (str[j] === ")") {
          count--;
          if (count === 0) {
            j++;
            break;
          }
        } else if (str[j] === "(") {
          count++;
          if (str[j + 1] !== "?") {
            throw new TypeError("Capturing groups are not allowed at ".concat(j));
          }
        }
        pattern += str[j++];
      }
      if (count)
        throw new TypeError("Unbalanced pattern at ".concat(i));
      if (!pattern)
        throw new TypeError("Missing pattern at ".concat(i));
      tokens.push({ type: "PATTERN", index: i, value: pattern });
      i = j;
      continue;
    }
    tokens.push({ type: "CHAR", index: i, value: str[i++] });
  }
  tokens.push({ type: "END", index: i, value: "" });
  return tokens;
}
__name(lexer, "lexer");
function parse(str, options) {
  if (options === void 0) {
    options = {};
  }
  var tokens = lexer(str);
  var _a = options.prefixes, prefixes = _a === void 0 ? "./" : _a, _b = options.delimiter, delimiter = _b === void 0 ? "/#?" : _b;
  var result = [];
  var key = 0;
  var i = 0;
  var path = "";
  var tryConsume = /* @__PURE__ */ __name(function(type) {
    if (i < tokens.length && tokens[i].type === type)
      return tokens[i++].value;
  }, "tryConsume");
  var mustConsume = /* @__PURE__ */ __name(function(type) {
    var value2 = tryConsume(type);
    if (value2 !== void 0)
      return value2;
    var _a2 = tokens[i], nextType = _a2.type, index = _a2.index;
    throw new TypeError("Unexpected ".concat(nextType, " at ").concat(index, ", expected ").concat(type));
  }, "mustConsume");
  var consumeText = /* @__PURE__ */ __name(function() {
    var result2 = "";
    var value2;
    while (value2 = tryConsume("CHAR") || tryConsume("ESCAPED_CHAR")) {
      result2 += value2;
    }
    return result2;
  }, "consumeText");
  var isSafe = /* @__PURE__ */ __name(function(value2) {
    for (var _i = 0, delimiter_1 = delimiter; _i < delimiter_1.length; _i++) {
      var char2 = delimiter_1[_i];
      if (value2.indexOf(char2) > -1)
        return true;
    }
    return false;
  }, "isSafe");
  var safePattern = /* @__PURE__ */ __name(function(prefix2) {
    var prev = result[result.length - 1];
    var prevText = prefix2 || (prev && typeof prev === "string" ? prev : "");
    if (prev && !prevText) {
      throw new TypeError('Must have text between two parameters, missing text after "'.concat(prev.name, '"'));
    }
    if (!prevText || isSafe(prevText))
      return "[^".concat(escapeString(delimiter), "]+?");
    return "(?:(?!".concat(escapeString(prevText), ")[^").concat(escapeString(delimiter), "])+?");
  }, "safePattern");
  while (i < tokens.length) {
    var char = tryConsume("CHAR");
    var name = tryConsume("NAME");
    var pattern = tryConsume("PATTERN");
    if (name || pattern) {
      var prefix = char || "";
      if (prefixes.indexOf(prefix) === -1) {
        path += prefix;
        prefix = "";
      }
      if (path) {
        result.push(path);
        path = "";
      }
      result.push({
        name: name || key++,
        prefix,
        suffix: "",
        pattern: pattern || safePattern(prefix),
        modifier: tryConsume("MODIFIER") || ""
      });
      continue;
    }
    var value = char || tryConsume("ESCAPED_CHAR");
    if (value) {
      path += value;
      continue;
    }
    if (path) {
      result.push(path);
      path = "";
    }
    var open = tryConsume("OPEN");
    if (open) {
      var prefix = consumeText();
      var name_1 = tryConsume("NAME") || "";
      var pattern_1 = tryConsume("PATTERN") || "";
      var suffix = consumeText();
      mustConsume("CLOSE");
      result.push({
        name: name_1 || (pattern_1 ? key++ : ""),
        pattern: name_1 && !pattern_1 ? safePattern(prefix) : pattern_1,
        prefix,
        suffix,
        modifier: tryConsume("MODIFIER") || ""
      });
      continue;
    }
    mustConsume("END");
  }
  return result;
}
__name(parse, "parse");
function match(str, options) {
  var keys = [];
  var re = pathToRegexp(str, keys, options);
  return regexpToFunction(re, keys, options);
}
__name(match, "match");
function regexpToFunction(re, keys, options) {
  if (options === void 0) {
    options = {};
  }
  var _a = options.decode, decode = _a === void 0 ? function(x) {
    return x;
  } : _a;
  return function(pathname) {
    var m = re.exec(pathname);
    if (!m)
      return false;
    var path = m[0], index = m.index;
    var params = /* @__PURE__ */ Object.create(null);
    var _loop_1 = /* @__PURE__ */ __name(function(i2) {
      if (m[i2] === void 0)
        return "continue";
      var key = keys[i2 - 1];
      if (key.modifier === "*" || key.modifier === "+") {
        params[key.name] = m[i2].split(key.prefix + key.suffix).map(function(value) {
          return decode(value, key);
        });
      } else {
        params[key.name] = decode(m[i2], key);
      }
    }, "_loop_1");
    for (var i = 1; i < m.length; i++) {
      _loop_1(i);
    }
    return { path, index, params };
  };
}
__name(regexpToFunction, "regexpToFunction");
function escapeString(str) {
  return str.replace(/([.+*?=^!:${}()[\]|/\\])/g, "\\$1");
}
__name(escapeString, "escapeString");
function flags(options) {
  return options && options.sensitive ? "" : "i";
}
__name(flags, "flags");
function regexpToRegexp(path, keys) {
  if (!keys)
    return path;
  var groupsRegex = /\((?:\?<(.*?)>)?(?!\?)/g;
  var index = 0;
  var execResult = groupsRegex.exec(path.source);
  while (execResult) {
    keys.push({
      // Use parenthesized substring match if available, index otherwise
      name: execResult[1] || index++,
      prefix: "",
      suffix: "",
      modifier: "",
      pattern: ""
    });
    execResult = groupsRegex.exec(path.source);
  }
  return path;
}
__name(regexpToRegexp, "regexpToRegexp");
function arrayToRegexp(paths, keys, options) {
  var parts = paths.map(function(path) {
    return pathToRegexp(path, keys, options).source;
  });
  return new RegExp("(?:".concat(parts.join("|"), ")"), flags(options));
}
__name(arrayToRegexp, "arrayToRegexp");
function stringToRegexp(path, keys, options) {
  return tokensToRegexp(parse(path, options), keys, options);
}
__name(stringToRegexp, "stringToRegexp");
function tokensToRegexp(tokens, keys, options) {
  if (options === void 0) {
    options = {};
  }
  var _a = options.strict, strict = _a === void 0 ? false : _a, _b = options.start, start = _b === void 0 ? true : _b, _c = options.end, end = _c === void 0 ? true : _c, _d = options.encode, encode = _d === void 0 ? function(x) {
    return x;
  } : _d, _e = options.delimiter, delimiter = _e === void 0 ? "/#?" : _e, _f = options.endsWith, endsWith = _f === void 0 ? "" : _f;
  var endsWithRe = "[".concat(escapeString(endsWith), "]|$");
  var delimiterRe = "[".concat(escapeString(delimiter), "]");
  var route = start ? "^" : "";
  for (var _i = 0, tokens_1 = tokens; _i < tokens_1.length; _i++) {
    var token = tokens_1[_i];
    if (typeof token === "string") {
      route += escapeString(encode(token));
    } else {
      var prefix = escapeString(encode(token.prefix));
      var suffix = escapeString(encode(token.suffix));
      if (token.pattern) {
        if (keys)
          keys.push(token);
        if (prefix || suffix) {
          if (token.modifier === "+" || token.modifier === "*") {
            var mod = token.modifier === "*" ? "?" : "";
            route += "(?:".concat(prefix, "((?:").concat(token.pattern, ")(?:").concat(suffix).concat(prefix, "(?:").concat(token.pattern, "))*)").concat(suffix, ")").concat(mod);
          } else {
            route += "(?:".concat(prefix, "(").concat(token.pattern, ")").concat(suffix, ")").concat(token.modifier);
          }
        } else {
          if (token.modifier === "+" || token.modifier === "*") {
            throw new TypeError('Can not repeat "'.concat(token.name, '" without a prefix and suffix'));
          }
          route += "(".concat(token.pattern, ")").concat(token.modifier);
        }
      } else {
        route += "(?:".concat(prefix).concat(suffix, ")").concat(token.modifier);
      }
    }
  }
  if (end) {
    if (!strict)
      route += "".concat(delimiterRe, "?");
    route += !options.endsWith ? "$" : "(?=".concat(endsWithRe, ")");
  } else {
    var endToken = tokens[tokens.length - 1];
    var isEndDelimited = typeof endToken === "string" ? delimiterRe.indexOf(endToken[endToken.length - 1]) > -1 : endToken === void 0;
    if (!strict) {
      route += "(?:".concat(delimiterRe, "(?=").concat(endsWithRe, "))?");
    }
    if (!isEndDelimited) {
      route += "(?=".concat(delimiterRe, "|").concat(endsWithRe, ")");
    }
  }
  return new RegExp(route, flags(options));
}
__name(tokensToRegexp, "tokensToRegexp");
function pathToRegexp(path, keys, options) {
  if (path instanceof RegExp)
    return regexpToRegexp(path, keys);
  if (Array.isArray(path))
    return arrayToRegexp(path, keys, options);
  return stringToRegexp(path, keys, options);
}
__name(pathToRegexp, "pathToRegexp");

// ../../../AppData/Roaming/npm/node_modules/wrangler/templates/pages-template-worker.ts
var escapeRegex = /[.+?^${}()|[\]\\]/g;
function getOriginalPathPrefix(requestPath, normalizedPrefix) {
  let end = 0;
  for (let index = 0; index < normalizedPrefix.length; index++) {
    end++;
    if (normalizedPrefix[index] === "/") {
      while (requestPath[end] === "/") {
        end++;
      }
    }
  }
  return requestPath.slice(0, end);
}
__name(getOriginalPathPrefix, "getOriginalPathPrefix");
function* executeRequest(request) {
  const requestPath = new URL(request.url).pathname;
  const normalizedRequestPath = requestPath.replace(/\/+/g, "/");
  for (const route of [...routes].reverse()) {
    if (route.method && route.method !== request.method) {
      continue;
    }
    const routeMatcher = match(route.routePath.replace(escapeRegex, "\\$&"), {
      end: false
    });
    const mountMatcher = match(route.mountPath.replace(escapeRegex, "\\$&"), {
      end: false
    });
    const matchResult = routeMatcher(requestPath) || routeMatcher(normalizedRequestPath);
    const originalMountMatch = mountMatcher(requestPath);
    const mountMatchResult = originalMountMatch || mountMatcher(normalizedRequestPath);
    if (matchResult && mountMatchResult) {
      const path = originalMountMatch ? originalMountMatch.path : getOriginalPathPrefix(requestPath, mountMatchResult.path);
      for (const handler of route.middlewares.flat()) {
        yield {
          handler,
          params: matchResult.params,
          path
        };
      }
    }
  }
  for (const route of routes) {
    if (route.method && route.method !== request.method) {
      continue;
    }
    const routeMatcher = match(route.routePath.replace(escapeRegex, "\\$&"), {
      end: true
    });
    const mountMatcher = match(route.mountPath.replace(escapeRegex, "\\$&"), {
      end: false
    });
    const matchResult = routeMatcher(requestPath);
    const mountMatchResult = mountMatcher(requestPath);
    if (matchResult && mountMatchResult && route.modules.length) {
      for (const handler of route.modules.flat()) {
        yield {
          handler,
          params: matchResult.params,
          path: matchResult.path
        };
      }
      break;
    }
  }
}
__name(executeRequest, "executeRequest");
var pages_template_worker_default = {
  async fetch(originalRequest, env, workerContext) {
    let request = originalRequest;
    const handlerIterator = executeRequest(request);
    let data = {};
    let isFailOpen = false;
    const next = /* @__PURE__ */ __name(async (input, init) => {
      if (input !== void 0) {
        let url = input;
        if (typeof input === "string") {
          url = new URL(input, request.url).toString();
        }
        request = new Request(url, init);
      }
      const result = handlerIterator.next();
      if (result.done === false) {
        const { handler, params, path } = result.value;
        const context = {
          request: new Request(request.clone()),
          functionPath: path,
          next,
          params,
          get data() {
            return data;
          },
          set data(value) {
            if (typeof value !== "object" || value === null) {
              throw new Error("context.data must be an object");
            }
            data = value;
          },
          env,
          waitUntil: workerContext.waitUntil.bind(workerContext),
          passThroughOnException: /* @__PURE__ */ __name(() => {
            isFailOpen = true;
          }, "passThroughOnException")
        };
        const response = await handler(context);
        if (!(response instanceof Response)) {
          throw new Error("Your Pages function should return a Response");
        }
        return cloneResponse(response);
      } else if ("ASSETS") {
        const response = await env["ASSETS"].fetch(request);
        return cloneResponse(response);
      } else {
        const response = await fetch(request);
        return cloneResponse(response);
      }
    }, "next");
    try {
      return await next();
    } catch (error) {
      if (isFailOpen) {
        const response = await env["ASSETS"].fetch(request);
        return cloneResponse(response);
      }
      throw error;
    }
  }
};
var cloneResponse = /* @__PURE__ */ __name((response) => (
  // https://fetch.spec.whatwg.org/#null-body-status
  new Response(
    [101, 204, 205, 304].includes(response.status) ? null : response.body,
    response
  )
), "cloneResponse");
export {
  pages_template_worker_default as default
};
