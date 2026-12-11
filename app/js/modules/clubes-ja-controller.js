/* Clubes y JA Controller */
export const ClubesJaController = {
  async init() {
    try {
      const resp = await fetch('data/clubes-ja.json');
      const json = await resp.json();
      this.secciones = json.secciones || [];
    } catch (e) { this.secciones = []; }
  },
  render(container) {
    container.innerHTML = `
      <div class="clubes-ja-view">
        <div class="search-bar">
          <div class="search-container">
            <span class="search-icon">🔍</span>
            <input type="text" id="cj-search" placeholder="Buscar en mundoja.org...">
          </div>
        </div>
        <div class="content-list" id="cj-lista"></div>
      </div>
    `;
    this._renderLista();
  },
  _renderLista() {
    const lista = document.getElementById('cj-lista');
    lista.innerHTML = this.secciones.map(s => `
      <div class="list-item" onclick="app.abrirSeccionCJ('${s.id}')">
        <div class="list-item-content">
          <h4>${s.titulo}</h4>
          <p>Edad: ${s.edad} • Fuente: ${s.fuente || 'mundoja.org'}</p>
        </div>
        <span class="list-item-badge">Clube</span>
      </div>
    `).join('');
  },
  async abrirSeccionCJ(id) {
    const s = this.secciones.find(x => x.id === id);
    if (!s) return;
    const detalle = document.getElementById('module-detail');
    const content = document.getElementById('detail-content');
    const container = document.getElementById('app-container');
    const actividadesHtml = s.actividades && s.actividades.length > 0
      ? `<h4>Actividades:</h4><ul>${s.actividades.map(a => `<li>${a}</li>`).join('')}</ul>` : '';
    const insigniasHtml = s.insignias && s.insignias.length > 0
      ? `<h4>Insignias:</h4><ul>${s.insignias.map(a => `<li>${a}</li>`).join('')}</ul>` : '';
    content.innerHTML = `
      <div class="himno-detail">
        <div class="himno-header">
          <div>
            <span class="himno-number">${s.edad}</span>
            <h1 class="himno-title">${s.titulo}</h1>
            <p class="himno-subtitle">Fuente: ${s.fuente || 'mundoja.org'}</p>
          </div>
          <div class="header-actions">
            <button class="btn btn-outline btn-sm" onclick="app.toggleFavorito('clubes-ja','${s.id}')">★ Favorito</button>
          </div>
        </div>
        <div class="himno-lyrics" style="font-size:1.1rem; line-height:1.8; margin-top:1rem;">${s.descripcion}</div>
        ${actividadesHtml} ${insigniasHtml}
      </div>
    `;
    container.style.display = 'none';
    detalle.style.display = 'flex';
  }
};
window.app.abrirSeccionCJ = (id) => ClubesJaController.abrirSeccionCJ(id);
