/**
 * realm-actions
 * Boutons des royaumes (ajouter, supprimer, frontières, noms) et des annotations MJ.
 */
import { appState } from '../../../core/state.js';
import { toolOptions } from '../../../models/editor.model.js';
import { editMapWithUndo } from '../../../services/editing/map-edit.service.js';
import { pushUndo, repaintTerrainSinceUndoStep, updateUndoButtons } from '../../../services/history.service.js';
import { addRealm, realmBorders, realmByColor, realmNames, realmRename } from '../../../services/realm.service.js';
import { clearAutomaticRealms, generateRealms } from '../../../services/generators/realm-generator.service.js';
import { refreshBorderPaths } from '../../../services/realm-borders/border-paths.service.js';
import { requestMapRedraw } from '../../../services/scene.service.js';
import { markMapModified } from '../../../services/storage.service.js';
import { setTool } from '../../toolbar/toolbar.component.js';
import { runWireButton } from '../../map-canvas/gestures/realm-wire-gesture.js';
import { toast } from '../../../shared/toast.service.js';

/** Bouton « Générer les royaumes ». Renvoie faux si la carte n'a pas changé. */
function generateRealmsOnMap(): boolean {
  const hadAutomaticRealms = (appState.currentMap.realms || []).some((realm) => realm.auto),
    createdCount = generateRealms(toolOptions.realmCount);
  selectExistingRealm();
  toast(
    createdCount
      ? `${createdCount} royaume${createdCount > 1 ? 's créés' : ' créé'}, avec frontières et noms`
      : appState.currentMap.realms.length
        ? 'Royaumes retouchés à la main gardés : aucun autre à créer'
        : "Pas assez de terre : dessinez d'abord la carte",
  );
  return createdCount > 0 || hadAutomaticRealms;
}

/** Bouton « Effacer » des royaumes automatiques. Renvoie faux s'il n'y en avait pas. */
function clearRealmsOnMap(): boolean {
  const cleared = clearAutomaticRealms();
  selectExistingRealm();
  if (!cleared) toast("Rien d'automatique à effacer ici");
  return cleared;
}

/** Si le royaume à peindre a disparu, choisit le premier de la liste. */
function selectExistingRealm() {
  if (!realmByColor(toolOptions.realmCode)) toolOptions.realmCode = appState.currentMap.realms?.[0]?.c || '';
}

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
      repaintTerrainSinceUndoStep();
      markMapModified();
      return true;
    }
    case 'wire':
      runWireButton(v);
      return true;
    case 'realmgen':
      appState.selectedItem = null;
      editMapWithUndo(generateRealmsOnMap, null);
      return true;
    case 'realmclear':
      appState.selectedItem = null;
      editMapWithUndo(clearRealmsOnMap, null);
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
    case 'note-eraser':
      setTool(appState.activeTool === 'erase' ? 'annot' : 'erase');
      return false;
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
