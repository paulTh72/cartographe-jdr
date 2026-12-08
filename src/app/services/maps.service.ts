/**
 * maps.service
 * Ouverture d’une carte.
 */
import { hideFiche } from '../components/fiche/fiche.component.js';
import { panel } from '../components/panel/panel.component.js';
import { applyStep, setTool } from '../components/toolbar/toolbar.component.js';
import { KEY } from '../core/constants.js';
import { st } from '../core/state.js';
import { $ } from '../core/utils/dom.util.js';
import { opt } from '../models/editor.model.js';
import { isW } from '../models/terrain.model.js';
import { HIST, updUndo } from './history.service.js';
import { req } from './scene.service.js';
import { setupOff } from './terrain-render.service.js';
import { fit } from './view.service.js';

export function openMap(m) {
  if (!m) return;
  if (st.M) HIST[st.M.id] = [st.undoS, st.redoS];
  st.M = m;
  st.CS = m.cs || 16;
  hideFiche();
  $('#backBtn').hidden = !(m.parent && st.maps.some((x) => x.id === m.parent));
  st.sel = null;
  [st.undoS, st.redoS] = HIST[m.id] || [[], []];
  updUndo();
  setupOff();
  fit();
  if (m.kind === 'world' && m.cells.every(isW)) {
    opt.step = 'forme';
    applyStep();
    setTool('shape');
  } else applyStep();
  $('#mapKind').textContent = m.kind === 'world' ? 'Monde' : 'Ville';
  $('#mapName').textContent = m.name;
  panel();
  req();
  try {
    localStorage.setItem(KEY + '.last', m.id);
  } catch (_) {}
}
