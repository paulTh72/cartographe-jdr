/**
 * toast.service
 * Messages courts en haut de la carte.
 */
import { state } from '../core/state.js';
import { $ } from '../core/utils/dom.util.js';

export function toast(m) {
  const t = $('#toast');
  t.textContent = m;
  t.classList.add('show');
  clearTimeout(state.toastTimer);
  state.toastTimer = setTimeout(() => t.classList.remove('show'), 2600);
}
