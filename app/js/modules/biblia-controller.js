/* Biblia Controller */
export const BibliaController = {
  async init() {
    try {
      const resp = await fetch('data/biblia.json');
      const json = await resp.json();
      this.versiculos = json.versiculos || [];
      this.versiones = json.versiones || [];
    } catch (e) { this.versiculos = []; }
  },
  render(container) {
    container.innerHTML = `
      <div class="biblia-view">
        <div class="search-bar">
          <div class="search-container">
            <span class="search-icon">🔍</span>
            <input type="text" id="biblia-search" placeholder="Buscar versículo, palabra o referencia...">
          </div>
        </div>
        <div class="content-list" id="biblia-lista"></div>
      </div>
    `;
    this.busqueda = '';
    this._setupListeners();
    this._renderLista();
  },
  _setupListeners() {
    document.getElementById('biblia-search').addEventListener('input', (e) => {
      this.busqueda = e.target.value.toLowerCase();
      this._renderLista();
    });
  },
  _renderLista() {
    const lista = document.getElementById('biblia-lista');
    const filtrados = this.versiculos.filter(v =>
      v.referencia.toLowerCase().includes(this.busqueda) ||
      v.texto.toLowerCase().includes(this.busqueda) ||
      v.libro.toLowerCase().includes(this.busqueda)
    );
    lista.innerHTML = filtrados.map(v => `
      <div class="list-item" onclick="app.abrirVersiculo('${v.id}')">
        <div class="list-item-content">
          <h4>${v.referencia}</h4>
          <p>${v.libro} ${v.capitulo}:${v.versiculo} • ${v.version}</p>
        </div>
        <span class="list-item-badge">${v.tema}</span>
      </div>
    `).join('');
  },
  async abrirVersiculo(id) {
    const v = this.versiculos.find(x => x.id === id);
    if (!v) return;
    const detalle = document.getElementById('module-detail');
    const content = document.getElementById('detail-content');
    const container = document.getElementById('app-container');
    content.innerHTML = `
      <div class="himno-detail">
        <div class="himno-header">
          <div>
            <span class="himno-number">${v.referencia}</span>
            <h1 class="himno-title">${v.libro} ${v.capitulo}:${v.versiculo}</h1>
            <p class="himno-subtitle">${v.version} • Tema: ${v.tema}</p>
          </div>
          <div class="header-actions">
            <button class="btn btn-outline btn-sm" onclick="app.toggleFavorito('biblia','${v.id}')">★ Favorito</button>
            <button class="btn btn-outline btn-sm" onclick="app.leerVoz('${v.texto}')">🔊 Leer en voz alta</button>
          </div>
        </div>
        <div class="himno-lyrics" style="font-size:1.2rem; line-height:1.8; margin-top:1rem;">${v.texto}</div>
      </div>
    `;
    container.style.display = 'none';
    detalle.style.display = 'flex';
  }
};
window.app.abrirVersiculo = (id) => BibliaController.abrirVersiculo(id);
window.app.toggleFavorito = async (modulo, id) => {
  await window.app.save('favoritos', { id, moduloId: modulo, itemId: id, fecha: new Date().toISOString() });
  window.app.showToast('Agregado a favoritos', 'success');
};
window.app.leerVoz = (texto) => {
  if ('speechSynthesis' in window) {
    const u = new SpeechSynthesisUtterance(texto);
    u.lang = 'es-ES';
    window.speechSynthesis.speak(u);
  }
};
