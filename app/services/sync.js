/**
 * sync.js — Sincronización de datos pequeños de FE360
 * Solo sincroniza: favoritos, historial, progreso, notas, preferencias.
 * Nunca sincroniza archivos grandes (audio, video, lecturas completas).
 */

import { save, getAll } from '../core/storage.js';
import { auth } from './auth.js';

class SyncService {
  constructor() {
    this.syncQueue = [];
    this.isSyncing = false;
  }

  /**
   * Agrega un elemento a la cola de sincronización
   */
  enqueue(type, data) {
    this.syncQueue.push({
      type,
      data,
      timestamp: new Date().toISOString(),
      retries: 0,
    });
    this._processQueue();
  }

  /**
   * Procesa la cola de sincronización
   */
  async _processQueue() {
    if (this.isSyncing || !auth.isAuthenticated()) return;

    this.isSyncing = true;

    while (this.syncQueue.length > 0) {
      const item = this.syncQueue.shift();
      try {
        await this._syncItem(item);
      } catch (error) {
        console.error(`Error sincronizando ${item.type}:`, error);
        item.retries++;
        if (item.retries < 3) {
          this.syncQueue.push(item);
        }
      }
    }

    this.isSyncing = false;
  }

  async _syncItem(item) {
    // Implementar sincronización con el servidor cuando exista API
    console.log(`Sincronizando ${item.type}:`, item.data);
  }

  /**
   * Sincroniza favoritos desde IndexedDB
   */
  async syncFavoritos() {
    const favoritos = await getAll('favoritos');
    const pendientes = favoritos.filter((f) => !f.sincronizado);
    for (const f of pendientes) {
      this.enqueue('favorito', f);
    }
  }

  /**
   * Sincroniza historial desde IndexedDB
   */
  async syncHistorial() {
    const historial = await getAll('historial');
    const pendientes = historial.filter((h) => !h.sincronizado);
    for (const h of pendientes) {
      this.enqueue('historial', h);
    }
  }

  /**
   * Sincroniza progreso desde IndexedDB
   */
  async syncProgreso() {
    const progreso = await getAll('progreso');
    const pendientes = progreso.filter((p) => !p.sincronizado);
    for (const p of pendientes) {
      this.enqueue('progreso', p);
    }
  }
}

export const sync = new SyncService();