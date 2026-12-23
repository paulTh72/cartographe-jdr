/**
 * pinch-gesture
 * Zoom à deux doigts. Le premier doigt posé a déjà commencé un geste avec l'outil actif : quand le deuxième
 * arrive, on annule ce geste s'il vient de commencer (on voulait zoomer), ou on le termine proprement, puis on zoome.
 */
import { appState } from '../../../core/state.js';
import type { PointerGesture, PointerGestureType } from '../../../models/pointer-gesture.model.js';
import { restoreFromHistory, updateUndoButtons } from '../../../services/history.service.js';
import { requestMapRedraw, requestViewRedraw } from '../../../services/scene.service.js';
import { clampZoom } from '../../../services/view.service.js';
import { finishBrushStroke, finishItemMove } from './finish-gesture.js';
import { activePointers } from './pointers.js';
import { finishShapePointGesture } from './shape-gesture.js';

/** Deuxième doigt posé avant ce délai (ms) : le premier ne voulait pas peindre, son coup de pinceau est effacé. */
const ACCIDENTAL_STROKE_MS = 300;

/** Gestes qui changent la carte dès que le doigt se pose, avec une étape d'annulation déjà enregistrée. */
const BRUSH_GESTURES: PointerGestureType[] = ['paint', 'shapebrush', 'erase', 'deco', 'realm', 'fog', 'pathsmooth'];

/** Deuxième doigt posé : règle le geste du premier doigt, puis commence le zoom. */
export function startPinch() {
  if (appState.pointerGesture) settleFirstFingerGesture(appState.pointerGesture);
  const [a, b] = [...activePointers.values()];
  appState.pointerGesture = {
    type: 'pinch',
    d: Math.hypot(a.x - b.x, a.y - b.y) || 1,
    mx: (a.x + b.x) / 2,
    my: (a.y + b.y) / 2,
    v: { ...appState.viewport },
  };
}

/** Annule le geste du premier doigt s'il est accidentel, sinon le termine comme si le doigt se levait. */
function settleFirstFingerGesture(gesture: PointerGesture) {
  if (BRUSH_GESTURES.includes(gesture.type)) {
    const isAccidental = performance.now() - gesture.startedAt < ACCIDENTAL_STROKE_MS;
    if (gesture.hit && isAccidental) {
      restoreFromHistory(appState.undoStack.pop());
      updateUndoButtons();
    } else finishBrushStroke(gesture);
    // pendant un coup de pinceau, seule la partie peinte était redessinée
    requestMapRedraw();
  } else if (gesture.type === 'move' || gesture.type === 'gmove') finishItemMove(gesture);
  else if (gesture.type === 'shapepoint') finishShapePointGesture(gesture);
}

/** Zoom à deux doigts : le point de la carte sous le milieu des doigts reste sous les doigts. */
export function updatePinch(gesture: PointerGesture) {
  if (activePointers.size < 2) return;
  const [a, b] = [...activePointers.values()],
    distance = Math.hypot(a.x - b.x, a.y - b.y),
    middleX = (a.x + b.x) / 2,
    middleY = (a.y + b.y) / 2,
    scale = clampZoom((gesture.v.s * distance) / gesture.d),
    worldX = (gesture.mx - gesture.v.x) / gesture.v.s,
    worldY = (gesture.my - gesture.v.y) / gesture.v.s;
  appState.viewport.s = scale;
  appState.viewport.x = middleX - worldX * scale;
  appState.viewport.y = middleY - worldY * scale;
  requestViewRedraw();
}
