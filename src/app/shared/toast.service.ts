/**
 * toast.service
 * Messages courts en haut de la carte.
 */
import { appState } from '../core/state.js';
import { $ } from '../core/utils/dom.util.js';

export function toast(m) {
  const t = $('#toast');
  t.textContent = m;
  t.classList.add('show');
  clearTimeout(appState.toastTimer);
  appState.toastTimer = setTimeout(() => t.classList.remove('show'), 2600);
}
