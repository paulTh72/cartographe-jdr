/**
 * city-streets-options
 * Cadre « Faire automatiquement » de l'étape « Rues et rempart » d'un plan de ville : un bouton pour toute l'étape,
 * puis chaque partie avec ses réglages, son bouton pour la générer et son bouton pour l'effacer.
 */
import { blockHtml, rangeHtml, segmentedHtml } from '../panel-ui.js';
import type { CityStreetPart } from '../../../models/city-automation.model.js';
import { toolOptions } from '../../../models/editor.model.js';

/** Boutons d'une partie : la générer, et l'effacer. */
const partButtonsHtml = (part: CityStreetPart, label: string) =>
  `<div class="btns"><button class="btn" data-act="citystreets" data-v="${part}">${label}</button><button class="btn" data-act="clearcitystreets" data-v="${part}">Effacer</button></div>`;

/** Le contenu du cadre. */
export function automaticCityStreetsHtml(): string {
  return (
    rangeHtml('citysize', 'Taille de la ville', 1, 5, 1, toolOptions.citySize, '') +
    `<div class="btns blk"><button class="btn pri" data-act="citystreets" data-v="all">Générer toute l'étape</button><button class="btn" data-act="clearcitystreets" data-v="all">Tout effacer</button></div>` +
    `<p class="help">Sur votre plan tel qu'il est : l'eau est évitée, et ce que vous avez fait à la main est gardé. Relancer ne remplace que ce qui est automatique.</p>` +
    automaticWallHtml() +
    blockHtml(
      'Rues',
      rangeHtml('citystreetamount', 'Quantité', 1, 5, 1, toolOptions.cityStreetAmount, '') +
        partButtonsHtml('streets', 'Tracer les rues'),
    ) +
    blockHtml(
      'Places',
      rangeHtml('citysquareamount', 'Quantité', 1, 5, 1, toolOptions.citySquareAmount, '') +
        partButtonsHtml('squares', 'Aménager les places'),
    ) +
    blockHtml('Ponts', partButtonsHtml('bridges', 'Poser les ponts')) +
    `<p class="help">Refaire les rues refait aussi les places, les portes, les ponts et les faubourgs automatiques, et ôte les maisons automatiques qui gênent.</p>`
  );
}

/** Sorte et état de l'enceinte. */
function automaticWallHtml(): string {
  const wallKinds = [
    ['rampart', 'Rempart'],
    ['palisade', 'Palissade'],
  ];
  return blockHtml(
    'Enceinte, tours et portes',
    segmentedHtml('citywallkind', wallKinds, toolOptions.cityWallKind) +
      `<label class="chk"><input type="checkbox" data-act="citywallruined" ${toolOptions.cityWallRuined ? 'checked' : ''}>En ruine, avec des brèches</label>` +
      partButtonsHtml('wall', "Construire l'enceinte"),
  );
}
