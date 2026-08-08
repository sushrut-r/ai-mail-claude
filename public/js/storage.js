'use strict';

/* ============================================
   STORAGE MODULE — Safe localStorage Wrapper
   ============================================ */
const Storage = (() => {
  const PREFIX = 'aia_';

  const get = (key, fallback = null) => {
    try {
      const raw = localStorage.getItem(PREFIX + key);
      if (raw === null) return fallback;
      return JSON.parse(raw);
    } catch {
      return fallback;
    }
  };

  const set = (key, value) => {
    try {
      localStorage.setItem(PREFIX + key, JSON.stringify(value));
      return true;
    } catch {
      return false;
    }
  };

  const remove = (key) => {
    try {
      localStorage.removeItem(PREFIX + key);
    } catch {}
  };

  const clear = () => {
    try {
      Object.keys(localStorage)
        .filter(k => k.startsWith(PREFIX))
        .forEach(k => localStorage.removeItem(k));
    } catch {}
  };

  const exists = (key) => {
    try {
      return localStorage.getItem(PREFIX + key) !== null;
    } catch {
      return false;
    }
  };

  return { get, set, remove, clear, exists };
})();

window.Storage = Storage;
