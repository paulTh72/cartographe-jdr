/**
 * names.service
 * Générateur de noms.
 */
import { appState } from '../core/state.js';
import { pickRandom } from '../core/utils/math.util.js';
import { CULTURES, DEFAULT_SYLLABLES } from '../models/culture.model.js';

export function cultureName(n?) {
  const C = CULTURES[appState.nameCulture] || CULTURES.generique;
  if (!C.x.length) {
    let s = '';
    for (let i = 0; i < (n || 2); i++) s += pickRandom(C.s || DEFAULT_SYLLABLES);
    return s[0].toUpperCase() + s.slice(1);
  }
  let s = pickRandom(C.s);
  if (Math.random() < 0.5) s += pickRandom(C.s);
  if (Math.random() < 0.65 || s.length < 4) s += pickRandom(C.x);
  s = s.replace(/(.)\1\1/g, '$1$1');
  return s[0].toUpperCase() + s.slice(1);
}

export const randomName = (n = 2) => cultureName(n);

export const nameWithDe = (n) => (/^[aeiouyh]/i.test(n) ? "d'" + n : 'de ' + n);
