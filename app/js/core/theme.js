/* theme.js — Gestión de tema claro/oscuro */
export class ThemeManager {
  constructor() {
    this.theme = localStorage.getItem('fe360:theme') || 'light';
    this.btn = document.getElementById('btn-theme') || document.getElementById('btn-theme-header');
  }
  apply() {
    document.documentElement.setAttribute('data-theme', this.theme);
    if (this.btn) this.btn.textContent = this.theme === 'dark' ? '☀️' : '🌙';
  }
  toggle() {
    this.theme = this.theme === 'light' ? 'dark' : 'light';
    localStorage.setItem('fe360:theme', this.theme);
    this.apply();
  }
  init() {
    this.apply();
    const btns = document.querySelectorAll('#btn-theme, #btn-theme-header');
    btns.forEach(btn => btn.addEventListener('click', () => this.toggle()));
  }
}
