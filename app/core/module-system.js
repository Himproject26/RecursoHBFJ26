/**
 * module-system.js — Sistema de módulos de FE360
 * Permite registrar, cargar y navegar entre módulos de la aplicación.
 */

import { CONFIG } from './config.js';
import { save, getById, getAll } from './storage.js';

class ModuleSystem {
  constructor() {
    this.modules = new Map();
    this.activeModule = null;
  }

  /**
   * Registra un módulo en el sistema
   */
  register(moduleId, moduleConfig) {
    this.modules.set(moduleId, {
      id: moduleId,
      ...moduleConfig,
      loaded: false,
    });
  }

  /**
   * Obtiene un módulo registrado
   */
  get(moduleId) {
    return this.modules.get(moduleId);
  }

  /**
   * Lista todos los módulos registrados
   */
  list() {
    return Array.from(this.modules.values());
  }

  /**
   * Activa un módulo
   */
  async activate(moduleId) {
    const module = this.get(moduleId);
    if (!module) {
      throw new Error(`Módulo no registrado: ${moduleId}`);
    }
    this.activeModule = module;
    module.loaded = true;
    return module;
  }

  /**
   * Obtiene el módulo activo
   */
  getActive() {
    return this.activeModule;
  }

  /**
   * Guarda información del módulo en IndexedDB
   */
  async persistModuleInfo(moduleId, info) {
    await save('modulos', {
      id: moduleId,
      nombre: info.name || moduleId,
      version: info.version || '1.0.0',
      ultimaSincronizacion: new Date().toISOString(),
      ...info,
    });
  }
}

export const moduleSystem = new ModuleSystem();

// Registrar módulos definidos en configuración
Object.values(CONFIG.modules).forEach((mod) => {
  moduleSystem.register(mod.id, mod);
});