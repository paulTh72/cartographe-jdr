/**
 * city-buildings-options
 * Cadre « Faire automatiquement » de l'étape « Bâtiments » d'un plan de ville : un bouton pour toute l'étape,
 * puis les monuments, le port, les maisons, les faubourgs, la campagne et les métiers, chacun avec ses réglages, son bouton et son effacement.
 */
import { blockHtml, rangeHtml, segmentedHtml } from '../panel-ui.js';
import type { CityBuildingPart } from '../../../models/city-automation.model.js';
import { appState } from '../../../core/state.js';
import { BLOCK_ROOF_COLOR_CHOICES, blockRoofColorOf, CITY_FABRIC_CHOICES } from '../../../models/city-block.model.js';
import { toolOptions } from '../../../models/editor.model.js';
import { cityRoofHtml } from './house-roof-options.js';

/** Boutons d'une partie : la générer, et l'effacer. */
const partButtonsHtml = (part: CityBuildingPart, label: string) =>
  `<div class="btns"><button class="btn" data-act="citybuildings" data-v="${part}">${label}</button><button class="btn" data-act="clearcitybuildings" data-v="${part}">Effacer</button></div>`;

/** Case à cocher d'un monument. */
const monumentCheckHtml = (action: string, label: string, isChecked: boolean) =>
  `<label class="chk"><input type="checkbox" data-act="${action}" ${isChecked ? 'checked' : ''}>${label}</label>`;

/** Taille du port. */
const HARBOR_SIZE_CHOICES = [
  ['small', 'Petit'],
  ['medium', 'Moyen'],
  ['large', 'Grand'],
];

/** Bâti : maisons séparées, îlots serrés, ou au hasard. */
const FABRIC_CHOICES = [...CITY_FABRIC_CHOICES.map(([fabric, label]) => [fabric, label]), ['hasard', 'Au hasard']];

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
      'Port',
      segmentedHtml('cityharborsize', HARBOR_SIZE_CHOICES, toolOptions.cityHarborSize) +
        partButtonsHtml('harbor', 'Bâtir le port'),
    ) +
    blockHtml(
      'Maisons',
      segmentedHtml('cityfabric', FABRIC_CHOICES, toolOptions.cityFabric, 'seg wrap') +
        rangeHtml('citypopulation', 'Population', 1, 5, 1, toolOptions.cityPopulationLevel, '') +
        partButtonsHtml('houses', 'Bâtir les maisons'),
    ) +
    cityRoofHtml() +
    blockHtml(
      'Toits des îlots serrés, toute la ville',
      segmentedHtml(
        'cityroofs',
        BLOCK_ROOF_COLOR_CHOICES,
        blockRoofColorOf({}, appState.currentMap.blockRoofColor),
        'seg wrap',
      ) + `<p class="help">Pour un seul îlot : touchez-le avec l'outil Choisir.</p>`,
    ) +
    blockHtml(
      'Faubourgs',
      rangeHtml('citysuburbcount', 'Nombre', 1, 4, 1, toolOptions.citySuburbCount, '') +
        partButtonsHtml('suburbs', 'Bâtir les faubourgs'),
    ) +
    blockHtml(
      'Champs et arbres',
      rangeHtml('cityfieldamount', 'Champs', 1, 5, 1, toolOptions.cityFieldAmount, '') +
        partButtonsHtml('countryside', 'Semer la campagne'),
    ) +
    blockHtml(
      'Métiers',
      rangeHtml('cityshopamount', 'Quantité', 1, 5, 1, toolOptions.cityShopAmount, '') +
        partButtonsHtml('trades', 'Donner des métiers'),
    ) +
    `<p class="help">Les métiers vont aux maisons automatiques. Refaire les maisons redonne des métiers s'il y en avait.</p>`
  );
}
