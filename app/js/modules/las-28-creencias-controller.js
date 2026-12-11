/* Las 28 Creencias Controller */
export const Las28CreenciasController = {
  async init() {
    try {
      const resp = await fetch('data/las-28-creencias.json');
      const json = await resp.json();
      this.creencias = json.creencias || [];
    } catch (e) { this.creencias = []; }
  },
  render(container) {
    container.innerHTML = `
      <div class="las-28-creencias-view">
        <div class="search-bar">
          <div class="search-container">
            <span class="search-icon">🔍</span>
            <input type="text" id="lc-search" placeholder="Buscar por palabra, frase o título...">
          </div>
        </div>
        <div class="content-grid" id="lc-grid"></div>
      </div>
    `;
    this.busqueda = '';
    this._setupListeners();
    this._renderLista();
  },
  _setupListeners() {
    document.getElementById('lc-search').addEventListener('input', (e) => {
      this.busqueda = e.target.value.toLowerCase();
      this._renderLista();
    });
  },
  _renderLista() {
    const grid = document.getElementById('lc-grid');
    const filtrados = this.creencias.filter(c =>
      c.titulo.toLowerCase().includes(this.busqueda) ||
      c.contenido.toLowerCase().includes(this.busqueda) ||
      String(c.numero).includes(this.busqueda)
    );
    grid.innerHTML = filtrados.map(c => `
      <div class="module-card" onclick="app.abrirCreencia('${c.id}')">
        <div class="module-icon">${c.icono || '📜'}</div>
        <h3>${c.numero}. ${c.titulo}</h3>
        <p>${c.categoria}</p>
      </div>
    `).join('');
  },
  async abrirCreencia(id) {
    const c = this.creencias.find(x => x.id === id);
    if (!c) return;
    const detalle = document.getElementById('module-detail');
    const content = document.getElementById('detail-content');
    const container = document.getElementById('app-container');
    content.innerHTML = `
      <div class="himno-detail">
        <div class="himno-header">
          <div>
            <span class="himno-number">${c.numero}</span>
            <h1 class="himno-title">${c.titulo}</h1>
            <p class="himno-subtitle">Categoría: ${c.categoria}</p>
          </div>
          <div class="header-actions">
            <button class="btn btn-outline btn-sm" onclick="app.toggleFavorito('las-28-creencias','${c.id}')">★ Favorito</button>
            <button class="btn btn-outline btn-sm" onclick="app.leerVoz('${c.contenido}')">🔊 Leer en voz alta</button>
          </div>
        </div>
        <div class="himno-lyrics" style="font-size:1.1rem; line-height:1.8; margin-top:1rem;">${c.contenido}</div>
      </div>
    `;
    container.style.display = 'none';
    detalle.style.display = 'flex';
  }
};
window.app.abrirCreencia = (id) => Las28CreenciasController.abrirCreencia(id);
