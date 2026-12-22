/**
 * city-ground-options
 * Cadre « Faire automatiquement » de l'étape « Terrain » d'un plan de ville : un bouton pour toute l'étape,
 * puis l'eau et le relief, chacun avec ses réglages, son bouton et son effacement.
 */
import { blockHtml, rangeHtml, segmentedHtml } from '../panel-ui.js';
import type { CityGroundPart } from '../../../models/city-automation.model.js';
import { CLIFF, HILL, RAVINE, SLOPE } from '../../../models/city-relief.model.js';
import { toolOptions } from '../../../models/editor.model.js';

/** Choix de l'eau, de son côté, et du relief : valeur enregistrée et texte affiché. */
const WATER_CHOICES = [
  ['hasard', 'Hasard'],
  ['riviere', 'Rivière'],
  ['mer', 'Mer'],
  ['lac', 'Lac'],
];
const SIDE_CHOICES = [
  ['hasard', 'Hasard'],
  ['nord', 'Nord'],
  ['est', 'Est'],
  ['sud', 'Sud'],
  ['ouest', 'Ouest'],
];
const RELIEF_CHOICES = [
  ['hasard', 'Hasard'],
  [HILL, 'Colline'],
  [SLOPE, 'Pente'],
  [CLIFF, 'Falaise'],
  [RAVINE, 'Ravin'],
];

/** Boutons d'une partie : la générer, et l'effacer. */
const partButtonsHtml = (part: CityGroundPart, label: string) =>
  `<div class="btns blk"><button class="btn" data-act="cityground" data-v="${part}">${label}</button><button class="btn" data-act="clearcityground" data-v="${part}">Effacer</button></div>`;

/** Le contenu du cadre. */
export function automaticCityGroundHtml(): string {
  return (
    rangeHtml('citysize', 'Taille de la ville', 1, 5, 1, toolOptions.citySize, '') +
    `<div class="btns blk"><button class="btn pri" data-act="cityground" data-v="all">Générer toute l'étape</button><button class="btn" data-act="clearcityground" data-v="all">Tout effacer</button></div>` +
    `<p class="help">L'eau laisse la place de la ville, et ne recouvre que l'herbe. Ce que vous avez peint ou posé à la main est gardé.</p>` +
    blockHtml(
      'Eau',
      blockHtml('', segmentedHtml('citywaterkind', WATER_CHOICES, toolOptions.cityWaterKind)) +
        blockHtml('De quel côté', segmentedHtml('citywaterside', SIDE_CHOICES, toolOptions.cityWaterSide)) +
        partButtonsHtml('water', "Mettre de l'eau"),
    ) +
    blockHtml(
      'Relief',
      blockHtml('', segmentedHtml('cityreliefkind', RELIEF_CHOICES, toolOptions.cityReliefKind, 'seg wrap')) +
        partButtonsHtml('relief', 'Donner du relief'),
    )
  );
}
