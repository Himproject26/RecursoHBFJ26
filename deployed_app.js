/* =========================================================================
   FE360 — app.js (módulo ES)
   App local-first con DATOS REALES servidos desde Cloudflare Pages (/data).
   - Contenido grande: /data/*.json (614 himnos, 2 Biblias, 28 creencias, 42 lecciones)
   - Datos pequenos del usuario: localStorage + sincronizacion via API global (/api/v1) + D1
   ========================================================================= */

const CONFIG = {
  appName: 'FE360',
  version: '2.0.0',
  r2: 'https://pub-ad6aa7c3314b4a6782e0904b31955ea6.r2.dev',
  api: '/api/v1',
  modules: [
    { id: 'himnario',        name: 'Himnario',          icon: '\u{1F3B5}', desc: 'Cantado e Instrumental', route: 'himnario' },
    { id: 'biblia',          name: 'Biblia',            icon: '\u{1F4D6}', desc: 'RV1960 y LBLA', route: 'biblia' },
    { id: 'escuela-sabatica',name: 'Escuela Sabatica',  icon: '\u{1F3EB}', desc: 'Leccion del dia', route: 'escuela-sabatica' },
    { id: 'devocion-matutina',name:'Devocion Matutina', icon: '\u{1F305}', desc: 'Matinal diario', route: 'devocion-matutina' },
    { id: 'fe-de-jesus',     name: 'Fe de Jesus',       icon: '\u271D\uFE0F', desc: '42 lecciones', route: 'fe-de-jesus' },
    { id: 'las-28-creencias',name: 'Las 28 Creencias',  icon: '\u{1F4DC}', desc: 'Doctrinas ASD', route: 'las-28-creencias' },
    { id: 'clubes-ja',       name: 'Clubes y JA',       icon: '\u{1F91D}', desc: 'Conquistadores y JA', route: 'clubes-ja' },
    { id: 'calendario',      name: 'Calendario',        icon: '\u{1F4C5}', desc: 'Eventos y alertas', route: 'calendario' },
  ],
};

const state = {
  theme: localStorage.getItem('fe360:theme') || 'light',
  current: null,
  online: navigator.onLine,
  user: (() => { try { return JSON.parse(localStorage.getItem('fe360:session') || 'null'); } catch { return null; } })(),
  cache: {},
};

const $ = (id) => document.getElementById(id);
const main = () => $('app-container');
const esc = (s) => String(s == null ? '' : s)
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;').replace(/'/g, '&#39;');

/* ---------------- Toast ---------------- */
let toastTimer;
function toast(msg, type = 'info') {
  const t = $('toast');
  if (!t) return;
  t.textContent = msg;
  t.className = 'toast show ' + type;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('show'), 2800);
}

/* ---------------- Mini reproductor (audio R2) ---------------- */
function playAudio(url, title) {
  const mp = $('mini-player'), au = $('mp-audio');
  if (!mp || !au) { window.open(url, '_blank'); return; }
  $('mp-title').textContent = title || 'Audio';
  au.src = url;
  mp.hidden = false;
  au.play().catch(() => toast('Toca play para reproducir', 'info'));
}

/* ---------------- Cache IndexedDB ---------------- */
const DB_NAME = 'fe360_db', DB_VER = 3, STORE = 'cache';

function openDB() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VER);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE)) db.createObjectStore(STORE);
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}
async function idbGet(key) {
  try {
    const db = await openDB();
    return await new Promise((resolve) => {
      const tx = db.transaction(STORE, 'readonly');
      const r = tx.objectStore(STORE).get(key);
      r.onsuccess = () => resolve(r.result || null);
      r.onerror = () => resolve(null);
    });
  } catch { return null; }
}
async function idbSet(key, val) {
  try {
    const db = await openDB();
    await new Promise((resolve) => {
      const tx = db.transaction(STORE, 'readwrite');
      tx.objectStore(STORE).put(val, key);
      tx.oncomplete = resolve;
      tx.onerror = resolve;
    });
  } catch { /* ignorar */ }
}

/* ---------------- Cargador de datos reales via API global ---------------- */
async function loadData(name) {
  if (state.cache[name]) return state.cache[name];
  // 1) cache en memoria/IndexedDB
  const cached = await idbGet('data:' + name);
  if (cached) { state.cache[name] = cached; return cached; }
  // 2) red a traves de la API global (capa intermedia)
  const res = await fetch(`/api/v1/contenido/${name}`, { cache: 'no-cache', redirect: 'follow' });
  if (!res.ok) throw new Error(`No se pudo cargar ${name} desde la API (${res.status})`);
  const data = await res.json();
  state.cache[name] = data;
  await idbSet('data:' + name, data); // local-first: se guarda en el dispositivo
  return data;
}

function loaderHTML(msg = 'Cargando contenido...') {
  return `<div class="loader"><div class="spinner"></div><div>${esc(msg)}</div></div>`;
}
function emptyHTML(emoji, msg) {
  return `<div class="empty"><div class="emoji">${emoji}</div><div>${esc(msg)}</div></div>`;
}

/* ---------------- Favoritos (local + sync) ---------------- */
function getFavs() { return JSON.parse(localStorage.getItem('fe360:favs') || '[]'); }
function isFav(modulo, id) { return getFavs().some(f => f.modulo === modulo && f.id === id); }
function toggleFav(modulo, id, titulo) {
  let favs = getFavs();
  const i = favs.findIndex(f => f.modulo === modulo && f.id === id);
  if (i >= 0) { favs.splice(i, 1); toast('Quitado de favoritos', 'info'); }
  else { favs.push({ modulo, id, titulo, fecha: new Date().toISOString() }); toast('Agregado a favoritos', 'success'); }
  localStorage.setItem('fe360:favs', JSON.stringify(favs));
  if (state.user) syncPush();
  return i < 0;
}

/* ---------------- Tema ---------------- */
function applyTheme() {
  document.documentElement.setAttribute('data-theme', state.theme);
  const b = $('btn-theme'); if (b) b.textContent = state.theme === 'dark' ? '\u2600\uFE0F' : '\u{1F319}';
  // Cambiar logo según tema
  const lightSrc = 'assets/icons/adventia-light.svg';
  const darkSrc = 'assets/icons/adventia-dark.svg';
  const sidebarLogo = $('sidebar-logo');
  const headerLogo = $('header-logo');
  if (sidebarLogo) sidebarLogo.src = state.theme === 'dark' ? darkSrc : lightSrc;
  if (headerLogo) headerLogo.src = state.theme === 'dark' ? darkSrc : lightSrc;
}
function toggleTheme() {
  state.theme = state.theme === 'dark' ? 'light' : 'dark';
  localStorage.setItem('fe360:theme', state.theme);
  applyTheme();
}

/* ---------------- Autenticacion y sincronizacion (local-first) ---------------- */
function getSession() {
  try { return JSON.parse(localStorage.getItem('fe360:session') || 'null'); } catch { return null; }
}
function setSession(session) {
  if (!session) localStorage.removeItem('fe360:session');
  else localStorage.setItem('fe360:session', JSON.stringify(session));
}
async function refrescarSesion() {
  const s = getSession();
  if (!s || !s.refresh_token) return null;
  try {
    const res = await fetch(CONFIG.api + '/auth/refresh', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refresh_token: s.refresh_token }),
    });
    const data = await res.json();
    if (!res.ok || !data.success) return null;
    const nueva = {
      id: data.user.id, email: data.user.email, nombre: data.user.nombre,
      access_token: data.access_token, refresh_token: data.refresh_token,
      expires_at: Date.now() + (data.expires_in * 1000),
    };
    setSession(nueva);
    state.user = nueva;
    return nueva;
  } catch { return null; }
}
async function apiFetch(path, opts = {}) {
  const headers = { 'Content-Type': 'application/json', ...(opts.headers || {}) };
  let s = getSession();
  if (s && s.access_token && Date.now() > (s.expires_at || 0)) {
    s = await refrescarSesion();
  }
  if (s && s.access_token) headers['Authorization'] = 'Bearer ' + s.access_token;
  let res = await fetch(CONFIG.api + path, { ...opts, headers });
  if (res.status === 401 && s) {
    const renovada = await refrescarSesion();
    if (renovada) {
      headers['Authorization'] = 'Bearer ' + renovada.access_token;
      res = await fetch(CONFIG.api + path, { ...opts, headers });
    } else {
      setSession(null);
      state.user = null;
      updateUserUI();
    }
  }
  return res;
}
function payloadSyncLocal() {
  const favs = getFavs();
  return {
    favoritos: favs.map(f => ({ id: f.modulo + ':' + f.id, modulo: f.modulo, item_id: f.id, titulo: f.titulo || '', creado_en: f.fecha || new Date().toISOString() })),
    progreso: JSON.parse(localStorage.getItem('fe360:progreso') || '[]'),
    notas: JSON.parse(localStorage.getItem('fe360:notas') || '[]'),
    historial: JSON.parse(localStorage.getItem('fe360:historial') || '[]'),
    resaltados: JSON.parse(localStorage.getItem('fe360:resaltados') || '[]'),
    preferencias: JSON.parse(localStorage.getItem('fe360:preferencias') || '[]'),
    calendario: getEventos(),
  };
}
async function syncPush() {
  if (!getSession()) return;
  try {
    await apiFetch('/sync', { method: 'POST', body: JSON.stringify(payloadSyncLocal()) });
  } catch { /* offline: los cambios quedan en la cola local y se reenvian al volver la conexion */ }
}
async function doLogin() {
  if (getSession()) {
    try { await apiFetch('/auth/logout', { method: 'POST' }); } catch {}
    setSession(null);
    state.user = null;
    updateUserUI();
    toast('Sesion cerrada', 'info');
    return;
  }
  const accion = prompt('Escribe LOGIN para iniciar sesion o REGISTRO para crear cuenta:');
  if (!accion) return;
  const esRegistro = accion.trim().toUpperCase().startsWith('REG');
  const email = prompt('Correo electronico:');
  if (!email) return;
  const password = prompt('Contraseña (min. 6 caracteres):');
  if (!password) return;
  try {
    const endpoint = esRegistro ? '/auth/register' : '/auth/login';
    const body = esRegistro
      ? { email, password, nombre: email.split('@')[0] }
      : { email, password };
    let res = await fetch(CONFIG.api + endpoint, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    let data = await res.json();
    // Si era registro y la cuenta no devuelve tokens, inicia sesion con las mismas credenciales
    if (esRegistro && res.ok && data.success && !data.access_token) {
      res = await fetch(CONFIG.api + '/auth/login', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      data = await res.json();
    }
    if (res.ok && data.success && data.access_token && data.user) {
      const sesion = {
        id: data.user.id, email: data.user.email, nombre: data.user.nombre,
        access_token: data.access_token, refresh_token: data.refresh_token,
        expires_at: Date.now() + ((data.expires_in || 900) * 1000),
      };
      setSession(sesion);
      state.user = sesion;
      updateUserUI();
      toast(esRegistro ? 'Cuenta creada. Bienvenido' : 'Bienvenido, ' + (sesion.nombre || email), 'success');
      syncPush();
    } else {
      toast(data.error || (esRegistro ? 'No se pudo registrar' : 'No se pudo iniciar sesion'), 'error');
    }
  } catch {
    toast('Sin conexion: los datos locales siguen disponibles', 'error');
  }
}

/* ---------------- Router (hash) ---------------- */
function parseHash() {
  const h = (location.hash || '#/').replace(/^#/, '');
  const parts = h.split('/').filter(Boolean);
  return { route: parts[0] || 'home', params: parts.slice(1).map(decodeURIComponent) };
}
function go(path) { location.hash = '#' + path; }

async function render() {
  const { route, params } = parseHash();
  state.current = route;
  highlightNav(route);
  try {
    switch (route) {
      case 'home': return renderHome();
      case 'himnario': return renderHimnario(params);
      case 'biblia': return renderBiblia(params);
      case 'las-28-creencias': return renderCreencias(params);
      case 'fe-de-jesus': return renderFeDeJesus(params);
      case 'escuela-sabatica': return renderEscuelaSabatica();
      case 'devocion-matutina': return renderDevocionMatutina();
      case 'clubes-ja': return renderClubesJa();
      case 'calendario': return renderCalendario();
      default: return renderHome();
    }
  } catch (err) {
    console.error(err);
    main().innerHTML = `<div class="page-head"><h1>Error</h1></div>${emptyHTML('\u26A0\uFE0F', err.message || 'Error al cargar el modulo')}`;
  }
  window.scrollTo({ top: 0 });
}

function highlightNav(route) {
  document.querySelectorAll('.nav-link').forEach(l => {
    l.classList.toggle('active', l.dataset.route === route);
  });
}

/* ---------------- Nav ---------------- */
function renderNav() {
  const nav = $('nav-list');
  nav.innerHTML =
    `<a class="nav-link" data-route="home" href="#/"><span class="nav-icon">\u{1F3E0}</span>Inicio</a>` +
    CONFIG.modules.map(m =>
      `<a class="nav-link" data-route="${m.route}" href="#/${m.route}"><span class="nav-icon">${m.icon}</span>${esc(m.name)}</a>`
    ).join('');
}


/* ================= INICIO ================= */
function renderHome() {
  main().innerHTML = `
    <section class="hero">
      <h1>FE360 - Recursos Cristianos</h1>
      <p>App local-first, sin anuncios. Contenido real alojado en tu dispositivo y servido desde Cloudflare.</p>
      <div class="hero-stats">
        <div class="hero-stat"><b>613</b><span>Himnos</span></div>
        <div class="hero-stat"><b>2</b><span>Versiones de Biblia</span></div>
        <div class="hero-stat"><b>28</b><span>Creencias</span></div>
        <div class="hero-stat"><b>42</b><span>Lecciones Fe de Jesus</span></div>
      </div>
    </section>
    <div class="grid">
      ${CONFIG.modules.map(m => `
        <div class="module-card" data-go="/${m.route}">
          <div class="mc-icon">${m.icon}</div>
          <h3>${esc(m.name)}</h3>
          <p>${esc(m.desc)}</p>
        </div>`).join('')}
    </div>`;
}

/* ================= HIMNARIO ================= */
async function renderHimnario(params) {
  main().innerHTML = loaderHTML('Cargando himnario (613 himnos)...');
  const data = await loadData('himnario');
  const himnos = data.himnos;
  if (params[0]) return renderHimnoDetalle(himnos, parseInt(params[0], 10));

  main().innerHTML = `
    <div class="page-head"><h1>${'\u{1F3B5}'} Himnario</h1>
      <p>${data.total} himnos con letra y audio</p>
      <div class="credits">Fuente original de los himnos respetada. Audio servido desde Cloudflare R2.</div>
    </div>
    <div class="toolbar">
      <div class="search-inline"><input id="him-search" type="text" placeholder="Buscar por numero o titulo..."></div>
      <div class="chips" id="him-chips">
        <button class="chip active" data-filtro="todos">Todos</button>
        <button class="chip" data-filtro="cantado">Cantado</button>
        <button class="chip" data-filtro="instrumental">Instrumental</button>
      </div>
    </div>
    <div class="list" id="him-list"></div>`;

  let filtro = 'todos', q = '';
  const draw = () => {
    const list = $('him-list');
    let items = himnos;
    if (q) items = items.filter(h => String(h.numero).includes(q) || h.titulo.toLowerCase().includes(q.toLowerCase()));
    list.innerHTML = items.slice(0, 300).map(h => `
      <div class="list-item" data-go="/himnario/${h.numero}">
        <div class="li-num">${String(h.numero).padStart(3, '0')}</div>
        <div class="li-body">
          <div class="li-title">${esc(h.titulo)}</div>
          <div class="li-sub">${esc(h.referencia || 'Himno')}${h.acapella ? ' - acapella' : ''}</div>
        </div>
        <span class="li-badge">${isFav('himnario', h.numero) ? '\u2605' : '\u266A'}</span>
      </div>`).join('') || emptyHTML('\u{1F50D}', 'Sin resultados');
    if (items.length > 300) list.innerHTML += `<div class="empty" style="padding:20px">Mostrando 300 de ${items.length}. Usa la busqueda para refinar.</div>`;
  };
  draw();
  $('him-search').addEventListener('input', e => { q = e.target.value.trim(); draw(); });
  $('him-chips').addEventListener('click', e => {
    const c = e.target.closest('.chip'); if (!c) return;
    filtro = c.dataset.filtro;
    document.querySelectorAll('#him-chips .chip').forEach(x => x.classList.toggle('active', x === c));
    draw();
  });
}

function renderHimnoDetalle(himnos, numero) {
  const h = himnos.find(x => x.numero === numero);
  if (!h) { main().innerHTML = emptyHTML('\u26A0\uFE0F', 'Himno no encontrado'); return; }
  const fav = isFav('himnario', h.numero);
  const letra = h.versos.map(v => `
    <div class="verse-block">
      <div class="verse-num">Estrofa ${v.numero}</div>
      <div class="verse-text">${v.estrofas.map(esc).join('<br>')}</div>
    </div>`).join('');
  main().innerHTML = `
    <button class="btn btn-outline btn-sm detail-back" data-go="/himnario">\u2190 Volver al himnario</button>
    <div class="detail">
      <div class="detail-head">
        <h1>${String(h.numero).padStart(3, '0')}. ${esc(h.titulo)}</h1>
        <div class="detail-sub">${esc(h.referencia || '')} ${h.acapella ? '\u00B7 Acapella' : ''}</div>
        <div class="detail-actions">
          <button class="btn btn-sm btn-fav ${fav ? 'active' : ''}" id="btn-fav-himno">\u2605 Favorito</button>
          <button class="btn btn-sm btn-outline" id="btn-cantado">\u{1F3B5} Cantado</button>
          <button class="btn btn-sm btn-outline" id="btn-instr">\u{1F3B9} Instrumental</button>
        </div>
      </div>
      <div class="reading">${letra || '<p>Himno instrumental (sin letra).</p>'}</div>
    </div>`;
  $('btn-fav-himno').addEventListener('click', e => {
    const on = toggleFav('himnario', h.numero, h.titulo);
    e.currentTarget.classList.toggle('active', on);
  });
  $('btn-cantado').addEventListener('click', () =>
    playAudio(`${CONFIG.r2}/${h.audioR2Cantado}`, `Cantado ${String(h.numero).padStart(3,'0')} - ${h.titulo}`));
  $('btn-instr').addEventListener('click', () =>
    playAudio(`${CONFIG.r2}/${h.audioR2Instrumental}`, `Instrumental ${String(h.numero).padStart(3,'0')} - ${h.titulo}`));
}


/* ================= BIBLIA ================= */
const BIBLIA_VERSIONES = [
  { id: 'rv1960', nombre: 'Reina Valera 1960' },
  { id: 'lbla', nombre: 'La Biblia de las Americas' },
];
async function renderBiblia(params) {
  const ver = params[0] || 'rv1960';
  if (!BIBLIA_VERSIONES.some(v => v.id === ver)) return renderBiblia([]), void 0;
  main().innerHTML = loaderHTML('Cargando Biblia...');
  const data = await loadData('biblia-' + ver);
  const libros = data.libros;

  if (params[1]) {
    const lnum = parseInt(params[1], 10);
    const libro = libros.find(l => l.numero === lnum);
    if (!libro) { main().innerHTML = emptyHTML('\u26A0\uFE0F', 'Libro no encontrado'); return; }
    return renderCapitulo(ver, libro, parseInt(params[2] || '1', 10), data.version);
  }

  main().innerHTML = `
    <div class="page-head"><h1>${'\u{1F4D6}'} Biblia</h1>
      <p>${data.totalLibros} libros - ${esc(data.version)}</p>
      <div class="credits">Texto sagrado - version ${esc(data.version)}</div>
    </div>
    <div class="chips" id="bib-vers" style="margin-bottom:16px;">
      ${BIBLIA_VERSIONES.map(v => `<button class="chip ${v.id === ver ? 'active' : ''}" data-ver="${v.id}">${esc(v.nombre)}</button>`).join('')}
    </div>
    <div class="grid">
      ${libros.map(l => `<div class="module-card" data-go="/biblia/${ver}/${l.numero}">
        <h3>${esc(l.nombre)}</h3>
        <p>${Object.keys(l.capitulos).length} capitulos</p>
      </div>`).join('')}
    </div>`;
  $('bib-vers').addEventListener('click', e => {
    const c = e.target.closest('.chip'); if (c) go(`/biblia/${c.dataset.ver}`);
  });
}

function renderCapitulo(ver, libro, cap, version) {
  const caps = Object.keys(libro.capitulos).map(Number).sort((a, b) => a - b);
  if (!libro.capitulos[cap]) cap = caps[0];
  const versos = libro.capitulos[cap] || [];
  main().innerHTML = `
    <button class="btn btn-outline btn-sm detail-back" data-go="/biblia/${ver}">\u2190 Libros</button>
    <div class="detail">
      <div class="detail-head">
        <h1>${esc(libro.nombre)} ${cap}</h1>
        <div class="detail-sub">${esc(version)}</div>
      </div>
      <div class="chips" id="bib-caps" style="margin-bottom:14px;">
        ${caps.map(c => `<button class="chip ${c === cap ? 'active' : ''}" data-cap="${c}">${c}</button>`).join('')}
      </div>
      <div class="reading">
        ${versos.map(v => `<span class="bible-verse"><span class="vnum">${v.v}</span>${esc(v.t)} </span>`).join('')}
      </div>
      <div class="audio-row" style="margin-top:14px;">
        <button class="btn btn-sm btn-outline" id="bib-voz">\u{1F50A} Leer en voz alta</button>
        <button class="btn btn-sm btn-outline" id="bib-prev">\u2190 Anterior</button>
        <button class="btn btn-sm btn-outline" id="bib-next">Siguiente \u2192</button>
      </div>
    </div>`;
  $('bib-caps').addEventListener('click', e => {
    const c = e.target.closest('.chip'); if (c) go(`/biblia/${ver}/${libro.numero}/${c.dataset.cap}`);
  });
  $('bib-voz').addEventListener('click', () => speak(versos.map(v => v.t).join(' ')));
  $('bib-prev').addEventListener('click', () => {
    const i = caps.indexOf(cap); if (i > 0) go(`/biblia/${ver}/${libro.numero}/${caps[i - 1]}`);
  });
  $('bib-next').addEventListener('click', () => {
    const i = caps.indexOf(cap); if (i < caps.length - 1) go(`/biblia/${ver}/${libro.numero}/${caps[i + 1]}`);
  });
}

/* ================= 28 CREENCIAS ================= */
async function renderCreencias(params) {
  main().innerHTML = loaderHTML('Cargando las 28 creencias...');
  const data = await loadData('creencias');
  const cr = data.creencias;
  if (params[0]) {
    const c = cr.find(x => x.numero === parseInt(params[0], 10));
    if (!c) { main().innerHTML = emptyHTML('\u26A0\uFE0F', 'Creencia no encontrada'); return; }
    const fav = isFav('creencias', c.numero);
    main().innerHTML = `
      <button class="btn btn-outline btn-sm detail-back" data-go="/las-28-creencias">\u2190 Las 28 Creencias</button>
      <div class="detail">
        <div class="detail-head">
          <h1>${c.numero}. ${esc(c.titulo)}</h1>
          <div class="detail-sub">${esc(c.categoria)}</div>
          <div class="detail-actions">
            <button class="btn btn-sm btn-fav ${fav ? 'active' : ''}" id="btn-fav-cr">\u2605 Favorito</button>
          </div>
        </div>
        <div class="reading">
          <p><strong>Declaracion:</strong> ${esc(c.declaracion)}</p>
          ${c.contenido ? `<p>${esc(c.contenido)}</p>` : ''}
          ${c.citas?.length ? `<p><strong>Citas biblicas:</strong> ${esc(c.citas.join('; '))}</p>` : ''}
        </div>
      </div>`;
    $('btn-fav-cr').addEventListener('click', e => {
      const on = toggleFav('creencias', c.numero, c.titulo);
      e.currentTarget.classList.toggle('active', on);
    });
    return;
  }
  main().innerHTML = `
    <div class="page-head"><h1>${'\u{1F4DC}'} Las 28 Creencias</h1>
      <p>${data.total} doctrinas fundamentales</p>
      <div class="credits">${esc(data.titulo)}</div>
    </div>
    <div class="search-inline" style="margin-bottom:14px;"><input id="cr-search" type="text" placeholder="Buscar por titulo o palabra..."></div>
    <div class="list" id="cr-list"></div>`;
  const draw = (q = '') => {
    const items = cr.filter(c => !q || c.titulo.toLowerCase().includes(q.toLowerCase()) || c.declaracion.toLowerCase().includes(q.toLowerCase()));
    $('cr-list').innerHTML = items.map(c => `
      <div class="list-item" data-go="/las-28-creencias/${c.numero}">
        <div class="li-num">${c.numero}</div>
        <div class="li-body"><div class="li-title">${esc(c.titulo)}</div><div class="li-sub">${esc(c.categoria)}</div></div>
      </div>`).join('') || emptyHTML('\u{1F50D}', 'Sin resultados');
  };
  draw();
  $('cr-search').addEventListener('input', e => draw(e.target.value.trim()));
}


/* ================= FE DE JESUS ================= */
async function renderFeDeJesus(params) {
  main().innerHTML = loaderHTML('Cargando La Fe de Jesus...');
  const data = await loadData('fe-de-jesus');
  const lec = data.lecciones;
  if (params[0]) {
    const l = lec.find(x => x.numero === parseInt(params[0], 10));
    if (!l) { main().innerHTML = emptyHTML('\u26A0\uFE0F', 'Leccion no encontrada'); return; }
    const fav = isFav('fe-de-jesus', l.numero);
    main().innerHTML = `
      <button class="btn btn-outline btn-sm detail-back" data-go="/fe-de-jesus">\u2190 Lecciones</button>
      <div class="detail">
        <div class="detail-head">
          <h1>Leccion ${l.numero}: ${esc(l.titulo)}</h1>
          <div class="detail-sub">${l.preguntas.length} preguntas</div>
          <div class="detail-actions">
            <button class="btn btn-sm btn-fav ${fav ? 'active' : ''}" id="btn-fav-fj">\u2605 Favorito</button>
            ${l.origen ? `<a class="btn btn-sm btn-outline" href="${esc(l.origen)}" target="_blank" rel="noopener">Fuente original \u2197</a>` : ''}
          </div>
        </div>
        ${l.preguntas.map((p) => `
          <div class="acc-item">
            <div class="acc-head"><span class="acc-arrow">\u25B6</span>
              <div><strong>${p.numero}.</strong> ${esc(p.pregunta)}
                ${p.cita ? `<div class="li-sub">${esc(p.cita)}</div>` : ''}</div></div>
            <div class="acc-body"><p>${esc(p.respuesta)}</p></div>
          </div>`).join('') || '<p>Sin preguntas registradas.</p>'}
      </div>`;
    $('btn-fav-fj').addEventListener('click', e => {
      const on = toggleFav('fe-de-jesus', l.numero, l.titulo);
      e.currentTarget.classList.toggle('active', on);
    });
    return;
  }
  main().innerHTML = `
    <div class="page-head"><h1>${'\u271D\uFE0F'} La Fe de Jesus</h1>
      <p>${data.total} lecciones - ${esc(data.autor || '')}</p>
      <div class="credits">Licencia ${esc(data.licencia || 'respetada')} - fuente original lafedejesus</div>
    </div>
    <div class="list">
      ${lec.map(l => `
        <div class="list-item" data-go="/fe-de-jesus/${l.numero}">
          <div class="li-num">${l.numero}</div>
          <div class="li-body"><div class="li-title">${esc(l.titulo)}</div><div class="li-sub">${l.preguntas.length} preguntas</div></div>
          <span class="li-badge">${isFav('fe-de-jesus', l.numero) ? '\u2605' : '\u2192'}</span>
        </div>`).join('')}
    </div>`;
}

/* ================= MODULOS CON ENLACES A FUENTE OFICIAL ================= */
function infoModule({ icon, title, desc, fuente, url, nota }) {
  main().innerHTML = `
    <div class="page-head"><h1>${icon} ${esc(title)}</h1><p>${esc(desc)}</p></div>
    <div class="form-card">
      <p>${esc(nota)}</p>
      <div class="detail-actions" style="margin-top:14px;">
        <a class="btn btn-primary" href="${esc(url)}" target="_blank" rel="noopener">Abrir ${esc(fuente)} \u2197</a>
      </div>
      <p class="credits" style="margin-top:12px;">Fuente oficial: <a href="${esc(url)}" target="_blank" rel="noopener">${esc(fuente)}</a></p>
    </div>`;
}
async function renderEscuelaSabatica() {
  try {
    await escuelaSabaticaController.init();
  } catch (e) {
    main().innerHTML = `<div class="page-head"><h1>🏫 Escuela Sabática</h1></div>${emptyHTML('⚠️', 'No se pudo cargar Escuela Sabática: ' + e.message)}`;
    return;
  }
  const t = escuelaSabaticaController.trimestreActual;
  if (!t) {
    main().innerHTML = `<div class="page-head"><h1>🏫 Escuela Sabática</h1></div>${emptyHTML('⚠️', 'No hay trimestres disponibles')}`;
    return;
  }
  // Renderizar vista de Escuela Sabática
  const trimestresHTML = escuelaSabaticaController.trimestres.map(q => `
    <div class="es-trimestre-item" onclick="app.es_cargarTrimestre('${q.id}')">
      <h4>${esc(q.title)}</h4>
      <p>${esc(q.human_date)}</p>
    </div>
  `).join('');
  const leccion = escuelaSabaticaController.obtenerLeccionDelDia();
  const leccionesHTML = escuelaSabaticaController.lecciones.map(l => `
    <div class="es-leccion-item" onclick="app.es_verLeccion(${l.numero})">
      <h4>${l.numero}. ${esc(l.titulo)}</h4>
      <p>${esc(l.dia)} - ${esc(l.versiculoClave || '')}</p>
    </div>
  `).join('');
  const diaNames = ['domingo', 'lunes', 'martes', 'miercoles', 'jueves', 'viernes', 'sabado'];
  const diaActivo = diaNames[escuelaSabaticaController.diaActual];
  main().innerHTML = `
    <section class="es-view fade-in">
      <div class="es-trimestre-header">
        <button class="es-btn-volver-trimestres" id="es-btn-ver-trimestres">📋 Trimestres</button>
        <div class="es-trimestre-info">
          <h1 id="es-trimestre-titulo">${esc(t.title)}</h1>
          <p id="es-trimestre-fecha">${esc(t.human_date)}</p>
          <p id="es-trimestre-intro" class="es-intro">${esc(t.introduction || '').replace(/^#{1,6}\s/mg, '').substring(0, 300)}...</p>
        </div>
        <div class="es-trimestre-colores" style="background:${t.color_primary};width:12px;height:12px;border-radius:50%;"></div>
      </div>
      <div class="es-trimestres-lista" id="es-trimestres-lista" hidden>
        <button class="es-btn-cerrar" id="es-btn-cerrar-trimestres">×</button>
        <h2>Trimestres disponibles</h2>
        <div class="es-grid-trimestres" id="es-grid-trimestres">${trimestresHTML}</div>
      </div>
      <div class="es-contenido">
        <div class="es-dia-selector">
          ${diaNames.map(d => `<button class="es-dia-btn ${d === diaActivo ? 'es-dia-activo' : ''}" id="es-dia-${d}">${d.charAt(0).toUpperCase() + d.slice(1)}</button>`).join('')}
        </div>
        <div class="es-leccion-container">
          <div class="es-leccion-card">
            <div class="es-leccion-header">
              <span class="es-leccion-numero">${leccion ? leccion.numero : '?'}</span>
              <h2 id="es-leccion-titulo">${esc(leccion ? leccion.titulo : 'Sin lección')}</h2>
              <span class="es-leccion-versiculo">${esc(leccion ? leccion.versiculoClave : '')}</span>
            </div>
            <div class="es-leccion-contenido" id="es-leccion-contenido">${esc(leccion ? leccion.texto : 'No hay contenido disponible')}</div>
            <div class="es-leccion-recursos">
              ${leccion && leccion.audioUrl ? `<button class="es-btn-audio" onclick="app.es_reproducirAudio('${esc(leccion.audioUrl)}', '${esc(leccion.titulo)}')">🎵 Audio</button>` : ''}
              ${leccion && leccion.videoUrl ? `<button class="es-btn-video" onclick="app.es_reproducirVideo('${esc(leccion.videoUrl)}', '${esc(leccion.titulo)}')">🎬 Video</button>` : ''}
              <button class="es-btn-voz" onclick="app.es_leerVoz('${esc(leccion ? leccion.texto : '')}')">🔊 Leer en voz alta</button>
              <button class="es-btn-fav" id="es-btn-fav" onclick="app.es_toggleFav(${leccion ? leccion.numero : 0})">⭐ Favorito</button>
            </div>
            ${leccion && leccion.audioUrl ? `<audio id="es-audio" controls><source src="${esc(leccion.audioUrl)}" type="audio/mpeg"></audio>` : ''}
            ${leccion && leccion.videoUrl ? `<video id="es-video" controls width="100%"><source src="${esc(leccion.videoUrl)}" type="video/mp4"></video>` : ''}
          </div>
        </div>
        <div class="es-lecciones-lista">
          <h3>Todas las lecciones</h3>
          <div class="es-grid-lecciones" id="es-grid-lecciones">${leccionesHTML}</div>
        </div>
      </div>
    </section>
  `;
  // Event listeners para trimestres
  document.getElementById('es-btn-ver-trimestres')?.addEventListener('click', () => {
    document.getElementById('es-trimestres-lista').hidden = false;
  });
  document.getElementById('es-btn-cerrar-trimestres')?.addEventListener('click', () => {
    document.getElementById('es-trimestres-lista').hidden = true;
  });
  // Event listeners para días
  diaNames.forEach(d => {
    document.getElementById(`es-dia-${d}`)?.addEventListener('click', async () => {
      // Marcar día activo
      document.querySelectorAll('.es-dia-btn').forEach(b => b.classList.remove('es-dia-activo'));
      document.getElementById(`es-dia-${d}`).classList.add('es-dia-activo');
      // Cargar lección de ese día
      const l = escuelaSabaticaController.lecciones.find(x => x.dia && x.dia.toLowerCase() === d);
      if (l) {
        document.getElementById('es-leccion-numero').textContent = l.numero;
        document.getElementById('es-leccion-titulo').textContent = l.titulo;
        document.getElementById('es-leccion-versiculo').textContent = l.versiculoClave || '';
        document.getElementById('es-leccion-contenido').textContent = l.texto || '';
      }
    });
  });
  window.scrollTo({ top: 0 });
}
function renderDevocionMatutina() {
  infoModule({
    icon: '\u{1F305}', title: 'Devocion Matutina', desc: 'Matinal diario',
    fuente: 'Devocionales ASD', url: 'https://www.adventistas.org/es/devocional/',
    nota: 'El matutino diario (adultos, jovenes, ninos y damas) se obtiene desde la fuente oficial. La app no almacena lecturas completas en el servidor; solo se sirve al dispositivo del usuario.',
  });
}
function renderClubesJa() {
  infoModule({
    icon: '\u{1F91D}', title: 'Clubes y JA', desc: 'Conquistadores y Jovenes Adventistas',
    fuente: 'mundoja.org', url: 'https://mundoja.org/',
    nota: 'Contenido de Clubes de Conquistadores y Jovenes Adventistas desde su fuente oficial mundoja.org, sin anuncios.',
  });
}


/* ================= CALENDARIO ================= */
function getEventos() { return JSON.parse(localStorage.getItem('fe360:eventos') || '[]'); }
function setEventos(list) { localStorage.setItem('fe360:eventos', JSON.stringify(list)); }
function renderCalendario() {
  const eventos = getEventos().sort((a, b) => new Date(a.fecha) - new Date(b.fecha));
  main().innerHTML = `
    <div class="page-head"><h1>${'\u{1F4C5}'} Calendario</h1><p>Eventos guardados en tu dispositivo</p></div>
    <div class="form-card">
      <h3 style="margin-bottom:12px;">Nuevo evento</h3>
      <div class="form-row"><label>Titulo</label><input id="ev-title" type="text" placeholder="Titulo del evento"></div>
      <div class="form-row"><label>Fecha y hora</label><input id="ev-fecha" type="datetime-local"></div>
      <div class="form-row"><label>Descripcion</label><textarea id="ev-desc" rows="2"></textarea></div>
      <div class="form-row"><label style="display:flex;gap:8px;align-items:center;"><input type="checkbox" id="ev-alerta" style="width:auto;"> Activar alerta</label></div>
      <button class="btn btn-primary" id="ev-save">Guardar evento</button>
    </div>
    <div class="list" id="ev-list">
      ${eventos.length ? eventos.map(e => `
        <div class="list-item event-card ${e.alerta ? 'alerta' : ''}">
          <div class="li-num">${new Date(e.fecha).getDate()}</div>
          <div class="li-body"><div class="li-title">${esc(e.titulo)}</div>
            <div class="li-sub">${new Date(e.fecha).toLocaleString('es')}${e.desc ? ' - ' + esc(e.desc) : ''}</div></div>
          <button class="btn btn-sm btn-outline ev-del" data-id="${e.id}">Eliminar</button>
        </div>`).join('') : emptyHTML('\u{1F4C5}', 'Sin eventos todavia')}
    </div>`;
  $('ev-save').addEventListener('click', () => {
    const titulo = $('ev-title').value.trim(), fecha = $('ev-fecha').value;
    if (!titulo || !fecha) { toast('Titulo y fecha requeridos', 'error'); return; }
    const ev = { id: crypto.randomUUID(), titulo, fecha, desc: $('ev-desc').value.trim(), alerta: $('ev-alerta').checked };
    const list = getEventos(); list.push(ev); setEventos(list);
    if (ev.alerta && 'Notification' in window && Notification.permission !== 'granted') Notification.requestPermission();
    toast('Evento guardado', 'success');
    renderCalendario();
  });
  document.querySelectorAll('.ev-del').forEach(b => b.addEventListener('click', () => {
    setEventos(getEventos().filter(e => e.id !== b.dataset.id));
    renderCalendario();
    toast('Evento eliminado', 'info');
  }));
}

/* ================= Voz ================= */
function speak(text) {
  if (!('speechSynthesis' in window)) { toast('Voz no disponible', 'error'); return; }
  window.speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = 'es-ES';
  window.speechSynthesis.speak(u);
  toast('Leyendo en voz alta...', 'info');
}


/* ================= Busqueda global via API ================= */
async function globalSearch(q) {
  const box = $('search-results');
  q = q.trim().toLowerCase();
  if (q.length < 2) { box.classList.remove('show'); return; }
  try {
    const res = await fetch(`/api/v1/buscar?q=${encodeURIComponent(q)}`, { redirect: 'follow' });
    const data = await res.json();
    const results = data.resultados || [];
    box.innerHTML = results.length
      ? results.map(r => `<div class="search-result-item" data-go="${r.url || r.go}"><div class="sr-tag">${esc(r.modulo)}</div><div class="sr-title">${esc(r.titulo)}</div></div>`).join('')
      : `<div class="search-result-item"><div class="sr-desc">Sin resultados para "${esc(q)}"</div></div>`;
    box.classList.add('show');
  } catch {
    box.innerHTML = `<div class="search-result-item"><div class="sr-desc">Error de busqueda</div></div>`;
    box.classList.add('show');
  }
}

/* ================= Delegacion de clics / rutas / init ================= */
document.addEventListener('click', (e) => {
  const nav = e.target.closest('[data-go]');
  if (nav) { go(nav.dataset.go); return; }
  const acc = e.target.closest('.acc-head');
  if (acc) { acc.parentElement.classList.toggle('open'); return; }
});
window.addEventListener('hashchange', render);

function init() {
  applyTheme();
  renderNav();
  updateUserUI();
  render();

  $('btn-menu')?.addEventListener('click', () => { $('app-sidebar').classList.add('open'); $('sidebar-overlay').classList.add('visible'); });
  $('sidebar-overlay')?.addEventListener('click', () => { $('app-sidebar').classList.remove('open'); $('sidebar-overlay').classList.remove('visible'); });
  $('btn-theme')?.addEventListener('click', toggleTheme);
  $('btn-login')?.addEventListener('click', doLogin);
  $('btn-login-side')?.addEventListener('click', doLogin);
  $('mp-close')?.addEventListener('click', () => { $('mp-audio').pause(); $('mini-player').hidden = true; });

  const search = $('global-search');
  if (search) {
    let t;
    search.addEventListener('input', (e) => { clearTimeout(t); const v = e.target.value; t = setTimeout(() => globalSearch(v), 250); });
    search.addEventListener('blur', () => setTimeout(() => $('search-results').classList.remove('show'), 200));
    search.addEventListener('focus', (e) => { if (e.target.value.length >= 2) globalSearch(e.target.value); });
  }

  window.addEventListener('online', () => { state.online = true; syncPush(); toast('Conexion restaurada', 'success'); });
  window.addEventListener('offline', () => { state.online = false; toast('Sin conexion - modo offline', 'info'); });

  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});

// =========================================================================
//   MÉTODOS GLOBALES ESCUELA SABÁTICA
// =========================================================================
window.app = window.app || {};
window.app.es_cargarTrimestre = async function(id) {
  try {
    const t = await escuelaSabaticaController.cargarTrimestre(id);
    const leccion = escuelaSabaticaController.obtenerLeccionDelDia();
    const leccionesHTML = escuelaSabaticaController.lecciones.map(l => `
      <div class="es-leccion-item" onclick="app.es_verLeccion(${l.numero})">
        <h4>${l.numero}. ${esc(l.titulo)}</h4>
        <p>${esc(l.dia)} - ${esc(l.versiculoClave || '')}</p>
      </div>
    `).join('');
    document.getElementById('es-trimestre-titulo').textContent = t.title;
    document.getElementById('es-trimestre-fecha').textContent = t.human_date;
    document.getElementById('es-trimestre-intro').textContent = (t.introduction || '').replace(/^#{1,6}\s/mg, '').substring(0, 300) + '...';
    document.getElementById('es-trimestre-colores').style.background = t.color_primary;
    document.getElementById('es-grid-lecciones').innerHTML = leccionesHTML;
    document.getElementById('es-trimestres-lista').hidden = true;
    if (leccion) {
      document.getElementById('es-leccion-numero').textContent = leccion.numero;
      document.getElementById('es-leccion-titulo').textContent = leccion.titulo;
      document.getElementById('es-leccion-versiculo').textContent = leccion.versiculoClave || '';
      document.getElementById('es-leccion-contenido').textContent = leccion.texto || '';
    }
  } catch (e) { toast('Error cargando trimestre: ' + e.message, 'error'); }
};
window.app.es_verLeccion = function(numero) {
  const l = escuelaSabaticaController.lecciones.find(x => x.numero == numero);
  if (!l) return;
  document.getElementById('es-leccion-numero').textContent = l.numero;
  document.getElementById('es-leccion-titulo').textContent = l.titulo;
  document.getElementById('es-leccion-versiculo').textContent = l.versiculoClave || '';
  document.getElementById('es-leccion-contenido').textContent = l.texto || '';
};
window.app.es_reproducirAudio = function(url, title) {
  const audio = document.getElementById('es-audio');
  if (audio) { audio.src = url; audio.play().catch(() => {}); }
  toast('Reproduciendo: ' + title, 'info');
};
window.app.es_reproducirVideo = function(url, title) {
  const video = document.getElementById('es-video');
  if (video) { video.src = url; video.play().catch(() => {}); }
  toast('Reproduciendo video: ' + title, 'info');
};
window.app.es_leerVoz = function(texto) {
  if (!('speechSynthesis' in window)) { toast('Voz no disponible', 'error'); return; }
  window.speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(texto);
  u.lang = 'es-ES';
  window.speechSynthesis.speak(u);
  toast('Leyendo en voz alta...', 'info');
};
window.app.es_toggleFav = function(numero) {
  const l = escuelaSabaticaController.lecciones.find(x => x.numero == numero);
  if (!l) return;
  const btn = document.getElementById('es-btn-fav');
  const on = !btn.classList.contains('activo');
  btn.classList.toggle('activo', on);
  escuelaSabaticaController.guardarHighlight(numero, l.titulo, on ? '#ffff00' : null);
  toast(on ? 'Agregado a favoritos' : 'Quitado de favoritos', on ? 'success' : 'info');
};
// =========================================================================
//   CONTROLADOR ESCUELA SABÁTICA
// =========================================================================
class EscuelaSabaticaController {
  constructor() {
    this.trimestres = [];
    this.trimestreActual = null;
    this.lecciones = [];
    this.leccionActual = null;
    this.diaActual = new Date().getDay();
  }
  async init() {
    try {
      const res = await fetch('/api/v1/escuela-sabatica/quarterlies', { headers: { 'Accept': 'application/json' } });
      if (!res.ok) throw new Error('Error cargando trimestres: ' + res.status);
      const data = await res.json();
      this.trimestres = data.trimestres || [];
      this.seleccionarTrimestreActual();
    } catch (e) { console.warn('No se pudo cargar Escuela Sabática:', e.message); throw e; }
  }
  seleccionarTrimestreActual() {
    const hoy = new Date();
    for (const t of this.trimestres) {
      const start = new Date(t.start_date), end = new Date(t.end_date);
      if (hoy >= start && hoy <= end) { this.trimestreActual = t; break; }
    }
    if (!this.trimestreActual && this.trimestres.length > 0) this.trimestreActual = this.trimestres[0];
  }
  async cargarTrimestre(id) {
    try {
      const res = await fetch(`/api/v1/escuela-sabatica/quarterlies/${id}`, { headers: { 'Accept': 'application/json' } });
      if (!res.ok) throw new Error('Error cargando trimestre: ' + res.status);
      const data = await res.json();
      this.trimestreActual = data.trimestre;
      this.lecciones = data.trimestre.lessons || [];
      return this.trimestreActual;
    } catch (e) { console.warn('No se pudo cargar el trimestre:', e.message); throw e; }
  }
  obtenerLeccionDelDia() {
    if (!this.lecciones || this.lecciones.length === 0) return null;
    const dias = ['domingo','lunes','martes','miercoles','jueves','viernes','sabado'];
    const diaHoy = dias[this.diaActual];
    for (const l of this.lecciones) { if (l.dia && l.dia.toLowerCase() === diaHoy) return l; }
    return this.lecciones[0] || null;
  }
  async obtenerLeccion(numero) {
    if (!this.lecciones) return null;
    return this.lecciones.find(l => l.numero == numero) || null;
  }
  async guardarHighlight(leccionId, texto, color) {
    const key = 'es_' + leccionId + '_highlight';
    try { await idbSet(key, { leccionId, texto, color, fecha: new Date().toISOString(), moduloId: 'escuela-sabatica' }); } catch (e) { console.warn('No se pudo guardar highlight:', e.message); }
  }
  async obtenerHighlight(leccionId) {
    try { return await idbGet('es_' + leccionId + '_highlight'); } catch (e) { return null; }
  }
  getRecursoUrl(tipo, id) {
    return 'https://pub-ad6aa7c3314b4a6782e0904b31955ea6.r2.dev/archivos-fe360/contenido/escuela-sabatica/' + tipo + '/' + id;
  }
}
const escuelaSabaticaController = new EscuelaSabaticaController();


if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
else init();
}

