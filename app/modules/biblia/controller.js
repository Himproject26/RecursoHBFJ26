/**
 * controller.js — Módulo Biblia
 * Selección de versiones, búsqueda, lectura de voz, favoritos, subrayado
 */

import { api } from '../../core/api.js';
import { save, getById, getAll } from '../../core/storage.js';

class BibliaController {
  constructor() {
    this.versiones = [];
    this.versiculoActual = null;
    this.filtro = '';
  }

  async init() {
    const contenido = await getAll('contenido_modulo');
    this.versiones = contenido.filter(c => c.moduloId === 'biblia');
    if (this.versiones.length === 0) {
      try {
        const data = await api.getContenido('biblia', 'index');
        this.versiones = data.versiones || [];
      } catch (e) {
        console.warn('No se pudo cargar Biblia desde API:', e.message);
      }
    }
  }

  async buscar(termino) {
    const t = termino.toLowerCase();
    return this.versiones.filter(v =>
      v.titulo.toLowerCase().includes(t) ||
      v.contenido.toLowerCase().includes(t)
    );
  }

  async obtenerVersiculo(versionId, referencia) {
    const contenido = await getById('contenido_modulo', versionId);
    return contenido;
  }

  async guardarSubrayado(referencia, texto) {
    await save('notas', { referencia, texto, fecha: new Date().toISOString(), moduloId: 'biblia' });
  }

  getAudioUrl(version, libro, capitulo) {
    return `https://pub-ad6aa7c3314b4a6782e0904b31955ea6.r2.dev/archivos-fe360/biblias/${version}/${libro}_${capitulo}.mp3`;
  }
}

export const bibliaController = new BibliaController();