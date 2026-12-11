/**
 * auth.js — Sistema de autenticación opcional de FE360
 * El login es opcional. Solo se usa para sincronizar datos pequeños.
 */

class AuthService {
  constructor() {
    this.token = localStorage.getItem('fe360:token') || null;
    this.user = null;
  }

  /**
   * Verifica si el usuario está autenticado
   */
  isAuthenticated() {
    return !!this.token;
  }

  /**
   * Inicia sesión (opcional)
   */
  async login(credentials) {
    try {
      const response = await fetch(`${this._getApiBase()}/api/v1/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(credentials),
      });

      if (!response.ok) {
        throw new Error('Credenciales inválidas');
      }

      const data = await response.json();
      this.token = data.token;
      this.user = data.user;
      localStorage.setItem('fe360:token', this.token);
      localStorage.setItem('fe360:user', JSON.stringify(this.user));
      return { success: true, user: this.user };
    } catch (error) {
      return { success: false, error: error.message };
    }
  }

  /**
   * Cierra sesión
   */
  logout() {
    this.token = null;
    this.user = null;
    localStorage.removeItem('fe360:token');
    localStorage.removeItem('fe360:user');
    return { success: true };
  }

  /**
   * Obtiene el usuario actual
   */
  getUser() {
    if (!this.user) {
      const raw = localStorage.getItem('fe360:user');
      this.user = raw ? JSON.parse(raw) : null;
    }
    return this.user;
  }

  _getApiBase() {
    return ''; // Se configura desde el entorno
  }
}

export const auth = new AuthService();