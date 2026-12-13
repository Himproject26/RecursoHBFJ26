/**
 * controller.js — Módulo Escuela Sabática (Fuente Oficial absg.sspmadventist.org)
 * Lección del día, trimestres, API global, highlights, subrayado, lectura en voz alta
 */

class EscuelaSabaticaController {
  constructor() {
    this.trimestres = [];
    this.trimestreActual = null;
    this.lecciones = [];
    this.leccionActual = null;
    this.diaActual = new Date().getDay(); // 0=Domingo, 1=Lunes, etc.
  }

  async init() {
    try {
      const res = await fetch('/api/v1/escuela-sabatica/quarterlies', {
        headers: { 'Accept': 'application/json' },
      });
      if (!res.ok) throw new Error(`Error cargando trimestres: ${res.status}`);
      const data = await res.json();
      this.trimestres = data.trimestres || [];
      this.seleccionarTrimestreActual();
    } catch (e) {
      console.warn('No se pudo cargar Escuela Sabática:', e.message);
      throw e;
    }
  }

  seleccionarTrimestreActual() {
    const hoy = new Date();
    // Buscar el trimestre que contenga la fecha actual
    for (const t of this.trimestres) {
      const start = new Date(t.start_date);
      const end = new Date(t.end_date);
      if (hoy >= start && hoy <= end) {
        this.trimestreActual = t;
        break;
      }
    }
    // Si no hay trimestre actual, usar el primero
    if (!this.trimestreActual && this.trimestres.length > 0) {
      this.trimestreActual = this.trimestres[0];
    }
  }

  async cargarTrimestre(id) {
    try {
      const res = await fetch(`/api/v1/escuela-sabatica/quarterlies/${id}`, {
        headers: { 'Accept': 'application/json' },
      });
      if (!res.ok) throw new Error(`Error cargando trimestre: ${res.status}`);
      const data = await res.json();
      this.trimestreActual = data.trimestre;
      this.lecciones = data.trimestre.lessons || [];
      return this.trimestreActual;
    } catch (e) {
      console.warn('No se pudo cargar el trimestre:', e.message);
      throw e;
    }
  }

  obtenerLeccionDelDia() {
    if (!this.lecciones || this.lecciones.length === 0) return null;
    // Mapear día de la semana: 0=Domingo, 1=Lunes, ..., 6=Sábado
    const dias = ['domingo', 'lunes', 'martes', 'miercoles', 'jueves', 'viernes', 'sabado'];
    const diaHoy = dias[this.diaActual];
    // Buscar lección por día
    for (const l of this.lecciones) {
      if (l.dia && l.dia.toLowerCase() === diaHoy) {
        return l;
      }
    }
    // Si no hay coincidencia exacta, devolver la primera lección
    return this.lecciones[0] || null;
  }

  async obtenerLeccion(numero) {
    if (!this.lecciones) return null;
    return this.lecciones.find(l => l.numero == numero) || null;
  }

  async guardarHighlight(leccionId, texto, color) {
    const key = `es_${leccionId}_highlight`;
    try {
      await idbSet(key, { leccionId, texto, color, fecha: new Date().toISOString(), moduloId: 'escuela-sabatica' });
    } catch (e) {
      console.warn('No se pudo guardar highlight:', e.message);
    }
  }

  async obtenerHighlight(leccionId) {
    try {
      const key = `es_${leccionId}_highlight`;
      return await idbGet(key);
    } catch (e) {
      return null;
    }
  }

  getRecursoUrl(tipo, id) {
    return `https://pub-ad6aa7c3314b4a6782e0904b31955ea6.r2.dev/archivos-fe360/contenido/escuela-sabatica/${tipo}/${id}`;
  }
}

export const escuelaSabaticaController = new EscuelaSabaticaController();