/**
 * view.service
 * Vue : zoom, recentrage, conversions écran ↔ carte.
 */
import { appState } from '../core/state.js';
import { requestMapRedraw, requestViewRedraw } from './scene.service.js';

/** Marge autour de la carte quand on la voit en entier (pixels). */
const FIT_MARGIN_PIXELS = 12;

/** La vue posée par le dernier « Voir toute la carte », pour savoir si l'utilisateur a bougé depuis. */
let fittedView = { x: 0, y: 0, s: 0 };

/** Largeur affichée de la carte au dernier redimensionnement. */
let previousWidth = 0;

/**
 * Le canevas prend la taille de sa place à l'écran. Si la largeur change (téléphone tourné), la carte entière est
 * recadrée, ou le point au centre y reste si l'on avait zoomé. Un simple changement de hauteur (panneau plié) laisse
 * la vue en place, pour que la carte ne glisse pas sous le doigt.
 */
export function resize() {
  const r = appState.canvasContainer.getBoundingClientRect(),
    previousHeight = appState.canvas.height / appState.pixelRatio;
  appState.pixelRatio = Math.min(window.devicePixelRatio || 1, 2.5);
  appState.canvas.width = Math.round(r.width * appState.pixelRatio);
  appState.canvas.height = Math.round(r.height * appState.pixelRatio);
  if (appState.currentMap && previousWidth && r.width && r.width !== previousWidth)
    keepViewAfterRotation(r.width - previousWidth, r.height - previousHeight);
  previousWidth = r.width;
  requestMapRedraw();
}

/** Recadre la carte entière si on la voyait en entier ; sinon garde au centre le point qui y était. */
function keepViewAfterRotation(widthChange: number, heightChange: number) {
  const view = appState.viewport;
  if (view.x === fittedView.x && view.y === fittedView.y && view.s === fittedView.s) {
    fitView();
    return;
  }
  view.x += widthChange / 2;
  view.y += heightChange / 2;
}

export const clampZoom = (s) => Math.max(0.08, Math.min(8, s));

/** Montre toute la carte, au milieu de sa place à l'écran. */
export function fitView() {
  const w = appState.canvas.clientWidth || 600,
    h = appState.canvas.clientHeight || 400,
    Wu = appState.currentMap.w * appState.cellSize,
    Hu = appState.currentMap.h * appState.cellSize,
    s = Math.min((w - 2 * FIT_MARGIN_PIXELS) / Wu, (h - 2 * FIT_MARGIN_PIXELS) / Hu);
  appState.viewport.s = clampZoom(s);
  appState.viewport.x = (w - Wu * appState.viewport.s) / 2;
  appState.viewport.y = (h - Hu * appState.viewport.s) / 2;
  fittedView = { ...appState.viewport };
  requestMapRedraw();
}

export function zoomAt(f, sx, sy) {
  const s = clampZoom(appState.viewport.s * f),
    wx = (sx - appState.viewport.x) / appState.viewport.s,
    wy = (sy - appState.viewport.y) / appState.viewport.s;
  appState.viewport.s = s;
  appState.viewport.x = sx - wx * s;
  appState.viewport.y = sy - wy * s;
  requestViewRedraw();
}

export const toWorld = (x, y) => ({ x: (x - appState.viewport.x) / appState.viewport.s, y: (y - appState.viewport.y) / appState.viewport.s });
