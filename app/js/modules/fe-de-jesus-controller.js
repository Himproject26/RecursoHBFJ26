/* Fe de Jesús Controller */
export const FeDeJesusController = {
  async init() {
    try {
      const resp = await fetch('data/fe-de-jesus.json');
      const json = await resp.json();
      this.lecciones = json.lecciones || [];
    } catch (e) { this.lecciones = []; }
  },
  render(container) {
    container.innerHTML = `
      <div class="fe-de-jesus-view">
        <div class="search-bar">
          <div class="search-container">
            <span class="search-icon">🔍</span>
            <input type="text" id="fj-search" placeholder="Buscar lección o texto bíblico...">
          </div>
        </div>
        <div class="content-list" id="fj-lista"></div>
      </div>
    `;
    this.busqueda = '';
    this._setupListeners();
    this._renderLista();
  },
  _setupListeners() {
    document.getElementById('fj-search').addEventListener('input', (e) => {
      this.busqueda = e.target.value.toLowerCase();
      this._renderLista();
    });
  },
  _renderLista() {
    const lista = document.getElementById('fj-lista');
    const filtrados = this.lecciones.filter(l =>
      l.titulo.toLowerCase().includes(this.busqueda) ||
      l.contenido.toLowerCase().includes(this.busqueda)
    );
    lista.innerHTML = filtrados.map(l => `
      <div class="list-item" onclick="app.abrirLeccionFJ('${l.id}')">
        <div class="list-item-content">
          <h4>${l.titulo}</h4>
          <p>Avance: ${l.avance}% • Versículo: ${l.versiculoClave}</p>
        </div>
        <span class="list-item-badge">${l.palomar ? '✔ Completado' : 'Pendiente'}</span>
      </div>
    `).join('');
  },
  async abrirLeccionFJ(id) {
    const l = this.lecciones.find(x => x.id === id);
    if (!l) return;
    const detalle = document.getElementById('module-detail');
    const content = document.getElementById('detail-content');
    const container = document.getElementById('app-container');
    const preguntasHtml = l.preguntas && l.preguntas.length > 0
      ? l.preguntas.map(p => `<li style="margin:0.25rem 0;">❓ ${p}</li>`).join('')
      : '';
    content.innerHTML = `
      <div class="himno-detail">
        <div class="himno-header">
          <div>
            <span class="himno-number">${l.avance}%</span>
            <h1 class="himno-title">${l.titulo}</h1>
            <p class="himno-subtitle">Versículo: ${l.versiculoClave}</p>
          </div>
          <div class="header-actions">
            <button class="btn btn-outline btn-sm" onclick="app.marcarCompletadoFJ('${l.id}')">${l.palomar ? 'Desmarcar' : '✔ Completar'}</button>
            <button class="btn btn-outline btn-sm" onclick="app.toggleFavorito('fe-de-jesus','${l.id}')">★ Favorito</button>
          </div>
        </div>
        <div class="himno-lyrics" style="font-size:1.1rem; line-height:1.8; margin-top:1rem;">${l.contenido}</div>
        ${preguntasHtml ? `<div style="margin-top:1.5rem;"><h4>Preguntas de reflexión:</h4><ul>${preguntasHtml}</ul></div>` : ''}
        <div style="margin-top:1rem;">
          <label style="font-weight:600;">Mi resolución:</label><br>
          <textarea id="resolucion-fj" rows="3" placeholder="Escribe tu resolución personal..." style="width:100%; padding:0.5rem; border:1px solid var(--border); border-radius:0.5rem;"></textarea>
          <button class="btn btn-primary btn-sm" style="margin-top:0.5rem;" onclick="app.guardarResolucionFJ('${l.id}')">Guardar Resolución</button>
        </div>
      </div>
    `;
    container.style.display = 'none';
    detalle.style.display = 'flex';
  }
};
window.app.abrirLeccionFJ = (id) => FeDeJesusController.abrirLeccionFJ(id);
window.app.marcarCompletadoFJ = (id) => {
  const l = FeDeJesusController.lecciones.find(x => x.id === id);
  if (l) {
    l.palomar = !l.palomar;
    l.avance = l.palomar ? 100 : 0;
    FeDeJesusController._renderLista();
    window.app.showToast(l.palomar ? 'Lección completada' : 'Lección desmarcada', 'success');
  }
};
window.app.guardarResolucionFJ = (id) => {
  const texto = document.getElementById('resolucion-fj')?.value || '';
  if (texto) {
    window.app.save('notas', { id: 'resolucion-' + id, moduloId: 'fe-de-jesus', referencia: id, contenido: texto, fecha: new Date().toISOString() });
    window.app.showToast('Resolución guardada', 'success');
  }
};
