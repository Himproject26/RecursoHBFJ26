/**
 * controller.js — Módulo Devoción Matutina
 * Matinales niños/jóvenes/adultos/damas, sin anuncios, periodo en curso offline
 */

import { api } from '../../core/api.js';
import { save, getById, getAll } from '../../core/storage.js';

class DevocionMatutinaController {
  constructor() {
    this.matinales = [];
    this.tipoActual = 'adultos';
  }

  async init() {
    const contenido = await getAll('contenido_modulo');
    this.matinales = contenido.filter(c => c.moduloId === 'devocion-matutina');
    if (this.matinales.length === 0) {
      try {
        const data = await api.getContenido('devocion-matutina', 'index');
        this.matinales = data.matinales || [];
      } catch (e) {
        console.warn('No se pudo cargar Devoción Matutina:', e.message);
      }
    }
  }

  async obtenerDelPeriodo(tipo) {
    this.tipoActual = tipo;
    return this.matinales.filter(m => m.tipo === tipo) || [];
  }

  async leerEnVozAlta(texto) {
    if ('speechSynthesis' in window) {
      const utterance = new SpeechSynthesisUtterance(texto);
      utterance.lang = 'es-ES';
      window.speechSynthesis.speak(utterance);
    }
  }

  getAudioUrl(tipo, fecha) {
    return `https://pub-ad6aa7c3314b4a6782e0904b31955ea6.r2.dev/archivos-fe360/contenido/devocion-matutina/${tipo}/${fecha}.mp3`;
  }
}

export const devocionMatutinaController = new DevocionMatutinaController();