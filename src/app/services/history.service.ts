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
import { changedTerrain } from './terrain-changes.js';
import { repaintTerrain } from './terrain-render.service.js';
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

/**
 * La liste `restored`, où chaque élément qui n'a pas changé est remplacé par celui de `current` : les dessins gardés
 * pour lui (forme d'une rivière, pavés d'une rue…) resservent au lieu d'être refaits. `currentAsRestored` est la liste
 * `current` passée par la même lecture que `restored`, pour les comparer.
 */
function keepUnchanged<T>(current: T[], currentAsRestored: T[], restored: T[]): T[] {
  if (current.length !== currentAsRestored.length) return restored;
  const currentByText = new Map(current.map((element, i) => [JSON.stringify(currentAsRestored[i]), element]));
  return restored.map((element) => {
    const text = JSON.stringify(element),
      unchanged = currentByText.get(text);
    // chacun ne sert qu'une fois : deux éléments pareils restent deux éléments
    currentByText.delete(text);
    return unchanged ?? element;
  });
}

export function restoreFromHistory(str) {
  const d = fromPlain(JSON.parse(str));
  if (!d) return;
  const shapeEdit = appState.selectedItem && appState.selectedItem.shapeEdit;
  // la carte ouverte relue de la même façon : sinon un réglage absent et un réglage vide paraîtraient différents
  const current = fromPlain(JSON.parse(serializeForHistory(appState.currentMap)));
  const restored = {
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
    unknownLandsEdge: d.unknownLandsEdge,
    lay: d.lay,
    fog: d.fog,
    party: d.party,
  };
  const changed = changedTerrain(current, restored);
  restored.objs = keepUnchanged(appState.currentMap.objs, current.objs, d.objs);
  restored.paths = keepUnchanged(appState.currentMap.paths, current.paths, d.paths);
  Object.assign(appState.currentMap, restored);
  appState.selectedItem = null;
  // en mode « Modifier la forme », on reste sur le même tracé
  if (shapeEdit) reopenShapeEditAfterRestore(shapeEdit);
  repaintTerrain(changed);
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
