/**
 * inherited-style.service
 * Une carte de région ou un plan de ville naît avec l'apparence de la carte du monde dont il vient. Ensuite, chaque
 * carte garde la sienne : changer le style du monde ne change pas celles qui en sont déjà parties.
 */
import type { MapData } from '../models/map.model.js';
import { matchCityDecorToStyle } from './pirate-city-decor.service.js';
import { styleOf } from './style.service.js';

/** Ce qui, dans la mise en page, fait l'apparence de la carte. Le titre, l'échelle et la légende restent propres à chacune. */
const INHERITED_LAYOUT_FIELDS = [
  'style',
  'border',
  'paper',
  'whitePaper',
  'waterLines',
  'grassAmount',
  'monsterStyle',
  'landMonsterStyle',
  'nameColors',
  'realmOpacity',
];

/** Donne à `linkedMap`, qu'on vient de créer, le style, l'écriture, les icônes et le cadre de `worldMap`. */
export function inheritStyle(linkedMap: MapData, worldMap: MapData) {
  matchCityDecorToStyle(linkedMap, styleOf(linkedMap), styleOf(worldMap));
  linkedMap.style = worldMap.style;
  linkedMap.icons = worldMap.icons;
  if (worldMap.lettering) linkedMap.lettering = worldMap.lettering;
  const worldLayout = worldMap.lay ?? {},
    inheritedFields = INHERITED_LAYOUT_FIELDS.filter((field) => field in worldLayout),
    inheritedLayout = Object.fromEntries(inheritedFields.map((field) => [field, worldLayout[field]]));
  // une copie : sinon régler les couleurs d'une carte changerait aussi celles de l'autre
  linkedMap.lay = { ...linkedMap.lay, ...structuredClone(inheritedLayout) };
}
