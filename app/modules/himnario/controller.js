/**
 * controller.js — Controlador del módulo Himnario (piloto)
 */

import { api } from '../../core/api.js';
import { save, getById, getAll } from '../../core/storage.js';
import { moduleSystem } from '../../core/module-system.js';

class HimnarioController {
  constructor() {
    this.himnos = [];
    this.filtro = '';
  }

  async init() {
    // Intentar cargar desde almacenamiento local primero
    const contenido = await getAll('contenido_modulo');
    const himnosLocales = contenido.filter(c => c.moduloId === 'himnario');

    if (himnosLocales.length > 0) {
      this.himnos = himnosLocales;
    } else {
      // Intentar desde API
      try {
        const data = await api.getContenido('himnario', 'index');
        this.himnos = data.himnos || [];
      } catch (error) {
        console.warn('No se pudo cargar himnario desde API:', error.message);
      }
    }
  }

  async buscar(termino) {
    this.filtro = termino.toLowerCase();
    return this.himnos.filter(h =>
      h.titulo.toLowerCase().includes(this.filtro) ||
      h.numero.toString().includes(this.filtro)
    );
  }

  async obtenerLetra(numero) {
    const himno = this.himnos.find(h => h.numero === numero);
    if (!himno) return null;

    // Intentar obtener letra desde almacenamiento local
    const letra = await getById('contenido_modulo', himno.id);
    return letra || himno;
  }
}

export const himnarioController = new HimnarioController();