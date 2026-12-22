/**
 * realm-wire-gesture
 * Gestes du mode « Fil de fer » des royaumes : toucher la carte pose un point, toucher le premier point ferme le
 * tour, tirer un point (du fil, ou d'une frontière existante) le déplace. Glisser ailleurs déplace la vue.
 */
import { appState } from '../../../core/state.js';
import { toolOptions } from '../../../models/editor.model.js';
import { currentRealmGrid, NO_REALM } from '../../../services/realm-borders/realm-lattice.js';
import type { MapPoint, PointerGesture } from '../../../models/pointer-gesture.model.js';
import { pushUndo, updateUndoButtons } from '../../../services/history.service.js';
import { applyBorderDrag, grabBorder, moveBorderDrag } from '../../../services/realm-borders/border-drag.service.js';
import { refreshBorderPaths } from '../../../services/realm-borders/border-paths.service.js';
import {
  addWirePoint,
  currentWire,
  dropWire,
  fillWire,
  MIN_WIRE_POINTS,
  moveWirePoint,
  removeLastWirePoint,
  wirePointAt,
} from '../../../services/realm-borders/realm-wire.service.js';
import { addRealm, ensureRealm, keepReshapedRealms, realmByColor } from '../../../services/realm.service.js';
import { requestMapRedraw } from '../../../services/scene.service.js';
import { markMapModified } from '../../../services/storage.service.js';
import { renderRegion } from '../../../services/terrain-render.service.js';
import { toast } from '../../../shared/toast.service.js';
import { renderOptionsPanel } from '../../panel/panel.component.js';

/** Un point se prend à moins de cette distance à l'écran, en pixels : assez large pour un doigt. */
const POINT_TOUCH_PIXELS = 16;
/** Un point s'accroche à un fleuve, une crête ou une frontière à moins de cette distance à l'écran, en pixels. */
export const WIRE_SNAP_PIXELS = 14;
/** Un point ne bouge qu'après un glissé de ce nombre de pixels : avant, c'est un simple toucher. */
const POINT_DRAG_PIXELS = 4;

const snapRadius = (): number => WIRE_SNAP_PIXELS / appState.viewport.s;

/** Vrai si l'outil Royaumes est en mode « Fil de fer ». */
export const isRealmWireMode = (): boolean => appState.activeTool === 'realm' && toolOptions.realmDrawMode === 'wire';

/** Doigt posé : prend le point ou la frontière qui est dessous. Renvoie false s'il n'y a rien à tirer. */
export function startRealmWireGesture(point: MapPoint): boolean {
  const radius = POINT_TOUCH_PIXELS / appState.viewport.s;
  if (currentWire()) {
    const pointIndex = wirePointAt(point, radius);
    if (pointIndex < 0) return false;
    appState.pointerGesture = { type: 'wirepoint', pointIndex, w0: point, moved: false };
  } else {
    const borderDrag = grabBorder(point, radius);
    if (!borderDrag) return false;
    appState.pointerGesture = { type: 'borderpoint', borderDrag, w0: point, moved: false };
  }
  requestMapRedraw();
  return true;
}

/** Le doigt glisse : le point pris le suit. */
export function dragRealmWirePoint(gesture: PointerGesture, point: MapPoint) {
  const distance = Math.hypot(point.x - gesture.w0.x, point.y - gesture.w0.y) * appState.viewport.s;
  if (!gesture.moved && distance < POINT_DRAG_PIXELS) return;
  gesture.moved = true;
  if (gesture.type === 'wirepoint') moveWirePoint(gesture.pointIndex, point, snapRadius());
  else moveBorderDrag(gesture.borderDrag, point, snapRadius());
  requestMapRedraw();
}

/** Doigt levé après avoir pris un point. Sans glissé, c'est un toucher : fermer le tour, ou poser un point là. */
export function finishRealmWireGesture(gesture: PointerGesture, cancel: boolean) {
  if (cancel) return;
  if (gesture.type === 'wirepoint') {
    if (!gesture.moved && gesture.pointIndex === 0 && currentWire()?.points.length >= MIN_WIRE_POINTS) closeWire();
  } else if (!gesture.moved) tapRealmWire(gesture.w0);
  else changeRealms(() => applyBorderDrag(gesture.borderDrag));
}

/** Un toucher sur la carte pose un point au bout du fil. */
export function tapRealmWire(point: MapPoint) {
  addWirePoint(point, snapRadius());
  renderOptionsPanel();
  requestMapRedraw();
}

/** Ferme le tour : la terre entourée va au royaume choisi (créé au besoin), ou redevient libre avec la gomme. */
export function closeWire() {
  if (!currentWire() || currentWire().points.length < MIN_WIRE_POINTS) return;
  const changed = changeRealms(() => {
    ensureRealm();
    if (toolOptions.realmEraseMode) return fillWire(NO_REALM);
    const realm = realmByColor(toolOptions.realmCode) || addRealm();
    return !!realm && fillWire(realm.c);
  });
  if (!changed) toast('Aucune terre à changer dans ce tour');
  renderOptionsPanel();
}

/** Applique un changement de territoire en une étape d'annulation, retirée si rien n'a changé (renvoie alors false). */
function changeRealms(change: () => boolean): boolean {
  pushUndo();
  const realmBefore = currentRealmGrid().realm.slice(),
    changed = change();
  if (changed) {
    keepReshapedRealms(realmBefore);
    refreshBorderPaths();
    renderRegion(0, 0, appState.currentMap.w - 1, appState.currentMap.h - 1);
    markMapModified();
  } else {
    appState.undoStack.pop();
    updateUndoButtons();
  }
  requestMapRedraw();
  return changed;
}

/** Boutons du panneau pour le fil en cours. */
export function runWireButton(action: string) {
  if (action === 'close') closeWire();
  else if (action === 'back') removeLastWirePoint();
  else dropWire();
}

/**
 * Raccourcis pendant qu'on pose un fil : Entrée ferme, Retour arrière ou Ctrl+Z retire le dernier point,
 * Échap abandonne. Renvoie true si la touche a servi.
 */
export function runWireShortcut(key: string, withControl: boolean): boolean {
  if (!isRealmWireMode() || !currentWire()) return false;
  if (key === 'enter') {
    if (currentWire().points.length < MIN_WIRE_POINTS) toast('Posez au moins ' + MIN_WIRE_POINTS + ' points');
    else closeWire();
  } else if (key === 'backspace' || (withControl && key === 'z')) removeLastWirePoint();
  else if (key === 'escape') dropWire();
  else return false;
  renderOptionsPanel();
  requestMapRedraw();
  return true;
}
