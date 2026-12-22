/**
 * city-buildings-options
 * Cadre « Faire automatiquement » de l'étape « Bâtiments » d'un plan de ville : un bouton pour toute l'étape,
 * puis les monuments, les maisons et les métiers, chacun avec ses réglages, son bouton et son effacement.
 */
import { blockHtml, rangeHtml } from '../panel-ui.js';
import type { CityBuildingPart } from '../../../models/city-automation.model.js';
import { toolOptions } from '../../../models/editor.model.js';

/** Boutons d'une partie : la générer, et l'effacer. */
const partButtonsHtml = (part: CityBuildingPart, label: string) =>
  `<div class="btns"><button class="btn" data-act="citybuildings" data-v="${part}">${label}</button><button class="btn" data-act="clearcitybuildings" data-v="${part}">Effacer</button></div>`;

/** Case à cocher d'un monument. */
const monumentCheckHtml = (action: string, label: string, isChecked: boolean) =>
  `<label class="chk"><input type="checkbox" data-act="${action}" ${isChecked ? 'checked' : ''}>${label}</label>`;

/** Le contenu du cadre. */
export function automaticCityBuildingsHtml(): string {
  return (
    `<div class="btns blk"><button class="btn pri" data-act="citybuildings" data-v="all">Générer toute l'étape</button><button class="btn" data-act="clearcitybuildings" data-v="all">Tout effacer</button></div>` +
    `<p class="help">Les bâtiments suivent vos rues et vos quartiers. Ceux que vous avez posés à la main sont gardés.</p>` +
    blockHtml(
      'Monuments',
      monumentCheckHtml('citycastle', 'Château, dans le quartier noble', toolOptions.cityHasCastle) +
        monumentCheckHtml('citychurch', "Église, au bord d'une place", toolOptions.cityHasChurch) +
        monumentCheckHtml('citytemple', 'Temple, dans le quartier religieux', toolOptions.cityHasTemple) +
        partButtonsHtml('monuments', 'Placer les monuments'),
    ) +
    blockHtml(
      'Maisons',
      rangeHtml('citypopulation', 'Population', 1, 5, 1, toolOptions.cityPopulationLevel, '') +
        partButtonsHtml('houses', 'Bâtir les maisons'),
    ) +
    blockHtml(
      'Métiers',
      rangeHtml('cityshopamount', 'Quantité', 1, 5, 1, toolOptions.cityShopAmount, '') +
        partButtonsHtml('trades', 'Donner des métiers'),
    ) +
    `<p class="help">Les métiers vont aux maisons automatiques. Refaire les maisons redonne des métiers s'il y en avait.</p>`
  );
}
