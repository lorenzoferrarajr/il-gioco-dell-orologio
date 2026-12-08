// Impostazioni: chi gioca e voce di Tic (schermata "Chi gioca?"), velocità e suoni (pannello genitori).
import * as voice from './voice.js';
import * as sfx from './sfx.js';
import { setChild } from './lines.js';

export const RATES = [
  { value: 0.8, label: 'Lenta' },
  { value: 0.95, label: 'Normale' },
  { value: 1.1, label: 'Veloce' },
];

// child: 'bimbo' | 'bimba' | null (null = non ancora scelto: al primo avvio si apre "Chi gioca?")
const DEFAULTS = { child: null, voice: 'beatrice', rate: 0.95, sfx: true };

export function loadSettings(store) {
  return store.get('settings', DEFAULTS);
}

export function applySettings(s) {
  voice.configure({ voice: s.voice, rate: s.rate });
  setChild(s.child);
  sfx.setEnabled(s.sfx);
}

export function saveSettings(store, s) {
  store.set('settings', s);
  applySettings(s);
}
