/**
 * controller.js — Módulo Fe de Jesús
 * Selector de lecciones, preguntas, avance por usuario
 */

import { api } from '../../core/api.js';
import { save, getById, getAll } from '../../core/storage.js';

class FeDeJesusController {
  constructor() {
    this.lecciones = [];
    this.avance = {};
  }

  async init() {
    const contenido = await getAll('contenido_modulo');
    this.lecciones = contenido.filter(c => c.moduloId === 'fe-de-jesus');
    const avanceGuardado = await getById('configuracion', 'fe-de-jesus-avance');
    this.avance = avanceGuardado ? avanceGuardado.valor : {};
    if (this.lecciones.length === 0) {
      try {
        const data = await api.getContenido('fe-de-jesus', 'index');
        this.lecciones = data.lecciones || [];
      } catch (e) {
        console.warn('No se pudo cargar Fe de Jesús:', e.message);
      }
    }
  }

  async guardarAvance(leccionId, porcentaje) {
    this.avance[leccionId] = porcentaje;
    await save('configuracion', { clave: 'fe-de-jesus-avance', valor: this.avance, tipo: 'json' });
    await save('progreso', { moduloId: 'fe-de-jesus', leccionId, porcentaje, completado: porcentaje >= 100, sincronizado: false });
  }

  getAvance(leccionId) {
    return this.avance[leccionId] || 0;
  }
}

export const feDeJesusController = new FeDeJesusController();