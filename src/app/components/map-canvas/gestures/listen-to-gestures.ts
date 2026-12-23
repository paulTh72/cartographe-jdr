/**
 * listen-to-gestures
 * Branche les gestes sur la carte : doigts et souris (début, glissé, fin), molette pour zoomer.
 */
import { appState } from '../../../core/state.js';
import { requestViewRedraw } from '../../../services/scene.service.js';
import { zoomAt } from '../../../services/view.service.js';
import { finishPointerGesture } from './finish-gesture.js';
import { movePointerGesture } from './move-gesture.js';
import { pointerScreenPos } from './pointers.js';
import { startPointerGesture } from './start-gesture.js';

/** Vitesse du zoom à la molette ; avec Ctrl (pincement sur pavé tactile), le zoom va plus vite. */
const WHEEL_ZOOM_SPEED = 0.0016;
const PINCH_WHEEL_ZOOM_SPEED = 0.01;

/** Branche tous les gestes de la carte sur son canevas. */
export function listenToPointerGestures() {
  const canvas: HTMLCanvasElement = appState.canvas;
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  // toucher la carte quitte le champ texte en cours, pour que les raccourcis clavier remarchent
  canvas.addEventListener('pointerdown', blurFocusedField, true);
  canvas.addEventListener('pointerdown', startPointerGesture);
  canvas.addEventListener('pointermove', movePointerGesture);
  canvas.addEventListener('pointerup', (e) => finishPointerGesture(e, false));
  canvas.addEventListener('pointercancel', (e) => finishPointerGesture(e, true));
  canvas.addEventListener('pointerleave', () => {
    appState.hoverPoint = null;
    requestViewRedraw();
  });
  canvas.addEventListener('wheel', zoomWithWheel, { passive: false });
}

function blurFocusedField() {
  const focused = document.activeElement as HTMLElement | null;
  if (focused && focused !== document.body && focused.blur) focused.blur();
}

/** Molette : zoome autour du curseur. */
function zoomWithWheel(e: WheelEvent) {
  e.preventDefault();
  const screen = pointerScreenPos(e);
  zoomAt(Math.exp(-e.deltaY * (e.ctrlKey ? PINCH_WHEEL_ZOOM_SPEED : WHEEL_ZOOM_SPEED)), screen.x, screen.y);
}
