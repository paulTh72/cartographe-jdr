/**
 * play-options
 * Panneau de l'outil « Choisir » en mode Jouer : le lieu touché, son plan de ville et ses deux notes. Ni taille, ni
 * suppression : pendant la partie, on consulte la carte sans risquer de l'abîmer.
 */
import { appState } from '../../../core/state.js';
import { assetDefinition } from '../../../drawing/assets.js';
import type { MapItem } from '../../../models/map.model.js';
import { NOTES_ICON, RENAME_ICON } from './quick-actions.js';
import { cityActionHtml, notesHtml, selectionActionHtml, selectionHeaderHtml } from './selection-options.js';
import type { ToolOptionsPanel } from './tool-options.js';

/** Le lieu touché : en tête, son plan et le bouton pour le modifier ; puis ses notes. */
function playedPlaceHtml(place: MapItem, world: boolean): string {
  const kindName = assetDefinition(place.t).n,
    cityAction = cityActionHtml(place, world),
    editAction = selectionActionHtml('sel-edit', RENAME_ICON, 'Modifier');
  return (
    selectionHeaderHtml(place.label || kindName, kindName) +
    `<div class="quickacts">${cityAction}${selectionActionHtml('sel-notes', NOTES_ICON, 'Notes')}${editAction}</div>` +
    `<div class="selacts">${cityAction}${editAction}</div>` +
    notesHtml(place)
  );
}

/** Ce que montre le panneau en mode Jouer quand aucun outil de la partie n'est pris. */
export function playToolOptions(world: boolean): ToolOptionsPanel {
  const selection = appState.selectedItem;
  if (selection?.kind === 'obj') return { title: 'Lieu', html: playedPlaceHtml(selection.item, world) };
  return {
    title: 'Jouer',
    html:
      '<p class="help"><b>Touchez un lieu</b> pour lire ses notes ou ouvrir son plan. Rien ne bouge sur la carte pendant la partie.</p>' +
      '<p class="help"><b>Présenter</b> montre la carte aux joueurs, en plein écran et sans vos notes.</p>',
  };
}
