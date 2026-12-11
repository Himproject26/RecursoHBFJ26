/* security.js — Utilidades de seguridad ligera */
export const Security = {
  encrypt(data) { try { return btoa(encodeURIComponent(JSON.stringify(data))); } catch { return null; } },
  decrypt(data) { try { return JSON.parse(decodeURIComponent(atob(data))); } catch { return null; } },
  sanitize(html) {
    const div = document.createElement('div');
    div.textContent = html;
    return div.innerHTML;
  },
  hash(text) {
    let hash = 0;
    for (let i = 0; i < text.length; i++) {
      const char = text.charCodeAt(i);
      hash = ((hash << 5) - hash) + char;
      hash = hash & hash;
    }
    return hash.toString();
  }
};
