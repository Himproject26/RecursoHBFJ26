/* Calendario Controller */
export const CalendarioController = {
  async init() {
    try {
      const resp = await fetch('data/calendario.json');
      const json = await resp.json();
      this.eventos = json.eventos || [];
    } catch (e) { this.eventos = []; }
  },
  render(container) {
    container.innerHTML = `
      <div class="calendario-view">
        <div class="search-bar">
          <div class="search-container">
            <span class="search-icon">🔍</span>
            <input type="text" id="cal-search" placeholder="Buscar eventos...">
          </div>
        </div>
        <div style="display:flex;gap:0.5rem;margin-bottom:1rem;justify-content:flex-end;">
          <button class="btn btn-primary btn-sm" onclick="app.abrirFormularioEvento()">+ Nuevo Evento</button>
          <button class="btn btn-outline btn-sm" onclick="app.solicitarNotificaciones()">🔔 Activar Alertas</button>
        </div>
        <div class="content-list" id="cal-lista"></div>
        <div class="hidden" id="cal-formulario">
          <div class="card">
            <div class="card-header">
              <h3>Nuevo Evento</h3>
              <button class="btn btn-sm btn-outline" onclick="app.cerrarFormularioEvento()">×</button>
            </div>
            <div class="card-body">
              <div class="form-group"><label>Título</label><input type="text" id="cal-evento-titulo" placeholder="Título del evento"></div>
              <div class="form-group"><label>Fecha y hora</label><input type="datetime-local" id="cal-evento-fecha"></div>
              <div class="form-group"><label>Descripción</label><textarea id="cal-evento-desc" rows="3"></textarea></div>
              <div class="form-group" style="display:flex;align-items:center;gap:0.5rem;font-weight:normal;">
                <input type="checkbox" id="cal-evento-alerta"> Activar alerta
              </div>
              <div class="form-group" style="display:flex;gap:0.5rem;">
                <button class="btn btn-primary" onclick="app.guardarEvento()">Guardar</button>
                <button class="btn btn-outline" onclick="app.cerrarFormularioEvento()">Cancelar</button>
              </div>
            </div>
          </div>
        </div>
      </div>
    `;
    this.busqueda = '';
    this._setupListeners();
    this._renderLista();
  },
  _setupListeners() {
    document.getElementById('cal-search').addEventListener('input', (e) => {
      this.busqueda = e.target.value.toLowerCase();
      this._renderLista();
    });
  },
  _renderLista() {
    const lista = document.getElementById('cal-lista');
    const filtrados = this.eventos.filter(e =>
      e.titulo.toLowerCase().includes(this.busqueda) ||
      e.descripcion.toLowerCase().includes(this.busqueda)
    );
    lista.innerHTML = filtrados.map(e => {
      const fecha = new Date(e.fecha).toLocaleString();
      return `
        <div class="list-item ${e.alerta ? 'evento-card alerta' : ''}">
          <div class="list-item-content">
            <h4>${e.titulo}</h4>
            <p>${fecha}</p>
          </div>
          <span class="list-item-badge">${e.alerta ? 'ALERTA' : 'SIN ALERTA'}</span>
        </div>
      `;
    }).join('');
  },
  async abrirFormularioEvento() {
    document.getElementById('cal-formulario').classList.remove('hidden');
  },
  async cerrarFormularioEvento() {
    document.getElementById('cal-formulario').classList.add('hidden');
  },
  async guardarEvento() {
    const t = document.getElementById('cal-evento-titulo').value;
    const f = document.getElementById('cal-evento-fecha').value;
    const d = document.getElementById('cal-evento-desc').value;
    const a = document.getElementById('cal-evento-alerta').checked;
    if (!t || !f) { window.app.showToast('Título y fecha requeridos', 'error'); return; }
    const nuevoEvento = {
      id: 'cal-' + Date.now(),
      titulo: t,
      fecha: f,
      descripcion: d,
      alerta: a,
      tipo: 'evento'
    };
    this.eventos.push(nuevoEvento);
    await window.app.save('eventos', nuevoEvento);
    this._renderLista();
    this.cerrarFormularioEvento();
    document.getElementById('cal-evento-titulo').value = '';
    document.getElementById('cal-evento-fecha').value = '';
    document.getElementById('cal-evento-desc').value = '';
    document.getElementById('cal-evento-alerta').checked = false;
    window.app.showToast('Evento guardado', 'success');
  },
  async solicitarNotificaciones() {
    if ('Notification' in window) {
      const permiso = await Notification.requestPermission();
      if (permiso === 'granted') {
        window.app.showToast('Notificaciones activadas', 'success');
      }
    }
  }
};
window.app.abrirFormularioEvento = () => CalendarioController.abrirFormularioEvento();
window.app.cerrarFormularioEvento = () => CalendarioController.cerrarFormularioEvento();
window.app.guardarEvento = () => CalendarioController.guardarEvento();
window.app.solicitarNotificaciones = () => CalendarioController.solicitarNotificaciones();
