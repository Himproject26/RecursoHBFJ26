/**
 * auth.js — Sistema de autenticación de FE360 con SEGURIDAD REFORZADA
 */

import { Security } from ../core/security.js;

class AuthService {
  constructor() {
    const rawToken = localStorage.getItem(e360:token);
    this.token = rawToken ? Security.decrypt(rawToken) : null;
    this.user = null;
  }

  isAuthenticated() {
    return !!this.token;
  }

  async login(credentials) {
    try {
      if (!credentials.email || !credentials.password) {
        throw new Error(Email y contraseña requeridos);
      }

      // No podemos hacer el hash aquí si el servidor espera texto plano o un hash específico, 
      // pero por seguridad cliente-servidor lo ideal es un hash.
      const response = await fetch(${this._getApiBase()}/api/v1/auth/login, {
        method: POST,
        headers: { Content-Type: pplication/json },
        body: JSON.stringify({
          email: credentials.email,
          password: credentials.password
        }),
      });

      if (!response.ok) {
        throw new Error(Credenciales inválidas);
      }

      const data = await response.json();
      
      this.token = data.token;
      this.user = data.user;
      
      localStorage.setItem(e360:token, Security.encrypt(this.token));
      localStorage.setItem(e360:user, Security.encrypt(this.user));
      
      return { success: true, user: this.user };
    } catch (error) {
      return { success: false, error: error.message };
    }
  }

  logout() {
    this.token = null;
    this.user = null;
    localStorage.removeItem(e360:token);
    localStorage.removeItem(e360:user);
    return { success: true };
  }

  getUser() {
    if (!this.user) {
      const raw = localStorage.getItem(e360:user);
      this.user = raw ? Security.decrypt(raw) : null;
    }
    return this.user;
  }

  _getApiBase() {
    return `; 
  }
}

export const auth = new AuthService();
