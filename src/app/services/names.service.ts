/**
 * names.service
 * Générateur de noms.
 */
import { st } from '../core/state.js';
import { pick } from '../core/utils/math.util.js';
import { CULT, SY } from '../models/culture.model.js';

export function cname(n?) {
  const C = CULT[st.CUL] || CULT.generique;
  if (!C.x.length) {
    let s = '';
    for (let i = 0; i < (n || 2); i++) s += pick(C.s || SY);
    return s[0].toUpperCase() + s.slice(1);
  }
  let s = pick(C.s);
  if (Math.random() < 0.5) s += pick(C.s);
  if (Math.random() < 0.65 || s.length < 4) s += pick(C.x);
  s = s.replace(/(.)\1\1/g, '$1$1');
  return s[0].toUpperCase() + s.slice(1);
}

export const nm = (n = 2) => cname(n);

export const de = (n) => (/^[aeiouyh]/i.test(n) ? "d'" + n : 'de ' + n);
