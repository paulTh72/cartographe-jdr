/**
 * monster-color-options
 * Choix de la couleur du monstre sélectionné : ses couleurs d'origine, une couleur proposée ou une couleur libre.
 */
import { activeMapStyle } from '../../../core/render-style.js';
import type { MapItem } from '../../../models/map.model.js';
import { MONSTER_COLOR_CHOICES, monsterColorOf } from '../../../models/monster-color.model.js';
import { blockHtml, segmentedHtml } from '../panel-ui.js';

/** Couleur montrée dans le choix libre tant qu'aucune n'est choisie. */
const FIRST_FREE_COLOR = '#3f8f86';

/** Le bloc « Couleur » d'un monstre marin ou terrestre. */
export function monsterColorHtml(monster: MapItem): string {
  const chosen = monsterColorOf(monster),
    swatches = MONSTER_COLOR_CHOICES.map(
      ([color, label]) =>
        `<button data-act="o-monster-color" data-v="${color}" class="${color === chosen ? 'on' : ''}" style="background:${color}" title="${label}" aria-label="${label}"></button>`,
    ).join(''),
    greyHelp = activeMapStyle.current.mono
      ? '<p class="help">Sur ce style de carte, la couleur devient un gris.</p>'
      : '';
  return blockHtml(
    'Couleur',
    segmentedHtml('o-monster-color', [['', "Couleur d'origine"]], chosen ?? '') +
      `<div class="cols monster-colors">${swatches}</div>` +
      `<label class="colrow"><input type="color" data-free-color="o-monster-color" value="${chosen ?? FIRST_FREE_COLOR}"><span>Autre couleur</span></label>` +
      greyHelp,
  );
}
