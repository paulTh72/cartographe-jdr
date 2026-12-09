/**
 * layout.service
 * Modification de la mise en page.
 */
import { appState } from '../core/state.js';
import { pushUndo } from './history.service.js';
import { requestMapRedraw } from './scene.service.js';
import { markMapModified } from './storage.service.js';

export function setLayoutOption(k2, v) {
  if (!appState.currentMap.lay) appState.currentMap.lay = {};
  pushUndo();
  appState.currentMap.lay[k2] = v;
  markMapModified();
  requestMapRedraw();
}
