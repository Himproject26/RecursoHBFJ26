/* config.js — Configuración y entornos de FE360 */
const CONFIG = {
  app: { name: 'FE360', version: '1.0.0', debug: false },
  r2: {
    bucketName: 'archivos-fe360',
    publicUrl: 'https://pub-ad6aa7c3314b4a6782e0904b31955ea6.r2.dev',
  },
  api: { baseUrl: '', apiKey: '' },
  storage: { dbName: 'fe360_db', dbVersion: 1 },
  modules: [
    { id: 'himnario', name: 'Himnario', icon: '🎵', desc: 'Cantado e Instrumental', route: '/himnario' },
    { id: 'biblia', name: 'Biblia', icon: '📖', desc: 'Selección de versiones', route: '/biblia' },
    { id: 'escuela-sabatica', name: 'Escuela Sabática', icon: '🏫', desc: 'Lección del día', route: '/escuela-sabatica' },
    { id: 'devocion-matutina', name: 'Devoción Matutina', icon: '🌅', desc: 'Matinales niños/jóvenes/adultos/damas', route: '/devocion-matutina' },
    { id: 'fe-de-jesus', name: 'Fe de Jesús', icon: '✝️', desc: 'Selector de lecciones', route: '/fe-de-jesus' },
    { id: 'las-28-creencias', name: 'Las 28 Creencias', icon: '📜', desc: 'Búsqueda por palabra/frase/título', route: '/las-28-creencias' },
    { id: 'clubes-ja', name: 'Clubes y JA', icon: '🤝', desc: 'Contenido mundoja.org', route: '/clubes-ja' },
    { id: 'calendario', name: 'Calendario', icon: '📅', desc: 'Eventos y alertas', route: '/calendario' },
  ],
};
function getConfig() { return Object.freeze(CONFIG); }
function getModuleConfig(moduleId) {
  const module = CONFIG.modules.find(m => m.id === moduleId);
  if (!module) throw new Error(`Módulo no encontrado: ${moduleId}`);
  return Object.freeze(module);
}
export { getConfig, getModuleConfig, CONFIG };
