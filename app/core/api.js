/**
 * api.js — API global de FE360 con SANITIZACIÓN
 * Apunta exclusivamente al Worker de Cloudflare: https://fe360-api.solproject130.workers.dev
 */

import { Security } from `./security.js`;
import { CONFIG } from `./config.js`;

class APIService {
  constructor() {
    this.baseUrl = CONFIG.api.baseUrl;
    this.apiKey = CONFIG.api.apiKey;
    this.cache = new Map();
    this.cacheTTL = 5 * 60 * 1000;
  }

  async getContenido(modulo, clave) {
    const cacheKey = `contenido:${modulo}:${clave}`;
    const cached = this._getFromCache(cacheKey);
    if (cached) return cached;

    if (!this.baseUrl) {
      throw new Error(`API_BASE_URL no configurada.`);
    }

    const response = await fetch(
      `${this.baseUrl}/api/v1/contenido/${modulo}/${clave}`,
      {
        headers: this.apiKey ? { Authorization: `Bearer ${this.apiKey}` } : {},
      }
    );

    if (!response.ok) {
      throw new Error(`Error API: ${response.status}`);
    }

    let data = await response.json();

    // SANITIZACIÓN RECURSIVA DE DATOS
    data = this._sanitizeData(data);

    this._saveToCache(cacheKey, data);
    return data;
  }

  async buscar(modulo, termino) {
    if (!this.baseUrl) {
      throw new Error(`API_BASE_URL no configurada.`);
    }

    const response = await fetch(
      `${this.baseUrl}/api/v1/buscar/${modulo}?q=${encodeURIComponent(termino)}`,
      {
        headers: this.apiKey ? { Authorization: `Bearer ${this.apiKey}` } : {},
      }
    );

    if (!response.ok) {
      throw new Error(`Error API búsqueda: ${response.status}`);
    }

    return await response.json();
  }

  async listarModulos() {
    if (!this.baseUrl) {
      return Object.values(CONFIG.modules);
    }

    const response = await fetch(`${this.baseUrl}/api/v1/modulos`, {
      headers: this.apiKey ? { Authorization: `Bearer ${this.apiKey}` } : {},
    });

    if (!response.ok) {
      throw new Error(`Error listando módulos: ${response.status}`);
    }

    return await response.json();
  }

  _sanitizeData(data) {
    if (typeof data === `string`) {
      return Security.sanitize(data);
    }
    if (Array.isArray(data)) {
      return data.map(item => this._sanitizeData(item));
    }
    if (typeof data === `object` && data !== null) {
      const clean = {};
      for (const key in data) {
        clean[key] = this._sanitizeData(data[key]);
      }
      return clean;
    }
    return data;
  }

  _getFromCache(key) {
    const entry = this.cache.get(key);
    if (!entry) return null;
    if (Date.now() - entry.timestamp > this.cacheTTL) {
      this.cache.delete(key);
      return null;
    }
    return entry.data;
  }

  _saveToCache(key, data) {
    this.cache.set(key, { data, timestamp: Date.now() });
  }
}

export const api = new APIService();
