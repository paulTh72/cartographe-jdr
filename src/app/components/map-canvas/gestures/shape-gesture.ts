/**
 * shape-gesture
 * Geste du mode « Modifier la forme » d'un tracé : on prend un de ses points, on le tire (le tracé et ses raccords
 * suivent), on le lâche (ponts replacés et posés aux nouveaux croisements). Un geste = une étape d'annulation.
 */
import { appState } from '../../../core/state.js';
import type { MapPoint, PointerGesture } from '../../../models/pointer-gesture.model.js';
import { pushUndo } from '../../../services/history.service.js';
import {
  controlPointAt,
  finishShapeDrag,
  startShapeEdit,
  moveControlPoint,
} from '../../../services/path-shape/path-shape-edit.service.js';
import { currentShapeEdit, SHAPE_POINT_TOUCH_PIXELS } from '../../../services/path-shape/path-shape-mode.service.js';
import { requestMapRedraw } from '../../../services/scene.service.js';
import { markMapModified } from '../../../services/storage.service.js';
import { toast } from '../../../shared/toast.service.js';

/** Le point ne bouge qu'après un glissé de ce nombre de pixels, pour qu'un simple toucher ne le décale pas. */
const SHAPE_POINT_DRAG_PIXELS = 3;

/** Doigt posé en mode « Modifier la forme » : prend le point touché. Renvoie false s'il n'y a pas de point là. */
export function startShapePointGesture(point: MapPoint): boolean {
  const edit = currentShapeEdit();
  if (!edit) return false;
  const pointIndex = controlPointAt(edit, point.x, point.y, SHAPE_POINT_TOUCH_PIXELS / appState.viewport.s);
  if (pointIndex < 0) return false;
  appState.pointerGesture = {
    type: 'shapepoint',
    pointIndex,
    w0: point,
    shiftAtStart: edit.shifts[pointIndex].slice(),
    pushed: false,
  };
  requestMapRedraw();
  return true;
}

/** Le doigt glisse : le point suit, avec une seule étape d'annulation pour tout le geste. */
export function dragShapePoint(gesture: PointerGesture, point: MapPoint) {
  const edit = currentShapeEdit();
  if (!edit) return;
  const dx = point.x - gesture.w0.x,
    dy = point.y - gesture.w0.y;
  if (!gesture.pushed) {
    if (Math.hypot(dx, dy) * appState.viewport.s < SHAPE_POINT_DRAG_PIXELS) return;
    pushUndo();
    gesture.pushed = true;
  }
  moveControlPoint(edit, gesture.pointIndex, [gesture.shiftAtStart[0] + dx, gesture.shiftAtStart[1] + dy]);
  requestMapRedraw();
}

/**
 * Le doigt est levé : embouchure ouverte si le bout d'une rivière est dans l'eau, ponts replacés et posés aux
 * nouveaux croisements, puis la carte est enregistrée.
 */
export function finishShapePointGesture(gesture: PointerGesture) {
  const edit = currentShapeEdit();
  if (!edit || !gesture.pushed) {
    requestMapRedraw();
    return;
  }
  const outcome = finishShapeDrag(edit, gesture.pointIndex),
    bridgeCount = outcome.bridgesPlaced,
    messages: string[] = [];
  // l'embouchure a changé les points de la rivière : les points à tirer sont répartis à nouveau sur sa forme
  if (outcome.mouthConnected) {
    appState.selectedItem.shapeEdit = startShapeEdit(edit.path, edit.pointCount, edit.entrySnapshot);
    messages.push('embouchure');
  }
  if (bridgeCount)
    messages.push(bridgeCount + ' pont' + (bridgeCount > 1 ? 's' : '') + ' posé' + (bridgeCount > 1 ? 's' : ''));
  if (messages.length) toast(messages.join(', '));
  markMapModified();
  requestMapRedraw();
}
