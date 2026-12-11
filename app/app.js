/* FE360 — Lógica principal */
const CONFIG = {
  appName: 'FE360',
  version: '1.0.0',
  r2Bucket: 'archivos-fe360',
  r2PublicUrl: 'https://pub-ad6aa7c3314b4a6782e0904b31955ea6.r2.dev',
};

const state = {
  theme: localStorage.getItem('fe360:theme') || 'light',
  isOnline: navigator.onLine,
  currentModule: null,
  modules: [
    { id: 'himnario', name: 'Himnario', icon: '🎵', desc: 'Cantado e Instrumental', route: '/himnario' },
    { id: 'biblia', name: 'Biblia', icon: '📖', desc: 'Selección de versiones', route: '/biblia' },
    { id: 'escuela-sabatica', name: 'Escuela Sabática', icon: '🏫', desc: 'Lección del día', route: '/escuela-sabatica' },
    { id: 'devocion-matutina', name: 'Devoción Matutina', icon: '🌅', desc: 'Matinales', route: '/devocion-matutina' },
    { id: 'fe-de-jesus', name: 'Fe de Jesús', icon: '✝️', desc: 'Selector de lecciones', route: '/fe-de-jesus' },
    { id: 'las-28-creencias', name: 'Las 28 Creencias', icon: '📜', desc: 'Búsqueda por creencia', route: '/las-28-creencias' },
    { id: 'clubes-ja', name: 'Clubes y JA', icon: '🤝', desc: 'Contenido mundoja.org', route: '/clubes-ja' },
    { id: 'calendario', name: 'Calendario', icon: '📅', desc: 'Eventos y alertas', route: '/calendario' },
  ],
};

const els = {
  sidebar: document.getElementById('app-sidebar'),
  overlay: document.getElementById('sidebar-overlay'),
  navList: document.getElementById('nav-list'),
  main: document.getElementById('app-container'),
  btnMenu: document.getElementById('btn-menu'),
  btnTheme: document.getElementById('btn-theme'),
  btnLogin: document.getElementById('btn-login'),
  searchInput: document.getElementById('search-input'),
  offlineBadge: document.getElementById('offline-badge'),
  pageTitle: document.getElementById('page-title'),

document.addEventListener('DOMContentLoaded', () => {
  initTheme();
  initSidebar();
  initThemeToggle();
  initSearch();
  initOnlineStatus();
  renderNav();
  renderHome();
  registerRoutes();
});

function initTheme() {
  document.documentElement.setAttribute('data-theme', state.theme);
  if (els.btnTheme) els.btnTheme.textContent = state.theme === 'dark' ? '☀️' : '🌙';
}
function initThemeToggle() {
  if (!els.btnTheme) return;
  els.btnTheme.addEventListener('click', () => {
    state.theme = state.theme === 'light' ? 'dark' : 'light';
    localStorage.setItem('fe360:theme', state.theme);
    initTheme();
  });
}
function initSidebar() {
  if (!els.btnMenu || !els.sidebar || !els.overlay) return;
  els.btnMenu.addEventListener('click', () => {
    els.sidebar.classList.toggle('open');
    els.overlay.classList.toggle('visible');
  });
  els.overlay.addEventListener('click', () => {
    els.sidebar.classList.remove('open');
    els.overlay.classList.remove('visible');

function renderNav() {
  if (!els.navList) return;
  els.navList.innerHTML = state.modules.map(m => `
    <li class="nav-item">
      <a href="${m.route}" class="nav-link" data-route="${m.route}">
        <span class="nav-icon">${m.icon}</span>
        ${m.name}
      </a>
    </li>
  `).join('');
  els.navList.querySelectorAll('.nav-link').forEach(link => {
    link.addEventListener('click', (e) => {
      e.preventDefault();
      const route = link.getAttribute('data-route');
      navigateTo(route);
      els.sidebar.classList.remove('open');
      els.overlay.classList.remove('visible');
      document.querySelectorAll('.nav-link').forEach(l => l.classList.remove('active'));
      link.classList.add('active');
    });
  });
}
function navigateTo(route) {
  state.currentModule = route;
  const mod = state.modules.find(m => m.route === route);
  if (els.pageTitle) els.pageTitle.textContent = mod ? mod.name : 'Inicio';
  if (els.pageSubtitle) els.pageSubtitle.textContent = mod ? mod.desc : 'Bienvenido a FE360';
  renderRoute(route);
}
function registerRoutes() {
  window.addEventListener('popstate', () => {
    const path = window.location.pathname || '/';
    navigateTo(path);
  });
}
function renderRoute(route) {
  if (!els.main) return;
  const mod = state.modules.find(m => m.route === route);
  if (!mod) { renderHome(); return; }
  switch (mod.id) {
    case 'himnario': renderHimnario(); break;
    default: renderModuleGeneric(mod);
  }

function renderHome() {
  if (!els.main) return;
  els.main.innerHTML = `
    <section class="welcome">
      <div class="empty-state-icon">📖</div>
      <h2>Bienvenido a ${CONFIG.appName}</h2>
      <p>Aplicación local-first de recursos cristianos adventistas.</p>
      <p><strong>Estado:</strong> Arquitectura base lista. Módulo piloto: Himnario.</p>
      <div style="margin-top:1rem; display:flex; align-items:center; gap:0.5rem; justify-content:center;">
        <span class="status-dot online" style="width:8px;height:8px;"></span>
        <span>Sistema operativo</span>
      </div>
    </section>
    <h3 style="margin-top:2rem;">Módulos disponibles</h3>
    <div class="content-grid">
      ${state.modules.map(m => `
        <div class="module-card" onclick="navigateTo('${m.route}')">
          <div class="module-icon">${m.icon}</div>
          <h3>${m.name}</h3>
          <p>${m.desc}</p>
        </div>
      `).join('')}
    </div>
  `;
  window.history.pushState({}, '', '/');
}
function renderModuleGeneric(mod) {
  if (!els.main) return;
  els.main.innerHTML = `
    <section class="module-view">
      <div class="card">
        <div class="card-body">
          <h2>${mod.icon} ${mod.name}</h2>
          <p>${mod.desc}</p>
          <p style="font-size:0.875rem;color:var(--text-muted);">Módulo en desarrollo.</p>
        </div>
      </div>
    </section>
  `;
  window.history.pushState({}, '', mod.route);

function renderHimnario() {
  if (!els.main) return;
  els.main.innerHTML = `
    <section class="himno-detail">
      <div class="himno-header">
        <div>
          <span class="himno-number">001</span>
          <h1 class="himno-title">Título del Himno</h1>
          <p class="himno-subtitle">Autor • Año</p>
        </div>
        <div class="header-actions">
          <button class="btn btn-sm btn-outline" onclick="app.toggleFavorite()">★ Favorito</button>
          <button class="btn btn-sm btn-outline" onclick="app.downloadHimno()">⬇ Descargar</button>
        </div>
      </div>
      <div class="himno-lyrics" id="himno-lyrics">
        <div class="estrofa">
          <div class="estrofa-title">Estrofa 1</div>
          <div class="acordes">G   D   Em   C</div>
          <div>Letra de la estrofa 1 del himno...</div>
        </div>
        <div class="estrofa">
          <div class="estrofa-title">Estrofa 2</div>
          <div class="acordes">C   G   Am   F</div>
          <div>Letra de la estrofa 2 del himno...</div>
        </div>
      </div>
      <div class="audio-player">
        <h3 style="margin-bottom:0.75rem;">🎵 Audio del himno</h3>
        <audio controls src=""></audio>
        <div class="download-btn">
          <button class="btn btn-primary btn-sm">Descargar MP3 desde Cloudflare R2</button>
        </div>
      </div>
    </section>
  `;
  window.history.pushState({}, '', '/himnario');
}

function initSearch() {
  if (!els.searchInput) return;
  els.searchInput.addEventListener('input', (e) => {
    const term = e.target.value.toLowerCase();
    console.log('Buscando:', term);
  });
}

function initOnlineStatus() {
  window.addEventListener('online', () => { state.isOnline = true; updateOfflineBadge(); });
  window.addEventListener('offline', () => { state.isOnline = false; updateOfflineBadge(); });
  updateOfflineBadge();
}
function updateOfflineBadge() {
  if (!els.offlineBadge) return;
  if (!state.isOnline) els.offlineBadge.classList.add('visible');
  else els.offlineBadge.classList.remove('visible');
}

window.app = {
  toggleFavorite: () => {
    const btn = document.querySelector('button[onclick="app.toggleFavorite()"]');
    if (btn) {
      btn.textContent = btn.textContent.includes('★') ? '✔ Favorito' : '★ Favorito';
      btn.classList.toggle('btn-outline');
      btn.classList.toggle('btn-success');
    }
  },
  downloadHimno: () => {
    const url = `${CONFIG.r2PublicUrl}/${CONFIG.r2Bucket}/audios/himnario/cantado/001.mp3`;
    window.open(url, '_blank');
  },
};
}

}

  });
}

  pageSubtitle: document.getElementById('page-subtitle'),
};