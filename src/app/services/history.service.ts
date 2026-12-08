/**
 * history.service
 * Annuler / rétablir.
 */
import { panel } from '../components/panel/panel.component.js';
import { st } from '../core/state.js';
import { $ } from '../core/utils/dom.util.js';
import { fromPlain, ser } from '../models/map.model.js';
import { req } from './scene.service.js';
import { touch } from './storage.service.js';
import { renderRegion } from './terrain-render.service.js';
import { toast } from '../shared/toast.service.js';

export function updUndo() {
  const u = !st.undoS.length,
    r = !st.redoS.length;
  $('#undo').disabled = u;
  $('#redo').disabled = r;
  $('#fUndo').disabled = u;
  $('#fRedo').disabled = r;
}

export function pushUndo() {
  st.undoS.push(ser(st.M));
  if (st.undoS.length > 100) st.undoS.shift();
  st.redoS = [];
  updUndo();
}

export function restore(str) {
  const d = fromPlain(JSON.parse(str));
  if (!d) return;
  Object.assign(st.M, { cells: d.cells, dist: d.dist, objs: d.objs, paths: d.paths, name: d.name, style: d.style, icons: d.icons, relief: d.relief });
  st.sel = null;
  renderRegion(0, 0, st.M.w - 1, st.M.h - 1);
  touch();
  panel();
  req();
}

export function undo() {
  if (!st.undoS.length) {
    toast('Rien à annuler');
    return;
  }
  st.redoS.push(ser(st.M));
  restore(st.undoS.pop());
  updUndo();
  toast(
    'Annulé' +
      (st.undoS.length ? ' · encore ' + st.undoS.length + ' possible' + (st.undoS.length > 1 ? 's' : '') : ''),
  );
}

export function redo() {
  if (!st.redoS.length) {
    toast('Rien à rétablir');
    return;
  }
  st.undoS.push(ser(st.M));
  restore(st.redoS.pop());
  updUndo();
  toast('Rétabli');
}

export const HIST: Record<string, any> = {};
