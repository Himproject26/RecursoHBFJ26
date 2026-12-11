/**
 * theme.js — Sistema de temas de FE360
 * Gestiona temas claro/oscuro y preferencias de visualización.
 */

const THEMES = {
  light: 'light',
  dark: 'dark',
};

class ThemeManager {
  constructor() {
    this.currentTheme = this._loadTheme();
    this._applyTheme();
  }

  _loadTheme() {
    const saved = localStorage.getItem('fe360:theme');
    if (saved) return saved;
    return window.matchMedia('(prefers-color-scheme: dark)').matches
      ? THEMES.dark
      : THEMES.light;
  }

  _applyTheme() {
    document.documentElement.setAttribute('data-theme', this.currentTheme);
    localStorage.setItem('fe360:theme', this.currentTheme);
  }

  getTheme() {
    return this.currentTheme;
  }

  setTheme(theme) {
    if (!Object.values(THEMES).includes(theme)) {
      throw new Error(`Tema no válido: ${theme}`);
    }
    this.currentTheme = theme;
    this._applyTheme();
  }

  toggle() {
    this.setTheme(this.currentTheme === THEMES.light ? THEMES.dark : THEMES.light);
  }
}

export const theme = new ThemeManager();
export { THEMES };