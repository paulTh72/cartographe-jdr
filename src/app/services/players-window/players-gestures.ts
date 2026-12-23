/**
 * players-gestures
 * Déplacer et zoomer la carte dans la fenêtre des joueurs, sans toucher à la vue du MJ.
 */
import { clampZoom } from '../view.service.js';
import type { PlayersView } from './players-view.js';

/** Zoom par pixel de molette. */
const WHEEL_ZOOM_SPEED = 0.0015;

/** Zoome autour du point (x, y) de la fenêtre. */
function zoomPlayersView(view: PlayersView, factor: number, x: number, y: number) {
  const { viewport } = view,
    scale = clampZoom(viewport.s * factor),
    growth = scale / viewport.s;
  view.viewport = { x: x - (x - viewport.x) * growth, y: y - (y - viewport.y) * growth, s: scale };
}

/** Branche la molette et le glisser ; `canMove` dit si la carte montrée peut encore être redessinée. */
export function listenToPlayersGestures(view: PlayersView, canMove: () => boolean, redraw: () => void) {
  const { canvas } = view;
  canvas.addEventListener(
    'wheel',
    (event) => {
      event.preventDefault();
      if (!canMove()) return;
      zoomPlayersView(view, Math.exp(-event.deltaY * WHEEL_ZOOM_SPEED), event.clientX, event.clientY);
      view.isWholeMapShown = false;
      redraw();
    },
    { passive: false },
  );
  let last = { x: 0, y: 0 };
  canvas.addEventListener('pointerdown', (event) => {
    if (!event.isPrimary) return;
    canvas.setPointerCapture(event.pointerId);
    last = { x: event.clientX, y: event.clientY };
  });
  canvas.addEventListener('pointermove', (event) => {
    if (!canvas.hasPointerCapture(event.pointerId) || !canMove()) return;
    view.viewport.x += event.clientX - last.x;
    view.viewport.y += event.clientY - last.y;
    last = { x: event.clientX, y: event.clientY };
    view.isWholeMapShown = false;
    redraw();
  });
}
