/**
 * storage.js — Almacenamiento local de FE360
 * IndexedDB (principal) + localStorage (configuración ligera)
 * Funciona completamente offline.
 * CON ENCRIPTACIÓN DE SEGURIDAD.
 */

import { Security } from ./security.js;

const DB_NAME = e360_db;
const DB_VERSION = 1;
const STORES = [
  modulos,
  contenido_modulo,
  avoritos,
  historial,
  progreso,
  configuracion,
  
otas,
];

const SECURE_STORES = [avoritos, historial, progreso, 
otas, configuracion];

let dbInstance = null;

function openDB() {
  return new Promise((resolve, reject) => {
    if (dbInstance) {
      resolve(dbInstance);
      return;
    }
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = (event) => {
      const db = event.target.result;
      STORES.forEach((storeName) => {
        if (!db.objectStoreNames.contains(storeName)) {
          db.createObjectStore(storeName, { keyPath: id, autoIncrement: true });
        }
      });
    };
    request.onsuccess = (event) => {
      dbInstance = event.target.result;
      resolve(dbInstance);
    };
    request.onerror = (event) => {
      reject(new Error(Error abriendo IndexedDB: ));
    };
  });
}

async function save(storeName, data) {
  const db = await openDB();
  let dataToSave = data;
  if (SECURE_STORES.includes(storeName)) {
    const id = data.id;
    const encryptedPayload = Security.encrypt(data);
    dataToSave = { id, payload: encryptedPayload, encrypted: true };
  }
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, eadwrite);
    const store = tx.objectStore(storeName);
    const request = store.put(dataToSave);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function getById(storeName, id) {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, eadonly);
    const store = tx.objectStore(storeName);
    const request = store.get(id);
    request.onsuccess = () => {
      const result = request.result;
      if (result && result.encrypted) {
        resolve(Security.decrypt(result.payload));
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
    const tx = db.transaction(storeName, eadonly);
    const store = tx.objectStore(storeName);
    const request = store.getAll();
    request.onsuccess = () => {
      const results = request.result.map(item => {
        if (item && item.encrypted) {
          return Security.decrypt(item.payload);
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
    const tx = db.transaction(storeName, eadwrite);
    const store = tx.objectStore(storeName);
    const request = store.delete(id);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

const localStorageHelper = {
  set(key, value, encrypt = false) {
    try {
      const val = encrypt ? Security.encrypt(value) : JSON.stringify(value);
      localStorage.setItem(key, val);
    } catch (e) {
      console.warn(No se pudo guardar en localStorage:, e);
    }
  },
  get(key, defaultValue = null, encrypted = false) {
    try {
      const raw = localStorage.getItem(key);
      if (!raw) return defaultValue;
      return encrypted ? Security.decrypt(raw) : JSON.parse(raw);
    } catch (e) {
      console.warn(No se pudo leer de localStorage:, e);
      return defaultValue;
    }
  },
  remove(key) {
    try {
      localStorage.removeItem(key);
    } catch (e) {
      console.warn(No se pudo eliminar de localStorage:, e);
    }
  },
};

export { save, getById, getAll, remove, localStorageHelper, openDB, STORES };
