/**
 * navigation.js — Navegación principal de FE360
 * Maneja rutas y transiciones entre vistas y módulos.
 */

class Navigation {
  constructor() {
    this.routes = new Map();
    this.currentRoute = null;
    this.container = null;
  }

  /**
   * Configura el contenedor donde se renderizan las vistas
   */
  setContainer(element) {
    this.container = element;
  }

  /**
   * Registra una ruta
   */
  registerRoute(path, handler) {
    this.routes.set(path, handler);
  }

  /**
   * Navega a una ruta
   */
  async navigate(path, params = {}) {
    const handler = this.routes.get(path);
    if (!handler) {
      console.warn(`Ruta no registrada: ${path}`);
      return;
    }

    this.currentRoute = { path, params };

    if (this.container) {
      this.container.innerHTML = '';
      await handler(params, this.container);
    }

    // Actualizar URL sin recargar
    window.history.pushState({}, '', path);
    window.dispatchEvent(new CustomEvent('fe360:routechange', { detail: { path, params } }));
  }

  /**
   * Obtiene la ruta actual
   */
  getCurrentRoute() {
    return this.currentRoute;
  }

  /**
   * Inicia el listener de navegación del navegador
   */
  start() {
    window.addEventListener('popstate', () => {
      const path = window.location.pathname;
      const handler = this.routes.get(path);
      if (handler) {
        handler({}, this.container);
      }
    });
  }
}

export const navigation = new Navigation();