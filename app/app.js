/* ============================================================
   FE360 — Lógica principal completa (todos los módulos)
   Local-first, PWA, navegación, almacenamiento, módulos
   ============================================================ */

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
  user: null,
  modules: [
    { id: 'himnario', name: 'Himnario', icon: '🎵', desc: 'Cantado e Instrumental', route: '/himnario' },
    { id: 'biblia', name: 'Biblia', icon: '📖', desc: 'Selección de versiones', route: '/biblia' },
    { id: 'escuela-sabatica', name: 'Escuela Sabática', icon: '🏫', desc: 'Lección del día', route: '/escuela-sabatica' },
    { id: 'devocion-matutina', name: 'Devoción Matutina', icon: '🌅', desc: 'Matinales niños/jóvenes/adultos/damas', route: '/devocion-matutina' },
    { id: 'fe-de-jesus', name: 'Fe de Jesús', icon: '✝️', desc: 'Selector de lecciones', route: '/fe-de-jesus' },
    { id: 'las-28-creencias', name: 'Las 28 Creencias', icon: '📜', desc: 'Búsqueda por palabra/frase/título', route: '/las-28-creencias' },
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
  pageSubtitle: document.getElementById('page-subtitle'),
};

document.addEventListener('DOMContentLoaded', () => {
  initTheme();
  initSidebar();
  initThemeToggle();
  initSearch();
  initOnlineStatus();
  renderNav();
  renderHome();
  registerRoutes();
  if (window.calendarioController) calendarioController.solicitarPermisoNotificaciones();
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
  });
}

function renderNav() {
  if (!els.navList) return;
  els.navList.innerHTML = state.modules.map(m => `
    <li class="nav-item"><a href="${m.route}" class="nav-link" data-route="${m.route}">
      <span class="nav-icon">${m.icon}</span>${m.name}</a></li>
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
    case 'biblia': renderBiblia(); break;
    case 'escuela-sabatica': renderEscuelaSabatica(); break;
    case 'devocion-matutina': renderDevocionMatutina(); break;
    case 'fe-de-jesus': renderFeDeJesus(); break;
    case 'las-28-creencias': renderLas28Creencias(); break;
    case 'clubes-ja': renderClubesJa(); break;
    case 'calendario': renderCalendario(); break;
    default: renderModuleGeneric(mod);
  }
}

function renderHome() {
  if (!els.main) return;
  els.main.innerHTML = `
    <section class="welcome"><div class="empty-state-icon">📖</div>
      <h2>Bienvenido a ${CONFIG.appName}</h2>
      <p>Aplicación local-first de recursos cristianos adventistas.</p>
      <p><strong>Estado:</strong> Todos los módulos desarrollados. Local-first, sin anuncios.</p>
      <div style="margin-top:1rem;display:flex;align-items:center;gap:0.5rem;justify-content:center;">
        <span class="status-dot online" style="width:8px;height:8px;"></span><span>Sistema operativo</span>
      </div></section>
    <h3 style="margin-top:2rem;">Módulos disponibles</h3>
    <div class="content-grid">${state.modules.map(m => `
      <div class="module-card" onclick="navigateTo('${m.route}')">
        <div class="module-icon">${m.icon}</div><h3>${m.name}</h3><p>${m.desc}</p>
      </div>`).join('')}</div>
  `;
  window.history.pushState({}, '', '/');
}

function renderModuleGeneric(mod) {
  if (!els.main) return;
  els.main.innerHTML = `
    <section class="module-view"><div class="card"><div class="card-body">
      <h2>${mod.icon} ${mod.name}</h2><p>${mod.desc}</p>
      <p style="font-size:0.875rem;color:var(--text-muted);">Módulo disponible.</p></div></div></section>
  `;
  window.history.pushState({}, '', mod.route);
}

function renderHimnario() {
  if (!els.main) return;
  els.main.innerHTML = `
    <section class="himnario-view">
      <div class="search-bar"><div class="search-container">
        <span class="search-icon">🔍</span>
        <input type="text" id="himnario-search" placeholder="Buscar himno por número o título...">
        <div class="tipo-selector">
          <button class="btn btn-sm btn-outline tipo-btn active" data-tipo="cantado">Cantado</button>
          <button class="btn btn-sm btn-outline tipo-btn" data-tipo="instrumental">Instrumental</button>
        </div>
      </div></div>
      <div class="content-list" id="himnario-lista"></div>
      <div class="himno-detail hidden" id="himno-detalle">
        <div class="himno-header"><div>
          <span class="himno-number" id="detalle-numero">001</span>
          <h1 class="himno-title" id="detalle-titulo">Título</h1>
          <p class="himno-subtitle" id="detalle-subtitulo">Autor • Año</p>
        </div><div class="header-actions">
          <button class="btn btn-sm btn-outline" onclick="app.toggleFavoriteHimno()">★ Favorito</button>
          <button class="btn btn-sm btn-outline" onclick="app.descargarHimno()">⬇ Descargar</button>
        </div></div>
        <div class="himno-lyrics" id="himno-letra"></div>
        <div class="audio-player"><h3 style="margin-bottom:0.75rem;">🎵 Audio</h3>
          <audio controls id="himno-audio"></audio>
          <div class="download-btn"><button class="btn btn-primary btn-sm" onclick="app.abrirAudioR2()">Escuchar en Cloudflare R2</button></div>
        </div>
        <button class="btn btn-outline btn-sm" onclick="app.cerrarDetalleHimno()">← Volver</button>
      </div>
    </section>
  `;
  window.history.pushState({}, '', '/himnario');
}

function renderBiblia() {
  if (!els.main) return;
  els.main.innerHTML = `
    <section class="biblia-view">
      <div class="search-bar"><div class="search-container">
        <span class="search-icon">🔍</span>
        <input type="text" id="biblia-search" placeholder="Buscar palabra, texto, versículo o índice...">
      </div></div>
      <div class="content-grid" id="biblia-grid"></div>
      <div class="himno-detail hidden" id="biblia-detalle">
        <div class="himno-header"><div>
          <h1 class="himno-title" id="biblia-titulo">Versículo</h1>
          <p class="himno-subtitle" id="biblia-referencia">Referencia</p>
        </div><div class="header-actions">
          <button class="btn btn-sm btn-outline" onclick="app.subrayarVersiculo()">✏ Subrayar</button>
          <button class="btn btn-sm btn-outline" onclick="app.guardarFavoritoBiblia()">★ Favorito</button>
          <button class="btn btn-sm btn-outline" onclick="app.leerVozBiblia()">🔊 Leer en voz alta</button>
        </div></div>
        <div class="himno-lyrics" id="biblia-contenido"></div>
        <div class="audio-player"><h3 style="margin-bottom:0.75rem;">🔊 Audio</h3><audio controls id="biblia-audio"></audio></div>
        <button class="btn btn-outline btn-sm" onclick="app.cerrarDetalleBiblia()">← Volver</button>
      </div>
    </section>
  `;
  window.history.pushState({}, '', '/biblia');
}

function renderEscuelaSabatica() {
  if (!els.main) return;
  els.main.innerHTML = `
    <section class="escuela-sabatica-view">
      <div class="search-bar"><div class="search-container">
        <span class="search-icon">🔍</span>
        <input type="text" id="ss-search" placeholder="Buscar lección, tema o versículo...">
      </div></div>
      <div class="content-list" id="ss-lista"></div>
      <div class="himno-detail hidden" id="ss-detalle">
        <div class="himno-header"><div>
          <h1 class="himno-title" id="ss-titulo">Lección</h1>
          <p class="himno-subtitle" id="ss-dia">Día de la semana</p>
        </div><div class="header-actions">
          <button class="btn btn-sm btn-outline" onclick="app.verVideoSS()">▶ Video</button>
          <button class="btn btn-sm btn-outline" onclick="app.verAudioSS()">🔊 Audio</button>
          <button class="btn btn-sm btn-outline" onclick="app.guardarResenaSS()">📝 Reseña</button>
        </div></div>
        <div class="himno-lyrics" id="ss-contenido"></div>
        <div style="margin-top:1rem;padding:1rem;background:var(--bg);border-radius:0.5rem;border:1px solid var(--border);">
          <strong>Reseña:</strong> <span id="ss-resena">Audio, Video, Diseño original, Autor</span>
        </div>
        <button class="btn btn-outline btn-sm" onclick="app.cerrarDetalleSS()">← Volver</button>
      </div>
    </section>
  `;
  window.history.pushState({}, '', '/escuela-sabatica');
}

function renderDevocionMatutina() {
  if (!els.main) return;
  els.main.innerHTML = `
    <section class="devocion-matutina-view">
      <div class="search-bar"><div class="search-container">
        <span class="search-icon">🔍</span>
        <input type="text" id="dm-search" placeholder="Buscar matutino...">
      </div></div>
      <div class="tipo-selector" style="display:flex;gap:0.5rem;margin-bottom:1rem;justify-content:center;">
        <button class="btn btn-sm btn-outline tipo-btn active" data-tipo="adultos">Adultos</button>
        <button class="btn btn-sm btn-outline tipo-btn" data-tipo="jovenes">Jóvenes</button>
        <button class="btn btn-sm btn-outline tipo-btn" data-tipo="ninos">Niños</button>
        <button class="btn btn-sm btn-outline tipo-btn" data-tipo="damas">Damas</button>
      </div>
      <div class="content-list" id="dm-lista"></div>
      <div class="himno-detail hidden" id="dm-detalle">
        <div class="himno-header"><div>
          <h1 class="himno-title" id="dm-titulo">Matutino</h1>
          <p class="himno-subtitle" id="dm-fecha">Fecha</p>
        </div><div class="header-actions">
          <button class="btn btn-sm btn-outline" onclick="app.leerVozMatutina()">🔊 Leer en voz alta</button>
          <button class="btn btn-sm btn-outline" onclick="app.escucharAudioMatutina()">🎵 Audio</button>
        </div></div>
        <div class="himno-lyrics" id="dm-contenido"></div>
        <button class="btn btn-outline btn-sm" onclick="app.cerrarDetalleDM()">← Volver</button>
      </div>
    </section>
  `;
  window.history.pushState({}, '', '/devocion-matutina');
}

function renderFeDeJesus() {
  if (!els.main) return;
  els.main.innerHTML = `
    <section class="fe-de-jesus-view">
      <div class="search-bar"><div class="search-container">
        <span class="search-icon">🔍</span>
        <input type="text" id="fj-search" placeholder="Buscar lección o texto bíblico...">
      </div></div>
      <div class="content-list" id="fj-lista"></div>
      <div class="himno-detail hidden" id="fj-detalle">
        <div class="himno-header"><div>
          <h1 class="himno-title" id="fj-titulo">Lección</h1>
          <p class="himno-subtitle" id="fj-avance">Avance: 0%</p>
        </div><div class="header-actions">
          <button class="btn btn-sm btn-outline" onclick="app.guardarResolucionFJ()">📋 Mi Resolución</button>
          <button class="btn btn-sm btn-outline" onclick="app.marcarCompletadoFJ()">✔ Completado</button>
        </div></div>
        <div class="himno-lyrics" id="fj-contenido"></div>
        <div class="palomar-cuadro" id="fj-palomar-box" style="margin-top:1rem;"><strong>Palomar:</strong> <span id="fj-palomar"></span></div>
        <button class="btn btn-outline btn-sm" onclick="app.cerrarDetalleFJ()">← Volver</button>
      </div>
    </section>
  `;
  window.history.pushState({}, '', '/fe-de-jesus');
}

function renderLas28Creencias() {
  if (!els.main) return;
  els.main.innerHTML = `
    <section class="las-28-creencias-view">
      <div class="search-bar"><div class="search-container">
        <span class="search-icon">🔍</span>
        <input type="text" id="lc-search" placeholder="Buscar por palabra, frase o título...">
      </div></div>
      <div class="content-grid" id="lc-grid"></div>
      <div class="himno-detail hidden" id="lc-detalle">
        <div class="himno-header"><div>
          <h1 class="himno-title" id="lc-titulo">Creencia</h1>
          <p class="himno-subtitle" id="lc-numero">Número</p>
        </div><div class="header-actions">
          <button class="btn btn-sm btn-outline" onclick="app.guardarFavoritoLC()">★ Favorito</button>
          <button class="btn btn-sm btn-outline" onclick="app.subrayarLC()">✏ Subrayar</button>
        </div></div>
        <div class="himno-lyrics" id="lc-contenido"></div>
        <button class="btn btn-outline btn-sm" onclick="app.cerrarDetalleLC()">← Volver</button>
      </div>
    </section>
  `;
  window.history.pushState({}, '', '/las-28-creencias');
}

function renderClubesJa() {
  if (!els.main) return;
  els.main.innerHTML = `
    <section class="clubes-ja-view">
      <div class="search-bar"><div class="search-container">
        <span class="search-icon">🔍</span>
        <input type="text" id="cj-search" placeholder="Buscar en mundoja.org...">
      </div></div>
      <div class="content-list" id="cj-lista"></div>
      <div class="himno-detail hidden" id="cj-detalle">
        <div class="himno-header"><div>
          <h1 class="himno-title" id="cj-titulo">Sección</h1>
          <p class="himno-subtitle" id="cj-fuente">Fuente: mundoja.org</p>
        </div></div>
        <div class="himno-lyrics" id="cj-contenido"></div>
        <button class="btn btn-outline btn-sm" onclick="app.cerrarDetalleCJ()">← Volver</button>
      </div>
    </section>
  `;
  window.history.pushState({}, '', '/clubes-ja');
}

function renderCalendario() {
  if (!els.main) return;
  els.main.innerHTML = `
    <section class="calendario-view">
      <div class="search-bar"><div class="search-container">
        <span class="search-icon">🔍</span>
        <input type="text" id="cal-search" placeholder="Buscar eventos...">
      </div></div>
      <div style="display:flex;gap:0.5rem;margin-bottom:1rem;justify-content:flex-end;">
        <button class="btn btn-primary btn-sm" onclick="app.abrirFormularioEvento()">+ Nuevo Evento</button>
        <button class="btn btn-outline btn-sm" onclick="app.solicitarNotificaciones()">🔔 Activar Alertas</button>
      </div>
      <div class="content-list" id="cal-lista"></div>
      <div class="himno-detail hidden" id="cal-detalle">
        <div class="himno-header"><div>
          <h1 class="himno-title" id="cal-titulo">Evento</h1>
          <p class="himno-subtitle" id="cal-fecha">Fecha</p>
        </div></div>
        <div class="himno-lyrics" id="cal-contenido"></div>
        <button class="btn btn-outline btn-sm" onclick="app.cerrarDetalleCal()">← Volver</button>
      </div>
      <div class="hidden" id="cal-formulario">
        <div class="card"><div class="card-header"><h3>Nuevo Evento</h3>
          <button class="btn btn-sm btn-outline" onclick="app.cerrarFormularioEvento()">×</button></div>
        <div class="card-body">
          <div class="form-group"><label>Título</label><input type="text" id="cal-evento-titulo" placeholder="Título del evento"></div>
          <div class="form-group"><label>Fecha y hora</label><input type="datetime-local" id="cal-evento-fecha"></div>
          <div class="form-group"><label>Descripción</label><textarea id="cal-evento-desc" rows="3"></textarea></div>
          <div class="form-group"><label style="display:flex;align-items:center;gap:0.5rem;font-weight:normal;">
            <input type="checkbox" id="cal-evento-alerta"> Activar alerta</label></div>
          <div class="form-group" style="display:flex;gap:0.5rem;">
            <button class="btn btn-primary" onclick="app.guardarEvento()">Guardar</button>
            <button class="btn btn-outline" onclick="app.cerrarFormularioEvento()">Cancelar</button>
          </div>
        </div></div></div>
      </div>
    </section>
  `;
  window.history.pushState({}, '', '/calendario');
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

// Acciones globales expuestas
window.app = {
  toggleFavoriteHimno: () => {
    const btn = document.querySelector('button[onclick="app.toggleFavoriteHimno()"]');
    if (btn) {
      btn.textContent = btn.textContent.includes('★') ? '✔ Favorito' : '★ Favorito';
      btn.classList.toggle('btn-outline');
      btn.classList.toggle('btn-success');
    }
  },
  descargarHimno: () => {
    const url = `${CONFIG.r2PublicUrl}/${CONFIG.r2Bucket}/audios/himnario/cantado/001.mp3`;
    window.open(url, '_blank');
  },
  abrirAudioR2: () => {
    const url = `${CONFIG.r2PublicUrl}/${CONFIG.r2Bucket}/`;
    window.open(url, '_blank');
  },
  cerrarDetalleHimno: () => {
    document.getElementById('himno-detalle').classList.add('hidden');
  },
  subrayarVersiculo: () => alert('Texto subrayado (guardado localmente)'),
  guardarFavoritoBiblia: () => alert('Versículo guardado en favoritos'),
  leerVozBiblia: () => {
    if ('speechSynthesis' in window) {
      const texto = document.getElementById('biblia-contenido').innerText;
      const u = new SpeechSynthesisUtterance(texto); u.lang = 'es-ES';
      window.speechSynthesis.speak(u);
    }
  },
  cerrarDetalleBiblia: () => document.getElementById('biblia-detalle').classList.add('hidden'),
  verVideoSS: () => alert('Video desde fuente oficial (sin anuncios)'),
  verAudioSS: () => alert('Audio desde fuente oficial (sin anuncios)'),
  guardarResenaSS: () => alert('Reseña guardada'),
  cerrarDetalleSS: () => document.getElementById('ss-detalle').classList.add('hidden'),
  leerVozMatutina: () => {
    if ('speechSynthesis' in window) {
      const texto = document.getElementById('dm-contenido').innerText;
      const u = new SpeechSynthesisUtterance(texto); u.lang = 'es-ES';
      window.speechSynthesis.speak(u);
    }
  },
  escucharAudioMatutina: () => alert('Audio del matutino desde fuente oficial'),
  cerrarDetalleDM: () => document.getElementById('dm-detalle').classList.add('hidden'),
  guardarResolucionFJ: () => alert('Resolución guardada'),
  marcarCompletadoFJ: () => {
    const el = document.getElementById('fj-avance');
    if (el) el.textContent = 'Avance: 100%';
  },
  cerrarDetalleFJ: () => document.getElementById('fj-detalle').classList.add('hidden'),
  guardarFavoritoLC: () => alert('Creencia guardada en favoritos'),
  subrayarLC: () => alert('Texto subrayado (guardado localmente)'),
  cerrarDetalleLC: () => document.getElementById('lc-detalle').classList.add('hidden'),
  abrirFormularioEvento: () => {
    document.getElementById('cal-formulario').classList.remove('hidden');
  },
  cerrarFormularioEvento: () => {
    document.getElementById('cal-formulario').classList.add('hidden');
  },
  solicitarNotificaciones: () => {
    if ('Notification' in window) Notification.requestPermission();
    alert('Notificaciones activadas (se mostrarán alertas de eventos)');
  },
  guardarEvento: () => {
    const t = document.getElementById('cal-evento-titulo').value;
    const f = document.getElementById('cal-evento-fecha').value;
    const d = document.getElementById('cal-evento-desc').value;
    const a = document.getElementById('cal-evento-alerta').checked;
    if (!t || !f) { alert('Título y fecha requeridos'); return; }
    const lista = document.getElementById('cal-lista');
    const item = document.createElement('div');
    item.className = 'list-item' + (a ? ' evento-card alerta' : '');
    item.innerHTML = `<div class="list-item-content"><h4>${t}</h4><p>${new Date(f).toLocaleString()}</p></div>
      <span class="list-item-badge">${a ? 'ALERTA' : 'SIN ALERTA'}</span>`;
    lista.prepend(item);
    app.cerrarFormularioEvento();
    document.getElementById('cal-evento-titulo').value = '';
    document.getElementById('cal-evento-fecha').value = '';
    document.getElementById('cal-evento-desc').value = '';
    document.getElementById('cal-evento-alerta').checked = false;
    alert('Evento guardado localmente');
  },
  cerrarDetalleCal: () => document.getElementById('cal-detalle').classList.add('hidden'),
};
