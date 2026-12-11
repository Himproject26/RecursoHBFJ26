/* app.js — Lógica principal de FE360 */
import { getConfig, getModuleConfig, CONFIG } from './core/config.js';
import { save, getAll, getById, localStorageHelper } from './core/storage.js';
import { api } from './core/api.js';
import { auth } from './core/auth.js';
import { Navigation } from './core/navigation.js';
import { ThemeManager } from './core/theme.js';
import { ModuleSystem } from './modules/module-system.js';

const nav = new Navigation('app-container');
const theme = new ThemeManager();
const modules = new ModuleSystem(nav);

let currentModuleId = null;

function showToast(msg, type = 'info') {
  const toast = document.getElementById('toast');
  toast.textContent = msg;
  toast.className = `toast show ${type}`;
  setTimeout(() => { toast.classList.remove('show'); }, 3000);
}

function updateUserUI() {
  const user = auth.getUser();
  const status = document.getElementById('user-status');
  const btnLogin = document.getElementById('btn-login');
  const btnLoginHeader = document.getElementById('btn-login-header');
  if (user) {
    if (status) {
      status.querySelector('.user-info > div:first-child').textContent = user.nombre || user.email;
      status.querySelector('.user-info > div:last-child').textContent = 'Sesión activa';
    }
    if (btnLogin) btnLogin.textContent = 'Cerrar sesión';
    if (btnLoginHeader) btnLoginHeader.textContent = 'Salir';
  } else {
    if (status) {
      status.querySelector('.user-info > div:first-child').textContent = 'Usuario';
      status.querySelector('.user-info > div:last-child').textContent = 'Login opcional';
    }
    if (btnLogin) btnLogin.textContent = 'Iniciar sesión';
    if (btnLoginHeader) btnLoginHeader.textContent = 'Iniciar sesión';
  }
}

function renderModulesGrid() {
  const grid = document.getElementById('module-grid');
  if (!grid) return;
  grid.innerHTML = CONFIG.modules.map(m => `
    <div class="module-card" data-route="${m.route}">
      <div class="module-icon">${m.icon}</div>
      <h3>${m.name}</h3>
      <p>${m.desc}</p>
    </div>
  `).join('');
  grid.querySelectorAll('.module-card').forEach(card => {
    card.addEventListener('click', () => {
      const route = card.getAttribute('data-route');
      nav.navigate(route);
    });
  });
}

async function initData() {
  try {
    const existing = await getAll('contenido_modulo');
    if (existing.length === 0) {
      const demoData = [
        { id: 'himnario-1', moduloId: 'himnario', numero: 1, titulo: 'Alabando Estoy', tipo: 'cantado', autor: 'Anónimo', año: '1900', estrofas: [{ numero: 1, texto: 'Alabando estoy, gozoso estoy, por el amor del Salvador...' }] },
        { id: 'biblia-1', moduloId: 'biblia', referencia: 'Juan 3:16', texto: 'Porque de tal manera amó Dios al mundo, que ha dado a su Hijo unigénito...', version: 'RVR1960' },
        { id: 'ss-1', moduloId: 'escuela-sabatica', titulo: 'Lección 1: El amor de Dios', contenido: 'Esta lección habla del amor infinito de Dios...', dia: 'Sábado' },
        { id: 'dm-1', moduloId: 'devocion-matutina', titulo: 'Matutino del día', contenido: 'Comienza tu día en la presencia de Dios...', tipo: 'adultos', fecha: new Date().toDateString() },
        { id: 'fj-1', moduloId: 'fe-de-jesus', titulo: 'Lección 1: La fe', contenido: 'La fe es la certeza de lo que se espera...', avance: 0 },
        { id: 'lc-1', moduloId: 'las-28-creencias', titulo: 'Creencia 1: Las Escrituras', contenido: 'Las Escrituras Antiguo y Nuevo Testamento son la Palabra de Dios escrita...', numero: 1 },
        { id: 'cj-1', moduloId: 'clubes-ja', titulo: 'Clubes de Aventureros', contenido: 'Programa para niños de 6 a 9 años...', fuente: 'mundoja.org' },
        { id: 'cal-1', moduloId: 'calendario', titulo: 'Reunión de oración', fecha: new Date().toISOString(), desc: 'Reunión semanal de oración', alerta: true },
      ];
      for (const item of demoData) {
        await save('contenido_modulo', { ...item, fechaCarga: new Date().toISOString() });
      }
      showToast('Datos iniciales cargados correctamente', 'success');
    }
  } catch (e) {
    console.error('Error inicializando datos:', e);
  }
}

async function init() {
  theme.init();
  renderModulesGrid();
  updateUserUI();
  await initData();

  document.getElementById('btn-menu').addEventListener('click', () => {
    document.getElementById('app-sidebar').classList.toggle('open');
    document.getElementById('sidebar-overlay').classList.toggle('visible');
  });
  document.getElementById('sidebar-overlay').addEventListener('click', () => {
    document.getElementById('app-sidebar').classList.remove('open');
    document.getElementById('sidebar-overlay').classList.remove('visible');
  });

  document.getElementById('btn-login').addEventListener('click', async () => {
    if (auth.isAuthenticated()) { auth.logout(); updateUserUI(); showToast('Sesión cerrada'); return; }
    const email = prompt('Ingresa tu email:');
    const password = prompt('Ingresa tu contraseña:');
    if (email && password) {
      const result = await auth.login({ email, password });
      if (result.success) { updateUserUI(); showToast('Bienvenido de nuevo', 'success'); }
      else showToast(result.error || 'Error al iniciar sesión', 'error');
    }
  });
  document.getElementById('btn-login-header').addEventListener('click', () => {
    document.getElementById('btn-login').click();
  });

  document.getElementById('close-detail').addEventListener('click', () => {
    document.getElementById('module-detail').style.display = 'none';
    document.getElementById('app-container').style.display = 'block';
  });

  nav.init();
  showToast('FE360 iniciado correctamente', 'success');
}

window.addEventListener('DOMContentLoaded', init);

export { nav, theme, modules, auth, api, save, getAll, getById, localStorageHelper, showToast, updateUserUI, renderModulesGrid, currentModuleId };
