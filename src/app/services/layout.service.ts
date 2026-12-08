/**
 * layout.service
 * Modification de la mise en page.
 */
import { st } from '../core/state.js';
import { pushUndo } from './history.service.js';
import { req } from './scene.service.js';
import { touch } from './storage.service.js';

export function setLay(k2, v) {
  if (!st.M.lay) st.M.lay = {};
  pushUndo();
  st.M.lay[k2] = v;
  touch();
  req();
}
