/**
 * toast.service
 * Messages courts en haut de la carte.
 */
import { appState } from '../core/state.js';
import { $ } from '../core/utils/dom.util.js';
import { holdUntilLoaded, isLoadingScreenShown } from './loading-screen.service.js';

/** Montre un message court. Pendant un chargement, il attend que la carte soit visible : il annonce ce qu'on y voit. */
export function toast(m: string) {
  if (isLoadingScreenShown()) {
    holdUntilLoaded(() => toast(m));
    return;
  }
  const t = $('#toast');
  t.textContent = m;
  t.classList.add('show');
  clearTimeout(appState.toastTimer);
  appState.toastTimer = setTimeout(() => t.classList.remove('show'), 2600);
}
