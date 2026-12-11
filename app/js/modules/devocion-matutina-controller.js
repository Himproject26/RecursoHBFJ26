/* Devoción Matutina Controller */
export const DevocionMatutinaController = {
  async init() {
    try {
      const resp = await fetch('data/devocion-matutina.json');
      const json = await resp.json();
      this.matinales = json.matinales || [];
      this.categorias = json.categorias || [];
    } catch (e) { this.matinales = []; }
  },
  render(container) {
    const catsHtml = this.categorias.map(c => `
      <button class="tipo-btn ${c.id === 'adultos' ? 'active' : ''}" data-cat="${c.id}">${c.nombre}</button>
    `).join('');
    container.innerHTML = `
      <div class="devocion-matutina-view">
        <div class="tipo-selector">${catsHtml}</div>
        <div class="content-list" id="dm-lista"></div>
      </div>
    `;
    this.catFiltro = 'adultos';
    this._setupListeners();
    this._renderLista();
  },
  _setupListeners() {
    document.querySelectorAll('.tipo-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.tipo-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        this.catFiltro = btn.getAttribute('data-cat');
        this._renderLista();
      });
    });
  },
  _renderLista() {
    const lista = document.getElementById('dm-lista');
    const filtrados = this.matinales.filter(m => m.categoria === this.catFiltro);
    lista.innerHTML = filtrados.map(m => `
      <div class="list-item" onclick="app.abrirMatutina('${m.id}')">
        <div class="list-item-content">
          <h4>${m.titulo}</h4>
          <p>${m.fecha} • ${m.categoria}</p>
        </div>
        <span class="list-item-badge">Devoción</span>
      </div>
    `).join('');
  },
  async abrirMatutina(id) {
    const m = this.matinales.find(x => x.id === id);
    if (!m) return;
    const detalle = document.getElementById('module-detail');
    const content = document.getElementById('detail-content');
    const container = document.getElementById('app-container');
    content.innerHTML = `
      <div class="himno-detail">
        <div class="himno-header">
          <div>
            <span class="himno-number">${m.categoria}</span>
            <h1 class="himno-title">${m.titulo}</h1>
            <p class="himno-subtitle">${m.fecha}</p>
          </div>
          <div class="header-actions">
            <button class="btn btn-outline btn-sm" onclick="app.toggleFavorito('devocion-matutina','${m.id}')">★ Favorito</button>
            <button class="btn btn-outline btn-sm" onclick="app.leerVoz('${m.contenido}')">🔊 Leer en voz alta</button>
          </div>
        </div>
        <div class="himno-lyrics" style="font-size:1.1rem; line-height:1.8; margin-top:1rem;">${m.contenido}</div>
      </div>
    `;
    container.style.display = 'none';
    detalle.style.display = 'flex';
  }
};
window.app.abrirMatutina = (id) => DevocionMatutinaController.abrirMatutina(id);
