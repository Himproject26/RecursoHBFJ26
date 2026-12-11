/* storage.js — Almacenamiento local IndexedDB + localStorage */
const DB_NAME = 'fe360_db';
const DB_VERSION = 1;
const STORES = ['modulos','contenido_modulo','favoritos','historial','progreso','configuracion','notas'];
const SECURE_STORES = ['favoritos','historial','progreso','notas','configuracion'];
let dbInstance = null;
function openDB() {
  return new Promise((resolve, reject) => {
    if (dbInstance) { resolve(dbInstance); return; }
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = (event) => {
      const db = event.target.result;
      STORES.forEach((storeName) => {
        if (!db.objectStoreNames.contains(storeName)) {
          db.createObjectStore(storeName, { keyPath: 'id', autoIncrement: true });
        }
      });
    };
    request.onsuccess = (event) => { dbInstance = event.target.result; resolve(dbInstance); };
    request.onerror = (event) => reject(new Error(`Error abriendo IndexedDB: ${event.target.error}`));
  });
}
async function save(storeName, data) {
  const db = await openDB();
  let dataToSave = data;
  if (SECURE_STORES.includes(storeName)) {
    const id = data.id;
    const encryptedPayload = btoa(JSON.stringify(data));
    dataToSave = { id, payload: encryptedPayload, encrypted: true };
  }
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readwrite');
    const store = tx.objectStore(storeName);
    const request = store.put(dataToSave);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}
async function getById(storeName, id) {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readonly');
    const store = tx.objectStore(storeName);
    const request = store.get(id);
    request.onsuccess = () => {
      const result = request.result;
      if (result && result.encrypted) {
        resolve(JSON.parse(atob(result.payload)));
      } else {
        resolve(result);
      }
    };
    request.onerror = () => reject(request.error);
  });
}
async function getAll(storeName) {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readonly');
    const store = tx.objectStore(storeName);
    const request = store.getAll();
    request.onsuccess = () => {
      const results = request.result.map(item => {
        if (item && item.encrypted) {
          return JSON.parse(atob(item.payload));
        }
        return item;
      });
      resolve(results);
    };
    request.onerror = () => reject(request.error);
  });
}
async function remove(storeName, id) {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readwrite');
    const store = tx.objectStore(storeName);
    const request = store.delete(id);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}
const localStorageHelper = {
  set(key, value) { try { localStorage.setItem(key, JSON.stringify(value)); } catch(e) { console.warn('localStorage set error:', e); } },
  get(key, defaultValue = null) { try { const raw = localStorage.getItem(key); return raw ? JSON.parse(raw) : defaultValue; } catch(e) { console.warn('localStorage get error:', e); return defaultValue; } },
  remove(key) { try { localStorage.removeItem(key); } catch(e) { console.warn('localStorage remove error:', e); } },
};
export { save, getById, getAll, remove, localStorageHelper, openDB, STORES };
