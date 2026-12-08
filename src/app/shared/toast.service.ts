/**
 * toast.service
 * Messages courts en haut de la carte.
 */
import { st } from '../core/state.js';
import { $ } from '../core/utils/dom.util.js';

export function toast(m) {
  const t = $('#toast');
  t.textContent = m;
  t.classList.add('show');
  clearTimeout(st.tT);
  st.tT = setTimeout(() => t.classList.remove('show'), 2600);
}
