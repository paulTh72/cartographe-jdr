/**
 * history.service
 * Annuler / rétablir.
 */
import { renderOptionsPanel } from '../components/panel/panel.component.js';
import { appState } from '../core/state.js';
import { $ } from '../core/utils/dom.util.js';
import { fromPlain } from '../models/map-reading.js';
import { serializeForHistory } from '../models/map-writing.js';
import type { MapData } from '../models/map.model.js';
import { requestMapRedraw } from './scene.service.js';
import { markMapModified } from './storage.service.js';
import { changedTerrain } from './terrain-changes.js';
import { repaintTerrain } from './terrain-render.service.js';
import { toast } from '../shared/toast.service.js';
import { reopenShapeEditAfterRestore } from './path-shape/path-shape-mode.service.js';

/** Ce que remet « Annuler » : tout champ qu'une action peut changer doit être ici, sinon l'annuler ne le ramène pas. */
const RESTORED_FIELDS = [
  'cells',
  'terrainUnderFields',
  'terrainUnderWater',
  'cityRelief',
  'blockRoofColor',
  'houseRoof',
  'districtRoofs',
  'terrainUnderSquares',
  'automaticDistricts',
  'cityCenter',
  'dist',
  'deco',
  'objs',
  'paths',
  'realm',
  'realms',
  'name',
  'style',
  'lettering',
  'icons',
  'relief',
  'unknownLandsEdge',
  'lay',
  'fog',
  'party',
  'notes',
  'zones',
  'culture',
  'shade',
];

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

/** Seulement les champs que remet « Annuler », pour comparer deux états de la carte. */
const restoredFieldsOf = (map: MapData): Partial<MapData> =>
  Object.fromEntries(RESTORED_FIELDS.map((field) => [field, map[field]]));

/**
 * Repeint le terrain là où la carte a changé depuis la dernière étape d'annulation. À appeler à la fin d'une action,
 * au lieu de tout repeindre : l'étape gardée par `pushUndo` dit comment était la carte avant.
 */
export function repaintTerrainSinceUndoStep() {
  const [before, after] = [appState.undoStack.at(-1), serializeForHistory(appState.currentMap)].map((step) =>
    fromPlain(JSON.parse(step)),
  );
  repaintTerrain(changedTerrain(restoredFieldsOf(before), restoredFieldsOf(after)));
}

/** Remet la carte ouverte dans un état de l'historique. */
export function restoreFromHistory(str) {
  const d = fromPlain(JSON.parse(str));
  if (!d) return;
  const shapeEdit = appState.selectedItem && appState.selectedItem.shapeEdit;
  // la carte ouverte relue de la même façon : sinon un réglage absent et un réglage vide paraîtraient différents
  const current = fromPlain(JSON.parse(serializeForHistory(appState.currentMap)));
  const restored = restoredFieldsOf(d);
  const changed = changedTerrain(current, restored);
  restored.objs = keepUnchanged(appState.currentMap.objs, current.objs, d.objs);
  restored.paths = keepUnchanged(appState.currentMap.paths, current.paths, d.paths);
  Object.assign(appState.currentMap, restored);
  $('#mapName').textContent = appState.currentMap.name;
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
