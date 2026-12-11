/* himnario-controller.js — Controlador real del módulo Himnario */
import { getAll } from '../core/storage.js';
import { api } from '../core/api.js';

const state = {
  himnos: [],
  filtroTipo: 'todos',
  busqueda: '',
  himnoSeleccionado: null
};

export const HimnarioController = {
  async init() {
    try {
      const datos = await getAll('contenido_modulo');
      state.himnos = datos.filter(d => d.moduloId === 'himnario');
      if (state.himnos.length === 0) {
        // Cargar desde JSON si no hay en IndexedDB
        const resp = await fetch('data/himnario.json');
        const json = await resp.json();
        state.himnos = json.himnos || [];
      }
    } catch (e) {
      console.error('Error cargando himnario:', e);
      state.himnos = [];
    }
  },

  render(container) {
    container.innerHTML = `
      <div class="himnario-view">
        <div class="search-bar">
          <div class="search-container">
            <span class="search-icon">🔍</span>
            <input type="text" id="himnario-search" placeholder="Buscar himno por número o título...">
          </div>
          <div class="tipo-selector">
            <button class="tipo-btn active" data-tipo="todos">Todos</button>
            <button class="tipo-btn" data-tipo="cantado">Cantado</button>
            <button class="tipo-btn" data-tipo="instrumental">Instrumental</button>
          </div>
        </div>
        <div class="content-list" id="himnario-lista"></div>
      </div>
    `;

    this._setupListeners();
    this._renderLista();
  },

  _setupListeners() {
    const search = document.getElementById('himnario-search');
    const tipos = document.querySelectorAll('.tipo-btn');

    search.addEventListener('input', (e) => {
      state.busqueda = e.target.value.toLowerCase();
      this._renderLista();
    });

    tipos.forEach(btn => {
      btn.addEventListener('click', () => {
        tipos.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        state.filtroTipo = btn.getAttribute('data-tipo');
        this._renderLista();
      });
    });
  },

  _renderLista() {
    const lista = document.getElementById('himnario-lista');
    if (!lista) return;

    const filtrados = state.himnos.filter(h => {
      const coincideTexto = h.titulo.toLowerCase().includes(state.busqueda) ||
                           (h.autor && h.autor.toLowerCase().includes(state.busqueda)) ||
                           String(h.numero).includes(state.busqueda);
      const coincideTipo = state.filtroTipo === 'todos' || h.tipo === state.filtroTipo;
      return coincideTexto && coincideTipo;
    });

    lista.innerHTML = filtrados.map(h => `
      <div class="list-item" data-id="${h.id}">
        <div class="list-item-content">
          <h4>${h.numero}. ${h.titulo}</h4>
          <p>${h.autor} • ${h.año} • ${h.tipo}</p>
        </div>
        <span class="list-item-badge">${h.tipo}</span>
      </div>
    `).join('');

    lista.querySelectorAll('.list-item').forEach(item => {
      item.addEventListener('click', () => {
        const id = item.getAttribute('data-id');
        const himno = state.himnos.find(h => h.id === id);
        if (himno) this._mostrarDetalle(himno);
      });
    });
  },

  _mostrarDetalle(himno) {
    state.himnoSeleccionado = himno;
    const detalle = document.getElementById('module-detail');
    const content = document.getElementById('detail-content');
    const container = document.getElementById('app-container');

    const estrofasHtml = himno.estrofas && himno.estrofas.length > 0
      ? himno.estrofas.map(e => `
          <div style="margin-bottom:1.5rem;">
            <div style="font-weight:600; color:var(--primary); margin-bottom:0.5rem;">Estrofa ${e.numero}</div>
            <div style="white-space:pre-wrap; line-height:1.6;">${e.texto}</div>
            ${e.acordes ? `<div style="font-size:0.8rem; color:var(--text-muted); margin-top:0.25rem;">Acordes: ${e.acordes}</div>` : ''}
          </div>
        `).join('')
      : `<p style="color:var(--text-muted);">Sin letra disponible (instrumental)</p>`;

    content.innerHTML = `
      <div class="himno-detail">
        <div class="himno-header">
          <div>
            <span class="himno-number">${himno.numero}</span>
            <h1 class="himno-title">${himno.titulo}</h1>
            <p class="himno-subtitle">${himno.autor} • ${himno.año} • ${himno.tipo}</p>
          </div>
          <div class="header-actions">
            ${himno.audioUrl ? `<button class="btn btn-outline btn-sm" onclick="app.reproducirAudio('${himno.audioUrl}')">🎵 Audio</button>` : ''}
            <button class="btn btn-outline btn-sm" onclick="app.toggleFavoritoHimno('${himno.id}')">★ Favorito</button>
          </div>
        </div>
        <div class="himno-lyrics">${estrofasHtml}</div>
      </div>
    `;

    container.style.display = 'none';
    detalle.style.display = 'flex';
  }
};

window.app = window.app || {};
window.app.reproducirAudio = (url) => {
  const audio = new Audio(url);
  audio.play().catch(e => console.log('Audio blocked:', e));
  window.app.showToast('Reproduciendo audio...', 'info');
};
window.app.toggleFavoritoHimno = async (id) => {
  await window.app.save('favoritos', { id, moduloId: 'himnario', itemId: id, fecha: new Date().toISOString() });
  window.app.showToast('Agregado a favoritos', 'success');
};
