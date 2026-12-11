/**
 * controller.js — Módulo Calendario de eventos
 * Guardar actividades, sistema de alertas, local-first
 */

import { save, getById, getAll } from '../../core/storage.js';

class CalendarioController {
  constructor() {
    this.eventos = [];
  }

  async init() {
    this.eventos = await getAll('eventos') || [];
  }

  async guardarEvento(titulo, fecha, descripcion, alerta) {
    const evento = {
      id: Date.now().toString(),
      titulo,
      fecha,
      descripcion,
      alerta: alerta === 'true',
      creado: new Date().toISOString(),
    };
    await save('eventos', evento);
    this.eventos.push(evento);
    if (alerta === 'true') {
      this.programarAlerta(evento);
    }
    return evento;
  }

  async eliminarEvento(id) {
    // Implementar eliminación
    this.eventos = this.eventos.filter(e => e.id !== id);
  }

  programarAlerta(evento) {
    if ('Notification' in window && Notification.permission === 'granted') {
      const fechaEvento = new Date(evento.fecha);
      const ahora = new Date();
      const diferencia = fechaEvento.getTime() - ahora.getTime();
      if (diferencia > 0) {
        setTimeout(() => {
          new Notification(`FE360 - ${evento.titulo}`, { body: evento.descripcion });
        }, diferencia);
      }
    }
  }

  solicitarPermisoNotificaciones() {
    if ('Notification' in window) {
      Notification.requestPermission();
    }
  }
}

export const calendarioController = new CalendarioController();