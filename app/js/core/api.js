/* api.js — API global de FE360 con rutas relativas para Pages Functions */
import { Security } from './security.js';
import { CONFIG } from './config.js';

class APIService {
  constructor() {
    this.baseUrl = CONFIG.api.baseUrl;
    this.apiKey = CONFIG.api.apiKey;
    this.cache = new Map();
    this.cacheTTL = 5 * 60 * 1000;
  }
  async request(path, options = {}) {
    const url = this.baseUrl ? `${this.baseUrl}${path}` : path;
    const headers = { 'Content-Type': 'application/json', ...options.headers };
    if (this.apiKey) headers['Authorization'] = `Bearer ${this.apiKey}`;
    const response = await fetch(url, { ...options, headers });
    if (!response.ok) throw new Error(`Error API ${response.status}: ${response.statusText}`);
    return await response.json();
  }
  async getContenido(modulo, clave) {
    const cacheKey = `contenido:${modulo}:${clave}`;
    const cached = this._getFromCache(cacheKey);
    if (cached) return cached;
    const data = await this.request(`/api/v1/contenido/${modulo}/${clave}`);
    this._saveToCache(cacheKey, data);
    return data;
  }
  async buscar(modulo, termino) {
    return await this.request(`/api/v1/buscar/${modulo}?q=${encodeURIComponent(termino)}`);
  }
  async listarModulos() {
    return await this.request('/api/v1/modulos');
  }
  async login(credentials) {
    return await this.request('/api/v1/auth/login', { method: 'POST', body: JSON.stringify(credentials) });
  }
  async sync(data) {
    return await this.request('/api/v1/sync', { method: 'POST', body: JSON.stringify(data) });
  }
  async getSync() {
    return await this.request('/api/v1/sync');
  }
  _getFromCache(key) {
    const entry = this.cache.get(key);
    if (!entry) return null;
    if (Date.now() - entry.timestamp > this.cacheTTL) { this.cache.delete(key); return null; }
    return entry.data;
  }
  _saveToCache(key, data) { this.cache.set(key, { data, timestamp: Date.now() }); }
}
export const api = new APIService();
