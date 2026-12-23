/**
 * map-edit.service
 * Changer la carte d'un coup, avec une étape d'annulation.
 */
import { appState } from '../../core/state.js';
import { toast } from '../../shared/toast.service.js';
import { pushUndo, updateUndoButtons } from '../history.service.js';
import { requestMapRedraw } from '../scene.service.js';
import { markMapModified } from '../storage.service.js';
import { renderRegion } from '../terrain-render.service.js';
import { withUnknownLandsProtected } from '../unknown-lands/unknown-lands-eraser.service.js';

/**
 * Change la carte avec `fn`, en gardant une étape d'annulation, puis affiche `msg`. Les terres inconnues restent
 * vierges, sauf si `startsOver` est vrai (la carte est refaite depuis le début).
 */
export function editMapWithUndo(fn, msg, startsOver = false) {
  pushUndo();
  const ch = startsOver ? fn() : withUnknownLandsProtected(fn);
  if (ch === false) {
    appState.undoStack.pop();
    updateUndoButtons();
    requestMapRedraw();
    return;
  }
  renderRegion(0, 0, appState.currentMap.w - 1, appState.currentMap.h - 1);
  markMapModified();
  requestMapRedraw();
  if (msg) toast(msg);
}
