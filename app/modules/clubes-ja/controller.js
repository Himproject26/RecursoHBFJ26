/**
 * controller.js — Módulo Clubes y JA
 * Contenido desde mundoja.org, API propia, sin anuncios
 */

import { api } from '../../core/api.js';
import { save, getById, getAll } from '../../core/storage.js';

class ClubesJaController {
  constructor() {
    this.secciones = [];
  }

  async init() {
    const contenido = await getAll('contenido_modulo');
    this.secciones = contenido.filter(c => c.moduloId === 'clubes-ja');
    if (this.secciones.length === 0) {
      try {
        const data = await api.getContenido('clubes-ja', 'index');
        this.secciones = data.secciones || [];
      } catch (e) {
        console.warn('No se pudo cargar Clubes y JA:', e.message);
      }
    }
  }

  async obtenerContenido(seccionId) {
    return await getById('contenido_modulo', seccionId);
  }
}

export const clubesJaController = new ClubesJaController();