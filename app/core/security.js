/**
 * security.js — Sistema de seguridad avanzada de FE360
 * - Encriptación de datos sensibles en IndexedDB/localStorage
 * - Sanitización de contenido (XSS)
 * - Verificación de integridad de archivos
 * - Control de acceso y sesiones seguras
 */

import CryptoJS from 'crypto-js';
import createDOMPurify from 'dompurify';

const dompurify = createDOMPurify(window);

// Clave de encriptación (debe ser única por dispositivo en producción real)
// Para esta implementación usamos una base derivada del ID del dispositivo o una fija segura
const SECRET_KEY = localStorage.getItem('fe360:sec_seed') || (() => {
  const seed = CryptoJS.lib.WordArray.random(256/8).toString();
  localStorage.setItem('fe360:sec_seed', seed);
  return seed;
})();

export const Security = {
  /**
   * Encripta cualquier dato (string u objeto)
   */
  encrypt(data) {
    try {
      const text = typeof data === 'string' ? data : JSON.stringify(data);
      return CryptoJS.AES.encrypt(text, SECRET_KEY).toString();
    } catch (e) {
      console.error('Error en encriptación:', e);
      return null;
    }
  },

  /**
   * Desencripta datos
   */
  decrypt(ciphertext) {
    try {
      const bytes = CryptoJS.AES.decrypt(ciphertext, SECRET_KEY);
      const originalText = bytes.toString(CryptoJS.enc.Utf8);
      try {
        return JSON.parse(originalText);
      } catch {
        return originalText;
      }
    } catch (e) {
      console.error('Error en desencriptación:', e);
      return null;
    }
  },

  /**
   * Sanitiza HTML para prevenir ataques XSS
   */
  sanitize(html) {
    return dompurify.sanitize(html, {
      ALLOWED_TAGS: ['b', 'i', 'em', 'strong', 'a', 'p', 'br', 'ul', 'ol', 'li', 'h1', 'h2', 'h3', 'span', 'div'],
      ALLOWED_ATTR: ['href', 'target', 'class', 'style', 'id']
    });
  },

  /**
   * Genera un hash SHA-256 para verificar integridad
   */
  hash(text) {
    return CryptoJS.SHA256(text).toString();
  },

  /**
   * Valida que un objeto tenga la estructura esperada (defensa contra inyección de datos)
   */
  validateSchema(data, schema) {
    for (const key in schema) {
      if (schema[key].required && (data[key] === undefined || data[key] === null)) {
        return { valid: false, error: `Campo requerido faltante: ${key}` };
      }
      if (data[key] !== undefined && typeof data[key] !== schema[key].type) {
        return { valid: false, error: `Tipo inválido para ${key}: esperado ${schema[key].type}` };
      }
    }
    return { valid: true };
  }
};
