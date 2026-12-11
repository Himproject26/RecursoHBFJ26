/* navigation.js — Navegación SPA de FE360 */
export class Navigation {
  constructor(containerId) {
    this.container = document.getElementById(containerId);
    this.currentRoute = '/';
    this.routes = {};
  }
  register(route, handler) { this.routes[route] = handler; }
  navigate(route) {
    this.currentRoute = route;
    window.history.pushState({}, '', route);
    this.render(route);
  }
  render(route) {
    const handler = this.routes[route] || this.routes['/'];
    if (handler) {
      this.container.innerHTML = '';
      handler(this.container);
    } else {
      this.container.innerHTML = '<div class="welcome-card"><h2>Módulo no disponible</h2><p>Este módulo está en desarrollo.</p></div>';
    }
  }
  init() {
    window.addEventListener('popstate', () => { this.render(window.location.pathname || '/'); });
    document.addEventListener('click', (e) => {
      const link = e.target.closest('[data-route]');
      if (link) {
        e.preventDefault();
        this.navigate(link.getAttribute('data-route'));
      }
    });
  }
}
