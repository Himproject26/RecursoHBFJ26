/**
 * init-data.js — Inicializador automático de datos para FE360
 * Carga todos los archivos JSON locales en IndexedDB al iniciar la app.
 * Funciona completamente offline.
 */

import { save, getAll } from './storage.js';

const DATA_FILES = [
  { file: 'data/himnario.json', store: 'contenido_modulo', moduloId: 'himnario', key: 'himnario' },
  { file: 'data/biblia.json', store: 'contenido_modulo', moduloId: 'biblia', key: 'biblia' },
  { file: 'data/escuela-sabatica.json', store: 'contenido_modulo', moduloId: 'escuela-sabatica', key: 'escuela-sabatica' },
  { file: 'data/devocion-matutina.json', store: 'contenido_modulo', moduloId: 'devocion-matutina', key: 'devocion-matutina' },
  { file: 'data/fe-de-jesus.json', store: 'contenido_modulo', moduloId: 'fe-de-jesus', key: 'fe-de-jesus' },
  { file: 'data/las-28-creencias.json', store: 'contenido_modulo', moduloId: 'las-28-creencias', key: 'las-28-creencias' },
  { file: 'data/clubes-ja.json', store: 'contenido_modulo', moduloId: 'clubes-ja', key: 'clubes-ja' },
  { file: 'data/calendario-ejemplo.json', store: 'eventos', moduloId: 'calendario', key: 'calendario' },
];

let initialized = false;

export async function initData() {
  if (initialized) return;
  initialized = true;

  // Verificar si ya hay datos en IndexedDB
  const existing = await getAll('contenido_modulo');
  if (existing.length > 0) {
    console.log('Datos ya existen en IndexedDB, omitiendo inicialización');
    return;
  }

  for (const item of DATA_FILES) {
    try {
      const response = await fetch(item.file);
      if (!response.ok) {
        console.warn(`No se pudo cargar ${item.file}: ${response.status}`);
        continue;
      }
      const data = await response.json();

      if (item.moduloId === 'calendario') {
        // Calendario: guardar eventos directamente
        if (data.eventos) {
          for (const evento of data.eventos) {
            await save(item.store, { ...evento, moduloId: item.moduloId });
          }
        }
      } else {
        // Otros módulos: guardar contenido por tipo
        await save(item.store, {
          id: item.key,
          moduloId: item.moduloId,
          ...data,
          fechaCarga: new Date().toISOString(),
        });
      }

      console.log(`✓ ${item.moduloId} cargado en IndexedDB`);
    } catch (error) {
      console.error(`✗ Error cargando ${item.file}:`, error.message);
    }
  }

  console.log('✓ Inicialización de datos completada');
}