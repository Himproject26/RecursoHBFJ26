/**
 * config.js — Configuración y entornos de FE360
 * Lee variables de entorno con valores por defecto seguros.
 * No contiene secretos hardcodeados.
 */

const CONFIG = {
  app: {
    name: process.env.APP_NAME || 'FE360',
    version: process.env.APP_VERSION || '1.0.0',
    debug: process.env.APP_DEBUG === 'true' || false,
  },
  r2: {
    bucketName: process.env.R2_BUCKET_NAME || 'archivos-fe360',
    publicUrl: process.env.R2_PUBLIC_URL || 'https://pub-ad6aa7c3314b4a6782e0904b31955ea6.r2.dev',
    accountId: process.env.R2_ACCOUNT_ID || '',
    accessKeyId: process.env.R2_ACCESS_KEY_ID || '',
    secretAccessKey: process.env.R2_SECRET_ACCESS_KEY || '',
  },
  api: {
    baseUrl: process.env.API_BASE_URL || '',
    apiKey: process.env.API_KEY || '',
  },
  storage: {
    dbName: 'fe360_db',
    dbVersion: 1,
  },
  modules: {
    himnario: {
      id: 'himnario',
      name: 'Himnario',
      version: '1.0.0',
      audioPath: 'audios/himnario',
    },
    biblia: {
      id: 'biblia',
      name: 'Biblia',
      version: '1.0.0',
    },
    escuelaSabatica: {
      id: 'escuela-sabatica',
      name: 'Escuela Sabática',
      version: '1.0.0',
    },
    devocionMatutina: {
      id: 'devocion-matutina',
      name: 'Devoción Matutina',
      version: '1.0.0',
    },
    feDeJesus: {
      id: 'fe-de-jesus',
      name: 'Fe de Jesús',
      version: '1.0.0',
    },
    las28Creencias: {
      id: 'las-28-creencias',
      name: 'Las 28 Creencias',
      version: '1.0.0',
    },
    clubesJa: {
      id: 'clubes-ja',
      name: 'Clubes y JA',
      version: '1.0.0',
    },
    calendario: {
      id: 'calendario',
      name: 'Calendario de eventos',
      version: '1.0.0',
    },
  },
};

function getConfig() {
  return Object.freeze(CONFIG);
}

function getModuleConfig(moduleId) {
  const module = CONFIG.modules[moduleId];
  if (!module) {
    throw new Error(`Módulo no encontrado: ${moduleId}`);
  }
  return Object.freeze(module);
}

export { getConfig, getModuleConfig, CONFIG };