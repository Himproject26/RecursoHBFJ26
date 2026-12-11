/* auth.js — Autenticación opcional de FE360 */
import { Security } from './security.js';

class AuthService {
  constructor() {
    const raw = localStorage.getItem('fe360:token');
    this.token = raw ? this._decrypt(raw) : null;
    this.user = null;
  }
  _encrypt(data) { return btoa(JSON.stringify(data)); }
  _decrypt(data) { try { return JSON.parse(atob(data)); } catch { return null; } }
  isAuthenticated() { return !!this.token; }
  async login(credentials) {
    try {
      if (!credentials.email || !credentials.password) throw new Error('Email y contraseña requeridos');
      const response = await fetch('/api/v1/auth/login', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: credentials.email, password: credentials.password }),
      });
      if (!response.ok) throw new Error('Credenciales inválidas');
      const data = await response.json();
      this.token = data.token;
      this.user = data.user;
      localStorage.setItem('fe360:token', this._encrypt(this.token));
      localStorage.setItem('fe360:user', this._encrypt(this.user));
      return { success: true, user: this.user };
    } catch (error) { return { success: false, error: error.message }; }
  }
  logout() { this.token = null; this.user = null; localStorage.removeItem('fe360:token'); localStorage.removeItem('fe360:user'); return { success: true }; }
  getUser() {
    if (!this.user) {
      const raw = localStorage.getItem('fe360:user');
      this.user = raw ? this._decrypt(raw) : null;
    }
    return this.user;
  }
}
export const auth = new AuthService();
