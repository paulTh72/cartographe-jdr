/**
 * history.service
 * Annuler / rétablir.
 */
import { renderOptionsPanel } from '../components/panel/panel.component.js';
import { appState } from '../core/state.js';
import { $ } from '../core/utils/dom.util.js';
import { fromPlain, serializeForHistory } from '../models/map.model.js';
import { requestMapRedraw } from './scene.service.js';
import { markMapModified } from './storage.service.js';
import { renderRegion } from './terrain-render.service.js';
import { toast } from '../shared/toast.service.js';
import { reopenShapeEditAfterRestore } from './path-shape/path-shape-mode.service.js';

export function updateUndoButtons() {
  const u = !appState.undoStack.length,
    r = !appState.redoStack.length;
  $('#undo').disabled = u;
  $('#redo').disabled = r;
}

export function pushUndo() {
  appState.undoStack.push(serializeForHistory(appState.currentMap));
  if (appState.undoStack.length > 100) appState.undoStack.shift();
  appState.redoStack = [];
  updateUndoButtons();
}

export function restoreFromHistory(str) {
  const d = fromPlain(JSON.parse(str));
  if (!d) return;
  const shapeEdit = appState.selectedItem && appState.selectedItem.shapeEdit;
  Object.assign(appState.currentMap, {
    cells: d.cells,
    terrainUnderFields: d.terrainUnderFields,
    terrainUnderWater: d.terrainUnderWater,
    cityRelief: d.cityRelief,
    blockRoofColor: d.blockRoofColor,
    houseRoof: d.houseRoof,
    districtRoofs: d.districtRoofs,
    terrainUnderSquares: d.terrainUnderSquares,
    automaticDistricts: d.automaticDistricts,
    cityCenter: d.cityCenter,
    dist: d.dist,
    deco: d.deco,
    objs: d.objs,
    paths: d.paths,
    realm: d.realm,
    realms: d.realms,
    name: d.name,
    style: d.style,
    lettering: d.lettering,
    icons: d.icons,
    relief: d.relief,
    lay: d.lay,
  });
  appState.selectedItem = null;
  // en mode « Modifier la forme », on reste sur le même tracé
  if (shapeEdit) reopenShapeEditAfterRestore(shapeEdit);
  renderRegion(0, 0, appState.currentMap.w - 1, appState.currentMap.h - 1);
  markMapModified();
  renderOptionsPanel();
  requestMapRedraw();
}

export function undo() {
  if (!appState.undoStack.length) {
    toast('Rien à annuler');
    return;
  }
  appState.redoStack.push(serializeForHistory(appState.currentMap));
  restoreFromHistory(appState.undoStack.pop());
  updateUndoButtons();
  toast(
    'Annulé' +
      (appState.undoStack.length
        ? ' · encore ' + appState.undoStack.length + ' possible' + (appState.undoStack.length > 1 ? 's' : '')
        : ''),
  );
}

export function redo() {
  if (!appState.redoStack.length) {
    toast('Rien à rétablir');
    return;
  }
  appState.undoStack.push(serializeForHistory(appState.currentMap));
  restoreFromHistory(appState.redoStack.pop());
  updateUndoButtons();
  toast('Rétabli');
}

export const undoHistoryByMap: Record<string, any> = {};
