/**
 * controller.js — Módulo Himnario (Piloto)
 * Búsqueda por número/título, letras con acordes, audio desde R2
 */

import { api } from '../../core/api.js';
import { save, getById, getAll } from '../../core/storage.js';

class HimnarioController {
  constructor() {
    this.himnos = [];
    this.filtro = '';
    this.tipoActual = 'cantado';
  }

  async init() {
    const contenido = await getAll('contenido_modulo');
    this.himnos = contenido.filter(c => c.moduloId === 'himnario');
    if (this.himnos.length === 0) {
      try {
        const data = await api.getContenido('himnario', 'index');
        this.himnos = data.himnos || [];
        for (const h of this.himnos) {
          await save('contenido_modulo', { ...h, moduloId: 'himnario' });
        }
      } catch (e) {
        console.warn('No se pudo cargar himnario desde API:', e.message);
      }
    }
  }

  async buscar(termino) {
    const t = termino.toLowerCase();
    return this.himnos.filter(h =>
      h.titulo.toLowerCase().includes(t) ||
      h.numero.toString().includes(t)
    );
  }

  async obtenerLetra(numero) {
    const himno = this.himnos.find(h => h.numero === numero);
    if (!himno) return null;
    const letra = await getById('contenido_modulo', himno.id);
    return letra || himno;
  }

  getAudioUrl(numero, tipo = 'cantado') {
    return `https://pub-ad6aa7c3314b4a6782e0904b31955ea6.r2.dev/archivos-fe360/audios/himnario/${tipo}/${numero.toString().padStart(3, '0')}.mp3`;
  }
}

export const himnarioController = new HimnarioController();