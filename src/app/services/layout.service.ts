/**
 * layout.service
 * Modification de la mise en page.
 */
import { state } from '../core/state.js';
import { pushUndo } from './history.service.js';
import { requestRedraw } from './scene.service.js';
import { markModified } from './storage.service.js';

export function setLay(k2, v) {
  if (!state.map.lay) state.map.lay = {};
  pushUndo();
  state.map.lay[k2] = v;
  markModified();
  requestRedraw();
}
