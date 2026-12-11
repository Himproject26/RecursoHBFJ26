/* module-system.js — Sistema de módulos de FE360 */
export class ModuleSystem {
  constructor(nav) {
    this.nav = nav;
    this.controllers = {};
  }
  register(id, controller) { this.controllers[id] = controller; }
  async load(moduleId) {
    const mod = this.nav.getConfig().modules.find(m => m.id === moduleId);
    if (!mod) throw new Error(`Módulo no encontrado: ${moduleId}`);
    const ctrl = this.controllers[moduleId];
    if (ctrl && typeof ctrl.init === 'function') await ctrl.init();
    return mod;
  }
  renderModule(moduleId, container) {
    const ctrl = this.controllers[moduleId];
    if (ctrl && typeof ctrl.render === 'function') {
      container.innerHTML = '';
      ctrl.render(container);
    } else {
      container.innerHTML = `<div class="welcome-card"><h2>${moduleId}</h2><p>Módulo en desarrollo.</p></div>`;
    }
  }
}
