/**
 * house-roof-options
 * Choix du toit des maisons d'un plan de ville, pour un quartier et pour toute la ville. Les mêmes blocs servent quand
 * une maison est sélectionnée, à l'étape « Quartiers » et à l'étape « Bâtiments ».
 */
import { appState } from '../../../core/state.js';
import { activeMapStyle } from '../../../core/render-style.js';
import { NO_DISTRICT } from '../../../models/city-automation.model.js';
import { districtOfHouse, houseRoofChoices } from '../../../models/house-roof.model.js';
import type { MapItem } from '../../../models/map.model.js';
import { DISTRICTS } from '../../../models/terrain.model.js';
import { blockHtml, segmentedHtml } from '../panel-ui.js';

/** Toits d'un quartier. La valeur d'un bouton porte le quartier et le toit : « 4:foin ». */
export function districtRoofHtml(district: string): string {
  const title =
      district === NO_DISTRICT ? 'Toits hors des quartiers' : `Toits du quartier « ${DISTRICTS[district].n} »`,
    choices = houseRoofChoices('Comme la ville', activeMapStyle.current.id).map(([roof, label]): [string, string] => [
      `${district}:${roof}`,
      label,
    ]),
    chosen = appState.currentMap.districtRoofs?.[district] || '';
  return blockHtml(title, segmentedHtml('district-roof', choices, `${district}:${chosen}`, 'seg wrap'));
}

/** Toits de toute la ville ; en automatique, chaque quartier a les siens. */
export function cityRoofHtml(): string {
  return blockHtml(
    'Toits des maisons, toute la ville',
    segmentedHtml(
      'city-house-roof',
      houseRoofChoices('Automatique', activeMapStyle.current.id),
      appState.currentMap.houseRoof || '',
      'seg wrap',
    ) +
      `<p class="help">En automatique, le toit suit le quartier : pierre chez les nobles, tuile chez les marchands, foin dans le quartier populaire et hors des murs. Un toit choisi pour un quartier ou pour une maison est gardé.</p>`,
  );
}

/** Toit d'une maison : le sien, puis celui de son quartier et de la ville. */
export function houseRoofOptionsHtml(house: MapItem) {
  const district = districtOfHouse(house, appState.currentMap);
  return (
    blockHtml(
      'Toit de cette maison',
      segmentedHtml(
        'o-house-roof',
        houseRoofChoices('Comme le quartier', activeMapStyle.current.id),
        house.houseRoof || '',
        'seg wrap',
      ),
    ) +
    districtRoofHtml(district) +
    cityRoofHtml()
  );
}
