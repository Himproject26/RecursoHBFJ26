/**
 * controller.js — Módulo Escuela Sabática
 * Lección del día, API propia, highlights, IA, subrayado
 */

import { api } from '../../core/api.js';
import { save, getById, getAll } from '../../core/storage.js';

class EscuelaSabaticaController {
  constructor() {
    this.trimestre = [];
    this.leccionActual = null;
    this.diaActual = 0;
  }

  async init() {
    const contenido = await getAll('contenido_modulo');
    this.trimestre = contenido.filter(c => c.moduloId === 'escuela-sabatica');
    if (this.trimestre.length === 0) {
      try {
        const data = await api.getContenido('escuela-sabatica', 'index');
        this.trimestre = data.lecciones || [];
      } catch (e) {
        console.warn('No se pudo cargar Escuela Sabática:', e.message);
      }
    }
  }

  obtenerLeccionDelDia() {
    const hoy = new Date().getDay();
    return this.trimestre[hoy % this.trimestre.length] || null;
  }

  async obtenerLeccion(dia) {
    return this.trimestre[dia] || null;
  }

  async guardarHighlight(leccionId, texto, color) {
    await save('notas', { leccionId, texto, color, fecha: new Date().toISOString(), moduloId: 'escuela-sabatica' });
  }

  getRecursoUrl(tipo, id) {
    return `https://pub-ad6aa7c3314b4a6782e0904b31955ea6.r2.dev/archivos-fe360/contenido/escuela-sabatica/${tipo}/${id}`;
  }
}

export const escuelaSabaticaController = new EscuelaSabaticaController();