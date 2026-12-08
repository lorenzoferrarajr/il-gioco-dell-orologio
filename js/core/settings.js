// Impostazioni scelte dai genitori.
import * as voice from './voice.js';
import * as sfx from './sfx.js';

export const RATES = [
  { value: 0.8, label: 'Lenta' },
  { value: 0.95, label: 'Normale' },
  { value: 1.1, label: 'Veloce' },
];

const DEFAULTS = { voiceName: '', rate: 0.95, sfx: true };

export function loadSettings(store) {
  return store.get('settings', DEFAULTS);
}

export function applySettings(s) {
  voice.configure({ voiceName: s.voiceName, rate: s.rate });
  sfx.setEnabled(s.sfx);
}

export function saveSettings(store, s) {
  store.set('settings', s);
  applySettings(s);
}
