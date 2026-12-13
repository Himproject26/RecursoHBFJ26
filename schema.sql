-- =========================================================================
-- FE360 — Esquema D1 definitivo (recurso-hbfj26-db)
-- Solo datos pequeños de sincronización. Nunca lecturas completas ni audios.
-- Estos archivos grandes viven en: /data/*.json (Pages) y R2 (archivos-fe360).
-- FECHA: 2026-12-12
-- =========================================================================

-- Usuario local/remoto
CREATE TABLE IF NOT EXISTS usuarios (
  id TEXT PRIMARY KEY,
  email TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  salt TEXT,
  nombre TEXT,
  creado_en TEXT DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT
);

-- Tokens de acceso (corta duración, revocables)
CREATE TABLE IF NOT EXISTS tokens_acceso (
  id TEXT PRIMARY KEY,
  usuario_id TEXT NOT NULL,
  token TEXT UNIQUE NOT NULL,
  expires_at TEXT NOT NULL,
  created_at TEXT NOT NULL,
  FOREIGN KEY (usuario_id) REFERENCES usuarios(id)
);

-- Refresh tokens (larga duración, rotación al renovar)
CREATE TABLE IF NOT EXISTS refresh_tokens (
  id TEXT PRIMARY KEY,
  usuario_id TEXT NOT NULL,
  token TEXT UNIQUE NOT NULL,
  expires_at TEXT NOT NULL,
  created_at TEXT NOT NULL,
  FOREIGN KEY (usuario_id) REFERENCES usuarios(id)
);

-- Recuperación de contraseña (tokens de un solo uso, 1 hora)
CREATE TABLE IF NOT EXISTS password_resets (
  id TEXT PRIMARY KEY,
  usuario_id TEXT NOT NULL,
  token TEXT UNIQUE NOT NULL,
  expires_at TEXT NOT NULL,
  creado_en TEXT NOT NULL,
  usado INTEGER NOT NULL DEFAULT 0,
  FOREIGN KEY (usuario_id) REFERENCES usuarios(id)
);

-- Datos privados por usuario (con eliminación lógica y metadatos de sync)
CREATE TABLE IF NOT EXISTS favoritos (
  id TEXT PRIMARY KEY,
  usuario_id TEXT NOT NULL,
  modulo TEXT NOT NULL,
  item_id TEXT NOT NULL,
  titulo TEXT,
  creado_en TEXT DEFAULT CURRENT_TIMESTAMP,
  actualizado_en TEXT,
  eliminado_en TEXT,
  sincronizado_en TEXT,
  FOREIGN KEY (usuario_id) REFERENCES usuarios(id)
);

CREATE TABLE IF NOT EXISTS progreso (
  id TEXT PRIMARY KEY,
  usuario_id TEXT NOT NULL,
  modulo TEXT NOT NULL,
  clave TEXT NOT NULL,
  valor TEXT NOT NULL,
  creado_en TEXT,
  actualizado_en TEXT DEFAULT CURRENT_TIMESTAMP,
  eliminado_en TEXT,
  sincronizado_en TEXT,
  FOREIGN KEY (usuario_id) REFERENCES usuarios(id)
);

CREATE TABLE IF NOT EXISTS notas (
  id TEXT PRIMARY KEY,
  usuario_id TEXT NOT NULL,
  modulo TEXT NOT NULL,
  referencia TEXT NOT NULL,
  contenido TEXT NOT NULL,
  creado_en TEXT,
  actualizado_en TEXT DEFAULT CURRENT_TIMESTAMP,
  eliminado_en TEXT,
  sincronizado_en TEXT,
  FOREIGN KEY (usuario_id) REFERENCES usuarios(id)
);

CREATE TABLE IF NOT EXISTS historial (
  id TEXT PRIMARY KEY,
  usuario_id TEXT NOT NULL,
  modulo TEXT NOT NULL,
  contenido_id TEXT NOT NULL,
  titulo TEXT,
  creado_en TEXT NOT NULL,
  actualizado_en TEXT NOT NULL,
  eliminado_en TEXT,
  sincronizado_en TEXT,
  FOREIGN KEY (usuario_id) REFERENCES usuarios(id)
);

CREATE TABLE IF NOT EXISTS resaltados (
  id TEXT PRIMARY KEY,
  usuario_id TEXT NOT NULL,
  modulo TEXT NOT NULL,
  contenido_id TEXT NOT NULL,
  texto TEXT NOT NULL,
  posicion_inicio INTEGER NOT NULL DEFAULT 0,
  posicion_fin INTEGER NOT NULL DEFAULT 0,
  color TEXT NOT NULL DEFAULT '#ffff00',
  creado_en TEXT NOT NULL,
  actualizado_en TEXT NOT NULL,
  eliminado_en TEXT,
  sincronizado_en TEXT,
  FOREIGN KEY (usuario_id) REFERENCES usuarios(id)
);

CREATE TABLE IF NOT EXISTS preferencias (
  id TEXT PRIMARY KEY,
  usuario_id TEXT NOT NULL,
  clave TEXT NOT NULL,
  valor TEXT NOT NULL,
  actualizado_en TEXT NOT NULL,
  sincronizado_en TEXT,
  UNIQUE(usuario_id, clave),
  FOREIGN KEY (usuario_id) REFERENCES usuarios(id)
);

CREATE TABLE IF NOT EXISTS calendario (
  id TEXT PRIMARY KEY,
  usuario_id TEXT NOT NULL,
  titulo TEXT NOT NULL,
  descripcion TEXT,
  fecha_inicio TEXT,
  fecha_fin TEXT,
  recordatorio INTEGER NOT NULL DEFAULT 0,
  repeticion TEXT NOT NULL DEFAULT 'ninguna',
  creado_en TEXT NOT NULL,
  actualizado_en TEXT NOT NULL,
  eliminado_en TEXT,
  sincronizado_en TEXT,
  FOREIGN KEY (usuario_id) REFERENCES usuarios(id)
);

-- Cola y metadatos de sincronización
CREATE TABLE IF NOT EXISTS sync_cola (
  id TEXT PRIMARY KEY,
  usuario_id TEXT NOT NULL,
  tipo_entidad TEXT NOT NULL,
  entidad_id TEXT NOT NULL,
  operacion TEXT NOT NULL,
  payload TEXT,
  estado TEXT NOT NULL DEFAULT 'pendiente',
  intentos INTEGER NOT NULL DEFAULT 0,
  ultimo_error TEXT,
  creado_en TEXT NOT NULL,
  actualizado_en TEXT NOT NULL,
  FOREIGN KEY (usuario_id) REFERENCES usuarios(id)
);

CREATE TABLE IF NOT EXISTS sync_meta (
  usuario_id TEXT PRIMARY KEY,
  ultimo_cursor TEXT,
  ultima_sincronizacion TEXT,
  version INTEGER NOT NULL DEFAULT 1,
  pendientes INTEGER NOT NULL DEFAULT 0,
  FOREIGN KEY (usuario_id) REFERENCES usuarios(id)
);

CREATE INDEX IF NOT EXISTS idx_tokens_usuario ON tokens_acceso(usuario_id);
CREATE INDEX IF NOT EXISTS idx_refresh_usuario ON refresh_tokens(usuario_id);
CREATE INDEX IF NOT EXISTS idx_favoritos_usuario ON favoritos(usuario_id);
CREATE INDEX IF NOT EXISTS idx_progreso_usuario ON progreso(usuario_id);
CREATE INDEX IF NOT EXISTS idx_notas_usuario ON notas(usuario_id);
CREATE INDEX IF NOT EXISTS idx_historial_usuario ON historial(usuario_id);
CREATE INDEX IF NOT EXISTS idx_resaltados_usuario ON resaltados(usuario_id);
CREATE INDEX IF NOT EXISTS idx_calendario_usuario ON calendario(usuario_id);
CREATE INDEX IF NOT EXISTS idx_sync_cola_usuario ON sync_cola(usuario_id, estado);

