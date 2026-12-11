-- Esquema D1 para FE360 (solo datos ligeros de sincronización; nunca lecturas completas)
CREATE TABLE IF NOT EXISTS usuarios (
  id TEXT PRIMARY KEY,
  email TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  nombre TEXT,
  creado_en TEXT DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS favoritos (
  id TEXT PRIMARY KEY,
  usuario_id TEXT NOT NULL,
  modulo TEXT NOT NULL,
  item_id TEXT NOT NULL,
  creado_en TEXT DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (usuario_id) REFERENCES usuarios(id)
);

CREATE TABLE IF NOT EXISTS progreso (
  id TEXT PRIMARY KEY,
  usuario_id TEXT NOT NULL,
  modulo TEXT NOT NULL,
  clave TEXT NOT NULL,
  valor TEXT NOT NULL,
  actualizado_en TEXT DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (usuario_id) REFERENCES usuarios(id)
);

CREATE TABLE IF NOT EXISTS notas (
  id TEXT PRIMARY KEY,
  usuario_id TEXT NOT NULL,
  modulo TEXT NOT NULL,
  referencia TEXT NOT NULL,
  contenido TEXT NOT NULL,
  actualizado_en TEXT DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (usuario_id) REFERENCES usuarios(id)
);
