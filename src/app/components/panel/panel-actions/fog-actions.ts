/**
 * fog-actions
 * Boutons de l'outil « Brouillard ».
 */
import { appState } from '../../../core/state.js';
import { toolOptions } from '../../../models/editor.model.js';
import { type FogGesture, isFogLook } from '../../../models/fog.model.js';
import { chooseFogLook, coverMapWithFog, liftAllFog } from '../../../services/fog/fog-lifting.service.js';
import { setFogHidden } from '../../../services/fog/fog-visibility.service.js';
import { pushUndo } from '../../../services/history.service.js';
import { markMapModified } from '../../../services/storage.service.js';

/** Fait un changement du brouillard qu'on peut annuler, et le montre s'il était masqué : on doit voir ce qui change. */
function editFog(change: () => void): boolean {
  pushUndo();
  change();
  setFogHidden(false);
  markMapModified();
  return true;
}

/** Applique un bouton de l'outil Brouillard ; `undefined` si le bouton n'est pas de cette famille. */
export function fogButtons(action: string, choice: string): boolean | undefined {
  switch (action) {
    case 'fog-cover':
      return editFog(coverMapWithFog);
    case 'fog-lift-all':
      return editFog(liftAllFog);
    case 'fog-remove':
      return editFog(() => delete appState.currentMap.fog);
    case 'fog-look':
      return isFogLook(choice) ? editFog(() => chooseFogLook(choice)) : true;
    case 'fog-mode':
      toolOptions.fogLifts = choice === 'lift';
      return true;
    case 'fog-gesture':
      toolOptions.fogGesture = choice as FogGesture;
      return true;
  }
  return undefined;
}
