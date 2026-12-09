/**
 * maps.service
 * Ouverture d’une carte.
 */
import { hideFiche } from '../components/fiche/fiche.component.js';
import { panel } from '../components/panel/panel.component.js';
import { applyStep, setTool } from '../components/toolbar/toolbar.component.js';
import { STORAGE_KEY } from '../core/constants.js';
import { state } from '../core/state.js';
import { $ } from '../core/utils/dom.util.js';
import { options } from '../models/editor.model.js';
import { isWater } from '../models/terrain.model.js';
import { historyByMap, updUndo } from './history.service.js';
import { requestRedraw } from './scene.service.js';
import { setupOff } from './terrain-render.service.js';
import { fitView } from './view.service.js';

export function openMap(m) {
  if (!m) return;
  if (state.map) historyByMap[state.map.id] = [state.undoStack, state.redoStack];
  state.map = m;
  state.cellSize = m.cs || 16;
  hideFiche();
  $('#backBtn').hidden = !(m.parent && state.maps.some((x) => x.id === m.parent));
  state.selection = null;
  [state.undoStack, state.redoStack] = historyByMap[m.id] || [[], []];
  updUndo();
  setupOff();
  fitView();
  if (m.kind === 'world' && m.cells.every(isWater)) {
    options.step = 'forme';
    applyStep();
    setTool('shape');
  } else applyStep();
  $('#mapKind').textContent = m.kind === 'world' ? 'Monde' : 'Ville';
  $('#mapName').textContent = m.name;
  panel();
  requestRedraw();
  try {
    localStorage.setItem(STORAGE_KEY + '.last', m.id);
  } catch (_) {}
}
