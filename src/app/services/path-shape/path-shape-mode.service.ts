/**
 * path-shape-mode.service
 * Entrée et sortie du mode « Modifier la forme » sur le tracé sélectionné, choix du nombre de points, retour à la
 * forme d'origine, et maintien du mode après une annulation (le tracé restauré est retrouvé par son identifiant).
 */
import { appState } from '../../core/state.js';
import { toolOptions } from '../../models/editor.model.js';
import { serializeForHistory } from '../../models/map-writing.js';
import { pushUndo, restoreFromHistory } from '../history.service.js';
import { toWorld } from '../view.service.js';
import { controlPointAt, startShapeEdit } from './path-shape-edit.service.js';
import type { PathShapeEdit } from './path-shape-edit.service.js';

/** Un point se prend à moins de cette distance à l'écran, en pixels : assez large pour un doigt. */
export const SHAPE_POINT_TOUCH_PIXELS = 18;

/** Le mode « Modifier la forme » ouvert sur le tracé sélectionné, ou null. */
export function currentShapeEdit(): PathShapeEdit | null {
  const selection = appState.selectedItem;
  return selection && selection.kind === 'path' && selection.shapeEdit ? selection.shapeEdit : null;
}

/** Ouvre le mode sur le tracé sélectionné ; le réglage de sinuosité en cours est laissé de côté. */
export function enterShapeMode() {
  const selection = appState.selectedItem;
  if (!selection || selection.kind !== 'path') return;
  delete selection.sinuosity;
  selection.portionMode = false;
  selection.shapeEdit = startShapeEdit(
    selection.path,
    toolOptions.shapePointCount,
    serializeForHistory(appState.currentMap),
  );
}

/** Ferme le mode : le tracé reste sélectionné, avec sa nouvelle forme. */
export function leaveShapeMode() {
  if (appState.selectedItem) delete appState.selectedItem.shapeEdit;
}

/** Change le nombre de points : ils sont répartis à nouveau le long de la forme actuelle, qui ne bouge pas. */
export function setShapePointCount(count: number) {
  toolOptions.shapePointCount = count;
  const edit = currentShapeEdit();
  if (edit) appState.selectedItem.shapeEdit = startShapeEdit(edit.path, count, edit.entrySnapshot);
}

/** Remet la carte comme à l'entrée dans le mode (tracé et raccords), en une étape qu'on peut annuler. */
export function resetShapeToEntry() {
  const edit = currentShapeEdit();
  if (!edit) return;
  pushUndo();
  restoreFromHistory(edit.entrySnapshot);
}

/**
 * Après une annulation, un rétablissement ou « Forme d'origine », la carte est restaurée avec de nouveaux tracés :
 * on resélectionne le même tracé et on garde le mode ouvert, avec le même nombre de points.
 */
export function reopenShapeEditAfterRestore(previous: PathShapeEdit) {
  const path = appState.currentMap.paths.find((candidate) => candidate.id === previous.path.id);
  if (!path) return;
  appState.selectedItem = {
    kind: 'path',
    path,
    shapeEdit: startShapeEdit(path, previous.pointCount, previous.entrySnapshot),
  };
}

/** Le point tenu, sinon celui sous la souris, sinon -1 : sa partie du tracé est montrée en orange. */
export function activeShapePointIndex(): number {
  const edit = currentShapeEdit(),
    gesture = appState.pointerGesture;
  if (!edit) return -1;
  if (gesture && gesture.type === 'shapepoint') return gesture.pointIndex;
  if (gesture || !appState.hoverPoint) return -1;
  const mouse = toWorld(appState.hoverPoint.x, appState.hoverPoint.y);
  return controlPointAt(edit, mouse.x, mouse.y, SHAPE_POINT_TOUCH_PIXELS / appState.viewport.s);
}
