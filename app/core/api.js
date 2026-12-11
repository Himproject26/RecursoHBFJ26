/**
 * api.js — API global de FE360
 * Proxy serverless + caché temporal. No almacena lecturas permanente.
 */

const CONFIG = (await import('./config.js')).CONFIG;

class APIService {
  constructor() {
    this.baseUrl = CONFIG.api.baseUrl;
    this.apiKey = CONFIG.api.apiKey;
    this.cache = new Map();
    this.cacheTTL = 5 * 60 * 1000; // 5 minutos
  }

  /**
   * Obtiene contenido de un módulo
   */
  async getContenido(modulo, clave) {
    const cacheKey = `contenido:${modulo}:${clave}`;
    const cached = this._getFromCache(cacheKey);
    if (cached) return cached;

    if (!this.baseUrl) {
      throw new Error('API_BASE_URL no configurada. Usar almacenamiento local.');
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

    const data = await response.json();
    this._saveToCache(cacheKey, data);
    return data;
  }

  /**
   * Busca en un módulo
   */
  async buscar(modulo, termino) {
    if (!this.baseUrl) {
      throw new Error('API_BASE_URL no configurada.');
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

  /**
   * Lista módulos disponibles
   */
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