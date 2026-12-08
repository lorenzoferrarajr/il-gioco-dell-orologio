// Salvataggio locale (progressi, impostazioni).
const PREFIX = 'orologio:';

export const store = {
  get(key, defaults = {}) {
    try {
      const raw = localStorage.getItem(PREFIX + key);
      return raw ? { ...defaults, ...JSON.parse(raw) } : { ...defaults };
    } catch {
      return { ...defaults };
    }
  },
  set(key, value) {
    try { localStorage.setItem(PREFIX + key, JSON.stringify(value)); } catch { /* storage pieno o privato */ }
  },
};
