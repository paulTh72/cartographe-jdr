/**
 * panel-buttons
 * Réactions du panneau d’options aux boutons : chaque famille de boutons a sa fonction.
 */
import { toolSettingButtons } from './tool-settings.js';
import { selectionButtons } from './selection-buttons.js';
import { realmAndNoteButtons } from './realm-actions.js';
import { generationButtons } from './generation-actions.js';
import { fogButtons } from './fog-actions.js';
import { partyButtons } from './party-actions.js';

const BUTTON_FAMILIES = [
  toolSettingButtons,
  selectionButtons,
  realmAndNoteButtons,
  generationButtons,
  fogButtons,
  partyButtons,
];

/**
 * Applique le bouton `a` (sa valeur `v`).
 * Renvoie false si le panneau et la carte sont déjà à jour, true s’il faut les redessiner.
 */
export function onPanelButton(a: string, v: string): boolean {
  for (const family of BUTTON_FAMILIES) {
    const redraw = family(a, v);
    if (redraw !== undefined) return redraw;
  }
  return true;
}
