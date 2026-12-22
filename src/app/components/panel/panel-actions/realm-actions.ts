/**
 * realm-actions
 * Boutons des royaumes (ajouter, supprimer, frontières, noms) et des annotations MJ.
 */
import { appState } from '../../../core/state.js';
import { toolOptions } from '../../../models/editor.model.js';
import { editMapWithUndo } from '../../../services/editing.service.js';
import { pushUndo, updateUndoButtons } from '../../../services/history.service.js';
import { addRealm, realmBorders, realmNames, realmRename } from '../../../services/realm.service.js';
import { refreshBorderPaths } from '../../../services/realm-borders/border-paths.service.js';
import { requestMapRedraw } from '../../../services/scene.service.js';
import { markMapModified } from '../../../services/storage.service.js';
import { renderRegion } from '../../../services/terrain-render.service.js';
import { runWireButton } from '../../map-canvas/gestures/realm-wire-gesture.js';
import { toast } from '../../../shared/toast.service.js';

/**
 * Boutons des royaumes (ajouter, supprimer, frontières, noms) et des annotations MJ.
 * Renvoie true pour redessiner le panneau et la carte, false si c’est déjà fait, undefined si le bouton n’est pas de cette famille.
 */
export function realmAndNoteButtons(a: string, v: string): boolean | undefined {
  switch (a) {
    case 'radd':
      pushUndo();
      if (addRealm()) {
        markMapModified();
      } else {
        appState.undoStack.pop();
        updateUndoButtons();
      }
      return true;
    case 'rdel': {
      pushUndo();
      appState.currentMap.realms = appState.currentMap.realms.filter((r) => r.c !== v);
      if (appState.currentMap.realm)
        for (let i = 0; i < appState.currentMap.realm.length; i++)
          if (appState.currentMap.realm[i] === v) appState.currentMap.realm[i] = '0';
      appState.currentMap.objs = appState.currentMap.objs.filter((o) => !(o.auto === 'realm' && o.text && 0));
      if (toolOptions.realmCode === v)
        toolOptions.realmCode = appState.currentMap.realms[0] ? appState.currentMap.realms[0].c : '';
      refreshBorderPaths();
      renderRegion(0, 0, appState.currentMap.w - 1, appState.currentMap.h - 1);
      markMapModified();
      return true;
    }
    case 'wire':
      runWireButton(v);
      return true;
    case 'rborders':
      appState.selectedItem = null;
      editMapWithUndo(realmBorders, null);
      return true;
    case 'rnames':
      editMapWithUndo(realmNames, null);
      return true;
    case 'rrename':
      editMapWithUndo(realmRename, null);
      return true;
    case 'annclear':
      if (appState.currentMap.notes && appState.currentMap.notes.length) {
        pushUndo();
        appState.currentMap.notes = [];
        markMapModified();
        requestMapRedraw();
        toast('Annotations effacées (Annuler pour revenir)');
      }
      return true;
  }
  return undefined;
}
