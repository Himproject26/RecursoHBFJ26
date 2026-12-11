/**
 * api.js — API global de FE360 con SANITIZACIÓN
 */

import { Security } from ./security.js;

const CONFIG = (await import(./config.js)).CONFIG;

class APIService {
  constructor() {
    this.baseUrl = CONFIG.api.baseUrl;
    this.apiKey = CONFIG.api.apiKey;
    this.cache = new Map();
    this.cacheTTL = 5 * 60 * 1000;
  }

  async getContenido(modulo, clave) {
    const cacheKey = contenido::;
    const cached = this._getFromCache(cacheKey);
    if (cached) return cached;

    if (!this.baseUrl) {
      throw new Error(API_BASE_URL no configurada.);
    }

    const response = await fetch(
      ${this.baseUrl}/api/v1/contenido//,
      {
        headers: this.apiKey ? { Authorization: Bearer  } : {},
      }
    );

    if (!response.ok) {
      throw new Error(Error API: );
    }

    let data = await response.json();
    
    // SANITIZACIÓN RECURSIVA DE DATOS
    data = this._sanitizeData(data);
    
    this._saveToCache(cacheKey, data);
    return data;
  }

  _sanitizeData(data) {
    if (typeof data === string) {
      return Security.sanitize(data);
    }
    if (Array.isArray(data)) {
      return data.map(item => this._sanitizeData(item));
    }
    if (typeof data === object && data !== null) {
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
