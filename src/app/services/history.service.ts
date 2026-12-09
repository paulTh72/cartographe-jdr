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

export function updateUndoButtons() {
  const u = !appState.undoStack.length,
    r = !appState.redoStack.length;
  $('#undo').disabled = u;
  $('#redo').disabled = r;
  $('#fUndo').disabled = u;
  $('#fRedo').disabled = r;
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
  Object.assign(appState.currentMap, { cells: d.cells, dist: d.dist, objs: d.objs, paths: d.paths, name: d.name, style: d.style, icons: d.icons, relief: d.relief });
  appState.selectedItem = null;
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
      (appState.undoStack.length ? ' · encore ' + appState.undoStack.length + ' possible' + (appState.undoStack.length > 1 ? 's' : '') : ''),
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
