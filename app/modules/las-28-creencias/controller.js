/**
 * controller.js — Módulo Las 28 Creencias
 * Búsqueda por palabra/frase/título, iconos, favoritos, subrayado
 */

import { api } from '../../core/api.js';
import { save, getById, getAll } from '../../core/storage.js';

class Las28CreenciasController {
  constructor() {
    this.creencias = [];
    this.filtro = '';
  }

  async init() {
    const contenido = await getAll('contenido_modulo');
    this.creencias = contenido.filter(c => c.moduloId === 'las-28-creencias');
    if (this.creencias.length === 0) {
      try {
        const data = await api.getContenido('las-28-creencias', 'index');
        this.creencias = data.creencias || [];
      } catch (e) {
        console.warn('No se pudo cargar Las 28 Creencias:', e.message);
      }
    }
  }

  async buscar(termino) {
    const t = termino.toLowerCase();
    return this.creencias.filter(c =>
      c.titulo.toLowerCase().includes(t) ||
      c.contenido.toLowerCase().includes(t)
    );
  }

  async guardarFavorito(creenciaId) {
    await save('favoritos', { moduloId: 'las-28-creencias', contenidoId: creenciaId, fecha: new Date().toISOString(), sincronizado: false });
  }
}

export const las28CreenciasController = new Las28CreenciasController();