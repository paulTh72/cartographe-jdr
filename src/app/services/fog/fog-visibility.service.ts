/**
 * fog-visibility.service
 * Masquer le brouillard pour le MJ, le temps de modifier la carte : le brouillard reste enregistré tel quel, et les
 * joueurs le voient toujours (présentation, fenêtre des joueurs, carte pour les joueurs).
 */
import { toolOptions } from '../../models/editor.model.js';
import { requestMapRedraw } from '../scene.service.js';

/** Vrai si le MJ a masqué le brouillard. C'est le calque « Brouillard » du menu Affichage. */
export const isFogHidden = (): boolean => !!toolOptions.hiddenLayers.brouillard;

/** Masque le brouillard pour le MJ, ou le montre de nouveau. */
export function setFogHidden(isHidden: boolean) {
  if (isFogHidden() === isHidden) return;
  toolOptions.hiddenLayers.brouillard = isHidden;
  requestMapRedraw();
}
