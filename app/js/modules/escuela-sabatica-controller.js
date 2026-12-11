/* Escuela Sabática Controller */
export const EscuelaSabaticaController = {
  async init() {
    try {
      const resp = await fetch('data/escuela-sabatica.json');
      const json = await resp.json();
      this.lecciones = json.lecciones || [];
    } catch (e) { this.lecciones = []; }
  },
  render(container) {
    container.innerHTML = `
      <div class="escuela-sabatica-view">
        <div class="search-bar">
          <div class="search-container">
            <span class="search-icon">🔍</span>
            <input type="text" id="ss-search" placeholder="Buscar lección, tema o versículo...">
          </div>
        </div>
        <div class="content-list" id="ss-lista"></div>
      </div>
    `;
    this.busqueda = '';
    this._setupListeners();
    this._renderLista();
  },
  _setupListeners() {
    document.getElementById('ss-search').addEventListener('input', (e) => {
      this.busqueda = e.target.value.toLowerCase();
      this._renderLista();
    });
  },
  _renderLista() {
    const lista = document.getElementById('ss-lista');
    const filtrados = this.lecciones.filter(l =>
      l.titulo.toLowerCase().includes(this.busqueda) ||
      l.contenido.toLowerCase().includes(this.busqueda) ||
      l.versiculoClave.toLowerCase().includes(this.busqueda)
    );
    lista.innerHTML = filtrados.map(l => `
      <div class="list-item" onclick="app.abrirLeccionSS('${l.id}')">
        <div class="list-item-content">
          <h4>${l.titulo}</h4>
          <p>${l.dia} • Semana ${l.semana} • Versículo: ${l.versiculoClave}</p>
        </div>
        <span class="list-item-badge">Lección</span>
      </div>
    `).join('');
  },
  async abrirLeccionSS(id) {
    const l = this.lecciones.find(x => x.id === id);
    if (!l) return;
    const detalle = document.getElementById('module-detail');
    const content = document.getElementById('detail-content');
    const container = document.getElementById('app-container');
    const puntosHtml = l.puntosClave && l.puntosClave.length > 0
      ? l.puntosClave.map(p => `<li style="margin:0.25rem 0;">${p}</li>`).join('')
      : '';
    content.innerHTML = `
      <div class="himno-detail">
        <div class="himno-header">
          <div>
            <span class="himno-number">Lección ${l.semana}</span>
            <h1 class="himno-title">${l.titulo}</h1>
            <p class="himno-subtitle">${l.dia} • Versículo clave: ${l.versiculoClave}</p>
          </div>
          <div class="header-actions">
            ${l.audioUrl ? `<button class="btn btn-outline btn-sm" onclick="app.reproducirAudio('${l.audioUrl}')">🎵 Audio</button>` : ''}
            <button class="btn btn-outline btn-sm" onclick="app.toggleFavorito('escuela-sabatica','${l.id}')">★ Favorito</button>
          </div>
        </div>
        <div style="margin-top:1rem; line-height:1.8; font-size:1.05rem;">${l.contenido}</div>
        ${puntosHtml ? `<div style="margin-top:1.5rem;"><h4>Puntos clave:</h4><ul>${puntosHtml}</ul></div>` : ''}
      </div>
    `;
    container.style.display = 'none';
    detalle.style.display = 'flex';
  }
};
window.app.abrirLeccionSS = (id) => EscuelaSabaticaController.abrirLeccionSS(id);
