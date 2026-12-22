/**
 * city-districts-options
 * Cadre « Faire automatiquement » de l'étape « Quartiers » d'un plan de ville : un bouton pour toute l'étape,
 * puis les quartiers et leurs noms, chacun avec son bouton pour le générer et son bouton pour l'effacer.
 */
import { blockHtml, rangeHtml } from '../panel-ui.js';
import type { CityDistrictPart } from '../../../models/city-automation.model.js';
import { toolOptions } from '../../../models/editor.model.js';

/** Boutons d'une partie : la générer, et l'effacer. */
const partButtonsHtml = (part: CityDistrictPart, label: string) =>
  `<div class="btns"><button class="btn" data-act="citydistricts" data-v="${part}">${label}</button><button class="btn" data-act="clearcitydistricts" data-v="${part}">Effacer</button></div>`;

/** Le contenu du cadre. */
export function automaticCityDistrictsHtml(): string {
  return (
    `<div class="btns blk"><button class="btn pri" data-act="citydistricts" data-v="all">Générer toute l'étape</button><button class="btn" data-act="clearcitydistricts" data-v="all">Tout effacer</button></div>` +
    `<p class="help">Le quartier noble entoure le château, le quartier religieux le temple ou l'église, et le port est du côté de l'eau. Les quartiers peints à la main sont gardés.</p>` +
    blockHtml(
      'Quartiers',
      rangeHtml('citydistrictcount', 'Nombre, au plus', 2, 7, 1, toolOptions.cityDistrictCount, '') +
        partButtonsHtml('districts', 'Créer les quartiers'),
    ) +
    blockHtml('Noms', partButtonsHtml('names', 'Nommer les quartiers')) +
    `<p class="help">Refaire ou effacer les quartiers refait ou efface aussi leurs noms automatiques. Un nom que vous avez changé est gardé.</p>`
  );
}
