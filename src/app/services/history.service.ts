/**
 * history.service
 * Annuler / rétablir.
 */
import { panel } from '../components/panel/panel.component.js';
import { state } from '../core/state.js';
import { $ } from '../core/utils/dom.util.js';
import { fromPlain, serializeForHistory } from '../models/map.model.js';
import { requestRedraw } from './scene.service.js';
import { markModified } from './storage.service.js';
import { renderRegion } from './terrain-render.service.js';
import { toast } from '../shared/toast.service.js';

export function updUndo() {
  const u = !state.undoStack.length,
    r = !state.redoStack.length;
  $('#undo').disabled = u;
  $('#redo').disabled = r;
  $('#fUndo').disabled = u;
  $('#fRedo').disabled = r;
}

export function pushUndo() {
  state.undoStack.push(serializeForHistory(state.map));
  if (state.undoStack.length > 100) state.undoStack.shift();
  state.redoStack = [];
  updUndo();
}

export function restore(str) {
  const d = fromPlain(JSON.parse(str));
  if (!d) return;
  Object.assign(state.map, { cells: d.cells, dist: d.dist, objs: d.objs, paths: d.paths, name: d.name, style: d.style, icons: d.icons, relief: d.relief });
  state.selection = null;
  renderRegion(0, 0, state.map.w - 1, state.map.h - 1);
  markModified();
  panel();
  requestRedraw();
}

export function undo() {
  if (!state.undoStack.length) {
    toast('Rien à annuler');
    return;
  }
  state.redoStack.push(serializeForHistory(state.map));
  restore(state.undoStack.pop());
  updUndo();
  toast(
    'Annulé' +
      (state.undoStack.length ? ' · encore ' + state.undoStack.length + ' possible' + (state.undoStack.length > 1 ? 's' : '') : ''),
  );
}

export function redo() {
  if (!state.redoStack.length) {
    toast('Rien à rétablir');
    return;
  }
  state.undoStack.push(serializeForHistory(state.map));
  restore(state.redoStack.pop());
  updUndo();
  toast('Rétabli');
}

export const historyByMap: Record<string, any> = {};
