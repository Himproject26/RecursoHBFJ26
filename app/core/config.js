/**
 * config.js — Configuración y entornos de FE360
 * Lee variables de entorno con valores por defecto seguros.
 * No contiene secretos hardcodeados.
 */

const CONFIG = {
  app: {
    name: 'FE360',
    version: '1.0.0',
    debug: false,
  },
  r2: {
    bucketName: 'archivos-fe360',
    publicUrl: 'https://pub-ad6aa7c3314b4a6782e0904b31955ea6.r2.dev',
    accountId: '',
    accessKeyId: '',
    secretAccessKey: '',
  },
  api: {
    baseUrl: 'https://fe360-api.solproject130.workers.dev',
    apiKey: '',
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
      icon: '🎵',
      desc: 'Cantado e Instrumental',
      route: '/himnario',
      audioPath: 'audios/himnario',
    },
    biblia: {
      id: 'biblia',
      name: 'Biblia',
      version: '1.0.0',
      icon: '📖',
      desc: 'Selección de versiones',
      route: '/biblia',
    },
    escuelaSabatica: {
      id: 'escuela-sabatica',
      name: 'Escuela Sabática',
      version: '1.0.0',
      icon: '🏫',
      desc: 'Lección del día',
      route: '/escuela-sabatica',
    },
    devocionMatutina: {
      id: 'devocion-matutina',
      name: 'Devoción Matutina',
      version: '1.0.0',
      icon: '🌅',
      desc: 'Matinales niños/jóvenes/adultos/damas',
      route: '/devocion-matutina',
    },
    feDeJesus: {
      id: 'fe-de-jesus',
      name: 'Fe de Jesús',
      version: '1.0.0',
      icon: '✝️',
      desc: 'Selector de lecciones',
      route: '/fe-de-jesus',
    },
    las28Creencias: {
      id: 'las-28-creencias',
      name: 'Las 28 Creencias',
      version: '1.0.0',
      icon: '📜',
      desc: 'Búsqueda por palabra/frase/título',
      route: '/las-28-creencias',
    },
    clubesJa: {
      id: 'clubes-ja',
      name: 'Clubes y JA',
      version: '1.0.0',
      icon: '🤝',
      desc: 'Contenido mundoja.org',
      route: '/clubes-ja',
    },
    calendario: {
      id: 'calendario',
      name: 'Calendario de eventos',
      version: '1.0.0',
      icon: '📅',
      desc: 'Actividades y alertas',
      route: '/calendario',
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