/**
 * fog-gesture
 * Gestes de l'outil Brouillard : frotter au pinceau, entourer une zone, toucher un lieu ou une route. Ils servent dans
 * l'éditeur et, quand le MJ l'a demandé, pendant la présentation.
 */
import { appState } from '../../../core/state.js';
import { round1 } from '../../../core/utils/math.util.js';
import { toolOptions } from '../../../models/editor.model.js';
import type { MapPoint, PointerGesture } from '../../../models/pointer-gesture.model.js';
import { itemAt } from '../../../services/editing/item-picking.service.js';
import {
  liftFogAlongRoad,
  liftFogAlongStroke,
  liftFogInZone,
  roadNear,
} from '../../../services/fog/fog-lifting.service.js';
import { setFogHidden } from '../../../services/fog/fog-visibility.service.js';
import { pushUndo, updateUndoButtons } from '../../../services/history.service.js';
import { requestMapRedraw } from '../../../services/scene.service.js';
import { markMapModified } from '../../../services/storage.service.js';
import { toast } from '../../../shared/toast.service.js';

/** Vrai si l'outil Brouillard se passe au pinceau : son cercle suit alors la souris. */
export const isFogBrushMode = (): boolean => appState.activeTool === 'fog' && toolOptions.fogGesture === 'brush';

/** Fait un changement du brouillard en une étape d'annulation, retirée si rien n'a changé. */
function changeFogWithUndo(change: () => boolean) {
  pushUndo();
  keepFogChange(change());
  requestMapRedraw();
}

/** Enregistre la carte si le brouillard a changé ; sinon retire l'étape d'annulation. */
function keepFogChange(hasChanged: boolean) {
  if (hasChanged) markMapModified();
  else {
    appState.undoStack.pop();
    updateUndoButtons();
  }
}

/**
 * Doigt posé avec l'outil Brouillard. Renvoie false si le geste est un simple toucher (lieu ou route) : glisser
 * déplace alors la vue, et `tapFog` agit quand le doigt se lève.
 */
export function startFogGesture(point: MapPoint): boolean {
  if (!appState.currentMap.fog) {
    toast("Couvrez d'abord la carte de brouillard");
    return false;
  }
  // masqué, on ne verrait pas ce qu'on lève
  setFogHidden(false);
  if (toolOptions.fogGesture === 'zone') {
    appState.pointerGesture = { type: 'fogzone', pts: [[round1(point.x), round1(point.y)]] };
    return true;
  }
  if (toolOptions.fogGesture !== 'brush') return false;
  pushUndo();
  appState.pointerGesture = { type: 'fog', last: point, hit: liftFogAlongStroke(point, point) };
  requestMapRedraw();
  return true;
}

/** Le pinceau glisse jusqu'à `point`. */
export function extendFogStroke(gesture: PointerGesture, point: MapPoint) {
  const hasChanged = liftFogAlongStroke(gesture.last!, point);
  gesture.last = point;
  if (!hasChanged) return;
  gesture.hit = true;
  requestMapRedraw();
}

/** Doigt levé, ou deuxième doigt posé : garde le coup de pinceau, ou lève la zone entourée. */
export function finishFogGesture(gesture: PointerGesture, isCancelled: boolean) {
  if (gesture.type === 'fog') return keepFogChange(!!gesture.hit);
  if (!isCancelled && gesture.pts!.length > 2) changeFogWithUndo(() => liftFogInZone(gesture.pts!));
}

/** Toucher un lieu ou une route : le brouillard se lève autour. */
export function tapFog(point: MapPoint) {
  if (!appState.currentMap.fog) return;
  if (toolOptions.fogGesture === 'road') {
    const road = roadNear(point);
    if (road) changeFogWithUndo(() => liftFogAlongRoad(road));
    else toast('Touchez une route ou un chemin');
    return;
  }
  const place = itemAt(point);
  if (place) changeFogWithUndo(() => liftFogAlongStroke(place, place));
  else toast('Touchez un lieu');
}
